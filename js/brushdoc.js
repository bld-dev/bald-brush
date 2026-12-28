/* brushdoc.js - il progetto aperto: immagini, livelli, disegno, annulla/ripeti, salvataggio automatico.

   Brush.doc = { id, nome, creato, w, h, sfondo, reg, zone, fx, livelli }      sfondo = null (trasparente) oppure '#rrggbb'
   livello   = { id, nome, tipo, img, px, py, w, h, x, y, sx, sy, rot, op, fus, vis, blocc, reg, masc, zone }
               img = immagine; px py w h = parte dell'immagine che si vede (cambia ritagliando il livello, l'immagine resta intera); x y = centro, in pixel della tela; sx sy = ingrandimento (negativo = specchiato);
               rot = rotazione in radianti; op = opacita' da 0 a 1; fus = fusione; vis = visibile; blocc = bloccato;
               reg = regolazioni di colore (js/brushcolore.js); masc = immagine con le parti cancellate (js/brushgomma.js);
               zone = maschere con regolazioni proprie, null = nessuna (js/brushmaschera.js); fx = contorno, ombra, cornice e angoli (js/brusheffetti.js);
               tipo = 'foto', 'testo' (con i dati in txt, js/brushtesto.js), 'disegno' (con i dati in dis, js/brushdisegna.js) o 'colore' (tinta unita: col = '#rrggbb', null = vuoto; gr = sfumatura, vedi tinta())
   I livelli vanno dal piu' basso al piu' alto. Le immagini non si modificano mai: chi le cambia ne crea una nuova. Cosi'
   annulla e ripeti tengono solo i dati dei livelli, che pesano pochissimo. */
(function (w, d) {
    'use strict';
    var B = w.Brush;
    B.LATO = 4096;                       /* lato massimo di foto e tela, in pixel */
    B.AREA = 4096 * 4096;                /* superficie massima: limite dei canvas su iPhone */
    var ANTEPRIMA = 1600;                /* lato della copia ridotta usata mentre si lavora */
    var PASSI = 80;                      /* quanti passi si possono annullare */

    B.FUSIONI = [['source-over', 'Normale'], ['multiply', 'Moltiplica'], ['screen', 'Scolora'], ['overlay', 'Sovrapponi'], ['soft-light', 'Luce soffusa'], ['hard-light', 'Luce intensa'],
        ['darken', 'Scurisci'], ['lighten', 'Schiarisci'], ['color-dodge', 'Colore schiarito'], ['color-burn', 'Colore bruciato'], ['difference', 'Differenza'], ['exclusion', 'Esclusione'],
        ['hue', 'Tonalità'], ['saturation', 'Saturazione'], ['color', 'Colore'], ['luminosity', 'Luminanza']];

    B.doc = null; B.sel = null;          /* progetto aperto, id del livello selezionato */
    var imm = new Map();                 /* id immagine -> { bmp, ant, blob, w, h, salvata, alfa } */

    B.canvas = function (W, H) { var c = d.createElement('canvas'); c.width = Math.max(1, Math.round(W)); c.height = Math.max(1, Math.round(H)); return c; };
    B.inBlob = function (c, tipo, q) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(new Error('immagine troppo grande')); }, tipo, q); }); };

    /* ---------------- immagini ---------------- */
    /* apre un'immagine gia' raddrizzata secondo la posizione in cui e' stata scattata */
    async function decodifica(blob) {
        if (w.createImageBitmap) try { return await createImageBitmap(blob); } catch (e) {}
        var u = URL.createObjectURL(blob), i = new Image();
        try { i.src = u; await i.decode(); var c = B.canvas(i.naturalWidth || 1024, i.naturalHeight || 1024); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c; }
        finally { URL.revokeObjectURL(u); }
    }
    function riduci(s, lato) {
        var k = lato / Math.max(s.width, s.height); if (k >= 1) return s;
        var c = B.canvas(s.width * k, s.height * k), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, c.width, c.height); return c;
    }
    /* tipo = come salvarla, 'image/jpeg' per le foto senza parti trasparenti; predefinito PNG */
    function registra(id, bmp, blob, salvata, tipo) {
        imm.set(id, { tipo: tipo || '', bmp: bmp, ant: riduci(bmp, ANTEPRIMA), blob: blob, w: bmp.width, h: bmp.height, salvata: salvata, alfa: null }); return id;
    }
    B.registra = registra;
    B.protetta = function () { return false; };       /* js/baldbrush.js: immagini a cui si puo' tornare con Annulla dentro lo strumento aperto */
    B.scordaImmagine = function (id) { if (!B.protetta(id)) imm.delete(id); };
    /* id di tutte le immagini usate da un progetto: livelli, parti cancellate e zone */
    B.usate = function (p) { var u = []; function zone(o) { (o.zone || []).forEach(function (z) { u.push(z.masc); }); } p.livelli.forEach(function (l) { u.push(l.img); if (l.masc) u.push(l.masc); zone(l); }); zone(p); return u; };
    B.immagine = function (id) { return imm.get(id); };
    B.nuovaImmagine = async function (c) { return registra(B.nuovoId(), c, await B.inBlob(c, 'image/png'), false); };

    /* foto scelta dal telefono -> id. Se e' piu' grande del massimo si riduce; "ridotta" = misure di partenza */
    B.apriFoto = async function (file) {
        var tipo = file.type, blob = new Blob([await file.arrayBuffer()], { type: tipo }), bmp = await decodifica(blob);
        var W = bmp.width, H = bmp.height, k = Math.min(1, B.LATO / Math.max(W, H), Math.sqrt(B.AREA / (W * H))), ridotta = null;
        if (k < 1 || !/^image\/(jpeg|png|webp)$/.test(tipo)) {
            var c = B.canvas(Math.floor(W * k), Math.floor(H * k)), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height);
            if (bmp.close) bmp.close();
            blob = await B.inBlob(c, /jpe?g|hei[cf]/.test(tipo) ? 'image/jpeg' : 'image/png', .95); bmp = c;
            if (k < 1) ridotta = W + ' × ' + H;
        }
        return { img: registra(B.nuovoId(), bmp, blob, false), w: bmp.width, h: bmp.height, ridotta: ridotta };
    };
    /* true se nel punto (in pixel dell'immagine) c'e' qualcosa: i tocchi passano attraverso le parti trasparenti */
    B.pieno = function (l, px, py) {
        var i = imm.get(l.img), k = l.masc || '-'; if (!l.masc && i.blob && i.blob.type === 'image/jpeg') return true;
        if (!i.alfa || i.alfa.k !== k) {
            var r = riduci(i.ant, 256), c = B.canvas(r.width, r.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(r, 0, 0);
            if (l.masc) { x.globalCompositeOperation = 'destination-in'; x.drawImage(imm.get(l.masc).ant, 0, 0, c.width, c.height); }
            i.alfa = x.getImageData(0, 0, c.width, c.height); i.alfa.k = k;
        }
        var a = i.alfa, cx = Math.floor(px / i.w * a.width), cy = Math.floor(py / i.h * a.height), g = 3;       /* qualche pixel di tolleranza: il dito e' grosso */
        for (var y = Math.max(0, cy - g); y <= Math.min(a.height - 1, cy + g); y++) for (var x2 = Math.max(0, cx - g); x2 <= Math.min(a.width - 1, cx + g); x2++) if (a.data[(y * a.width + x2) * 4 + 3] > 20) return true;
        return false;
    };

    /* ---------------- livelli ---------------- */
    B.livello = function (id) { return B.doc && B.doc.livelli.find(function (l) { return l.id === id; }) || null; };
    B.scelto = function () { return B.livello(B.sel); };
    B.nuovoLivello = function (nome, f, altro) {
        return Object.assign({ id: B.nuovoId(), nome: nome, tipo: 'foto', img: f.img, px: 0, py: 0, w: f.w, h: f.h, x: B.doc.w / 2, y: B.doc.h / 2, sx: 1, sy: 1, rot: 0, op: 1, fus: 'source-over', vis: true, blocc: false, reg: null, masc: null, zone: null, fx: null }, altro);
    };

    /* livello vuoto o di un colore solo, grande come la tela. L'immagine non supera i 2048 pixel: di piu' non serve */
    /* gr = sfumatura { c, t, a }: c = secondo colore, null = trasparente; t = 'l' diritta o 'r' rotonda; a = direzione in gradi */
    function rgba(c, a) { var n = parseInt((c || '#ffffff').slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
    B.pulisciSfumatura = function (g) { return g && typeof g === 'object' ? { c: /^#[0-9a-f]{6}$/i.test(g.c) ? g.c : null, t: g.t === 'r' ? 'r' : 'l', a: Math.round(Math.min(360, Math.max(0, +g.a || 0))) } : null; };
    function tinta(W, H, col, gr) {
        var c = B.canvas(W, H); if (gr) {
            var y = c.getContext('2d'), a = gr.a * Math.PI / 180, L = (Math.abs(Math.cos(a)) * c.width + Math.abs(Math.sin(a)) * c.height) / 2, X = c.width / 2, Y = c.height / 2, s = gr.t === 'r' ? y.createRadialGradient(X, Y, 0, X, Y, Math.hypot(X, Y)) : y.createLinearGradient(X - Math.cos(a) * L, Y - Math.sin(a) * L, X + Math.cos(a) * L, Y + Math.sin(a) * L);
            s.addColorStop(0, rgba(col || gr.c, col ? 1 : 0)); s.addColorStop(1, rgba(gr.c || col, gr.c ? 1 : 0)); y.fillStyle = s; y.fillRect(0, 0, c.width, c.height);
        } else if (col) { var x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); }
        return registra(B.nuovoId(), c, null, false);
    }
    B.livelloColore = function (nome, col) {
        var D = B.doc, k = Math.min(1, 2048 / Math.max(D.w, D.h)), id = tinta(D.w * k, D.h * k, col), i = imm.get(id);
        return B.nuovoLivello(nome, { img: id, w: i.w, h: i.h }, { tipo: 'colore', col: col || null, sx: D.w / i.w, sy: D.h / i.h });
    };
    B.colora = function (l, col, gr) { var i = imm.get(l.img); l.img = tinta(i.w, i.h, col, gr); l.col = col || null; l.gr = gr || null; };

    /* ---------------- immagine del livello con maschera e regolazioni ---------------- */
    var rese = new Map(), piene = new Map(), tPiena = 0, appoggio = null;      /* risultati gia' pronti: id del livello -> { k, c }; piene = a misura intera, al massimo due perche' pesano */
    B.suPronta = function () {};
    /* la vignettatura segue la parte ritagliata, quindi il risultato cambia anche ritagliando */
    function chiave(l) {
        var z = B.zoneAttive(l), bordi = [l].concat(z).some(function (o) { return B.Colore.aiBordi(o.reg); });
        return l.img + '.' + (imm.get(l.img).ver || 0) + '|' + (l.masc || '') + '|' + JSON.stringify([B.Colore.serve(l.reg) ? l.reg : null].concat(z.map(function (o) { return [o.masc, o.inv, o.sf, o.reg]; }))) + (bordi ? [l.px || 0, l.py || 0, l.w, l.h].join() : '');
    }
    function grezzo(l) { return !l.masc && !B.Colore.serve(l.reg) && !B.zoneAttive(l).length; }       /* si vede l'immagine com'e' */
    B.resa = function (l, piena) {
        var i = imm.get(l.img), s = piena ? i.bmp : i.ant, reg = B.Colore.serve(l.reg); if (grezzo(l)) return s;
        var M = piena ? piene : rese, r = M.get(l.id), k = chiave(l); if (r && r.k === k) return r.c;
        if (!r) { if (M.size >= (piena ? 2 : 40)) M.delete(M.keys().next().value); r = { c: B.canvas(s.width, s.height) }; M.set(l.id, r); }
        r.k = k; if (r.c.width !== s.width || r.c.height !== s.height) { r.c.width = s.width; r.c.height = s.height; }
        if (l.masc || !reg) {
            var m = l.masc && imm.get(l.masc), t = reg ? (appoggio = appoggio || B.canvas(1, 1)) : r.c; if (reg) { t.width = s.width; t.height = s.height; }
            var x = t.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(s, 0, 0); if (m) { x.globalCompositeOperation = 'destination-in'; x.drawImage(piena ? m.bmp : m.ant, 0, 0, s.width, s.height); } x.globalCompositeOperation = 'source-over'; s = t;
        }
        var z = s.width / i.w, area = { x: (l.px || 0) * z, y: (l.py || 0) * z, w: l.w * z, h: l.h * z }; if (reg) B.Colore.applica(s, l.reg, r.c, 0, area); if (piena && appoggio) appoggio.width = appoggio.height = 1;
        B.conZone(r.c, l, 0, area, function (x, q, m) { x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, r.c.width, r.c.height); });
        return r.c;
    };
    /* immagine da usare a schermo: la copia ridotta se basta, se no quella intera. Quella intera con le regolazioni e' lenta da
       calcolare: si prepara quando ci si ferma, intanto si usa la ridotta */
    function fonte(l, i, basta, intera) {
        var G = B.Gomma.attiva || B.Disegno.attiva; if (G && G.id === l.id) return G.fuori;
        if (intera) return B.resa(l, true); if (basta) return B.resa(l, false);
        if (grezzo(l)) return i.bmp;
        var r = piene.get(l.id); if (r && r.k === chiave(l)) return r.c;
        clearTimeout(tPiena); tPiena = setTimeout(function () { if (B.doc && B.livello(l.id) === l) { B.resa(l, true); B.suPronta(); } }, 350);
        return B.resa(l, false);
    }

    /* ---------------- disegno ---------------- */
    /* disegna il progetto su x: z = pixel del canvas per ogni pixel della tela, ox oy = angolo in alto a sinistra.
       intera = usa sempre le immagini intere (salvataggio), se no la copia ridotta quando basta */
    B.intero = null;                     /* id del livello che si sta ritagliando: si disegna tutto, anche le parti tagliate */
    B.disegna = function (x, z, ox, oy, intera, solo) {
        var D = B.doc;
        function entroTela() { x.save(); x.setTransform(z, 0, 0, z, ox, oy); x.beginPath(); x.rect(0, 0, D.w, D.h); x.clip(); x.imageSmoothingQuality = 'high'; }
        entroTela();
        if (D.sfondo && !solo) { x.fillStyle = D.sfondo; x.fillRect(0, 0, D.w, D.h); }
        (solo || D.livelli).forEach(function (l) {
            var i = imm.get(l.img); if (!l.vis || !i || !l.op) return;
            var px = l.px || 0, py = l.py || 0, W = l.w, H = l.h, X = -W / 2, Y = -H / 2, tutto = B.intero === l.id;
            if (tutto) { X -= px; Y -= py; px = py = 0; W = i.w; H = i.h; x.restore(); x.save(); x.imageSmoothingQuality = 'high'; }
            x.setTransform(z, 0, 0, z, ox, oy); x.translate(l.x, l.y); x.rotate(l.rot); x.scale(l.sx, l.sy);
            x.globalAlpha = l.op; x.globalCompositeOperation = l.fus;
            var s = fonte(l, i, Math.max(Math.abs(l.sx), Math.abs(l.sy)) * z * i.w <= i.ant.width * 1.1, intera), k = s.width / i.w, q = s.height / i.h;
            if (!tutto && B.Effetti.serve(l.fx) && !((B.Gomma.attiva || {}).id === l.id || (B.Disegno.attiva || {}).id === l.id)) {
                var e = B.Effetti.livello(l, s, px * k, py * q, W * k, H * q, chiave(l), intera); x.setTransform(z, 0, 0, z, ox, oy); x.translate(l.x, l.y); x.rotate(l.rot); x.scale(Math.sign(l.sx), Math.sign(l.sy));
                x.drawImage(e.c, -e.c.width / 2 / e.k, -e.c.height / 2 / e.k, e.c.width / e.k, e.c.height / e.k);
            } else x.drawImage(s, px * k, py * q, W * k, H * q, X, Y, W, H);
            if (tutto) { x.restore(); entroTela(); }
        });
        x.restore();
    };
    /* come disegna, piu' le regolazioni di tutta l'immagine */
    var misto = null, finito = null;
    B.componi = function (x, z, ox, oy, intera) { compone(x, z, ox, oy, intera); B.Effetti.documento(x, z, ox, oy); };
    function compone(x, z, ox, oy, intera) {
        var reg = B.Colore.serve(B.doc.reg), c = x.canvas, f, lato = z * Math.max(B.doc.w, B.doc.h), area = { x: ox, y: oy, w: z * B.doc.w, h: z * B.doc.h };
        if (!reg && !B.zoneAttive(B.doc).length) { B.disegna(x, z, ox, oy, intera); return; }
        misto = misto || B.canvas(1, 1); misto.width = c.width; misto.height = c.height;
        B.disegna(misto.getContext('2d'), z, ox, oy, intera); f = misto; if (reg) f = finito = B.Colore.applica(misto, B.doc.reg, finito, lato, area);
        B.conZone(f, B.doc, lato, area, function (y, q, m) { y.imageSmoothingQuality = 'high'; B.posto(y, q, z, ox, oy); y.drawImage(m, -q.w / 2, -q.h / 2, q.w, q.h); });
        x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(f, 0, 0); x.restore();
        if (intera) misto = finito = null;               /* a misura intera pesano: non si tengono */
    }
    /* immagine finita; k = riduzione, fondo = colore da mettere sotto (il JPG non ha la trasparenza) */
    B.finita = function (k, fondo) {
        var c = B.canvas(B.doc.w * k, B.doc.h * k), x = c.getContext('2d');
        B.componi(x, c.width / B.doc.w, 0, 0, k > .5);
        if (fondo) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = fondo; x.fillRect(0, 0, c.width, c.height); }
        return c;
    };

    /* ---------------- annulla e ripeti ---------------- */
    var storia = [], passo = -1;
    function foto() { var D = B.doc; return JSON.stringify({ w: D.w, h: D.h, sfondo: D.sfondo, reg: D.reg || null, zone: D.zone || null, fx: D.fx || null, livelli: D.livelli }); }
    B.stato = foto;
    B.rimetti = function (s) { Object.assign(B.doc, JSON.parse(s)); if (!B.scelto()) B.sel = null; };
    B.fatto = function () {              /* da chiamare alla fine di ogni modifica */
        var s = foto(); if (s === storia[passo]) return false;
        storia.length = passo + 1; storia.push(s); if (storia.length > PASSI) storia.shift();
        passo = storia.length - 1; presto();
        if (imm.size > 8) imm.forEach(function (i, id) { if (!storia.some(function (x) { return x.indexOf(id) >= 0; })) imm.delete(id); });      /* immagini che nessun passo usa piu' */
        return true;
    };
    B.puo = function (n) { return !!storia[passo + n]; };
    B.passo = function (n) { if (!B.puo(n)) return false; passo += n; B.rimetti(storia[passo]); presto(); return true; };

    /* ---------------- aprire, creare, salvare ---------------- */
    var attesa = 0, coda = Promise.resolve();
    B.suErrore = function () {};
    function presto() { clearTimeout(attesa); attesa = setTimeout(B.salva, 900); }
    B.salva = function () {              /* salva sul telefono; i salvataggi vanno in fila uno dopo l'altro */
        clearTimeout(attesa); attesa = 0;
        var D = B.doc; if (!D) return coda;
        coda = coda.then(async function () {
            if (B.doc !== D) return;
            var nuove = [], usate = B.usate(D);
            var p = JSON.parse(foto()); p.id = D.id; p.nome = D.nome; p.creato = D.creato; p.modif = Date.now(); p.valori = 2;      /* 2 = regolazioni coi valori della 1.00.005, vedi C.daVecchi */
            for (var u of new Set(usate)) { var i = imm.get(u); if (i && !i.salvata) { if (!i.blob) i.blob = await B.inBlob(i.bmp, i.tipo || 'image/png', .95); nuove.push({ id: u, blob: i.blob }); } }
            p.mini = await B.inBlob(B.finita(Math.min(1, 360 / Math.max(D.w, D.h))), 'image/png');
            await B.Db.salva(p, nuove);
            nuove.forEach(function (n) { var i = imm.get(n.id); if (i) i.salvata = true; });
        }).catch(function (e) { B.suErrore(e); });
        return coda;
    };
    B.daSalvare = function () { return !!attesa; };
    B.crea = function (nome, W, H, sfondo) {
        B.doc = { id: B.nuovoId(), nome: nome, creato: Date.now(), w: W, h: H, sfondo: sfondo, reg: null, zone: null, fx: null, livelli: [] }; B.sel = null; storia = []; passo = -1;
    };
    B.apri = async function (id) {
        var p = await B.Db.leggi(id), l = await B.Db.immagini(id), usate = B.usate(p);
        for (var x of l) if (usate.indexOf(x.id) >= 0) registra(x.id, await decodifica(x.blob), x.blob, true);
        p.livelli = p.livelli.filter(function (v) { return imm.has(v.img); });
        function c_e(m) { return imm.has(m) ? m : null; }
        var regola = p.valori === 2 ? B.Colore.pulisci : B.Colore.daVecchi;
        p.livelli.forEach(function (v) { if (v.masc && !imm.has(v.masc)) v.masc = null; v.reg = regola(v.reg); v.zone = B.pulisciZone(v.zone, c_e); v.fx = B.Effetti.pulisci(v.fx); });
        if (l.some(function (v) { return usate.indexOf(v.id) < 0; })) B.Db.pulisci(id, usate).catch(function () {});
        B.doc = { id: p.id, nome: p.nome, creato: p.creato, w: p.w, h: p.h, sfondo: p.sfondo, reg: regola(p.reg), zone: B.pulisciZone(p.zone, c_e), fx: B.Effetti.pulisci(p.fx), livelli: p.livelli }; B.sel = null;
        storia = [foto()]; passo = 0;
    };
    /* chiude il progetto e libera la memoria */
    B.chiudi = async function () {
        if (attesa) B.salva();
        var D = B.doc, usate = B.usate(D);
        await coda;
        B.Db.pulisci(D.id, usate).catch(function () {});
        B.scorda();
    };
    B.scorda = function () { clearTimeout(attesa); attesa = 0; B.doc = null; B.sel = null; storia = []; passo = -1; imm.forEach(function (i) { if (i.bmp.close) i.bmp.close(); }); imm.clear(); rese.clear(); piene.clear(); B.Effetti.scorda(); B.scordaZone(); clearTimeout(tPiena); };
})(window, document);

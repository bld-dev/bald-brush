/* brushespandi.js - Espandi: allarga l'immagine intera oltre i suoi bordi. La parte nuova si inventa da quello che c'e' vicino
   (modo "auto", js/brushespandilav.js) oppure e' bianca, nera o di un colore.

   Si allarga il livello piu' in basso, che deve essere un'immagine; gli altri restano dove sono. Il livello riceve un'immagine nuova con dentro la parte
   aggiunta: regolazioni, parti cancellate e maschere restano modificabili e si allungano anche loro.
   Finche' lo strumento e' aperto il progetto non cambia: sullo schermo si vede una prova, fatta da js/brushtela.js con E.vista(). Il riquadro e' T.ritaglio */
(function (w) {
    'use strict';
    var B = w.Brush, E = B.Espandi = { modo: 'auto', colore: '#87cefa', attiva: null, suCambio: function () {} }, PICCOLA = 340, PROVA = 1400, MASCHERA = 2048;

    /* livello da allargare: il piu' basso tra quelli che si vedono; null se non e' un'immagine */
    E.fondo = function () { var l = B.doc.livelli.find(function (l) { return l.vis && l.op; }); return l && l.tipo === 'foto' ? l : null; };
    /* attiva = { id, prova, prov, n, fatta, conto, errore, lav, riuscita }     prova = { doc, x, y, k } mostrata sullo schermo; prov = sue immagini provvisorie;
       fatta = riquadro per cui il lavoratore ha gia' trovato cosa copiare; conto = true mentre si calcola; errore = 'vuoto' o 'altro' */
    E.inizia = function (l) { E.attiva = { id: l.id, prova: null, prov: [], n: 0, fatta: '', conto: false, errore: '', lav: null, riuscita: false }; };
    E.fine = function () { var a = E.attiva; E.attiva = null; if (!a) return false; if (a.lav) a.lav.terminate(); a.prov.forEach(B.scordaImmagine); return a.riuscita; };
    E.vista = function () { return E.attiva && E.attiva.prova; };
    E.tinta = function () { return E.modo === 'auto' ? null : E.modo === 'bianco' ? '#ffffff' : E.modo === 'nero' ? '#000000' : E.colore; };

    /* c = riquadro, in pixel della tela. sin alto des basso = pixel aggiunti sui lati; k = riduzione se il risultato supera le misure massime; W H = misure finali */
    E.misure = function (c) {
        var D = B.doc, W = Math.max(D.w, Math.round(c.w)), H = Math.max(D.h, Math.round(c.h)), x = Math.min(W - D.w, Math.max(0, Math.round(-c.x))), y = Math.min(H - D.h, Math.max(0, Math.round(-c.y))), m = { sin: x, alto: y, des: W - D.w - x, basso: H - D.h - y };
        m.k = Math.min(1, B.LATO / Math.max(W, H), Math.sqrt(B.AREA / (W * H))); m.W = Math.max(1, m.k < 1 ? Math.floor(W * m.k) : W); m.H = Math.max(1, m.k < 1 ? Math.floor(H * m.k) : H); m.intere = W + ' × ' + H; m.uguale = W === D.w && H === D.h; return m;
    };
    function chiave(m) { return [m.sin, m.alto, m.des, m.basso].join(); }

    /* canvas del risultato, z pixel per ogni pixel finale. r = dove ci va l'immagine di adesso */
    function foglio(m, z) {
        var D = B.doc, c = B.canvas(m.W * z, m.H * z), s = m.k * z, x = Math.round(m.sin * s), y = Math.round(m.alto * s);
        return { c: c, r: { x: x, y: y, w: m.des ? Math.round(D.w * s) : c.width - x, h: m.basso ? Math.round(D.h * s) : c.height - y } };
    }
    /* mette dentro f quello che "disegna" fa nelle misure della tela, senza uscire dall'immagine di adesso */
    function dentro(f, disegna) {
        var x = f.c.getContext('2d'), r = f.r; x.save(); x.beginPath(); x.rect(r.x, r.y, r.w, r.h); x.clip(); x.imageSmoothingQuality = 'high'; x.setTransform(r.w / B.doc.w, 0, 0, r.h / B.doc.h, r.x, r.y); disegna(x, r); x.restore();
    }
    function sulLivello(x, l) { x.translate(l.x, l.y); x.rotate(l.rot); x.scale(l.sx, l.sy); }
    function bande(f) { var c = f.c, r = f.r; return [[0, 0, c.width, r.y], [0, r.y + r.h, c.width, c.height - r.y - r.h], [0, r.y, r.x, r.h], [r.x + r.w, r.y, c.width - r.x - r.w, r.h]].filter(function (b) { return b[2] > 0 && b[3] > 0; }); }
    function riempi(f, col) { var x = f.c.getContext('2d'); x.fillStyle = col; bande(f).forEach(function (b) { x.fillRect(b[0], b[1], b[2], b[3]); }); }
    /* maschere: la parte nuova prende il valore che c'e' sul bordo, cosi' una maschera sul cielo copre anche il cielo aggiunto */
    function allunga(f) {
        var x = f.c.getContext('2d'), c = f.c, r = f.r, p = Math.min(2, r.w - 1), q = Math.min(2, r.h - 1), o = B.canvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); x.imageSmoothingEnabled = false;
        if (r.x) x.drawImage(o, r.x + p, r.y, 1, r.h, 0, r.y, r.x + p, r.h); var d = r.x + r.w; if (d < c.width) x.drawImage(o, d - 1 - p, r.y, 1, r.h, d - p, r.y, c.width - d + p, r.h);
        o.getContext('2d').drawImage(c, 0, 0); if (r.y) x.drawImage(o, 0, r.y + q, c.width, 1, 0, 0, c.width, r.y + q); d = r.y + r.h; if (d < c.height) x.drawImage(o, 0, d - 1 - q, c.width, 1, 0, d - q, c.width, c.height - d + q); x.imageSmoothingEnabled = true;
    }
    /* l'immagine del livello copre tutta la tela? */
    function copre(l) { var D = B.doc, co = Math.cos(l.rot), se = Math.sin(l.rot); return [[0, 0], [D.w, 0], [D.w, D.h], [0, D.h]].every(function (p) { var x = p[0] - l.x, y = p[1] - l.y; return Math.abs((x * co + y * se) / l.sx) <= l.w / 2 + .6 && Math.abs((y * co - x * se) / l.sy) <= l.h / 2 + .6; }); }

    /* progetto allargato, a misura intera (fine = true) o ridotto per la prova. Restituisce { doc, usate }: le immagini nuove sono gia' registrate */
    async function costruisci(a, m, fine) {
        var l = B.livello(a.id), i = B.immagine(l.img), lato = Math.max(m.W, m.H), z, usate = [];
        if (fine) { z = 1 / (Math.max(Math.abs(l.sx), Math.abs(l.sy)) * m.k); z = z < 1.02 ? 1 : Math.max(1, Math.min(z, B.LATO / lato, Math.sqrt(B.AREA / (m.W * m.H)))); } else z = Math.min(1, PROVA / lato);
        function nuova(c, tipo) { var id = B.registra(B.nuovoId(), c, null, false, tipo); usate.push(id); return id; }
        var f = foglio(m, z), s = fine ? i.bmp : i.ant, kx = s.width / i.w, ky = s.height / i.h, col = E.tinta();
        dentro(f, function (x) { sulLivello(x, l); x.drawImage(s, (l.px || 0) * kx, (l.py || 0) * ky, l.w * kx, l.h * ky, -l.w / 2, -l.h / 2, l.w, l.h); });
        if (col) riempi(f, col); else await inventa(a, m, f, l, i);
        if (E.attiva !== a) return null;
        var n = JSON.parse(B.stato()), g = n.livelli.find(function (q) { return q.id === l.id; }), zm = Math.min(1, MASCHERA / lato, z);
        function maschera(id, pieno) {
            var q = foglio(m, zm); dentro(q, function (x) { sulLivello(x, l); x.drawImage(B.immagine(id).bmp, -l.w / 2 - (l.px || 0), -l.h / 2 - (l.py || 0), i.w, i.h); }); if (pieno) riempi(q, '#ffffff'); else allunga(q); return nuova(q.c);
        }
        var ZG = B.doc.zone || []; n.livelli.concat(n.zone || []).forEach(function (q) { q.x = (q.x + m.sin) * m.k; q.y = (q.y + m.alto) * m.k; q.sx *= m.k; q.sy *= m.k; });
        (n.zone || []).forEach(function (q, j) {
            var b = foglio(m, zm), o = Object.assign({}, ZG[j], { inv: false }); dentro(b, function (x, r) { B.mettiZona(x, o, null, r.w / B.doc.w, r.x, r.y, B.immagine(o.masc).bmp); }); allunga(b);
            Object.assign(q, { masc: nuova(b.c), x: m.W / 2, y: m.H / 2, w: b.c.width, h: b.c.height, sx: m.W / b.c.width, sy: m.H / b.c.height, rot: 0 });
        });
        if (l.masc) g.masc = maschera(l.masc, true); if (l.zone) g.zone = l.zone.map(function (q) { return Object.assign({}, q, { masc: maschera(q.masc) }); });
        g.img = nuova(f.c, (i.tipo === 'image/jpeg' || i.blob && i.blob.type === 'image/jpeg') && copre(l) && 'image/jpeg');
        Object.assign(g, { px: 0, py: 0, w: f.c.width, h: f.c.height, x: m.W / 2, y: m.H / 2, sx: m.W / f.c.width, sy: m.H / f.c.height, rot: 0 }); n.w = m.W; n.h = m.H;
        return { doc: n, usate: usate };
    }

    /* riempie le parti nuove di f. Le parti cancellate con la gomma o con Sfondo non si usano come esempio */
    async function inventa(a, m, f, l, i) {
        var r = f.r, o = f.c; if (l.masc) {
            var g = { c: B.canvas(o.width, o.height), r: r }; g.c.getContext('2d').drawImage(o, 0, 0); dentro(g, function (x) { x.globalCompositeOperation = 'destination-in'; sulLivello(x, l); x.drawImage(B.immagine(l.masc).bmp, -l.w / 2 - (l.px || 0), -l.h / 2 - (l.py || 0), i.w, i.h); }); o = g.c;
        }
        if (a.fatta !== chiave(m)) {
            var s = Math.min(1, Math.max(PICCOLA / Math.max(o.width, o.height), 24 / Math.min(r.w, r.h))), W = Math.max(1, Math.round(r.w * s)), H = Math.max(1, Math.round(r.h * s)), c = B.canvas(W, H), x = c.getContext('2d', { willReadFrequently: true }), t = B.canvas(r.w, r.h);
            t.getContext('2d').drawImage(o, -r.x, -r.y); x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, W, H);           /* prima si isola l'immagine: se no riducendola i bordi si mescolano col vuoto attorno */
            t.width = t.height = 1; var px = x.getImageData(0, 0, W, H).data, si = 0, tot = 0;
            for (var y = 0; y < H; y++) for (var u = 0; u < W; u++) if (r.x && u < 2 || r.y && y < 2 || m.des && u > W - 3 || m.basso && y > H - 3) { tot++; if (px[(y * W + u) * 4 + 3] >= 250) si++; }
            if (si < tot / 2) { var no = new Error('bordi vuoti'); no.tipo = 'vuoto'; throw no; }
            await chiedi(a, { cosa: 'cerca', px: px, w: W, h: H, sin: r.x * W / r.w, alto: r.y * H / r.h, des: (o.width - r.x - r.w) * W / r.w, basso: (o.height - r.y - r.h) * H / r.h }, [px.buffer]); if (E.attiva !== a) return; a.fatta = chiave(m);
        }
        var v = o.getContext('2d').getImageData(r.x, r.y, r.w, r.h).data, e = await chiedi(a, { cosa: 'rendi', px: v, w: r.w, h: r.h, sin: r.x, alto: r.y, des: o.width - r.x - r.w, basso: o.height - r.y - r.h }, [v.buffer]);
        var q = f.c.getContext('2d'); e.pezzi.forEach(function (p) { q.putImageData(new ImageData(p.px, p.w, p.h), p.x, p.y); });
    }
    function chiedi(a, d, passa) {
        return new Promise(function (ok, no) {
            if (!a.lav) { a.lav = new Worker('js/brushespandilav.js?v=' + w.CONFIG.versione); a.fatta = ''; } var l = a.lav;
            l.onmessage = function (e) { if (e.data.errore) no(new Error(e.data.errore)); else ok(e.data); }; l.onerror = function (e) { l.terminate(); if (a.lav === l) a.lav = null; no(new Error(e.message || 'lavoratore non partito')); }; l.postMessage(d, passa);
        });
    }
    function butta(a) { a.prov.forEach(B.scordaImmagine); a.prov = []; a.prova = null; }
    /* rifa' la prova per il riquadro c. Se se ne stava gia' facendo una, si lascia perdere quella */
    E.calcola = async function (c) {
        var a = E.attiva; if (!a) return; var m = E.misure(c), n = ++a.n; if (a.conto && a.lav) { a.lav.terminate(); a.lav = null; a.fatta = ''; }
        a.errore = ''; a.conto = false; if (m.uguale) { butta(a); E.suCambio(); return; }
        a.conto = true; E.suCambio();
        try {
            var p = await costruisci(a, m, false); if (!p) return; if (E.attiva !== a || a.n !== n) { p.usate.forEach(B.scordaImmagine); return; }
            butta(a); a.prov = p.usate; a.prova = { doc: p.doc, x: -m.sin, y: -m.alto, k: m.k };
        } catch (e) { if (E.attiva !== a || a.n !== n) return; butta(a); a.errore = e.tipo || 'altro'; if (!e.tipo) console.error(e); }
        a.conto = false; E.suCambio();
    };
    /* applica al progetto. Restituisce le misure, null se nel frattempo si e' chiuso lo strumento */
    E.conferma = async function (c) {
        var a = E.attiva, m = E.misure(c); if (m.uguale) return m;
        var p = await costruisci(a, m, true); if (!p) return null; if (E.attiva !== a) { p.usate.forEach(B.scordaImmagine); return null; }
        Object.assign(B.doc, p.doc); a.riuscita = true; return m;
    };
})(window);

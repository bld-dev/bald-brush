/* brushmaschera.js - maschere: zone della foto con regolazioni proprie.

   Le zone stanno in livello.zone oppure in doc.zone (Globale) e si applicano nell'ordine dell'elenco, sopra le regolazioni di tutto il resto:
     zona = { id, nome, masc, inv, sf, reg }        masc = immagine della maschera, opaca dove la zona c'e'; inv = vale il contrario (sfondo);
                                                    sf = bordo morbido da 0 a 100; reg = regolazioni (js/brushcolore.js)
     in Globale anche x y w h sx sy rot             posizione sulla tela, come per un livello: cosi' la zona segue ritagli e rotazioni
   Nei livelli la maschera copre tutta l'immagine del livello, anche la parte ritagliata.

   B.Maschera e' lo strumento che la crea e la corregge: pennello, tocchi (il modello riconosce l'oggetto) e bordo morbido.
   Il soggetto lo trova js/brushsfondo.js; oggetti e rifinitura dei bordi li calcola js/brushmascheralav.js. */
(function (w) {
    'use strict';
    var B = w.Brush, LATO = 2048, HF = 'https://huggingface.co/', MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/';
    /* modulo, colla e programma del motore, modello: [indirizzo, byte]. Il motore resta in MP: cambiando versione cambiano anche i byte */
    var FILE = [[MP + 'vision_bundle.mjs', 168229], [MP + 'wasm/vision_wasm_module_internal.js', 345266], [MP + 'wasm/vision_wasm_module_internal.wasm', 13793942],
        [HF + 'litert-community/MediaPipe-InteractiveSegmenter-MagicTouch/resolve/main/interactive_segmentation.task', 30525312]];
    B.ZONE = 8;                          /* quante zone al massimo per ogni livello e in Globale: ognuna rallenta un po' il disegno */

    /* ---------------- zone nel disegno ---------------- */
    B.nascosta = null;                   /* id della zona che si sta correggendo: intanto non si applica */
    B.zoneAttive = function (o) { return (o && o.zone || []).filter(function (z) { return z.id !== B.nascosta && B.Colore.serve(z.reg) && B.immagine(z.masc); }); };
    /* bordo morbido: maschera sfumata, tenuta pronta per le ultime zone usate */
    var morbide = new Map();
    function sfuma(c, sf, dove) { var l = Math.max(c.width, c.height); return B.Colore.applica(c, { fil: 'sfocatura', fi: 50 }, dove, l * sf / 100 * 3.4); }      /* a 100 la sfumatura e' larga circa un decimo dell'immagine */
    B.masch = function (z) {
        var i = B.immagine(z.masc); if (!z.sf) return i.bmp; var k = z.masc + '/' + z.sf, c = morbide.get(k); if (c) return c;
        if (morbide.size >= B.ZONE) morbide.delete(morbide.keys().next().value); c = sfuma(i.bmp, z.sf, null); morbide.set(k, c); return c;
    };
    B.scordaZone = function () { morbide.clear(); sopra = null; };
    var sopra = null;
    /* applica le zone di "o" al canvas c. metti(x, z, m) disegna la maschera m della zona z al suo posto; lato e area come in Colore.applica */
    B.conZone = function (c, o, lato, area, metti) {
        B.zoneAttive(o).forEach(function (z) {
            var m = B.masch(z), x, y; sopra = B.Colore.applica(c, z.reg, sopra, lato, area);
            function passa(x, dentro) { x.save(); x.globalCompositeOperation = dentro !== !!z.inv ? 'destination-in' : 'destination-out'; metti(x, z, m); x.restore(); }
            x = c.getContext('2d'); y = sopra.getContext('2d'); passa(y, true); passa(x, false);       /* si toglie dal vecchio quanto si aggiunge del nuovo: le parti trasparenti restano uguali */
            x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'lighter'; x.drawImage(sopra, 0, 0); x.restore();
        });
        if (sopra && Math.max(c.width, c.height) > 2600) sopra = null;      /* a misura intera pesa: non si tiene */
    };
    B.posto = function (x, q, k, ox, oy) { x.setTransform(k, 0, 0, k, ox, oy); x.translate(q.x, q.y); x.rotate(q.rot); x.scale(q.sx, q.sy); };
    /* disegna su x tutta la parte coperta dalla zona, in bianco: k = pixel per ogni pixel della tela, ox oy = angolo della tela.
       l = livello a cui appartiene, null = Globale; m = maschera, se non e' quella salvata */
    B.mettiZona = function (x, z, l, k, ox, oy, m) {
        var D = B.doc, i = l && B.immagine(l.img); m = m || B.masch(z);
        x.save(); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.setTransform(k, 0, 0, k, ox, oy); x.beginPath(); x.rect(0, 0, D.w, D.h); x.clip();
        if (l) { B.posto(x, l, k, ox, oy); x.beginPath(); x.rect(-l.w / 2, -l.h / 2, l.w, l.h); x.clip(); if (z.inv) x.fillRect(-l.w / 2, -l.h / 2, l.w, l.h); }
        else { if (z.inv) x.fillRect(0, 0, D.w, D.h); B.posto(x, z, k, ox, oy); }
        if (z.inv) x.globalCompositeOperation = 'destination-out';
        if (l) x.drawImage(m, -l.w / 2 - (l.px || 0), -l.h / 2 - (l.py || 0), i.w, i.h); else x.drawImage(m, -z.w / 2, -z.h / 2, z.w, z.h);
        x.restore();
    };
    /* copia delle zone per un livello duplicato: le maschere sono le stesse, le regolazioni no */
    B.copiaZone = function (l) { return l && l.map(function (z) { return Object.assign({}, z, { id: B.nuovoId(), reg: z.reg && Object.assign({}, z.reg) }); }); };
    /* zone lette da un progetto salvato: tiene solo quelle valide. masc(id) = maschera da usare, null se manca */
    B.pulisciZone = function (l, masc) {
        function num(v, min, max, base) { v = +v; return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : base; }
        var o = (Array.isArray(l) ? l : []).slice(0, B.ZONE).map(function (z) {
            var m = z && masc(z.masc); if (!m) return null; var q = { id: B.nuovoId(), nome: String(z.nome || '').slice(0, 60), masc: m, inv: !!z.inv, sf: Math.round(num(z.sf, 0, 100, 0)), reg: B.Colore.pulisci(z.reg) };
            if (z.w != null) Object.assign(q, { x: num(z.x, -1e5, 1e5, 0), y: num(z.y, -1e5, 1e5, 0), w: num(z.w, 1, 8192, 1), h: num(z.h, 1, 8192, 1), sx: num(z.sx, -1e3, 1e3, 1) || 1, sy: num(z.sy, -1e3, 1e3, 1) || 1, rot: num(z.rot, -1e3, 1e3, 0) });
            return q;
        }).filter(Boolean);
        return o.length ? o : null;
    };

    /* ---------------- strumento ---------------- */
    var M = B.Maschera = { attiva: null, modo: 'tocchi', recupera: true, largo: 40, morbida: 30, suCambio: function () {} };
    Object.defineProperty(M, 'grande', { get: function () { return M.modo === 'tocchi' ? 22 : M.largo; }, set: function (v) { M.largo = v; } });

    /* l = livello, null = Globale; z = zona da correggere, null = nuova. La maschera di lavoro e' sempre "diritta": opaca dov'e' la zona */
    M.inizia = function (l, z) {
        var D = B.doc, i = l && B.immagine(l.img), W = l ? i.w : D.w, H = l ? i.h : D.h, k = Math.min(1, LATO / Math.max(W, H)), m = B.canvas(W * k, H * k);
        M.attiva = { l: l && l.id, W: W, H: H, k: m.width / W, m: m, m0: B.canvas(m.width, m.height), m1: B.canvas(m.width, m.height), piena: !!z, cambiata: false, passate: [], tolte: [], ora: null, sf: z ? z.sf : 0, foto: null, lav: null, sfumata: null };
        if (z) {
            var x = M.attiva.m0.getContext('2d'), b = B.immagine(z.masc).bmp;
            if (l) { x.imageSmoothingQuality = 'high'; if (z.inv) { x.fillStyle = '#fff'; x.fillRect(0, 0, m.width, m.height); x.globalCompositeOperation = 'destination-out'; } x.drawImage(b, 0, 0, m.width, m.height); }
            else B.mettiZona(x, z, null, M.attiva.k, 0, 0, b);
        }
        rifai();
    };
    /* chiude; se z c'e' riceve la maschera e il bordo morbido */
    M.fine = function (z) {
        var a = M.attiva; M.attiva = null; if (!a) return; if (a.lav) a.lav.chiudi(); if (!z) return; z.sf = a.sf;
        if (!a.cambiata && !a.passate.length) return;
        if (invertita(a)) z.inv = !z.inv;               /* cosi' in Globale vale anche per le parti di tela aggiunte dopo, come per lo sfondo */
        var c = a.m; if (z.inv) { c = B.canvas(a.m.width, a.m.height); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-out'; x.drawImage(a.m, 0, 0); }
        z.masc = B.registra(B.nuovoId(), c, null, false);
        if (!a.l) Object.assign(z, { x: a.W / 2, y: a.H / 2, w: a.W, h: a.H, sx: 1, sy: 1, rot: 0 });
    };
    /* mette una maschera intera (canvas) come punto di partenza, null = vuota; le correzioni ricominciano */
    M.base = function (c) { var a = M.attiva; copia(c, a.m0); a.piena = !!c; a.cambiata = true; a.passate = []; a.tolte = []; rifai(); };
    M.vuota = function () { var a = M.attiva; return !a || !a.piena && !a.passate.length; };
    /* maschera finita, col bordo morbido: canvas opaco dove c'e' la zona */
    M.finita = function () { var a = M.attiva; if (a.sf && !a.sfumata) a.sfumata = sfuma(a.m, a.sf, null); return a.sf ? a.sfumata : a.m; };
    M.sfuma = function (v) { M.attiva.sf = v; M.attiva.sfumata = null; };
    /* dove cade il dito: livello o tela intera */
    M.dove = function () { var a = M.attiva, D = B.doc; return a.l ? B.livello(a.l) : { x: D.w / 2, y: D.h / 2, w: D.w, h: D.h, sx: 1, sy: 1, rot: 0 }; };
    /* parte coperta, da mostrare sopra l'immagine mentre si lavora */
    M.velo = function (x, k, ox, oy) {
        var a = M.attiva, l = a.l && B.livello(a.l), D = B.doc; if (a.sf && !a.sfumata) a.sfumata = sfuma(a.m, a.sf, null);
        B.mettiZona(x, { inv: false, x: D.w / 2, y: D.h / 2, w: D.w, h: D.h, sx: 1, sy: 1, rot: 0 }, l, k, ox, oy, a.sf ? a.sfumata : a.m);
    };

    /* m0 = maschera di partenza, m1 = con le correzioni finite, m = con anche quella in corso */
    function copia(da, a) { var x = a.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, a.width, a.height); if (da) { x.imageSmoothingQuality = 'high'; x.drawImage(da, 0, 0, a.width, a.height); } }
    /* una correzione migliorata (sopra) prende il posto di quella prima, che resta nell'elenco per poter annullare */
    function rifai() { var a = M.attiva; copia(a.m0, a.m1); a.passate.forEach(function (p, i) { var q = a.passate[i + 1]; if (!q || !q.sopra) applica(p, a.m1); }); copia(a.m1, a.m); a.sfumata = null; }
    function nuova(p) { var a = M.attiva, t = new B.Tratto(a.m.width, a.m.height, p.rx * a.k, p.ry * a.k, p.mor, '#ffffff'); return t; }
    function inMasc(l) { var k = M.attiva.k; return l.map(function (q) { return { x: q.x * k, y: q.y * k }; }); }
    function applica(p, dove, t) {
        var x = dove.getContext('2d'); if (p.m && p.intera) { copia(p.m, dove); return; }
        if (p.inverti) { x.globalCompositeOperation = 'source-out'; x.fillStyle = '#fff'; x.fillRect(0, 0, dove.width, dove.height); x.globalCompositeOperation = 'source-over'; return; }
        x.globalCompositeOperation = p.rec ? 'source-over' : 'destination-out';
        if (p.m) x.drawImage(p.m, 0, 0); else { if (!t) { t = nuova(p); t.punti(inMasc(p.punti), 0); } t.metti(x); }
        x.globalCompositeOperation = 'source-over';
    }
    function mostra(p, n) { var a = M.attiva; p.t.punti(inMasc(p.punti), n); copia(a.m1, a.m); applica(p, a.m, p.t); a.sfumata = null; }
    M.giu = function (p, rx, ry) {
        var a = M.attiva; if (M.occupata()) return; a.ora = { rec: M.recupera, rx: rx, ry: ry, mor: M.morbida, punti: [p], tocco: M.modo === 'tocchi' };
        if (!a.ora.tocco) { a.ora.t = nuova(a.ora); mostra(a.ora, 0); }
    };
    M.muovi = function (l) { var a = M.attiva, p = a && a.ora; if (!p) return; var n = p.punti.length; p.punti.push.apply(p.punti, l); if (p.t) mostra(p, n); };
    M.su = function () {
        var a = M.attiva, p = a && a.ora; if (!p) return; a.ora = null;
        if (p.tocco) { tocca(p); return; }
        p.t = null; copia(a.m, a.m1); a.passate.push(p); a.tolte = [];
    };
    M.lascia = function () { var a = M.attiva; if (a && a.ora) { a.ora = null; rifai(); } };
    M.puo = function (n) { var a = M.attiva; return !!a && !M.occupata() && !!(n < 0 ? a.passate : a.tolte).length; };
    M.passo = function (n) { var a = M.attiva; if (!M.puo(n)) return; if (n < 0) a.tolte.push(a.passate.pop()); else a.passate.push(a.tolte.pop()); rifai(); };

    /* Inverti: seleziona tutto quello che era fuori. Vale come una correzione, quindi si annulla; toccandolo due volte di seguito si torna a prima */
    function invertita(a) { return a.passate.filter(function (p) { return p.inverti; }).length % 2 === 1; }
    M.invertita = function () { return !!M.attiva && invertita(M.attiva); };
    M.inverti = function () {
        var a = M.attiva, p = a && a.passate[a.passate.length - 1]; if (M.vuota() || M.occupata() || a.ora) return;
        if (p && p.inverti) M.passo(-1); else { a.passate.push({ inverti: true }); a.tolte = []; rifai(); } M.suCambio();
    };

    /* ---------------- lavoratore ---------------- */
    function lavoratore() {
        var l = new Worker('js/brushmascheralav.js?v=' + w.CONFIG.versione, { type: 'module' }), attese = new Map(), n = 0, indirizzi = [], fermo = false;
        function ferma(tipo, s) { if (fermo) return; fermo = true; l.terminate(); indirizzi.forEach(function (u) { URL.revokeObjectURL(u); }); attese.forEach(function (q) { q[1](errore(tipo, s)); }); attese.clear(); }
        l.onerror = function (e) { ferma('calcolo', e.message || 'lavoratore non partito'); };
        l.onmessage = function (e) { var q = attese.get(e.data.n); if (!q) return; attese.delete(e.data.n); if (e.data.errore) q[1](errore('calcolo', e.data.errore)); else q[0](e.data); };
        return {
            chiedi: function (d, passa) { return new Promise(function (ok, no) { if (fermo) { no(errore('fermato', '')); return; } d.n = ++n; attese.set(n, [ok, no]); l.postMessage(d, passa || []); }); },
            indirizzo: function (dati, tipo) { var u = URL.createObjectURL(new Blob([dati], { type: tipo })); indirizzi.push(u); return u; },
            chiudi: function () { ferma('fermato', ''); }, fermo: function () { return fermo; }
        };
    }
    function errore(tipo, s) { var x = new Error(s); x.tipo = tipo; return x; }
    function lav(a) { if (!a.lav || a.lav.fermo()) { a.lav = lavoratore(); a.guida = a.pronto = null; } return a.lav; }
    /* foto su cui si lavora, senza le zone e senza le regolazioni, grande come la maschera; su bianco dove e' trasparente */
    M.foto = function () {
        var a = M.attiva; if (a.foto) return a.foto; var c = B.canvas(a.m.width, a.m.height), x = c.getContext('2d', { willReadFrequently: true }), l = a.l && B.livello(a.l); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff';
        x.fillRect(0, 0, c.width, c.height); if (l) x.drawImage(B.resa(Object.assign({}, l, { id: '-', reg: null, zone: null }), true), 0, 0, c.width, c.height); else B.disegna(x, a.k, 0, 0);
        return (a.foto = c);
    };
    function pixel(c) { return c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height); }
    function guida(a) { var l = lav(a); if (!a.guida) { var f = pixel(M.foto()); a.guida = l.chiedi({ k: 'guida', pixel: f.data, W: f.width, H: f.height }, [f.data.buffer]); } return a.guida; }
    function inCanvas(a, m) { var c = B.canvas(a.m.width, a.m.height); c.getContext('2d').putImageData(new ImageData(m, c.width, c.height), 0, 0); return c; }
    /* porta sui bordi veri della foto una maschera trovata altrove: r = { maschera (RGBA), W, H } -> canvas */
    M.rifinisci = async function (r) {
        var a = M.attiva, m = new Uint8Array(r.W * r.H); for (var i = 0; i < m.length; i++) m[i] = r.maschera[i * 4 + 3];
        await guida(a); return inCanvas(a, (await lav(a).chiedi({ k: 'rifinisci', m: m, w: r.W, h: r.H }, [m.buffer])).m);
    };

    /* ---------------- tocchi ---------------- */
    M.occupata = function () { var a = M.attiva; return !!(a && a.conto); };
    M.pronto = function () { return B.Sfondo.salvati(FILE); };
    /* prepara il riconoscimento degli oggetti: scarica quel che manca e studia la foto. Se e' gia' pronto non fa niente.
       avviso(parte) = scaricamento, avviso(null) = preparazione. Errori come in js/brushsfondo.js */
    M.prepara = function (avviso) {
        var a = M.attiva; if (a.pronto && !a.lav.fermo()) return a.pronto;
        var stop = new AbortController(), l = lav(a), p = a.pronto = (async function () {
            var d = await B.Sfondo.prendi(FILE, stop.signal, function (q) { if (M.attiva === a) avviso(q); else stop.abort(); });
            if (M.attiva !== a) throw errore('fermato', ''); avviso(null); await guida(a);
            await l.chiedi({ k: 'avvia', modulo: l.indirizzo(d[0], 'text/javascript'), colla: l.indirizzo(d[1], 'text/javascript'), wasm: l.indirizzo(d[2], 'application/wasm'), modello: d[3] }, [d[3]]);
            var k = Math.min(1, 1024 / Math.max(a.m.width, a.m.height)), c = B.canvas(a.m.width * k, a.m.height * k), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(M.foto(), 0, 0, c.width, c.height);
            var f = pixel(c); await l.chiedi({ k: 'foto', pixel: f.data, w: f.width, h: f.height }, [f.data.buffer]); a.vista = '';
        })();
        p.catch(function () { if (a.pronto === p) a.pronto = null; }); return p;
    };
    M.suTocco = async function (fai) { await fai(); };               /* js/baldbrush.js ci mette intorno messaggi ed errori */
    /* prepara la vista per il modello: z = riquadro { x, y, w, h } in pixel dell'immagine, visto da vicino; null = tutta la foto */
    async function guarda(a, z) {
        var k = z ? [z.x, z.y, z.w, z.h].join() : ''; if (a.vista === k) return; a.vista = null;
        var q = z || { x: 0, y: 0, w: a.W, h: a.H }, r = Math.min(z ? 4 : 1, 1024 / Math.max(q.w, q.h)), c = B.canvas(q.w * r, q.h * r), x = c.getContext('2d', { willReadFrequently: true }), l = a.l && B.livello(a.l), sx = c.width / q.w, sy = c.height / q.h;
        x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        if (!z) x.drawImage(M.foto(), 0, 0, c.width, c.height);
        else if (l) x.drawImage(B.resa(Object.assign({}, l, { id: '-', reg: null, zone: null }), true), -q.x * sx, -q.y * sy, a.W * sx, a.H * sy); else B.disegna(x, sx, -q.x * sx, -q.y * sy, true);
        var f = pixel(c), g = z && f.data.slice(); await a.lav.chiedi({ k: 'foto', pixel: f.data, w: f.width, h: f.height }, [f.data.buffer]);
        if (z) await a.lav.chiedi({ k: 'guida', g: 1, pixel: g, W: f.width, H: f.height }, [g.buffer]); a.vista = k;
    }
    /* cerca l'oggetto indicato dai tocchi l; z come sopra -> { c: maschera, coperto } */
    async function cerca(a, l, insieme, z) {
        await guarda(a, z); if (M.attiva !== a) throw errore('fermato', ''); var q = z || { x: 0, y: 0, w: a.W, h: a.H };
        function tra(v) { return Math.min(1, Math.max(0, v)); }
        var r = await a.lav.chiedi({ k: 'tocchi', g: z ? 1 : 0, tratti: l.map(function (p) { return { brushMode: insieme && !p.rec ? 2 : 1, point: p.punti.map(function (u) { return { x: tra((u.x - q.x) / q.w), y: tra((u.y - q.y) / q.h) }; }), isCompleted: true }; }) });
        if (M.attiva !== a) throw errore('fermato', ''); if (!z) return { c: inCanvas(a, r.m), coperto: r.coperto };
        var k = Math.min(4, 1024 / Math.max(q.w, q.h)), p = B.canvas(q.w * k, q.h * k), o = B.canvas(a.m.width, a.m.height), x = o.getContext('2d'); p.getContext('2d').putImageData(new ImageData(r.m, p.width, p.height), 0, 0);
        x.imageSmoothingQuality = 'high'; x.drawImage(p, q.x * a.k, q.y * a.k, q.w * a.k, q.h * a.k); return { c: o, coperto: r.coperto };
    }
    /* riquadro attorno all'oggetto gia' trovato (m) e ai tocchi, con un po' di margine. Contano solo le parti della maschera che toccano il dito */
    function attorno(a, m, l) {
        var k = 256 / Math.max(a.W, a.H), c = B.canvas(a.W * k, a.H * k), W = c.width, H = c.height, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0, W, H);
        var d = x.getImageData(0, 0, W, H).data, visti = new Uint8Array(W * H), pila = [], x0 = W, y0 = H, x1 = -1, y1 = -1;
        function conta(X, Y) { if (X < x0) x0 = X; if (Y < y0) y0 = Y; if (X > x1) x1 = X; if (Y > y1) y1 = Y; }
        l.forEach(function (p) { p.punti.forEach(function (u) { var X = Math.min(W - 1, Math.max(0, Math.floor(u.x * k))), Y = Math.min(H - 1, Math.max(0, Math.floor(u.y * k))); conta(X, Y); pila.push(X, Y); }); });
        while (pila.length) {
            var Y = pila.pop(), X = pila.pop(), i = Y * W + X; if (visti[i]) continue; visti[i] = 1; if (d[i * 4 + 3] < 128) continue; conta(X, Y);
            if (X) pila.push(X - 1, Y); if (X < W - 1) pila.push(X + 1, Y); if (Y) pila.push(X, Y - 1); if (Y < H - 1) pila.push(X, Y + 1);
        }
        var w = (x1 - x0 + 1) / k, h = (y1 - y0 + 1) / k, g = Math.max(w, h) * .2 + 2 / k, s = Math.max(0, x0 / k - g), t = Math.max(0, y0 / k - g), z = { x: Math.round(s), y: Math.round(t) };
        z.w = Math.round(Math.min(a.W, (x1 + 1) / k + g)) - z.x; z.h = Math.round(Math.min(a.H, (y1 + 1) / k + g)) - z.y; return z;
    }
    function dentro(z, p) { return p.punti.every(function (u) { return u.x >= z.x && u.y >= z.y && u.x <= z.x + z.w && u.y <= z.y + z.h; }); }
    /* tocchi che formano un oggetto solo, senza ripetere quelli migliorati */
    function diBase(l) { return l.filter(function (q) { return !q.sopra; }); }
    /* fa partire un calcolo che aggiunge una correzione; intanto non si tocca altro */
    function lancia(fai) {
        var a = M.attiva; a.conto = true;
        M.suTocco(async function (avviso) {
            await M.prepara(avviso); if (M.attiva !== a) throw errore('fermato', ''); var p = await fai(a); if (M.attiva !== a) throw errore('fermato', '');
            a.passate.push(p); a.tolte = []; rifai();
        }).finally(function () { a.conto = false; if (M.attiva === a) M.suCambio(); });
    }
    /* il tocco p: partendo da niente i tocchi formano insieme un oggetto solo; se c'e' gia' una maschera, l'oggetto toccato si aggiunge o si toglie.
       Se l'oggetto e' gia' stato migliorato si continua a guardarlo da vicino */
    function tocca(p) {
        var a = M.attiva, prima = a.passate[a.passate.length - 1], insieme = !a.piena && a.passate.every(function (q) { return q.tocco; }), l = insieme ? diBase(a.passate).concat(p) : [p]; if (insieme && !p.rec && !prima) return;
        lancia(async function () {
            var z = insieme && prima && prima.zoom || null; if (z && !dentro(z, p)) z = attorno(a, prima.m, l);
            var r = await cerca(a, l, insieme, z); if (r.coperto < .0002 && p.rec) throw errore('niente', ''); p.m = r.c; p.intera = insieme; p.zoom = z; return p;
        });
    }
    /* Migliora: l'ultimo oggetto toccato si cerca di nuovo guardando solo la parte di foto che lo contiene, alla massima definizione */
    M.migliorabile = function () { var a = M.attiva, p = a && a.passate[a.passate.length - 1]; return !!(p && p.tocco && !p.zoom); };
    M.migliora = function () {
        if (!M.migliorabile() || M.occupata()) return;
        lancia(async function (a) {
            var p = a.passate[a.passate.length - 1], l = p.intera ? diBase(a.passate) : [p], z = attorno(a, p.m, l); if (z.w * z.h > a.W * a.H * .8) throw errore('grande', '');
            var r = await cerca(a, l, p.intera, z); if (r.coperto < .005) throw errore('peggio', ''); return { rec: p.rec, tocco: true, punti: p.punti, m: r.c, intera: p.intera, zoom: z, sopra: true };
        });
    };
})(window);

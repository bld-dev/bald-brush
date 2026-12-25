/* brushgomma.js - gomma: cancella e ripristina parti di un livello col dito.

   Le parti cancellate stanno in una maschera a parte (livello.masc = id di un'immagine: opaca dove il livello si vede). La foto resta
   intera, quindi si puo' ripristinare anche riaprendo il progetto. Ogni passata del dito si puo' annullare finche' lo strumento e' aperto. */
(function (w) {
    'use strict';
    var B = w.Brush, G = B.Gomma = { recupera: false, grande: 40, morbida: 30, attiva: null }, LATO = 2048, timbri = {};

    function pieno(c) { var x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
    G.inizia = function (l) {
        var i = B.immagine(l.img), k = Math.min(1, LATO / Math.max(i.w, i.h)), m = B.canvas(i.w * k, i.h * k), m0 = B.canvas(m.width, m.height), base = B.resa(Object.assign({}, l, { masc: null }), true);
        var x = m0.getContext('2d'); if (l.masc) x.drawImage(B.immagine(l.masc).bmp, 0, 0, m.width, m.height); else pieno(m0);
        G.attiva = { id: l.id, m: m, m0: m0, m1: B.canvas(m.width, m.height), base: base, fuori: B.canvas(base.width, base.height), i: i, passate: [], tolte: [], ora: null }; rifai();
    };
    G.fine = function (l) {              /* l = livello a cui dare la maschera, niente = si lascia com'era */
        var a = G.attiva; G.attiva = null; G.dito = null; if (!a || !l || !a.passate.length) return;
        l.masc = a.passate[a.passate.length - 1].tutto ? null : B.registra(B.nuovoId(), a.m, null, false);
    };
    /* aggiorna il risultato solo nel rettangolo toccato (in pixel della foto) */
    function aggiorna(x0, y0, x1, y1) {
        var a = G.attiva, k = a.base.width / a.i.w, q = a.m.width / a.i.w, X = Math.max(0, Math.floor(x0 * k) - 2), Y = Math.max(0, Math.floor(y0 * k) - 2), W = Math.min(a.base.width, Math.ceil(x1 * k) + 2) - X, H = Math.min(a.base.height, Math.ceil(y1 * k) + 2) - Y;
        if (W <= 0 || H <= 0) return;
        var x = a.fuori.getContext('2d'), f = q / k; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.clearRect(X, Y, W, H); x.drawImage(a.base, X, Y, W, H, X, Y, W, H);
        x.globalCompositeOperation = 'destination-in'; x.drawImage(a.m, 0, 0, a.m.width, a.m.height, 0, 0, a.m.width / f, a.m.height / f); x.restore();
    }
    /* m0 = maschera all'apertura, m1 = con le passate finite, m = con anche quella in corso */
    function copia(da, a) { var x = a.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(da, 0, 0); x.globalCompositeOperation = 'source-over'; }
    function rifai() {
        var a = G.attiva; copia(a.m0, a.m1);
        a.passate.forEach(function (p) { if (p.tutto) { pieno(a.m1); return; } var t = nuova(p); t.punti(p.punti, 0); applica(t, p, a.m1); }); copia(a.m1, a.m); aggiorna(0, 0, a.i.w, a.i.h);
    }
    function nuova(p) { var a = G.attiva, k = a.m.width / a.i.w, t = new B.Tratto(a.m.width, a.m.height, p.rx * k, p.ry * k, p.mor, '#ffffff'), punti = t.punti; t.punti = function (l, n) { punti.call(t, l.map(function (q) { return { x: q.x * k, y: q.y * k }; }), n); }; return t; }
    function applica(t, p, dove, r) { var x = dove.getContext('2d'); x.globalCompositeOperation = p.rec ? 'source-over' : 'destination-out'; t.metti(x, r); x.globalCompositeOperation = 'source-over'; }
    /* rettangolo toccato dai punti l, in pixel della foto */
    function zona(p, l) { var X = l.map(function (q) { return q.x; }), Y = l.map(function (q) { return q.y; }); return [Math.min.apply(0, X) - p.rx, Math.min.apply(0, Y) - p.ry, Math.max.apply(0, X) + p.rx, Math.max.apply(0, Y) + p.ry]; }
    function segna(p, n) {
        var a = G.attiva, k = a.m.width / a.i.w, z = zona(p, p.punti.slice(Math.max(0, n - 1))), x = a.m.getContext('2d'); p.t.punti(p.punti, n);
        var X = Math.floor(z[0] * k) - 2, Y = Math.floor(z[1] * k) - 2, r = [X, Y, Math.ceil(z[2] * k) + 2 - X, Math.ceil(z[3] * k) + 2 - Y];
        x.save(); x.beginPath(); x.rect(r[0], r[1], r[2], r[3]); x.clip(); x.clearRect(r[0], r[1], r[2], r[3]); x.drawImage(a.m1, 0, 0); x.restore(); applica(p.t, p, a.m, r); aggiorna(z[0], z[1], z[2], z[3]);
    }
    function timbro(mor) {               /* disegno della punta per l'anteprima: stesso bordo di js/brushtratto.js */
        if (timbri[mor]) return timbri[mor]; var c = B.canvas(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 127), d = Math.min(.985, 1 - mor / 100);
        g.addColorStop(0, '#fff'); for (var n = 0; n <= 8; n++) { var t = n / 8; g.addColorStop(d + (1 - d) * t, 'rgba(255,255,255,' + (1 - t * t * (3 - 2 * t)) + ')'); }
        x.fillStyle = g; x.fillRect(0, 0, 256, 256); return (timbri[mor] = c);
    }
    G.timbro = timbro;
    /* punto in pixel della foto; rx ry = mezza larghezza e altezza della punta, diverse se il livello e' stato allungato */
    G.giu = function (p, rx, ry) { var o = { rec: G.recupera, mor: G.morbida, rx: rx, ry: ry, punti: [p] }; G.attiva.ora = o; o.t = nuova(o); segna(o, 0); };
    G.muovi = function (l) { var a = G.attiva, p = a && a.ora; if (!p) return; var n = p.punti.length; p.punti.push.apply(p.punti, l); segna(p, n); };
    G.su = function () { var a = G.attiva; if (!a || !a.ora) return; copia(a.m, a.m1); a.ora.t = null; a.passate.push(a.ora); a.ora = null; a.tolte = []; };
    G.lascia = function () { var a = G.attiva; if (a && a.ora) { a.ora = null; rifai(); } };           /* e' arrivato il secondo dito: la passata non vale */
    G.tutto = function () { var a = G.attiva; a.passate.push({ tutto: true }); a.tolte = []; rifai(); };
    G.puo = function (n) { var a = G.attiva; return !!a && !!(n < 0 ? a.passate : a.tolte).length; };
    G.passo = function (n) { var a = G.attiva; if (!G.puo(n)) return; if (n < 0) a.tolte.push(a.passate.pop()); else a.passate.push(a.tolte.pop()); rifai(); };
})(window);

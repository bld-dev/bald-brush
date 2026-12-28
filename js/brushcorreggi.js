/* brushcorreggi.js - Correzione: toglie macchie e piccoli oggetti (modo "auto") o copia una zona in un'altra (modo "timbro").

   Lavora su una copia dell'immagine del livello: l'originale resta com'era, quindi annulla funziona. Finche' lo strumento e' aperto la copia
   si modifica sul posto (e' l'unica eccezione alla regola di js/brushdoc.js) e ogni passata si puo' annullare. */
(function (w) {
    'use strict';
    var B = w.Brush, G = B.Correzione = { modo: 'auto', grande: 34, morbida: 40, attiva: null, suCambio: function () {} }, LATO = 2048, VICINO = 1400;

    function copia(s) { var c = B.canvas(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); return c; }
    /* attiva = { id, c, prima, i, k, passate, tolte, ora, fonte, scarto, conto }     c = immagine in lavoro, prima = com'era all'inizio della passata;
       k = pixel della maschera per ogni pixel dell'immagine; fonte = punto da cui copia il timbro; scarto = distanza tra fonte e dito */
    G.inizia = function (l) {
        var v = B.immagine(l.img), c = copia(v.bmp), id = B.registra(B.nuovoId(), c, null, false, v.tipo || v.blob && v.blob.type === 'image/jpeg' && 'image/jpeg'); l.img = id;
        G.attiva = { id: l.id, c: c, prima: copia(v.bmp), i: B.immagine(id), k: Math.min(1, LATO / Math.max(c.width, c.height)), passate: [], tolte: [], ora: null, fonte: null, scarto: null, conto: null, lav: null };
    };
    G.dove = function () { return B.livello(G.attiva.id); };
    /* restituisce true se c'e' qualcosa da tenere */
    G.fine = function () { var a = G.attiva; G.attiva = null; if (!a) return false; if (a.lav) a.lav.terminate(); a.prima.width = a.prima.height = 1; return a.passate.length > 0; };
    G.occupata = function () { return !!(G.attiva && G.attiva.conto); };
    /* il pezzo r = [x, y, w, h] dell'immagine e' cambiato: si aggiorna anche la copia ridotta */
    function cambiato(r) {
        var a = G.attiva, i = a.i; i.ver = (i.ver || 0) + 1; i.alfa = null; if (i.ant === i.bmp) return; var k = i.ant.width / i.w, q = i.ant.height / i.h, x = i.ant.getContext('2d'), X = Math.floor(r[0] * k) - 1, Y = Math.floor(r[1] * q) - 1, W = Math.ceil(r[2] * k) + 3, H = Math.ceil(r[3] * q) + 3;
        x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.clearRect(X, Y, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(a.c, 0, 0, i.ant.width, i.ant.height); x.restore();
    }
    function limiti(l, r) {              /* rettangolo toccato, dentro l'immagine; null se e' fuori */
        var a = G.attiva, X = l.map(function (q) { return q.x; }), Y = l.map(function (q) { return q.y; }), x = Math.max(0, Math.floor(Math.min.apply(0, X) - r[0]) - 2), y = Math.max(0, Math.floor(Math.min.apply(0, Y) - r[1]) - 2), W = Math.min(a.c.width, Math.ceil(Math.max.apply(0, X) + r[0]) + 2) - x, H = Math.min(a.c.height, Math.ceil(Math.max.apply(0, Y) + r[1]) + 2) - y; return W > 0 && H > 0 ? [x, y, W, H] : null;
    }
    function pezzo(c, r) { var o = B.canvas(r[2], r[3]); o.getContext('2d').drawImage(c, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); return o; }
    function posa(c, o, r) { var x = c.getContext('2d'); x.clearRect(r[0], r[1], r[2], r[3]); x.drawImage(o, r[0], r[1]); }
    function segna(p, n) { var k = G.attiva.k; p.t.punti(p.punti.map(function (q) { return { x: q.x * k, y: q.y * k }; }), n); }
    /* disegna la maschera della passata su x, che mostra il pezzo r */
    function maschera(x, p, r) { var k = G.attiva.k, m = p.t; x.imageSmoothingQuality = 'high'; x.drawImage(m.c, -r[0], -r[1], m.c.width / m.k / k, m.c.height / m.k / k); }
    function timbra(r) {
        var a = G.attiva, p = a.ora, o = B.canvas(r[2], r[3]), x = o.getContext('2d'); maschera(x, p, r); x.globalCompositeOperation = 'source-in'; x.drawImage(a.prima, a.scarto.x - r[0], a.scarto.y - r[1]);
        var y = a.c.getContext('2d'); y.save(); y.beginPath(); y.rect(r[0], r[1], r[2], r[3]); y.clip(); y.clearRect(r[0], r[1], r[2], r[3]); y.drawImage(a.prima, 0, 0); y.drawImage(o, r[0], r[1]); y.restore(); cambiato(r);
    }
    G.giu = function (q, rx, ry) {
        var a = G.attiva; if (a.conto) return; if (G.modo === 'timbro' && !a.fonte) { a.scelta = true; a.fonte = q; a.scarto = null; return; }
        var k = a.k, p = a.ora = { punti: [q], r: [rx, ry], t: new B.Tratto(a.c.width * k, a.c.height * k, rx * k, ry * k, G.modo === 'timbro' ? G.morbida : 25, '#ffffff'), timbro: G.modo === 'timbro' };
        if (p.timbro && !a.scarto) a.scarto = { x: Math.round(q.x - a.fonte.x), y: Math.round(q.y - a.fonte.y) };
        segna(p, 0); if (p.timbro) { var r = limiti([q], p.r); if (r) timbra(r); }
    };
    G.muovi = function (l) {
        var a = G.attiva, p = a && a.ora; if (a && a.scelta) { a.fonte = l[l.length - 1]; return; } if (!p) return;
        var n = p.punti.length; p.punti.push.apply(p.punti, l); segna(p, n); if (p.timbro) { var r = limiti(p.punti.slice(n - 1), p.r); if (r) timbra(r); }
    };
    G.su = function () {
        var a = G.attiva, p = a && a.ora; if (!a) return; if (a.scelta) { a.scelta = false; G.suCambio(); return; } if (!p) return; var r = limiti(p.punti, p.r); a.ora = null; if (!r) return;
        if (p.timbro) finita(r, pezzo(a.c, r)); else cura(p, r);
    };
    function finita(r, dopo) { var a = G.attiva; a.passate.push({ r: r, prima: pezzo(a.prima, r), dopo: dopo }); a.tolte = []; if (a.passate.length > 40) a.passate.shift(); posa(a.prima, dopo, r); }
    /* e' arrivato il secondo dito: la passata non vale */
    G.lascia = function () { var a = G.attiva; if (!a) return; if (a.scelta) { a.scelta = false; a.fonte = null; } if (!a.ora) return; var p = a.ora, r = limiti(p.punti, p.r); a.ora = null; if (p.timbro && r) { posa(a.c, pezzo(a.prima, r), r); cambiato(r); } };
    G.puo = function (n) { var a = G.attiva; return !!a && !a.conto && !!(n < 0 ? a.passate : a.tolte).length; };
    G.passo = function (n) { var a = G.attiva, p; if (!G.puo(n)) return; if (n < 0) a.tolte.push(p = a.passate.pop()); else a.passate.push(p = a.tolte.pop()); var o = n < 0 ? p.prima : p.dopo; posa(a.c, o, p.r); posa(a.prima, o, p.r); cambiato(p.r); };
    G.nuovaFonte = function () { var a = G.attiva; if (a) a.fonte = a.scarto = null; };
    /* punto da cui si sta copiando, in pixel dell'immagine */
    G.segno = function () { var a = G.attiva, p = a && a.ora; if (!a || !a.fonte || G.modo !== 'timbro') return null; if (!p || !a.scarto) return a.fonte; var q = p.punti[p.punti.length - 1]; return { x: q.x - a.scarto.x, y: q.y - a.scarto.y }; };
    /* parte che si sta correggendo, colorata sopra l'immagine */
    G.velo = function (x, k, ox, oy) { var a = G.attiva, p = a && (a.ora || a.conto), l = a && G.dove(); if (!p || p.timbro || !l) return; B.posto(x, l, k, ox, oy); x.drawImage(p.t.c, -l.w / 2 - (l.px || 0), -l.h / 2 - (l.py || 0), p.t.c.width / p.t.k / a.k, p.t.c.height / p.t.k / a.k); };

    async function cura(p, r) {
        var a = G.attiva; a.conto = p; G.suCambio();
        try {
            var m = Math.max(36, Math.round(Math.max(r[2], r[3]) * .9)), x0 = Math.max(0, r[0] - m), y0 = Math.max(0, r[1] - m), z = [x0, y0, Math.min(a.c.width, r[0] + r[2] + m) - x0, Math.min(a.c.height, r[1] + r[3] + m) - y0], s = Math.min(1, VICINO / Math.max(z[2], z[3]));
            var W = Math.max(1, Math.round(z[2] * s)), H = Math.max(1, Math.round(z[3] * s)), f = B.canvas(W, H), x = f.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(a.prima, z[0], z[1], z[2], z[3], 0, 0, W, H); var px = x.getImageData(0, 0, W, H).data;
            var g = B.canvas(z[2], z[3]); maschera(g.getContext('2d'), p, z); var y = B.canvas(W, H).getContext('2d', { willReadFrequently: true }); y.drawImage(g, 0, 0, W, H); var d = y.getImageData(0, 0, W, H).data, bu = new Uint8Array(W * H); for (var i = 0; i < bu.length; i++) bu[i] = d[i * 4 + 3] > 0 ? 1 : 0;
            var e = await chiedi(a, { px: px, m: bu, w: W, h: H }, [px.buffer, bu.buffer]); if (G.attiva !== a) return;
            x.globalCompositeOperation = 'source-over'; x.putImageData(new ImageData(e, W, H), 0, 0); var o = B.canvas(z[2], z[3]), q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(g, 0, 0); q.globalCompositeOperation = 'source-in'; q.drawImage(f, 0, 0, z[2], z[3]);
            var u = a.c.getContext('2d'); u.save(); u.globalCompositeOperation = 'source-atop'; u.drawImage(o, z[0], z[1]); u.restore(); finita(r, pezzo(a.c, r)); cambiato(r); a.conto = null; G.suCambio();
        } catch (e) { if (G.attiva !== a) return; a.conto = null; G.suCambio(e); }
    }
    function chiedi(a, d, passa) {
        return new Promise(function (ok, no) {
            if (!a.lav) a.lav = new Worker('js/brushcorreggilav.js?v=' + w.CONFIG.versione); var l = a.lav;
            l.onmessage = function (e) { if (e.data.errore) no(new Error(e.data.errore)); else ok(e.data.px); }; l.onerror = function (e) { l.terminate(); a.lav = null; no(new Error(e.message || 'lavoratore non partito')); }; l.postMessage(d, passa);
        });
    }
})(window);

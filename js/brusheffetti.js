/* brusheffetti.js - contorno, ombra, cornice e angoli arrotondati.

   Stanno in livello.fx oppure in doc.fx (tutta l'immagine: solo cornice e angoli), con i soli valori diversi da quelli di partenza; null = nessuno:
     cs cc         contorno attorno al soggetto: spessore, colore
     os od om oa oc   ombra: intensita', distanza, morbidezza, direzione in gradi (0 = a destra, 90 = in basso), colore
     fs fc         cornice lungo i bordi: spessore, colore
     ra            angoli arrotondati
   L'oggetto fx non si modifica mai: E.metti ne crea uno nuovo, cosi' annulla e duplica funzionano da soli.
   Le misure sono in proporzione al livello: ingrandendolo crescono insieme a lui. */
(function (w) {
    'use strict';
    var B = w.Brush, E = B.Effetti = {}, LATO = 1400;
    /* [sigla, minimo, massimo, valore di partenza]; colori: [sigla, valore di partenza] */
    var NUMERI = [['cs', 0, 100, 0], ['os', 0, 100, 0], ['od', 0, 100, 25], ['om', 0, 100, 40], ['oa', 0, 360, 45], ['fs', 0, 100, 0], ['ra', 0, 100, 0]], TINTE = [['cc', '#ffffff'], ['oc', '#000000'], ['fc', '#ffffff']];
    E.valore = function (f, k) { if (f && k in f) return f[k]; var n = NUMERI.find(function (x) { return x[0] === k; }); return n ? n[3] : TINTE.find(function (x) { return x[0] === k; })[1]; };
    E.pulisci = function (f) {
        var o = {}; if (!f || typeof f !== 'object') return null;
        NUMERI.forEach(function (x) { if (f[x[0]] == null) return; var n = Math.round(+f[x[0]]); if (Number.isFinite(n)) { n = Math.min(x[2], Math.max(x[1], n)); if (n !== x[3]) o[x[0]] = n; } });
        TINTE.forEach(function (x) { if (/^#[0-9a-f]{6}$/i.test(f[x[0]]) && f[x[0]] !== x[1]) o[x[0]] = f[x[0]]; });
        return Object.keys(o).length ? o : null;
    };
    E.metti = function (f, k, v) { f = Object.assign({}, f); f[k] = v; return E.pulisci(f); };
    E.serve = function (f) { return !!f && !!(f.cs || f.os || f.fs || f.ra); };

    function rgba(c, a) { var n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
    function percorso(x, X, Y, W, H, r) { r = Math.min(r, W / 2, H / 2); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
    function raggio(f, W, H) { return (f.ra || 0) / 100 * Math.min(W, H) / 2; }
    function cornice(x, f, X, Y, W, H) { if (!f.fs) return; x.save(); x.beginPath(); percorso(x, X, Y, W, H, raggio(f, W, H)); x.clip(); x.beginPath(); percorso(x, X, Y, W, H, raggio(f, W, H)); x.strokeStyle = E.valore(f, 'fc'); x.lineWidth = f.fs / 100 * Math.min(W, H) * .4; x.stroke(); x.restore(); }

    /* livello con gli effetti: s = immagine del livello (canvas), X Y W H = parte che si vede in pixel di s, chiave = cambia quando cambia s.
       Restituisce { c, k }: il canvas, con il livello al centro, e quanti suoi pixel stanno in un pixel della tela. Le specchiature si applicano dopo */
    var fatti = new Map();
    E.livello = function (l, s, X, Y, W, H, chiave, piena) {
        var f = l.fx, w0 = l.w * Math.abs(l.sx), h0 = l.h * Math.abs(l.sy), lungo = Math.max(w0, h0), k = (piena ? Math.min(B.LATO, Math.max(W, H)) : Math.min(LATO, Math.max(W, H, 300))) / lungo, id = l.id + (piena ? '+' : '');
        var u = [chiave, s.width, X, Y, W, H, (w0 / h0).toFixed(5), Math.sign(l.sx), Math.sign(l.sy), f.os ? l.rot.toFixed(4) : '', JSON.stringify(f)].join('|'), v = fatti.get(id);
        if (v && v.u === u) { v.k = v.lungo / lungo; return v; }
        var e = Math.sqrt(w0 * h0), r = (f.cs || 0) / 100 * e * .12, om = f.os ? E.valore(f, 'om') / 100 * e * .2 : 0, od = f.os ? E.valore(f, 'od') / 100 * e * .25 : 0, bordo = r + (f.os ? od + om * 1.6 : 0);
        k = Math.min(k, Math.sqrt(B.AREA / ((w0 + 2 * bordo) * (h0 + 2 * bordo))) * .99);
        var a = Math.max(1, Math.round(w0 * k)), b = Math.max(1, Math.round(h0 * k)), c = B.canvas(a, b), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
        if (f.ra) { x.beginPath(); percorso(x, 0, 0, a, b, raggio(f, a, b)); x.clip(); }
        x.drawImage(s, X, Y, W, H, 0, 0, a, b); cornice(x, f, 0, 0, a, b);
        if (bordo) {
            var p = Math.ceil(bordo * k) + 2, t = B.canvas(a + 2 * p, b + 2 * p); x = t.getContext('2d');
            if (r) {                     /* la sagoma si allarga in tre passate, copiandola tutto attorno */
                x.drawImage(c, p, p); x.globalCompositeOperation = 'source-in'; x.fillStyle = E.valore(f, 'cc'); x.fillRect(0, 0, t.width, t.height); x.globalCompositeOperation = 'source-over';
                [.12, .28, .6].forEach(function (q) { var o = B.canvas(t.width, t.height), y = o.getContext('2d'), n = 20, R = r * k * q; for (var i = 0; i < n; i++) y.drawImage(t, Math.cos(i / n * 6.2832) * R, Math.sin(i / n * 6.2832) * R); y.drawImage(t, 0, 0); t = o; });
                x = t.getContext('2d');
            }
            x.drawImage(c, p, p); c = t;
            if (f.os) {                  /* la direzione vale per come si vede: si toglie la rotazione del livello */
                var g = E.valore(f, 'oa') * Math.PI / 180 - l.rot; t = B.canvas(c.width, c.height); x = t.getContext('2d'); x.shadowColor = rgba(E.valore(f, 'oc'), f.os / 100); x.shadowBlur = om * k; x.shadowOffsetX = Math.cos(g) * od * k * Math.sign(l.sx); x.shadowOffsetY = Math.sin(g) * od * k * Math.sign(l.sy);
                x.drawImage(c, 0, 0); c = t;
            }
        }
        if (!v) { if (piena) fatti.forEach(function (q, n) { if (/\+$/.test(n)) fatti.delete(n); }); if (fatti.size >= 14) fatti.delete(fatti.keys().next().value); }
        v = { u: u, c: c, k: k, lungo: lungo * k }; fatti.set(id, v); return v;
    };
    E.scorda = function () { fatti.clear(); };

    /* cornice e angoli di tutta l'immagine: x = canvas su cui c'e' solo il progetto, z ox oy come in B.disegna */
    E.documento = function (x, z, ox, oy) {
        var D = B.doc, f = D.fx, W = D.w * z, H = D.h * z; if (!E.serve(f)) return;
        x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; cornice(x, f, ox, oy, W, H);
        if (f.ra) { x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.rect(ox - 2, oy - 2, W + 4, H + 4); percorso(x, ox, oy, W, H, raggio(f, W, H)); x.fill('evenodd'); }
        x.restore();
    };
})(window);

/* brushtesto.js - livelli di testo e fumetti.

   livello.txt = { t, f, col, bc, bs, om, cu, fu, fc, pa, pl, al }
     t = testo, f = carattere, col = colore, bc bs = colore e spessore del contorno, om = ombra, al = allineamento,
     cu = curva: da -100 a 100, 0 = dritta, 100 = cerchio intero con le lettere in fuori, -100 = in dentro; vale solo senza fumetto,
     fu = forma dietro al testo ('no', 'riquadro', 'fumetto', 'pensiero', 'urlo'), fc = suo colore, pa pl = direzione (gradi) e lunghezza della punta
     q = pixel per ogni centesimo dell'altezza del carattere; ox oy = distanza tra il centro del testo e il centro dell'immagine
   Dal testo si crea un'immagine, salvata col progetto come le altre. Se si ingrandisce il livello, l'immagine si rifa' piu' definita. */
(function (w, d) {
    'use strict';
    var B = w.Brush, X = B.Testo = {};
    /* [nome mostrato, nome del carattere, peso]; file in css/caratteri.css, il primo e' quello del telefono */
    X.CARATTERI = [['Semplice', 'system-ui, sans-serif', 700], ['Montserrat', 'Montserrat', 700], ['Oswald', 'Oswald', 700], ['Anton', 'Anton', 400], ['Bebas Neue', 'Bebas Neue', 400], ['Playfair', 'Playfair Display', 700], ['Lobster', 'Lobster', 400],
        ['Pacifico', 'Pacifico', 400], ['Caveat', 'Caveat', 700], ['Marker', 'Permanent Marker', 400], ['Bangers', 'Bangers', 400], ['Righteous', 'Righteous', 400], ['Special Elite', 'Special Elite', 400]];
    X.FORME = [['no', 'Nessuna'], ['riquadro', 'Riquadro'], ['fumetto', 'Fumetto'], ['pensiero', 'Pensiero'], ['urlo', 'Urlo']];
    X.nuovo = function (t) { return X.pulisci({ t: t }); };
    /* aspetto da fumetto: si mette da solo scegliendo una nuvoletta per una scritta ancora com'era all'inizio, e si toglie con "Nessuna" se non e' stato cambiato */
    var SEMPLICE = { f: 'Semplice', col: '#ffffff', bc: '#101418', bs: 0, fc: '#ffffff' }, COMICO = { f: 'Bangers', col: '#101418', bc: '#101418', bs: 14, fc: '#ffffff' };
    X.aspetto = function (o, forma) {    /* valori da cambiare passando a quella forma, null = nessuno */
        function come(m) { return Object.keys(m).every(function (k) { return o[k] === m[k]; }); }
        return o.fu === 'no' && /^(fumetto|pensiero|urlo)$/.test(forma) && come(SEMPLICE) ? COMICO : forma === 'no' && o.fu !== 'no' && come(COMICO) ? SEMPLICE : null;
    };
    X.pulisci = function (o) {           /* valori controllati: il progetto puo' venire da un file */
        if (!o || typeof o !== 'object' || typeof o.t !== 'string') return null;
        function num(v, a, b, base) { v = v == null ? NaN : +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : base; } function col(v, base) { return /^#[0-9a-f]{6}$/i.test(v) ? v : base; } function uno(v, l, base) { return l.indexOf(v) >= 0 ? v : base; }
        return { t: o.t.slice(0, 500), f: uno(o.f, X.CARATTERI.map(function (c) { return c[0]; }), 'Semplice'), col: col(o.col, '#ffffff'), bc: col(o.bc, '#101418'), bs: num(o.bs, 0, 100, 0), om: num(o.om, 0, 100, 0), cu: num(o.cu, -100, 100, 0), al: uno(o.al, ['left', 'center', 'right'], 'center'),
            fu: uno(o.fu, X.FORME.map(function (c) { return c[0]; }), 'no'), fc: col(o.fc, '#ffffff'), pa: num(o.pa, 0, 360, 115), pl: num(o.pl, 0, 100, 45), q: num(o.q, .01, 40, 1), ox: num(o.ox, -1e4, 1e4, 0), oy: num(o.oy, -1e4, 1e4, 0) };
    };
    function carattere(f) { return X.CARATTERI.find(function (c) { return c[0] === f; }) || X.CARATTERI[0]; }
    function stile(o, px) { var c = carattere(o.f); return c[2] + ' ' + px + 'px ' + (c[0] === 'Semplice' ? c[1] : '"' + c[1] + '", sans-serif'); }
    X.pronto = function (o) { return o.f === 'Semplice' || !d.fonts || d.fonts.check(stile(o, 40), o.t); };
    X.carica = function (o) { return o.f === 'Semplice' || !d.fonts ? Promise.resolve() : d.fonts.load(stile(o, 40), o.t).catch(function () {}); };

    /* forme del fumetto attorno al centro; a b = mezza larghezza e altezza, F = altezza del carattere. Restituisce percorsi da riempire insieme */
    function forme(o, a, b, F) {
        var l = [], p = new Path2D(), an = o.pa * Math.PI / 180, co = Math.cos(an), se = Math.sin(an), lung = o.pl / 100 * F * 2.6, bordo, i, n;
        if (o.fu === 'riquadro') { var r = Math.min(F * .35, a, b); p.moveTo(-a + r, -b); p.arcTo(a, -b, a, b, r); p.arcTo(a, b, -a, b, r); p.arcTo(-a, b, -a, -b, r); p.arcTo(-a, -b, a, -b, r); p.closePath(); return [p]; }
        bordo = a * b / Math.hypot(b * co, a * se);              /* distanza dal centro al bordo dell'ellisse in quella direzione */
        if (o.fu === 'pensiero') {
            n = Math.max(9, Math.round((a + b) / F * 3.2)); for (i = 0; i < n; i++) { var g = i / n * Math.PI * 2, c = new Path2D(); c.ellipse(Math.cos(g) * a * .86, Math.sin(g) * b * .84, Math.min(a, b) * .36 + F * .12, Math.min(a, b) * .36 + F * .12, 0, 0, 7); l.push(c); }
            p.ellipse(0, 0, a * .9, b * .9, 0, 0, 7); l.push(p);
            if (lung) [[.3, .2], [.68, .14], [1, .09]].forEach(function (q) { var c = new Path2D(), R = bordo * 1.12 + lung * q[0]; c.arc(co * R, se * R, F * q[1], 0, 7); l.push(c); });
            return l;
        }
        if (o.fu === 'urlo') { n = Math.max(14, Math.round((a + b) / F * 4)) * 2; for (i = 0; i < n; i++) { var h = i / n * Math.PI * 2, k = i % 2 ? 1 : 1.2 + .1 * Math.sin(i * 7.3); p[i ? 'lineTo' : 'moveTo'](Math.cos(h) * a * k, Math.sin(h) * b * k); } p.closePath(); }
        else p.ellipse(0, 0, a, b, 0, 0, 7);
        l.push(p);
        if (lung) { var t = new Path2D(), R = bordo * (o.fu === 'urlo' ? 1.1 : 1) + lung, z = Math.min(F * .42, Math.min(a, b) * .5); t.moveTo(co * R, se * R); t.lineTo(co * bordo * .7 - se * z, se * bordo * .7 + co * z); t.lineTo(co * bordo * .7 + se * z, se * bordo * .7 - co * z); t.closePath(); l.push(t); }
        return l;
    }
    function ombra(c, om, F) { var z = B.canvas(c.width, c.height), y = z.getContext('2d'); y.shadowColor = 'rgba(0,0,0,' + (.25 + om * .7) + ')'; y.shadowBlur = F * .06 + F * .14 * om; y.shadowOffsetX = y.shadowOffsetY = F * .05; y.drawImage(c, 0, 0); return z; }
    /* lettere una per una, senza spezzare accenti ed emoji */
    function lettere(s) { return w.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(s), function (x) { return x.segment; }) : Array.from(s); }
    /* scritta su un arco: ogni lettera gira attorno a un centro. La riga piu' interna decide il raggio, le altre le stanno attorno */
    function curva(o, q) {
        var F = 100 * q, k = Math.abs(o.cu) / 100, su = o.cu > 0, righe = o.t.split('\n'), H = F * 1.16, x = B.canvas(1, 1).getContext('2d'); x.font = stile(o, F); function largo(s) { return x.measureText(s).width; }
        var W = Math.max.apply(0, righe.map(largo).concat(F * .2)), R0 = (W + k * F * .35) / (2 * Math.PI * k) + (su ? 0 : F * .75 * k), l = [], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        righe.forEach(function (r, i) {
            var R = R0 + (su ? righe.length - 1 - i : i) * H, w0 = largo(r), da = o.al === 'left' ? -W / 2 : o.al === 'right' ? W / 2 - w0 : -w0 / 2, prima = '';
            lettere(r).forEach(function (c) {
                var a = largo(prima), b; prima += c; b = largo(prima); var g = (da + (a + b) / 2) / R, X = R * Math.sin(g), Y = su ? -R * Math.cos(g) : R * Math.cos(g), v = su ? g : -g, m = (b - a) / 2 + F * .1, co = Math.cos(v), se = Math.sin(v); if (!c.trim()) return;
                l.push({ c: c, x: X, y: Y, g: v }); [[-m, -F], [m, -F], [m, F * .32], [-m, F * .32]].forEach(function (p) { var e = X + p[0] * co - p[1] * se, f = Y + p[0] * se + p[1] * co; x0 = Math.min(x0, e); x1 = Math.max(x1, e); y0 = Math.min(y0, f); y1 = Math.max(y1, f); });
            });
        });
        if (!l.length) { x0 = y0 = -F / 2; x1 = y1 = F / 2; }
        var bs = o.bs / 100 * F * .3, om = o.om / 100, p = bs + F * .08 + (om ? F * .3 : 0) + 2, c = B.canvas(Math.ceil(x1 - x0 + 2 * p), Math.ceil(y1 - y0 + 2 * p)); x = c.getContext('2d'); x.translate(p - x0, p - y0); x.font = stile(o, F); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
        function tutte(fai) { l.forEach(function (v) { x.save(); x.translate(v.x, v.y); x.rotate(v.g); x[fai](v.c, 0, 0); x.restore(); }); }
        if (bs) { x.strokeStyle = o.bc; x.lineWidth = bs * 2; tutte('strokeText'); } x.fillStyle = o.col; tutte('fillText'); if (om) c = ombra(c, om, F); return { c: c, ox: 0, oy: 0, q: q };
    }
    /* disegna il testo con q pixel per centesimo -> { c: canvas, ox, oy, q } */
    function disegna(o, q) {
        if (Math.abs(o.cu) >= 3 && o.fu === 'no') return curva(o, q);
        var F = 100 * q, x = B.canvas(1, 1).getContext('2d'), righe = o.t.split('\n'), H = F * 1.16; x.font = stile(o, F);
        var m = righe.map(function (r) { return x.measureText(r); }), W = Math.max.apply(0, m.map(function (v) { return Math.max(v.width, (v.actualBoundingBoxLeft || 0) + (v.actualBoundingBoxRight || 0)); }).concat(F * .2)), Ht = H * righe.length, bs = o.bs / 100 * F * .3, f = o.fu !== 'no';
        var a = W / 2, b = Ht / 2, x0, x1, y0, y1;
        if (o.fu === 'riquadro') { a += F * .4; b += F * .22; } else if (f) { a = a * 1.22 + F * .5; b = b * 1.3 + F * .38; }
        x0 = -a; x1 = a; y0 = -b; y1 = b;
        if (f && o.fu !== 'riquadro') {
            var e = o.fu === 'urlo' ? 1.32 : 1.02, an = o.pa * Math.PI / 180, R = (a * b / Math.hypot(b * Math.cos(an), a * Math.sin(an))) * 1.14 + o.pl / 100 * F * 2.6 + F * .12, s = o.fu === 'pensiero' ? Math.min(a, b) * .24 + F * .12 : 0; x0 = -a * e - s; x1 = a * e + s; y0 = -b * e - s; y1 = b * e + s;
            if (o.pl) { x0 = Math.min(x0, Math.cos(an) * R); x1 = Math.max(x1, Math.cos(an) * R); y0 = Math.min(y0, Math.sin(an) * R); y1 = Math.max(y1, Math.sin(an) * R); }
        }
        var om = o.om / 100, p = bs + F * .08 + (om ? F * .3 : 0) + 2; if (!f) p += F * .14;             /* margine: contorno, ombra, lettere che sporgono */
        var c = B.canvas(Math.ceil(x1 - x0 + 2 * p), Math.ceil(y1 - y0 + 2 * p)), cx = p - x0, cy = p - y0; x = c.getContext('2d'); x.translate(cx, cy); x.lineJoin = 'round';
        if (f) { var l = forme(o, a, b, F); x.strokeStyle = o.bc; x.lineWidth = bs * 2; if (bs) l.forEach(function (v) { x.stroke(v); }); x.fillStyle = o.fc; l.forEach(function (v) { x.fill(v); }); }
        x.font = stile(o, F); x.textAlign = o.al; x.textBaseline = 'alphabetic'; var tx = o.al === 'left' ? -W / 2 : o.al === 'right' ? W / 2 : 0;
        righe.forEach(function (r, i) {
            var y = -Ht / 2 + H * (i + .5) + F * .345; if (!f && bs) { x.strokeStyle = o.bc; x.lineWidth = bs * 2; x.strokeText(r, tx, y); } x.fillStyle = o.col; x.fillText(r, tx, y);
        });
        if (om) c = ombra(c, om, F);
        return { c: c, ox: (cx - c.width / 2) / q, oy: (cy - c.height / 2) / q, q: q };
    }
    /* rifa' l'immagine del livello con i dati nuovi, tenendo fermo il centro del testo. q = definizione voluta, predefinita quella di prima */
    var provvisoria = null;              /* immagine appena creata, che si puo' buttare se se ne fa subito un'altra */
    X.rifai = function (l, dati, q, tieni) {
        var v = l.txt, o = Object.assign({}, v, dati), q0 = v.q; q = q || q0;
        var r = disegna(o, q), W = r.c.width, H = r.c.height, k = Math.min(1, B.LATO / Math.max(W, H), Math.sqrt(B.AREA / (W * H))); if (k < 1) r = disegna(o, q * k * .98);
        var sx = l.sx * q0 / r.q, sy = l.sy * q0 / r.q, co = Math.cos(l.rot), se = Math.sin(l.rot), dx = v.ox * q0 * l.sx - r.ox * r.q * sx, dy = v.oy * q0 * l.sy - r.oy * r.q * sy;
        l.x += dx * co - dy * se; l.y += dx * se + dy * co; l.sx = sx; l.sy = sy; l.w = r.c.width; l.h = r.c.height; l.px = l.py = 0;
        o.q = r.q; o.ox = r.ox; o.oy = r.oy; l.txt = o; if (provvisoria && provvisoria === l.img) B.scordaImmagine(l.img);
        l.img = B.registra(B.nuovoId(), r.c, null, false); provvisoria = tieni ? null : l.img; return l;
    };
    X.fine = function () { provvisoria = null; };
    /* livello nuovo al centro, largo circa due terzi della tela */
    X.crea = function (o, nome) {
        var D = B.doc, r = disegna(o, 1), k = Math.min(D.w * .7 / r.c.width, D.h * .5 / r.c.height, Math.min(D.w, D.h) / 420), l = B.nuovoLivello(nome, { img: null, w: r.c.width, h: r.c.height }, { tipo: 'testo', txt: Object.assign({}, o, { q: 1, ox: r.ox, oy: r.oy }), sx: k, sy: k });
        return X.rifai(l, {}, k);
    };
    /* dopo che il livello e' stato ingrandito o rimpicciolito: true se l'immagine e' stata rifatta */
    X.definisci = function (l) {
        if (!l.txt || l.px || l.py || !X.pronto(l.txt)) return false; var i = B.immagine(l.img); if (!i || i.w !== l.w || i.h !== l.h) return false;      /* ritagliato: si lascia com'e' */
        var k = Math.max(Math.abs(l.sx), Math.abs(l.sy)); if (k > .7 && k < 1.2) return false; X.rifai(l, {}, l.txt.q * k, true); return true;
    };
})(window, document);

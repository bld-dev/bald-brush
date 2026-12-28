/* brushdisegna.js - disegno col dito: pennello, linea, freccia, rettangolo, cerchio, triangolo, stella, cuore.

   Ogni segno e' un livello a se', di tipo 'disegno', e si puo' cambiare anche riaprendo il progetto un altro giorno: i suoi dati stanno in
     livello.dis = { f, pi, col, r, mor, p, n, q }     f = forma; pi = piena; col = colore; r = mezzo spessore; mor = morbidezza; p = punti [x, y, x, y...] dal centro
                                                    del livello, in pixel della tela; q = pixel dell'immagine per ogni pixel della tela
   Linee e forme hanno due punti, gli angoli opposti del riquadro; il poligono, e il triangolo con i vertici spostati, li hanno tutti. n = lati del
   poligono regolare, 0 se i vertici sono stati spostati.
   L'opacita' e' quella del livello. A ogni modifica l'immagine del livello si rifa' da questi dati: allungandolo la linea non si deforma.
   I disegni fatti prima della 1.00.021 non hanno i dati e restano immagini. */
(function (w) {
    'use strict';
    var B = w.Brush, G = B.Disegno = { forma: 'pennello', pieno: false, colore: '#ff5147', grande: 14, morbida: 0, forza: 100, lati: 5, vertici: false, attiva: null }, LATO = 2560;

    /* ---------------- segno come livello ---------------- */
    G.CHIUSE = ['rettangolo', 'cerchio', 'triangolo', 'poligono', 'stella', 'cuore'];      /* le forme che possono essere solo contorno o piene */
    /* le forme riempiono il riquadro tra il primo punto e il dito, sempre dritte: x y w h = riquadro */
    /* poligono regolare con n lati, una punta in alto, allargato fino a riempire il quadrato (0,0)-(1,1) */
    function regolare(n) {
        var l = []; for (var i = 0; i < n; i++) { var g = i / n * Math.PI * 2; l.push({ x: Math.sin(g), y: -Math.cos(g) }); } var X = l.map(function (p) { return p.x; }), Y = l.map(function (p) { return p.y; }), a = Math.min.apply(0, X), b = Math.max.apply(0, X), c = Math.min.apply(0, Y), d = Math.max.apply(0, Y);
        return l.map(function (p) { return { x: (p.x - a) / (b - a), y: (p.y - c) / (d - c) }; });
    }
    /* gli stessi vertici in un riquadro b = { w, h } col centro in (0,0): [x, y, x, y...] */
    function verticiIn(n, b) { var o = []; regolare(n).forEach(function (p) { o.push((p.x - .5) * b.w, (p.y - .5) * b.h); }); return o; }
    function sagoma(c, forma, x, y, w, h, n) {
        function X(v) { return x + v * w; } function Y(v) { return y + v * h; }
        function curva(a, b, e, f, g, i) { c.bezierCurveTo(X(a), Y(b), X(e), Y(f), X(g), Y(i)); }
        if (forma === 'rettangolo') c.rect(x, y, w, h);
        else if (forma === 'cerchio') c.ellipse(X(.5), Y(.5), w / 2, h / 2, 0, 0, 7);
        else if (forma === 'triangolo') { c.moveTo(X(.5), y); c.lineTo(X(1), Y(1)); c.lineTo(x, Y(1)); c.closePath(); }
        else if (forma === 'poligono') { regolare(n || 5).forEach(function (p) { c.lineTo(X(p.x), Y(p.y)); }); c.closePath(); }
        else if (forma === 'stella') {   /* 5 punte: larga 2 sen 72, alta 1 + cos 36 rispetto al raggio */
            for (var i = 0; i < 10; i++) { var g = i * Math.PI / 5, q = i % 2 ? .381966 : 1; c.lineTo(X(.5 + q * Math.sin(g) / 1.902113), Y((1 - q * Math.cos(g)) / 1.809017)); } c.closePath();
        } else { c.moveTo(X(.5), Y(.24)); curva(.46, .1, .37, 0, .26, 0); curva(.11, 0, 0, .13, 0, .31); curva(0, .58, .28, .78, .5, 1); curva(.72, .78, 1, .58, 1, .31); curva(1, .13, .89, 0, .74, 0); curva(.63, 0, .54, .1, .5, .24); c.closePath(); }
    }
    var tinte = {};
    function timbro(mor, col) {          /* disegno della punta per l'anteprima, colorato */
        var k = mor + col; if (tinte[k]) return tinte[k]; var c = B.canvas(256, 256), x = c.getContext('2d'); x.drawImage(B.Gomma.timbro(mor), 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, 256, 256);
        if (Object.keys(tinte).length > 24) tinte = {}; return (tinte[k] = c);
    }
    G.timbro = timbro;
    /* disegna il tratto p su x; per il pennello solo i punti da n in poi. Col bordo morbido finisce in p.t (js/brushtratto.js) */
    function traccia(x, p, n) {
        var l = p.punti, a = l[0], b = l[l.length - 1], r = p.r; x.strokeStyle = x.fillStyle = p.col; x.lineWidth = 2 * r; x.lineCap = x.lineJoin = 'round';
        if (p.forma === 'pennello') {
            if (!p.mor) { x.beginPath(); if (!n) { x.arc(a.x, a.y, r, 0, 7); x.fill(); x.beginPath(); n = 1; } if (n < l.length) { x.moveTo(l[n - 1].x, l[n - 1].y); for (; n < l.length; n++) x.lineTo(l[n].x, l[n].y); x.stroke(); } return; }
            var t = p.t || new B.Tratto(x.canvas.width, x.canvas.height, r, r, p.mor, p.col); t.punti(l, n); if (!p.t) t.metti(x);
            return;
        }
        x.beginPath();
        if (G.CHIUSE.indexOf(p.forma) >= 0 && l.length > 2) { l.forEach(function (q) { x.lineTo(q.x, q.y); }); x.closePath(); if (p.pieno) x.fill(); x.stroke(); }
        else if (G.CHIUSE.indexOf(p.forma) >= 0) { sagoma(x, p.forma, Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y), p.lati); if (p.pieno) x.fill(); x.stroke(); }
        else {
            var d = Math.hypot(b.x - a.x, b.y - a.y), an = Math.atan2(b.y - a.y, b.x - a.x), t = p.forma === 'freccia' ? Math.min(d, r * 6) : 0;
            x.moveTo(a.x, a.y); x.lineTo(b.x - Math.cos(an) * t * .6, b.y - Math.sin(an) * t * .6); x.stroke();
            if (t) { x.beginPath(); x.lineWidth = r * .8; x.moveTo(b.x, b.y); [2.62, -2.62].forEach(function (g) { x.lineTo(b.x + Math.cos(an + g) * t, b.y + Math.sin(an + g) * t); }); x.closePath(); x.fill(); x.stroke(); }
        }
    }
    function margine(o) { return o.r * (o.f === 'freccia' ? 3.4 : 1) + 2; }       /* quanto il segno sporge dai suoi punti */
    function misure(p) { var x = 0, y = 0; for (var i = 0; i < p.length; i += 2) { x = Math.max(x, Math.abs(p[i])); y = Math.max(y, Math.abs(p[i + 1])); } return { w: 2 * x, h: 2 * y }; }
    function immagineDi(o) {             /* restituisce il canvas e scrive o.q */
        var b = misure(o.p), m = margine(o), W = b.w + 2 * m, H = b.h + 2 * m, q = o.q = Math.min(1, (B.LATO - 1) / Math.max(W, H), Math.sqrt(B.AREA / (W * H)) * .99), c = B.canvas(Math.ceil(W * q), Math.ceil(H * q)), l = [];
        for (var i = 0; i < o.p.length; i += 2) l.push({ x: o.p[i] * q + c.width / 2, y: o.p[i + 1] * q + c.height / 2 });
        traccia(c.getContext('2d'), { forma: o.f, pieno: o.pi, col: o.col, mor: o.mor, r: o.r * q, punti: l }, 0); return c;
    }
    function spostato(l, x, y, k) { var co = Math.cos(l.rot), se = Math.sin(l.rot); l.x += k * (x * co - y * se); l.y += k * (x * se + y * co); }
    /* porta una maschera sull'immagine nuova: rx ry rw rh = posto che occupava quella vecchia. Fuori di li' continuano i suoi bordi */
    function trasporta(id, W, H, rx, ry, rw, rh, usa) {
        var m = B.immagine(id); if (!m) return id; m = m.bmp; var X = Math.round(rx), Y = Math.round(ry), X1 = Math.round(rx + rw), Y1 = Math.round(ry + rh); if (!X && !Y && X1 === W && Y1 === H) return id;
        var c = B.canvas(W, H), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(m, X, Y, X1 - X, Y1 - Y); x.imageSmoothingEnabled = false;
        if (X > 0) x.drawImage(m, 0, 0, 1, m.height, 0, Y, X, Y1 - Y); if (X1 < W) x.drawImage(m, m.width - 1, 0, 1, m.height, X1, Y, W - X1, Y1 - Y);
        if (Y > 0) x.drawImage(c, 0, Y, W, 1, 0, 0, W, Y); if (Y1 < H) x.drawImage(c, 0, Y1 - 1, W, 1, 0, Y1, W, H - Y1);
        id = B.registra(B.nuovoId(), c, null, false); usa.push(id); return id;
    }
    /* rifa' l'immagine del livello l con i dati nuovi, comprendendo gli ingrandimenti fatti con le dita. cx cy = di quanto si e' spostato il centro. usa = elenco a cui aggiungere le immagini create */
    function rifai(l, dati, usa) {
        var v = l.dis, i = B.immagine(l.img), fx = Math.abs(l.sx) * v.q, fy = Math.abs(l.sy) * v.q, o = Object.assign({}, v, dati), gx = fx, gy = fy, cx = o.cx || 0, cy = o.cy || 0; delete o.cx; delete o.cy;
        if (Math.abs(fx / fy - 1) < .001) o.r *= fx;        /* ingrandito: cresce anche lo spessore. Allungato da un lato: lo spessore resta */
        else { var b = misure(v.p), m = 2 * margine(v); gx = b.w > .01 ? Math.max(1, (b.w + m) * fx - m) / b.w : 1; gy = b.h > .01 ? Math.max(1, (b.h + m) * fy - m) / b.h : 1; }
        if (dati && dati.r) o.r = dati.r;
        if (gx !== 1 || gy !== 1) o.p = o.p.map(function (n, k) { return n * (k % 2 ? gy : gx); });
        var ax = Math.sign(l.sx), ay = Math.sign(l.sy); spostato(l, -((l.px || 0) + l.w / 2 - i.w / 2) * l.sx, -((l.py || 0) + l.h / 2 - i.h / 2) * l.sy, 1);       /* se era ritagliato torna intero */
        if (cx || cy) spostato(l, cx * gx * ax, cy * gy * ay, 1);
        var c = immagineDi(o), W = c.width, H = c.height, rw = i.w / v.q * gx * o.q, rh = i.h / v.q * gy * o.q;
        function maschera(id) { return trasporta(id, W, H, (W - rw) / 2 - cx * gx * o.q, (H - rh) / 2 - cy * gy * o.q, rw, rh, usa); }
        if (l.masc) l.masc = maschera(l.masc); if (l.zone) l.zone = l.zone.map(function (z) { return Object.assign({}, z, { masc: maschera(z.masc) }); });
        l.dis = o; l.px = l.py = 0; l.w = W; l.h = H; l.sx = ax / o.q; l.sy = ay / o.q; l.img = B.registra(B.nuovoId(), c, null, false); usa.push(l.img); return l;
    }
    /* dopo che il livello e' stato ingrandito o allungato: true se l'immagine e' stata rifatta */
    G.definisci = function (l) {
        var i = l.dis && B.immagine(l.img); if (!i || l.px || l.py || i.w !== l.w || i.h !== l.h) return false;      /* ritagliato: si lascia com'e' */
        if (Math.abs(Math.abs(l.sx) * l.dis.q - 1) < 1e-6 && Math.abs(Math.abs(l.sy) * l.dis.q - 1) < 1e-6) return false; rifai(l, null, []); return true;
    };
    /* dati letti da un file di progetto; null se non valgono */
    G.pulisci = function (o) {
        function num(v, a, b) { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a; }
        if (!o || ['pennello', 'linea', 'freccia'].concat(G.CHIUSE).indexOf(o.f) < 0 || !Array.isArray(o.p) || o.p.length < 2 || o.p.length % 2 || o.p.length > 4e4 || !(o.f === 'pennello' || (o.f === 'poligono' ? o.p.length >= 6 && o.p.length <= 48 : o.p.length === 4 || o.f === 'triangolo' && o.p.length === 6)) || !/^#[0-9a-f]{6}$/i.test(o.col) || !(o.q > 0 && o.q <= 1)) return null;
        return { f: o.f, pi: !!o.pi, col: o.col, r: num(o.r, .1, 4096), mor: num(o.mor, 0, 100), p: o.p.map(function (n) { return num(n, -1e5, 1e5); }), n: Math.round(num(o.n, 0, 12)), q: +o.q };
    };
    /* toglie i punti che non cambiano il percorso: l = [{ x, y }], e = scarto ammesso */
    function sfoltisci(l, e) {
        var tieni = new Uint8Array(l.length), pila = [[0, l.length - 1]]; tieni[0] = tieni[l.length - 1] = 1;
        while (pila.length) {
            var t = pila.pop(), a = l[t[0]], b = l[t[1]], dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy, max = e, n = 0;
            for (var i = t[0] + 1; i < t[1]; i++) { var u = q ? Math.min(1, Math.max(0, ((l[i].x - a.x) * dx + (l[i].y - a.y) * dy) / q)) : 0, s = Math.hypot(l[i].x - a.x - u * dx, l[i].y - a.y - u * dy); if (s > max) { max = s; n = i; } }
            if (n) { tieni[n] = 1; pila.push([t[0], n], [n, t[1]]); }
        }
        return l.filter(function (p, i) { return tieni[i]; });
    }
    /* p = tratto finito in pixel del foglio, k = pixel della tela per ogni pixel del foglio */
    function livelloDa(p, k) {
        var l = p.punti.map(function (q) { return { x: q.x * k, y: q.y * k }; }); if (p.forma === 'pennello' && l.length > 2) l = sfoltisci(l, .25);
        var X = l.map(function (q) { return q.x; }), Y = l.map(function (q) { return q.y; }), x0 = Math.min.apply(0, X), y0 = Math.min.apply(0, Y), cx = (x0 + Math.max.apply(0, X)) / 2, cy = (y0 + Math.max.apply(0, Y)) / 2, P = [];
        l.forEach(function (q) { P.push(Math.round((q.x - cx) * 100) / 100, Math.round((q.y - cy) * 100) / 100); });
        if (p.forma === 'poligono') P = verticiIn(p.lati, misure(P));
        var o = { f: p.forma, pi: p.pieno, col: p.col, r: p.r * k, mor: p.mor, p: P, n: p.forma === 'poligono' ? p.lati : 0, q: 1 }, c = immagineDi(o);
        return B.nuovoLivello(G.nome(p.forma), { img: B.registra(B.nuovoId(), c, null, false), w: c.width, h: c.height }, { tipo: 'disegno', dis: o, x: cx, y: cy, sx: 1 / o.q, sy: 1 / o.q, op: p.forza });
    }

    /* ---------------- strumento ----------------
       attiva = { bozza, tratto, fuori, clip, zona, storia, n, ora, fatto }     bozza = livello provvisorio su cui si vede il segno mentre il dito si muove;
       clip = zona in cui si puo' disegnare; zona = livelli che la rispettano; storia = passi da annullare; ora = segno in corso; fatto = id dell'ultimo segno */
    G.nome = function (f) { return f; }; G.suCambio = function () {};
    /* il segno scelto, quello che si modifica; null = si sta per farne uno nuovo */
    G.mio = function () { var l = B.scelto(); return l && l.dis && l.vis && !l.blocc ? l : null; };
    G.inizia = function () {
        var D = B.doc, k = Math.min(1, LATO / Math.max(D.w, D.h)), c = B.canvas(D.w * k, D.h * k);
        var l = B.nuovoLivello('', { img: B.registra(B.nuovoId(), c, null, false), w: c.width, h: c.height }, { tipo: 'disegno', sx: D.w / c.width, sy: D.h / c.height });
        G.attiva = { id: l.id, bozza: l, clip: null, tratto: B.canvas(c.width, c.height), fuori: c, zona: [], storia: [], n: -1, ora: null, fatto: null }; if (!G.mio()) B.sel = null; G.segna();
    };
    G.dove = function () { return G.attiva.bozza; };
    G.foglio = function () { var b = G.attiva.fuori; return B.canvas(b.width, b.height); };
    /* il disegno non esce dalla zona: c = canvas grande come il foglio, opaco dove si puo' disegnare; null = ovunque. Vale per il segno scelto e per i prossimi */
    G.dentro = function (c) {
        var a = G.attiva, l = G.mio(), i; a.clip = c; if (!l) return; i = a.zona.indexOf(l.id);
        if (c) { if (i < 0) a.zona.push(l.id); entro(l); } else if (i >= 0) { a.zona.splice(i, 1); l.masc = null; } G.segna();
    };
    function entro(l) {                  /* maschera del livello = zona scelta, al posto in cui il livello si trova adesso */
        var a = G.attiva, D = B.doc; if (!a.clip || a.zona.indexOf(l.id) < 0 || l.px || l.py) return; var c = B.canvas(l.w, l.h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
        x.translate(l.w / 2, l.h / 2); x.scale(1 / l.sx, 1 / l.sy); x.rotate(-l.rot); x.translate(-l.x, -l.y); x.drawImage(a.clip, 0, 0, D.w, D.h); l.masc = B.registra(B.nuovoId(), c, null, false);
    }
    /* chiude; restituisce true se c'e' qualcosa da tenere */
    G.fine = function (ok) {
        var a = G.attiva; if (!a) return false; if (ok) esegui(true); togli(); if (giro) cancelAnimationFrame(giro); giro = 0; prima = null; dati = null; G.attiva = null; B.scordaImmagine(a.bozza.img);
        if (!ok || B.stato() === a.storia[0].s) return false; if (!B.sel && B.livello(a.fatto)) B.sel = a.fatto; return true;
    };
    function togli() { var v = B.doc.livelli, i = v.indexOf(G.attiva.bozza); if (i >= 0) v.splice(i, 1); }

    /* passi da annullare finche' lo strumento e' aperto */
    G.segna = function () {
        var a = G.attiva, s = B.stato(); if (a.n >= 0 && a.storia[a.n].s === s) return; a.storia.length = a.n + 1; a.storia.push({ s: s, sel: B.sel, zona: a.zona.slice() });
        if (a.storia.length > 81) a.storia.splice(1, 1); a.n = a.storia.length - 1;       /* il primo resta: dice se e' cambiato qualcosa */
    };
    G.puo = function (n) { var a = G.attiva; return !!a && !!a.storia[a.n + n]; };
    G.passo = function (n) { var a = G.attiva; if (!G.puo(n)) return; a.n += n; var q = a.storia[a.n]; B.rimetti(q.s); a.zona = q.zona.slice(); B.sel = B.livello(q.sel) ? q.sel : null; };

    /* ---------------- valori del segno scelto ---------------- */
    var dati = null, prima = null, giro = 0, provv = [];      /* prima = livello com'era quando si e' toccato il cursore: si riparte sempre da li' */
    /* d = { f, pi, col, r, mor } oppure { op } o { rot }; finito = fine della modifica, si puo' annullare */
    G.cambia = function (d, finito) { if (!G.mio()) return; dati = Object.assign(dati || {}, d); if (finito) { esegui(true); return; } if (!giro) giro = requestAnimationFrame(function () { giro = 0; esegui(false); B.Tela.ridisegna(); }); };
    function esegui(finito) {
        var l = G.mio(); if (!l || !dati) return; if (!prima || prima.id !== l.id) prima = Object.assign({}, l); if (giro) { cancelAnimationFrame(giro); giro = 0; }
        var d = Object.assign({}, dati), op = d.op, rot = d.rot; delete d.op; delete d.rot; provv.forEach(B.scordaImmagine); provv = [];
        if (!d.p) {                      /* passando da una forma all'altra si tiene il riquadro */
            var v = prima.dis, b = misure(v.p), f = d.f || v.f; if (f === 'poligono' && (d.f && d.f !== v.f || d.n)) { d.n = d.n || G.lati; d.p = verticiIn(d.n, b); }
            else if (d.f && d.f !== v.f && v.p.length > 4 && v.f !== 'pennello') { d.p = [-b.w / 2, -b.h / 2, b.w / 2, b.h / 2]; d.n = 0; }
        }
        if (d.f && l.nome === G.nome(l.dis.f)) prima.nome = G.nome(d.f); Object.assign(l, prima); if (op != null) l.op = op; if (rot != null) l.rot = rot;
        if (Object.keys(d).length) rifai(l, d, provv); if (!finito) return;
        entro(l); dati = prima = null; provv = []; G.segna();
    }
    /* ---- vertici del triangolo e del poligono, in pixel della tela dal centro del livello ---- */
    G.conVertici = function (l) { return !!(l && l.dis && /^(triangolo|poligono)$/.test(l.dis.f)); };
    G.punti = function (l) { var p = l.dis.p, o = []; if (p.length === 4) { var b = misure(p); return [{ x: 0, y: -b.h / 2 }, { x: b.w / 2, y: b.h / 2 }, { x: -b.w / 2, y: b.h / 2 }]; } for (var i = 0; i < p.length; i += 2) o.push({ x: p[i], y: p[i + 1] }); return o; };
    /* pt = tutti i vertici nuovi, misurati dal centro che il livello aveva quando il dito si e' appoggiato */
    G.mettiVertici = function (pt, finito) {
        var X = pt.map(function (p) { return p.x; }), Y = pt.map(function (p) { return p.y; }), cx = (Math.min.apply(0, X) + Math.max.apply(0, X)) / 2, cy = (Math.min.apply(0, Y) + Math.max.apply(0, Y)) / 2, P = [], l = G.mio(); if (!l) return;
        pt.forEach(function (p) { P.push(Math.round((p.x - cx) * 100) / 100, Math.round((p.y - cy) * 100) / 100); }); var d = { p: P, n: 0, cx: cx, cy: cy }; if (pt.length !== 3 && l.dis.f === 'triangolo') d.f = 'poligono'; G.cambia(d, finito);
    };
    /* dopo che le dita hanno spostato, ingrandito o ruotato il segno scelto */
    G.mosso = function () { var l = G.mio(); if (l) { G.definisci(l); entro(l); } G.segna(); };
    G.lasciaScelta = function () { esegui(true); B.sel = null; };

    /* ---------------- dito ---------------- */
    function limiti(p) {                 /* rettangolo occupato da un tratto */
        var X = p.punti.map(function (q) { return q.x; }), Y = p.punti.map(function (q) { return q.y; }), m = p.r * (p.forma === 'freccia' ? 6 : 1.5) + 3;
        return [Math.min.apply(0, X) - m, Math.min.apply(0, Y) - m, Math.max.apply(0, X) + m, Math.max.apply(0, Y) + m];
    }
    function pulisci(c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); }
    function aggiorna(r) {               /* il segno in corso, solo nel rettangolo cambiato */
        var a = G.attiva, X = Math.max(0, Math.floor(r[0])), Y = Math.max(0, Math.floor(r[1])), W = Math.min(a.fuori.width, Math.ceil(r[2])) - X, H = Math.min(a.fuori.height, Math.ceil(r[3])) - Y; if (W <= 0 || H <= 0) return;
        var x = a.fuori.getContext('2d'); x.clearRect(X, Y, W, H); if (!a.ora) return;
        x.globalAlpha = a.ora.forza; if (a.ora.t) a.ora.t.metti(x, [X, Y, W, H]); else x.drawImage(a.tratto, X, Y, W, H, X, Y, W, H); x.globalAlpha = 1;
        if (a.clip) { x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.globalCompositeOperation = 'destination-in'; x.drawImage(a.clip, 0, 0); x.restore(); }
    }
    G.giu = function (p, r) {
        esegui(true); var a = G.attiva, era = B.sel; B.sel = null;
        a.ora = { forma: G.forma, pieno: G.pieno, lati: G.lati, col: G.colore, mor: G.forma === 'pennello' ? G.morbida : 0, forza: G.forza / 100, r: r, punti: [p], era: era, passo: r * 2 / G.grande }; pulisci(a.fuori); pulisci(a.tratto); B.doc.livelli.push(a.bozza);
        if (a.ora.mor) a.ora.t = new B.Tratto(a.fuori.width, a.fuori.height, r, r, a.ora.mor, a.ora.col);
        if (G.forma === 'pennello' && !era) { traccia(a.tratto.getContext('2d'), a.ora, 0); aggiorna(limiti(a.ora)); }
    };
    G.muovi = function (l) {
        var a = G.attiva, p = a && a.ora; if (!p) return;
        if (p.forma === 'pennello') { var n = p.punti.length; if (n === 1 && p.era) n = 0; p.punti.push.apply(p.punti, l); traccia(a.tratto.getContext('2d'), p, n); aggiorna(limiti({ forma: p.forma, r: p.r, punti: p.punti.slice(Math.max(0, n - 1)) })); return; }
        var prima = limiti(p); p.punti = [p.punti[0], l[l.length - 1]]; var x = a.tratto.getContext('2d'); x.clearRect(prima[0], prima[1], prima[2] - prima[0], prima[3] - prima[1]); traccia(x, p, 0); aggiorna(prima); aggiorna(limiti(p));
    };
    /* dito alzato in q (punto dello schermo). Un tocco senza trascinare sceglie un segno gia' fatto, o lascia quello scelto; col pennello e niente di scelto fa un punto */
    G.su = function (q) {
        var a = G.attiva, p = a && a.ora; if (!p) return; a.ora = null; togli();
        var tocco = p.punti.every(function (u) { return Math.hypot(u.x - p.punti[0].x, u.y - p.punti[0].y) < 6 * p.passo; });
        if (tocco && (p.era || p.forma !== 'pennello')) { var s = q && B.Tela.sotto(q); B.sel = s && s.dis && !s.blocc ? s.id : null; return; }
        var l = livelloDa(p, a.bozza.sx); B.doc.livelli.push(l); a.fatto = l.id; if (a.clip) { a.zona.push(l.id); entro(l); }
        if (p.forma !== 'pennello') B.sel = l.id;         /* a mano libera si continua a disegnare: il riquadro darebbe fastidio al tratto dopo */
    };
    G.lascia = function () { var a = G.attiva; if (a && dati) esegui(true); if (!a || !a.ora) return; B.sel = a.ora.era; a.ora = null; togli(); };
})(window);

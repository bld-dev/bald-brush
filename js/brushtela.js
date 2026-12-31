/* brushtela.js - la tela sullo schermo: inquadratura, gesti con le dita, maniglie, riquadro di ritaglio.

   La tela sta sempre al centro del campo di lavoro. Si puo' solo ingrandire; da ingrandita si scorre fino ai suoi bordi.
   Gesti in Globale:  due dita ingrandiscono, un dito scorre l'immagine ingrandita
   Gesti in Livelli:  un tocco sceglie il livello sotto il dito, un dito lo sposta, due dita lo ingrandiscono e lo ruotano;
                      le maniglie agli angoli lo ingrandiscono, quelle sui lati lo allungano cambiando le proporzioni;
                      fuori dal livello scelto le dita agiscono come in Globale
   Con gomma e disegno: un dito lavora, due dita ingrandiscono l'immagine; il segno scelto in Disegna si muove come un livello
   Con le maschere:   un dito tocca l'oggetto o dipinge la zona, due dita ingrandiscono
   Con filtri e colori: tenendo premuto si vede la foto senza la modifica in corso
   Due tocchi rapidi tolgono l'ingrandimento.
   La tela e' disegnata sul canvas #tela; maniglie, guide e ritaglio sul canvas #sopra. */
(function (w, d) {
    'use strict';
    var B = w.Brush, T = B.Tela = {}, box, tela, sopra, dpr = 1, LW = 0, LH = 0;
    var v = { z: 1, x: 0, y: 0 };        /* inquadratura: punto dello schermo = punto della tela * z + (x, y) */
    var BORDO = 14, MANI = 24, SOGLIA = 7, AZZURRO = '#4db2ff', TAU = Math.PI * 2;
    var guide = { x: false, y: false };
    T.terzi = false;                     /* scelta in Setup: regola dei terzi, con tutti gli strumenti */
    T.ruotando = false;                  /* true mentre qualcosa sta ruotando */
    /* mentre si ritaglia: { x, y, w, h, r, W, H, l }   r = proporzione fissa oppure 0; W H = misure intere; l = livello, null = tutta l'immagine.
       Con Espandi (fuori = true) il riquadro va oltre l'immagine invece di starci dentro; T.suEspandi si chiama quando il dito si alza */
    T.ritaglio = null; T.suEspandi = function () {}; T.coperta = function () { return 0; };      /* altezza della scena coperta dal pannello aperto: Espandi tiene il riquadro sopra */
    function fuori() { return T.ritaglio && T.ritaglio.fuori ? T.ritaglio : null; }
    T.suScelta = T.suModifica = T.suTocco = function () {};       /* li imposta js/baldbrush.js */

    T.avvia = function () {
        box = d.getElementById('scena'); tela = d.getElementById('tela'); sopra = d.getElementById('sopra');
        new ResizeObserver(function () { misura(); }).observe(box);
        sopra.addEventListener('pointerdown', giu); sopra.addEventListener('pointermove', muovi);
        sopra.addEventListener('pointerup', su); sopra.addEventListener('pointercancel', su);
        sopra.addEventListener('wheel', rotella, { passive: false });
        d.addEventListener('gesturestart', function (e) { e.preventDefault(); });          /* iPhone: niente zoom della pagina */
    };
    function misura() {
        var r = box.getBoundingClientRect(); if (!r.width || !r.height) return;
        var pieno = !LW || adatta0(), W0 = LW, H0 = LH;
        dpr = Math.min(w.devicePixelRatio || 1, 3); LW = r.width; LH = r.height;
        [tela, sopra].forEach(function (c) { c.width = Math.round(LW * dpr); c.height = Math.round(LH * dpr); });
        if (B.doc) { if (pieno) T.adatta(); else { v.x += (LW - W0) / 2; v.y += (LH - H0) / 2; ferma(); } disegna(); }
    }

    /* ---------------- inquadratura ---------------- */
    /* zona da tenere sullo schermo: la tela; ritagliando un livello piu' grande della tela, anche il livello */
    function campo() {
        var D = B.doc, f = { x: 0, y: 0, w: D.w, h: D.h }, c = T.ritaglio; if (fuori()) return { x: c.x, y: c.y, w: c.w, h: c.h }; if (!c || !c.l) return f;
        var q = [[0, 0], [c.W, 0], [c.W, c.H], [0, c.H]].map(function (p) { return inTela(p[0], p[1]); }), X = q.map(function (p) { return p.x; }), Y = q.map(function (p) { return p.y; });
        f.x = Math.min.apply(0, X.concat(0)); f.y = Math.min.apply(0, Y.concat(0)); f.w = Math.max.apply(0, X.concat(D.w)) - f.x; f.h = Math.max.apply(0, Y.concat(D.h)) - f.y; return f;
    }
    function giuDi() { return fuori() ? Math.min(LH * .6, T.coperta()) : 0; }
    function perTutta() { var f = campo(), m = fuori() ? Math.max(BORDO, Math.min(LW, LH) * .12) : BORDO; return Math.min((LW - m * 2) / f.w, (LH - giuDi() - m * 2) / f.h); }
    function adatta0() { return !B.doc || v.z < perTutta() * 1.01; }
    T.adatta = function () { if (!LW || !B.doc) return; v.z = perTutta(); ferma(); T.ridisegna(); };
    function ferma() {                   /* al centro se ci sta, se no non si stacca dai bordi */
        var f = campo();
        function lato(p, da, lungo, L) { var M = lungo * v.z, a = p + da * v.z; a = M <= L - BORDO * 2 + .5 ? (L - M) / 2 : Math.min(BORDO, Math.max(L - BORDO - M, a)); return a - da * v.z; }
        v.x = lato(v.x, f.x, f.w, LW); v.y = lato(v.y, f.y, f.h, LH - giuDi());
    }
    function ingrandisci(k, px, py) {
        var min = perTutta(), z = Math.min(Math.max(16, min * 4), Math.max(min, v.z * k)); k = z / v.z;
        v.x = px - (px - v.x) * k; v.y = py - (py - v.y) * k; v.z = z; ferma();
    }
    function rotella(e) { e.preventDefault(); if (!B.doc) return; var p = punto(e); ingrandisci(Math.exp(-e.deltaY * .0015), p.x, p.y); T.ridisegna(); }

    /* ---------------- disegno ---------------- */
    var chiesto = false;
    T.ridisegna = function () { if (chiesto) return; chiesto = true; requestAnimationFrame(function () { chiesto = false; disegna(); }); };
    function disegna() {
        if (!B.doc || !LW) return;
        var x = tela.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, tela.width, tela.height);
        if (fuori()) disegnaFuori(x); else { B.componi(x, v.z * dpr, v.x * dpr, v.y * dpr); quadretti(x); }
        var s = sopra.getContext('2d'); s.setTransform(dpr, 0, 0, dpr, 0, 0); s.clearRect(0, 0, LW, LH);
        if (T.velo) disegnaVelo(s);
        if (T.terzi && !T.ritaglio) disegnaTerzi(s);
        if (T.quadro) disegnaQuadro(s); else if (T.ritaglio) disegnaRitaglio(s); else if (T.pennello) { if (suiVertici()) disegnaVertici(s); else if (mio()) disegnaScelta(s); else disegnaPunta(s); } else if (T.cornice) disegnaCornice(s); else if (!T.fermo) disegnaScelta(s);
        if (T.ruotando && !T.ritaglio) disegnaFitta(s);
        if (T.goccia && T.punta) lente(s, T.punta, coloreIn(T.punta));
    }
    function disegnaFitta(s) { griglia(s, 11, .8, 1); }
    function disegnaTerzi(s) { griglia(s, 3, .9, 1.5); }
    /* linee sempre dritte, che dividono in n parti il riquadro di Ritaglia o Espandi, oppure tutta la tela */
    function griglia(s, n, forza, spesso) {
        var D = B.doc, c = T.ritaglio || { x: 0, y: 0, w: D.w, h: D.h };
        function dove(a, b) { return c.l ? suSchermo(a, b) : { x: Math.round(a * v.z + v.x) + .5, y: Math.round(b * v.z + v.y) + .5 }; }      /* suSchermo segue la rotazione del livello */
        function riga(a, b, e, f) { var p = dove(a, b), q = dove(e, f); s.moveTo(p.x, p.y); s.lineTo(q.x, q.y); }
        s.beginPath(); for (var i = 1; i < n; i++) { riga(c.x + c.w * i / n, c.y, c.x + c.w * i / n, c.y + c.h); riga(c.x, c.y + c.h * i / n, c.x + c.w, c.y + c.h * i / n); }
        s.lineCap = 'butt'; s.strokeStyle = 'rgba(11,16,22,.35)'; s.lineWidth = spesso + 2; s.stroke(); s.strokeStyle = 'rgba(255,255,255,' + forza + ')'; s.lineWidth = spesso; s.stroke();
    }
    /* Espandi: la prova gia' pronta, o l'immagine com'e'; dove manca, il colore scelto o i quadretti */
    function disegnaFuori(x) {
        var c = T.ritaglio, D = B.doc, p = B.Espandi.vista(), t = B.Espandi.tinta(), r = [c.x, c.y, c.w, c.h].map(function (n) { return n * v.z * dpr; }), X = v.x * dpr, Y = v.y * dpr;
        if (p) { B.doc = p.doc; try { B.componi(x, v.z * dpr / p.k, (v.x + p.x * v.z) * dpr, (v.y + p.y * v.z) * dpr); } finally { B.doc = D; } } else B.componi(x, v.z * dpr, X, Y);
        if (t) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-over'; x.fillStyle = t; x.beginPath(); x.rect(X + r[0], Y + r[1], r[2], r[3]); x.rect(X, Y, D.w * v.z * dpr, D.h * v.z * dpr); x.fill('evenodd'); x.restore(); }
        quadretti(x, c);
    }
    /* quadretti sotto le parti trasparenti; un pixel piu' stretti della tela, se no ai bordi si vedrebbe una linea */
    var motivo = null, lato = 0;
    function quadretti(x, q) {
        if (lato !== dpr) {
            var c = B.canvas(20 * dpr, 20 * dpr), y = c.getContext('2d'), m = c.width / 2; lato = dpr;
            y.fillStyle = '#fff'; y.fillRect(0, 0, c.width, c.height); y.fillStyle = '#c9d0d6'; y.fillRect(0, 0, m, m); y.fillRect(m, m, m, m); motivo = x.createPattern(c, 'repeat');
        }
        q = q || { x: 0, y: 0, w: B.doc.w, h: B.doc.h }; var X = Math.round((v.x + q.x * v.z) * dpr), Y = Math.round((v.y + q.y * v.z) * dpr), W = Math.round(q.w * v.z * dpr), H = Math.round(q.h * v.z * dpr);
        x.save(); x.setTransform(1, 0, 0, 1, X, Y); x.globalCompositeOperation = 'destination-over'; x.fillStyle = motivo; x.fillRect(1, 1, W - 2, H - 2); x.restore();
    }
    /* angoli del livello sullo schermo, e maniglia per ruotare: sopra il livello, o sotto se li' non ci sta */
    function angoli(l) {
        var a = l.w * Math.abs(l.sx) / 2 * v.z, b = l.h * Math.abs(l.sy) / 2 * v.z, co = Math.cos(l.rot), se = Math.sin(l.rot), cx = l.x * v.z + v.x, cy = l.y * v.z + v.y;
        function q(x, y) { return { x: cx + x * co - y * se, y: cy + x * se + y * co }; }
        var g = q(0, -b - 34), base = q(0, -b);
        if (g.x < 12 || g.y < 12 || g.x > LW - 12 || g.y > LH - 12) { var h = q(0, b + 34); if (h.x > 12 && h.y > 12 && h.x < LW - 12 && h.y < LH - 12) { g = h; base = q(0, b); } }
        return { c: { x: cx, y: cy }, a: a, b: b, v: [q(-a, -b), q(a, -b), q(a, b), q(-a, b)], g: g, base: base };
    }
    /* zona di una maschera, colorata sopra l'immagine: T.velo(x, z, ox, oy) la disegna in bianco su un canvas grande come lo schermo */
    T.velo = null; var foglio = null;
    T.fermo = false;                     /* true: le dita spostano solo la vista, non i livelli */
    function disegnaVelo(s) {
        foglio = foglio || B.canvas(1, 1); foglio.width = sopra.width; foglio.height = sopra.height; var x = foglio.getContext('2d'); T.velo(x, v.z * dpr, v.x * dpr, v.y * dpr);
        x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ff2d6f'; x.fillRect(0, 0, foglio.width, foglio.height);
        s.save(); s.setTransform(1, 0, 0, 1, 0, 0); s.globalAlpha = .5; s.drawImage(foglio, 0, 0); s.restore();
    }
    /* ---------------- contagocce e lente ---------------- */
    T.goccia = null;                     /* funzione che riceve il colore toccato, mentre si usa il contagocce */
    function coloreIn(p) {               /* colore che si vede nel punto p, null fuori dall'immagine */
        var D = B.doc, X = (p.x - v.x) / v.z, Y = (p.y - v.y) / v.z; if (X < 0 || Y < 0 || X >= D.w || Y >= D.h) return null;
        var q = tela.getContext('2d').getImageData(Math.max(0, Math.round(p.x * dpr) - 1), Math.max(0, Math.round(p.y * dpr) - 1), 3, 3).data, s = [0, 0, 0]; for (var i = 0; i < 36; i += 4) for (var k = 0; k < 3; k++) s[k] += q[i + k];
        return '#' + s.map(function (n) { return ('0' + Math.round(n / 9).toString(16)).slice(-2); }).join('');
    }
    /* cerchio sopra il dito con quello che c'e' sotto, ingrandito; col = colore dell'anello */
    function lente(s, p, col) {
        var R = 46, y = p.y - 92 < R + 6 ? p.y + 92 : p.y - 92, x = Math.min(LW - R - 6, Math.max(R + 6, p.x)), q = 9; s.save(); s.beginPath(); s.arc(x, y, R, 0, TAU); s.fillStyle = '#0b0d10'; s.fill(); s.save(); s.clip(); s.imageSmoothingEnabled = false;
        s.drawImage(tela, (p.x - q) * dpr, (p.y - q) * dpr, 2 * q * dpr, 2 * q * dpr, x - R, y - R, 2 * R, 2 * R); s.restore();
        s.beginPath(); s.arc(x, y, R, 0, TAU); s.lineWidth = 11; s.strokeStyle = 'rgba(11,16,22,.8)'; s.stroke(); s.lineWidth = 8; s.strokeStyle = col || AZZURRO; s.stroke();
        s.beginPath(); s.moveTo(x - 8, y); s.lineTo(x + 8, y); s.moveTo(x, y - 8); s.lineTo(x, y + 8); s.lineWidth = 3; s.strokeStyle = 'rgba(11,16,22,.7)'; s.stroke(); s.lineWidth = 1.2; s.strokeStyle = '#fff'; s.stroke(); s.restore();
    }
    /* ---------------- quattro punti della prospettiva ----------------
       T.quadro = { l, q } mentre si scelgono: l = livello, q = quattro punti in pixel della sua immagine */
    T.quadro = null;
    function sulLivello(l, a, b) { var x = (a - (l.px || 0) - l.w / 2) * l.sx, y = (b - (l.py || 0) - l.h / 2) * l.sy, co = Math.cos(l.rot), se = Math.sin(l.rot); return { x: (l.x + x * co - y * se) * v.z + v.x, y: (l.y + x * se + y * co) * v.z + v.y }; }
    function nelLivello(l, p) { var x = (p.x - v.x) / v.z - l.x, y = (p.y - v.y) / v.z - l.y, co = Math.cos(l.rot), se = Math.sin(l.rot); return { x: (x * co + y * se) / l.sx + l.w / 2 + (l.px || 0), y: (y * co - x * se) / l.sy + l.h / 2 + (l.py || 0) }; }
    function disegnaQuadro(s) {
        var Q = T.quadro, l = Q.q.map(function (p) { return sulLivello(Q.l, p.x, p.y); }), ok = B.Prospettiva.valido(Q.q); s.beginPath(); l.forEach(function (p, i) { if (i) s.lineTo(p.x, p.y); else s.moveTo(p.x, p.y); }); s.closePath();
        s.fillStyle = ok ? 'rgba(77,178,255,.14)' : 'rgba(255,81,71,.25)'; s.fill(); s.strokeStyle = 'rgba(11,16,22,.6)'; s.lineWidth = 4; s.stroke(); s.strokeStyle = ok ? AZZURRO : '#ff5147'; s.lineWidth = 2; s.stroke();
        l.forEach(function (p) { tondo(s, p, 11); s.beginPath(); s.arc(p.x, p.y, 2.5, 0, TAU); s.fillStyle = s.strokeStyle; s.fill(); }); if (g && g.tipo === 'quadro') lente(s, l[g.n]);
    }
    /* ---------------- vertici di un triangolo o di un poligono (Disegna) ----------------
       pallini grandi = vertici, piccoli = meta' dei lati: trascinandone uno nasce un vertice. Portandone uno sopra il vicino sparisce */
    function suiVertici() { var l = mio(); return l && B.Disegno.vertici && B.Disegno.conVertici(l) ? l : null; }
    function vertici(l) { var q = l.dis.q, p = B.Disegno.punti(l).map(function (u) { return sulLivello(l, u.x * q + l.w / 2, u.y * q + l.h / 2); }); return { v: p, m: p.map(function (a, i) { var b = p[(i + 1) % p.length]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }) }; }
    function disegnaVertici(s) {
        var l = suiVertici(), k = vertici(l); s.beginPath(); k.v.forEach(function (p, i) { if (i) s.lineTo(p.x, p.y); else s.moveTo(p.x, p.y); }); s.closePath(); s.strokeStyle = 'rgba(11,16,22,.55)'; s.lineWidth = 4; s.stroke(); s.strokeStyle = AZZURRO; s.lineWidth = 2; s.setLineDash([7, 5]); s.stroke(); s.setLineDash([]);
        if (k.v.length < 24) k.m.forEach(function (p) { tondo(s, p, 4.5); }); k.v.forEach(function (p) { tondo(s, p, 9); });
    }
    function presaVertice(l, p) {
        var k = vertici(l), n = -1, m = 28, t = B.Disegno.punti(l), nuovo = false; k.v.forEach(function (a, i) { var e = lontani(a, p); if (e < m) { m = e; n = i; } });
        if (n < 0 && t.length < 24) { m = 22; k.m.forEach(function (a, i) { var e = lontani(a, p); if (e < m) { m = e; n = i; nuovo = true; } }); } if (n < 0) return false;
        var o = nuovo ? k.m[n] : k.v[n]; if (nuovo) { var a = t[n], b = t[(n + 1) % t.length]; t.splice(++n, 0, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); }
        g.tipo = 'vertice'; g.n = n; g.pt = t; g.dx = o.x - p.x; g.dy = o.y - p.y; g.da0 = { x: l.x, y: l.y, w: l.w, h: l.h, sx: l.sx, sy: l.sy, rot: l.rot, px: 0, py: 0, q: l.dis.q }; return true;
    }
    function muoviVertice(p, finito) {
        var a = nelLivello(g.da0, { x: p.x + g.dx, y: p.y + g.dy }), q = g.da0.q, t = g.pt.map(function (u) { return { x: u.x, y: u.y }; }); t[g.n] = { x: (a.x - g.da0.w / 2) / q, y: (a.y - g.da0.h / 2) / q };
        if (finito && t.length > 3) { var su = t[g.n], n = t.length, vicino = [t[(g.n + 1) % n], t[(g.n + n - 1) % n]].some(function (u) { return Math.hypot(u.x - su.x, u.y - su.y) * v.z < 16; }); if (vicino) t.splice(g.n, 1); }
        B.Disegno.mettiVertici(t, finito);
    }
    T.pennello = null;                   /* 'Gomma', 'Disegno', 'Correzione' o 'Maschera' mentre quello strumento e' aperto */
    T.punta = null;                      /* cerchio che mostra la dimensione della punta: { x, y } sullo schermo, null = nascosto */
    T.prova = false;                     /* true mentre si regola la punta: la si mostra al centro, a dimensione e durezza vere */
    function disegnaPunta(s) {
        var P = B[T.pennello], p = T.punta, r = P.grande / 2;
        if (T.prova) {
            p = { x: LW / 2, y: Math.max(116, LH * .33) }; var mor = P.forma && P.forma !== 'pennello' ? 0 : P.morbida, m = Math.max(r + 16, 46);
            s.fillStyle = 'rgba(11,13,16,.88)'; s.beginPath(); if (s.roundRect) s.roundRect(p.x - m, p.y - m, 2 * m, 2 * m, 18); else s.rect(p.x - m, p.y - m, 2 * m, 2 * m); s.fill(); s.lineWidth = 1; s.strokeStyle = 'rgba(77,178,255,.5)'; s.stroke();
            s.globalAlpha = (P.forza || 100) / 100; s.drawImage(B.Disegno.timbro(mor, P.colore || '#ffffff'), p.x - r, p.y - r, 2 * r, 2 * r); s.globalAlpha = 1;
        }
        if (P.segno && P.segno()) { var q = P.segno(), l = P.dove(), o = sulLivello(l, q.x, q.y); s.beginPath(); s.moveTo(o.x - 11, o.y); s.lineTo(o.x + 11, o.y); s.moveTo(o.x, o.y - 11); s.lineTo(o.x, o.y + 11); s.lineWidth = 4; s.strokeStyle = 'rgba(11,16,22,.7)'; s.stroke(); s.lineWidth = 2; s.strokeStyle = '#ffd60a'; s.stroke(); }
        if (!p) return; s.beginPath(); s.arc(p.x, p.y, r, 0, TAU); s.lineWidth = 3.5; s.strokeStyle = 'rgba(11,16,22,.7)'; s.stroke(); s.lineWidth = 1.5; s.strokeStyle = '#fff'; s.stroke();
    }
    /* ---------------- vignettatura ----------------
       T.cornice = { leggi(), scrivi({ sigla: valore }) } mentre lo strumento e' aperto. leggi() -> { l, W, H, vx, vy, va, vb, vr, vt }:
       l = livello (null = tutta l'immagine), W H = sue misure. Il punto al centro si trascina, i quattro sui lati cambiano la forma */
    T.cornice = null; T.nascondi = false;
    function dalForma(c, x, y) {         /* pixel dell'immagine, dal centro della forma -> schermo */
        var g = c.vr * Math.PI / 180, a = Math.cos(g), b = Math.sin(g), X = c.vx / 1000 * c.W + x * a - y * b, Y = c.vy / 1000 * c.H + x * b + y * a, l = c.l;
        if (l) { var u = (X - l.w / 2) * l.sx, k = (Y - l.h / 2) * l.sy, co = Math.cos(l.rot), se = Math.sin(l.rot); X = l.x + u * co - k * se; Y = l.y + u * se + k * co; } return { x: X * v.z + v.x, y: Y * v.z + v.y };
    }
    function inImmagine(c, p) {          /* schermo -> pixel dell'immagine */
        var X = (p.x - v.x) / v.z, Y = (p.y - v.y) / v.z, l = c.l; if (!l) return { x: X, y: Y };
        X -= l.x; Y -= l.y; var co = Math.cos(l.rot), se = Math.sin(l.rot); return { x: (X * co + Y * se) / l.sx + l.w / 2, y: (Y * co - X * se) / l.sy + l.h / 2 };
    }
    function punti4(c) { var a = c.va / 1000 * c.W, b = c.vb / 1000 * c.H; return [['va', a, 0], ['va', -a, 0], ['vb', 0, b], ['vb', 0, -b]].map(function (q) { var p = dalForma(c, q[1], q[2]); p.k = q[0]; return p; }); }
    function disegnaCornice(s) {
        var c = T.cornice.leggi(); if (!c || T.nascondi) return; var a = c.va / 1000 * c.W, b = c.vb / 1000 * c.H, n = 2 / (2 + c.vt * c.vt / 1e4 * 14), t, p;
        s.beginPath(); for (var i = 0; i < 120; i++) { t = i / 120 * TAU; var x = Math.cos(t), y = Math.sin(t); p = dalForma(c, a * Math.sign(x) * Math.pow(Math.abs(x), n), b * Math.sign(y) * Math.pow(Math.abs(y), n)); if (i) s.lineTo(p.x, p.y); else s.moveTo(p.x, p.y); } s.closePath();
        s.strokeStyle = 'rgba(11,16,22,.5)'; s.lineWidth = 3.5; s.stroke(); s.strokeStyle = AZZURRO; s.lineWidth = 1.5; s.setLineDash([7, 5]); s.stroke(); s.setLineDash([]);
        punti4(c).forEach(function (q) { tondo(s, q, 7); }); p = dalForma(c, 0, 0); tondo(s, p, 11); s.beginPath(); s.arc(p.x, p.y, 3.5, 0, TAU); s.fillStyle = AZZURRO; s.fill();
    }
    function presaCornice(p) {
        var c = T.cornice.leggi(); if (!c) return null; var m = dalForma(c, 0, 0), dm = lontani(p, m), l = punti4(c).map(function (q) { return { k: q.k, d: lontani(p, q) }; }).sort(function (a, b) { return a.d - b.d; })[0];
        if (l.d < 28 && l.d < dm) return { k: l.k }; return dm < 40 ? { k: 'c', dx: m.x - p.x, dy: m.y - p.y } : null;
    }
    function muoviCornice(o, p) {
        var c = T.cornice.leggi(), q, x = {}; function tra(n, a, b) { return Math.round(Math.min(b, Math.max(a, n))); }
        if (o.k === 'c') { q = inImmagine(c, { x: p.x + o.dx, y: p.y + o.dy }); x.vx = tra(q.x / c.W * 1000, 0, 1000); x.vy = tra(q.y / c.H * 1000, 0, 1000); }
        else { q = inImmagine(c, p); var g = c.vr * Math.PI / 180, X = q.x - c.vx / 1000 * c.W, Y = q.y - c.vy / 1000 * c.H, u = Math.abs(o.k === 'va' ? X * Math.cos(g) + Y * Math.sin(g) : Y * Math.cos(g) - X * Math.sin(g)); x[o.k] = tra(u / (o.k === 'va' ? c.W : c.H) * 1000, 40, 1000); }
        T.cornice.scrivi(x);
    }
    T.centro = function () { return { x: LW / 2, y: LH / 2 }; };
    function lati(A) { return [[0, 1, 'a'], [1, 2, 'd'], [2, 3, 'b'], [3, 0, 's']].map(function (q) { return { k: q[2], x: (A.v[q[0]].x + A.v[q[1]].x) / 2, y: (A.v[q[0]].y + A.v[q[1]].y) / 2 }; }); }
    function tondo(s, p, r) { s.beginPath(); s.arc(p.x, p.y, r, 0, TAU); s.fillStyle = '#0b0d10'; s.fill(); s.lineWidth = 2.5; s.stroke(); }
    function disegnaScelta(s) {
        s.lineWidth = 1.5; s.strokeStyle = '#ffd60a';
        if (guide.x) { s.beginPath(); s.moveTo(B.doc.w / 2 * v.z + v.x, 0); s.lineTo(B.doc.w / 2 * v.z + v.x, LH); s.stroke(); }
        if (guide.y) { s.beginPath(); s.moveTo(0, B.doc.h / 2 * v.z + v.y); s.lineTo(LW, B.doc.h / 2 * v.z + v.y); s.stroke(); }
        var l = virt() || B.scelto(); if (!l || !l.vis) return;
        if (l.gruppo) membri().forEach(function (m) { var a = angoli(m); s.beginPath(); a.v.forEach(function (p, i) { if (i) s.lineTo(p.x, p.y); else s.moveTo(p.x, p.y); }); s.closePath(); s.strokeStyle = 'rgba(11,16,22,.5)'; s.lineWidth = 3; s.stroke(); s.strokeStyle = 'rgba(77,178,255,.8)'; s.lineWidth = 1; s.stroke(); });
        var A = angoli(l);
        s.beginPath(); A.v.forEach(function (p, i) { if (i) s.lineTo(p.x, p.y); else s.moveTo(p.x, p.y); }); s.closePath();
        s.strokeStyle = 'rgba(11,16,22,.55)'; s.lineWidth = 4; s.stroke();
        s.strokeStyle = AZZURRO; s.lineWidth = 2; s.setLineDash(l.blocc ? [3, 5] : [7, 5]); s.stroke(); s.setLineDash([]);
        if (l.blocc) return;
        s.beginPath(); s.moveTo(A.base.x, A.base.y); s.lineTo(A.g.x, A.g.y); s.stroke();
        if (!l.gruppo) lati(A).forEach(function (p) {   /* barrette sui lati */
            if ((/[ab]/.test(p.k) ? A.a : A.b) < MANI) return; s.save(); s.translate(p.x, p.y); s.rotate(l.rot + (/[sd]/.test(p.k) ? TAU / 4 : 0));
            s.beginPath(); if (s.roundRect) s.roundRect(-11, -5, 22, 10, 5); else s.rect(-11, -5, 22, 10); s.fillStyle = '#0b0d10'; s.fill(); s.lineWidth = 2.5; s.stroke(); s.restore();
        });
        A.v.forEach(function (p) { tondo(s, p, 7); }); tondo(s, A.g, 8);
    }

    /* ---------------- gesti ---------------- */
    var dita = new Map(), g = null, ultimo = { t: 0, x: 0, y: 0 };
    function punto(e) { var r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function dentro(l, p, margine) {     /* posizione nel livello, in pixel della sua immagine; null se il punto e' fuori */
        var dx = (p.x - v.x) / v.z - l.x, dy = (p.y - v.y) / v.z - l.y, co = Math.cos(-l.rot), se = Math.sin(-l.rot), m = (margine || 0) / v.z;
        var x = (dx * co - dy * se) / l.sx, y = (dx * se + dy * co) / l.sy, mx = m / Math.abs(l.sx), my = m / Math.abs(l.sy);
        return Math.abs(x) <= l.w / 2 + mx && Math.abs(y) <= l.h / 2 + my ? { x: x + l.w / 2, y: y + l.h / 2 } : null;
    }
    function sotto(p) {                  /* livello piu' alto sotto il dito */
        var D = B.doc, X = (p.x - v.x) / v.z, Y = (p.y - v.y) / v.z; if (X < 0 || Y < 0 || X > D.w || Y > D.h) return null;
        for (var i = D.livelli.length - 1; i >= 0; i--) { var l = D.livelli[i], q = l.vis && l.op && dentro(l, p); if (q && (l.txt || B.pieno(l, q.x + (l.px || 0), q.y + (l.py || 0)))) return l; }
        return null;
    }
    T.sotto = sotto;
    /* ---- piu' livelli scelti insieme ----
       B.gruppo = [id, ...] oppure null. Le dita muovono un livello finto, grande come il riquadro che li contiene tutti, e i livelli lo seguono */
    B.gruppo = null; T.suGruppo = function () {};
    function membri() { return B.gruppo && B.doc ? B.doc.livelli.filter(function (l) { return B.gruppo.indexOf(l.id) >= 0; }) : []; }
    T.membri = membri;
    T.ingombro = function (l) { var a = l.w * Math.abs(l.sx) / 2, b = l.h * Math.abs(l.sy) / 2, co = Math.abs(Math.cos(l.rot)), se = Math.abs(Math.sin(l.rot)), W = a * co + b * se, H = a * se + b * co; return { x0: l.x - W, x1: l.x + W, y0: l.y - H, y1: l.y + H }; };
    function virt() {
        if (g && g.l && g.l.gruppo) return g.l; if (T.pennello || T.fermo) return null; var m = membri(); if (!m.length) return null; var q = m.map(T.ingombro);
        function e(f, k) { return Math[f].apply(0, q.map(function (o) { return o[k]; })); } var x0 = e('min', 'x0'), x1 = e('max', 'x1'), y0 = e('min', 'y0'), y1 = e('max', 'y1');
        return { gruppo: true, vis: true, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0, sx: 1, sy: 1, rot: 0 };
    }
    function prendi(l) { g.l = l; g.l0 = l ? copia(l) : null; g.m0 = l && l.gruppo ? membri().map(function (m) { return { m: m, da: copia(m) }; }) : null; }
    function seguono() { if (!g || !g.m0) return; var l = g.l, z = g.l0, k = l.sx / z.sx, r = l.rot - z.rot, co = Math.cos(r) * k, se = Math.sin(r) * k; g.m0.forEach(function (q) { var x = q.da.x - z.x, y = q.da.y - z.y; q.m.x = l.x + x * co - y * se; q.m.y = l.y + x * se + y * co; q.m.sx = q.da.sx * k; q.m.sy = q.da.sy * k; q.m.rot = q.da.rot + r; }); }
    /* segno scelto in Disegna: le dita lo muovono come un livello, fuori da li' ne disegnano un altro */
    function mio() { return T.pennello === 'Disegno' && B.Disegno.mio(); }
    function lontani(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function copia(l) { return { x: l.x, y: l.y, sx: l.sx, sy: l.sy, rot: l.rot }; }

    function giu(e) {
        if (!B.doc || dita.size >= 2 || (e.pointerType === 'mouse' && e.button)) return;
        e.preventDefault(); try { sopra.setPointerCapture(e.pointerId); } catch (er) {}
        var p = punto(e); dita.set(e.pointerId, p); T.suTocco();
        if (T.goccia && dita.size === 1) { g = { tipo: 'goccia', da: p }; T.punta = p; T.ridisegna(); return; }
        if (dita.size === 2) { lungo(false); if (g && g.tipo === 'confronto') return; dueDita(); return; }
        if (g) return;                   /* e' rimasto un dito di un gesto a due: si aspetta che si alzi */
        g = { tipo: '', da: p, mosso: false, v0: { x: v.x, y: v.y } };
        if (T.quadro) { var Q = T.quadro, n = 0, dd = 1e9; Q.q.forEach(function (a, i) { var o = sulLivello(Q.l, a.x, a.y), e = lontani(o, p); if (e < dd) { dd = e; n = i; g.dx = o.x - p.x; g.dy = o.y - p.y; } }); if (dd < 44) { g.tipo = 'quadro'; g.n = n; } else g.tipo = 'vista'; T.ridisegna(); return; }
        if (T.ritaglio) { g.tipo = 'ritaglia'; g.presa = presaRitaglio(p); g.r0 = Object.assign({}, T.ritaglio); return; }
        var s = B.scelto(), l = null; if (suiVertici()) { if (presaVertice(s, p)) return; if (dentro(s, p)) { g.tipo = 'sposta'; prendi(s); return; } }
        else if (mio() && (l = presa(s, p))) { prendi(l); return; }
        if (T.pennello) { g.tipo = 'gomma'; T.punta = p; var q0 = suFoto(p); B[T.pennello].giu(q0, q0.rx, q0.ry); if (T.pennello === 'Correzione') lungo(true); T.ridisegna(); return; }
        if (T.fermo) { g.tipo = 'vista'; return; }
        if (T.cornice) { g.presa = presaCornice(p); g.tipo = g.presa ? 'cornice' : 'vista'; if (!g.presa) lungo(true); return; }
        lungo(true);
        if (B.modo !== 'livelli') { g.tipo = 'vista'; return; }
        s = virt() || s; if (s && s.vis && !s.blocc) l = presa(s, p);
        if (B.gruppo && !l) { g.tipo = 'vista'; return; }
        if (!l) { l = sotto(p); if (l && !l.blocc) g.tipo = 'sposta'; else { g.tipo = 'vista'; l = null; } }
        prendi(l);
    }
    /* cosa prende il dito sul livello scelto: una maniglia o il livello stesso. Scrive g.tipo; null = niente */
    function presa(s, p) {
        var A = angoli(s); g.c = A.c;
        if (lontani(p, A.g) < MANI) g.tipo = 'ruota';
        else if (A.v.some(function (q) { return lontani(p, q) < MANI; }) && !(dentro(s, p) && Math.min(A.a, A.b) < MANI)) g.tipo = 'scala';
        else if (!s.gruppo && (g.lato = lati(A).find(function (q) { return lontani(p, q) < MANI && (/[ab]/.test(q.k) ? A.a : A.b) >= MANI && !(dentro(s, p) && (/[ab]/.test(q.k) ? A.b : A.a) < MANI); }))) g.tipo = 'lato';
        else if (dentro(s, p, 12)) g.tipo = 'sposta';
        else return null;
        return s;
    }
    /* dito fermo sull'immagine: dopo un attimo si mostra com'era prima della modifica in corso */
    var tLungo = 0; T.suLungo = function () { return false; };
    function lungo(parti) { clearTimeout(tLungo); if (parti) tLungo = setTimeout(function () { if (g && !g.mosso && dita.size === 1 && T.suLungo(true)) g = { tipo: 'confronto' }; }, 380); }
    function dueDita() {
        var q = Array.from(dita.values()), m = { x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2 }, prima = g; if (T.pennello) { B[T.pennello].lascia(); T.punta = null; } var s = virt() || B.scelto(); T.punta = null;
        if (T.ritaglio || T.goccia || T.quadro || T.pennello && !mio() || T.cornice || T.fermo || B.modo !== 'livelli') { if (prima && prima.r0) Object.assign(T.ritaglio, prima.r0); g = { tipo: 'vista2', mosso: true }; }
        else {
            var l = prima && prima.l || (s && s.vis && !s.blocc && (dentro(s, m, 30) || dentro(s, q[0], 12)) ? s : null);
            g = { tipo: l ? 'livello2' : 'vista2', mosso: true }; if (l) prendi(l);
            if (l && !l.gruppo) scegli(l);
        }
        g.m = m; g.dist = Math.max(10, lontani(q[0], q[1])); g.ang = Math.atan2(q[1].y - q[0].y, q[1].x - q[0].x);
        g.giro = 0; g.angU = g.ang; guide.x = guide.y = false;
    }
    /* la rotazione si ferma da sola vicino a 0, 90, 180 e 270 gradi */
    function scatto(r) { var q = Math.round(r / (TAU / 4)) * TAU / 4; return Math.abs(r - q) < .05 ? q : r; }
    function limite(l, k) {              /* ingrandimento ammesso: il livello resta tra 8 pixel e 20 volte la tela */
        var a = Math.max(l.w * Math.abs(l.sx), l.h * Math.abs(l.sy)), M = Math.max(B.doc.w, B.doc.h) * 20; return Math.min(M / a, Math.max(8 / a, k));
    }
    function muovi(e) {
        if (!dita.has(e.pointerId) || !g) return;
        var p = punto(e); dita.set(e.pointerId, p);
        if (g.tipo === 'confronto') return;
        T.ruotando = false;
        if (dita.size === 2 && /2$/.test(g.tipo)) {
            var q = Array.from(dita.values()), m = { x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2 }, dist = Math.max(10, lontani(q[0], q[1])), an = Math.atan2(q[1].y - q[0].y, q[1].x - q[0].x);
            if (g.tipo === 'vista2') { v.x += m.x - g.m.x; v.y += m.y - g.m.y; ingrandisci(dist / g.dist, m.x, m.y); g.m = m; g.dist = dist; }
            else {
                var da = an - g.angU; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; g.giro += da; g.angU = an;
                var l = g.l, k = limite({ w: l.w, h: l.h, sx: g.l0.sx, sy: g.l0.sy }, dist / g.dist), rot = scatto(g.l0.rot + g.giro), r = rot - g.l0.rot, co = Math.cos(r), se = Math.sin(r); T.ruotando = Math.abs(r) > .02;
                /* il punto del livello che stava tra le dita resta tra le dita */
                var cx = g.l0.x - (g.m.x - v.x) / v.z, cy = g.l0.y - (g.m.y - v.y) / v.z;
                l.sx = g.l0.sx * k; l.sy = g.l0.sy * k; l.rot = rot; l.x = (m.x - v.x) / v.z + (cx * co - cy * se) * k; l.y = (m.y - v.y) / v.z + (cx * se + cy * co) * k; seguono();
            }
            T.ridisegna(); return;
        }
        if (dita.size !== 1 || /2$/.test(g.tipo)) return;
        if (g.tipo === 'goccia') { T.punta = p; T.ridisegna(); return; }
        if (g.tipo === 'quadro') { var Q = T.quadro, n = nelLivello(Q.l, { x: p.x + g.dx, y: p.y + g.dy }), a0 = Q.l.px || 0, b0 = Q.l.py || 0; Q.q[g.n] = { x: Math.min(a0 + Q.l.w, Math.max(a0, n.x)), y: Math.min(b0 + Q.l.h, Math.max(b0, n.y)) }; g.mosso = true; T.ridisegna(); return; }
        if (g.tipo === 'vertice') { if (!g.mosso && lontani(p, g.da) < SOGLIA) return; g.mosso = true; muoviVertice(p, false); return; }
        if (g.tipo === 'gomma') { if (!g.mosso && lontani(p, g.da) >= SOGLIA) { g.mosso = true; lungo(false); } T.punta = p; var tutti = e.getCoalescedEvents ? e.getCoalescedEvents() : []; B[T.pennello].muovi((tutti.length ? tutti : [e]).map(function (x) { return suFoto(punto(x)); })); T.ridisegna(); return; }
        var dx = p.x - g.da.x, dy = p.y - g.da.y;
        if (!g.mosso) { if (Math.hypot(dx, dy) < SOGLIA) return; g.mosso = true; lungo(false); if (g.l && !g.l.gruppo) scegli(g.l); }
        if (g.tipo === 'vista') { v.x = g.v0.x + dx; v.y = g.v0.y + dy; ferma(); }
        else if (g.tipo === 'cornice') muoviCornice(g.presa, p);
        else if (g.tipo === 'ritaglia') { var a = daSchermo(g.da), b = daSchermo(p); muoviRitaglio(b.x - a.x, b.y - a.y); }
        else if (g.tipo === 'sposta') {
            var D = B.doc, X = g.l0.x + dx / v.z, Y = g.l0.y + dy / v.z;
            guide.x = Math.abs(X - D.w / 2) * v.z < 6; guide.y = Math.abs(Y - D.h / 2) * v.z < 6;       /* si ferma al centro della tela */
            g.l.x = guide.x ? D.w / 2 : X; g.l.y = guide.y ? D.h / 2 : Y;
        } else if (g.tipo === 'ruota') { T.ruotando = true;
            g.l.rot = scatto(g.l0.rot + Math.atan2(p.y - g.c.y, p.x - g.c.x) - Math.atan2(g.da.y - g.c.y, g.da.x - g.c.x));
        } else if (g.tipo === 'lato') {      /* il lato opposto resta fermo */
            var k0 = g.lato.k, or = /[sd]/.test(k0), verso = /[db]/.test(k0) ? 1 : -1, cs = Math.cos(g.l0.rot), sn = Math.sin(g.l0.rot), asse = or ? { x: cs, y: sn } : { x: -sn, y: cs };
            var M0 = or ? g.l.w * Math.abs(g.l0.sx) : g.l.h * Math.abs(g.l0.sy), M1 = Math.min(Math.max(B.doc.w, B.doc.h) * 20, Math.max(8, M0 + (dx * asse.x + dy * asse.y) / v.z * verso)), sp = (M1 - M0) / 2 * verso;
            if (or) g.l.sx = g.l0.sx * M1 / M0; else g.l.sy = g.l0.sy * M1 / M0; g.l.x = g.l0.x + asse.x * sp; g.l.y = g.l0.y + asse.y * sp;
        } else if (g.tipo === 'scala') {
            var f = limite({ w: g.l.w, h: g.l.h, sx: g.l0.sx, sy: g.l0.sy }, lontani(p, g.c) / Math.max(1, lontani(g.da, g.c))); g.l.sx = g.l0.sx * f; g.l.sy = g.l0.sy * f;
        }
        seguono(); T.ridisegna();
    }
    function su(e) {
        if (!dita.delete(e.pointerId) || !g) return; T.ruotando = false;
        lungo(false); if (dita.size) return;
        var f = g; if (f.tipo === 'vertice') { if (f.mosso) muoviVertice(punto(e), true); g = null; T.suScelta(); return; }
        if (f.tipo === 'goccia') { var col = T.goccia && e.type === 'pointerup' ? coloreIn(punto(e)) : null, fai = T.goccia; g = null; T.punta = null; if (col) { T.goccia = null; fai(col); } T.ridisegna(); return; }
        if (f.m0 && f.mosso && e.type === 'pointercancel') { Object.assign(f.l, f.l0); seguono(); }
        g = null; guide.x = guide.y = false;
        if (f.tipo === 'confronto') { T.suLungo(false); return; }
        if (f.tipo === 'ritaglia' && f.mosso) { base(); if (fuori()) T.suEspandi(); }
        if (f.tipo === 'gomma') { B[T.pennello].su(f.da); T.punta = null; T.suModifica(); return; }
        if (f.l && f.mosso) {
            if (e.type === 'pointercancel' && !/2$/.test(f.tipo)) Object.assign(f.l, f.l0);
            f.l.rot = Math.atan2(Math.sin(f.l.rot), Math.cos(f.l.rot)); if (Math.abs(f.l.rot) < 1e-9) f.l.rot = 0;
            T.suModifica();
        } else if (!f.mosso && !T.ritaglio && e.type === 'pointerup') {
            var ora = Date.now();
            if (ora - ultimo.t < 320 && lontani(f.da, ultimo) < 30) { ultimo.t = 0; T.adatta(); return; }
            ultimo = { t: ora, x: f.da.x, y: f.da.y };
            if (B.gruppo && !T.pennello && !T.fermo) { T.suGruppo(sotto(f.da)); return; }
            if (B.modo === 'livelli' && !T.cornice && !T.quadro && !T.fermo && !/^(ruota|scala|lato)$/.test(f.tipo)) { var q = sotto(f.da); if (!T.pennello || q && q.dis && !q.blocc) scegli(q); }
        }
        if (f.tipo === 'vista2' && T.pennello === 'Disegno') T.suScelta();       /* la dimensione della punta dipende da quanto si e' ingrandito */
        T.ridisegna();
    }
    function scegli(l) { var id = l ? l.id : null; if (id === B.sel) return; B.sel = id; T.suScelta(); }
    /* punto dello schermo -> pixel dell'immagine del livello su cui si lavora, con la dimensione della punta */
    function suFoto(p) {
        var P = B[T.pennello], l = P.dove ? P.dove() : B.scelto(), x = (p.x - v.x) / v.z - l.x, y = (p.y - v.y) / v.z - l.y, co = Math.cos(l.rot), se = Math.sin(l.rot), R = P.grande / 2 / v.z;
        return { x: (x * co + y * se) / l.sx + l.w / 2 + (l.px || 0), y: (y * co - x * se) / l.sy + l.h / 2 + (l.py || 0), rx: R / Math.abs(l.sx), ry: R / Math.abs(l.sy) };
    }
    T.lascia = function () { T.goccia = T.quadro = null; lungo(false); T.ruotando = false; if (g && g.tipo === 'confronto') T.suLungo(false); T.punta = null; T.prova = false; T.velo = null; T.fermo = false; T.cornice = null; T.nascondi = false; dita.clear(); g = null; guide.x = guide.y = false; };

    /* ---------------- ritaglio ---------------- */
    /* Il riquadro e' in pixel della tela, oppure dell'immagine del livello: in quel caso segue la sua rotazione.
       inTela: da pixel del riquadro a pixel della tela.   daSchermo: da punto dello schermo a pixel del riquadro */
    function inTela(a, b) {
        var l = T.ritaglio.l; if (!l) return { x: a, y: b };
        var x = (a - (l.px || 0) - l.w / 2) * l.sx, y = (b - (l.py || 0) - l.h / 2) * l.sy, co = Math.cos(l.rot), se = Math.sin(l.rot); return { x: l.x + x * co - y * se, y: l.y + x * se + y * co };
    }
    T.inTela = inTela;
    function suSchermo(a, b) { var p = inTela(a, b); return { x: p.x * v.z + v.x, y: p.y * v.z + v.y }; }
    function daSchermo(p) {
        var l = T.ritaglio.l, x = (p.x - v.x) / v.z, y = (p.y - v.y) / v.z; if (!l) return { x: x, y: y };
        x -= l.x; y -= l.y; var co = Math.cos(l.rot), se = Math.sin(l.rot); return { x: (x * co + y * se) / l.sx + l.w / 2 + (l.px || 0), y: (y * co - x * se) / l.sy + l.h / 2 + (l.py || 0) };
    }
    function grana() { var l = T.ritaglio.l; return { x: v.z * (l ? Math.abs(l.sx) : 1), y: v.z * (l ? Math.abs(l.sy) : 1) }; }      /* pixel dello schermo per ogni pixel del riquadro */
    T.iniziaRitaglio = function (l) {
        var D = B.doc, i = l && B.immagine(l.img);
        T.ritaglio = l ? { x: l.px || 0, y: l.py || 0, w: l.w, h: l.h, r: 0, W: i.w, H: i.h, l: l } : { x: 0, y: 0, w: D.w, h: D.h, r: 0, W: D.w, H: D.h, l: null };
        B.intero = l ? l.id : null; T.ritaglio.t = 0; base(); T.adatta();
    };
    T.iniziaEspandi = function () { var D = B.doc; T.ritaglio = { x: 0, y: 0, w: D.w, h: D.h, r: 0, W: D.w, H: D.h, l: null, t: 0, fuori: true }; T.adatta(); };
    T.finisciRitaglio = function () { T.ritaglio = null; B.intero = null; T.adatta(); };
    T.proporzione = function (r) {       /* il riquadro piu' grande possibile con quella proporzione, al centro; 'o' = quella intera */
        var c = T.ritaglio;
        if (r === 'o') r = c.W / c.H;
        if (c.fuori) { c.r = r; if (r) { c.w = Math.max(c.W, c.H * r); c.h = Math.max(c.H, c.w / r); c.x = (c.W - c.w) / 2; c.y = (c.H - c.h) / 2; } T.ridisegna(); return; }       /* il piu' piccolo che contiene tutta l'immagine */
        else if (r && c.l) { if (Math.abs(Math.sin(c.l.rot)) > .7072) r = 1 / r; r *= Math.abs(c.l.sy / c.l.sx); }      /* la proporzione vale per come il livello si vede: coricato o allungato */
        c.r = r; if (r) { c.w = Math.min(c.W, c.H * r); c.h = c.w / r; c.x = (c.W - c.w) / 2; c.y = (c.H - c.h) / 2; base(true); T.storta(c.t); }
        T.ridisegna();
    };
    /* ---- tutta l'immagine inclinata ----
       c.t = inclinazione in radianti, attorno al centro della tela; c.b = riquadro voluto: distanza del centro (sull'immagine diritta) e misure.
       Il riquadro si stringe quanto basta per non prendere gli angoli vuoti, e torna largo raddrizzando */
    function base(centrato) {
        var c = T.ritaglio; if (!c || c.l || c.fuori) return; var x = c.x + c.w / 2 - c.W / 2, y = c.y + c.h / 2 - c.H / 2, co = Math.cos(c.t), se = Math.sin(c.t);
        c.b = centrato ? { x: 0, y: 0, w: c.w, h: c.h } : { x: x * co + y * se, y: y * co - x * se, w: c.w, h: c.h };
    }
    T.storta = function (t) {
        var c = T.ritaglio, b = c.b; if (c.l) return; c.t = t; var co = Math.cos(t), se = Math.sin(t), A = Math.abs(co), E = Math.abs(se), p = b.w / 2, q = b.h / 2, ox = b.x * co - b.y * se, oy = b.x * se + b.y * co, X = c.W / 2, Y = c.H / 2;
        function quanto(n) { return Math.min(1, (X - Math.abs(ox) * n) / p, (Y - Math.abs(oy) * n) / q, (X - Math.abs(b.x) * n) / (p * A + q * E), (Y - Math.abs(b.y) * n) / (p * E + q * A)); }
        var n = 1, k = quanto(1), min = Math.min(.6, quanto(0) * .95); while (k < min && n > 0) { n = Math.max(0, n - .01); k = quanto(n); }       /* vicino ai bordi si avvicina al centro, se no diventerebbe minuscolo */
        c.w = b.w * k; c.h = b.h * k; c.x = X + ox * n - c.w / 2; c.y = Y + oy * n - c.h / 2; T.ridisegna();
    };
    /* tutta l'immagine e' stata girata di 90 gradi ('gira') o specchiata ('orizzontale', 'verticale'): il riquadro la segue */
    T.giraRitaglio = function (mossa) {
        var c = T.ritaglio, x = c.x, w0 = c.w, W = c.W;
        if (mossa === 'orizzontale') c.x = c.W - c.x - c.w; else if (mossa === 'verticale') c.y = c.H - c.y - c.h;
        else { c.x = c.H - c.y - c.h; c.y = x; c.w = c.h; c.h = w0; c.W = c.H; c.H = W; if (c.r) c.r = 1 / c.r; }
        if (mossa !== 'gira') c.t = -c.t; base();
    };
    function presaRitaglio(q) {          /* lati presi dal dito: s = sinistra, d = destra, a = alto, b = basso; vuoto = tutto il riquadro */
        var c = T.ritaglio, p = daSchermo(q), x0 = c.x, y0 = c.y, x1 = x0 + c.w, y1 = y0 + c.h, gr = grana(), m = 26 / gr.x, n = 26 / gr.y, k = '';
        if (p.y > y0 - n && p.y < y1 + n) { if (Math.abs(p.x - x0) < m && Math.abs(p.x - x0) <= Math.abs(p.x - x1)) k += 's'; else if (Math.abs(p.x - x1) < m) k += 'd'; }
        if (p.x > x0 - m && p.x < x1 + m) { if (Math.abs(p.y - y0) < n && Math.abs(p.y - y0) <= Math.abs(p.y - y1)) k += 'a'; else if (Math.abs(p.y - y1) < n) k += 'b'; }
        return k;
    }
    /* riquadro di Espandi: non si stringe mai dentro l'immagine e arriva a quattro volte le sue misure */
    function muoviFuori(dx, dy) {
        var c = T.ritaglio, o = g.r0, k = g.presa, D = { w: c.W, h: c.H }, s = k.indexOf('s') >= 0, de = k.indexOf('d') >= 0, a = k.indexOf('a') >= 0, b = k.indexOf('b') >= 0;
        function tra(n, m, M) { return Math.max(m, Math.min(M, n)); }
        if (!k) { c.x = tra(o.x + dx, D.w - o.w, 0); c.y = tra(o.y + dy, D.h - o.h, 0); return; }       /* cambia solo dove sta l'immagine dentro il riquadro */
        var W = o.w + (s ? -dx : de ? dx : 0), H = o.h + (a ? -dy : b ? dy : 0), mw = s ? o.x + o.w : de ? D.w - o.x : c.r ? D.w : o.w, mh = a ? o.y + o.h : b ? D.h - o.y : c.r ? D.h : o.h;
        if (!c.r) { W = tra(W, mw, Math.max(mw, D.w * 4)); H = tra(H, mh, Math.max(mh, D.h * 4)); }
        else { if (!s && !de) W = H * c.r; else if (a || b) W = Math.max(W, H * c.r); var min = Math.max(mw, mh * c.r); W = tra(W, min, Math.max(min, Math.min(D.w * 4, D.h * 4 * c.r))); H = W / c.r; }
        c.w = W; c.h = H; c.x = s ? o.x + o.w - W : de ? o.x : tra(o.x - (W - o.w) / 2, D.w - W, 0); c.y = a ? o.y + o.h - H : b ? o.y : tra(o.y - (H - o.h) / 2, D.h - H, 0);
    }
    function muoviRitaglio(dx, dy) {
        if (fuori()) { muoviFuori(dx, dy); return; }
        var c = T.ritaglio, o = g.r0, k = g.presa, D = { w: c.W, h: c.H }, min = Math.min(16, D.w, D.h);
        if (!k) { c.x = Math.min(D.w - o.w, Math.max(0, o.x + dx)); c.y = Math.min(D.h - o.h, Math.max(0, o.y + dy)); return; }
        var s = k.indexOf('s') >= 0, de = k.indexOf('d') >= 0, a = k.indexOf('a') >= 0, b = k.indexOf('b') >= 0;
        if (!c.r) {
            if (s) { c.x = Math.min(o.x + o.w - min, Math.max(0, o.x + dx)); c.w = o.x + o.w - c.x; }
            if (de) c.w = Math.min(D.w - o.x, Math.max(min, o.w + dx));
            if (a) { c.y = Math.min(o.y + o.h - min, Math.max(0, o.y + dy)); c.h = o.y + o.h - c.y; }
            if (b) c.h = Math.min(D.h - o.y, Math.max(min, o.h + dy));
            return;
        }
        /* proporzione fissa: resta fermo il lato o l'angolo opposto; se si tira un lato solo, l'altra misura cresce dal centro */
        var W = (s || de) ? o.w + (s ? -dx : dx) : (o.h + (a ? -dy : dy)) * c.r;
        if ((s || de) && (a || b)) W = Math.max(W, (o.h + (a ? -dy : dy)) * c.r);
        var mx = s ? o.x + o.w : de ? D.w - o.x : 2 * Math.min(o.x + o.w / 2, D.w - o.x - o.w / 2), my = a ? o.y + o.h : b ? D.h - o.y : 2 * Math.min(o.y + o.h / 2, D.h - o.y - o.h / 2);
        W = Math.max(min * Math.max(1, c.r), Math.min(W, mx, my * c.r)); c.w = W; c.h = W / c.r;
        c.x = s ? o.x + o.w - c.w : de ? o.x : o.x + (o.w - c.w) / 2; c.y = a ? o.y + o.h - c.h : b ? o.y : o.y + (o.h - c.h) / 2;
    }
    function disegnaRitaglio(s) {
        var c = T.ritaglio, x = c.x, y = c.y, W = c.w, H = c.h, gr = grana(), L = Math.min(22 / gr.x, W / 3), N = Math.min(22 / gr.y, H / 3);
        function vai(a, b) { var p = suSchermo(a, b); s.moveTo(p.x, p.y); } function linea(a, b) { var p = suSchermo(a, b); s.lineTo(p.x, p.y); }
        function bordo() { vai(x, y); linea(x + W, y); linea(x + W, y + H); linea(x, y + H); s.closePath(); }
        s.fillStyle = 'rgba(0,0,0,.66)'; s.beginPath(); s.rect(0, 0, LW, LH); bordo(); s.fill('evenodd');
        if (!c.fuori) griglia(s, 11, T.ruotando ? .8 : .45, 1);          /* 10 linee per verso: in Ritaglia ci sono sempre, piu' chiare mentre si ruota */
        if (T.terzi) disegnaTerzi(s);
        s.strokeStyle = AZZURRO; s.lineWidth = 2; s.beginPath(); bordo(); s.stroke();
        s.lineWidth = 5; s.lineCap = 'round'; s.beginPath();
        [[x, y, 1, 1], [x + W, y, -1, 1], [x + W, y + H, -1, -1], [x, y + H, 1, -1]].forEach(function (q) { vai(q[0] + L * q[2], q[1]); linea(q[0], q[1]); linea(q[0], q[1] + N * q[3]); });
        vai(x + W / 2 - L / 2, y); linea(x + W / 2 + L / 2, y); vai(x + W / 2 - L / 2, y + H); linea(x + W / 2 + L / 2, y + H);
        vai(x, y + H / 2 - N / 2); linea(x, y + H / 2 + N / 2); vai(x + W, y + H / 2 - N / 2); linea(x + W, y + H / 2 + N / 2); s.stroke();
        if (T.ruotando) return; var fin = c.fuori && B.Espandi.misure(c), t = fin ? fin.W + ' × ' + fin.H : Math.round(c.w) + ' × ' + Math.round(c.h); s.font = '600 13px system-ui, sans-serif'; var lt = s.measureText(t).width + 18, m = suSchermo(x + W / 2, y + H / 2);
        s.fillStyle = 'rgba(11,16,22,.75)'; s.beginPath(); if (s.roundRect) s.roundRect(m.x - lt / 2, m.y - 13, lt, 26, 8); else s.rect(m.x - lt / 2, m.y - 13, lt, 26); s.fill();
        s.fillStyle = '#fff'; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText(t, m.x, m.y + 1);
    }
    B.suPronta = T.ridisegna;
    T.vista = v;
})(window, document);

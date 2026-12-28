/* brushdisegna.js - disegno col dito: pennello, linea, freccia, rettangolo, cerchio, triangolo, stella, cuore.
   Ogni volta che si apre lo strumento si disegna su un livello nuovo, trasparente. Con la conferma il livello si riduce alla parte
   disegnata, cosi' si sposta comodamente. Finche' lo strumento e' aperto si puo' annullare un tratto alla volta. */
(function (w) {
    'use strict';
    var B = w.Brush, G = B.Disegno = { forma: 'pennello', pieno: false, colore: '#ff5147', grande: 14, morbida: 0, forza: 100, attiva: null }, LATO = 2560;

    /* crea il livello su cui disegnare e lo restituisce; chi chiama lo mette nel progetto */
    G.inizia = function (nome) {
        var D = B.doc, k = Math.min(1, LATO / Math.max(D.w, D.h)), base = B.canvas(D.w * k, D.h * k), id = B.registra(B.nuovoId(), base, null, false);
        var l = B.nuovoLivello(nome, { img: id, w: base.width, h: base.height }, { tipo: 'disegno', sx: D.w / base.width, sy: D.h / base.height });
        G.attiva = { id: l.id, base: base, clip: null, tratto: B.canvas(base.width, base.height), fuori: B.canvas(base.width, base.height), passate: [], tolte: [], ora: null }; return l;
    };
    /* il disegno non esce dalla zona: c = canvas grande come il foglio, opaco dove si puo' disegnare; null = ovunque */
    G.dentro = function (c) { var a = G.attiva; a.clip = c; aggiorna([0, 0, a.fuori.width, a.fuori.height]); };
    G.foglio = function () { var b = G.attiva.base; return B.canvas(b.width, b.height); };
    /* chiude; se si e' disegnato qualcosa il livello prende l'immagine finita. Restituisce false se non c'e' niente da tenere */
    G.fine = function (l) {
        var a = G.attiva; G.attiva = null; if (!a || !l || !a.passate.length) return false;
        var r = null; a.passate.forEach(function (p) { var q = limiti(p); r = r ? [Math.min(r[0], q[0]), Math.min(r[1], q[1]), Math.max(r[2], q[2]), Math.max(r[3], q[3])] : q; });
        var x = Math.max(0, Math.floor(r[0])), y = Math.max(0, Math.floor(r[1])), W = Math.min(a.base.width, Math.ceil(r[2])) - x, H = Math.min(a.base.height, Math.ceil(r[3])) - y; if (W < 1 || H < 1) return false;
        var c = B.canvas(W, H); c.getContext('2d').drawImage(a.base, x, y, W, H, 0, 0, W, H);
        l.x += (x + W / 2 - l.w / 2) * l.sx; l.y += (y + H / 2 - l.h / 2) * l.sy; l.w = W; l.h = H; l.img = B.registra(B.nuovoId(), c, null, false);
        if (a.clip) { c = B.canvas(W, H); c.getContext('2d').drawImage(a.clip, x, y, W, H, 0, 0, W, H); l.masc = B.registra(B.nuovoId(), c, null, false); }      /* quello che esce si puo' recuperare con Gomma, Ripristina */
        return true;
    };
    function limiti(p) {                 /* rettangolo occupato da un tratto */
        var X = p.punti.map(function (q) { return q.x; }), Y = p.punti.map(function (q) { return q.y; }), m = p.r * (p.forma === 'freccia' ? 6 : 1.5) + 3;
        return [Math.min.apply(0, X) - m, Math.min.apply(0, Y) - m, Math.max.apply(0, X) + m, Math.max.apply(0, Y) + m];
    }
    G.CHIUSE = ['rettangolo', 'cerchio', 'triangolo', 'stella', 'cuore'];      /* le forme che possono essere solo contorno o piene */
    /* le forme riempiono il riquadro tra il primo punto e il dito, sempre dritte: x y w h = riquadro */
    function sagoma(c, forma, x, y, w, h) {
        function X(v) { return x + v * w; } function Y(v) { return y + v * h; }
        function curva(a, b, e, f, g, i) { c.bezierCurveTo(X(a), Y(b), X(e), Y(f), X(g), Y(i)); }
        if (forma === 'rettangolo') c.rect(x, y, w, h);
        else if (forma === 'cerchio') c.ellipse(X(.5), Y(.5), w / 2, h / 2, 0, 0, 7);
        else if (forma === 'triangolo') { c.moveTo(X(.5), y); c.lineTo(X(1), Y(1)); c.lineTo(x, Y(1)); c.closePath(); }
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
        if (G.CHIUSE.indexOf(p.forma) >= 0) { sagoma(x, p.forma, Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)); if (p.pieno) x.fill(); x.stroke(); }
        else {
            var d = Math.hypot(b.x - a.x, b.y - a.y), an = Math.atan2(b.y - a.y, b.x - a.x), t = p.forma === 'freccia' ? Math.min(d, r * 6) : 0;
            x.moveTo(a.x, a.y); x.lineTo(b.x - Math.cos(an) * t * .6, b.y - Math.sin(an) * t * .6); x.stroke();
            if (t) { x.beginPath(); x.lineWidth = r * .8; x.moveTo(b.x, b.y); [2.62, -2.62].forEach(function (g) { x.lineTo(b.x + Math.cos(an + g) * t, b.y + Math.sin(an + g) * t); }); x.closePath(); x.fill(); x.stroke(); }
        }
    }
    function pulisci(c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); }
    /* quello che si vede = tratti finiti + tratto in corso, solo nel rettangolo cambiato */
    function aggiorna(r) {
        var a = G.attiva, X = Math.max(0, Math.floor(r[0])), Y = Math.max(0, Math.floor(r[1])), W = Math.min(a.fuori.width, Math.ceil(r[2])) - X, H = Math.min(a.fuori.height, Math.ceil(r[3])) - Y; if (W <= 0 || H <= 0) return;
        var x = a.fuori.getContext('2d'); x.clearRect(X, Y, W, H); x.drawImage(a.base, X, Y, W, H, X, Y, W, H);
        if (a.ora) { x.globalAlpha = a.ora.forza; if (a.ora.t) a.ora.t.metti(x, [X, Y, W, H]); else x.drawImage(a.tratto, X, Y, W, H, X, Y, W, H); x.globalAlpha = 1; }
        if (a.clip) { x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.globalCompositeOperation = 'destination-in'; x.drawImage(a.clip, 0, 0); x.restore(); }
    }
    function fissa(p) { var a = G.attiva, x = a.tratto.getContext('2d'); pulisci(a.tratto); traccia(x, p, 0); unisci(p); }
    function unisci(p) { var a = G.attiva, x = a.base.getContext('2d'); x.globalAlpha = p.forza; if (p.t) { p.t.metti(x); p.t = null; } else x.drawImage(a.tratto, 0, 0); x.globalAlpha = 1; pulisci(a.tratto); }
    G.giu = function (p, r) {
        var a = G.attiva; a.ora = { forma: G.forma, pieno: G.pieno, col: G.colore, mor: G.forma === 'pennello' ? G.morbida : 0, forza: G.forza / 100, r: r, punti: [p] };
        if (a.ora.mor) a.ora.t = new B.Tratto(a.base.width, a.base.height, r, r, a.ora.mor, a.ora.col);
        if (G.forma === 'pennello') { traccia(a.tratto.getContext('2d'), a.ora, 0); aggiorna(limiti(a.ora)); }
    };
    G.muovi = function (l) {
        var a = G.attiva, p = a && a.ora; if (!p) return;
        if (p.forma === 'pennello') { var n = p.punti.length; p.punti.push.apply(p.punti, l); traccia(a.tratto.getContext('2d'), p, n); aggiorna(limiti({ forma: p.forma, r: p.r, punti: p.punti.slice(n - 1) })); return; }
        var prima = limiti(p); p.punti = [p.punti[0], l[l.length - 1]]; var x = a.tratto.getContext('2d'); x.clearRect(prima[0], prima[1], prima[2] - prima[0], prima[3] - prima[1]); traccia(x, p, 0); aggiorna(prima); aggiorna(limiti(p));
    };
    G.su = function () { var a = G.attiva, p = a && a.ora; if (!p) return; a.ora = null; if (p.forma !== 'pennello' && p.punti.length < 2) return; unisci(p); a.passate.push(p); a.tolte = []; aggiorna(limiti(p)); };
    G.lascia = function () { var a = G.attiva; if (!a || !a.ora) return; var r = limiti(a.ora); a.ora = null; pulisci(a.tratto); aggiorna(r); };
    G.puo = function (n) { var a = G.attiva; return !!a && !!(n < 0 ? a.passate : a.tolte).length; };
    G.passo = function (n) {
        var a = G.attiva; if (!G.puo(n)) return;
        if (n < 0) { a.tolte.push(a.passate.pop()); pulisci(a.base); a.passate.forEach(fissa); } else { var p = a.tolte.pop(); a.passate.push(p); fissa(p); }
        aggiorna([0, 0, a.fuori.width, a.fuori.height]);
    };
})(window);

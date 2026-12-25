/* brushtratto.js - passata del pennello con bordo morbido, usata da gomma e disegno.

   Ogni punto della passata ha la forza che gli spetta per la sua distanza dal percorso del dito, e ripassando nello stesso tratto non
   si somma: cosi' il bordo resta morbido quanto indicato. morbida = 0 bordo netto, 50 sfuma dalla meta' del raggio, 100 sfuma dal centro.
   I pennelli grandi si calcolano su una copia ridotta e si ingrandiscono: il bordo e' sfumato e non si vede la differenza. */
(function (w) {
    'use strict';
    var B = w.Brush, RAGGIO = 128;
    /* W H = misure del foglio, rx ry = raggi della punta in pixel del foglio, col = '#rrggbb' */
    B.Tratto = function (W, H, rx, ry, morbida, col) {
        var k = Math.min(1, RAGGIO / Math.max(rx, ry)), cw = Math.max(1, Math.ceil(W * k)), ch = Math.max(1, Math.ceil(H * k)), c = B.canvas(cw, ch), x = c.getContext('2d'), forza = new Uint8Array(cw * ch);
        var ax = rx * k, ay = ry * k, n = parseInt(col.slice(1), 16), R = n >> 16, G = n >> 8 & 255, Z = n & 255, larga = Math.max(morbida / 100, Math.min(1, 1.2 / Math.min(ax, ay)));
        /* tabella: distanza al quadrato (0-1) -> forza */
        var tab = new Uint8Array(1025); for (var i = 0; i <= 1024; i++) { var t = Math.min(1, Math.max(0, (Math.sqrt(i / 1024) - 1 + larga) / larga)); tab[i] = Math.round(255 * (1 - t * t * (3 - 2 * t))); }
        this.c = c; this.k = k;
        this.segna = function (a, b) {   /* da a a b, in pixel del foglio */
            var x0 = Math.max(0, Math.floor(Math.min(a.x, b.x) * k - ax)), y0 = Math.max(0, Math.floor(Math.min(a.y, b.y) * k - ay)), x1 = Math.min(cw, Math.ceil(Math.max(a.x, b.x) * k + ax) + 1), y1 = Math.min(ch, Math.ceil(Math.max(a.y, b.y) * k + ay) + 1), lw = x1 - x0, lh = y1 - y0; if (lw <= 0 || lh <= 0) return;
            var px = a.x * k / ax, py = a.y * k / ay, dx = b.x * k / ax - px, dy = b.y * k / ay - py, q = dx * dx + dy * dy, img = x.createImageData(lw, lh), D = img.data, o = 0;
            for (var Y = y0; Y < y1; Y++) for (var X = x0, j = Y * cw + x0, v = (Y + .5) / ay - py; X < x1; X++, j++, o += 4) {
                var u = (X + .5) / ax - px, s = q ? (u * dx + v * dy) / q : 0; s = s < 0 ? 0 : s > 1 ? 1 : s;
                var e = u - s * dx, f = v - s * dy, d = e * e + f * f; if (d < 1) { var z = tab[d * 1024 | 0]; if (z > forza[j]) forza[j] = z; }
                D[o] = R; D[o + 1] = G; D[o + 2] = Z; D[o + 3] = forza[j];
            }
            x.putImageData(img, x0, y0);
        };
        /* i punti di l dal numero n in poi */
        this.punti = function (l, n) { for (; n < l.length; n++) this.segna(l[n ? n - 1 : 0], l[n]); };
        /* disegna la passata su y, tutta o solo nel rettangolo [x, y, larghezza, altezza] del foglio */
        this.metti = function (y, r) { y.imageSmoothingQuality = 'high'; if (r) { y.save(); y.beginPath(); y.rect(r[0], r[1], r[2], r[3]); y.clip(); } y.drawImage(c, 0, 0, cw / k, ch / k); if (r) y.restore(); };
    };
})(window);

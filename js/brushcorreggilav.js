/* brushcorreggilav.js - riempie una parte dell'immagine con pezzi presi attorno, in un lavoratore separato: la pagina non si blocca.

   Riceve { n, px, m, w, h }: px = immagine (RGBA), m = parte da riempire (un byte per punto, diverso da 0). Risponde { n, px } o { n, errore }.
   Per ogni quadratino di 7x7 punti che tocca la parte da riempire si cerca il piu' somigliante tra quelli buoni ("PatchMatch"), poi i colori
   si rifanno dalla media dei quadratini trovati, e si ricomincia. Si parte da una copia piccola e si sale: prima la struttura, poi i particolari. */
'use strict';
var R = 3, LATO = 240, seme = 1;
function caso() { seme = seme + 0x6D2B79F5 | 0; var t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

/* copia ridotta: c = colori (3 per punto), m = da riempire, no = inutilizzabile come fonte (trasparente) */
function riduci(I, w, h) {
    var c = new Float32Array(w * h * 3), m = new Uint8Array(w * h), no = new Uint8Array(w * h), fx = I.w / w, fy = I.h / h;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var x0 = Math.floor(x * fx), x1 = Math.max(x0 + 1, Math.min(I.w, Math.ceil((x + 1) * fx))), y0 = Math.floor(y * fy), y1 = Math.max(y0 + 1, Math.min(I.h, Math.ceil((y + 1) * fy))), r = 0, g = 0, b = 0, n = 0, i = y * w + x;
        for (var Y = y0; Y < y1; Y++) for (var X = x0; X < x1; X++) { var j = Y * I.w + X; if (I.m[j]) { m[i] = 1; continue; } if (I.no[j]) { no[i] = 1; continue; } r += I.c[j * 3]; g += I.c[j * 3 + 1]; b += I.c[j * 3 + 2]; n++; }
        if (n) { c[i * 3] = r / n; c[i * 3 + 1] = g / n; c[i * 3 + 2] = b / n; }
    }
    return { c: c, m: m, no: no, w: w, h: h };
}
/* fonti = centri di quadratini tutti buoni; meta = centri dei quadratini che toccano la parte da riempire */
function studia(L) {
    var w = L.w, h = L.h, S = new Int32Array((w + 1) * (h + 1)), M = new Int32Array((w + 1) * (h + 1)), x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var i = y * w + x, a = (y + 1) * (w + 1) + x + 1; S[a] = (L.m[i] || L.no[i] ? 1 : 0) + S[a - 1] + S[a - w - 1] - S[a - w - 2]; M[a] = L.m[i] + M[a - 1] + M[a - w - 1] - M[a - w - 2]; }
    function conta(T, x0, y0, x1, y1) { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); return T[y1 * (w + 1) + x1] - T[y0 * (w + 1) + x1] - T[y1 * (w + 1) + x0] + T[y0 * (w + 1) + x0]; }
    L.ok = new Uint8Array(w * h); L.fonti = []; L.meta = [];
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        if (x >= R && y >= R && x < w - R && y < h - R && !conta(S, x - R, y - R, x + R + 1, y + R + 1)) { L.ok[y * w + x] = 1; L.fonti.push(y * w + x); }
        if (conta(M, x - R, y - R, x + R + 1, y + R + 1)) L.meta.push(y * w + x);
    }
    L.nn = new Int32Array(w * h).fill(-1); L.d = new Float32Array(w * h);
}
/* primo riempimento: dai bordi verso l'interno, con la media dei vicini gia' noti */
function sbozza(L) {
    var w = L.w, h = L.h, noto = new Uint8Array(w * h), resta = []; for (var i = 0; i < w * h; i++) { if (!L.m[i]) noto[i] = 1; else resta.push(i); }
    while (resta.length) {
        var fatti = [], dopo = [];
        resta.forEach(function (i) {
            var x = i % w, y = (i - x) / w, r = 0, g = 0, b = 0, n = 0;
            for (var Y = Math.max(0, y - 1); Y <= Math.min(h - 1, y + 1); Y++) for (var X = Math.max(0, x - 1); X <= Math.min(w - 1, x + 1); X++) { var j = Y * w + X; if (noto[j] && !L.no[j]) { r += L.c[j * 3]; g += L.c[j * 3 + 1]; b += L.c[j * 3 + 2]; n++; } }
            if (n) { L.c[i * 3] = r / n; L.c[i * 3 + 1] = g / n; L.c[i * 3 + 2] = b / n; fatti.push(i); } else dopo.push(i);
        });
        if (!fatti.length) break; fatti.forEach(function (i) { noto[i] = 1; }); resta = dopo;
    }
}
/* quanto sono diversi il quadratino con centro t e quello con centro s; si smette appena supera max */
function lontano(L, t, s, max) {
    var w = L.w, h = L.h, C = L.c, tx = t % w, ty = (t - tx) / w, d = 0, x0 = Math.max(-R, -tx), x1 = Math.min(R, w - 1 - tx), y0 = Math.max(-R, -ty), y1 = Math.min(R, h - 1 - ty), n = (x1 - x0 + 1) * (y1 - y0 + 1); max *= n;
    for (var y = y0; y <= y1; y++) { var a = (t + y * w + x0) * 3, b = (s + y * w + x0) * 3; for (var x = x0; x <= x1; x++, a += 3, b += 3) { var r = C[a] - C[b], g = C[a + 1] - C[b + 1], q = C[a + 2] - C[b + 2]; d += r * r + g * g + q * q; } if (d > max) return Infinity; }
    return d / n;
}
function cerca(L, giri) {
    var w = L.w, h = L.h, T = L.meta, F = L.fonti, nn = L.nn, D = L.d, i;
    for (i = 0; i < T.length; i++) { if (nn[T[i]] < 0 || !L.ok[nn[T[i]]]) nn[T[i]] = F[caso() * F.length | 0]; D[T[i]] = lontano(L, T[i], nn[T[i]], Infinity); }
    function prova(t, s) { if (s < 0 || s >= w * h || !L.ok[s] || s === nn[t]) return; var d = lontano(L, t, s, D[t]); if (d < D[t]) { D[t] = d; nn[t] = s; } }
    for (var g = 0; g < giri; g++) {
        var v = g % 2 ? -1 : 1;
        for (var k = 0; k < T.length; k++) {
            var t = T[v > 0 ? k : T.length - 1 - k], a = t - v, b = t - v * w; if (a >= 0 && a < w * h && nn[a] >= 0) prova(t, nn[a] + v); if (b >= 0 && b < w * h && nn[b] >= 0) prova(t, nn[b] + v * w);
            for (var r = Math.max(w, h); r >= 1; r /= 2) { var s = nn[t], sx = s % w, sy = (s - sx) / w, X = Math.round(sx + (caso() * 2 - 1) * r), Y = Math.round(sy + (caso() * 2 - 1) * r); if (X >= R && Y >= R && X < w - R && Y < h - R) prova(t, Y * w + X); }
        }
    }
}
/* colori nuovi: media dei quadratini trovati, dando piu' peso ai piu' somiglianti */
function vota(L, forza) {
    var w = L.w, h = L.h, S = new Float32Array(w * h * 4), T = L.meta, C = L.c, m = 0, i; T.forEach(function (t) { m += L.d[t]; }); m = m / T.length + 4;
    for (i = 0; i < T.length; i++) {
        var t = T[i], s = L.nn[t], tx = t % w, ty = (t - tx) / w, p = Math.exp(-L.d[t] / m * forza) + 1e-6;
        for (var y = Math.max(-R, -ty); y <= Math.min(R, h - 1 - ty); y++) for (var x = Math.max(-R, -tx); x <= Math.min(R, w - 1 - tx); x++) { var j = t + y * w + x; if (!L.m[j]) continue; var q = (s + y * w + x) * 3, v = p / (1 + (x * x + y * y) * .35); S[j * 4] += C[q] * v; S[j * 4 + 1] += C[q + 1] * v; S[j * 4 + 2] += C[q + 2] * v; S[j * 4 + 3] += v; }
    }
    for (i = 0; i < w * h; i++) if (L.m[i] && S[i * 4 + 3]) { C[i * 3] = S[i * 4] / S[i * 4 + 3]; C[i * 3 + 1] = S[i * 4 + 1] / S[i * 4 + 3]; C[i * 3 + 2] = S[i * 4 + 2] / S[i * 4 + 3]; }
}
function riempi(px, m, w, h) {
    seme = 7; var I = { c: new Float32Array(w * h * 3), m: new Uint8Array(w * h), no: new Uint8Array(w * h), w: w, h: h }, i;
    for (i = 0; i < w * h; i++) { I.c[i * 3] = px[i * 4]; I.c[i * 3 + 1] = px[i * 4 + 1]; I.c[i * 3 + 2] = px[i * 4 + 2]; I.m[i] = m[i] ? 1 : 0; I.no[i] = !m[i] && px[i * 4 + 3] < 250 ? 1 : 0; }
    var k = Math.min(1, LATO / Math.max(w, h)), scala = [], W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
    for (var n = 0; n < 6 && Math.min(W, H) >= 14; n++) { var L = W === w && H === h ? { c: I.c.slice(), m: I.m, no: I.no, w: w, h: h } : riduci(I, W, H); studia(L); if (scala.length && (!L.fonti.length || L.meta.length < 60)) break; scala.push(L); W = Math.round(W / 2); H = Math.round(H / 2); }
    if (!scala.length || !scala[0].fonti.length) { sbozza(I); return I.c; }       /* attorno non c'e' abbastanza immagine: si sfuma */
    for (n = scala.length - 1; n >= 0; n--) {
        L = scala[n]; var su = scala[n + 1];
        if (!su) sbozza(L);
        else { var ax = su.w / L.w, ay = su.h / L.h; L.meta.forEach(function (t) { var x = t % L.w, y = (t - x) / L.w, a = Math.min(su.w - 1, x * ax | 0), b = Math.min(su.h - 1, y * ay | 0), s = su.nn[b * su.w + a]; if (s < 0) return; var sx = s % su.w, sy = (s - sx) / su.w, X = Math.round(x + (sx - a) / ax), Y = Math.round(y + (sy - b) / ay); if (X >= R && Y >= R && X < L.w - R && Y < L.h - R && L.ok[Y * L.w + X]) L.nn[t] = Y * L.w + X; }); L.meta.forEach(function (t) { if (L.nn[t] < 0) L.nn[t] = L.fonti[caso() * L.fonti.length | 0]; L.d[t] = 0; }); sbozza(L); vota(L, 0); }
        var giri = n === 0 ? 3 : n === 1 ? 4 : 8; for (i = 0; i < giri; i++) { cerca(L, i ? 2 : 4); vota(L, i === giri - 1 ? 4 : 1.5); }
    }
    L = scala[0]; if (L.w === w && L.h === h) return L.c;
    /* misura intera: ogni punto si copia da dove dicono i quadratini vicini della copia piccola */
    var fx = w / L.w, fy = h / L.h;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        i = y * w + x; if (!I.m[i]) continue; var gx = (x + .5) / fx - .5, gy = (y + .5) / fy - .5, bx = Math.floor(gx), by = Math.floor(gy), r = 0, g = 0, b = 0, S = 0;
        for (var c = 0; c < 4; c++) {
            var X = Math.min(L.w - 1, Math.max(0, bx + (c & 1))), Y = Math.min(L.h - 1, Math.max(0, by + (c >> 1))), s = L.nn[Y * L.w + X]; if (s < 0) continue; var p = (c & 1 ? gx - bx : 1 - gx + bx) * (c >> 1 ? gy - by : 1 - gy + by), sx = s % L.w, sy = (s - sx) / L.w;
            var A = Math.min(w - 1, Math.max(0, x + Math.round((sx - X) * fx))), Z = Math.min(h - 1, Math.max(0, y + Math.round((sy - Y) * fy))), j = Z * w + A; if (I.m[j] || I.no[j]) continue; p = p * p + 1e-4; r += I.c[j * 3] * p; g += I.c[j * 3 + 1] * p; b += I.c[j * 3 + 2] * p; S += p;
        }
        if (!S) { j = Math.min(L.h - 1, y / fy | 0) * L.w + Math.min(L.w - 1, x / fx | 0); r = L.c[j * 3]; g = L.c[j * 3 + 1]; b = L.c[j * 3 + 2]; S = 1; }
        I.c[i * 3] = r / S; I.c[i * 3 + 1] = g / S; I.c[i * 3 + 2] = b / S;
    }
    return I.c;
}
if (typeof self !== 'undefined' && self.postMessage) self.onmessage = function (e) {
    var q = e.data; try { var c = riempi(q.px, q.m, q.w, q.h), o = new Uint8ClampedArray(q.w * q.h * 4); for (var i = 0; i < q.w * q.h; i++) if (q.m[i]) { o[i * 4] = c[i * 3]; o[i * 4 + 1] = c[i * 3 + 1]; o[i * 4 + 2] = c[i * 3 + 2]; o[i * 4 + 3] = 255; } self.postMessage({ n: q.n, px: o }, [o.buffer]); }
    catch (x) { self.postMessage({ n: q.n, errore: String(x && x.message || x) }); }
};

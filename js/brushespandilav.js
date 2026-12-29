/* brushespandilav.js - inventa quello che c'e' attorno a un'immagine, per Espandi, in un lavoratore separato: la pagina non si blocca.

   Due passi, tutti e due su richiesta di js/brushespandi.js:
   { n, cosa: 'cerca', px, w, h, sin, alto, des, basso }   px = immagine ridotta (RGBA, w x h), poi quanti punti aggiungere su ogni lato -> { n }
       Per ogni quadratino di 7x7 punti della parte nuova si cerca nell'immagine il piu' somigliante ("PatchMatch"), da una copia piccolissima in su:
       prima la struttura, poi i particolari. Di lato si preferisce la stessa altezza, sopra e sotto la stessa colonna: cosi' il cielo resta cielo
   { n, cosa: 'rendi', px, w, h, sin, alto, des, basso }   la stessa immagine a un'altra misura -> { n, pezzi: [{ x, y, w, h, px }] }, solo le parti nuove
       I colori vengono dalla copia piccola, i particolari fini dai punti dell'immagine da cui sono stati copiati
   Se qualcosa non riesce: { n, errore } */
'use strict';
var R = 3, PESO = 2, USO = 220, seme = 1, pronto = null;
function caso() { seme = seme + 0x6D2B79F5 | 0; var t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

/* un gradino della scala: I = { c, no, w, h } immagine sola; k = quanto e' ridotta; q = quanti punti aggiungere sui lati, a misura 1.
   c = colori (3 per punto) di tutto il riquadro nuovo, no = punti trasparenti, ok = centri di quadratini tutti buoni, meta = centri di quelli da cercare */
function gradino(I, k, q, M) {
    var iw = Math.max(1, Math.round(I.w * k)), ih = Math.max(1, Math.round(I.h * k)), kx = iw / I.w, ky = ih / I.h, a = q.sin && Math.ceil(q.sin * kx) + 1, b = q.alto && Math.ceil(q.alto * ky) + 1, w = a + iw + (q.des && Math.ceil(q.des * kx) + 1), h = b + ih + (q.basso && Math.ceil(q.basso * ky) + 1);
    var L = { w: w, h: h, a: a, b: b, iw: iw, ih: ih, kx: kx, ky: ky, c: new Float32Array(w * h * 3), no: new Uint8Array(w * h), m: new Uint8Array(w * h).fill(1), ok: new Uint8Array(w * h), fonti: [], meta: [], nn: new Int32Array(w * h).fill(-1), d: new Float32Array(w * h) }, x, y, i;
    for (y = 0; y < ih; y++) for (x = 0; x < iw; x++) {
        var x0 = Math.floor(x / kx), x1 = Math.max(x0 + 1, Math.min(I.w, Math.ceil((x + 1) / kx))), y0 = Math.floor(y / ky), y1 = Math.max(y0 + 1, Math.min(I.h, Math.ceil((y + 1) / ky))), r = 0, g = 0, u = 0, n = 0; i = (y + b) * w + x + a; L.m[i] = 0;
        for (var Y = y0; Y < y1; Y++) for (var X = x0; X < x1; X++) { var j = Y * I.w + X; if (I.no[j]) { L.no[i] = 1; continue; } r += I.c[j * 3]; g += I.c[j * 3 + 1]; u += I.c[j * 3 + 2]; n++; }
        if (n) { L.c[i * 3] = r / n; L.c[i * 3 + 1] = g / n; L.c[i * 3 + 2] = u / n; }
    }
    var S = new Int32Array((w + 1) * (h + 1)); for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = (y + 1) * (w + 1) + x + 1; S[i] = (L.m[y * w + x] || L.no[y * w + x] ? 1 : 0) + S[i - 1] + S[i - w - 1] - S[i - w - 2]; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        i = y * w + x; if (x >= R && y >= R && x < w - R && y < h - R && !(S[(y + R + 1) * (w + 1) + x + R + 1] - S[(y - R) * (w + 1) + x + R + 1] - S[(y + R + 1) * (w + 1) + x - R] + S[(y - R) * (w + 1) + x - R])) { L.ok[i] = 1; L.fonti.push(i); }
        if (x - R < a || y - R < b || x + R >= a + iw || y + R >= b + ih) L.meta.push(i);
    }
    /* f = quanto conta un quadratino: di piu' vicino all'immagine, cosi' le forme si allungano da li' verso fuori */
    L.f = new Float32Array(w * h); for (y = 0; y < h; y++) for (x = 0; x < w; x++) L.f[y * w + x] = Math.pow(1.25, -Math.min(60, Math.max(a - x, x - a - iw + 1, 0) + Math.max(b - y, y - b - ih + 1, 0)));
    L.e = M && M.e.map(function (m) { if (!m) return null; var e = new Float32Array(w * h); for (y = 0; y < ih; y++) for (x = 0; x < iw; x++) e[(y + b) * w + x + a] = m[Math.min(M.h - 1, (y + .5) / ih * M.h | 0) * M.w + Math.min(M.w - 1, (x + .5) / iw * M.w | 0)]; return e; });
    L.u = new Float32Array(((w >> 3) + 1) * ((h >> 3) + 1));             /* quanto ogni zona di 8x8 punti e' gia' stata copiata, vedi conta() */
    return L;
}
/* quanto ogni punto e' estraneo a cio' che si vede lungo i lati da allungare: il soggetto ha colori che sul bordo non ci sono, e non va ripetuto.
   Si calcola su una copia di circa 56 punti: M = { e: [sinistra, destra, alto, basso], w, h }, 0 se quel lato non si allunga */
function estranei(I, q) {
    var k = Math.min(1, 56 / Math.max(I.w, I.h)), L = gradino(I, k, { sin: 0, alto: 0, des: 0, basso: 0 }), w = L.w, h = L.h, x, y, i, p = Math.max(1, Math.round(Math.min(w, h) * .04)), m = Math.max(w, h);
    function mappa(sul) {
        var E = new Float32Array(w * h), B = []; for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (!L.no[y * w + x] && sul()) B.push(x, y);
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
            var min = 1e9; i = (y * w + x) * 3;
            for (var n = 0; n < B.length; n += 2) { var j = (B[n + 1] * w + B[n]) * 3, a = L.c[i] - L.c[j], b = L.c[i + 1] - L.c[j + 1], c = L.c[i + 2] - L.c[j + 2], u = (x - B[n]) / m, v = (y - B[n + 1]) / m, d = a * a + b * b + c * c + (u * u + v * v) * 9000; if (d < min) min = d; }
            E[y * w + x] = Math.min(Math.max(0, min - 700), 60000) * PESO;
        }
        return E;
    }
    return { w: w, h: h, e: [q.sin && mappa(function () { return x < p; }), q.des && mappa(function () { return x >= w - p; }), q.alto && mappa(function () { return y < p; }), q.basso && mappa(function () { return y >= h - p; })] };
}
/* da dove conviene copiare: penalita' per un quadratino (sx, sy) usato in (tx, ty). Conta la distanza dal punto dell'immagine piu' vicino */
function lato(L, tx, ty, sx, sy) {
    var ox = tx < L.a || tx >= L.a + L.iw, oy = ty < L.b || ty >= L.b + L.ih, dx = (sx - Math.min(L.a + L.iw - 1, Math.max(L.a, tx))) / L.iw, dy = (sy - Math.min(L.b + L.ih - 1, Math.max(L.b, ty))) / L.ih;
    var i = sy * L.w + sx, A = ox ? L.e[tx < L.a ? 0 : 1][i] : 0, B = oy ? L.e[ty < L.b ? 2 : 3][i] : 0, u = L.u[(sy >> 3) * ((L.w >> 3) + 1) + (sx >> 3)];
    return u + (ox && !oy ? dy * dy * 16000 + dx * dx * 300 + A : oy && !ox ? dx * dx * 2500 + dy * dy * 3000 + B : (dx * dx + dy * dy) * 2500 + (ox ? Math.min(A, B) * .5 + (A + B) * .25 : 0));
}
function lontano(L, t, s, max) {
    var w = L.w, h = L.h, C = L.c, tx = t % w, ty = (t - tx) / w, sx = s % w, p = lato(L, tx, ty, sx, (s - sx) / w); if (p > max) return Infinity;
    var d = 0, x0 = Math.max(-R, -tx), x1 = Math.min(R, w - 1 - tx), y0 = Math.max(-R, -ty), y1 = Math.min(R, h - 1 - ty), n = (x1 - x0 + 1) * (y1 - y0 + 1); var N = 0; max = (max - p) * n * 3;
    for (var y = y0; y <= y1; y++) { var a = t + y * w + x0, b = (s + y * w + x0) * 3; for (var x = x0; x <= x1; x++, a++, b += 3) { var r = C[a * 3] - C[b], g = C[a * 3 + 1] - C[b + 1], q = C[a * 3 + 2] - C[b + 2], f = L.m[a] ? 1 : 3; d += (r * r + g * g + q * q) * f; N += f; } if (d > max) return Infinity; }
    return d / N + p;
}
/* le zone copiate troppo spesso costano di piu': se no si ripete sempre lo stesso pezzetto liscio */
function conta(L) {
    var W = (L.w >> 3) + 1, u = L.u, T = L.meta, n = 0, i; u.fill(0); for (i = 0; i < T.length; i++) { var s = L.nn[T[i]]; if (s < 0) continue; var x = s % L.w; u[((s - x) / L.w >> 3) * W + (x >> 3)]++; }
    var giusto = Math.max(1, T.length / L.fonti.length * 3) * 64; for (i = 0; i < u.length; i++) u[i] = Math.min(6, Math.max(0, u[i] / giusto - 1)) * USO;
}
function cerca(L, giri) {
    var w = L.w, h = L.h, T = L.meta, F = L.fonti, nn = L.nn, D = L.d, N = w * h, i, raggio = Math.max(L.iw, L.ih);
    conta(L); for (i = 0; i < T.length; i++) { if (nn[T[i]] < 0) nn[T[i]] = F[caso() * F.length | 0]; D[T[i]] = lontano(L, T[i], nn[T[i]], Infinity); }
    function prova(t, s) { if (s < 0 || s >= N || !L.ok[s] || s === nn[t]) return; var d = lontano(L, t, s, D[t]); if (d < D[t]) { D[t] = d; nn[t] = s; } }
    for (var g = 0; g < giri; g++) {
        var v = g % 2 ? -1 : 1;
        for (var k = 0; k < T.length; k++) {
            var t = T[v > 0 ? k : T.length - 1 - k], a = t - v, b = t - v * w; if (a >= 0 && a < N && nn[a] >= 0) prova(t, nn[a] + v); if (b >= 0 && b < N && nn[b] >= 0) prova(t, nn[b] + v * w);
            for (var r = raggio; r >= 1; r /= 2) { var s = nn[t], sx = s % w, X = Math.round(sx + (caso() * 2 - 1) * r), Y = Math.round((s - sx) / w + (caso() * 2 - 1) * r); if (X >= R && Y >= R && X < w - R && Y < h - R) prova(t, Y * w + X); }
        }
    }
}
/* colori nuovi: media dei quadratini trovati, dando piu' peso ai piu' somiglianti */
function vota(L, forza) {
    var w = L.w, h = L.h, S = new Float32Array(w * h * 4), T = L.meta, C = L.c, m = 0, i; for (i = 0; i < T.length; i++) m += L.d[T[i]]; m = m / T.length + 4;
    for (i = 0; i < T.length; i++) {
        var t = T[i], s = L.nn[t], tx = t % w, ty = (t - tx) / w, p = (Math.exp(-L.d[t] / m * forza) + 1e-6) * L.f[t];
        for (var y = Math.max(-R, -ty); y <= Math.min(R, h - 1 - ty); y++) for (var x = Math.max(-R, -tx); x <= Math.min(R, w - 1 - tx); x++) { var j = t + y * w + x; if (!L.m[j]) continue; var q = (s + y * w + x) * 3, v = p / (1 + (x * x + y * y) * .35); j *= 4; S[j] += C[q] * v; S[j + 1] += C[q + 1] * v; S[j + 2] += C[q + 2] * v; S[j + 3] += v; }
    }
    for (i = 0; i < w * h; i++) if (L.m[i] && S[i * 4 + 3]) { C[i * 3] = S[i * 4] / S[i * 4 + 3]; C[i * 3 + 1] = S[i * 4 + 1] / S[i * 4 + 3]; C[i * 3 + 2] = S[i * 4 + 2] / S[i * 4 + 3]; }
}
/* primo abbozzo, sulla copia piu' piccola: l'immagine allo specchio */
function sbozza(L) {
    function s(p, da, n) { p -= da; var g = Math.max(1, 2 * n - 2); p = (p % g + g) % g; return da + (p < n ? p : g - p); }
    for (var y = 0; y < L.h; y++) for (var x = 0; x < L.w; x++) { var i = y * L.w + x; if (!L.m[i]) continue; var j = s(y, L.b, L.ih) * L.w + s(x, L.a, L.iw); L.c[i * 3] = L.c[j * 3]; L.c[i * 3 + 1] = L.c[j * 3 + 1]; L.c[i * 3 + 2] = L.c[j * 3 + 2]; }
}
function scala(px, w, h, q) {
    seme = 7; var I = { c: new Float32Array(w * h * 3), no: new Uint8Array(w * h), w: w, h: h }, i; for (i = 0; i < w * h; i++) { I.c[i * 3] = px[i * 4]; I.c[i * 3 + 1] = px[i * 4 + 1]; I.c[i * 3 + 2] = px[i * 4 + 2]; I.no[i] = px[i * 4 + 3] < 250 ? 1 : 0; }
    var S = [], k = 1, M = estranei(I, q); for (var n = 0; n < 7; n++, k /= 2) { if (n && Math.min(w, h) * k < 18) break; var G = gradino(I, k, q, M); if (!G.fonti.length || n && G.fonti.length < 40) break; S.push(G); }
    if (!S.length) throw new Error('immagine troppo piccola');
    for (n = S.length - 1; n >= 0; n--) {
        var L = S[n], su = S[n + 1];
        if (!su) sbozza(L);
        else {                           /* si parte dalle corrispondenze della copia piu' piccola */
            var fx = su.kx / L.kx, fy = su.ky / L.ky; L.meta.forEach(function (t) {
                var x = t % L.w, y = (t - x) / L.w, a = Math.min(su.w - 1, Math.max(0, Math.floor((x - L.a + .5) * fx) + su.a)), b = Math.min(su.h - 1, Math.max(0, Math.floor((y - L.b + .5) * fy) + su.b)), s = su.nn[b * su.w + a], X = -1, Y = -1;
                if (s >= 0) { var sx = s % su.w, sy = (s - sx) / su.w; X = Math.round(x + (sx - a) / fx); Y = Math.round(y + (sy - b) / fy); X = Math.min(L.a + L.iw - 1 - R, Math.max(L.a + R, X)); Y = Math.min(L.b + L.ih - 1 - R, Math.max(L.b + R, Y)); }
                L.nn[t] = X >= 0 && Y >= 0 && L.ok[Y * L.w + X] ? Y * L.w + X : L.fonti[caso() * L.fonti.length | 0]; L.d[t] = 0;
            }); vota(L, 0); S[n + 1] = null;
        }
        var giri = n === 0 ? 2 : n === 1 ? 4 : n === 2 ? 6 : 12; for (i = 0; i < giri; i++) { cerca(L, i ? 2 : 4); vota(L, i === giri - 1 ? 4 : 1.5); }
    }
    return S[0];
}
/* parti nuove a misura piena. px = immagine w x h, q = punti da aggiungere sui lati */
function rendi(L, px, w, h, q) {
    var kx = L.iw / w, ky = L.ih / h, C = L.c, W = q.sin + w + q.des, pezzi = [];
    function pezzo(x0, y0, pw, ph) {
        if (!pw || !ph) return; var o = new Uint8ClampedArray(pw * ph * 4), S = [0, 0, 0], g3 = [0, 0, 0];
        function liscio(gx, gy, u) {     /* colore della copia piccola in un punto qualsiasi */
            var x = Math.floor(gx), y = Math.floor(gy), a = gx - x, b = gy - y, x1 = Math.min(L.w - 1, Math.max(0, x + 1)), y1 = Math.min(L.h - 1, Math.max(0, y + 1)); x = Math.min(L.w - 1, Math.max(0, x)); y = Math.min(L.h - 1, Math.max(0, y));
            var p = (y * L.w + x) * 3, r = (y * L.w + x1) * 3, s = (y1 * L.w + x) * 3, t = (y1 * L.w + x1) * 3, A = (1 - a) * (1 - b), B = a * (1 - b), D = (1 - a) * b, E = a * b;
            u[0] = C[p] * A + C[r] * B + C[s] * D + C[t] * E; u[1] = C[p + 1] * A + C[r + 1] * B + C[s + 1] * D + C[t + 1] * E; u[2] = C[p + 2] * A + C[r + 2] * B + C[s + 2] * D + C[t + 2] * E;
        }
        for (var y = 0; y < ph; y++) for (var x = 0; x < pw; x++) {
            var X = x + x0 - q.sin, Y = y + y0 - q.alto, gx = (X + .5) * kx - .5 + L.a, gy = (Y + .5) * ky - .5 + L.b, bx = Math.floor(gx), by = Math.floor(gy), i = (y * pw + x) * 4, r = 0, g = 0, b = 0, N = 0;
            for (var c = 0; c < 4; c++) {
                var cx = Math.min(L.w - 1, Math.max(0, bx + (c & 1))), cy = Math.min(L.h - 1, Math.max(0, by + (c >> 1))), s = L.nn[cy * L.w + cx]; if (s < 0) continue;
                var sx = s % L.w, sy = (s - sx) / L.w, A = X + Math.round((sx - cx) / kx), Z = Y + Math.round((sy - cy) / ky); if (A < 0 || Z < 0 || A >= w || Z >= h) continue; var j = (Z * w + A) * 4; if (px[j + 3] < 250) continue;
                var p = (c & 1 ? gx - bx : 1 - gx + bx) * (c >> 1 ? gy - by : 1 - gy + by); p = p * p * p + 1e-6; liscio((A + .5) * kx - .5 + L.a, (Z + .5) * ky - .5 + L.b, g3);
                r += (px[j] - g3[0]) * p; g += (px[j + 1] - g3[1]) * p; b += (px[j + 2] - g3[2]) * p; N += p;
            }
            liscio(gx, gy, S); if (N) { S[0] += r / N; S[1] += g / N; S[2] += b / N; } o[i] = S[0]; o[i + 1] = S[1]; o[i + 2] = S[2]; o[i + 3] = 255;
        }
        pezzi.push({ x: x0, y: y0, w: pw, h: ph, px: o });
    }
    pezzo(0, 0, W, q.alto); pezzo(0, q.alto + h, W, q.basso); pezzo(0, q.alto, q.sin, h); pezzo(q.sin + w, q.alto, q.des, h); return pezzi;
}
if (typeof self !== 'undefined' && self.postMessage) self.onmessage = function (e) {
    var q = e.data; try {
        if (q.cosa === 'cerca') { pronto = null; pronto = scala(q.px, q.w, q.h, q); self.postMessage({ n: q.n }); }
        else { var p = rendi(pronto, q.px, q.w, q.h, q); self.postMessage({ n: q.n, pezzi: p }, p.map(function (x) { return x.px.buffer; })); }
    } catch (x) { self.postMessage({ n: q.n, errore: String(x && x.message || x) }); }
};

/* brushmascheralav.js - calcoli delle maschere, in un lavoratore separato: la pagina non si blocca.

   Messaggi ricevuti da js/brushmaschera.js, ognuno con un numero "n" che torna nella risposta:
     guida    { pixel, W, H, g }                    foto su cui rifinire i bordi, grande come la maschera da ottenere
     rifinisci { m, w, h }                          maschera di partenza (un byte per punto), anche piu' piccola -> { m } grande come la guida
     avvia    { modulo, colla, wasm, modello }      modello che riconosce un oggetto da un tocco (MagicTouch di Google, MediaPipe)
     foto     { pixel, w, h }                       foto su cui toccare: la parte lenta, una volta sola
     tocchi   { tratti }                            -> { m, coperto }; tratti = [{ brushMode: 1 aggiungi | 2 togli, point: [{ x, y }], isCompleted }]
   g = quale guida usare: 0 tutta la foto, 1 la parte vista da vicino.
   Risposta { n, ... } oppure { n, errore }.

   Rifinitura ("filtro guidato" a colori): in ogni zona piccola si cerca come passare dai colori della foto alla maschera, cosi' il bordo si
   sposta dove cambia davvero il colore. I conti si fanno su una copia ridotta, il risultato a misura intera. */
'use strict';
var G = null, guide = [], motore = null, CALCOLO = 1024, EPS = 6e-4;

/* media dei valori in un quadrato di raggio r: a -> b, con t di appoggio. Ai bordi conta solo i punti che ci sono */
function media(a, b, t, w, h, r) {
    var x, y, s, i, q;
    for (y = 0; y < h; y++) {
        q = y * w; s = 0; for (x = 0; x <= Math.min(r, w - 1); x++) s += a[q + x];
        for (x = 0; x < w; x++) { t[q + x] = s / (Math.min(w - 1, x + r) - Math.max(0, x - r) + 1); if (x + r + 1 < w) s += a[q + x + r + 1]; if (x - r >= 0) s -= a[q + x - r]; }
    }
    var S = new Float64Array(w); for (y = 0; y <= Math.min(r, h - 1); y++) for (x = 0, q = y * w; x < w; x++) S[x] += t[q + x];
    for (y = 0; y < h; y++) {
        i = 1 / (Math.min(h - 1, y + r) - Math.max(0, y - r) + 1); q = y * w; for (x = 0; x < w; x++) b[q + x] = S[x] * i;
        if (y + r + 1 < h) for (x = 0, q = (y + r + 1) * w; x < w; x++) S[x] += t[q + x];
        if (y - r >= 0) for (x = 0, q = (y - r) * w; x < w; x++) S[x] -= t[q + x];
    }
    return b;
}
/* cambia misura a una maschera (byte -> numeri da 0 a 1), sfumando tra i quattro punti vicini */
function porta(m, w, h, W, H) {
    var o = new Float32Array(W * H), x, y, X = new Int32Array(W), F = new Float32Array(W);
    for (x = 0; x < W; x++) { var u = Math.max(0, Math.min(w - 1, (x + .5) * w / W - .5)); X[x] = Math.min(w - 2 < 0 ? 0 : w - 2, u | 0); F[x] = u - X[x]; }
    var d = w > 1 ? 1 : 0;
    for (y = 0; y < H; y++) {
        var v = Math.max(0, Math.min(h - 1, (y + .5) * h / H - .5)), Y = Math.min(Math.max(0, h - 2), v | 0), f = v - Y, a = Y * w, b = Math.min(h - 1, Y + 1) * w, q = y * W;
        for (x = 0; x < W; x++) { var i = X[x], g = F[x]; o[q + x] = ((m[a + i] * (1 - g) + m[a + i + d] * g) * (1 - f) + (m[b + i] * (1 - g) + m[b + i + d] * g) * f) / 255; }
    }
    return o;
}
function guida(d) {
    var W = d.W, H = d.H, p = d.pixel, k = Math.min(1, CALCOLO / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), n = w * h, c, x, y, i;
    G = guide[d.g || 0] = { W: W, H: H, w: w, h: h, p: p, I: [0, 1, 2].map(function () { return new Float32Array(n); }), r: 0 };
    /* copia ridotta: media dei punti che cadono in ognuno */
    for (y = 0; y < h; y++) {
        var y0 = Math.floor(y * H / h), y1 = Math.max(y0 + 1, Math.floor((y + 1) * H / h));
        for (x = 0; x < w; x++) {
            var x0 = Math.floor(x * W / w), x1 = Math.max(x0 + 1, Math.floor((x + 1) * W / w)), s = [0, 0, 0], q = 1 / (255 * (x1 - x0) * (y1 - y0));
            for (var b = y0; b < y1; b++) for (var a = x0; a < x1; a++) { i = (b * W + a) * 4; s[0] += p[i]; s[1] += p[i + 1]; s[2] += p[i + 2]; }
            for (c = 0; c < 3; c++) G.I[c][y * w + x] = s[c] * q;
        }
    }
}
/* medie e legami tra i colori della foto nelle zone di raggio r: servono uguali per ogni maschera della stessa foto */
function legami(r) {
    if (G.r === r) return; var w = G.w, h = G.h, n = w * h, t = new Float32Array(n), z = new Float32Array(n), I = G.I, i;
    G.r = r; G.M = I.map(function (c) { return media(c, new Float32Array(n), t, w, h, r); });
    G.C = [[0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2]].map(function (q) {
        var a = I[q[0]], b = I[q[1]], o = new Float32Array(n); for (i = 0; i < n; i++) z[i] = a[i] * b[i]; media(z, o, t, w, h, r);
        for (i = 0; i < n; i++) o[i] -= G.M[q[0]][i] * G.M[q[1]][i]; if (q[0] === q[1]) for (i = 0; i < n; i++) o[i] += EPS; return o;
    });
}
function rifinisci(m, mw, mh) {
    var W = G.W, H = G.H, w = G.w, h = G.h, n = w * h, r = Math.max(8, Math.min(24, Math.round(Math.max(w / mw, h / mh) * 3))), i, x, y; legami(r);
    var P = porta(m, mw, mh, w, h), t = new Float32Array(n), z = new Float32Array(n), mp = media(P, new Float32Array(n), t, w, h, r), I = G.I, M = G.M, C = G.C;
    var K = [0, 1, 2].map(function (c) { for (i = 0; i < n; i++) z[i] = I[c][i] * P[i]; var o = media(z, new Float32Array(n), t, w, h, r); for (i = 0; i < n; i++) o[i] -= M[c][i] * mp[i]; return o; });
    var A = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], B = new Float32Array(n);
    for (i = 0; i < n; i++) {
        var a = C[0][i], b = C[1][i], c = C[2][i], d = C[3][i], e = C[4][i], f = C[5][i], p = d * f - e * e, q = c * e - b * f, s = b * e - c * d, D = 1 / (a * p + b * q + c * s), k0 = K[0][i], k1 = K[1][i], k2 = K[2][i];
        var a0 = (p * k0 + q * k1 + s * k2) * D, a1 = (q * k0 + (a * f - c * c) * k1 + (b * c - a * e) * k2) * D, a2 = (s * k0 + (b * c - a * e) * k1 + (a * d - b * b) * k2) * D;
        A[0][i] = a0; A[1][i] = a1; A[2][i] = a2; B[i] = mp[i] - a0 * M[0][i] - a1 * M[1][i] - a2 * M[2][i];
    }
    [A[0], A[1], A[2], B].forEach(function (v) { media(v, v, t, w, h, r); });
    /* a misura intera; lontano dal bordo resta la maschera di partenza, e la sfumatura che il filtro lascia si stringe */
    var o = new Uint8ClampedArray(W * H * 4), px = G.p, dx = w > 1 ? 1 : 0;
    for (y = 0; y < H; y++) {
        var v = Math.max(0, Math.min(h - 1, (y + .5) * h / H - .5)), Y = Math.min(Math.max(0, h - 2), v | 0), fy = v - Y, r0 = Y * w, r1 = Math.min(h - 1, Y + 1) * w;
        for (x = 0; x < W; x++) {
            var u = Math.max(0, Math.min(w - 1, (x + .5) * w / W - .5)), X = Math.min(Math.max(0, w - 2), u | 0), fx = u - X, g0 = (1 - fx) * (1 - fy), g1 = fx * (1 - fy), g2 = (1 - fx) * fy, g3 = fx * fy, j0 = r0 + X, j1 = j0 + dx, j2 = r1 + X, j3 = j2 + dx; i = (y * W + x) * 4;
            var l = mp[j0] * g0 + mp[j1] * g1 + mp[j2] * g2 + mp[j3] * g3, R;
            if (l < .004) R = 0; else if (l > .996) R = 1;
            else R = ((A[0][j0] * g0 + A[0][j1] * g1 + A[0][j2] * g2 + A[0][j3] * g3) * px[i] + (A[1][j0] * g0 + A[1][j1] * g1 + A[1][j2] * g2 + A[1][j3] * g3) * px[i + 1] + (A[2][j0] * g0 + A[2][j1] * g1 + A[2][j2] * g2 + A[2][j3] * g3) * px[i + 2]) / 255 + B[j0] * g0 + B[j1] * g1 + B[j2] * g2 + B[j3] * g3;
            R = (R - .15) / .7; o[i + 3] = R <= 0 ? 0 : R >= 1 ? 255 : 255 * R * R * (3 - 2 * R);
        }
    }
    return o;
}
async function avvia(d) {
    var M = await import(d.modulo);
    motore = await M.InteractiveSegmenter.createFromOptions({ wasmLoaderPath: d.colla, wasmBinaryPath: d.wasm }, { baseOptions: { modelAssetBuffer: new Uint8Array(d.modello), delegate: 'CPU' }, canvas: self.OffscreenCanvas ? new OffscreenCanvas(1, 1) : undefined });
}
function tocchi(tratti) {
    var m = motore.segment(tratti), a = m.getAsFloat32Array(), w = m.width, h = m.height, b = new Uint8Array(w * h), mi = Infinity, ma = -Infinity, s = 0, i; m.close();
    for (i = 0; i < a.length; i++) { if (!Number.isFinite(a[i])) throw new Error('numeri non validi nel risultato'); if (a[i] < mi) mi = a[i]; if (a[i] > ma) ma = a[i]; }
    var grezzi = mi < -.05 || ma > 1.05; for (i = 0; i < b.length; i++) { b[i] = 255 * Math.min(1, Math.max(0, grezzi ? 1 / (1 + Math.exp(-a[i])) : a[i])); s += b[i]; }
    return { m: rifinisci(b, w, h), coperto: s / (b.length * 255) };
}
if (typeof self !== 'undefined') self.onmessage = async function (e) {
    var d = e.data, r = {};
    try {
        G = guide[d.g || 0]; if (d.k === 'guida') guida(d); else if (d.k === 'rifinisci') r = { m: rifinisci(d.m, d.w, d.h) }; else if (d.k === 'avvia') await avvia(d);
        else if (d.k === 'foto') motore.setImage(new ImageData(d.pixel, d.w, d.h)); else if (d.k === 'tocchi') r = tocchi(d.tratti);
        r.n = d.n; self.postMessage(r, r.m ? [r.m.buffer] : []);
    } catch (er) { self.postMessage({ n: d.n, errore: String(er && er.message || er).slice(0, 500) }); }
};

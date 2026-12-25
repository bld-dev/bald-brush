/* brushsfondolav.js - calcolo dell'elimina sfondo, in un lavoratore separato: la pagina non si blocca e alla fine la memoria si libera.
   Riceve { ort, colla, wasm, modello, pixel, w, h, media, scala } da js/brushsfondo.js:
     ort colla = indirizzi dei due script del motore; wasm modello = file
   Risponde { maschera, W, H, coperto } (coperto = parte della foto occupata dal soggetto, da 0 a 1) oppure { errore } */
self.onmessage = async function (e) {
    var d = e.data;
    try {
        var ort = await import(d.ort);
        ort.env.wasm.wasmPaths = { mjs: d.colla }; ort.env.wasm.wasmBinary = d.wasm; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
        var s = await ort.InferenceSession.create(new Uint8Array(d.modello), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
        var n = d.w * d.h, x = new Float32Array(n * 3), p = d.pixel, c, i;
        for (c = 0; c < 3; c++) for (i = 0; i < n; i++) x[c * n + i] = (p[i * 4 + c] - d.media[c]) / d.scala[c];
        var dati = {}; dati[s.inputNames[0]] = new ort.Tensor('float32', x, [1, 3, d.h, d.w]);
        var y = (await s.run(dati))[s.outputNames[0]], v = await y.getData(), H = y.dims[y.dims.length - 2], W = y.dims[y.dims.length - 1], m = new Uint8ClampedArray(W * H * 4), somma = 0;
        for (i = 0; i < W * H; i++) {
            if (!Number.isFinite(v[i])) throw new Error('numeri non validi nel risultato');
            m[i * 4 + 3] = v[i] * 255; somma += m[i * 4 + 3];
        }
        self.postMessage({ maschera: m, W: W, H: H, coperto: somma / (W * H * 255) }, [m.buffer]);
    } catch (er) { self.postMessage({ errore: String(er && er.message || er).slice(0, 500) }); }
};

/* brushsfondo.js - elimina sfondo: trova il soggetto di un livello e nasconde il resto.

   Il risultato e' una maschera uguale a quella della gomma (livello.masc): la foto resta intera e lo sfondo si puo' ripristinare.
   Il riconoscimento avviene sul dispositivo (js/brushsfondolav.js). Modelli e motore di calcolo si scaricano la prima volta che servono
   e restano salvati nella memoria del browser, quindi poi funziona anche senza rete.

   Si usa sempre il processore: con la scheda grafica di alcuni telefoni MODNet sbaglia i calcoli e il ritaglio esce pieno di buchi, e
   Silueta e' piu' lento.

   MODELLO DIVERSO o versione nuova del motore: cambiare MODELLI o ORT qui sotto. */
(function (w) {
    'use strict';
    var B = w.Brush, S = B.Sfondo = {}, HF = 'https://huggingface.co/', ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/', DEPOSITO = 'bald-brush-modelli', LATO = 2048;
    /* file del motore e misure in byte, per l'avanzamento */
    var MOTORE = [[ORT + 'ort.wasm.min.mjs', 53725], [ORT + 'ort-wasm-simd-threaded.mjs', 24738], [ORT + 'ort-wasm-simd-threaded.wasm', 14848852]];
    /* file = [indirizzo, byte]; lato = misura dell'immagine da dare al modello, 0 = lato corto 512, multipli di 32;
       media scala = come vanno preparati i colori (da 0 a 255) */
    var MODELLI = {
        modnet: { file: [HF + 'Xenova/modnet/resolve/main/onnx/model.onnx', 25888640], lato: 0, media: [127.5, 127.5, 127.5], scala: [127.5, 127.5, 127.5] },
        silueta: { file: [HF + 'tomjackson2023/rembg/resolve/main/silueta.onnx', 44173029], lato: 320, media: [123.675, 116.28, 103.53], scala: [58.395, 57.12, 57.375] }
    };
    S.SCELTE = [['silueta', 'Generico'], ['modnet', 'Persona']];

    var ora = null;                      /* lavoro in corso: { stop, lav } */
    S.ferma = function () { var o = ora; ora = null; if (!o) return; o.stop.abort(); if (o.lav) o.lav(); };
    S.occupato = function () { return !!ora; };

    function errore(tipo, e) { var x = new Error(String(e && e.message || e)); x.tipo = tipo; return x; }
    async function deposito() { try { return await caches.open(DEPOSITO); } catch (e) { return null; } }
    /* true se quel modello e il motore sono gia' sul dispositivo */
    S.salvati = async function (l) { var c = await deposito(); if (!c) return false; for (var f of l) if (!await c.match(f[0])) return false; return true; };
    S.pronto = function (nome) { return S.salvati(MOTORE.concat([MODELLI[nome].file])); };

    /* scarica i file che mancano -> i loro dati, nello stesso ordine; avanza(parte da 0 a 1) solo se c'e' da scaricare */
    async function prendi(l, segnale, avanza) {      /* usata anche da js/brushmaschera.js */
        var c = await deposito(), dati = [], manca = [], tot = 0, fatto = 0;
        for (var i = 0; i < l.length; i++) { var r = c && await c.match(l[i][0]); if (r) dati[i] = await r.arrayBuffer(); else { manca.push(i); tot += l[i][1]; } }
        for (var k of manca) {
            try {
                var q = await fetch(l[k][0], { signal: segnale }); if (!q.ok) throw new Error('codice ' + q.status);
                var lett = q.body.getReader(), pezzi = [], x;
                while (!(x = await lett.read()).done) { pezzi.push(x.value); fatto += x.value.length; avanza(Math.min(1, fatto / tot)); }
            } catch (e) { throw errore('rete', e); }
            var b = new Blob(pezzi, { type: /\.mjs$/.test(l[k][0]) ? 'text/javascript' : 'application/octet-stream' }); dati[k] = await b.arrayBuffer();
            if (c) try { await c.put(l[k][0], new Response(b)); } catch (e) {}      /* memoria piena: la prossima volta si riscarica */
        }
        if (c) try { (await c.keys()).forEach(function (q) { if (/\/onnxruntime-web@/.test(q.url) && !MOTORE.some(function (f) { return f[0] === q.url; })) c.delete(q); }); } catch (e) {}      /* motori vecchi */
        return dati;
    }
    S.prendi = prendi;
    function ingresso(i, m) {            /* i = { bmp, w, h } */
        var W = m.lato, H = m.lato;
        if (!W) { var k = 512 / Math.min(i.w, i.h), giu = function (v) { return Math.max(32, Math.min(1536, Math.floor(v * k / 32 + .001) * 32)); }; W = giu(i.w); H = giu(i.h); }
        var c = B.canvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(i.bmp, 0, 0, W, H); return x.getImageData(0, 0, W, H);
    }
    function calcola(o, m, dati, foto) {
        return new Promise(function (ok, no) {
            var u = [0, 1].map(function (n) { return URL.createObjectURL(new Blob([dati[n]], { type: 'text/javascript' })); }), lav = new Worker('js/brushsfondolav.js?v=' + w.CONFIG.versione, { type: 'module' });
            function fine() { lav.terminate(); u.forEach(function (x) { URL.revokeObjectURL(x); }); o.lav = null; }
            o.lav = function () { fine(); no(errore('fermato', '')); };
            lav.onerror = function (e) { fine(); no(errore('calcolo', e.message || 'motore non caricato')); };
            lav.onmessage = function (e) { fine(); if (e.data.errore) no(errore('calcolo', e.data.errore)); else ok(e.data); };
            lav.postMessage({ ort: u[0], colla: u[1], wasm: dati[2], modello: dati[3], pixel: foto.data, w: foto.width, h: foto.height, media: m.media, scala: m.scala });
        });
    }
    /* cerca il soggetto in un'immagine i = { bmp, w, h } -> { maschera (RGBA), W, H }, null se non c'e' nessun soggetto.
       avviso(parte) = scaricamento, avviso(null) = calcolo. Errori: e.tipo = 'rete', 'calcolo' o 'fermato' */
    S.cerca = async function (nome, i, avviso) {
        S.ferma(); var o = ora = { stop: new AbortController(), lav: null }, m = MODELLI[nome], r;
        try {
            var dati = await prendi(MOTORE.concat([m.file]), o.stop.signal, function (p) { if (ora === o) avviso(p); });
            if (ora !== o) throw errore('fermato', ''); avviso(null); r = await calcola(o, m, dati, ingresso(i, m));
            if (ora !== o) throw errore('fermato', ''); return r.coperto < .01 ? null : r;
        } catch (e) { throw ora === o ? e : errore('fermato', ''); } finally { if (ora === o) ora = null; }
    };
    /* trova il soggetto nell'immagine del livello -> id della maschera, null se non c'e' nessun soggetto.
       prima = maschera che il livello aveva gia' (gomma): le parti cancellate restano cancellate */
    S.trova = async function (nome, img, prima, avviso) {
        var i = B.immagine(img), r = await S.cerca(nome, i, avviso); if (!r) return null;
        var p = B.canvas(r.W, r.H); p.getContext('2d').putImageData(new ImageData(r.maschera, r.W, r.H), 0, 0);
        var k = Math.min(1, LATO / Math.max(i.w, i.h)), c = B.canvas(i.w * k, i.h * k), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(p, 0, 0, c.width, c.height);
        if (prima) { x.globalCompositeOperation = 'destination-in'; x.drawImage(B.immagine(prima).bmp, 0, 0, c.width, c.height); }
        return B.registra(B.nuovoId(), c, null, false);
    };
    /* maschera contraria a quella trovata: tiene lo sfondo e nasconde il soggetto. Quello che era gia' cancellato (prima) resta cancellato */
    S.inverti = function (masc, prima) {
        var i = B.immagine(masc), c = B.canvas(i.w, i.h), x = c.getContext('2d');
        if (prima) x.drawImage(B.immagine(prima).bmp, 0, 0, c.width, c.height); else { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
        x.globalCompositeOperation = 'destination-out'; x.drawImage(i.bmp, 0, 0); return B.registra(B.nuovoId(), c, null, false);
    };
})(window);

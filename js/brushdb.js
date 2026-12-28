/* brushdb.js - progetti salvati sul telefono (IndexedDB) e file di progetto.

   Memoria "baldbrush":
     progetti   { id, nome, w, h, sfondo, reg, zone, fx, livelli, creato, modif, mini }     mini = anteprima per l'elenco
     immagini   { prog, id, blob }                                           immagini dei livelli, una volta sola ciascuna

   File di progetto (.bldbrush): e' uno zip senza compressione con dentro progetto.json e le immagini. */
(function (w) {
    'use strict';
    var B = w.Brush = w.Brush || {}, aperta = null;

    function apri() {
        if (!aperta) aperta = new Promise(function (ok, no) {
            var r = indexedDB.open('baldbrush', 1);
            r.onupgradeneeded = function () {
                r.result.createObjectStore('progetti', { keyPath: 'id' });
                r.result.createObjectStore('immagini', { keyPath: ['prog', 'id'] }).createIndex('prog', 'prog');
            };
            r.onsuccess = function () { r.result.onversionchange = function () { r.result.close(); aperta = null; }; ok(r.result); };
            r.onerror = function () { aperta = null; no(r.error); };
        });
        return aperta;
    }
    /* esegue "fai" in un'operazione sola: o si salva tutto o niente. "fai" puo' restituire una richiesta: se ne da' il risultato */
    async function lavora(modo, fai) {
        var db = await apri();
        return new Promise(function (ok, no) {
            var t = db.transaction(['progetti', 'immagini'], modo), r = fai(t.objectStore('progetti'), t.objectStore('immagini'));
            t.oncomplete = function () { ok(r && r.result); };
            t.onerror = t.onabort = function () { no(t.error || new Error('salvataggio interrotto')); };
        });
    }
    function chiaviDi(prog) { return IDBKeyRange.bound([prog, ''], [prog, '\uffff']); }

    var Db = B.Db = {
        elenco: async function () { return (await lavora('readonly', function (p) { return p.getAll(); })).sort(function (a, b) { return b.modif - a.modif; }); },
        leggi: function (id) { return lavora('readonly', function (p) { return p.get(id); }); },
        immagini: function (id) { return lavora('readonly', function (p, i) { return i.getAll(chiaviDi(id)); }); },
        /* immagini = [{ id, blob }] nuove, da aggiungere */
        salva: function (prog, immagini) {
            return lavora('readwrite', function (p, i) {
                (immagini || []).forEach(function (x) { i.put({ prog: prog.id, id: x.id, blob: x.blob }); });
                p.put(prog);
            });
        },
        /* toglie le immagini che nessun livello usa piu' */
        pulisci: function (id, usate) {
            return lavora('readwrite', function (p, i) {
                i.openKeyCursor(chiaviDi(id)).onsuccess = function (e) {
                    var c = e.target.result; if (!c) return;
                    if (usate.indexOf(c.primaryKey[1]) < 0) i.delete(c.primaryKey);
                    c.continue();
                };
            });
        },
        elimina: function (id) { return lavora('readwrite', function (p, i) { p.delete(id); i.delete(chiaviDi(id)); }); }
    };

    /* ---------------- zip senza compressione (le immagini sono gia' compresse) ---------------- */
    var TAB = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TAB[n] = c >>> 0; }
    function crc(u) { var x = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) x = TAB[(x ^ u[i]) & 255] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0; }

    async function creaZip(file) {               /* file = [{ nome, blob }] */
        var pezzi = [], indice = [], pos = 0, te = new TextEncoder(), peso = 0;
        for (var f of file) {
            var u = new Uint8Array(await f.blob.arrayBuffer()), nome = te.encode(f.nome), c = crc(u);
            var t = new DataView(new ArrayBuffer(30)), x = new DataView(new ArrayBuffer(46));
            t.setUint32(0, 0x04034b50, true); t.setUint16(4, 20, true); t.setUint16(6, 0x800, true); t.setUint16(12, 0x21, true);
            t.setUint32(14, c, true); t.setUint32(18, u.length, true); t.setUint32(22, u.length, true); t.setUint16(26, nome.length, true);
            x.setUint32(0, 0x02014b50, true); x.setUint16(4, 20, true); x.setUint16(6, 20, true); x.setUint16(8, 0x800, true); x.setUint16(14, 0x21, true);
            x.setUint32(16, c, true); x.setUint32(20, u.length, true); x.setUint32(24, u.length, true); x.setUint16(28, nome.length, true); x.setUint32(42, pos, true);
            pezzi.push(t.buffer, nome, f.blob); indice.push(x.buffer, nome);
            pos += 30 + nome.length + u.length; peso += 46 + nome.length;
        }
        var z = new DataView(new ArrayBuffer(22));
        z.setUint32(0, 0x06054b50, true); z.setUint16(8, file.length, true); z.setUint16(10, file.length, true); z.setUint32(12, peso, true); z.setUint32(16, pos, true);
        return new Blob(pezzi.concat(indice, [z.buffer]), { type: 'application/octet-stream' });
    }
    async function leggiZip(blob) {              /* -> { nome: Uint8Array } */
        var b = await blob.arrayBuffer(), v = new DataView(b), td = new TextDecoder(), e = b.byteLength - 22, out = Object.create(null);
        while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
        if (e < 0) throw new Error('zip');
        for (var i = 0, q = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true); i < q; i++) {
            if (v.getUint32(p, true) !== 0x02014b50 || v.getUint16(p + 10, true) !== 0) throw new Error('zip');
            var peso = v.getUint32(p + 24, true), ln = v.getUint16(p + 28, true), t = v.getUint32(p + 42, true);
            var da = t + 30 + v.getUint16(t + 26, true) + v.getUint16(t + 28, true), u = new Uint8Array(b, da, peso);
            if (crc(u) !== v.getUint32(p + 16, true)) throw new Error('zip');
            out[td.decode(new Uint8Array(b, p + 46, ln))] = u;
            p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
        }
        return out;
    }

    /* ---------------- file di progetto ---------------- */
    var EST = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
    B.nuovoId = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };

    Db.esporta = async function (id) {
        var p = await Db.leggi(id), l = await Db.immagini(id), usate = B.usate(p);
        l = l.filter(function (x) { return usate.indexOf(x.id) >= 0; });
        var j = { formato: 'bald brush', versione: 1, valori: p.valori || 1, nome: p.nome, w: p.w, h: p.h, sfondo: p.sfondo, reg: p.reg || null, zone: p.zone || null, fx: p.fx || null, livelli: p.livelli, creato: p.creato, immagini: {} };
        var file = l.map(function (x) { var n = 'immagini/' + x.id + '.' + (EST[x.blob.type] || 'png'); j.immagini[x.id] = { file: n, tipo: x.blob.type }; return { nome: n, blob: x.blob }; });
        file.unshift({ nome: 'progetto.json', blob: new Blob([JSON.stringify(j)]) });
        return { nome: p.nome, blob: await creaZip(file) };
    };
    /* legge un file di progetto e lo aggiunge all'elenco; i valori si controllano uno per uno perche' il file puo' venire da chiunque */
    Db.importa = async function (blob) {
        var z = await leggiZip(blob), j = JSON.parse(new TextDecoder().decode(z['progetto.json']));
        if (j.formato !== 'bald brush' || !Array.isArray(j.livelli)) throw new Error('formato');
        if (j.versione > 1) throw new Error('versione');
        var regola = j.valori === 2 ? B.Colore.pulisci : B.Colore.daVecchi, num = function (v, min, max, base) { v = +v; return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : base; };
        var id = B.nuovoId(), ora = Date.now(), nuove = [], cambio = Object.create(null);
        Object.keys(j.immagini).forEach(function (k) {
            var x = j.immagini[k], u = z[x.file]; if (!u || !EST[x.tipo]) throw new Error('immagini');
            cambio[k] = B.nuovoId(); nuove.push({ id: cambio[k], blob: new Blob([u], { type: x.tipo }) });
        });
        function nuova(m) { return cambio[m] || null; }
        var livelli = j.livelli.map(function (l) {
            if (!cambio[l.img]) throw new Error('immagini');
            return { id: B.nuovoId(), nome: String(l.nome || '').slice(0, 60), tipo: l.tipo === 'testo' && B.Testo.pulisci(l.txt) ? 'testo' : l.tipo === 'disegno' || l.tipo === 'colore' ? l.tipo : 'foto', col: l.tipo === 'colore' && /^#[0-9a-f]{6}$/i.test(l.col) ? l.col : null, txt: l.tipo === 'testo' ? B.Testo.pulisci(l.txt) : null, dis: l.tipo === 'disegno' ? B.Disegno.pulisci(l.dis) : null, gr: l.tipo === 'colore' ? B.pulisciSfumatura(l.gr) : null, fx: B.Effetti.pulisci(l.fx), img: cambio[l.img], px: num(l.px, 0, 8192, 0), py: num(l.py, 0, 8192, 0), w: num(l.w, 1, 8192, 1), h: num(l.h, 1, 8192, 1),
                x: num(l.x, -1e5, 1e5, 0), y: num(l.y, -1e5, 1e5, 0), sx: num(l.sx, -1e3, 1e3, 1) || 1, sy: num(l.sy, -1e3, 1e3, 1) || 1, rot: num(l.rot, -1e3, 1e3, 0),
                op: num(l.op, 0, 1, 1), fus: B.FUSIONI.some(function (f) { return f[0] === l.fus; }) ? l.fus : 'source-over', vis: l.vis !== false, blocc: !!l.blocc, reg: regola(l.reg), masc: cambio[l.masc] || null, zone: B.pulisciZone(l.zone, nuova) };
        });
        var p = { id: id, nome: String(j.nome || 'Progetto').slice(0, 60), w: Math.round(num(j.w, 1, B.LATO, 1080)), h: Math.round(num(j.h, 1, B.LATO, 1080)),
            sfondo: /^#[0-9a-f]{6}$/i.test(j.sfondo) ? j.sfondo : null, reg: regola(j.reg), zone: (B.pulisciZone(j.zone, nuova) || []).filter(function (z) { return z.w; }), valori: 2, fx: B.Effetti.pulisci(j.fx), livelli: livelli, creato: num(j.creato, 0, ora, ora), modif: ora, mini: null };
        await Db.salva(p, nuove);
        return id;
    };
    Db.duplica = async function (id, nome) {
        var p = await Db.leggi(id), l = await Db.immagini(id);
        p.id = B.nuovoId(); p.nome = nome; p.creato = p.modif = Date.now();
        await Db.salva(p, l);
    };
})(window);

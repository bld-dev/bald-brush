/* baldbrush.js - bald brush: schermate, finestre, elenco dei progetti, strumenti, livelli, salvataggio e Setup.
   Memoria in js/brushdb.js, livelli e disegno in js/brushdoc.js, gesti in js/brushtela.js, inglese in js/brushlingua.js. */
(function (w, d) {
    'use strict';
    var B = w.Brush, T = B.Tela, Db = B.Db, t = B.t, $ = function (x) { return d.getElementById(x); };
    function icona(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONE[n] + '</svg>'; }
    var ICONE = {
        punti: '<g fill="currentColor" stroke="none"><circle cx="12" cy="5.5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="18.5" r="1.7"/></g>',
        occhio: '<path d="M2.5 12 C6 6 18 6 21.5 12 18 18 6 18 2.5 12 Z"/><circle cx="12" cy="12" r="2.8"/>', spento: '<path d="M2.5 12 C6 6 18 6 21.5 12 18 18 6 18 2.5 12 Z M4 20 L20 4"/>',
        lucchetto: '<rect x="5.5" y="11" width="13" height="9" rx="2"/><path d="M8.5 11 V8 a3.5 3.5 0 0 1 7 0 v3"/>',
        presa: '<path d="M5 8 h14 M5 12 h14 M5 16 h14"/>',
        /* voci di Modifica: stesse sigle di js/brushcolore.js */
        lum: '<circle cx="12" cy="12" r="4"/><path d="M12 3 v2 M12 19 v2 M3 12 h2 M19 12 h2 M5.6 5.6 L7 7 M17 17 l1.4 1.4 M5.6 18.4 L7 17 M17 7 l1.4-1.4"/>',
        con: '<circle cx="12" cy="12" r="8"/><path d="M12 4 a8 8 0 0 1 0 16 Z" fill="currentColor"/>',
        sat: '<path d="M12 3.5 C15 7.5 18 10.500 18 14 a6 6 0 0 1 -12 0 C6 10.500 9 7.500 12 3.500 Z"/><path d="M6.200 14 h11.600 a5.800 5.800 0 0 1 -11.600 0 Z" fill="currentColor"/>',
        atm: '<path d="M7 18.500 a4 4 0 0 1 -.3-8 A5.500 5.500 0 0 1 17.300 11 a3.800 3.800 0 0 1 -.3 7.500 Z"/>',
        viv: '<path d="M11 4 l1.900 5.100 L18 11 l-5.100 1.900 L11 18 l-1.900-5.100 L4 11 l5.100-1.900 Z M18.500 16 v5 M16 18.500 h5"/>',
        esp: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M19 5 L5 19 M7 8.500 h4 M9 6.500 v4 M13.500 16 h4"/>',
        luc: '<circle cx="12" cy="12" r="8"/><path d="M12 4 a8 8 0 0 0 0 16 Z" fill="currentColor"/><path d="M15 9 h4 M15 12 h5 M15 15 h4"/>',
        omb: '<path d="M19.500 14.500 A8 8 0 1 1 9.500 4.500 a6.500 6.500 0 0 0 10 10 Z"/>',
        bia: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="12" r="3.500"/>',
        ner: '<rect x="4" y="4" width="16" height="16" rx="3" fill="currentColor"/>',
        tem: '<path d="M9.500 13.500 V6 a2.500 2.500 0 0 1 5 0 v7.500 a4.500 4.500 0 1 1 -5 0 Z M12 9 v7"/><circle cx="12" cy="17" r="1.500" fill="currentColor"/>',
        tin: '<path d="M4 20 l1-4 8-8 3 3 -8 8 Z M12 7 l5 5 M14.500 9.500 L18 6 a2 2 0 0 0 -3-3 l-3 4"/>',
        ton: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4 v5 M12 15 v5 M5.100 8 l4.300 2.500 M14.600 13.500 l4.300 2.500 M5.100 16 l4.300-2.500 M14.600 10.500 L18.900 8"/>',
        dettagli: '<path d="M3.500 18.500 L9 8 l3.500 6 2.500-4 5.500 8.500 Z M9 8 v10.500 M15 10 v8.500"/>',
        vignetta: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><ellipse cx="12" cy="12" rx="5.500" ry="4.300"/>',
        azzera: '<path d="M5 12 a7 7 0 1 0 2.200-5.100 M6.500 3 v4.200 h4.200"/>'
    };
    function nodo(tag, classe, testo) { var e = d.createElement(tag); if (classe) e.className = classe; if (testo !== undefined) e.textContent = testo; if (tag === 'button') e.type = 'button'; return e; }

    /* ---------------- messaggi ---------------- */
    var tAvviso = 0;
    function avviso(s, ms) { var a = $('avviso'); a.textContent = s; a.hidden = false; clearTimeout(tAvviso); tAvviso = setTimeout(function () { a.hidden = true; }, ms || 3200); }
    /* esegue un lavoro lungo con la rotella d'attesa; "errore" = messaggio se non riesce */
    async function conAttesa(s, lavoro, errore) {
        var a = $('attesa'); a.lastElementChild.textContent = s; a.hidden = false;
        await new Promise(function (ok) { setTimeout(ok, 30); });           /* il tempo di farla comparire */
        try { return await lavoro(); } catch (e) { console.error(e); avviso(pienaMemoria(e) || errore, 5000); return null; } finally { a.hidden = true; }
    }
    function pienaMemoria(e) { return e && e.name === 'QuotaExceededError' ? 'Memoria piena: libera spazio sul dispositivo o elimina qualche progetto.' : ''; }
    B.suErrore = function (e) { console.error(e); avviso(pienaMemoria(e) || 'Il progetto non è stato salvato. Riprova tra poco.', 6000); };

    /* ---------------- comando "indietro" ----------------
       Ogni cosa che si apre (lavoro, Setup, livelli, strumento) si mette in cima a "strada" con la sua funzione di chiusura; indietro
       chiude l'ultima. Con la strada vuota compare l'avviso di chiusura di js/base.js. Su Android ogni passo e' un CloseWatcher,
       che riceve il tasto indietro del telefono; altrove e' una voce nella cronologia. */
    var AVVIO = Date.now(), strada = [], inRitorno = 0, sospesi = [], android = /Android/i.test(navigator.userAgent) && !!w.CloseWatcher;
    function spia(p) {
        /* senza un tocco recente i browser non lo permettono, o uniscono questo passo a quello prima: allora si aspetta il prossimo tocco */
        if (navigator.userActivation && !navigator.userActivation.isActive) { d.addEventListener('click', function () { if (strada.indexOf(p) >= 0) spia(p); }, { once: true, capture: true }); return; }
        if (!android && inRitorno) { sospesi.push(p); return; }              /* si sta ancora tornando indietro: la voce si aggiunge dopo */
        if (!android) { history.pushState({ chiudi: 1, brush: strada.indexOf(p) + 1, id: AVVIO }, ''); p.voce = true; return; }
        try { p.w = new w.CloseWatcher(); p.w.onclose = function () { p.w = null; togli(p); }; } catch (e) {}
    }
    function apriPasso(chiudi) { var p = { chiudi: chiudi }; strada.push(p); spia(p); return p; }
    function togli(p) { var i = strada.indexOf(p); if (i < 0) return; while (strada.length > i) { var q = strada.pop(); if (q.w) { var x = q.w; q.w = null; x.destroy(); } q.chiudi(); } }
    /* passo aperto senza un tocco (Setup riaperto tornando dal Tutorial): il primo indietro arriva a js/base.js, che lo passa qui */
    App.indietro = function () { var p = strada[strada.length - 1]; if (!p || p.w || p.voce) return false; togli(p); return true; };
    /* chiusura chiesta da un pulsante dell'app: si tolgono anche le voci dalla cronologia */
    function chiudiPasso(p) {
        var i = strada.indexOf(p); if (i < 0) return;
        var n = strada.slice(i).filter(function (q) { return q.voce; }).length; togli(p);
        if (n) { inRitorno++; history.go(-n); }
    }
    if (!android) w.addEventListener('popstate', function (e) {
        if (inRitorno) { if (!--inRitorno) sospesi.splice(0).forEach(function (p) { if (strada.indexOf(p) >= 0) spia(p); }); return; }
        var s = e.state || {}, n = s.brush || 0; if (n && s.id !== AVVIO) { history.go(-n); return; }                     /* voci di prima di un ricaricamento: si saltano */
        d.querySelectorAll('dialog.scelta[open]').forEach(function (f) { f.close(); });
        if (strada.length > n) togli(strada[n]);
    });

    /* ---------------- finestre ---------------- */
    /* finestra con titolo; "riempi" riceve il contenitore e la funzione che la chiude */
    function finestra(titolo, riempi, mio) {
        var f = nodo('dialog', 'scelta'), c = nodo('div', 'scelta-in'), h = nodo('div', 'section-title' + (mio ? ' mio' : ''), titolo);
        c.appendChild(h); f.appendChild(c); f.setAttribute('aria-label', titolo);
        function chiudi() { if (f.open) f.close(); }
        riempi(c, chiudi); d.body.appendChild(f);
        f.addEventListener('click', function (e) { if (e.target === f) chiudi(); });           /* tocco fuori */
        f.addEventListener('close', function () { f.remove(); });
        f.showModal(); return f;
    }
    function bottone(s, fai, classe) { var b = nodo('button', 'btn ' + (classe || ''), s); b.addEventListener('click', fai); return b; }
    function chiediTesto(titolo, valore, fatto) {
        finestra(titolo, function (c, chiudi) {
            var f = nodo('form', 'scelta-in'), l = nodo('label', 'campo', 'Nome'), i = nodo('input'), r = nodo('div', 'due'); f.style.padding = 0;
            i.type = 'text'; i.maxLength = 60; i.value = valore; i.autocomplete = 'off'; l.appendChild(i);
            var ok = nodo('button', 'btn pieno', 'OK'); ok.type = 'submit'; r.append(bottone('Annulla', chiudi), ok); f.append(l, r); c.appendChild(f);
            f.addEventListener('submit', function (e) { e.preventDefault(); var v = i.value.trim(); if (!v) return; chiudi(); fatto(v); });
            setTimeout(function () { i.focus(); i.select(); }, 60);
        });
    }
    function conferma(titolo, testo, si, fai) {
        finestra(titolo, function (c, chiudi) { var r = nodo('div', 'due'); r.append(bottone('Annulla', chiudi), bottone(si, function () { chiudi(); fai(); }, 'rosso')); c.append(nodo('p', 'testo', testo), r); });
    }
    /* pulsanti tondi di cui uno solo attivo: voci = [[valore, scritta]] */
    function scelte(c, voci, attiva, fai) {
        voci.forEach(function (v) {
            var b = nodo('button', '', v[1]); b.dataset.v = v[0];
            b.addEventListener('click', function () { premi(c, v[0]); fai(v[0]); }); c.appendChild(b);
        });
        premi(c, attiva); return c;
    }
    function premi(c, v) { c.querySelectorAll('[data-v]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === String(v)); }); }

    /* ---------------- schermate ---------------- */
    var pagina = 'progetti';
    function mostra(k) {
        pagina = k; d.body.dataset.pagina = k;
        ['progetti', 'lavoro', 'setup'].forEach(function (n) { $('p-' + n).hidden = n !== k; });
        if (!w.matchMedia('(prefers-reduced-motion: reduce)').matches) $('p-' + k).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
        w.scrollTo(0, 0);
    }

    /* ---------------- elenco dei progetti ---------------- */
    function due(n) { return (n < 10 ? '0' : '') + n; }
    function quando(ms) { var x = new Date(ms); return due(x.getDate()) + '.' + due(x.getMonth() + 1) + '.' + x.getFullYear() + ' - ' + due(x.getHours()) + ':' + due(x.getMinutes()); }
    var indirizzi = [];
    async function elenca() {
        var l; try { l = await Db.elenco(); } catch (e) { console.error(e); avviso('La memoria del browser non è disponibile: i progetti non si possono salvare.', 7000); l = []; }
        indirizzi.forEach(URL.revokeObjectURL, URL); indirizzi = [];
        $('elenco').replaceChildren.apply($('elenco'), l.map(function (p) {
            var c = nodo('div', 'pj'), a = nodo('button', 'pj-apri'), m = nodo('span', 'pj-mini'), i = nodo('img'), x = nodo('button', 'pj-menu');
            if (p.mini) { var u = URL.createObjectURL(p.mini); indirizzi.push(u); i.src = u; } i.alt = ''; i.draggable = false; m.appendChild(i);
            a.append(m, nodo('b', 'mio', p.nome), nodo('span', 'pj-data', quando(p.modif))); a.addEventListener('click', function () { apri(p.id); });
            x.innerHTML = icona('punti'); x.setAttribute('aria-label', 'Altre azioni'); x.addEventListener('click', function () { menuProgetto(p); });
            c.append(a, x); return c;
        }));
        $('vuoto').hidden = !!l.length;
    }
    function menuProgetto(p) {
        finestra(p.nome, function (c, chiudi) {
            function voce(s, fai, cl) { c.appendChild(bottone(s, function () { chiudi(); fai(); }, 'largo ' + (cl || ''))); }
            voce('Apri', function () { apri(p.id); }, 'pieno');
            voce('Rinomina', function () { chiediTesto('Rinomina', p.nome, async function (v) { try { var x = await Db.leggi(p.id); x.nome = v; await Db.salva(x); } catch (e) { B.suErrore(e); } elenca(); }); });
            voce('Duplica', async function () { await conAttesa('Duplico il progetto…', function () { return Db.duplica(p.id, p.nome.slice(0, 50) + ' ' + t('copia')); }, 'Il progetto non è stato duplicato.'); elenca(); });
            voce('Esporta in un file', function () { esportaProgetto(p.id); });
            voce('Elimina', function () { conferma('Elimina il progetto', 'Il progetto e i suoi livelli si cancellano da questo dispositivo. Non si può annullare.', 'Elimina', async function () { try { await Db.elimina(p.id); } catch (e) { B.suErrore(e); } elenca(); }); }, 'rosso');
        }, true);
    }
    function nomeFile(s) { return s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'bald brush'; }
    function scarica(blob, nome) { var a = nodo('a'), u = URL.createObjectURL(blob); a.href = u; a.download = nome; d.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
    async function esportaProgetto(id) {
        var x = await conAttesa('Preparo il file…', function () { return Db.esporta(id); }, 'Il file non è stato creato.');
        if (x) { scarica(x.blob, nomeFile(x.nome) + '.bldbrush'); avviso('Progetto salvato tra i file scaricati'); }
    }

    var passoLavoro = null;
    function entra() { B.modo = 'globale'; ultimo = null; passoLavoro = apriPasso(function () { lascia(); }); mostra('lavoro'); aggiorna(); T.lascia(); requestAnimationFrame(function () { T.adatta(); }); }
    async function lascia() {
        chiudiLivelli(true); mostra('progetti');
        await B.chiudi(); if (pagina === 'progetti') elenca();
    }
    async function apri(id) {
        var ok = await conAttesa('Apro il progetto…', async function () { try { await B.apri(id); } catch (e) { B.scorda(); throw e; } return true; }, 'Il progetto non si apre.');
        if (ok) entra();
    }
    function senzaTipo(n) { return n.replace(/\.[^.]+$/, '').slice(0, 60) || t('Immagine'); }
    $('fFoto').addEventListener('change', async function () {
        var f = this.files[0]; this.value = ''; if (!f) return;
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});       /* chiede al browser di non cancellare i progetti per fare spazio */
        var x = await conAttesa('Apro l\'immagine…', function () { return B.apriFoto(f); }, 'Questa immagine non si apre. Prova con un JPG o un PNG.');
        if (!x) return;
        B.crea(senzaTipo(f.name), x.w, x.h, null);
        B.doc.livelli.push(B.nuovoLivello(t('Sfondo'), x, { blocc: true })); B.fatto(); entra();
        if (x.ridotta) avviso('Immagine ridotta a ' + x.w + ' × ' + x.h + ' (era ' + x.ridotta + ')', 4500);
    });
    $('fProg').addEventListener('change', async function () {
        var f = this.files[0]; this.value = ''; if (!f) return;
        var ok = await conAttesa('Importo il progetto…', function () { return Db.importa(f); }, 'Questo file non è un progetto di bald brush, oppure è rovinato.');
        if (ok) { avviso('Progetto importato'); elenca(); }
    });

    /* misure di una tela: due caselle con i controlli; restituisce una funzione che da' { w, h } oppure null */
    function caselle(c, W, H, cambia) {
        var r = nodo('div', 'due'), i = [['Larghezza', W], ['Altezza', H]].map(function (x) { var l = nodo('label', 'campo', x[0]), n = nodo('input'); n.type = 'number'; n.inputMode = 'numeric'; n.min = 1; n.max = B.LATO; n.value = x[1]; l.appendChild(n); r.appendChild(l); return n; });
        i.forEach(function (n, k) { n.addEventListener('input', function () { if (cambia) cambia(k, i); }); }); c.appendChild(r);
        return { i: i, leggi: function () { var a = Math.round(+i[0].value), b = Math.round(+i[1].value); if (!(a >= 1 && b >= 1 && a <= B.LATO && b <= B.LATO)) { avviso('Le misure vanno da 1 a ' + B.LATO + ' pixel'); return null; } return { w: a, h: b }; } };
    }
    var COLORI = [['', 'Trasparente'], ['#ffffff', 'Bianco'], ['#000000', 'Nero'], ['#87cefa', 'Azzurro'], ['#ff5147', 'Rosso'], ['#ffd60a', 'Giallo']];
    /* riquadri dei colori, con l'ultimo per sceglierne uno qualsiasi; fai(colore, finito) */
    function campioni(c, attivo, fai, pieni) {       /* pieni = true: senza "Trasparente" */
        c.replaceChildren();
        COLORI.slice(pieni ? 1 : 0).forEach(function (x) { var b = nodo('button', x[0] ? '' : 'nessuno'); b.dataset.v = x[0]; b.setAttribute('aria-label', x[1]); if (x[0]) b.style.background = x[0]; b.addEventListener('click', function () { premi(c, x[0]); fai(x[0] || null, true); }); c.appendChild(b); });
        var l = nodo('label', 'libero'), i = nodo('input'); i.type = 'color'; i.value = attivo || '#87cefa'; i.setAttribute('aria-label', 'Altro colore'); l.dataset.v = 'altro'; l.appendChild(i); c.appendChild(l);
        ['input', 'change'].forEach(function (e) { i.addEventListener(e, function () { premi(c, 'altro'); fai(i.value, e === 'change'); }); });
        premi(c, COLORI.some(function (x) { return x[0] === (attivo || ''); }) ? attivo || '' : 'altro');
    }
    $('nuova').addEventListener('click', function () {
        finestra('Tela vuota', function (c, chiudi) {
            var MIS = [['1080x1080', 'Quadrato'], ['1080x1350', 'Post 4:5'], ['1080x1920', 'Storia 9:16'], ['1920x1080', 'Schermo 16:9'], ['2480x3508', 'Foglio A4']], colore = null, q = nodo('div', 'chips'), col = nodo('div', 'campioni');
            c.appendChild(q); var m = caselle(c, 1080, 1080, function () { premi(q, m.i[0].value + 'x' + m.i[1].value); });
            scelte(q, MIS, '1080x1080', function (v) { v = v.split('x'); m.i[0].value = v[0]; m.i[1].value = v[1]; });
            campioni(col, null, function (x) { colore = x; }); var r = nodo('div', 'due');
            r.append(bottone('Annulla', chiudi), bottone('Crea', function () { var x = m.leggi(); if (!x) return; chiudi(); B.crea(t('Nuova tela'), x.w, x.h, colore); B.fatto(); entra(); }, 'pieno'));
            c.append(nodo('div', 'etichetta', 'Colore di fondo'), col, r);
        });
    });

    /* ---------------- schermata di lavoro ---------------- */
    var strumento = null;                /* { nome, prima, passo } mentre uno strumento e' aperto; prima = stato da rimettere con la X */
    B.modo = 'globale';                  /* 'globale' = strumenti e dita agiscono su tutta l'immagine, 'livelli' = sul livello scelto */
    var ultimo = null;                   /* livello che era scelto prima di passare a Globale */
    function cambiaModo(m) {
        if (m === B.modo || strumento) return; chiudiLivelli(); B.modo = m;
        if (m === 'globale') { ultimo = B.sel; B.sel = null; } else B.sel = B.livello(ultimo) ? ultimo : null;
        aggiorna();
    }
    $('modo').querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { cambiaModo(b.dataset.v); }); });
    function aggiorna() {
        if (!B.doc) return; if (ma) pannelloMaschera();
        var s = B.scelto(), D = B.doc, liv = B.modo === 'livelli';
        premi($('modo'), B.modo); $('modo').querySelectorAll('button').forEach(function (b) { b.disabled = !!strumento; });
        $('nome').firstElementChild.textContent = D.nome; $('nome').lastElementChild.textContent = D.w + ' × ' + D.h;
        var P = T.pennello && B[T.pennello]; $('annulla').disabled = P ? !P.puo(-1) : !!strumento || !B.puo(-1); $('ripeti').disabled = P ? !P.puo(1) : !!strumento || !B.puo(1); $('salva').disabled = !!strumento;
        $('nome').hidden = liv; $('azioni').hidden = !liv || !s; $('invito').hidden = !liv || !!s; $('stGlobale').hidden = liv; $('stLivelli').hidden = !liv;
        $('invito').textContent = D.livelli.length ? 'Tocca un livello per sceglierlo' : 'Tela vuota: aggiungi un\'immagine';
        $('sColore').hidden = !s || s.tipo !== 'colore';
        if (s) { $('opac').value = Math.round(s.op * 100); $('opacV').textContent = $('opac').value; $('giro').value = Math.round(s.rot * 180 / Math.PI); $('giroV').textContent = $('giro').value + '°'; }
        if (strumento) mostraZone();
        if (strumento && strumento.nome === 'modifica') mostraReg();
        if (strumento && strumento.nome === 'disegna') mostraDisegno();
        if (strumento && strumento.nome === 'filtri') mostraFiltri();
        if (strumento && strumento.nome === 'fusione') premi($('fusioni'), s ? s.fus : '');
        if (!$('livelli').hidden) elencaLivelli();
        T.ridisegna();
    }
    function fatto() {
        var s = B.scelto(); if (s && s.txt) { if (B.Testo.pronto(s.txt)) B.Testo.definisci(s); else B.Testo.carica(s.txt); }
        if (B.Disegno.attiva) B.Disegno.mosso(); else if (s && s.dis) B.Disegno.definisci(s);
        if (!strumento) B.fatto(); aggiorna();
    }         /* con uno strumento aperto si salva solo alla conferma */
    T.suScelta = aggiorna; T.suModifica = fatto; T.suTocco = function () { chiudiLivelli(); T.prova = false; };

    $('esci').addEventListener('click', function () { chiudiPasso(passoLavoro); });
    function passo(n) { if (T.pennello) { B[T.pennello].passo(n); aggiorna(); } else if (!strumento && B.passo(n)) aggiorna(); }
    $('annulla').addEventListener('click', function () { passo(-1); }); $('ripeti').addEventListener('click', function () { passo(1); });
    $('nome').addEventListener('click', function () { chiediTesto('Rinomina', B.doc.nome, function (v) { B.doc.nome = v; B.salva(); aggiorna(); }); });
    d.querySelectorAll('[data-aggiungi]').forEach(function (i) {
        i.addEventListener('change', async function () {
            var l = Array.from(this.files), D = B.doc; this.value = ''; if (!l.length || !D) return;
            await conAttesa('Aggiungo…', async function () {
                var male = 0;
                for (var f of l) {
                    try {
                        var x = await B.apriFoto(f); if (B.doc !== D) return;
                        var k = Math.min(1, D.w * .8 / x.w, D.h * .8 / x.h); if (!D.livelli.length) k = Math.min(D.w / x.w, D.h / x.h);
                        var n = B.nuovoLivello(senzaTipo(f.name), x, { sx: k, sy: k }); D.livelli.push(n); B.sel = n.id;
                    } catch (e) { console.error(e); male++; }
                }
                if (male) avviso(male === l.length ? 'Questa immagine non si apre. Prova con un JPG o un PNG.' : 'Alcune immagini non si aprono', 5000);
            }, 'Questa immagine non si apre. Prova con un JPG o un PNG.');
            if (B.doc === D) { B.modo = 'livelli'; fatto(); }                /* la foto aggiunta e' gia' scelta, pronta da spostare */
        });
    });

    /* livello su cui lavora uno strumento: quello scelto, o l'unico che c'e' */
    function bersaglio(libero) {
        var D = B.doc, s = B.scelto(); if (!s && D.livelli.length === 1) { s = D.livelli[0]; B.sel = s.id; }
        if (!s) { avviso(D.livelli.length ? 'Prima scegli un livello' : 'Tela vuota: aggiungi un\'immagine'); return null; }
        if (libero && s.blocc) { aggiorna(); avviso('Il livello è bloccato: sbloccalo dal pannello Livelli'); return null; }
        return s;
    }
    function duplica() {
        var s = B.scelto(); if (!s) return; var D = B.doc, k = Math.min(D.w, D.h) * .04, n = Object.assign({}, s, { id: B.nuovoId(), nome: s.nome.slice(0, 50) + ' ' + t('copia'), x: s.x + k, y: s.y + k, blocc: false, reg: s.reg && Object.assign({}, s.reg), zone: B.copiaZone(s.zone) });
        D.livelli.splice(D.livelli.indexOf(s) + 1, 0, n); B.sel = n.id; fatto();
    }
    $('duplica').addEventListener('click', duplica); $('lDuplica').addEventListener('click', duplica);       /* sopra la barra e nel pannello Ordina */
    function elimina() { var s = B.scelto(); if (!s || strumento) return; B.doc.livelli.splice(B.doc.livelli.indexOf(s), 1); B.sel = null; fatto(); }
    $('elimina').addEventListener('click', elimina);
    $('opac').addEventListener('input', function () { var s = B.scelto(); if (!s) return; s.op = this.value / 100; $('opacV').textContent = this.value; T.ridisegna(); });
    $('opac').addEventListener('change', fatto);

    /* ---------- strumenti ---------- */
    function apriStrumento(nome) {
        chiudiLivelli();
        zona = null; strumento = { nome: nome, prima: B.stato(), sel: B.sel, modo: B.modo }; strumento.passo = apriPasso(function () { chiudiStrumento(false); });
        $('t-' + nome).hidden = false; abbassa(false); aggiorna();
    }
    /* opzioni dello strumento: giu = true lascia solo la riga con X, nome e conferma. Si abbassano solo toccando il nome */
    function abbassa(giu) {
        if (!strumento) return; var p = $('t-' + (ma ? 'maschera' : strumento.nome));
        if (p.classList.contains('fisso')) return; p.classList.toggle('giu', giu); p.querySelector('[data-apri]').setAttribute('aria-expanded', !giu); pillola();
    }
    var tieni = false;
    function chiudiStrumento() {         /* "tieni" = true se si e' premuta la conferma */
        var s = strumento; if (!s) return; strumento = null; $('t-' + s.nome).hidden = true; T.lascia();
        var ok = tieni; T.pennello = null; zona = null;
        if (s.nome === 'gomma') B.Gomma.fine(ok ? B.scelto() : null);
        if (s.nome === 'disegna') ok = B.Disegno.fine(ok);
        if (s.nome === 'sfondo') { sfondo = null; B.Sfondo.ferma(); }
        if (s.nome === 'testo') B.Testo.fine();
        if (s.nome === 'ritaglia') { if (tieni) ritaglia(); T.ritaglio = null; B.intero = null; }
        if (!ok) { B.rimetti(s.prima); B.sel = s.sel; B.modo = s.modo; }
        fatto(); if (/^(ritaglia|tela)$/.test(s.nome)) T.adatta();
    }
    d.querySelectorAll('.pn').forEach(function (p) {
        var ap = p.querySelector('[data-apri]'); if (ap) ap.addEventListener('click', function () { abbassa(!p.classList.contains('giu')); });
        function passo() { return p.id === 't-maschera' ? ma && ma.passo : strumento && strumento.passo; }       /* la maschera si chiude da sola, senza chiudere lo strumento da cui e' partita */
        p.querySelector('[data-no]').addEventListener('click', function () { if (passo()) chiudiPasso(passo()); });
        p.querySelector('[data-si]').addEventListener('click', function () { if (!passo()) return; tieni = true; try { chiudiPasso(passo()); } finally { tieni = false; } });
    });

    /* Posiziona */
    $('sPosiziona').addEventListener('click', function () { if (bersaglio(true)) apriStrumento('posiziona'); });
    function sulLivello(id, fai) { $(id).addEventListener('click', function () { var s = B.scelto(); if (!s || s.blocc) { avviso('Prima scegli un livello'); return; } fai(s, B.doc); aggiorna(); }); }
    function giraDi(r) { return Math.atan2(Math.sin(r), Math.cos(r)); }
    /* specchiare un livello ruotato: si ribalta anche l'angolo, cosi' lo specchio e' rispetto allo schermo */
    function specchia(s, orizzontale) { if (orizzontale) s.sx = -s.sx; else s.sy = -s.sy; s.rot = giraDi(-s.rot); }
    sulLivello('pCentra', function (s, D) { s.x = D.w / 2; s.y = D.h / 2; });
    function riempi(s, D, tutto) {       /* misure del livello ruotato rispetto alla tela */
        var co = Math.abs(Math.cos(s.rot)), se = Math.abs(Math.sin(s.rot)), a = s.w * Math.abs(s.sx), b = s.h * Math.abs(s.sy), k = tutto ? Math.max((D.w * co + D.h * se) / a, (D.w * se + D.h * co) / b) : Math.min(D.w / (a * co + b * se), D.h / (a * se + b * co));
        s.sx *= k; s.sy *= k; s.x = D.w / 2; s.y = D.h / 2;
    }
    sulLivello('pAdatta', function (s, D) { riempi(s, D, false); }); sulLivello('pRiempi', function (s, D) { riempi(s, D, true); });
    $('giro').addEventListener('input', function () { var s = B.scelto(); if (!s || s.blocc) return; s.rot = this.value * Math.PI / 180; $('giroV').textContent = this.value + '°'; T.ridisegna(); });
    /* mentre si muove un cursore di rotazione si vede la griglia fitta */
    var tGriglia = 0; ['giro', 'dGiro', 'rGiro'].forEach(function (i) {
        $(i).addEventListener('input', function () { clearTimeout(tGriglia); T.ruotando = true; T.ridisegna(); });
        $(i).addEventListener('change', function () { clearTimeout(tGriglia); tGriglia = setTimeout(function () { T.ruotando = false; T.ridisegna(); }, 500); });
    });

    $('pProp').addEventListener('click', function () { var s = B.scelto(); if (!s || s.blocc) return; var k = Math.sqrt(Math.abs(s.sx * s.sy)); s.sx = k * Math.sign(s.sx); s.sy = k * Math.sign(s.sy); aggiorna(); });

    /* Modifica: in Globale agisce su tutta l'immagine, in Livelli sul livello scelto. Ogni regolazione ha la sua icona;
       quelle in GRUPPI ne raccolgono piu' d'una, mostrate sotto le icone. voce = icona scelta, k = regolazione scelta nel gruppo */
    var COL = B.Colore, GRUPPI = { dettagli: { nome: 'Struttura', voci: COL.DETTAGLI, k: 'str' }, vignetta: { nome: 'Vignettatura', voci: COL.VIGNETTA, k: 'vq' } }, voce = 'lum';
    function intero() { return B.modo === 'globale' ? B.doc : B.scelto(); }
    var zona = null;                     /* id della maschera su cui si agisce, null = tutto */
    function zonaScelta() { var s = intero(); return zona && s && (s.zone || []).find(function (z) { return z.id === zona; }) || null; }
    function soggetto() { return zonaScelta() || intero(); }
    function azzera(voci) { var s = soggetto(); if (!s) return; voci.forEach(function (v) { s.reg = COL.metti(s.reg, v[0], v[4]); }); aggiorna(); }
    function conIcona(v, nome, fai) { var b = nodo('button', 'ic'); b.innerHTML = icona(v); b.appendChild(nodo('span', '', nome)); b.addEventListener('click', fai); $('mVoci').appendChild(b); return b; }
    COL.COLORI.concat(Object.keys(GRUPPI).map(function (g) { return [g, GRUPPI[g].nome]; })).forEach(function (v) { conIcona(v[0], v[1], function () { apriVoce(v[0]); }).dataset.v = v[0]; });
    conIcona('azzera', 'Azzera', function () { azzera(COL.COLORI.concat(COL.DETTAGLI, COL.VIGNETTA)); });
    function apriVoce(v) {
        var G = GRUPPI[v], c = $('mSotto'), s = soggetto(); voce = v; premi($('mVoci'), v); c.hidden = !G; c.replaceChildren();
        if (G) { G.k = G.voci[0][0]; scelte(c, G.voci.filter(function (x) { return x[1]; }), G.k, function (x) { G.k = x; mostraReg(); }); c.appendChild(bottone('Azzera', function () { azzera(G.voci); }, '')).className = ''; c.scrollLeft = 0; }
        T.cornice = v === 'vignetta' ? CORNICE : null;
        if (T.cornice && s && !COL.valore(s.reg, 'vq')) s.reg = COL.metti(s.reg, 'vq', -50);         /* parte gia' visibile */
        aggiorna();
    }
    $('mCursore').querySelector('input').addEventListener('input', function () { var s = soggetto(), G = GRUPPI[voce]; if (!s) return; s.reg = COL.metti(s.reg, G ? G.k : voce, +this.value); mostraReg(); T.ridisegna(); });
    function mostraReg() {
        var G = GRUPPI[voce], k = G ? G.k : voce, s = soggetto(), v = (G ? G.voci : COL.COLORI).find(function (x) { return x[0] === k; }), n = COL.valore(s && s.reg, k), q = $('mCursore'), i = q.querySelector('input');
        i.disabled = !s; i.min = v[2]; i.max = v[3]; i.value = n; q.firstElementChild.textContent = v[1];
        q.lastElementChild.textContent = k === 'ton' || k === 'vr' ? n + '°' : k === 'va' || k === 'vb' ? Math.round(n / 10) + '%' : v[2] < 0 && n > 0 ? '+' + n : String(n);
        function usata(x) { return !!(s && s.reg && x in s.reg); }
        $('mVoci').querySelectorAll('[data-v]').forEach(function (b) { var g = GRUPPI[b.dataset.v]; b.classList.toggle('usato', g ? g.voci.some(function (x) { return usata(x[0]); }) : usata(b.dataset.v)); });
        $('mSotto').querySelectorAll('[data-v]').forEach(function (b) { b.classList.toggle('usato', usata(b.dataset.v)); });
    }
    d.querySelectorAll('[data-modifica]').forEach(function (b) {
        b.addEventListener('click', function () {
            if (!COL.funziona()) { avviso('Su questo dispositivo le regolazioni di colore non sono disponibili', 5000); return; }
            if (!(B.modo === 'livelli' ? bersaglio() : B.doc)) return; apriStrumento('modifica');
            apriVoce(voce === 'vignetta' ? 'lum' : voce);            /* la vignettatura si applica solo toccando la sua icona */
            var on = $('mVoci').querySelector('[aria-pressed="true"]'); on.scrollIntoView({ inline: 'center', block: 'nearest' });
        });
    });
    /* forma e centro della vignettatura, trascinati sull'immagine */
    var CORNICE = {
        leggi: function () { var r = soggetto(), s = intero(); if (!s) return null; var l = s === B.doc ? null : s, o = { l: l, W: s.w, H: s.h }; ['vx', 'vy', 'va', 'vb', 'vr', 'vt'].forEach(function (k) { o[k] = B.Colore.valore(r.reg, k); }); return o; },
        scrivi: function (x) { var s = soggetto(); Object.keys(x).forEach(function (k) { s.reg = B.Colore.metti(s.reg, k, x[k]); }); mostraReg(); }
    };
    /* ---------- maschere ----------
       Da Modifica e Filtri si sceglie dove agire: tutto oppure una zona. "Maschera" corregge la zona scelta, o ne crea una nuova.
       ma = { passo, l, z, nuova, cosa, tipo, fatti, occupata } mentre il pannello e' aperto: l = livello o null, z = zona, fatti = soggetti gia' trovati */
    var ma = null, MK = B.Maschera, tLampo = 0;
    function mostraZone() {
        var s = intero(), l = s && s.zone || []; if (zona && !zonaScelta()) zona = null; if (!/^(modifica|filtri)$/.test(strumento.nome)) return;
        var c = $('t-' + strumento.nome).querySelector('[data-zone]'), k = JSON.stringify(l.map(function (z) { return [z.id, z.nome]; })); c.hidden = !l.length;
        if (c.dataset.k !== k) {
            c.dataset.k = k; c.replaceChildren(); scelte(c, [['', 'Tutto']].concat(l.map(function (z) { return [z.id, z.nome]; })), zona || '', scegliZona); c.appendChild(bottone('+ Nuova', function () { apriMaschera(null); }, '')).className = '';
        }
        premi(c, zona || ''); c.querySelectorAll('[data-v]').forEach(function (b) { var z = l.find(function (x) { return x.id === b.dataset.v; }); b.classList.toggle('usato', B.Colore.serve(z ? z.reg : s.reg)); });
    }
    function scegliZona(id) {
        zona = id || null; if (strumento.nome === 'filtri') anteprime(); else apriVoce(voce === 'vignetta' ? 'lum' : voce);
        var z = zonaScelta(), l = B.modo === 'livelli' ? B.scelto() : null; clearTimeout(tLampo); T.velo = null;
        if (z) { T.velo = function (x, k, ox, oy) { B.mettiZona(x, z, l, k, ox, oy); }; tLampo = setTimeout(function () { if (!ma) { T.velo = null; T.ridisegna(); } }, 700); }      /* si vede per un attimo dov'e' */
        T.ridisegna();
    }
    d.querySelectorAll('[data-maschera]').forEach(function (b) { b.addEventListener('click', function () { if (strumento) apriMaschera(zonaScelta()); }); });
    function apriMaschera(z) {
        var s = intero(), l = B.modo === 'livelli' ? s : null; if (!s || ma) return;
        if (l && l.tipo === 'testo') { avviso('Nei livelli di testo le maschere non ci sono'); return; } if (l && !l.vis) { avviso('Il livello è nascosto'); return; }
        if (!z && s.zone && s.zone.length >= B.ZONE) { avviso('Ci sono già ' + B.ZONE + ' maschere: eliminane una'); return; }
        clearTimeout(tLampo); T.cornice = null; ma = { l: l, z: z, id: z && z.id, nuova: !z, cosa: z ? 'gia' : '', tipo: '', fatti: {}, occupata: false };
        MK.inizia(l, z); MK.modo = z ? 'pennello' : 'tocchi'; MK.recupera = true; B.nascosta = z && z.id;
        $('t-' + strumento.nome).hidden = true; $('t-maschera').hidden = false; ma.passo = apriPasso(function () { chiudiMaschera(); }); abbassa(false);
        T.velo = MK.velo; premi($('kCosa'), ''); premi($('kTipo'), ''); $('kSfuma').value = z ? z.sf : 0; $('kSfumaV').textContent = $('kSfuma').value;
        statoMaschera(z ? '' : 'Scegli cosa selezionare'); pannelloMaschera(); aggiorna();
    }
    function chiudiMaschera() {
        var q = ma, s = intero(), z; if (!q) return; ma = null; B.Sfondo.ferma(); B.nascosta = null; T.lascia(); T.pennello = null; $('t-maschera').hidden = true;
        if (tieni && s && !MK.vuota()) {
            z = q.nuova ? { id: B.nuovoId(), nome: nomeZona(s, q.cosa), masc: null, inv: q.cosa === 'sfondo', sf: 0, reg: null } : (s.zone || []).find(function (x) { return x.id === q.id; });
            MK.fine(z || null); if (z && q.nuova) s.zone = (s.zone || []).concat(z); if (z) zona = z.id;
        } else MK.fine(null);
        if (!strumento) return; $('t-' + strumento.nome).hidden = false; abbassa(false); if (strumento.nome === 'filtri') anteprime(); else apriVoce(voce === 'vignetta' && !COL.valore((soggetto() || {}).reg, 'vq') ? 'lum' : voce);
    }
    function nomeZona(s, cosa) { var n = t(cosa === 'sfondo' ? 'Sfondo' : cosa === 'oggetto' ? 'Oggetto' : 'Soggetto'), i = 1, v = n; while ((s.zone || []).some(function (z) { return z.nome === v; })) v = n + ' ' + ++i; return v; }
    /* col pannello abbassato quello che succede si legge sopra l'immagine */
    function pillola() { var s = $('kStato').textContent, b = $('kPillola'), v = !ma || !s || !ma.detto || !$('t-maschera').classList.contains('giu'); b.hidden = v; if (!v) b.textContent = s; }
    /* parte = avanzamento da 0 a 1, null = in corso, niente = fermo; errore = da mostrare anche col pannello abbassato */
    function statoMaschera(s, parte, errore) { if (ma) ma.detto = parte !== undefined || errore; metteStato(s, parte); pillola(); }
    function metteStato(s, parte) { $('kStato').textContent = s; $('kStato').hidden = !s; var b = $('kBarra'); b.hidden = parte === undefined; if (parte == null) b.removeAttribute('value'); else b.value = parte; }
    /* mostra solo i comandi che servono in quel momento */
    function pannelloMaschera() {
        if (!ma) return; var o = ma.occupata, vuota = MK.vuota(), correggi = ma.cosa === 'oggetto' || !vuota;
        $('kCosa').hidden = !ma.nuova; $('kTipo').hidden = !ma.nuova || !/^(soggetto|sfondo)$/.test(ma.cosa); $('kCorreggi').hidden = !correggi; $('kBordo').hidden = vuota; $('kPunta').hidden = !correggi || MK.modo !== 'pennello'; $('kElimina').hidden = ma.nuova; $('kMigliora').hidden = !MK.migliorabile(); $('kInverti').hidden = vuota; $('kInverti').setAttribute('aria-pressed', MK.invertita());
        premi($('kModo'), MK.modo); premi($('kVerso'), MK.recupera ? 'si' : 'no'); T.pennello = correggi && !o ? 'Maschera' : null; T.fermo = !T.pennello;
        $('t-maschera').querySelectorAll('.op button').forEach(function (b) { b.disabled = o; }); $('t-maschera').querySelector('[data-si]').disabled = o || vuota;
    }
    function erroreMaschera(e) {
        if (!/^(niente|grande|peggio)$/.test(e.tipo)) console.error(e); statoMaschera(e.tipo === 'rete' ? 'Scaricamento non riuscito: controlla la connessione e riprova' : e.tipo === 'niente' ? 'Qui non ho trovato nessun oggetto' : e.tipo === 'grande' ? 'L\'oggetto occupa già quasi tutta l\'immagine: da vicino non cambia' : e.tipo === 'peggio' ? 'Non sono riuscito a migliorarla: la selezione resta com\'era' : 'Su questo dispositivo non è riuscito: forse la memoria non basta', undefined, true);
    }
    /* i file ci sono gia': si prepara prima del primo tocco, senza farlo vedere. Un errore qui si ripresenta, e si mostra, col tocco */
    function scalda(q) { if (ma === q) MK.prepara(function () {}).catch(function () {}); }
    var DATOCCARE = 'Tocca un oggetto, oppure passaci sopra il dito';
    scelte($('kCosa'), [['soggetto', 'Soggetto'], ['sfondo', 'Sfondo'], ['oggetto', 'Oggetto']], '', async function (v) {
        var q = ma, prima = q.cosa; if (!q || prima === v) return; q.cosa = v;
        if (v === 'oggetto') {
            MK.modo = 'tocchi'; MK.recupera = true; MK.base(null); statoMaschera(DATOCCARE); pannelloMaschera(); aggiorna();
            var p = await MK.pronto(); if (p) scalda(q); if (ma === q && q.cosa === v && !q.occupata && MK.vuota() && !p) statoMaschera('Tocca un oggetto. La prima volta si scaricano circa 45 MB, meglio con il Wi-Fi.');
            return;
        }
        MK.modo = 'pennello'; if (q.fatti[q.tipo]) metteSoggetto(q); else { MK.base(null); statoMaschera('Scegli che soggetto cercare'); avvisaPeso(q); }
        pannelloMaschera(); aggiorna();
    });
    async function avvisaPeso(q) { var p = await Promise.all(B.Sfondo.SCELTE.map(function (x) { return B.Sfondo.pronto(x[0]); })); if (ma === q && !q.occupata && MK.vuota() && q.cosa !== 'oggetto' && p.indexOf(false) >= 0) statoMaschera('Scegli che soggetto cercare. La prima volta si scaricano fino a 60 MB, meglio con il Wi-Fi.'); }
    function metteSoggetto(q) {
        var c = q.fatti[q.tipo]; if (q.cosa === 'sfondo') { var n = B.canvas(c.width, c.height), x = n.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n.width, n.height); x.globalCompositeOperation = 'destination-out'; x.drawImage(c, 0, 0); c = n; }
        MK.base(c); statoMaschera('');
    }
    scelte($('kTipo'), B.Sfondo.SCELTE, '', async function (v) {
        var q = ma; if (!q) return; q.tipo = v; if (q.fatti[v]) { metteSoggetto(q); pannelloMaschera(); aggiorna(); return; }
        q.occupata = true; statoMaschera('Preparo…', null); pannelloMaschera();
        try {
            var f = MK.foto(), r = await B.Sfondo.cerca(v, { bmp: f, w: f.width, h: f.height }, function (p) { if (ma === q) { if (p === null) statoMaschera('Cerco il soggetto…', null); else statoMaschera('Download del modello AI in locale… ' + Math.round(p * 100) + '%', p); } });
            if (ma !== q) return; if (r) { statoMaschera('Rifinisco i bordi…', null); r = await MK.rifinisci(r); if (ma !== q) return; q.fatti[v] = r; metteSoggetto(q); }
            else { MK.base(null); statoMaschera('Non ho trovato nessun soggetto'); }
        } catch (e) { if (ma !== q || e.tipo === 'fermato') return; q.tipo = ''; premi($('kTipo'), ''); MK.base(null); erroreMaschera(e); }
        q.occupata = false; pannelloMaschera(); aggiorna();
    });
    /* tocco su un oggetto: messaggi mentre si calcola. Intanto si puo' ingrandire e scorrere, non toccare altro */
    MK.suTocco = async function (fai) {
        var q = ma; q.occupata = true; statoMaschera('Cerco l\'oggetto…', null); pannelloMaschera(); aggiorna();
        try { await fai(function (p) { if (ma === q) { if (p === null) statoMaschera('Preparo l\'immagine…', null); else statoMaschera('Download del modello AI in locale… ' + Math.round(p * 100) + '%', p); } }); if (ma === q) statoMaschera(''); }
        catch (e) { if (ma === q && e.tipo !== 'fermato') erroreMaschera(e); }
        if (ma === q) q.occupata = false;
    };
    $('kMigliora').addEventListener('click', function () { MK.migliora(); });
    $('kInverti').addEventListener('click', function () { MK.inverti(); });
    MK.suCambio = function () { if (ma) { pannelloMaschera(); aggiorna(); } };
    scelte($('kModo'), [['tocchi', 'Tocchi'], ['pennello', 'Pennello']], 'tocchi', async function (v) {
        var q = ma; MK.modo = v; if (v === 'pennello') statoMaschera(''); pannelloMaschera(); T.ridisegna(); if (v !== 'tocchi') return;
        statoMaschera(DATOCCARE); var p = await MK.pronto(); if (p) scalda(q); if (ma === q && !p && !q.occupata && MK.modo === 'tocchi') statoMaschera('Tocca un oggetto. La prima volta si scaricano circa 45 MB, meglio con il Wi-Fi.');
    });
    scelte($('kVerso'), [['si', 'Aggiungi'], ['no', 'Togli']], 'si', function (v) { MK.recupera = v === 'si'; });
    $('kSfuma').addEventListener('input', function () { $('kSfumaV').textContent = this.value; MK.sfuma(+this.value); T.ridisegna(); });
    $('kElimina').addEventListener('click', function () { var q = ma, s = intero(); if (!q || !s) return; chiudiPasso(q.passo); s.zone = (s.zone || []).filter(function (z) { return z.id !== q.id; }); if (!s.zone.length) s.zone = null; scegliZona(null); aggiorna(); });

    /* tenendo premuta l'immagine si vede com'era prima di aprire lo strumento */
    var adesso = null;
    T.suLungo = function (mostra) {
        if (mostra) { if (!strumento || !/^(modifica|filtri|fusione|sfondo)$/.test(strumento.nome) || B.Sfondo.occupato()) return false; adesso = B.stato(); B.rimetti(strumento.prima); }
        else { if (!adesso) return false; var x = B.sel; B.rimetti(adesso); B.sel = x; adesso = null; }
        T.nascondi = mostra; $('prima').hidden = !mostra; T.ridisegna(); return true;
    };

    /* Filtri: anteprime fatte con la foto su cui si lavora */
    d.querySelectorAll('[data-filtri]').forEach(function (b) {
        b.addEventListener('click', async function () {
            if (!B.Colore.funziona()) { avviso('Su questo dispositivo le regolazioni di colore non sono disponibili', 5000); return; }
            if (!(B.modo === 'livelli' ? bersaglio() : B.doc)) return; apriStrumento('filtri'); anteprime(); $('filtri').scrollLeft = 0;
        });
    });
    function anteprime() {
        var s = soggetto(), D = B.doc, l = B.modo === 'livelli' ? intero() : null, z = !!zonaScelta(), p = l ? B.resa(Object.assign({}, l, { id: '-', reg: z ? l.reg : null, zone: null }), false) : null, W = p ? p.width : D.w, H = p ? p.height : D.h, k = 150 / Math.min(W, H, 150 * Math.max(W, H) / 400), c = B.canvas(W * k, H * k), x = c.getContext('2d');
        x.imageSmoothingQuality = 'high'; if (p) x.drawImage(p, 0, 0, c.width, c.height); else B.disegna(x, c.width / D.w, 0, 0);
        if (!p && z && B.Colore.serve(D.reg)) c = B.Colore.applica(c, D.reg);
        $('filtri').replaceChildren.apply($('filtri'), B.Colore.FILTRI.map(function (f) {
            var b = nodo('button'), r = B.Colore.pulisci(Object.assign({}, s.reg, { fil: f[0], fi: 50 })); b.dataset.v = f[0];
            b.append(B.Colore.serve(r) ? B.Colore.applica(c, r) : copiaDi(c), nodo('span', '', f[1])); b.addEventListener('click', function () { var s = soggetto(); if (!s) return; s.reg = B.Colore.metti(B.Colore.metti(s.reg, 'fil', f[0]), 'fi', 50); aggiorna(); }); return b;
        }));
        aggiorna();
    }
    function copiaDi(c) { var o = B.canvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; }
    $('fInt').addEventListener('input', function () { var s = soggetto(); if (!s) return; s.reg = B.Colore.metti(s.reg, 'fi', +this.value); $('fIntV').textContent = this.value; T.ridisegna(); });
    function mostraFiltri() { var s = soggetto(), f = s && s.reg && s.reg.fil || ''; premi($('filtri'), f); $('fInt').disabled = !f; $('fInt').value = B.Colore.valore(s && s.reg, 'fi'); $('fIntV').textContent = $('fInt').value; }

    /* Gomma */
    scelte($('gModo'), [['no', 'Cancella'], ['si', 'Ripristina']], 'no', function (v) { B.Gomma.recupera = v === 'si'; });
    /* cursori della punta: mentre si regolano, l'anteprima al centro mostra grandezza e durezza vere */
    var tProva = 0;
    function punta(chi, l) {
        l.forEach(function (x) {
            var i = $(x[0]), P = B[chi]; i.value = P[x[1]]; $(x[0] + 'V').textContent = i.value;
            i.addEventListener('input', function () { P[x[1]] = +i.value; $(x[0] + 'V').textContent = i.value; clearTimeout(tProva); T.prova = true; T.ridisegna(); });
            i.addEventListener('change', function () { clearTimeout(tProva); tProva = setTimeout(function () { T.prova = false; T.ridisegna(); }, 900); });
        });
    }
    punta('Gomma', [['gGrande', 'grande'], ['gMorbida', 'morbida']]); punta('Maschera', [['kGrande', 'largo']]);
    $('gTutto').addEventListener('click', function () { B.Gomma.tutto(); aggiorna(); });
    $('sGomma').addEventListener('click', async function () {
        var l = bersaglio(); if (!l) return; if (!l.vis) { avviso('Il livello è nascosto'); return; }
        await conAttesa('Preparo la gomma…', async function () { B.Gomma.inizia(l); }, 'La gomma non si è aperta: memoria insufficiente.');
        if (!B.Gomma.attiva) return; T.pennello = 'Gomma'; apriStrumento('gomma');
    });

    /* Elimina sfondo: niente parte finche' non si sceglie cosa cercare, perche' la prima volta c'e' da scaricare */
    var sfondo = null;                   /* { id, img, masc, fatti, ora, inv } del livello su cui si lavora; masc = maschera che aveva gia'; fatti = maschere gia' trovate, per scelta; ora = scelta mostrata; inv = si tiene lo sfondo */
    function statoSfondo(s, parte) { $('fStato').textContent = s; $('fStato').hidden = !s; var b = $('fBarra'); b.hidden = parte === undefined; if (parte == null) b.removeAttribute('value'); else b.value = parte; }
    function siSfondo(v) { $('t-sfondo').querySelector('[data-si]').disabled = !v; $('fInverti').disabled = !v; $('fScelte').querySelectorAll('button').forEach(function (b) { b.disabled = !v; }); }
    /* mette sul livello il risultato della scelta attuale, diritto o invertito */
    function metteSfondo(q) {
        var f = q.fatti[q.ora], l = B.livello(q.id); if (f && q.inv && !f.no) f.no = B.Sfondo.inverti(f.si, q.masc);
        if (l) l.masc = f ? (q.inv ? f.no : f.si) : q.masc; $('fInverti').hidden = !f; $('fInverti').setAttribute('aria-pressed', q.inv);
    }
    $('fInverti').addEventListener('click', function () { if (!sfondo) return; sfondo.inv = !sfondo.inv; metteSfondo(sfondo); aggiorna(); });
    scelte($('fScelte'), B.Sfondo.SCELTE, '', async function (v) {
        var q = sfondo, m; if (!q) return; statoSfondo('Preparo…', null); siSfondo(false);
        try {
            if (!(v in q.fatti)) m = await B.Sfondo.trova(v, q.img, q.masc, function (p) { if (sfondo === q) { if (p === null) statoSfondo('Cerco il soggetto…', null); else statoSfondo('Download del modello AI in locale… ' + Math.round(p * 100) + '%', p); } });
            if (sfondo !== q) return; if (!(v in q.fatti)) q.fatti[v] = m ? { si: m } : null; q.ora = v; metteSfondo(q); statoSfondo(q.fatti[v] ? '' : 'Non ho trovato nessun soggetto');
        } catch (e) {
            if (sfondo !== q || e.tipo === 'fermato') return; console.error(e); q.ora = ''; metteSfondo(q); premi($('fScelte'), '');
            statoSfondo(e.tipo === 'rete' ? 'Scaricamento non riuscito: controlla la connessione e riprova' : 'Su questo dispositivo non è riuscito: forse la memoria non basta');
        }
        siSfondo(true); aggiorna();
    });
    $('sSfondo').addEventListener('click', async function () {
        var l = bersaglio(); if (!l) return; if (!l.vis) { avviso('Il livello è nascosto'); return; } if (l.tipo !== 'foto') { avviso('Questo livello non ha uno sfondo da togliere'); return; }
        apriStrumento('sfondo'); var q = sfondo = { id: l.id, img: l.img, masc: l.masc, fatti: {}, ora: '', inv: false }; metteSfondo(q); premi($('fScelte'), ''); siSfondo(true); statoSfondo('Scegli cosa tenere');
        var p = await Promise.all(B.Sfondo.SCELTE.map(function (x) { return B.Sfondo.pronto(x[0]); }));
        if (sfondo === q && !B.Sfondo.occupato() && !Object.keys(q.fatti).length && p.indexOf(false) >= 0) statoSfondo('Scegli cosa tenere. La prima volta si scaricano fino a 60 MB, meglio con il Wi-Fi.');
    });

    /* Disegna */
    var FORME = [['pennello', 'Pennello'], ['linea', 'Linea'], ['freccia', 'Freccia'], ['rettangolo', 'Rettangolo'], ['cerchio', 'Cerchio'], ['triangolo', 'Triangolo'], ['stella', 'Stella'], ['cuore', 'Cuore']];
    /* i valori sono del segno scelto e di quelli che si faranno dopo; quando se ne sceglie uno il pannello prende i suoi */
    var DIS = B.Disegno; DIS.nome = function (f) { return f === 'pennello' ? t('Disegno') : t(FORME.find(function (x) { return x[0] === f; })[1]); };
    function valore(k, v, dato, finito) { DIS[k] = v; if (DIS.mio()) { DIS.cambia(dato, finito); if (finito) aggiorna(); } }
    scelte($('dForma'), FORME, 'pennello', function (v) {
        var l = DIS.mio(); if (l && (v === 'pennello') !== (l.dis.f === 'pennello')) DIS.lasciaScelta();       /* un tratto a mano libera non diventa una stella, e viceversa: se ne comincia uno nuovo */
        valore('forma', v, { f: v }, true); aggiorna();
    });
    scelte($('dPieno'), [['no', 'Contorno'], ['si', 'Pieno']], 'no', function (v) { valore('pieno', v === 'si', { pi: v === 'si' }, true); });
    var dNuovo = nodo('button', '', '+ Nuovo'); dNuovo.addEventListener('click', function () { DIS.lasciaScelta(); aggiorna(); }); $('dPieno').prepend(dNuovo);
    campioni($('dColore'), DIS.colore, function (c, finito) { valore('colore', c, { col: c }, finito); }, true);
    [['dGrande', 'grande', function (v) { return { r: v / 2 / T.vista.z }; }], ['dMorbida', 'morbida', function (v) { return { mor: v }; }], ['dForza', 'forza', function (v) { return { op: v / 100 }; }]].forEach(function (x) {
        var i = $(x[0]); function scrivi() { $(x[0] + 'V').textContent = i.value; }
        i.addEventListener('input', function () { scrivi(); clearTimeout(tProva); T.prova = !DIS.mio(); valore(x[1], +i.value, x[2](+i.value), false); T.ridisegna(); });
        i.addEventListener('change', function () { if (DIS.mio()) { valore(x[1], +i.value, x[2](+i.value), true); return; } clearTimeout(tProva); tProva = setTimeout(function () { T.prova = false; T.ridisegna(); }, 900); });
    });
    $('dGiro').addEventListener('input', function () { $('dGiroV').textContent = this.value + '°'; DIS.cambia({ rot: this.value * Math.PI / 180 }, false); });
    $('dGiro').addEventListener('change', function () { DIS.cambia({ rot: this.value * Math.PI / 180 }, true); aggiorna(); });
    function mostraDisegno() {
        var l = DIS.mio(), o = l && l.dis, chiusa;
        if (l) { DIS.forma = o.f; DIS.pieno = o.pi; DIS.colore = o.col; if (o.f === 'pennello') DIS.morbida = o.mor; DIS.grande = Math.min(160, Math.max(2, Math.round(o.r * 2 * T.vista.z))); DIS.forza = Math.max(5, Math.round(l.op * 100)); $('dGiro').value = Math.round(l.rot * 180 / Math.PI); $('dGiroV').textContent = $('dGiro').value + '°'; }
        chiusa = DIS.CHIUSE.indexOf(DIS.forma) >= 0; premi($('dForma'), DIS.forma); premi($('dPieno'), DIS.pieno ? 'si' : 'no');
        dNuovo.hidden = !l; $('dPieno').hidden = !l && !chiusa; $('dPieno').querySelectorAll('[data-v]').forEach(function (b) { b.hidden = !chiusa; });
        premi($('dColore'), COLORI.some(function (x) { return x[0] === DIS.colore; }) ? DIS.colore : 'altro'); $('dColore').querySelector('input').value = DIS.colore;
        [['dGrande', 'grande'], ['dMorbida', 'morbida'], ['dForza', 'forza']].forEach(function (x) { $(x[0]).value = DIS[x[1]]; $(x[0] + 'V').textContent = DIS[x[1]]; });
        $('dMorbida').disabled = DIS.forma !== 'pennello'; $('dRuota').hidden = !l;
    }
    d.querySelectorAll('[data-disegna]').forEach(function (b) {
        b.addEventListener('click', function () {        /* se e' scelto un disegno si riapre quello, se no se ne comincia uno nuovo */
            apriStrumento('disegna'); B.modo = 'livelli'; DIS.inizia(); T.pennello = 'Disegno'; zoneDisegno(); aggiorna();
            var on = $('dForma').querySelector('[aria-pressed="true"]'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
        });
    });

    /* Disegna solo dentro una maschera: tutte quelle del progetto, in Globale e nei livelli */
    function zoneDisegno() {
        var c = $('dZona'), D = B.doc, l = (D.zone || []).map(function (z) { return { z: z, l: null, nome: z.nome }; }); D.livelli.forEach(function (q) { if (q.vis) (q.zone || []).forEach(function (z) { l.push({ z: z, l: q, nome: z.nome + ' · ' + q.nome }); }); });
        c.hidden = !l.length; c.replaceChildren(); scelte(c, [['', 'Ovunque']].concat(l.map(function (x, i) { return [i, x.nome]; })), '', function (v) {
            var x = l[v], f = null; if (x) { f = B.Disegno.foglio(); B.mettiZona(f.getContext('2d'), x.z, x.l, f.width / D.w, 0, 0); } B.Disegno.dentro(f); aggiorna();
        });
        c.querySelectorAll('button').forEach(function (b, i) { if (i) b.classList.add('mio'); });
    }

    /* Testo, con il fumetto come una delle sue schede */
    function chiediScritta(valore, fatta) {
        finestra('Testo', function (c, chiudi) {
            var l = nodo('label', 'campo', 'Scrivi il testo'), i = nodo('textarea'), r = nodo('div', 'due'); i.maxLength = 500; i.value = valore; l.appendChild(i);
            r.append(bottone('Annulla', chiudi), bottone('OK', function () { var v = i.value.replace(/\s+$/, ''); if (!v.trim()) return; chiudi(); fatta(v); }, 'pieno')); c.append(l, r); setTimeout(function () { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 60);
        });
    }
    function nomeTesto(v) { return v.replace(/\s+/g, ' ').trim().slice(0, 24); }
    function apriTesto() {
        var s = B.modo === 'livelli' ? B.scelto() : null;
        if (s && s.txt) { B.Testo.carica(s.txt).then(function () { if (B.scelto() === s && !strumento) { apriStrumento('testo'); schedaTesto(scheda); } }); return; }
        chiediScritta('', async function (v) {
            var D = B.doc, o = B.Testo.nuovo(v); await B.Testo.carica(o); if (B.doc !== D || strumento) return;
            apriStrumento('testo'); var l = B.Testo.crea(o, nomeTesto(v)); B.modo = 'livelli'; D.livelli.push(l); B.sel = l.id; schedaTesto('carattere'); aggiorna();
        });
    }
    d.querySelectorAll('[data-testo]').forEach(function (b) { b.addEventListener('click', apriTesto); });
    var scheda = 'carattere', giroTesto = 0;
    scelte($('xSchede'), [['testo', 'Testo'], ['carattere', 'Carattere'], ['colore', 'Colore'], ['contorno', 'Contorno'], ['ombra', 'Ombra'], ['forma', 'Fumetto']], scheda, schedaTesto);
    function cambiaTesto(x) {            /* i dati cambiano subito, l'immagine si rifa' una volta per fotogramma */
        var l = B.scelto(); if (!l || !l.txt) return; cambiaTesto.x = Object.assign(cambiaTesto.x || {}, x);
        if (!giroTesto) giroTesto = requestAnimationFrame(function () { giroTesto = 0; var y = cambiaTesto.x, l = B.scelto(); cambiaTesto.x = null; if (l && l.txt && strumento && strumento.nome === 'testo') { B.Testo.rifai(l, y); T.ridisegna(); } });
    }
    function cursore(nome, k, a, z, unita) {
        var l = nodo('label', 'cu'), i = nodo('input'), v = nodo('b'); i.type = 'range'; i.min = a; i.max = z; i.value = B.scelto().txt[k]; v.textContent = i.value + (unita || '');
        i.addEventListener('input', function () { var o = {}; o[k] = +i.value; v.textContent = i.value + (unita || ''); cambiaTesto(o); }); l.append(nodo('span', '', nome), i, v); return l;
    }
    function schedaTesto(v) {
        var l = B.scelto(); if (!l || !l.txt) return; scheda = v; premi($('xSchede'), v); var on = $('xSchede').querySelector('[aria-pressed="true"]'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' }); var a = $('xArea'), o = l.txt; a.replaceChildren();
        function colori(k) { var c = nodo('div', 'campioni'); campioni(c, o[k], function (x) { var y = {}; y[k] = x; cambiaTesto(y); }, true); a.appendChild(c); }
        if (v === 'testo') {
            a.appendChild(bottone('Cambia il testo', function () { chiediScritta(B.scelto().txt.t, async function (n) { var l = B.scelto(); if (!l || !l.txt) return; if (l.nome === nomeTesto(l.txt.t)) l.nome = nomeTesto(n); await B.Testo.carica(Object.assign({}, l.txt, { t: n })); cambiaTesto({ t: n }); }); }));
            a.appendChild(scelte(nodo('div', 'chips'), [['left', 'A sinistra'], ['center', 'Al centro'], ['right', 'A destra']], o.al, function (x) { cambiaTesto({ al: x }); }));
        } else if (v === 'carattere') {
            var c = scelte(nodo('div', 'chips'), B.Testo.CARATTERI.map(function (x) { return [x[0], x[0]]; }), o.f, async function (x) { await B.Testo.carica(Object.assign({}, o, { f: x })); cambiaTesto({ f: x }); });
            c.querySelectorAll('button').forEach(function (b, i) { var x = B.Testo.CARATTERI[i]; b.classList.add('mio'); if (i) b.style.fontFamily = '"' + x[1] + '"'; b.style.fontWeight = x[2]; b.style.fontSize = '1.05rem'; }); a.appendChild(c); on = c.querySelector('[aria-pressed="true"]'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
        } else if (v === 'colore') colori('col');
        else if (v === 'contorno') { a.appendChild(cursore('Spessore', 'bs', 0, 100)); colori('bc'); }
        else if (v === 'ombra') a.appendChild(cursore('Ombra', 'om', 0, 100));
        else {
            a.appendChild(scelte(nodo('div', 'chips'), B.Testo.FORME, o.fu, async function (x) {
                var y = { fu: x }, a = B.Testo.aspetto(o, x); if (a) { await B.Testo.carica(Object.assign({}, o, a)); if (B.scelto() !== l || !strumento) return; Object.assign(y, a); }
                else if (o.fu === 'no' && x !== 'no' && o.col === o.fc) y.fc = o.col === '#ffffff' ? '#101418' : '#ffffff'; cambiaTesto(y); requestAnimationFrame(function () { schedaTesto('forma'); });
            }));
            if (o.fu !== 'no') colori('fc'); if (/^(fumetto|pensiero|urlo)$/.test(o.fu)) a.append(cursore('Direzione', 'pa', 0, 360, '°'), cursore('Punta', 'pl', 0, 100));
        }
    }

    /* Colore: solo per i livelli vuoti o colorati. Mentre si sceglie, l'immagine si rifa' una volta per fotogramma */
    function apriColore(l, nuovo) {      /* nuovo = livello appena creato, che con la X sparisce */
        apriStrumento('colore'); if (nuovo) metti(l); var giro = 0, scelto, prov = null;
        campioni($('cColori'), l.col, function (c) {
            scelto = c; if (!giro) giro = requestAnimationFrame(function () {
                giro = 0; var q = B.livello(l.id); if (!q || !strumento || strumento.nome !== 'colore' || scelto === q.col) return;
                B.colora(q, scelto); if (prov) B.scordaImmagine(prov); prov = q.img; T.ridisegna();
            });
        });
        aggiorna();
    }
    $('sColore').addEventListener('click', function () { var l = B.scelto(); if (l && l.tipo === 'colore') apriColore(l); });

    /* Fusione */
    scelte($('fusioni'), B.FUSIONI, '', function (v) { var s = B.scelto(); if (s) { s.fus = v; aggiorna(); } });
    $('sFusione').addEventListener('click', function () {
        var s = bersaglio(); if (!s) return; apriStrumento('fusione'); premi($('fusioni'), s.fus);
        var b = $('fusioni').querySelector('[aria-pressed="true"]'); if (b) b.scrollIntoView({ inline: 'center', block: 'nearest' });
    });

    /* Ritaglia: in Globale taglia la tela, in Livelli solo il livello scelto. Non si perde niente: riaprendo Ritaglia
       il livello si puo' riallargare, e i livelli usciti dalla tela si possono riportare dentro */
    var PROP = [['0', 'Libero'], ['o', 'Originale'], ['1', '1:1'], ['0.8', '4:5'], ['0.75', '3:4'], [String(2 / 3), '2:3'], ['0.5625', '9:16'], ['1.25', '5:4'], [String(4 / 3), '4:3'], ['1.5', '3:2'], [String(16 / 9), '16:9']];
    scelte($('prop'), PROP, '0', function (v) { T.proporzione(v === 'o' ? v : +v); });
    d.querySelectorAll('[data-ritaglia]').forEach(function (b) {
        b.addEventListener('click', function () {
            var l = null; if (B.modo === 'livelli') { l = bersaglio(); if (!l) return; if (!l.vis) { avviso('Il livello è nascosto'); return; } }
            apriStrumento('ritaglia'); premi($('prop'), '0'); $('prop').scrollLeft = 0; T.iniziaRitaglio(l); iniziaGiro();
        });
    });
    function conZone(D) { return D.livelli.concat(D.zone || []); }       /* tutto cio' che ha un posto sulla tela: livelli e maschere di Globale */
    function ritaglia() {
        var c = T.ritaglio, D = B.doc; if (!c) return; var l = c.l;
        var x = Math.round(c.x), y = Math.round(c.y), W = Math.max(1, Math.min(c.W - x, Math.round(c.w))), H = Math.max(1, Math.min(c.H - y, Math.round(c.h)));
        if (l) { var m = T.inTela(x + W / 2, y + H / 2); l.x = m.x; l.y = m.y; l.px = x; l.py = y; l.w = W; l.h = H; return; }       /* la parte che resta non si sposta */
        conZone(D).forEach(function (q) { q.x -= x; q.y -= y; }); D.w = W; D.h = H;
    }
    /* Rotazione, dentro Ritaglia: gradi in piu' oltre ai quarti di giro. In Globale girano attorno al centro tutti i livelli e le maschere, partendo
       sempre da com'erano (giro.basi), in Livelli solo il livello che si ritaglia (giro.quarto = quarti di giro che ha gia') */
    var giro = null;
    function scriviGiro() { var i = $('rGiro'); i.value = giro.v; $('rGiroV').textContent = String(+i.value).replace('.', B.sep).replace('-', '−') + '°'; }
    function iniziaGiro() {
        var c = T.ritaglio, l = c.l; giro = { v: 0 }; $('rGiro').disabled = !!(l && l.blocc);
        if (l) { giro.quarto = Math.round(l.rot / (Math.PI / 2)) * Math.PI / 2; giro.v = Math.round((l.rot - giro.quarto) * 1800 / Math.PI) / 10; } else ricorda();
        scriviGiro();
    }
    function ricorda() { giro.basi = conZone(B.doc).map(function (o) { return { o: o, x: o.x, y: o.y, rot: o.rot }; }); }
    function storci(v) {
        var c = T.ritaglio, D = B.doc, a = v * Math.PI / 180, co = Math.cos(a), se = Math.sin(a); giro.v = v; if (c.l) { c.l.rot = giraDi(giro.quarto + a); return; }
        giro.basi.forEach(function (b) { var x = b.x - D.w / 2, y = b.y - D.h / 2; b.o.x = v ? D.w / 2 + x * co - y * se : b.x; b.o.y = v ? D.h / 2 + x * se + y * co : b.y; b.o.rot = v ? giraDi(b.rot + a) : b.rot; });
    }
    $('rGiro').addEventListener('input', function () { var c = T.ritaglio; if (!c || !giro) return; storci(+this.value); scriviGiro(); if (!c.l) T.storta(giro.v * Math.PI / 180); T.ridisegna(); });

    /* ruota e specchia, dentro Ritaglia: tutta l'immagine, o il livello che si ritaglia. Il riquadro segue l'immagine */
    function gira(id, mossa, tutta, uno) {
        $(id).addEventListener('click', function () {
            var c = T.ritaglio, D = B.doc; if (!c) return;
            if (c.l && c.l.blocc) { avviso('Il livello è bloccato: sbloccalo dal pannello Livelli'); return; }
            var v = giro.v; if (!c.l) storci(0);            /* si gira l'immagine diritta, poi la si inclina di nuovo */
            if (c.l) uno(c.l); else { conZone(D).forEach(function (l) { tutta(l, D); }); if (mossa === 'gira') { var a = D.w; D.w = D.h; D.h = a; } T.giraRitaglio(mossa); ricorda(); storci(mossa === 'gira' ? v : -v); }
            if (c.l) iniziaGiro(); else scriviGiro();
            if (mossa === 'gira') {      /* 4:5 diventa 5:4 */
                var on = $('prop').querySelector('[aria-pressed="true"]'), v = on ? +on.dataset.v : 0, p = v && PROP.find(function (x) { return Math.abs(x[0] - 1 / v) < .001; });
                if (p) { premi($('prop'), p[0]); $('prop').querySelector('[aria-pressed="true"]').scrollIntoView({ inline: 'center', block: 'nearest' }); }
            }
            aggiorna(); T.adatta();
        });
    }
    gira('r90', 'gira', function (l, D) { var x = l.x; l.x = D.h - l.y; l.y = x; l.rot = giraDi(l.rot + Math.PI / 2); }, function (l) { l.rot = giraDi(l.rot + Math.PI / 2); });
    gira('rSpO', 'orizzontale', function (l, D) { l.x = D.w - l.x; specchia(l, true); }, function (l) { specchia(l, true); });
    gira('rSpV', 'verticale', function (l, D) { l.y = D.h - l.y; specchia(l, false); }, function (l) { specchia(l, false); });

    /* Tela: colore di fondo e misure */
    $('sTela').addEventListener('click', function () { apriStrumento('tela'); campioni($('telaColori'), B.doc.sfondo, function (c) { B.doc.sfondo = c; T.ridisegna(); }); });
    $('misure').addEventListener('click', function () {
        finestra('Misure della tela', function (c, chiudi) {
            var D = B.doc, modo = 'tutto', q = nodo('div', 'chips'), nota = nodo('p', 'testo'), r = nodo('div', 'due');
            c.appendChild(q);
            var m = caselle(c, D.w, D.h, function (k, i) { if (modo === 'tutto' && +i[k].value > 0) i[1 - k].value = Math.max(1, Math.round(k ? i[1].value * D.w / D.h : i[0].value * D.h / D.w)); });
            function spiega() { nota.textContent = modo === 'tutto' ? 'Ingrandisce o riduce tutta l\'immagine, livelli compresi.' : 'Aggiunge o toglie spazio attorno, i livelli non cambiano grandezza.'; }
            scelte(q, [['tutto', 'Tutta l\'immagine'], ['tela', 'Solo la tela']], 'tutto', function (v) { modo = v; if (v === 'tutto') { m.i[0].value = D.w; m.i[1].value = D.h; } spiega(); }); spiega();
            r.append(bottone('Annulla', chiudi), bottone('Applica', function () {
                var x = m.leggi(); if (!x) return; chiudi();
                if (modo === 'tutto') { var k = x.w / D.w; conZone(D).forEach(function (l) { l.x *= k; l.y *= x.h / D.h; l.sx *= k; l.sy *= k; }); }
                else { var a = (x.w - D.w) / 2, b = (x.h - D.h) / 2; conZone(D).forEach(function (l) { l.x += a; l.y += b; }); }
                D.w = x.w; D.h = x.h; aggiorna(); T.adatta();
            }, 'pieno'));
            c.append(nota, r);
        });
    });

    /* ---------------- pannello dei livelli ---------------- */
    var passoLivelli = null;
    $('bLivelli').addEventListener('click', function () { if (passoLivelli) chiudiLivelli(); else { $('livelli').hidden = false; this.setAttribute('aria-expanded', 'true'); elencaLivelli(); passoLivelli = apriPasso(function () { passoLivelli = null; $('livelli').hidden = true; $('bLivelli').setAttribute('aria-expanded', 'false'); }); } });
    function chiudiLivelli() { if (passoLivelli) chiudiPasso(passoLivelli); }
    /* aggiunge un livello subito sopra quello scelto, in cima se non ce n'e' uno */
    function metti(l) { var v = B.doc.livelli, i = v.indexOf(B.scelto()); v.splice(i < 0 ? v.length : i + 1, 0, l); B.modo = 'livelli'; B.sel = l.id; }
    $('lAggiungi').addEventListener('click', function () {
        finestra('Aggiungi un livello', function (c, chiudi) {
            function voce(s, fai) { c.appendChild(bottone(s, function () { chiudi(); fai(); }, 'largo')); }
            voce('Immagine', function () { $('fLivello').click(); });
            voce('Livello vuoto', function () { metti(B.livelloColore(t('Livello vuoto'), null)); fatto(); });
            voce('Livello colorato', function () { apriColore(B.livelloColore(t('Livello colorato'), '#ffffff'), true); });
        });
    });
    function nomeFusione(f) { return B.FUSIONI.find(function (x) { return x[0] === f; })[1]; }
    function elencaLivelli() {
        var L = $('lista'), s = B.scelto(), su = L.scrollTop; L.dataset.vuota = t('Nessun livello');
        L.replaceChildren.apply(L, B.doc.livelli.slice().reverse().map(function (l) {
            var r = nodo('div', 'lv' + (l.id === B.sel ? ' on' : '') + (l.vis ? '' : ' spento')), n = nodo('button', 'lv-n'), m = nodo('span', 'lv-m'), x = nodo('span'), o = nodo('button', 'lv-i'), p = nodo('button', 'lv-i lv-p');
            r.dataset.id = l.id; m.appendChild(miniatura(l)); x.append(nodo('b', 'mio', l.nome), nodo('small', '', t(nomeFusione(l.fus)) + ' · ' + Math.round(l.op * 100) + '%')); n.append(m, x); if (l.blocc) { var z = nodo('span', 'lv-b'); z.innerHTML = icona('lucchetto'); z.setAttribute('role', 'img'); z.setAttribute('aria-label', 'bloccato'); n.appendChild(z); }
            n.setAttribute('aria-pressed', l.id === B.sel); n.addEventListener('click', function () { B.sel = l.id; aggiorna(); });
            o.innerHTML = icona(l.vis ? 'occhio' : 'spento'); o.setAttribute('aria-label', l.vis ? 'Nascondi' : 'Mostra'); o.addEventListener('click', function () { l.vis = !l.vis; fatto(); });
            p.innerHTML = icona('presa'); p.setAttribute('aria-label', 'Trascina per cambiare ordine'); p.addEventListener('pointerdown', function (e) { trascina(e, r, l); });
            p.addEventListener('keydown', function (e) { var v = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0; if (v) { e.preventDefault(); sposta(l, B.doc.livelli.indexOf(l) + v); var q = L.querySelector('[data-id="' + l.id + '"] .lv-p'); if (q) q.focus(); } });
            r.append(n, o, p); return r;
        }));
        L.scrollTop = su;
        $('lRinomina').disabled = $('lDuplica').disabled = $('lBlocca').disabled = !s; $('lUnisci').disabled = !s || B.doc.livelli.indexOf(s) < 1; $('lBlocca').lastElementChild.textContent = s && s.blocc ? 'Sblocca' : 'Blocca';
    }
    var mini = new WeakMap();            /* miniature gia' fatte, per immagine e parte visibile */
    function miniatura(l) {
        var i = B.immagine(l.img), q = mini.get(i) || {}, px = l.px || 0, py = l.py || 0, n = [px, py, l.w, l.h, l.masc, JSON.stringify([l.reg, l.zone])].join(), m = q[n];
        if (!m) { var k = 92 / Math.max(l.w, l.h), f = B.resa(l, false), r = f.width / i.w; if (Object.keys(q).length > 12) q = {}; m = B.canvas(l.w * k, l.h * k); var x = m.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(f, px * r, py * r, l.w * r, l.h * r, 0, 0, m.width, m.height); q[n] = m; mini.set(i, q); }
        var c = B.canvas(m.width, m.height); c.getContext('2d').drawImage(m, 0, 0); return c;
    }
    function sposta(l, a) { var v = B.doc.livelli, da = v.indexOf(l); a = Math.max(0, Math.min(v.length - 1, a)); if (a === da) return; v.splice(da, 1); v.splice(a, 0, l); fatto(); }
    function trascina(e, riga, l) {
        if (e.button) return; e.preventDefault(); var p = e.currentTarget, y0 = e.clientY, L = $('lista'), righe = Array.from(L.children), da = righe.indexOf(riga), h = riga.offsetHeight, a = da, su0 = L.scrollTop;
        p.setPointerCapture(e.pointerId); riga.classList.add('preso');
        function muovi(ev) {
            var r = L.getBoundingClientRect(); if (ev.clientY < r.top + 24) L.scrollTop -= 8; else if (ev.clientY > r.bottom - 24) L.scrollTop += 8;
            var dy = ev.clientY - y0 + L.scrollTop - su0; a = Math.max(0, Math.min(righe.length - 1, da + Math.round(dy / h)));
            riga.style.transform = 'translateY(' + dy + 'px)';
            righe.forEach(function (q, i) { if (q !== riga) q.style.transform = i > da && i <= a ? 'translateY(' + -h + 'px)' : i < da && i >= a ? 'translateY(' + h + 'px)' : ''; });
        }
        function fine(ev) { p.removeEventListener('pointermove', muovi); p.removeEventListener('pointerup', fine); p.removeEventListener('pointercancel', fine); if (ev.type === 'pointerup' && a !== da) sposta(l, B.doc.livelli.length - 1 - a); else elencaLivelli(); }
        p.addEventListener('pointermove', muovi); p.addEventListener('pointerup', fine); p.addEventListener('pointercancel', fine);
    }
    $('lRinomina').addEventListener('click', function () { var s = B.scelto(); if (s) chiediTesto('Rinomina', s.nome, function (v) { s = B.livello(s.id); if (s) { s.nome = v; fatto(); } }); });
    $('lBlocca').addEventListener('click', function () { var s = B.scelto(); if (s) { s.blocc = !s.blocc; fatto(); } });
    $('lUnisci').addEventListener('click', async function () {
        var D = B.doc, s = B.scelto(), i = D.livelli.indexOf(s); if (i < 1) return; var g = D.livelli[i - 1];
        if (!s.vis || !g.vis) { avviso('Per unirli, i due livelli devono essere visibili'); return; }
        await conAttesa('Unisco i livelli…', async function () {
            var c = B.canvas(D.w, D.h); B.disegna(c.getContext('2d'), 1, 0, 0, true, [Object.assign({}, g, { fus: 'source-over' }), s]);
            var id = await B.nuovaImmagine(c); if (B.doc !== D) return;
            var n = B.nuovoLivello(g.nome, { img: id, w: D.w, h: D.h }, { fus: g.fus, blocc: g.blocc }); D.livelli.splice(i - 1, 2, n); B.sel = n.id;
        }, 'I livelli non sono stati uniti.');
        if (B.doc === D) fatto();
    });

    /* ---------------- salvataggio dell'immagine ---------------- */
    var opz = { tipo: 'png', q: 92, k: '1' };
    function inByte(n) { var mb = n / 1048576; return mb < 1 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (mb < 10 ? mb.toFixed(1) : String(Math.round(mb))).replace('.', B.sep) + ' MB'; }
    $('salva').addEventListener('click', function () {
        chiudiLivelli();
        var chiusa = false, tela = null, f0 = finestra('Salva', function (c, chiudi) {
            var D = B.doc, tipo = nodo('div', 'chips'), mis = nodo('div', 'chips'), ql = nodo('label', 'cu'), qi = nodo('input'), qv = nodo('b', '', opz.q), nota = nodo('p', 'testo'), r = nodo('div', 'due'), peso = nodo('p', 'testo'), pronta = null, tMisura = 0, misuro = false;
            qi.type = 'range'; qi.min = 40; qi.max = 100; qi.value = opz.q; ql.append(nodo('span', '', 'Qualità'), qi, qv); qi.addEventListener('input', function () { opz.q = +qi.value; qv.textContent = qi.value; pronta = null; misura(60); });
            function cambia() { pronta = null; ql.hidden = peso.hidden = opz.tipo !== 'jpg'; if (opz.tipo === 'jpg') { peso.textContent = 'Calcolo la dimensione…'; misura(120); } nota.textContent = opz.tipo === 'png' ? 'Mantiene le parti trasparenti e tutta la qualità.' : 'Pesa meno. Le parti trasparenti diventano bianche.'; }
            scelte(tipo, [['png', 'PNG'], ['jpg', 'JPG']], opz.tipo, function (v) { opz.tipo = v; cambia(); });
            scelte(mis, [['1', 1], ['0.5', .5], ['0.25', .25]].map(function (x) { return [x[0], Math.max(1, Math.round(D.w * x[1])) + ' × ' + Math.max(1, Math.round(D.h * x[1]))]; }), opz.k, function (v) { opz.k = v; cambia(); }); cambia();
            /* immagine finita con formato e misure scelti: si ridisegna solo se cambiano */
            function disegnata() { var n = opz.tipo + opz.k; if (!tela || tela.n !== n) { tela = null; tela = { n: n, c: B.finita(+opz.k, opz.tipo === 'jpg' ? '#ffffff' : null) }; } return tela.c; }
            async function crea() { var j = opz.tipo === 'jpg', b = await B.inBlob(disegnata(), j ? 'image/jpeg' : 'image/png', opz.q / 100); return new File([b], nomeFile(D.nome) + '.' + (j ? 'jpg' : 'png'), { type: b.type }); }
            /* dimensione del JPG: si crea davvero il file, che poi serve anche per salvare. Un calcolo alla volta: se intanto si muove il cursore, si rifa' con l'ultimo valore */
            function misura(ms) { if (!tMisura) tMisura = setTimeout(calcola, ms); }
            async function calcola() { tMisura = 0;
                if (misuro || chiusa || opz.tipo !== 'jpg') return; misuro = true; var n = opz.k + '/' + opz.q, f = null;
                try { f = await crea(); } catch (e) { console.error(e); } misuro = false; if (chiusa || opz.tipo !== 'jpg') return;
                if (n.split('/')[0] === opz.k) peso.textContent = f ? 'Dimensione del file: ' + inByte(f.size) : 'Dimensione non disponibile';
                if (n === opz.k + '/' + opz.q) pronta = f; else misura(0);
            }
            async function prepara() {
                if (!pronta) pronta = await conAttesa('Preparo l\'immagine…', crea, 'L\'immagine non è stata creata. Prova con misure più piccole.');
                return pronta;
            }
            r.append(bottone('Salva', async function () { var f = await prepara(); if (f) { scarica(f, f.name); chiudi(); avviso('Immagine salvata tra i file scaricati'); } }, 'pieno'));
            var prova = new File([''], 'a.png', { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [prova] })) r.append(bottone('Condividi', async function () {
                var f = await prepara(); if (!f) return;
                try { await navigator.share({ files: [f] }); chiudi(); } catch (e) { if (e.name === 'NotAllowedError') avviso('Immagine pronta: tocca di nuovo Condividi'); else if (e.name !== 'AbortError') avviso('Condivisione non riuscita'); }
            })); else r.style.gridTemplateColumns = '1fr';
            c.append(nodo('div', 'etichetta', 'Formato'), tipo, nota, ql, peso, nodo('div', 'etichetta', 'Misure'), mis, r, nodo('div', 'etichetta', 'Progetto con tutti i livelli'), bottone('Esporta in un file', async function () { chiudi(); await B.salva(); esportaProgetto(D.id); }, 'largo'));
        });
        f0.addEventListener('close', function () { chiusa = true; tela = null; });
    });

    /* ---------------- Setup ---------------- */
    var passoSetup = null;
    function apriSetup() { mostra('setup'); passoSetup = apriPasso(function () { passoSetup = null; mostra('progetti'); }); memoria(); $('installa').hidden = App.installata(); }
    d.querySelectorAll('[data-setup]').forEach(function (b) { b.addEventListener('click', function () { if (passoSetup) chiudiPasso(passoSetup); else apriSetup(); }); });
    async function memoria() {
        var n = 0, peso = ''; try { n = (await Db.elenco()).length; } catch (e) {}
        try { var s = await navigator.storage.estimate(), mb = s.usage / 1048576; peso = (mb < 10 ? mb.toFixed(1) : String(Math.round(mb))).replace('.', B.sep) + ' MB'; } catch (e) {}
        $('memo').textContent = 'Progetti: ' + n + (peso ? ' - spazio usato: ' + peso : '');
    }
    /* griglie: accese se non sono state spente qui */
    [['gFitta', 'fitta'], ['gTerzi', 'terzi']].forEach(function (x) {
        var i = $(x[0]), k = 'baldbrush/griglia-' + x[1]; try { T.griglie[x[1]] = localStorage.getItem(k) !== '0'; } catch (e) {} i.checked = T.griglie[x[1]];
        i.addEventListener('change', function () { T.griglie[x[1]] = i.checked; try { localStorage.setItem(k, i.checked ? '1' : '0'); } catch (e) {} });
    });
    d.querySelectorAll('#lingua button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.l === B.lingua); b.addEventListener('click', function () { B.cambiaLingua(b.dataset.l); }); });
    /* presentazione e manuale: al ritorno si riapre il Setup, come dopo il cambio di lingua. Se la pagina viene ripresa com'era, il segno non serve */
    $('tutorial').addEventListener('click', function () { try { sessionStorage.setItem('baldbrush/setup', '1'); } catch (e) {} App.vai('manualebrush.html'); });
    w.addEventListener('pageshow', function (e) { if (e.persisted) try { sessionStorage.removeItem('baldbrush/setup'); } catch (er) {} });
    $('bInstalla').addEventListener('click', async function () { $('stInstalla').textContent = await App.installa(); });

    /* ---------------- avvio ---------------- */
    d.addEventListener('contextmenu', function (e) { if (!e.target.closest('input')) e.preventDefault(); });
    /* se si passa a un'altra app si salva subito */
    d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden' && B.doc && B.daSalvare()) B.salva(); });
    /* tastiera, per chi usa l'app dal computer */
    d.addEventListener('keydown', function (e) {
        if (pagina !== 'lavoro' || e.target.closest('input, dialog')) return; var k = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); passo(e.shiftKey ? 1 : -1); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); passo(1); } else if (k === 'delete' || k === 'backspace') elimina();
    });
    T.avvia(); elenca();
    try { if (sessionStorage.getItem('baldbrush/setup')) { sessionStorage.removeItem('baldbrush/setup'); apriSetup(); } } catch (e) {}      /* dopo il cambio di lingua */
})(window, document);

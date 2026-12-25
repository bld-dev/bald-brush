/* avvia.js - avviso "Avviare <nome dell'app>?" nel Tutorial aperto dalla index del sito.
   Vale solo se l'indirizzo finisce con ?da=index (fumetto "Tutorial" della index). Aperto dal Setup dell'app non c'e' ?da=index:
   indietro torna al Setup, senza avviso.
   Si carica nella pagina del Tutorial, DOPO lo script che lo disegna, con questi dati:
       data-nome   nome dell'app nell'avviso
       data-app    pagina che avvia l'app
       data-index  index del sito
   "Si'" avvia l'app; "No", o un altro indietro, torna alla index.
   Il comando indietro si intercetta con CloseWatcher su Android, altrove con una voce in piu' nella cronologia (aggiunta al primo
   tocco sulla pagina: senza tocchi i browser non lo permettono e si torna alla index senza avviso). */
(function (w, d) {
    'use strict';
    var s = d.currentScript;
    if (w.parent !== w || new URLSearchParams(location.search).get('da') !== 'index') return;
    var NOME = s.dataset.nome, APP = new URL(s.dataset.app, location.href).href, INDEX = new URL(s.dataset.index, location.href).href;
    var spia = null, guardia = false, avviso = null, via = false, dopo = null;

    function pulito(u) { return String(u || '').split(/[?#]/)[0].replace(/index\.html$/, ''); }
    function primaIndex() {         /* true se la pagina prima di questa nella cronologia e' la index */
        var n = w.navigation;
        if (!n || !n.entries || !n.currentEntry) return pulito(d.referrer) === INDEX;
        var l = n.entries(), i = n.currentEntry.index;
        while (i > 0) { i--; if (pulito(l[i].url) !== pulito(location.href)) return pulito(l[i].url) === INDEX; }
        return false;
    }
    function arma() {
        if (spia || guardia || via || (avviso && avviso.open)) return;
        if (/Android/i.test(navigator.userAgent) && w.CloseWatcher) {
            try { spia = new w.CloseWatcher(); spia.onclose = function () { spia = null; chiedi(); }; return; } catch (e) { spia = null; }
        }
        if (history.state && history.state.avvia) { guardia = true; return; }
        d.addEventListener('click', metti, true);
    }
    function metti(e) {
        if (e.target.closest('a[href]')) return;                 /* si sta gia' lasciando la pagina */
        d.removeEventListener('click', metti, true);
        if (!guardia && !via) { guardia = true; history.pushState({ avvia: 1 }, ''); }
    }
    w.addEventListener('popstate', function () {
        if (dopo) { var u = dopo; dopo = null; location.replace(u); return; }
        if (guardia && !(history.state && history.state.avvia)) { guardia = false; chiedi(); }
    });
    /* collegamenti della pagina: prima si toglie la voce in piu', poi la nuova pagina prende il posto del Tutorial */
    w.addEventListener('click', function (e) {
        var a = guardia && e.target.closest('a[href]'); if (!a) return;
        e.preventDefault(); e.stopImmediatePropagation();
        guardia = false; via = true; dopo = a.href; history.back();
    }, true);

    function chiedi() {
        if (via) return;
        if (!avviso) {
            var en = d.documentElement.lang === 'en', st = d.createElement('style');
            /* stesso aspetto dell'avviso "Vuoi chiudere ...?" dell'app */
            st.textContent = '.avvia-app{box-sizing:border-box;width:min(86vw,340px);padding:22px 20px 18px;border-radius:18px;border:1px solid var(--g-accent);background:var(--g-box-bg,var(--panel));color:var(--g-text);' +
                'box-shadow:0 12px 40px rgba(0,0,0,.5);transition:opacity .2s}@starting-style{.avvia-app[open]{opacity:0}}' +
                '.avvia-app::backdrop{background:rgba(0,0,0,.6)}.avvia-app p{margin:0 0 18px;font-size:1.15rem;font-weight:600;line-height:1.35;text-align:center}' +
                '.avvia-app div{display:grid;grid-template-columns:1fr 1fr;gap:10px}.avvia-app button{font-family:inherit;font-size:1rem;font-weight:600;min-height:48px;border-radius:12px;cursor:pointer;' +
                'background:var(--g-elev-bg);color:var(--g-text);border:1px solid var(--g-border-neutral,var(--line));outline:none}' +
                '.avvia-app button[value=si]{border-color:var(--g-accent);background:color-mix(in srgb,var(--g-accent) 22%,var(--g-elev-bg))}.avvia-app button:focus-visible{border-color:var(--g-text)}';
            d.head.appendChild(st);
            avviso = d.createElement('dialog'); avviso.className = 'avvia-app';
            avviso.innerHTML = '<p></p><div><button type="button" value="no">No</button><button type="button" value="si">' + (en ? 'Yes' : 'Sì') + '</button></div>';
            avviso.querySelector('p').textContent = (en ? 'Start ' : 'Avviare ') + NOME + '?';
            d.body.appendChild(avviso);
            avviso.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) avviso.close(b.value); });
            avviso.addEventListener('close', function () { esci(avviso.returnValue === 'si'); });
        }
        avviso.returnValue = '';
        if (!avviso.open) avviso.showModal();
    }
    function esci(avvia) {
        if (via) return;
        via = true;
        var v = getComputedStyle(d.body).getPropertyValue('--fade-out').trim(), ms = parseFloat(v) * (/ms$/.test(v) ? 1 : 1000) || 0;
        if (w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0;
        d.body.classList.add('fade-out');
        setTimeout(function () {
            if (avvia) location.replace(APP); else if (primaIndex()) history.back(); else location.replace(INDEX);
        }, ms);
    }
    w.addEventListener('pageshow', function (e) {
        if (!e.persisted) return;
        via = false; d.body.classList.remove('fade-out'); arma();
    });
    if (d.readyState === 'complete') arma(); else w.addEventListener('load', arma);
})(window, document);

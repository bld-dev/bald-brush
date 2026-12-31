/* base.js - parti comuni a tutte le pagine di bald brush. Va caricato nell'<head>, dopo js/config.js.
   1. Dissolvenza in uscita e animazione al tocco di collegamenti e pulsanti
   2. Avviso "Vuoi chiudere ...?" all'ultimo "indietro"
   3. Installazione come app
   4. Funzionamento senza rete (registra sw.js)
   5. Pressione lunga e ricarica della pagina

   App.t(testo)        traduzione delle scritte di questo file; le app in piu' lingue la sostituiscono con la loro
   App.vai(pagina)     cambia pagina con la dissolvenza
   App.durata()        durata della dissolvenza in uscita, in millisecondi
   App.ricaricata()    true se la pagina e' stata ricaricata
   App.installata()    true se la pagina e' aperta dentro l'app installata
   App.installa()      propone l'installazione; restituisce il messaggio da mostrare */
(function (w, d) {
    'use strict';
    var A = w.App = { t: function (s) { return s; } };
    var calmo = w.matchMedia('(prefers-reduced-motion: reduce)');
    var inUscita = false;                   /* true da quando comincia la dissolvenza in uscita */

    /* numero di versione, dove la pagina ha un elemento con data-versione */
    d.addEventListener('DOMContentLoaded', function () {
        d.querySelectorAll('[data-versione]').forEach(function (e) { e.textContent = 'v' + CONFIG.versione; });
    });

    /* ---------------- 1. dissolvenza e animazione al tocco ---------------- */
    A.durata = function () {
        if (calmo.matches) return 0;
        var v = getComputedStyle(d.body).getPropertyValue('--fade-out').trim();
        return parseFloat(v) * (/ms$/.test(v) ? 1 : 1000) || 0;
    };
    /* sfuma la pagina, poi esegue "poi" */
    function esci(poi) {
        if (inUscita) return;
        inUscita = true;
        var ms = A.durata();
        d.body.classList.add('fade-out');
        setTimeout(poi, ms);
    }
    A.vai = function (pagina) { esci(function () { location.href = pagina; }); };

    function anima(e) { e.classList.remove('is-tapped'); void e.offsetWidth; e.classList.add('is-tapped'); }
    d.addEventListener('click', function (e) {
        if (e.button !== 0) return;
        var t = e.target.closest('a[href], button');
        if (!t) return;
        if (!t.disabled) anima(t);
        /* collegamento a un'altra pagina dell'app: prima la dissolvenza */
        if (t.nodeName !== 'A' || e.defaultPrevented || t.hasAttribute('download')) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || t.origin !== location.origin) return;
        e.preventDefault();
        A.vai(t.href);
    });

    /* ---------------- 2. avviso di chiusura ----------------
       Se la pagina prima nella cronologia e' una di CONFIG.pagine, indietro ci torna normalmente. Altrimenti e' l'ultimo
       indietro: si chiede conferma e si torna alla pagina da cui si era arrivati, qualunque sia. Se non ce n'e' una (app
       installata, indirizzo scritto a mano, scheda nuova) si chiude l'app.
       Come si intercetta indietro:
         Android         CloseWatcher, che riceve il comando indietro del telefono
         altri browser   una voce in piu' nella cronologia, aggiunta al primo tocco (senza tocchi i browser non lo permettono) */
    var RADICE = new URL('./', location.href).href;         /* cartella dell'app */
    var spia = null, guardia = false, avviso = null;

    function pulito(u) { return String(u || '').split(/[?#]/)[0]; }
    function dellApp(u) { return u.indexOf(RADICE) === 0 && CONFIG.pagine.indexOf(u.slice(RADICE.length)) >= 0; }
    /* indirizzo della pagina precedente, saltando le voci di questa stessa pagina */
    function precedente() {
        var n = w.navigation;
        /* browser senza l'elenco della cronologia: si sa solo da che pagina si arriva. Lo splash non conta, l'app ha preso il suo posto */
        if (!n || !n.entries || !n.currentEntry) return /\/splash[^\/]*$/.test(pulito(d.referrer)) ? '' : pulito(d.referrer);
        var l = n.entries(), i = n.currentEntry.index, qui = pulito(location.href);
        while (i > 0) { i--; if (pulito(l[i].url) !== qui) return pulito(l[i].url); }
        return '';
    }
    function ultimoIndietro() { return dellApp(pulito(location.href)) && !dellApp(precedente()); }

    function arma() {
        if (spia || (avviso && avviso.open) || !ultimoIndietro()) return;
        if (/Android/i.test(navigator.userAgent) && w.CloseWatcher) {
            try { spia = new w.CloseWatcher(); spia.onclose = function () { spia = null; chiedi(); }; return; } catch (e) { spia = null; }
        }
        if (d.getElementById('sp')) return;                 /* splash: una voce in piu' lo lascerebbe nella cronologia, dietro all'app */
        if (history.state && history.state.chiudi) { guardia = true; return; }
        function metti() {
            d.removeEventListener('click', metti, true);
            if (!guardia && !inUscita) { guardia = true; history.pushState({ chiudi: 1 }, ''); }
        }
        if (navigator.userActivation && navigator.userActivation.isActive) metti(); else d.addEventListener('click', metti, true);
    }
    w.addEventListener('popstate', function () { if (guardia && !(history.state && history.state.chiudi)) { guardia = false; chiedi(); } });

    function chiedi() {
        if (inUscita) return;
        if (A.indietro && A.indietro()) { arma(); return; }       /* la pagina aveva ancora qualcosa da chiudere (js/baldbrush.js) */
        if (!avviso) {
            avviso = d.createElement('dialog'); avviso.className = 'chiudi-app';
            avviso.innerHTML = '<p></p><div><button type="button" value="no"></button><button type="button" value="si"></button></div>';
            avviso.querySelector('p').innerHTML = A.t('Vuoi chiudere ' + CONFIG.nome + '?').replace(CONFIG.nome, '<b>' + CONFIG.nome + '</b>');
            avviso.querySelector('[value=no]').textContent = A.t('Annulla');
            avviso.querySelector('[value=si]').textContent = A.t('Chiudi');
            d.body.appendChild(avviso);
            avviso.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) avviso.close(b.value); });
            avviso.addEventListener('close', function () { if (avviso.returnValue === 'si') chiudi(); else arma(); });
        }
        avviso.returnValue = '';
        if (!avviso.open) avviso.showModal();
    }
    /* quanti passi indietro nella cronologia bisogna fare per tornare alla pagina da cui si era arrivati; 0 = non c'e' */
    function passiIndietro() {
        var n = w.navigation;
        /* browser senza l'elenco della cronologia: la pagina di provenienza e' quella prima; non si conta la voce messa da "arma" */
        if (!n || !n.entries || !n.currentEntry) return history.length > (/Android/i.test(navigator.userAgent) && w.CloseWatcher ? 1 : 2) ? 1 : 0;
        var l = n.entries(), qui = n.currentEntry.index, i = qui;
        while (i > 0 && String(l[i - 1].url || '').indexOf(RADICE) === 0) i--;        /* i = prima voce dell'app */
        /* l'elenco ha solo le pagine di questo sito: se ce ne sono altre, history.length e' piu' grande */
        return i > 0 || history.length > l.length ? qui - i + 1 : 0;
    }
    function chiudi() {
        var passi = passiIndietro();
        if (!passi) { chiudiApp(); return; }
        esci(function () {
            /* se dopo un po' si e' ancora qui, dietro non c'era niente */
            var riserva = setTimeout(function () { inUscita = false; d.body.classList.remove('fade-out'); chiudiApp(); }, 5000);
            w.addEventListener('pagehide', function () { clearTimeout(riserva); }, { once: true });
            history.go(-passi);
        });
    }
    /* chiude l'app o la scheda. Il browser non sempre lo permette a uno script: allora la chiude l'indietro successivo */
    function chiudiApp() {
        w.close();
        setTimeout(function () {
            var m = d.createElement('div'); m.className = 'chiudi-ancora'; m.setAttribute('role', 'status');
            m.textContent = A.t('Premi ancora Indietro per uscire');
            d.body.appendChild(m);
            setTimeout(function () { m.remove(); arma(); }, 4000);
        }, 300);
    }

    if (d.readyState === 'complete') arma(); else w.addEventListener('load', arma);
    /* ritorno con "indietro": il browser puo' riprendere la pagina com'era, quindi la si fa ricomparire */
    w.addEventListener('pageshow', function (e) {
        inUscita = false;
        d.querySelectorAll('.is-tapped').forEach(function (x) { x.classList.remove('is-tapped'); });
        if (!e.persisted) return;
        arma();
        d.body.classList.remove('fade-out');
        d.body.style.animation = 'none'; void d.body.offsetWidth; d.body.style.animation = '';
    });

    /* ---------------- 3. installazione ---------------- */
    var proposta = null, errore = '';       /* proposta del browser, tenuta per il pulsante Installa; errore di sw.js */
    w.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); proposta = e; });
    w.addEventListener('appinstalled', function () { proposta = null; });

    A.installata = function () { return w.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; };
    A.installa = async function () {
        var gia = A.t('App ' + CONFIG.nome + ' già installata'), no = A.t('Impossibile installare ' + CONFIG.nome) + ': ';
        if (A.installata()) return gia;
        if (navigator.getInstalledRelatedApps) {
            try { if ((await navigator.getInstalledRelatedApps()).length) return gia; } catch (e) {}
        }
        if (!proposta) return no + motivo();
        var p = proposta; proposta = null;                  /* si puo' usare una volta sola */
        try {
            await p.prompt();
            return A.t((await p.userChoice).outcome === 'accepted' ? 'Installazione di ' + CONFIG.nome + ' avviata' : 'Installazione annullata');
        } catch (e) { return no + (e.message || e); }
    };
    function motivo() {
        if (!w.isSecureContext) return A.t('la pagina non è aperta in HTTPS');
        if (!('serviceWorker' in navigator)) return A.t('il browser non supporta le app web');
        if (errore) return A.t('service worker non registrato') + ' (' + errore + ')';
        if (/iPhone|iPad|iPod/.test(navigator.userAgent)) return A.t('su iPhone usa Condividi → Aggiungi alla schermata Home');
        return A.t('il browser non ha proposto l\'installazione (app forse già installata, oppure browser non compatibile)');
    }

    /* ---------------- 4. uso senza rete ---------------- */
    if ('serviceWorker' in navigator) w.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
            .then(function () { return navigator.serviceWorker.ready; })
            .then(function (r) { r.active.postMessage('riempi'); })       /* salva i file che mancano */
            .catch(function (e) { errore = e.message || String(e); });
    });

    /* ---------------- 5. pressione lunga e ricarica ---------------- */
    /* la pressione lunga apre il menu del browser solo nei campi da compilare */
    d.addEventListener('contextmenu', function (e) { if (!e.target.closest('input, textarea')) e.preventDefault(); });
    A.ricaricata = function () { var n = performance.getEntriesByType('navigation')[0]; return !!n && n.type === 'reload'; };
})(window, document);

/* manuale.js - disegna il Tutorial con i testi di js/manualebrush.js, nella lingua scelta in Setup. Per cambiare i testi si modifica quel file, non questo. */
(function (d) {
    'use strict';
    var M = window.MANUALE, L = lingua(), N = L === 'en' ? 1 : 0, out = d.getElementById('manuale');
    function lingua() { try { return localStorage.getItem('baldbrush/lingua') === 'en' ? 'en' : 'it'; } catch (e) { return 'it'; } }      /* scelta in Setup (js/brushlingua.js) */
    function t(c) { return c[N] || c[0]; }                       /* manca l'inglese: resta l'italiano */
    function riga(r) {
        if (r.sotto) return '<h3>' + t(r.sotto) + '</h3>';
        if (r.passi) return '<div class="passi"><b>' + t(r.passi) + '</b><ol>' + r.lista.map(function (x, i) { return '<li><i>' + (i + 1) + '</i><span>' + t(x) + '</span></li>'; }).join('') + '</ol></div>';
        if (r.vai) return '<a class="btn" href="' + r.vai + '">' + t(r.testo) + '</a>';
        if (r.nome) return '<div class="comando">' + (r.icona ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + r.icona + '</svg>' : '') + '<div><b class="n">' + t(r.nome) + '</b><p>' + t(r.testo) + '</p></div></div>';
        return '<p class="testo">' + t(r.testo) + '</p>';
    }
    var p = M.presentazione;
    out.innerHTML = '<div class="box"><h1>' + t(p.titolo) + '</h1>' + p.testo.map(function (x) { return '<p class="testo">' + t(x) + '</p>'; }).join('') + '<ul class="punti">' + p.punti.map(function (x) { return '<li>' + t(x) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="box"><h2 class="section-title">Tutorial</h2><nav class="indice">' + M.sezioni.map(function (s, i) { return '<button type="button" class="btn" data-n="' + i + '">' + t(s.titolo) + '</button>'; }).join('') + '</nav></div>' +
        M.sezioni.map(function (s, i) { return '<section class="box"><h2 class="section-title" id="s' + i + '">' + t(s.titolo) + '</h2>' + s.righe.map(riga).join('') + '</section>'; }).join('') +
        '<p class="man-v">' + t(['Tutorial di ', 'Tutorial for ']) + M.tool + ' v' + M.versione + '</p>';
    d.documentElement.lang = L;
    /* indice: scorre alla sezione senza aggiungere voci alla cronologia, cosi' "indietro" esce subito dal manuale */
    out.querySelectorAll('.indice .btn').forEach(function (b) { b.addEventListener('click', function () {
        d.getElementById('s' + b.dataset.n).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }); });
    /* collegamenti: si torna alla pagina da cui si e' arrivati, oppure la nuova pagina prende il posto di questa nella cronologia.
       Cosi' l'avviso "Vuoi chiudere ...?" (js/base.js) compare solo all'ultimo indietro */
    d.addEventListener('click', function (e) {
        var a = e.target.closest('a[href]'); if (!a) return;
        e.preventDefault();
        var ms = App.durata();
        d.body.classList.add('fade-out');
        setTimeout(function () { if (d.referrer.split(/[?#]/)[0] === a.href.split(/[?#]/)[0]) history.back(); else location.replace(a.href); }, ms);
    }, true);
    window.addEventListener('pageshow', function (e) { if (e.persisted) d.body.classList.remove('fade-out'); });
})(document);

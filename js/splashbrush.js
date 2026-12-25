/* splashbrush.js - schermata iniziale di bald brush: dissolvenze e finta barra di caricamento. */
(function (d) {
    'use strict';
    var DOPO = 'baldbrush.html';
    var ENTRA = 1000, CARICA = 5000, ESCE = 1000;       /* millisecondi */
    var sp = d.getElementById('sp'), barra = d.getElementById('carica'), pieno = d.getElementById('pieno');
    function caso(a, b) { return a + Math.random() * (b - a); }

    /* andamento della barra: [{ t: ms, p: % }], sempre CARICA ms in tutto. Prima un tratto liscio fino a un punto a caso tra
       17 e 26%, poi 3-5 impuntamenti in punti e di durata a caso, con tratti a velocita' diverse in mezzo */
    function andamento() {
        var p0 = caso(17, 26), t0 = CARICA * p0 * caso(.0087, .0107), n = 3 + Math.floor(Math.random() * 3), i;
        var stop = [], passi = [], ferme = [], corse = [], somma = 0, resto = CARICA - t0, fermo = resto * caso(.42, .55), l = [{ t: 0, p: 0 }, { t: t0, p: p0 }];
        stop.push(p0);                                   /* il primo impuntamento e' alla fine del tratto liscio */
        for (i = 1; i < n; i++) stop.push(p0 + (97 - p0) * (i + caso(-.32, .32)) / n);
        for (i = 0; i < n; i++) { ferme.push(caso(.4, 1.6)); somma += ferme[i]; }
        ferme = ferme.map(function (x) { return x / somma * fermo; }); somma = 0;
        for (i = 0; i < n; i++) { passi.push((i + 1 < n ? stop[i + 1] : 100) - stop[i]); corse.push(passi[i] * caso(.6, 1.5)); somma += corse[i]; }
        var t = t0;
        for (i = 0; i < n; i++) {
            t += ferme[i]; l.push({ t: t, p: stop[i] });
            t += corse[i] / somma * (resto - fermo); l.push({ t: t, p: stop[i] + passi[i] });
        }
        l[l.length - 1] = { t: CARICA, p: 100 };
        return l;
    }
    function mostra(p) { pieno.style.width = p + '%'; barra.setAttribute('aria-valuenow', Math.round(p)); }
    function carica(fine) {
        var l = andamento(), i = 0, via = null;
        requestAnimationFrame(function passo(ora) {
            if (via === null) via = ora;
            var t = ora - via;
            if (t >= CARICA) { mostra(100); fine(); return; }
            while (l[i + 1].t <= t) i++;
            mostra(l[i].p + (l[i + 1].p - l[i].p) * (t - l[i].t) / (l[i + 1].t - l[i].t));
            requestAnimationFrame(passo);
        });
    }
    function sfuma(da, a, ms, fine) {
        var x = sp.animate([{ opacity: da }, { opacity: a }], { duration: ms, easing: 'ease', fill: 'forwards' }); x.onfinish = fine;
    }
    function avanti() { location.replace(DOPO); }

    /* lingua scelta in Setup (js/baldbrush.js); la pagina e' scritta in italiano */
    var lingua = null; try { lingua = localStorage.getItem('baldbrush/lingua'); } catch (e) {}
    if (lingua === 'en') { d.getElementById('da').textContent = 'Brushed up by'; barra.setAttribute('aria-label', 'Loading'); d.documentElement.lang = 'en'; }

    d.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    sfuma(0, 1, ENTRA, function () { carica(function () { sfuma(1, 0, ESCE, avanti); }); });
})(document);

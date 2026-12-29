/* sw.js - service worker di bald brush: fa funzionare l'app anche senza rete.
   Con la rete ogni file arriva aggiornato dal server e la copia salvata sul telefono si rinnova; senza rete si usa la copia.
   La copia e' legata al numero di versione (js/config.js): quando quella nuova e' completa, quella vecchia si elimina.

   FILE NUOVO o tolto: aggiornare l'elenco qui sotto. */
importScripts('js/config.js');

/* file da salvare per l'uso senza rete, a partire dalla cartella dell'app */
var FILE = [
    'baldbrush.html',
    'index.html',
    'manualebrush.html',
    'splashbrush.html',
    'css/baldbrush.css',
    'css/base.css',
    'css/caratteri.css',
    'css/manuale.css',
    'css/sky.css',
    'css/splashbrush.css',
    'font/anton.woff2',
    'font/bangers.woff2',
    'font/bebas-neue.woff2',
    'font/caveat.woff2',
    'font/lobster.woff2',
    'font/montserrat.woff2',
    'font/oswald.woff2',
    'font/pacifico.woff2',
    'font/permanent-marker.woff2',
    'font/playfair-display.woff2',
    'font/righteous.woff2',
    'font/special-elite.woff2',
    'img/favicon.png',
    'img/icon-180.png',
    'img/icon-192.png',
    'js/avvia.js',
    'js/baldbrush.js',
    'js/base.js',
    'js/brushcolore.js',
    'js/brushcorreggi.js',
    'js/brushcorreggilav.js',
    'js/brushdb.js',
    'js/brushdisegna.js',
    'js/brushdoc.js',
    'js/brusheffetti.js',
    'js/brushespandi.js',
    'js/brushespandilav.js',
    'js/brushgomma.js',
    'js/brushlingua.js',
    'js/brushmaschera.js',
    'js/brushmascheralav.js',
    'js/brushprosp.js',
    'js/brushsfondo.js',
    'js/brushsfondolav.js',
    'js/brushtela.js',
    'js/brushtesto.js',
    'js/brushtratto.js',
    'js/config.js',
    'js/manuale.js',
    'js/manualebrush.js',
    'js/splashbrush.js',
    'manifest.webmanifest'
];

var QUI = self.registration.scope, NOME = CONFIG.id + '-v', CACHE = NOME + CONFIG.versione;

/* nella copia i file stanno senza ?v=... */
function chiave(u) { return u.split(/[?#]/)[0]; }

/* scarica un file e lo salva. "controlla": chiede sempre al server se e' cambiato, senza fidarsi della memoria del browser */
function scarica(u, controlla) {
    return fetch(u, { cache: controlla ? 'no-cache' : 'default' }).then(function (r) {
        if (!r.ok) return r;
        var copia = r.clone();
        return caches.open(CACHE).then(function (c) { c.put(chiave(u), copia).catch(function () {}); return r; });
    });
}

/* copie dell'app salvate sul telefono, quella attuale per prima */
function copie() {
    return caches.keys().then(function (k) {
        return k.filter(function (n) { return n.indexOf(NOME) === 0; }).sort(function (a) { return a === CACHE ? -1 : 1; });
    });
}
function salvato(u) {
    return copie().then(function (nomi) {
        return nomi.reduce(function (p, n) {
            return p.then(function (r) { return r || caches.open(n).then(function (c) { return c.match(chiave(u)); }); });
        }, Promise.resolve());
    });
}

/* salva i file che mancano, sei alla volta; quando ci sono tutti elimina le copie delle versioni precedenti */
var lavoro = null;
function riempi() {
    if (lavoro) return lavoro;
    lavoro = caches.open(CACHE).then(function (c) { return c.keys(); }).then(function (k) {
        var ho = k.map(function (r) { return r.url; }), errori = 0;
        var coda = FILE.map(function (f) { return QUI + f; }).filter(function (u) { return ho.indexOf(u) < 0; });
        function uno() {
            var u = coda.shift();
            if (!u) return;
            return scarica(u, true).then(function (r) { if (!r.ok) errori++; }, function () { errori++; }).then(uno);
        }
        return Promise.all([uno(), uno(), uno(), uno(), uno(), uno()]).then(function () {
            if (!errori) return copie().then(function (n) { return Promise.all(n.map(function (x) { return x === CACHE || caches.delete(x); })); });
        });
    }).catch(function () {}).then(function () { lavoro = null; });
    return lavoro;
}

self.addEventListener('install', function (e) { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('message', function (e) { if (e.data === 'riempi') e.waitUntil(riempi()); });       /* da js/base.js */

/* immagini mandate a bald brush da un'altra app ("Condividi", vedi share_target in manifest.webmanifest): si mettono da parte e
   js/baldbrush.js le apre appena la pagina e' pronta */
function condivise(r) {
    var dove = CONFIG.id + '-condivise', poi = Response.redirect(QUI + 'baldbrush.html?condivise', 303);
    return r.formData().then(function (f) {
        var l = f.getAll('immagini').filter(function (x) { return x && x.size && /^image\//.test(x.type); }).slice(0, 20);
        return caches.delete(dove).then(function () { return caches.open(dove); }).then(function (c) {
            return Promise.all(l.map(function (x, i) { return c.put(QUI + 'condivisa/' + (i < 10 ? '0' : '') + i, new Response(x, { headers: { 'Content-Type': x.type, 'X-Nome': encodeURIComponent(x.name || '') } })); }));
        });
    }).then(function () { return poi; }, function () { return poi; });
}

self.addEventListener('fetch', function (e) {
    var r = e.request;
    if (r.method === 'POST' && r.url === QUI + 'baldbrush.html?condividi') { e.respondWith(condivise(r)); return; }
    if (r.method !== 'GET' || r.url.indexOf(QUI) !== 0) return;
    e.respondWith(scarica(r.url, r.mode === 'navigate' || r.cache !== 'default').catch(function () {
        return salvato(r.url).then(function (hit) {
            if (hit) return hit;
            return r.mode === 'navigate' ? salvato(QUI + 'index.html').then(function (p) { return p || Response.error(); }) : Response.error();
        });
    }));
});

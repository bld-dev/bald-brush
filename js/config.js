/* config.js - dati di bald brush, letti dalle pagine (js/base.js) e dal service worker (sw.js).

   NUOVA VERSIONE: cambiare il numero qui e in tutti i "?v=" delle pagine (cerca e sostituisci 1.00.035 in tutta la cartella).
   Il numero in fondo allo splash e nel Setup si aggiorna da solo.

   ICONE NUOVE: aumentare "?i=" in manifest.webmanifest e nelle pagine. Se l'indirizzo non cambia, Chrome tiene l'icona vecchia. */
self.CONFIG = {
    id: 'baldbrush',               /* nome della copia salvata per l'uso senza rete */
    nome: 'bald brush',             /* nome negli avvisi e nell'installazione */
    versione: '1.00.035',
    /* pagine in cui l'ultimo "indietro" chiede "Vuoi chiudere bald brush?" */
    pagine: [
        'splashbrush.html',
        'baldbrush.html'
    ]
};

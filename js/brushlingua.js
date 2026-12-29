/* brushlingua.js - inglese. Le scritte del programma sono in italiano; in inglese ogni testo che compare nella pagina si cerca in EN
   (italiano: inglese) o in FORME (frasi con dentro nomi e numeri) prima di essere mostrato.
   I nomi scelti dall'utente (classe "mio") non si toccano mai.
   Brush.t('Livelli') -> 'Layers' oppure 'Livelli'.   Brush.sep = separatore dei decimali.
   Salvataggio: "baldbrush/lingua" = 'en' | 'it', predefinito 'it' (letta anche da js/splashbrush.js) */
(function (w, d) {
    'use strict';
    var B = w.Brush, EN = {
        /* progetti */
        'Apri un\'immagine': 'Open an image', 'Tela vuota': 'Blank canvas', 'I tuoi progetti': 'Your projects', 'Importa': 'Import', 'Nessun progetto. Apri un\'immagine per cominciare.': 'No projects. Open an image to start.',
        'Altre azioni': 'More actions', 'Apri': 'Open', 'Rinomina': 'Rename', 'Duplica': 'Duplicate', 'copia': 'copy', 'Esporta in un file': 'Export to a file', 'Elimina': 'Delete', 'Nome': 'Name', 'Annulla': 'Undo',
        'Elimina il progetto': 'Delete project', 'Il progetto e i suoi livelli si cancellano da questo dispositivo. Non si può annullare.': 'The project and its layers will be deleted from this device. This can\'t be undone.',
        'Nuova tela': 'New canvas', 'Quadrato': 'Square', 'Post 4:5': 'Post 4:5', 'Storia 9:16': 'Story 9:16', 'Schermo 16:9': 'Screen 16:9', 'Foglio A4': 'A4 sheet',
        'Larghezza': 'Width', 'Altezza': 'Height', 'Colore di fondo': 'Background colour', 'Crea': 'Create',
        'Trasparente': 'Transparent', 'Bianco': 'White', 'Nero': 'Black', 'Azzurro': 'Light blue', 'Rosso': 'Red', 'Giallo': 'Yellow', 'Altro colore': 'Other colour',
        /* lavoro */
        'Torna ai progetti': 'Back to projects', 'Ripeti': 'Redo', 'Livelli': 'Layers', 'Salva': 'Save', 'Immagine': 'Image', 'Aggiungi un\'immagine': 'Add an image', 'Aggiungi': 'Add', 'Opacità': 'Opacity',
        'Tocca un livello per sceglierlo': 'Tap a layer to select it', 'Tela vuota: aggiungi un\'immagine': 'Blank canvas: add an image', 'Posiziona': 'Position', 'Fusione': 'Blend', 'Ritaglia': 'Crop', 'Tela': 'Canvas',
        'Specchia ↔': 'Flip ↔', 'Specchia ↕': 'Flip ↕', 'Ruota 90°': 'Rotate 90°', 'Adatta': 'Fit', 'Riempi': 'Fill', 'Centra': 'Centre', 'Rotazione': 'Rotation', 'Annulla le modifiche': 'Discard changes', 'Conferma': 'Confirm',
        'Libero': 'Free', 'Originale': 'Original', 'Cambia le misure': 'Change size', 'Misure della tela': 'Canvas size', 'Tutta l\'immagine': 'Whole image', 'Solo la tela': 'Canvas only', 'Applica': 'Apply',
        'Ingrandisce o riduce tutta l\'immagine, livelli compresi.': 'Scales the whole image, layers included.', 'Aggiunge o toglie spazio attorno, i livelli non cambiano dimensione.': 'Adds or removes space around, layers keep their size.',
        'Globale': 'Global', 'Su cosa agire': 'What to edit', 'Ruota': 'Rotate', 'Il livello è nascosto': 'The layer is hidden',
        /* regolazioni e gomma */
        'Modifica': 'Adjust', 'Luminosità': 'Brightness', 'Contrasto': 'Contrast', 'Vividezza': 'Vibrance', 'Esposizione': 'Exposure', 'Luci': 'Highlights', 'Ombre': 'Shadows', 'Bianchi': 'Whites', 'Neri': 'Blacks',
        'Temperatura': 'Temperature', 'Tinta': 'Tint', 'Struttura': 'Structure', 'Nitidezza': 'Sharpness', 'Atmosfera': 'Ambience', 'Bordi': 'Borders', 'Forma': 'Shape', 'Sfumatura': 'Feather', 'Prima della modifica': 'Before the edit',
        'Filtri': 'Filters', 'Intensità': 'Strength', 'Bianco e nero': 'Black & white', 'Nero intenso': 'Deep black', 'Seppia': 'Sepia', 'Freddo': 'Cool', 'Caldo': 'Warm', 'Pellicola': 'Film', 'Sbiadito': 'Faded', 'Drammatico': 'Dramatic', 'Notte': 'Night', 'Rosa': 'Pink', 'Negativo': 'Negative', 'Sfocatura': 'Blur', 'Grana': 'Grain', 'Vignettatura': 'Vignette',
        'Disegna': 'Draw', 'Disegno': 'Drawing', 'Pennello': 'Brush', 'Linea': 'Line', 'Freccia': 'Arrow', 'Rettangolo': 'Rectangle', 'Cerchio': 'Circle', 'Triangolo': 'Triangle', 'Stella': 'Star', 'Cuore': 'Heart', 'Pieno': 'Filled', '+ Nuovo': '+ New',
        'Testo': 'Text', 'Fumetto': 'Speech bubble', 'Scrivi il testo': 'Type your text', 'Cambia il testo': 'Edit text', 'Carattere': 'Font', 'Contorno': 'Outline', 'Ombra': 'Shadow', 'Spessore': 'Thickness', 'A sinistra': 'Left', 'Al centro': 'Centre', 'A destra': 'Right',
        'Nessuna': 'None', 'Riquadro': 'Box', 'Pensiero': 'Thought', 'Urlo': 'Shout', 'Direzione': 'Direction', 'Punta': 'Tail', 'Licenze': 'Licences',
        'Caratteri: Montserrat, Oswald, Anton, Bebas Neue, Playfair Display, Lobster, Pacifico, Caveat, Permanent Marker, Bangers, Righteous, Special Elite.': 'Fonts: Montserrat, Oswald, Anton, Bebas Neue, Playfair Display, Lobster, Pacifico, Caveat, Permanent Marker, Bangers, Righteous, Special Elite.',
        'Azzera': 'Reset', 'Proporzioni originali': 'Original proportions',
        'Gomma': 'Eraser', 'Cancella': 'Erase', 'Ripristina': 'Restore', 'Dimensione': 'Size', 'Morbidezza': 'Softness', 'Ripristina tutto': 'Restore all', 'Preparo la gomma…': 'Preparing the eraser…',
        'La gomma non si è aperta: memoria insufficiente.': 'The eraser didn\'t open: not enough memory.', 'Su questo dispositivo le regolazioni di colore non sono disponibili': 'Colour adjustments are not available on this device',
        'Elimina sfondo': 'Remove background', 'Generico': 'Generic', 'Persona': 'Person', 'Inverti': 'Invert', 'Avanzamento': 'Progress', 'Preparo…': 'Preparing…', 'Cerco il soggetto…': 'Finding the subject…', 'Scegli cosa tenere': 'Choose what to keep', 'Non ho trovato nessun soggetto': 'No subject found',
        'Scegli cosa tenere. La prima volta si scaricano fino a 60 MB, meglio con il Wi-Fi.': 'Choose what to keep. The first time up to 60 MB are downloaded, preferably over Wi-Fi.', 'Questo livello non ha uno sfondo da togliere': 'This layer has no background to remove',
        'Scaricamento non riuscito: controlla la connessione e riprova': 'Download failed: check your connection and try again', 'Su questo dispositivo non è riuscito: forse la memoria non basta': 'It didn\'t work on this device: there may not be enough memory',
        'Elimina sfondo e maschere: MODNet, Silueta (U-2-Net), ONNX Runtime, MagicTouch, MediaPipe.': 'Remove background and masks: MODNet, Silueta (U-2-Net), ONNX Runtime, MagicTouch, MediaPipe.',
        /* maschere */
        'Maschera': 'Mask', 'Tutto': 'Everything', '+ Nuova': '+ New', 'Soggetto': 'Subject', 'Oggetto': 'Object', 'Tocchi': 'Taps', 'Togli': 'Remove', 'Elimina la maschera': 'Delete mask', 'Ovunque': 'Anywhere', 'Come correggere': 'How to correct', 'Aggiungi o togli': 'Add or remove',
        'Scegli cosa selezionare': 'Choose what to select', 'Scegli che soggetto cercare': 'Choose which subject to look for', 'Scegli che soggetto cercare. La prima volta si scaricano fino a 60 MB, meglio con il Wi-Fi.': 'Choose which subject to look for. The first time up to 60 MB are downloaded, preferably over Wi-Fi.',
        'Tocca un oggetto, oppure passaci sopra il dito': 'Tap an object, or run your finger over it', 'Tocca un oggetto. La prima volta si scaricano circa 45 MB, meglio con il Wi-Fi.': 'Tap an object. The first time about 45 MB are downloaded, preferably over Wi-Fi.',
        'Rifinisco i bordi…': 'Refining the edges…', 'Migliora selezione oggetto': 'Improve object selection', 'L\'oggetto occupa già quasi tutta l\'immagine: da vicino non cambia': 'The object already fills most of the image: a closer look changes nothing', 'Non sono riuscito a migliorarla: la selezione resta com\'era': 'I couldn\'t improve it: the selection stays as it was', 'Cerco l\'oggetto…': 'Finding the object…', 'Qui non ho trovato nessun oggetto': 'No object found here', 'Nei livelli di testo le maschere non ci sono': 'Masks are not available on text layers',
        /* fusioni */
        'Normale': 'Normal', 'Moltiplica': 'Multiply', 'Scolora': 'Screen', 'Sovrapponi': 'Overlay', 'Luce soffusa': 'Soft light', 'Luce intensa': 'Hard light', 'Scurisci': 'Darken', 'Schiarisci': 'Lighten',
        'Colore schiarito': 'Colour dodge', 'Colore bruciato': 'Colour burn', 'Differenza': 'Difference', 'Esclusione': 'Exclusion', 'Tonalità': 'Hue', 'Saturazione': 'Saturation', 'Colore': 'Colour', 'Luminanza': 'Luminosity',
        /* livelli */
        'Sfondo': 'Background', 'Nessun livello': 'No layers', 'bloccato': 'locked', 'Nascondi': 'Hide', 'Mostra': 'Show', 'Trascina per cambiare ordine': 'Drag to reorder', 'Blocca': 'Lock', 'Sblocca': 'Unlock', 'Unisci sotto': 'Merge down',
        'Aggiungi un livello': 'Add a layer', 'Livello vuoto': 'Empty layer', 'Livello colorato': 'Colour layer',
        /* salvataggio */
        'Formato': 'Format', 'Calcolo la dimensione…': 'Working out the size…', 'Dimensione non disponibile': 'Size not available', 'Misure': 'Size', 'Qualità': 'Quality', 'Condividi': 'Share', 'Progetto con tutti i livelli': 'Project with all layers',
        'Mantiene le parti trasparenti e tutta la qualità.': 'Keeps transparency and full quality.', 'Pesa meno. Le parti trasparenti diventano bianche.': 'Smaller file. Transparent areas become white.',
        /* messaggi */
        'Prima scegli un livello': 'Select a layer first', 'Il livello è bloccato: sbloccalo dal pannello Livelli': 'The layer is locked: unlock it in the Layers panel', 'Per unirli, i due livelli devono essere visibili': 'Both layers must be visible to merge them',
        'Duplico il progetto…': 'Duplicating…', 'Il progetto non è stato duplicato.': 'The project was not duplicated.', 'Preparo il file…': 'Preparing the file…', 'Il file non è stato creato.': 'The file was not created.', 'Progetto salvato tra i file scaricati': 'Project saved to your downloads',
        'Apro il progetto…': 'Opening project…', 'Il progetto non si apre.': 'The project won\'t open.', 'Apro l\'immagine…': 'Opening image…', 'Questa immagine non si apre. Prova con un JPG o un PNG.': 'This image won\'t open. Try a JPG or a PNG.', 'Alcune immagini non si aprono': 'Some images won\'t open',
        'Importo il progetto…': 'Importing project…', 'Questo file non è un progetto di bald brush, oppure è rovinato.': 'This file is not a bald brush project, or it is damaged.', 'Progetto importato': 'Project imported', 'Aggiungo…': 'Adding…',
        'Unisco i livelli…': 'Merging layers…', 'I livelli non sono stati uniti.': 'The layers were not merged.', 'Preparo l\'immagine…': 'Preparing the image…', 'L\'immagine non è stata creata. Prova con misure più piccole.': 'The image was not created. Try a smaller size.',
        'Immagine salvata tra i file scaricati': 'Image saved to your downloads', 'Immagine pronta: tocca di nuovo Condividi': 'Image ready: tap Share again', 'Condivisione non riuscita': 'Sharing failed',
        'Memoria piena: libera spazio sul dispositivo o elimina qualche progetto.': 'Storage full: free up space on the device or delete some projects.', 'Il progetto non è stato salvato. Riprova tra poco.': 'The project was not saved. Try again shortly.',
        'La memoria del browser non è disponibile: i progetti non si possono salvare.': 'Browser storage is not available: projects can\'t be saved.',
        /* funzioni della 1.00.026 */
        'Correzione': 'Healing', 'Timbro': 'Clone', 'Prospettiva': 'Perspective', 'Scegli più livelli': 'Select several layers', 'Fine': 'Done',
        'Fatto': 'Done', 'Allinea': 'Align', 'Copia in un nuovo livello': 'Copy to a new layer', 'Tocca la linea per aggiungere un punto. Trascinalo fuori per toglierlo.': 'Tap the line to add a point. Drag it out to remove it.', 'Curva': 'Curve', 'Curve': 'Curves',
        'Colori': 'Colours', 'Secondo colore': 'Second colour', 'Tinta unita': 'Solid colour', 'Sfumatura diritta': 'Straight gradient', 'Sfumatura rotonda': 'Round gradient', 'Scegli un\'altra zona da copiare': 'Choose another area to copy', 'Porta i quattro punti sugli angoli del foglio, del quadro o della facciata, poi conferma.': 'Drag the four points to the corners of the sheet, picture or building, then confirm.',
        'Verticale': 'Vertical', 'Orizzontale': 'Horizontal', 'Correggo…': 'Healing…', 'Contagocce': 'Eyedropper', 'Tocca il colore da prendere': 'Tap the colour to pick', 'Copia valori': 'Copy values',
        'Incolla valori': 'Paste values', 'Non ci sono valori da copiare': 'There are no values to copy', 'Valori copiati, filtro compreso. Apri un\'altra immagine e tocca Incolla valori': 'Values copied, filter included. Open another image and tap Paste values', 'I valori non sono stati copiati': 'The values were not copied', 'Prima copia i valori da un\'altra immagine': 'First copy the values from another image', 'Arancio': 'Orange',
        'Verde': 'Green', 'Blu': 'Blue', 'Viola': 'Purple', 'Ci sono più livelli: passa a Livelli e scegli quello da cambiare': 'There are several layers: switch to Layers and select the one to change', 'La correzione funziona solo sulle immagini': 'Healing only works on images', 'La correzione non si è aperta: memoria insufficiente.': 'Healing did not open: not enough memory.',
        'Passa il dito sulla macchia o sull\'oggetto da togliere': 'Swipe over the spot or object to remove', 'Ora passa il dito dove vuoi copiarla': 'Now swipe where you want to copy it', 'Tocca la zona da copiare': 'Tap the area to copy', 'La correzione non è riuscita: prova con una zona più piccola': 'Healing failed: try a smaller area', 'Su questo dispositivo la prospettiva non è disponibile': 'Perspective is not available on this device', 'La prospettiva funziona solo sulle immagini': 'Perspective only works on images',
        'Inclina': 'Tilt', '4 punti': '4 points', 'I quattro punti non formano un rettangolo: riprova': 'The four points do not form a rectangle: try again', 'La prospettiva non è riuscita: forse la memoria non basta': 'Perspective failed: there may not be enough memory', 'Cornice': 'Frame', 'Angoli': 'Corners',
        'Distanza': 'Distance', 'Rotondità': 'Roundness', 'Selezione': 'Selection', 'Copio la selezione…': 'Copying the selection…', 'La selezione non è stata copiata: forse la memoria non basta.': 'The selection was not copied: there may not be enough memory.', 'Selezione copiata in un nuovo livello: trascinala dove vuoi': 'Selection copied to a new layer: drag it where you like',
        '1 livello': '1 layer', 'Scegli i livelli': 'Select the layers', 'Tra loro': 'To each other', 'All\'immagine': 'To the image', 'In alto': 'Top', 'A metà': 'Middle',
        'In basso': 'Bottom', 'Distribuisci ↔': 'Distribute ↔', 'Distribuisci ↕': 'Distribute ↕',
        'Su misura': 'Custom', 'Pesa poco e mantiene le parti trasparenti. Qualche programma vecchio non lo apre.': 'Small file that keeps the transparent parts. Some old programs can\'t open it.',
        'Poligono': 'Polygon', 'Vertici': 'Points', 'Lati': 'Sides', 'Trascina i vertici. Dai pallini piccoli ne nasce uno nuovo': 'Drag the points. The small dots create a new one', 'Con il fumetto la scritta resta dritta': 'With a speech bubble the text stays straight', 'A 100 fa un cerchio intero, sotto zero curva verso il basso': 'At 100 it makes a full circle, below zero it curves downwards',
        /* Espandi */
        'Espandi': 'Expand', 'Intelligente': 'Smart', 'Espando…': 'Expanding…', 'Espando l\'immagine…': 'Expanding the image…', 'Trascina i lati verso fuori o scegli un formato': 'Drag the sides outwards or choose a format', 'Trascina dentro per spostare l\'immagine': 'Drag inside to move the image',
        'Sui lati da espandere l\'immagine è trasparente: scegli Bianco, Nero o Colore': 'The image is transparent on the sides to expand: choose White, Black or Colour', 'Non è riuscito: prova ad espandere di meno': 'It didn\'t work: try expanding less', 'Non è riuscito: forse la memoria non basta. Prova ad espandere di meno.': 'It didn\'t work: there may not be enough memory. Try expanding less.',
        'Espandi funziona se il livello più in basso è un\'immagine. Per aggiungere solo spazio usa Tela': 'Expand works when the bottom layer is an image. To add empty space only, use Canvas',
        /* Setup */
        'Griglie': 'Grids', 'Griglia fitta mentre ruoti': 'Fine grid while rotating', 'Regola dei terzi in Ritaglia': 'Rule of thirds in Crop',
        'Lingua': 'Language', 'Memoria': 'Storage', 'Immagini e progetti restano su questo dispositivo. Se cancelli i dati del browser si perdono: quelli importanti esportali in un file.': 'Images and projects stay on this device. Clearing browser data deletes them: export the important ones to a file.',
        'Installa bald brush': 'Install bald brush', 'Installa': 'Install', 'Versione e crediti': 'Version and credits', 'Spennellato da': 'Brushed up by',
        /* js/base.js */
        'Vuoi chiudere bald brush?': 'Close bald brush?', 'Chiudi': 'Close', 'Premi ancora Indietro per uscire': 'Press Back again to exit', 'App bald brush già installata': 'bald brush is already installed', 'Impossibile installare bald brush': 'Can\'t install bald brush',
        'Installazione di bald brush avviata': 'Installing bald brush', 'Installazione annullata': 'Installation cancelled', 'la pagina non è aperta in HTTPS': 'the page is not open over HTTPS', 'il browser non supporta le app web': 'the browser doesn\'t support web apps',
        'service worker non registrato': 'service worker not registered', 'su iPhone usa Condividi → Aggiungi alla schermata Home': 'on iPhone use Share → Add to Home Screen',
        'il browser non ha proposto l\'installazione (app forse già installata, oppure browser non compatibile)': 'the browser did not offer installation (the app may already be installed, or the browser is not supported)'
    };
    var FORME = [
        [/^Ci sono già (\d+) maschere: eliminane una$/, 'There are already $1 masks: delete one'],
        [/^Supera i (\d+) pixel: l'immagine sarà ridotta$/, 'Over $1 pixels: the image will be reduced'],
        [/^(\d+) livelli$/, '$1 layers'],
        [/^La larghezza va da 1 a (\d+) pixel$/, 'Width goes from 1 to $1 pixels'],
        [/^Dimensione del file: (.+)$/, 'File size: $1'], [/^Download del modello AI in locale… (\d+)%$/, 'Downloading the AI model to your device… $1%'],
        [/^Immagine ridotta a (.+) \(era (.+)\)$/, 'Image reduced to $1 (was $2)'], [/^Le misure vanno da 1 a (\d+) pixel$/, 'Sizes go from 1 to $1 pixels'],
        [/^Progetti: (\d+) - spazio usato: (.+)$/, 'Projects: $1 - space used: $2'], [/^Progetti: (\d+)$/, 'Projects: $1']
    ];
    var L = 'it'; try { if (localStorage.getItem('baldbrush/lingua') === 'en') L = 'en'; } catch (e) {}
    function t(s) {
        if (L !== 'en') return s;
        if (Object.prototype.hasOwnProperty.call(EN, s)) return EN[s];
        FORME.forEach(function (f) { s = s.replace(f[0], f[1]); }); return s;
    }
    App.t = function (s) { return s === 'Annulla' ? (L === 'en' ? 'Cancel' : s) : t(s); };      /* avvisi di js/base.js: li' "Annulla" chiude senza fare niente */
    B.t = t; B.lingua = L; B.sep = L === 'en' ? '.' : ',';
    B.cambiaLingua = function (v) {      /* la pagina si riapre in Setup */
        if (v === L) return;
        try { localStorage.setItem('baldbrush/lingua', v); sessionStorage.setItem('baldbrush/setup', '1'); } catch (e) { return; }
        location.reload();
    };
    d.documentElement.lang = L;
    if (L !== 'en') return;

    var NOMI = '.mio, script, style', ATT = ['aria-label'];
    function scritta(n) {
        var p = n.parentElement; if (!p || p.closest(NOMI)) return;
        var v = n.data, c = v.trim(); if (!c) return;
        var q = c === 'Annulla' && p.closest('dialog') ? 'Cancel' : t(c);           /* nelle finestre "Annulla" chiude senza fare niente */
        if (q !== c) n.data = v.match(/^\s*/)[0] + q + v.match(/\s*$/)[0];
    }
    function attributi(e) { ATT.forEach(function (a) { var v = e.getAttribute(a); if (v) { var q = t(v); if (q !== v) e.setAttribute(a, q); } }); }
    function tutta(e) {
        if (e.nodeType === 3) { scritta(e); return; } if (e.nodeType !== 1) return;
        var g = d.createTreeWalker(e, NodeFilter.SHOW_TEXT), n; while ((n = g.nextNode())) scritta(n);
        attributi(e); e.querySelectorAll('[aria-label]').forEach(attributi);
    }
    tutta(d.body);
    new MutationObserver(function (l) {
        l.forEach(function (m) { if (m.type === 'characterData') scritta(m.target); else if (m.type === 'attributes') attributi(m.target); else m.addedNodes.forEach(tutta); });
    }).observe(d.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATT });
})(window, document);

/* manualebrush.js - TESTI del manuale di bald brush (presentazione e istruzioni). La pagina manualebrush.html li mostra e basta:
   per aggiornare il manuale si modifica solo questo file.

   COME SI AGGIORNA
   - Ogni testo e' una coppia: [`italiano`, `inglese`]. La lingua e' quella scelta nel Setup.
   - Quando cambia una funzione: si cerca la sua voce nella sezione e si riscrive la coppia.
   - Funzione nuova: si aggiunge una riga { nome, testo } nella sezione giusta. Funzione tolta: si cancella la sua riga.
   - Sezione nuova: si copia un blocco { titolo, righe } intero. L'indice in cima alla pagina si aggiorna da solo.
   - Alla fine si cambia il numero di versione dell'app, come scritto in js/config.js.

   TIPI DI RIGA
     { testo: [it, en] }                          paragrafo
     { sotto: [it, en] }                          titoletto
     { nome: [it, en], testo: [it, en] }          comando con la sua spiegazione; "icona" (facoltativa) = disegno del pulsante
     { passi: [it, en], lista: [[it, en], ...] }  istruzioni numerate
     { vai: 'pagina.html', testo: [it, en] }      pulsante verso un'altra pagina dell'app
   Nei testi si puo' usare <b>...</b> per i nomi dei pulsanti. In inglese i nomi sono quelli di js/brushlingua.js. */
window.MANUALE = {
    tool: 'bald brush',
    versione: '1.00.033',

    presentazione: {
        titolo: [`Miracoli sì, capelli no`, `Miracles yes, hair no`],
        testo: [
            [`<b>bald brush</b> è un programma di fotoritocco mobile.<br>Apri un'immagine, la correggi, ci metti sopra altre immagini, scritte, fumetti e disegni, poi salvi l'immagine finita.<br>Come 10'000 altre app, ma agggratis.`,
             `<b>bald brush</b> is a mobile photo editor.<br>Open an image, correct it, add other images, text, speech bubbles and drawings on top, then save the finished image.<br>Like 10,000 other apps, but for freeee.`],
            [`Le immagini originali non vengono mai modificate: <b>bald brush</b> lavora su una copia. Tutto il lavoro si svolge sul dispositivo, senza inviare le immagini a nessun servizio esterno.`,
             `The original images are never changed: <b>bald brush</b> works on a copy. All the work happens on the device, and your images are never sent to any external service.`]
        ],
        punti: [
            [`<b>Livelli</b> Ogni immagine, scritta o disegno resta separato: lo sposti, lo cambi o lo togli quando vuoi.`, `<b>Layers</b> Every image, text or drawing stays separate: move it, change it or remove it whenever you like.`],
            [`<b>Sfondo</b> Trova il soggetto da solo e toglie quello che c'è dietro, oppure il contrario.`, `<b>Background</b> Finds the subject by itself and removes what is behind it, or the other way round.`],
            [`<b>Colori e filtri</b> Luce, colore, struttura, vignettatura e 15 filtri.`, `<b>Colours and filters</b> Light, colour, structure, vignette and 15 filters.`],
            [`<b>Testi e fumetti</b> 12 caratteri, contorno, ombra e nuvolette.`, `<b>Text and bubbles</b> 12 fonts, outline, shadow and speech bubbles.`],
            [`<b>Gomma, pennello e maschere</b> Cancelli e ripristini parti di immagine attraverso le maschere. Disegni a mano libera o con le forme.`, `<b>Eraser, brush and masks</b> Erase and restore parts of an image using masks. Draw freehand or with shapes.`]
        ]
    },

    sezioni: [
        {
            titolo: [`Per iniziare`, `Getting started`],
            righe: [
                { passi: [`Correggere un'immagine`, `Correcting an image`], lista: [
                    [`Tocca <b>Apri un'immagine</b> e scegline una.`, `Tap <b>Open an image</b> and choose one.`],
                    [`Nella barra in basso tocca <b>Filtri</b> o <b>Luci</b>, scegli cosa cambiare e muovi il cursore.`, `In the bar at the bottom tap <b>Filters</b> or <b>Light</b>, choose what to change and move the slider.`],
                    [`Conferma con il segno di spunta. La <b>X</b> annulla quello che hai fatto con lo strumento.`, `Confirm with the tick. The <b>X</b> discards what you did with the tool.`],
                    [`Tocca il pulsante con la freccia in giù, in alto, e salva l'immagine.`, `Tap the down arrow button at the top and save the image.`]
                ] },
                { nome: [`Dalla galleria`, `From the gallery`], testo: [`Su Android, con <b>bald brush</b> installato, puoi aprire un'immagine dalla galleria: tocca <b>Condividi</b> e scegli <b>bald brush</b>. Se ne mandi più di una, le altre diventano livelli.`, `On Android, with <b>bald brush</b> installed, you can open an image from the gallery: tap <b>Share</b> and choose <b>bald brush</b>. If you send more than one, the others become layers.`] },
                { nome: [`Tela vuota`, `Blank canvas`], testo: [`Parte da un foglio vuoto. Scegli una misura pronta o scrivila, fino a 4096 pixel per lato, e il colore di fondo.`, `Starts from an empty sheet. Choose a preset size or enter your own, up to 4096 pixels per side, and the background colour.`] },
                { nome: [`I tuoi progetti`, `Your projects`], testo: [`Il lavoro si salva da solo: lo ritrovi qui, con tutti i livelli. I tre puntini aprono Rinomina, Duplica, Esporta in un file ed Elimina.`, `Your work saves itself: you find it here, with all its layers. The three dots open Rename, Duplicate, Export to a file and Delete.`] },
                { nome: [`Immagini molto grandi`, `Very large images`], testo: [`Se un lato supera i 4096 pixel l'immagine viene ridotta, e un avviso dice di quanto.`, `If a side is over 4096 pixels the image is reduced, and a message tells you by how much.`] },
                { nome: [`Indietro`, `Back`], testo: [`Chiude lo strumento aperto, poi torna ai progetti. All'ultimo passo chiede conferma prima di chiudere.`, `Closes the open tool, then goes back to the projects. At the last step it asks before closing.`] },
                { nome: [`Nascondere le opzioni`, `Hiding the options`], testo: [`I pulsanti dello strumento restano fermi in basso e le sue opzioni si aprono sopra. Restano aperte mentre le usi. Si abbassano solo toccando il nome dello strumento, in basso. Per riaprirle toccalo di nuovo.`, `The tool's buttons stay still at the bottom and its options open above them. They stay open while you use them. They lower only when you tap the tool's name at the bottom. Tap it again to reopen them.`] }
            ]
        },
        {
            titolo: [`Globale e Livelli`, `Global and Layers`],
            righe: [
                { testo: [`Il selettore in alto decide su cosa agisci. È la cosa più importante da ricordare: gli stessi strumenti lavorano su tutta l'immagine o su un solo livello.`, `The switch at the top decides what you are working on. It is the most important thing to remember: the same tools work on the whole image or on a single layer.`] },
                { nome: [`Globale`, `Global`], testo: [`Strumenti e dita agiscono su tutta l'immagine.`, `Tools and fingers act on the whole image.`] },
                { nome: [`Livelli`, `Layers`], testo: [`Strumenti e dita agiscono sul livello scelto. Per sceglierlo toccalo sull'immagine. Sopra la barra compare l'<b>Opacità</b>; <b>Duplica</b> ed <b>Elimina</b> sono nel pannello <b>Livelli</b>.`, `Tools and fingers act on the selected layer. Tap a layer on the image to select it. <b>Opacity</b> appears above the bar; <b>Duplicate</b> and <b>Delete</b> are in the <b>Layers</b> panel.`] },
                { nome: [`Aggiungi`, `Add`], testo: [`Mette una o più immagini sopra quella aperta, ognuna sul suo livello.`, `Places one or more images on top of the open one, each on its own layer.`] },
                { sotto: [`Gesti`, `Gestures`] },
                { nome: [`Vedere da vicino`, `Zooming in`], testo: [`In Globale allarga due dita. Con un dito sposti la vista, con un doppio tocco torni a vedere tutto.`, `In Global spread two fingers. Move the view with one finger, double tap to see everything again.`] },
                { nome: [`Muovere un livello`, `Moving a layer`], testo: [`In Livelli lo trascini con un dito. Con due dita lo ingrandisci, lo riduci e lo ruoti. Si aggancia da solo al centro e agli angoli dritti.`, `In Layers drag it with one finger. With two fingers you enlarge, shrink and rotate it. It snaps to the centre and to right angles.`] },
                { nome: [`Le maniglie`, `The handles`], testo: [`Gli angoli cambiano la dimensione, i lati allungano o schiacciano il livello, la maniglia staccata dal riquadro lo ruota.`, `The corners change the size, the sides stretch or squash the layer, the handle away from the frame rotates it.`] },
                { nome: [`Vedere com'era prima`, `Seeing it before`], testo: [`Con Luci, Filtri, Correzione, Sfondo, Bordi o Fusione aperti, tieni il dito fermo sull'immagine. Quando lo alzi torna la modifica.`, `With Light, Filters, Healing, Background, Borders or Blend open, keep your finger still on the image. When you lift it the change comes back.`] },
                { sotto: [`Correggere un errore`, `Fixing a mistake`] },
                { icona: `<path d="M8 5 L4 9 l4 4 M4 9 h10 a5.500 5.500 0 0 1 0 11 h-4"/>`, nome: [`Annulla e Ripeti`, `Undo and Redo`], testo: [`Le due frecce in alto tornano indietro e avanti tra le modifiche, finché il progetto è aperto. Funzionano anche dentro uno strumento aperto, un passo alla volta.`, `The two arrows at the top go back and forth through your changes, while the project is open. They also work inside an open tool, one step at a time.`] }
            ]
        },
        {
            titolo: [`Colori`, `Colours`],
            righe: [
                { testo: [`Le regolazioni non rovinano l'immagine: puoi riaprire lo strumento e cambiarle anche dopo giorni. Il pallino segna le voci già usate, <b>Azzera</b> in fondo alle icone le riporta tutte ai valori di partenza, comprese Struttura e Vignettatura.`, `Adjustments do not damage the image: you can reopen the tool and change them even days later. The dot marks the ones already used, <b>Reset</b> at the end of the icons returns them all to their starting values, Structure and Vignette included.`] },
                { sotto: [`Luci`, `Light`] },
                { testo: [`Ogni regolazione ha la sua icona: scorri la fila, toccane una e muovi il cursore. <b>Struttura</b> e <b>Vignettatura</b> aprono sopra le icone le loro voci, con un <b>Azzera</b> che vale solo per quelle.`, `Each adjustment has its own icon: scroll the row, tap one and move the slider. <b>Structure</b> and <b>Vignette</b> open their own options above the icons, with a <b>Reset</b> that applies only to those.`] },
                { nome: [`Luminosità, Contrasto, Esposizione`, `Brightness, Contrast, Exposure`], testo: [`Schiariscono o scuriscono tutto. Il contrasto allontana i chiari dagli scuri.`, `Lighten or darken everything. Contrast moves the lights and darks apart.`] },
                { nome: [`Atmosfera`, `Ambience`], testo: [`Riequilibra la luce zona per zona: apre le parti scure e ravviva la scena.`, `Rebalances the light area by area: opens up the dark parts and livens up the scene.`] },
                { nome: [`Saturazione e Vividezza`, `Saturation and Vibrance`], testo: [`Rendono i colori più o meno intensi. La vividezza agisce di più su quelli spenti, quindi è più naturale.`, `Make colours more or less intense. Vibrance acts more on dull ones, so it looks more natural.`] },
                { nome: [`Alte luci, Ombre, Bianchi, Neri`, `Highlights, Shadows, Whites, Blacks`], testo: [`Cambiano solo le parti chiare o solo quelle scure.`, `Change only the light parts or only the dark ones.`] },
                { nome: [`Temperatura, Tinta, Tonalità`, `Temperature, Tint, Hue`], testo: [`<b>Temperatura</b> va dall'azzurro al giallo, <b>Tinta</b> dal verde al viola. <b>Tonalità</b> sostituisce i colori facendoli girare.`, `<b>Temperature</b> goes from blue to yellow, <b>Tint</b> from green to purple. <b>Hue</b> replaces the colours by rotating them.`] },
                { sotto: [`Curve e Colori`, `Curves and Colours`] },
                { nome: [`Curve`, `Curves`], testo: [`La linea decide quanto è chiaro ogni punto: a sinistra le ombre, a destra le alte luci. Tocca la linea e trascina in su per schiarire, in giù per scurire. Per togliere un punto trascinalo fuori dal riquadro. <b>Rosso</b>, <b>Verde</b> e <b>Blu</b> cambiano un solo canale.`, `The line decides how light each point is: shadows on the left, highlights on the right. Tap the line and drag up to lighten, down to darken. To remove a point drag it out of the box. <b>Red</b>, <b>Green</b> and <b>Blue</b> change a single channel.`] },
                { nome: [`Colori`, `Colours`], testo: [`Cambia un colore alla volta: per esempio scegli <b>Azzurro</b> o <b>Blu</b> per il cielo e muovi Tonalità, Saturazione e Luminosità. Gli altri colori restano com'erano.`, `Changes one colour at a time: for example choose <b>Light blue</b> or <b>Blue</b> for the sky and move Hue, Saturation and Brightness. The other colours stay as they were.`] },
                { nome: [`Copia valori e Incolla valori`, `Copy values and Paste values`], testo: [`In fondo alla fila di icone. Portano tutte le regolazioni, filtro compreso, su un altro livello, un'altra maschera o un altro progetto.`, `At the end of the icon row. They carry all the adjustments, filter included, to another layer, another mask or another project.`] },
                { sotto: [`Struttura`, `Structure`] },
                { nome: [`Struttura`, `Structure`], testo: [`Fa risaltare la trama delle cose, come stoffa, legno e pietra. Sotto zero la ammorbidisce.`, `Brings out the texture of things, such as fabric, wood and stone. Below zero it softens it.`] },
                { nome: [`Nitidezza`, `Sharpness`], testo: [`Rende più netti i bordi sottili. Se esageri si vede la grana.`, `Makes fine edges crisper. If you overdo it, grain shows up.`] },
                { sotto: [`Filtri`, `Filters`] },
                { testo: [`Scegline uno dalle anteprime, fatte con la tua immagine, e regola l'<b>Intensità</b>: a 50 il filtro è normale, a 100 è molto più forte, a 0 non si vede. <b>Originale</b> lo toglie.`, `Choose one from the previews, made with your own image, and set the <b>Strength</b>: at 50 the filter is normal, at 100 much stronger, at 0 it does not show. <b>Original</b> removes it.`] }
            ]
        },
        {
            titolo: [`Vignettatura`, `Vignette`],
            righe: [
                { testo: [`Si trova in <b>Luci</b>. Scurisce o schiarisce i bordi per portare lo sguardo dove vuoi tu. Il contorno tratteggiato racchiude la zona che non cambia.`, `It is in <b>Light</b>. Darkens or lightens the edges to draw the eye where you want. The dashed outline encloses the area that does not change.`] },
                { nome: [`Il punto al centro`, `The centre point`], testo: [`Trascinalo per spostare la vignettatura, per esempio su un viso.`, `Drag it to move the vignette, for example onto a face.`] },
                { nome: [`I punti sui lati`, `The side points`], testo: [`Trascinali per allargarla o stringerla. È come cambiare <b>Larghezza</b> e <b>Altezza</b> con il cursore.`, `Drag them to widen or narrow it. It is the same as changing <b>Width</b> and <b>Height</b> with the slider.`] },
                { nome: [`Intensità`, `Strength`], testo: [`Sotto zero i bordi diventano scuri, sopra zero chiari. A zero la vignettatura non c'è.`, `Below zero the edges get dark, above zero light. At zero there is no vignette.`] },
                { nome: [`Sfumatura`, `Feather`], testo: [`Quanto è graduale il passaggio.`, `How gradual the transition is.`] },
                { nome: [`Forma e Rotazione`, `Shape and Rotation`], testo: [`<b>Forma</b> va dall'ellisse, a 0, al rettangolo, a 100. <b>Rotazione</b> la inclina.`, `<b>Shape</b> goes from an ellipse, at 0, to a rectangle, at 100. <b>Rotation</b> tilts it.`] }
            ]
        },
        {
            titolo: [`Correzione`, `Healing`],
            righe: [
                { testo: [`Toglie macchie, fili e piccoli oggetti. In Globale funziona se c'è una sola immagine; se i livelli sono di più, passa a <b>Livelli</b> e scegli quello da correggere.`, `Removes spots, wires and small objects. In Global it works when there is a single image; with more layers, switch to <b>Layers</b> and select the one to fix.`] },
                { nome: [`Correzione`, `Healing`], testo: [`Passa il dito su quello che vuoi togliere: diventa rosa, poi si riempie con pezzi presi attorno. Tieni la <b>Dimensione</b> poco più grande della macchia; la <b>Morbidezza</b> sfuma il bordo della correzione. Se non ti convince, annulla e riprova con una passata più piccola.`, `Swipe over what you want to remove: it turns pink, then it is filled with pieces taken from around it. Keep the <b>Size</b> just a little larger than the spot; <b>Softness</b> blends the edge of the fix. If you are not happy, undo and try again with a smaller stroke.`] },
                { nome: [`Timbro`, `Clone`], testo: [`Copia una zona in un'altra. Tocca prima la zona da copiare, poi passa il dito dove la vuoi: la croce gialla mostra da dove sta copiando. Per cambiare zona tocca <b>Scegli un'altra zona da copiare</b>.`, `Copies one area onto another. First tap the area to copy, then swipe where you want it: the yellow cross shows where it is copying from. To change area tap <b>Choose another area to copy</b>.`] }
            ]
        },
        {
            titolo: [`Gomma e Disegna`, `Eraser and Draw`],
            righe: [
                { nome: [`Dimensione e Morbidezza`, `Size and Softness`], testo: [`Mentre muovi i cursori vedi la punta com'è davvero. A morbidezza 0 il bordo è netto, a 50 sfuma dalla metà, a 100 sfuma già dal centro.`, `While you move the sliders you see the real tip. At softness 0 the edge is sharp, at 50 it fades from halfway, at 100 it fades from the centre.`] },
                { nome: [`Lavorare da vicino`, `Working up close`], testo: [`Con due dita ingrandisci e sposti la vista, con uno usi la punta. La dimensione della punta sullo schermo non cambia, quindi da vicino sei più preciso.`, `Zoom and move the view with two fingers, use the tip with one. The tip stays the same size on screen, so up close you are more precise.`] },
                { sotto: [`Gomma`, `Eraser`] },
                { testo: [`Si trova in <b>Livelli</b> e lavora sul livello scelto: dove cancelli si vede quello che c'è sotto.`, `It is in <b>Layers</b> and works on the selected layer: where you erase, you see what is underneath.`] },
                { nome: [`Cancella e Ripristina`, `Erase and Restore`], testo: [`<b>Ripristina</b> fa tornare le parti cancellate, anche riaprendo il progetto un altro giorno. <b>Ripristina tutto</b> le fa tornare tutte insieme.`, `<b>Restore</b> brings back the erased parts, even if you reopen the project another day. <b>Restore all</b> brings them all back at once.`] },
                { sotto: [`Disegna`, `Draw`] },
                { testo: [`Ogni segno è un livello a sé: lo sposti, lo ruoti e ne cambi i valori quando vuoi, anche riaprendo il progetto un altro giorno.`, `Each mark is a layer of its own: you can move it, rotate it and change its values whenever you like, even if you reopen the project another day.`] },
                { nome: [`Modificare un disegno`, `Editing a drawing`], testo: [`In <b>Livelli</b> scegli il disegno e tocca <b>Disegna</b>: il pannello mostra i suoi valori e li cambi. I disegni fatti con le versioni precedenti alla 1.00.021 si possono solo spostare, ingrandire e ruotare.`, `In <b>Layers</b> select the drawing and tap <b>Draw</b>: the panel shows its values and you can change them. Drawings made with versions before 1.00.021 can only be moved, enlarged and rotated.`] },
                { nome: [`Più segni di seguito`, `Several marks in a row`], testo: [`Appena fatta, una linea o una forma resta scelta, con il riquadro attorno, e i valori valgono per lei. Per farne un'altra trascina fuori dal riquadro, oppure tocca <b>+ Nuovo</b> e scegli i valori prima di disegnare. Col pennello si continua a disegnare senza riquadro.`, `Once drawn, a line or a shape stays selected, with a frame around it, and the values apply to it. To draw another one drag outside the frame, or tap <b>+ New</b> and choose the values before drawing. With the brush you keep drawing without a frame.`] },
                { nome: [`Spostare, allungare e ruotare`, `Moving, stretching and rotating`], testo: [`Trascina il segno scelto per spostarlo. Gli angoli del riquadro lo ingrandiscono, i lati lo allungano senza deformare la linea, la maniglia staccata lo ruota. Per ruotarlo c'è anche il cursore <b>Rotazione</b>.`, `Drag the selected mark to move it. The corners of the frame enlarge it, the sides stretch it without distorting the line, the separate handle rotates it. You can also rotate it with the <b>Rotation</b> slider.`] },
                { nome: [`Le forme`, `The shapes`], testo: [`Pennello, linea, freccia, rettangolo, cerchio, triangolo, poligono, stella e cuore. Per le ultime sei scegli anche <b>Contorno</b> o <b>Pieno</b>. La morbidezza vale solo per il pennello.`, `Brush, line, arrow, rectangle, circle, triangle, polygon, star and heart. For the last six you also choose <b>Outline</b> or <b>Filled</b>. Softness applies only to the brush.`] },
                { nome: [`Poligono e Vertici`, `Polygon and Points`], testo: [`Il poligono ha da 3 a 12 <b>Lati</b>. Con il triangolo o il poligono scelto tocca <b>Vertici</b>: trascini ogni punta dove vuoi e ottieni forme irregolari. Dai pallini piccoli, a metà dei lati, nasce un vertice nuovo; per toglierne uno portalo sopra quello vicino. Tocca di nuovo <b>Vertici</b> per tornare al riquadro.`, `The polygon has 3 to 12 <b>Sides</b>. With a triangle or polygon selected tap <b>Points</b>: drag each corner where you like to get irregular shapes. The small dots, halfway along the sides, create a new point; to remove one drag it onto the next. Tap <b>Points</b> again to go back to the frame.`] },
                { nome: [`Contagocce`, `Eyedropper`], testo: [`L'ultimo riquadro dei colori prende un colore dall'immagine: toccalo, poi trascina il dito e alzalo sul colore che vuoi. C'è in tutti gli strumenti che usano un colore.`, `The last colour box picks a colour from the image: tap it, then drag your finger and lift it on the colour you want. It is in every tool that uses a colour.`] },
                { nome: [`Colore e Opacità`, `Colour and Opacity`], testo: [`Il riquadro sfumato ne apre uno qualsiasi. Con l'opacità bassa si vede l'immagine sotto il tratto.`, `The rainbow box lets you pick any colour. With low opacity the image shows through the stroke.`] }
            ]
        },
        {
            titolo: [`Sfondo`, `Background`],
            righe: [
                { testo: [`Toglie lo sfondo. In Globale serve una sola immagine, in Livelli lavora sul livello scelto. <b>Generico</b> tiene quello che risalta di più: un animale, un oggetto, anche una persona. <b>Persona</b> cerca solo figure umane ed è più preciso sui ritratti. Puoi provarli tutti e due prima di confermare, e tenendo il dito fermo sull'immagine la rivedi intera.`, `Removes the background. In Global it needs a single image, in Layers it works on the selected layer. <b>Generic</b> keeps what stands out most: an animal, an object, a person too. <b>Person</b> looks only for human figures and is more precise on portraits. You can try both before confirming, and keeping your finger still on the image shows it whole again.`] },
                { nome: [`Inverti`, `Invert`], testo: [`Compare quando il soggetto è stato trovato: tiene lo sfondo e nasconde il soggetto. Toccalo di nuovo per tornare indietro.`, `Appears once the subject has been found: it keeps the background and hides the subject. Tap it again to go back.`] },
                { nome: [`La prima volta`, `The first time`], testo: [`Scarica i file che gli servono, fino a 60 MB, meglio con il Wi-Fi. Poi restano sul dispositivo e funziona anche senza rete. L'immagine non viene inviata a nessuno.`, `It downloads the files it needs, up to 60 MB, preferably over Wi-Fi. They then stay on the device and it also works offline. The image is never sent to anyone.`] },
                { nome: [`Correggere il ritaglio`, `Fixing the cutout`], testo: [`Lo sfondo è solo nascosto: con la <b>Gomma</b> cancelli quello che è rimasto e con <b>Ripristina</b> fai tornare i pezzi mancanti. Le parti cancellate restano cancellate anche se ripeti Sfondo: per ripartire dall'immagine intera usa <b>Ripristina tutto</b>.`, `The background is only hidden: with the <b>Eraser</b> you erase what is left and with <b>Restore</b> you bring back missing parts. Erased parts stay erased even if you repeat Background: to start again from the whole image use <b>Restore all</b>.`] },
                { passi: [`Mettere un colore dietro a una persona`, `Putting a colour behind a person`], lista: [
                    [`Togli lo sfondo all'immagine e conferma.`, `Remove the background from the image and confirm.`],
                    [`Tocca <b>Livelli</b>, poi il <b>+</b>, e scegli <b>Livello colorato</b>. Scegli il colore e conferma.`, `Tap <b>Layers</b>, then <b>+</b>, and choose <b>Colour layer</b>. Pick the colour and confirm.`],
                    [`Tocca di nuovo <b>Livelli</b> e trascina il livello colorato sotto l'immagine, dalle tre righe.`, `Tap <b>Layers</b> again and drag the colour layer below the image, by its three lines.`]
                ] }
            ]
        },
        {
            titolo: [`Maschere`, `Masks`],
            righe: [
                { testo: [`Una maschera è una zona dell'immagine con le sue regolazioni: per esempio lo sfondo più scuro e il viso più chiaro. Il pulsante <b>Maschera</b> si trova in basso dentro <b>Luci</b> e <b>Filtri</b>, sia in Globale sia in Livelli.`, `A mask is an area of the image with its own adjustments: for example a darker background and a brighter face. The <b>Mask</b> button is at the bottom inside <b>Light</b> and <b>Filters</b>, both in Global and in Layers.`] },
                { passi: [`Regolare solo una zona`, `Adjusting only one area`], lista: [
                    [`Apri <b>Luci</b> o <b>Filtri</b> e tocca <b>Maschera</b>.`, `Open <b>Light</b> or <b>Filters</b> and tap <b>Mask</b>.`],
                    [`Scegli <b>Soggetto</b>, <b>Sfondo</b> o <b>Oggetto</b>. La zona scelta si colora di rosa.`, `Choose <b>Subject</b>, <b>Background</b> or <b>Object</b>. The selected area turns pink.`],
                    [`Conferma: la maschera compare in alto nel pannello, già scelta. Le regolazioni che fai adesso valgono solo lì.`, `Confirm: the mask appears at the top of the panel, already selected. The adjustments you make now apply only there.`]
                ] },
                { nome: [`Soggetto e Sfondo`, `Subject and Background`], testo: [`Cercano da soli, come in Sfondo: <b>Generico</b> per quello che risalta di più, <b>Persona</b> per i ritratti.`, `They search by themselves, as in Background: <b>Generic</b> for what stands out most, <b>Person</b> for portraits.`] },
                { nome: [`Oggetto`, `Object`], testo: [`Tocca l'oggetto, o passaci sopra il dito. Se manca un pezzo toccalo, se ce n'è uno in più scegli <b>Togli</b> e toccalo. La prima volta scarica circa 45 MB.`, `Tap the object, or run your finger over it. If a piece is missing tap it, if there is one too many choose <b>Remove</b> and tap it. The first time it downloads about 45 MB.`] },
                { nome: [`Migliora selezione oggetto`, `Improve object selection`], testo: [`Compare dopo aver toccato un oggetto: lo analizza di nuovo guardandolo da vicino. Serve soprattutto con gli oggetti piccoli e richiede un po' più di tempo. Se prima era meglio, tocca <b>Annulla</b> in alto.`, `Appears after you tap an object: it analyses it again from up close. It helps most with small objects and takes a little longer. If it was better before, tap <b>Undo</b> at the top.`] },
                { nome: [`Inverti`, `Invert`], testo: [`Compare quando c'è una zona selezionata: seleziona tutto il resto al suo posto. Toccalo di nuovo per tornare indietro.`, `Appears once an area is selected: it selects everything else instead. Tap it again to go back.`] },
                { nome: [`Correggere`, `Correcting`], testo: [`Con <b>Pennello</b> dipingi a mano, con <b>Tocchi</b> aggiungi o togli un oggetto intero. <b>Morbidezza</b> sfuma il passaggio tra la zona e il resto. Per correggerla più avanti, scegli la maschera e tocca di nuovo <b>Maschera</b>: lì trovi anche <b>Elimina la maschera</b>.`, `With <b>Brush</b> you paint by hand, with <b>Taps</b> you add or remove a whole object. <b>Softness</b> blends the area into the rest. To correct it later, select the mask and tap <b>Mask</b> again: <b>Delete mask</b> is there too.`] },
                { nome: [`Più maschere`, `Several masks`], testo: [`Con <b>+ Nuova</b> ne aggiungi altre, fino a 8 per ogni livello e in Globale. <b>Tutto</b> torna alle regolazioni di tutta l'immagine.`, `With <b>+ New</b> you add more, up to 8 for each layer and in Global. <b>Everything</b> goes back to the adjustments for the whole image.`] },
                { nome: [`Copia in un nuovo livello`, `Copy to a new layer`], testo: [`Stacca quello che hai selezionato e lo mette in un livello nuovo, da spostare o ingrandire. L'immagine sotto non cambia. La maschera non serve confermarla.`, `Takes what you selected and puts it in a new layer, to move or enlarge. The image below does not change. There is no need to confirm the mask.`] },
                { nome: [`Disegnare dentro una maschera`, `Drawing inside a mask`], testo: [`Se nel progetto c'è almeno una maschera, in <b>Disegna</b> compare la scelta della zona: il disegno non esce da lì.`, `If the project has at least one mask, <b>Draw</b> lets you choose the area: the drawing stays inside it.`] }
            ]
        },
        {
            titolo: [`Testo e fumetti`, `Text and speech bubbles`],
            righe: [
                { passi: [`Aggiungere una scritta`, `Adding text`], lista: [
                    [`Tocca <b>Testo</b> e scrivi.`, `Tap <b>Text</b> and type.`],
                    [`Scegli carattere, colore, contorno e ombra dalle schede.`, `Choose font, colour, outline and shadow from the tabs.`],
                    [`Se vuoi la nuvoletta, scegline una dalla scheda <b>Fumetto</b>.`, `If you want a bubble, choose one from the <b>Speech bubble</b> tab.`],
                    [`Trascina la scritta dove vuoi e conferma.`, `Drag the text where you want it and confirm.`]
                ] },
                { nome: [`Cambiare una scritta`, `Changing text`], testo: [`In Livelli sceglila e tocca di nuovo <b>Testo</b>: si riaprono le schede, e in <b>Testo</b> trovi <b>Cambia il testo</b> e l'allineamento.`, `In Layers select it and tap <b>Text</b> again: the tabs reopen, and under <b>Text</b> you find <b>Edit text</b> and the alignment.`] },
                { nome: [`Scritte curve`, `Curved text`], testo: [`Nella scheda <b>Curva</b>: sopra zero la scritta fa un arco verso l'alto, sotto zero verso il basso. A 100 o a -100 fa un cerchio intero. Non vale per i fumetti.`, `In the <b>Curve</b> tab: above zero the text arches upwards, below zero downwards. At 100 or -100 it makes a full circle. It does not apply to speech bubbles.`] },
                { nome: [`Scheda Fumetto`, `Speech bubble tab`], testo: [`Riquadro, fumetto, pensiero o urlo, con il suo colore. <b>Direzione</b> gira la punta, <b>Punta</b> la allunga. La scritta resta ferma.`, `Box, speech bubble, thought or shout, with its own colour. <b>Direction</b> turns the tail, <b>Tail</b> makes it longer. The text stays still.`] },
                { nome: [`Ingrandire`, `Enlarging`], testo: [`La scritta resta nitida anche quando la ingrandisci.`, `Text stays sharp even when you enlarge it.`] }
            ]
        },
        {
            titolo: [`Forma e misure`, `Shape and size`],
            righe: [
                { nome: [`Ritaglia`, `Crop`], testo: [`Trascina i lati, gli angoli o tutto il riquadro, libero o con una proporzione fissa. In Globale taglia l'immagine, in Livelli solo il livello scelto: in quel caso riaprendo Ritaglia puoi riallargarlo.`, `Drag the sides, the corners or the whole frame, freely or with a fixed ratio. In Global it crops the image, in Layers only the selected layer: in that case you can reopen Crop and widen it again.`] },
                { nome: [`Rotazione`, `Rotation`], testo: [`In Globale è dentro <b>Ritaglia</b> e ruota tutta l'immagine, in Livelli è dentro <b>Posiziona</b> e ruota il livello scelto. Raddrizza o inclina fino a 45° per parte, un decimo di grado alla volta. Per angoli più grandi parti da <b>Ruota 90°</b>. In Ritaglia il riquadro si stringe da solo per lasciare fuori gli angoli vuoti.`, `In Global it is inside <b>Crop</b> and rotates the whole image, in Layers it is inside <b>Position</b> and rotates the selected layer. It straightens or tilts up to 45° each way, a tenth of a degree at a time. For larger angles start from <b>Rotate 90°</b>. In Crop the frame shrinks by itself to leave out the empty corners.`] },
                { nome: [`Le griglie`, `The grids`], testo: [`In Ritaglia c'è sempre una griglia fitta, con 10 linee orizzontali e 10 verticali, per allineare orizzonte e muri. Con gli altri strumenti compare mentre ruoti. In <b>Setup</b> puoi attivare anche la regola dei terzi, che si vede con tutti gli strumenti. Le griglie non finiscono nell'immagine salvata.`, `Crop always shows a fine grid, with 10 horizontal and 10 vertical lines, to line up the horizon and walls. With the other tools it appears while you rotate. In <b>Setup</b> you can also turn on the rule of thirds, which shows with every tool. The grids are not part of the saved image.`] },
                { nome: [`Prospettiva`, `Perspective`], testo: [`È dentro <b>Ritaglia</b>. <b>Inclina</b> raddrizza palazzi e pareti con due cursori. Con <b>4 punti</b> porti i punti sugli angoli di un foglio, di un quadro o di una facciata: quando confermi diventa un rettangolo diritto. In Globale serve una sola immagine.`, `It is inside <b>Crop</b>. <b>Tilt</b> straightens buildings and walls with two sliders. With <b>4 points</b> you drag the points to the corners of a sheet, a picture or a building: when you confirm it becomes a straight rectangle. In Global it needs a single image.`] },
                { nome: [`Ruota 90° e Specchia`, `Rotate 90° and Flip`], testo: [`In Globale sono dentro <b>Ritaglia</b> e girano tutta l'immagine, in Livelli sono dentro <b>Posiziona</b> e girano solo il livello scelto.`, `In Global they are inside <b>Crop</b> and turn the whole image, in Layers they are inside <b>Position</b> and turn only the selected layer.`] },
                { sotto: [`In Globale`, `In Global`] },
                { nome: [`Espandi`, `Expand`], testo: [`Allarga l'immagine oltre i suoi bordi. Trascina i lati verso fuori oppure scegli un formato. Trascinando dentro il riquadro sposti l'immagine. <b>Intelligente</b> riempie la parte nuova copiando quello che c'è vicino al bordo, <b>Bianco</b>, <b>Nero</b> e <b>Colore</b> la riempiono di una tinta.`, `Extends the image beyond its edges. Drag the sides outwards or choose a format. Drag inside the frame to move the image. <b>Smart</b> fills the new part by copying what is near the edge, <b>White</b>, <b>Black</b> and <b>Colour</b> fill it with a plain colour.`] },
                { nome: [`Quando Intelligente riesce bene`, `When Smart works well`], testo: [`Con cielo, mare, prati, muri e sfondi sfocati. Se il bordo taglia una persona o un oggetto non può inventare la parte che manca. Meglio espandere poco per volta. Lavora sul dispositivo, senza scaricare niente.`, `With sky, sea, grass, walls and blurred backgrounds. If the edge cuts a person or an object it can't invent the missing part. It is better to expand a little at a time. It works on your device and downloads nothing.`] },
                { nome: [`Espandi con più livelli`, `Expand with several layers`], testo: [`Si allarga il livello più in basso, che deve essere un'immagine. Gli altri restano al loro posto. Le regolazioni di tutta l'immagine valgono anche per la parte nuova.`, `The bottom layer is extended, and it must be an image. The others stay in place. Adjustments to the whole image also apply to the new part.`] },
                { nome: [`Tela`, `Canvas`], testo: [`Cambia il colore di fondo e le misure. <b>Tutta l'immagine</b> ingrandisce o riduce anche i livelli, <b>Solo la tela</b> aggiunge o toglie spazio attorno.`, `Changes the background colour and the size. <b>Whole image</b> scales the layers too, <b>Canvas only</b> adds or removes space around.`] },
                { sotto: [`In Livelli`, `In Layers`] },
                { nome: [`Posiziona`, `Position`], testo: [`Serve a sistemare un livello, se non è bloccato. <b>Rotazione</b>, <b>Ruota 90°</b> e <b>Specchia</b> lo girano, <b>Centra</b> lo porta al centro. <b>Adatta</b> lo fa stare tutto nella tela, <b>Riempi</b> la copre tutta, <b>Proporzioni originali</b> toglie gli allungamenti.`, `It arranges a layer, if it is not locked. <b>Rotation</b>, <b>Rotate 90°</b> and <b>Flip</b> turn it, <b>Centre</b> moves it to the centre. <b>Fit</b> makes it fit inside the canvas, <b>Fill</b> covers all of it, <b>Original proportions</b> removes any stretching.`] }
            ]
        },
        {
            titolo: [`Bordi`, `Borders`],
            righe: [
                { testo: [`In <b>Livelli</b> valgono per il livello scelto, in <b>Globale</b> per tutta l'immagine, dove ci sono solo Cornice e Angoli. Si possono cambiare o togliere in ogni momento.`, `In <b>Layers</b> they apply to the selected layer, in <b>Global</b> to the whole image, where only Frame and Corners are available. You can change or remove them at any time.`] },
                { nome: [`Contorno`, `Outline`], testo: [`Una linea attorno al soggetto, come un adesivo. Funziona sulle immagini senza sfondo: prima usa <b>Sfondo</b> o copia una selezione. Per le scritte, Contorno e Ombra sono in <b>Testo</b>.`, `A line around the subject, like a sticker. It works on images without a background: first use <b>Background</b> or copy a selection. For text, Outline and Shadow are in <b>Text</b>.`] },
                { nome: [`Ombra`, `Shadow`], testo: [`Scegli intensità, distanza, morbidezza, direzione e colore. La direzione non cambia se ruoti il livello.`, `Choose strength, distance, softness, direction and colour. The direction does not change if you rotate the layer.`] },
                { nome: [`Cornice e Angoli`, `Frame and Corners`], testo: [`La cornice sta dentro i bordi. Gli angoli arrotondati restano trasparenti nel PNG e diventano bianchi nel JPG.`, `The frame sits inside the edges. Rounded corners stay transparent in PNG and turn white in JPG.`] }
            ]
        },
        {
            titolo: [`Ordinare i livelli`, `Arranging layers`],
            righe: [
                { testo: [`In Livelli tocca il pulsante <b>Livelli</b> nella barra: il primo della lista è quello che sta davanti.`, `In Layers tap the <b>Layers</b> button in the bar: the first in the list is the one in front.`] },
                { icona: `<path d="M12 5 v14 M5 12 h14"/>`, nome: [`Aggiungere un livello`, `Adding a layer`], testo: [`Scegli tra <b>Immagine</b>, <b>Livello vuoto</b> e <b>Livello colorato</b>. Vuoto e colorato sono grandi come tutta l'immagine e si mettono subito sopra il livello scelto. Quello vuoto non si vede: per sceglierlo usa la lista. Per cambiare il colore dopo, scegli il livello e tocca <b>Colore</b> nella barra.`, `Choose between <b>Image</b>, <b>Empty layer</b> and <b>Colour layer</b>. Empty and colour layers are as big as the whole image and go just above the selected layer. The empty one cannot be seen: select it from the list. To change the colour later, select the layer and tap <b>Colour</b> in the bar.`] },
                { nome: [`Sfumature`, `Gradients`], testo: [`Un livello colorato può passare da un colore a un altro. Scegli il livello, tocca <b>Colore</b>, poi <b>Sfumatura diritta</b> o <b>Sfumatura rotonda</b> e il secondo colore. Con il riquadro a scacchi la sfumatura finisce nel trasparente.`, `A colour layer can go from one colour to another. Select the layer, tap <b>Colour</b>, then <b>Straight gradient</b> or <b>Round gradient</b> and the second colour. With the checkered box the gradient fades to transparent.`] },
                { icona: `<rect x="3.5" y="4" width="7" height="7" rx="1.5"/><path d="M5.3 7.5 l1.3 1.3 2.3-2.600"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M14 7.5 h7 M14 17 h7"/>`, nome: [`Più livelli insieme`, `Several layers together`], testo: [`Tocca questo pulsante e scegli i livelli. Sull'immagine si spostano, si ingrandiscono e si ruotano insieme, e in basso trovi <b>Allinea</b>, <b>Duplica</b> ed <b>Elimina</b>. <b>Fine</b> li lascia. I livelli bloccati non si possono scegliere.`, `Tap this button and select the layers. On the image they move, scale and rotate together, and at the bottom you find <b>Align</b>, <b>Duplicate</b> and <b>Delete</b>. <b>Done</b> releases them. Locked layers cannot be selected.`] },
                { icona: `<path d="M5 8 h14 M5 12 h14 M5 16 h14"/>`, nome: [`Cambiare ordine`, `Changing the order`], testo: [`Trascina un livello dalle tre righe.`, `Drag a layer by its three lines.`] },
                { icona: `<path d="M2.5 12 C6 6 18 6 21.5 12 18 18 6 18 2.5 12 Z"/><circle cx="12" cy="12" r="2.8"/>`, nome: [`Nascondi`, `Hide`], testo: [`L'occhio nasconde o mostra il livello. Un livello nascosto non compare nell'immagine salvata.`, `The eye hides or shows the layer. A hidden layer does not appear in the saved image.`] },
                { icona: `<rect x="5.5" y="11" width="13" height="9" rx="2"/><path d="M8.5 11 V8 a3.5 3.5 0 0 1 7 0 v3"/>`, nome: [`Blocca`, `Lock`], testo: [`Il livello non si sposta più per sbaglio. L'immagine di partenza è già bloccata: per muoverla sceglila dalla lista e tocca <b>Sblocca</b>.`, `The layer can no longer be moved by mistake. The starting image is already locked: to move it select it in the list and tap <b>Unlock</b>.`] },
                { icona: `<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 5 H6.500 A2 2 0 0 0 4.500 7 v9"/>`, nome: [`Duplica`, `Duplicate`], testo: [`Mette una copia del livello scelto subito sopra, un po' spostata. La copia è sbloccata, anche se il livello di partenza è bloccato.`, `Places a copy of the selected layer just above it, slightly shifted. The copy is unlocked, even if the original layer is locked.`] },
                { nome: [`Unisci sotto`, `Merge down`], testo: [`Fa del livello scelto e di quello sotto un livello solo. Dopo non si possono più separare, se non con Annulla.`, `Turns the selected layer and the one below into a single layer. Afterwards they can only be separated with Undo.`] },
                { icona: `<path d="M5 7 h14 M9.500 7 V4.500 h5 V7 M7 7 l.8 12.500 h8.400 L17 7"/>`, nome: [`Elimina`, `Delete`], testo: [`Toglie il livello scelto, anche se è bloccato. Se hai sbagliato, torna indietro con Annulla.`, `Removes the selected layer, even if it is locked. If it was a mistake, go back with Undo.`] },
                { nome: [`Fusione`, `Blend`], testo: [`È nel pannello Livelli. Decide come il livello si mescola con quelli sotto. <b>Moltiplica</b> scurisce e fa sparire il bianco, <b>Scolora</b> schiarisce e fa sparire il nero, <b>Sovrapponi</b> aumenta il contrasto. Le altre si provano a occhio.`, `It is in the Layers panel. Decides how the layer mixes with those below. <b>Multiply</b> darkens and makes white disappear, <b>Screen</b> lightens and makes black disappear, <b>Overlay</b> adds contrast. Try the others by eye.`] }
            ]
        },
        {
            titolo: [`Salvare`, `Saving`],
            righe: [
                { testo: [`Tocca il pulsante con la freccia in giù. <b>Salva</b> mette l'immagine tra i file scaricati, <b>Condividi</b> la manda a un'altra app, se il dispositivo lo permette.`, `Tap the down arrow button. <b>Save</b> puts the image in your downloads, <b>Share</b> sends it to another app, if the device allows it.`] },
                { nome: [`PNG`, `PNG`], testo: [`Tiene tutta la qualità e le parti trasparenti.`, `Keeps full quality and the transparent parts.`] },
                { nome: [`JPG`, `JPG`], testo: [`Pesa meno, con la qualità che scegli: sotto il cursore leggi la dimensione del file. Le parti trasparenti diventano bianche.`, `Smaller, with the quality you choose: the file size is shown below the slider. Transparent parts turn white.`] },
                { nome: [`WebP`, `WebP`], testo: [`Di solito pesa meno del JPG e mantiene le parti trasparenti. È adatto ai siti, ma qualche programma vecchio non lo apre. Su iPhone non compare.`, `Usually smaller than JPG and keeps the transparent parts. Good for websites, but some old programs cannot open it. It does not appear on iPhone.`] },
                { nome: [`Misure`, `Size`], testo: [`Intera, metà o un quarto per lato. Con <b>Su misura</b> scrivi la larghezza o l'altezza, l'altra si calcola da sola.`, `Full, half or a quarter per side. With <b>Custom</b> you type the width or the height and the other is worked out for you.`] },
                { nome: [`Esporta in un file`, `Export to a file`], testo: [`Salva il progetto con tutti i livelli in un file <b>.bldbrush</b>. Per riaprirlo, anche su un altro dispositivo, tocca <b>Importa</b> nella pagina dei progetti.`, `Saves the project with all its layers in a <b>.bldbrush</b> file. To reopen it, on another device too, tap <b>Import</b> on the projects page.`] }
            ]
        },
        {
            titolo: [`Setup`, `Setup`],
            righe: [
                { nome: [`Installa`, `Install`], testo: [`Mette <b>bald brush</b> tra le app del dispositivo. Non compare se l'hai già aperto come app. Su iPhone usa Condividi, poi Aggiungi alla schermata Home.`, `Adds <b>bald brush</b> to the device's apps. It does not appear if you already opened it as an app. On iPhone use Share, then Add to Home Screen.`] },
                { nome: [`Tutorial`, `Tutorial`], testo: [`Apre queste pagine.`, `Opens these pages.`] },
                { nome: [`Memoria`, `Storage`], testo: [`Dice quanti progetti hai e quanto spazio occupano. Se cancelli i dati del browser i progetti si perdono: esporta in un file quelli importanti.`, `Shows how many projects you have and how much space they take. If you clear the browser's data the projects are lost: export the important ones to a file.`] },
                { nome: [`Griglia`, `Grid`], testo: [`Attiva o disattiva la regola dei terzi sull'immagine, con tutti gli strumenti. All'inizio è spenta.`, `Turns the rule of thirds on or off over the image, with every tool. It is off at first.`] },
                { nome: [`Lingua`, `Language`], testo: [`Italiano o inglese.`, `Italian or English.`] }
            ]
        }
    ]
};

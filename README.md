# TAXI UDINE — Turni in città

### Tutti i profili 3D · mobilità

I pedoni controllano il traffico prima di attraversare sulle strisce attive.
Le auto sulla stessa strada rallentano per lasciarli passare. In Arcade+
il traffico considera anche larghezza della strada e precedenza a destra:
sono regole simulate, senza dati sulla segnaletica dei singoli incroci.

Gli autobus si fermano presso le pensiline compatibili con il senso di marcia
e la larghezza della carreggiata. Le fermate usano i punti OpenStreetMap
presenti nella scena. Linee e orari del trasporto pubblico non sono riprodotti.
L'ora visiva regola anche l'affluenza all'esterno dei locali. In modalità
**ciclo** lampioni, finestre e insegne cambiano intensità con il crepuscolo.

Sui rettilinei a senso unico abbastanza larghi, alcune berline e utilitarie
possono sorpassare o accostare per una sosta di circa nove secondi. Spengono
fari e motore durante la sosta e aspettano che la corsia sia libera per ripartire.
Restano veicoli del traffico, separati dalle auto rubabili con `G`.

Quando un pedone della simulazione stradale cade vicino al taxi, se il tratto
è accessibile può arrivare un'ambulanza con due soccorritori. L'intervento è
locale: il mezzo percorre la strada dell'incidente, senza un itinerario
completo dall'ospedale. Le auto che seguono rallentano.

Test: `node tests/mobilita.cjs` e, con Chrome e Playwright, `node tests/fermate.cjs`,
`node tests/manovre.cjs` e `node tests/soccorsi.cjs`.

### Tutti i profili 3D · dove si parcheggia a Udine

Lo stradario (`M` / `Tab`) mostra un livello **SOSTA SU STRADA** attivabile con
l'omonimo pulsante. I dati sono locali e funzionano offline (`js/sosta-data.js`):

- **Zone blu SSM**: 121 tratti e 7 piazze riempite con i colori della tariffa
  (0,60 €/h azzurro, 1,00 €/h magenta, 1,20 €/h viola, 1,50 €/h blu) e
  152 parcometri (84 a 0,60 €/h, 30 a 1,00 €/h, 8 a 1,20 €/h, 30 a 1,50 €/h).
  Orario indicato: lunedì–sabato 08:00–13:00 e 14:30–20:00.
- **Aree di sosta a raso**: 5 aree (Ex Park Vascello, Teatro, Chiusaforte,
  Ex Macello, Colugna) con 12 punti e tariffa 0,40 €/h (forfait 2,00 €/giorno)
  oppure 0,60 €/h a Colugna.
- **Sosta su strada OSM**: 16 tratti con tag `parking:*` attivi, tracciati in
  verde tratteggiato.

Il pannello dello stradario elenca i parcometri pagati più vicini al taxi, le aree
di sosta e i tratti OSM più vicini, con distanza e tariffa. Il pulsante nasconde o
riattiva il livello e il pannello. Gli stalli riservati alle persone con disabilità
(mappa del Comune di Udine, 717 stalli) non sono conteggiati tra quelli liberi o
pagabili.

La generazione 3D consulta inoltre 382 tratti con regole laterali
OSM (`js/parking-data.js`, rigenerabile con `python3 tools/osm/bake_parking.py`).
Sui tratti abbinati esclude le auto dai lati vietati, riservati o con disposizione
non supportata. Dove è esplicita la sosta parallela, mantiene il lato reale;
le delimitazioni sono blu solo con `fee=yes`, bianche solo con `fee=no`.
I tag laterali delle strade non riportano la tariffa. Per le strisce in Extreme
e su iPhone si usano anche 48 poligoni OSM `parking=street_side` con `access=yes`
e `fee` esplicito (3 a pagamento, 45 gratuiti). Si colora il bordo solo dove
ricade nel poligono e c'è spazio: 22 aree compatibili prima dei controlli
su incroci e fermate. Il colore è una convenzione grafica basata sul pagamento.
La posizione dei singoli posti e l'occupazione restano simulate. Le zone tariffarie
SSM non autorizzano automaticamente nuovi stalli. Dove mancano regole OSM rimane
la generazione precedente. Anche le soste temporanee del traffico consultano i
divieti disponibili. Test delle corrispondenze: `node tests/parking.cjs`.

In Extreme con Arcade+ le auto in coda dietro a un veicolo fermo ripartono
con un breve ritardo individuale. `node tests/mobilita.cjs` verifica distanza
e ordine di ripartenza a 30, 60 e 120 Hz.

Fonti: mappa parcometri KML e mappa PDF delle zone a raso del **Sistema Sosta e
Mobilità SpA / Comune di Udine** (aggiornamento 10/2025), pagina SSM *Sosta a raso
Udine* consultata il 21/12/2026; tag `parking:*` dall'estratto OpenStreetMap locale
(© OpenStreetMap contributors, ODbL). La mappatura OSM è parziale e le mappe non
garantiscono disponibilità o regole aggiornate: verificare sempre la segnaletica.

Test: `node tests/sosta.cjs` (con Chrome e Playwright) controlla dati, pixel
dello stradario, pannello e pulsante di attivazione.

### Extreme desktop · dettagli e danni

`U` apre le quattro portiere del taxi da fermo. Dopo un urto, la portiera
colpita può aprirsi meno e inclinarsi. Un colpo forte nella zona dello
specchietto può staccarlo. Al termine della riparazione al distributore
o in garage si ripristinano carrozzeria, specchietti e sterzo.
Le crepe e i frammenti sono effetti grafici. Gli interni dettagliati
riguardano il taxi; le insegne commerciali generiche sono di fantasia.

`node tests/dettagli.cjs` controlla urto, riparazione e presenza delle
insegne in Chrome con Playwright. Un percorso di cartella come argomento
salva anche due immagini in modalità fotografia.

### Attività libere · Mac, iPhone, iPad e tablet in 3D

Su telefono e tablet scendi con **E** e avvicinati a Nico. Tocca **AZIONE** per parlare,
comprare, effettuare il lancio e riscuotere nelle rispettive tappe.
**CONSEGNA** serve per la pellicola. La modalità touch mantiene la grafica leggera.
In guida libera, a piedi, **MEZZI** permette di rubare una bici o un'auto vicina
e di recuperare il taxi. Alla guida del taxi **AUTO** apre i comandi di portiere,
cofano, bagagliaio, finestrino, frecce, lavaggio e foto. In foto trascina per
ruotare, usa **−/+** per lo zoom, **Filtro**, **Fuoco**, **Ora**, **Salva** ed **Esci**.
**VISTA** include abitacolo e cinema. In pausa puoi scegliere meteo, stagione e ora.
Vicino a una sede, **Entra** apre l'interno; le azioni locali mostrano nomi e costi.
Nei bar usa **ESPLORA** e **Al banco**. Durante una rissa compare **Parata**.

Il profilo grafico touch mantiene un raggio di caricamento ridotto, specchi e
particelle semplificati. Le regole di gioco restano attive anche cambiando qualità.
`node tests/profili.cjs` confronta tutti e sei i profili su Mac e con touch emulato.
`node tests/auto3d.cjs` verifica il passaggio ad Auto con una missione in corso
e una GPU simulata senza supporto per texture 4096. `node tests/parita.cjs` verifica i comandi touch.
Per emulare un iPad con Playwright usa, ad esempio,
`GTT_WEBKIT=1 GTT_DEVICE="iPad Pro 11 landscape" node tests/parita.cjs`.
Per provare la mobilità sul
profilo leggero usa `GTT_TOUCH=1` con `tests/fermate.cjs`, `tests/manovre.cjs`
e `tests/soccorsi.cjs`.
Il test `node tests/iphone.cjs` usa Chrome con touch emulato; passando una cartella
come argomento salva anche le schermate.

Apri **Visita Piazza Libertà** oppure **Circuito · guida libera**. In Piazza Libertà,
vicino all’anello arancione, trovi Nico e una bici arancione. Premi `E` da fermo per
scendere. La freccia indica la direzione rispetto al personaggio e il numero è la distanza
in unità di gioco.

- `G` a piedi: prendi la bici arancione o un’auto parcheggiata. I passanti si spostano e
  intervengono i vigili. `E` lascia il mezzo; `T` a piedi ti riporta al taxi.
- `X` vicino a Nico: parla, poi premi di nuovo per spendere 20 € e ottenere un lanciarazzi
  di scena. Raggiungi il set cinematografico **DA SAVIANO** in
  **Largo del Teatro**, scendi e premi
  `X` a 17–84 unità dal centro. Torna da Nico e premi `X` per riscuotere.
- `Y` vicino a Nico: ritira la pellicola. Premi `Y` a piedi presso il punto di consegna
  in Piazza Matteotti. La consegna è ripetibile e paga 25 €.

**Zaino a otto spicchi.** In guida libera, a piedi e all'aperto, tieni premuto
`Q` e sposta il mouse (oppure rotellina, frecce o `1–8`). Su touch trascina da **ZAINO** allo
spicchio desiderato. Il tempo rallenta al 18%. Rilascia per equipaggiare,
torna al centro per annullare. Usa `Z` o **USA**. Un tocco breve di `Q` para.
Le mani libere danno un pugno, la torcia si accende e si spegne, la fotocamera
salva un PNG senza interfaccia. Il kit monouso ripristina il passo normale
dopo una ferita in rissa. Pellicola e lanciarazzi si ottengono da Nico.

**Movimento e risse.** In guida libera, a piedi all'aperto, usa `Spazio` per
saltare e `V` per abbassarti o rialzarti. Su touch usa **Salta** e **Abbassati**.
Correre, saltare, colpire e parare consumano fiato. Cammina per recuperarlo.
Ogni pugno subito sottrae 20 punti salute; a zero rimani a terra per tre
secondi e ti rialzi con 60 punti. Il kit ripristina la salute a 100.

**Vigili.** Il furto della bici aggiunge una stella, quello di un'auto due.
Le aggressioni segnalate dai passanti aggiungono una stella, fino a cinque.
La ricerca continua anche a piedi. Fermati per due secondi vicino alla volante
per ridurre la multa. Da tre stelle puoi incontrare un posto di blocco:
in caso di arresto torni al taxi e il mezzo rubato in uso viene confiscato.

**Intervento in Largo del Teatro.** Dopo lo scoppio arrivano pompieri,
ambulanza e polizia. I mezzi seguono un percorso locale prestabilito.
Il traffico vicino rallenta e, dove possibile, inverte la marcia. Lo spegnimento
inizia dopo 16 secondi e termina dopo 38 secondi di simulazione all'aperto.
La facciata danneggiata e le macerie restano fino alla fine della sessione.
Test: `node tests/interventi.cjs`. In pausa si può disattivare la
vibrazione della telecamera. Il gioco rispetta anche «Riduci movimento».
Test desktop e touch: `node tests/zaino.cjs` (Chrome e Playwright).

Entrambi gli incarichi sono senza scadenza. La cassa iniziale di 40 €, le multe dei
furti e gli oggetti di queste attività durano una sessione e sono separati dalla carriera.
Le corse dei turni mantengono le scadenze. `C` cambia telecamera; `R` scorre le radio
con file locali e lo spegnimento. Le stazioni partono da una posizione casuale.

Arcade di guida e gestione del tempo in pixel art 16-bit, ambientato nella **Udine reale**:
strade, edifici, parchi, varchi ZTL e 30 luoghi simbolici della città sono ricavati dai dati
**OpenStreetMap** (© OpenStreetMap contributors, licenza ODbL).

Sali sul taxi, rispondi alla radio, arriva prima dei taxi rivali dal cliente, porta il passeggero
a destinazione e gestisci tassametro, mance, multe e orologio. Quattro turni da sbloccare, cinque
potenziamenti da comprare in officina, musica chiptune sintetizzata in tempo reale.

Nessuna build, nessuna dipendenza: solo HTML5 Canvas, JavaScript e Web Audio.

---

## Avvio

Dalla cartella del gioco:

```bash
python3 -m http.server 8791 --bind 127.0.0.1
```

Poi apri nel browser **http://127.0.0.1:8791/index.html** (va bene anche qualsiasi altro server
statico o l'apertura diretta di `index.html`, ma il server locale è consigliato).

> Non c'è nulla da installare: `js/mapdata.js` è già pronto e `index.html` carica gli script
> con normali tag `<script>`.

---

## Comandi

### Corse speciali, officina e città viva

Le chiamate alternano una corsa standard e tre richieste speciali, indicate nella scheda radio:

- **Urgente**: € 6 extra arrivando entro il tempo indicato, calcolato sul percorso.
  Il conto alla rovescia parte dalla salita del cliente.
- **Guida tranquilla**: € 5 extra senza collisioni con auto e con al massimo 4 secondi
  complessivi di derapata o velocità superiore a 160 km/h.
- **Commissioni**: due destinazioni consecutive; la prima aggiorna il percorso senza
  incassare, la seconda paga la corsa completa e € 7 extra.

Il bonus mancato non annulla il pagamento ordinario. La pausa congela i tempi.
La prima chiamata di ogni turno resta standard.

In **OFFICINA**, oltre a gomme, turbo e radar, trovi **freni rinforzati**
(+15% di frenata per livello) e **abitacolo comfort** (+€ 1 alla mancia massima
e +2 secondi di tolleranza nella guida tranquilla per livello), entrambi su tre livelli.
Le livree bianca, gialla, blu e verde si sbloccano una volta sola: lo sblocco costa
rispettivamente 0, 30, 60 e 90 crediti; dopo l'acquisto puoi riequipaggiarle gratis.
I salvataggi precedenti mantengono crediti, progressi e potenziamenti.

Ogni 45 secondi di turno cambia l'evento urbano: mercati e commissioni al mattino,
treni e uffici nell'ora di punta, aperitivi e spettacoli di sera, tifosi e navette
nel turno stadio. L'avviso indica luogo e distanza. Nel raggio di 950 unità mappa
il traffico rallenta al 62% della velocità normale, il numero desiderato di auto
sale di cinque e quello dei pedoni sale a 24; fuori zona resta più tranquillo.
Gli eventi non chiudono le strade e si fermano insieme al timer in pausa.

### La città in 3D

Il gioco si apre direttamente in 3D (`http://127.0.0.1:8791/`).
La vista ha edifici estrusi dalle sagome OSM, finestre, alberi, automobili
tridimensionali, ombre, percorso e varchi colorati. Le altezze degli edifici comuni sono
stimate dalla superficie del poligono OSM e dal tipo (chiesa/governo/scuola più alti,
appartamenti medi, case più basse). I tetti in coppi sono a padiglione o a falde secondo la pianta,
molti edifici del centro hanno portici ad archi e persiane. A terra ci sono lastricato, marciapiedi
e porfido nella ZTL; cordoli e strisce si interrompono agli incroci. Gli alberi sono di tre tipi
(platano, tiglio, cipresso) e il traffico comprende berline, utilitarie, furgoni e autobus.
I rivali sono taxi blu.

**Modelli 3D.** Persone animate di Quaternius (Ultimate Modular Men/Women) e auto di
[mint.gg](https://mint.gg) (generate con IA, senza marche), entrambi CC0, in `assets/models/people/` e
`assets/models/reali/`. Le auto hanno le ruote fisse; da lontano e in sosta se ne usa una versione
semplificata. L'autobus è invece costruito dal codice. In `assets/scaricati/` restano gli originali.

**Visuali e pugni.** `C` (su iPhone `VISTA`) alterna inseguimento, ravvicinata e panoramica. A piedi `F`
(`PUGNO`) colpisce un passante: cala la reputazione e alla terza volta di fila arriva la multa.

**Sbornia.** Si può guidare anche dopo aver bevuto: la vista è doppia e ondeggia, il taxi sbanda. Passa
guidando in circa un minuto e mezzo al massimo, oppure camminando.

**Storie di Udine.** Dalla seconda corsa di un turno la radio propone una missione a capitoli (cinque
in tutto): urti da evitare, un'auto da seguire, un fuggitivo, una corsa contro il tempo.

**Signore in ospedale.** Ogni tanto una signora anziana chiede un passaggio in ospedale: con una guida
dolce (niente urti, derapate o troppa velocità) paga il doppio.

**Audio registrato.** I 120 campioni aggiuntivi (circa 3,6 MB) funzionano offline una volta
completata la cache. Includono motori, pneumatici, porte, passi, sirene, vetri, fiamme,
acqua, pioggia e ambienti urbani. Il mixer regola distanza, direzione e attenuazione in
abitacolo, usa il Doppler per il traffico e varia i campioni ripetuti. Le registrazioni di
Roma, Pinerolo e Siena sono usate come ambientazione sonora del gioco. Le fonti, licenze
e modifiche si trovano nei [crediti](assets/sounds/registrazioni/CREDITI.md), accessibili
anche da **Volumi audio**. Verifica offline: `node tests/audio-reale.cjs`.

**Autoradio e voci.** `R` (su iPhone `RADIO`) cambia stazione. Passanti e clienti parlano con la sintesi
vocale del sistema.

**Serata con gli amici.** Dopo un bicchiere in un locale la compagnia propone, a turno: la spesa al
Despar (ricorda la lista), la pizza al Quadrifoglio, oppure riportare a casa un amico.

**Guida.** Sterzo progressivo, con aiuto che riallinea il taxi alla strada quando non si sterza
(si spegne dal menu di pausa).

**Colle del Castello.** Il rilievo è in `js/terrain.js`: il 3D solleva strade, edifici, auto e persone di circa 20 m
intorno al castello; in salita il taxi rallenta, in discesa accelera. Per aggiungere altre alture basta una riga in `HILLS`.

**Ponti e sottopassi.** `tools/osm/bake_levels.py` ricava da OpenStreetMap 13 ponti/cavalcavia e 7 sottopassi
(`js/levels.js`). Sui ponti la carreggiata sale con rampe, parapetti e pilastri e il taxi viaggia in quota; i
sottopassi sono coperti da un sovrappasso e la camera resta sotto la soletta. Dal taxi sul ponte non si scende.

**Ferrovia.** `tools/osm/bake_rail.py` estrae i binari dalle tessere OSM (`js/rail.js`). Dove la linea passa sopra un
sottopasso i binari salgono su un rilevato fino alla soletta; un treno percorre la linea principale.
Il navigatore usa anche i sottopassi, e le frecce del percorso salgono sui ponti.

**Altezze degli edifici.** `tools/osm/bake_heights.py` abbina a ogni edificio l'altezza reale dei tag OSM
(`height`, `building:levels`) in `js/heights.js`: 8956 edifici su 9610 hanno un'altezza vera, per gli altri resta la stima.

**Locali e folla.** Il quarto locale è «Dalla Stronza» (L'Osteria di Simonetta Venier), in Via Pradamano (civico 67): la mappa di gioco
finisce poco prima di quel numero, quindi il locale sta all'ultimo tratto disponibile della via. Davanti a tutti i locali c'è gente che beve, fuma e festeggia, fino in mezzo alla strada.
Al Bar Torriani la festa c'è solo di notte, con alieni di ogni tipo e un disco volante sopra il locale.

**Copertina.** La locandina «GTT · Tassista a Udine» (`icons/cover.jpg`) è lo sfondo della schermata iniziale: nitida a sinistra su schermi larghi,
centrata e scurita su schermi stretti, con una copia sfocata a tutto schermo dietro.

**Urti con la folla.** Sotto i 25 px/s (circa 27 km/h sul tachimetro) la gente davanti ai locali è solida e ferma il taxi; più veloci, cadono
(multa € 15). Se il taxi passa sopra chi è a terra, perde sangue (o gelatina verde, se è un alieno), si dimena e
resta una pozza; multa € 40 e i vigili si avvicinano. Chi assiste urla con i fumetti, scappa e poi torna al suo posto;
il clacson fa scansare chi sta davanti al taxi. Chi è stato investito sparisce dopo un po' e la folla si ripopola.

**Palazzi a relazione.** Molti palazzi del centro (Via dei Torriani, Via Vittorio Veneto) in OpenStreetMap sono disegnati come
relazioni multipoligono, che prima venivano scartate: `fetch_osm.py` ora le ricompone (+145 edifici, aggiunti in coda così gli
indici dei monumenti non cambiano). I cortili interni restano pieni.

**Passaggi a livello.** Sulla linea del treno (18 passaggi in mappa, 6 sulla tratta percorsa dal treno) le sbarre si abbassano
prima che passi, con lampeggianti e campanello; il treno e le sbarre fermano il taxi e il traffico.

**Facciate e notte.** Tre famiglie di edifici (tradizionali, moderni a tetto piano, capannoni), finestre accese a caso la sera,
fari del taxi e di tutte le auto. In Piazza Primo Maggio i platani del parco sono in filari lungo il perimetro.

**Arredo urbano.** Lampioni, panchine, cestini, fontane, semafori, fermate, dissuasori, rastrelliere e
monumenti stanno dove li segnala OpenStreetMap (`python3 tools/osm/bake_furniture.py` li rigenera).

**iPhone.** Sugli schermi tattili compaiono i pulsanti di guida e a piedi (`?touch=1` li forza anche sul
computer); si gioca in orizzontale. Per provarlo sulla rete di casa: `python3 avvia-per-iphone.py`, poi
apri l'indirizzo stampato in Safari e scegli Condividi → «Aggiungi alla schermata Home». L'uso offline
funziona solo se il gioco è pubblicato su un indirizzo HTTPS.

**A piedi (solo 3D).** `E` per scendere, `Shift` per correre, trascina con il mouse per guardarti
intorno. Le persone col segnalino viola affidano pacchi o chiedono di essere accompagnate: il tempo
del turno scorre solo mentre hai un incarico. Ricordano se le hai aiutate o no. Dopo una consegna un
passeggero può dimenticare qualcosa. Le ordinazioni nei locali costano crediti.

**Reputazione e vigili.** La reputazione ★ (0-100) scala le mance da -20% a +20%. Infrazioni e urti la
abbassano; tre ravvicinate fanno arrivare i vigili: fermandoti paghi € 5, altrimenti € 12.
La visuale predefinita è ora **inseguimento racing**, con camera prospettica dietro
al taxi, sterzo delle ruote, pneumatici animati e inclinazione visiva della carrozzeria.
Premi **C** per cambiare visuale. Tutti i profili 3D includono abitacolo e cinema.
La camera si avvicina al taxi quando una facciata blocca la visuale.
Il percorso è indicato da grandi frecce gialle bordate, mentre il nome della via
attuale compare in grande sotto il taxi. La guida facilitata limita la velocità
base a 180 px/s (65 in retro), riduce l'accelerazione e rallenta nelle curve;
anche la velocità dei rivali è proporzionata al nuovo limite.

Il pulsante **CIRCUITO · GUIDA LIBERA** avvia un percorso ad anello tra Oberdan,
Primo Maggio, Libertà e San Cristoforo: segui gli anelli verdi in ordine.
Non ci sono scadenza, clienti o rivali; restano traffico e regole stradali.
Il pannello mostra giro, tempo del giro e passaggi. Questa modalità non assegna
crediti o sblocchi. Per una partita normale usa **GIOCA**.

Le strade includono asfalto procedurale, cordoli, lampioni e strisce pedonali;
le facciate hanno portoni, cornici e alcune vetrine con tende.

#### Grafica, luce e post-processing

La vista 3D cura un look urbano da gioco di guida moderno, tutto procedurale e offline:

- **Luce e materiali**: cielo procedurale con gradiente, disco solare, stelle e luna; ambiente PBR
  generato dal cielo (PMREM) per riflessi su vetri, carrozzeria e asfalto; sole con ombre, luce di
  riempimento fredda e luce emisferica. Intonaci, coppi e asfalto hanno texture e bump procedurali.
- **Densità urbana**: zoccolature in pietra, negozi con vetrine calde, tende e insegne, fioriere
  agli attraversamenti, auto parcheggiate lungo i bordi delle strade con ombre di contatto e, di
  notte, chiazze di luce sotto i lampioni. Tutto è istanziato o fuso per materiale per limitare le
  draw call; la zona viene ricostruita solo allontanandosi molto.
- **Giorno/notte**: di notte si accendono finestre, insegne, lampioni e fanali, il cielo mostra
  stelle e l'ambiente cambia; gli interni dei locali hanno luce calda propria.
- **Post-processing**: render HDR in target `HalfFloat` con MSAA, bloom (`UnrealBloomPass`),
  tonemapping ACES + sRGB (`OutputPass`), grading, vignettatura, grana, leggera aberrazione
  cromatica ai bordi e speed blur radiale quando si accelera. Vale anche per gli interni dei locali.

**Profili qualità e qualità adattiva.** I profili sono `extreme`, `ultra`, `high`, `medium` e `low`: regolano pixel
ratio, risoluzione delle ombre, MSAA, bloom, grana e post-processing (`low` usa il rendering diretto
con un overlay CSS leggero). Senza parametri la vista 3D sceglie il profilo di partenza in base
all'hardware — touch o GPU software (SwiftShader/llvmpipe) → `low`; schermo molto grande o densità pixel
> 1.9 → `medium`; altrimenti `high` — e poi lo **adatta da sola agli FPS**: se resta sotto i 40 FPS
per circa 3 secondi scende di un gradino (con un avviso), se supera i 56 FPS a lungo risale.
Aggiungendo `&q=high`, `&q=medium` o `&q=low` a `?view=3d` il profilo parte forzato e resta
manuale. In pausa (`P` / `Esc`) il selettore **QUALITÀ 3D** permette di scegliere `AUTO`, `EXTREME`,
`ULTRA`, `ALTA`, `MEDIA` o `BASSA` su tutti i dispositivi. Ultra ed Extreme passano ad
Auto se la GPU non li supporta o dopo due intervalli consecutivi di 1,6 secondi sotto
40 FPS durante il gioco. Auto evita il livello troppo pesante finché non selezioni
nuovamente Auto. Le modalità di gioco, le regole e la partita in corso restano le stesse.

**Avvio Mac**: doppio clic su `Avvia GTT Ultra.command` oppure `Avvia GTT Extreme.command` (richiede Python 3).

**[Extreme](http://127.0.0.1:8791/index.html?view=3d&q=extreme)**: in pausa (`P`) scegli
**Qualità 3D → Extreme**. Sotto i profili, premi **Stagione** per alternare primavera, estate,
autunno e inverno. La stagione viene ricordata e modifica chiome, prati, particelle e arredi.
Il meteo è indipendente: per la neve sulla strada e sul tetto scegli anche **Neve**.
Il profilo automatico e l’avvio su telefono rimangono invariati.

[Guida e garage](Udine-Extreme-Garage.jpg) · [Interni esplorabili](Udine-Interni.jpg)

[San Giacomo e Torre dell’Orologio](Udine-Monumenti-HD.jpg) · [Taxi e abitacolo](Udine-Taxi-HD.jpg)

[Anteprima BA–BC: traffico, personaggi e centro storico](Udine-BA-BC.jpg)

- **BA**: cerchi con bordi e mozzi in rilievo, pinze e maniglie da vicino.
  Sulle auto del traffico un urto con il taxi deforma la carrozzeria in base
  al lato e alla velocità relativa. L’effetto è visivo, limitato al livello
  di dettaglio vicino. Sagome di collisione e regole delle multe restano invariate.
  Sedili e cinture dietro i vetri sono simulati nello shader.
- **BB**: i personaggi esistenti hanno occhi, labbra e sopracciglia animati.
  Il passo usa rotazioni del busto, della testa e delle braccia dalla sequenza
  CMU 02_01, sincronizzate con la camminata originale. Le gambe mantengono gli
  appoggi del modello. [Crediti del movimento](assets/models/people/License.txt).
- **BC**: facciate fotografiche del Duomo (Geobia) e del Castello (BelPatty86,
  ala destra ricostruita per simmetria), loggiato posteriore e
  scalinata, pensiline della stazione, portoni nei vicoli del centro e
  vetrine con tende o serrande. I volumi sono ricostruzioni approssimate.

In Extreme la facciata e il campanile di San Giacomo in Piazza Matteotti
usano una fotografia di GiorgioGaleotti. Il quadrante e il leone della
Torre dell’Orologio sono ricavati da una fotografia di Claconvr. Le immagini
rettificate e ritagliate mantengono la licenza CC BY-SA 4.0
([fonti e modifiche](assets/textures/LICENSE.txt)). Le volumetrie sono approssimate.
Tetti, marciapiedi e monumenti condividono le mappe di materiale locali.
Le sei nuove immagini occupano circa 4,7 MB su disco.

Da fermo, premi `U` per vedere sedili, poggiatesta e finiture interne.
La visuale abitacolo (`C` tre volte dalla visuale iniziale) ha volante
con cuciture e bocchette laterali. Per vedere tutti gli effetti sui vetri e
sulla carrozzeria, lascia disattivata l’anteprima WebGPU città.

In Piazza della Libertà, la Loggia del Lionello ha due facciate fotografiche
e un portico visitabile a piedi. Fotografie di Sara.costante13 e Geobia da
Wikimedia Commons, rettificate e ritagliate, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
[Fonti e licenze delle texture](assets/textures/LICENSE.txt).
Il palco con gli artisti in Piazza Primo Maggio è stato tolto.
Usano modelli originali e una sequenza di motion capture della Carnegie Mellon
University, adattata a uno scheletro di 21 ossa. [Crediti](assets/models/people/License.txt).

Extreme include le funzioni Ultra. Premi `C` tre volte dalla visuale iniziale per vedere
il volante 3D e i tre specchi, aggiornati a turno. Prova Viale Trieste in autunno,
il mercato diurno vicino alla fontana di Piazza Matteotti o le vetrine illuminate di notte.
In Via Aquileia trovi una ricostruzione stilizzata della porta; la sera in Piazza Primo
Maggio non c'è più il palco; vicino allo stadio si riuniscono i tifosi.
Le targhe usano la strada più vicina e numeri civici di fantasia. Le bancarelle sono
scenografiche. Balconi, dettagli stradali e spruzzi compaiono vicino al giocatore.

**Comandi Extreme**

- `P` → **Ora**: luce del turno, ciclo continuo (24 ore in quattro minuti di gioco),
  alba, mattina, pomeriggio, tramonto e notte. Cambia la luce, lasciando invariato
  il tempo disponibile per le consegne. Per vedere il tramonto del meteo scegli **Ora: turno**.
- `U` a taxi fermo apre e chiude le quattro portiere; si richiudono alla partenza.
- `E` scende dal taxi, `N` entra nella sede vicina. Prova la centrale in Piazzale Oberdan,
  il garage in Via Percoto, l’hotel in Piazzale Osoppo, la sala partenze della Stazione FS,
  Eurospar o Panorama, Casa di Marco, Tabacchi Fratelli Radio Marelli e le officine
  presso i distributori. `W/S` avanti e indietro, `A/D` ruota, `F` cambia la schermata,
  `E` esce. Gli schermi e gli orari sono di fantasia. Nei bar e ristoranti già visitabili
  premi `N` per lasciare il banco ed esplorare la sala, poi di nuovo `N` per ordinare.
- In garage `1–4` selezionano una livrea. Il primo acquisto usa i crediti della carriera;
  le livree già possedute sono gratuite. `5` ripara il taxi per 5 crediti.
- Al supermercato o davanti alle bancarelle di Piazza Matteotti `1` e `2` comprano
  una merenda per il prossimo cliente. Costo: 1 o 2 crediti; alla consegna finale
  si aggiungono rispettivamente 3 o 5 euro all’incasso. Vale per una sola corsa
  del turno in corso. A casa e in hotel `1` permette di riposare e recuperare lucidità.
- `O` apre la modalità foto; `F` cambia filtro, `A` varia la sfocatura, `T` avanza di due
  ore, `Invio` salva un PNG, `Esc` ripristina ora e visuale.

Il renderer WebGL 2 usa due mappe d’ombra solari, una griglia locale della luce riflessa
dalle facciate, riflessi in spazio schermo sul bagnato e sui veicoli vicini e ricostruzione temporale
alla risoluzione di uscita. Il movimento è stimato dalla profondità, dalla camera e dalla
traslazione del taxi e delle quattro auto più vicine. Le nuvole campionano un volume 3D
aggiornato in WebGPU quando disponibile, con un volume iniziale calcolato sulla CPU
negli altri casi. `taxi3d.cloudBackend` indica il percorso delle nuvole.
Le sette tipologie di sala accessibili con `N` vengono disegnate da Three.js WebGPU
quando supportato, con WebGL 2 di riserva. I bar restano in WebGL 2.

Su desktop in Extreme, premi `P`, scegli **Sereno** e **Ora: 13:00**, poi
attiva **WebGPU città**. L’anteprima è facoltativa e si azzera alla ricarica.
La città usa una versione semplificata del cielo e dei materiali, senza le
ombre dinamiche e la postproduzione di WebGL. Il colle del Castello usa la
stessa curva di quota della simulazione. La modalità **attesa** indica che
WebGPU si sta avviando o che la scena richiede WebGL (per esempio notte,
pioggia, fotografia o abitacolo). Il ritorno all’anteprima è automatico.
Test con Chrome e Playwright Core: `node tests/citta.cjs`.
I due moduli locali aggiuntivi di Three.js r187 provengono dal pacchetto npm
`three@0.187.0` (`build/three.webgpu.min.js` e `build/three.tsl.min.js`, quest’ultimo
salvato come `three.tsl.js`), licenza MIT in `js/vendor/three/LICENSE`.

I volti dei passanti vicini usano varianti dei 14 modelli di base. La forma della bocca è stimata
dal testo e dai tempi della sintesi vocale. I portici generati sono attraversabili
a piedi. Gli eventi di viabilità possono generare la chiamata successiva;
le storie hanno la precedenza. Il concerto ha musica di prossimità. L’ambulanza
che compare dopo un investimento è un’animazione locale, senza collisioni.

Le due mappe fotografiche 4K locali di Extreme occupano circa 14 MB. Per l’uso offline
con service worker carica prima Extreme con il server raggiungibile. Test facoltativo
con Chrome e `playwright-core` disponibile in Node: `node tests/extreme.cjs`.
Per provare anche il percorso senza WebGPU: `GTT_CPU=1 node tests/extreme.cjs`.
Per verificare le deformazioni e il riuso dei modelli: `node tests/flotta.cjs`.
Se il server è già attivo, viene riutilizzato. Altrimenti lascia aperto il
Terminale durante la partita e premi Ctrl+C alla fine. Funziona senza Internet.

**Ultra**: apri [GTT in Ultra](http://127.0.0.1:8791/index.html?view=3d&q=ultra)
oppure scegli `P` → **QUALITÀ 3D** → **ULTRA**. Richiede WebGL 2 con render target HDR
e texture da 4096. Sui dispositivi touch Ultra ed Extreme limitano il rendering a 2,4 megapixel.
Usa ombre 4096 (2048 su touch), occlusione ambientale GTAO a metà risoluzione, raggi solari in spazio schermo,
luce calda del mattino, tramonto nell'Ora di Punta e fari più intensi di notte.
Su Retina la risoluzione interna si adatta agli FPS fino a 7,2 megapixel, con FXAA senza MSAA.
I moduli GTAO e Poisson Denoise sono inclusi nella copia locale di Three.js r187 (MIT).

**Superfici Ultra**: asfalto fessurato e rappezzato, vernice consumata, lastre dei
marciapiedi, selciato del centro e intonaci usano materiali fotografici locali
(colore e normali 2K, rugosità 1K; fonti CC0 in `assets/textures/LICENSE.txt`).
Il bagnato modifica anche la rugosità delle lastre e delle strisce. Le finestre
hanno telai e tende, le persiane hanno lamelle. I marciapiedi rialzati lungo
i cordoli sono un dettaglio visivo che non cambia la guida.
I 13 file aggiuntivi (~14 MB) sono richiesti solo in Ultra. Su HTTPS la cache
li memorizza al primo utilizzo; se mancano, restano le superfici di base.

**Veicoli Ultra**: la berlina del giocatore mantiene la tinta del garage e aggiunge
vernice trasparente lucida, vetri fumé, insegna fronte/retro, targhe e fasce a scacchi.
I cerchi ruotano in base alla velocità longitudinale; le gomme del modello originale
restano integrate nella scocca. Stop e luci di retromarcia rispondono ai comandi.
I fari delle auto vicine reagiscono alla notte e alla pioggia. I riflessi usano
la mappa del cielo già presente. I dettagli sono generati localmente, senza
scaricare modelli aggiuntivi.

**Città Ultra (fase D)**: in Viale Trieste e nei parchi, i filari e gli alberi
già presenti hanno tronchi ramificati, corteccia, chiome mosse dal vento e
ciuffi d’erba. Di giorno, con tempo asciutto, cadono foglie vicino agli alberi.
I pedoni sui marciapiedi hanno stature diverse, ombre di contatto, borse e
ombrelli che compaiono con la pioggia. A Piazza Matteotti l’acqua scende
dalla coppa della fontana. Le geometrie e le texture aggiuntive sono generate
localmente solo in Ultra. Vedi il [confronto in Viale Trieste](Confronto-Udine-D.jpg).

**Traffico e persone (fase E)**: in Ultra su desktop, i veicoli vicini hanno
cerchi animati, targhe e stop in frenata. Anche le auto in sosta usano i modelli
completi da vicino. Pelle, capelli e vestiti reagiscono diversamente alla luce.
I personaggi muovono testa e busto durante le svolte e alzano il braccio per
brindare. Su tutti i profili, il ritmo dei passi segue lo spostamento effettivo
anche nella folla. [Confronto prima e dopo](Confronto-Traffico-Persone.jpg).

### Guida Arcade+

In pausa (`P`) premi **Guida: Arcade+** per tornare ad **Arcade classica** e viceversa.
Arcade+ è inizialmente attiva. Il browser ricorda la scelta separatamente dalla carriera
e dall’aiuto sterzo. Rimangono le derapate facilitate, la spinta in uscita di curva
e l’assistenza alle fermate.

- Il taxi allarga leggermente la traiettoria nelle curve veloci e riparte un po’ più
  lentamente con una comitiva a bordo.
- L’aderenza dei due assi dipende da dove poggiano le quattro ruote. I margini della
  strada e il porfido (stimato dalla ZTL) sono più scivolosi. Nella vista 3D il fondo
  si bagna e si asciuga gradualmente. Con la neve in Ultra conviene frenare prima.
- Il traffico rallenta dietro al taxi, alle altre auto, ai ciclisti e ai pedoni sulla
  traiettoria. Agli incroci stima il momento di arrivo dei veicoli vicini. Le auto
  continuano a seguire le strade esistenti, con una distanza di sicurezza maggiore sul bagnato.

Controllo dei coefficienti di frenata e della distanza di sicurezza: `node tests/arcade.cjs`.

### GTT · Immersione (N–Y)

**Per provarlo:** avvia il gioco in Ultra, premi `C` tre volte e seleziona la radio con `R`.
Apri i finestrini con `V` per sentire il traffico più vicino. In pausa, **Volumi audio**
regola separatamente musica, motore, ambiente, effetti e dialoghi. Le preferenze si
salvano nel browser, separatamente dalla carriera.

| Comando | Funzione |
|---|---|
| `V` | Alza o abbassa i finestrini anteriori in Ultra |
| `H` / `B` | Apri o chiudi cofano e bagagliaio da fermo in Ultra |
| `I` | Lavaggio cosmetico di quattro secondi presso un distributore, in Ultra |
| `Q` | Breve parata durante la rissa a piedi; `F` per colpire |
| `P` → Volumi audio | Mixer ed eventuale copia offline delle radio |

- **N–O.** Sguardi, gesti delle coppie, movimento di abiti e capelli, postura su pendenze
  e marciapiedi. Tassista e passeggero sono visibili dai finestrini. Nell’abitacolo le
  mani disegnate seguono il volante e il cambio. In alcune corse per stazione, alberghi
  e aeroporto compare un bagaglio da fermo. Ingresso e uscita raccordano due pose;
  carte e contanti si alternano senza cambiare l’incasso.
- **P–R.** Sporco, frammenti, oscillazioni delle ruote, serrande, porte, fermate degli
  autobus, animali, carta al vento, rivoli e impronte. Nei locali il personaggio si siede,
  il barista serve e gli amici si muovono a tempo. Le cadute usano una clip con impulsi
  smorzati sulle articolazioni. Ruote, pedoni e pannelli usano animazioni procedurali:
  non ci sono simulazioni fisiche complete di pneumatici, tessuti o corpi articolati.
- **S–V.** Motore registrato e sintetizzato, marce, retromarcia, suoni di rotolamento e
  passi. I materiali del fondo sono stimati dalla mappa. Il traffico vicino usa HRTF
  su desktop (fino a sette sorgenti) e stereo su touch (tre). L’effetto Doppler,
  l’attenuazione dietro gli edifici e l’eco sono approssimati. Campane, acqua, folla,
  uccelli e musica cambiano in base alla zona, al meteo e al turno.
- **W–Y.** Centrale, commenti dei passeggeri, brevi espressioni friulane, bollettini
  fittizi, frecce, portiere, pagamento e ricevuta. Le voci richiedono un timbro italiano
  locale esposto dal browser; il movimento delle labbra segue l’attività vocale, senza
  riconoscimento dei fonemi. Le registrazioni ambientali sono illustrative.

**Offline.** Il server avviato da `Avvia GTT Ultra.command` funziona senza Internet.
Sul sito HTTPS la cache include gli effetti. Dopo il primo caricamento, per tenere
anche le due stazioni M4A sul dispositivo usa **Volumi audio → Salva radio offline**
(circa 32 MB, se Cache Storage è disponibile). Le stazioni sintetiche sono incluse nel gioco.

**Campioni audio:** [fonti e licenze CC0](assets/sounds/CREDITI.md).

**Ultra desktop · fasi F–M** — [Immagini di gioco](Udine-Ultra-F-M.jpg)

- **F · Meteo.** In pausa seleziona **Nebbia**, **Neve** o **Tramonto**. Con la neve,
  attendi qualche secondo per vedere l’accumulo su strada, pavimentazione e tetti.
  La nebbia automatica dipende dal turno del mattino. In Arcade classica il meteo resta visivo.
- **G · Taxi.** `J` e `L` comandano le frecce sinistra e destra, `K` le quattro frecce.
  Ripremi lo stesso tasto per spegnerle. La portiera posteriore destra si apre al cambio
  di passeggero. La salita e la discesa sono visibili a bassa velocità. La carrozzeria
  segue i bordi della strada e mostra graffi e crepe in base ai danni.
- **H · Animazioni.** Alcuni pedoni si voltano al clacson, guardano il telefono o
  camminano in coppia. I clienti in attesa salutano. Le espressioni, i capelli grigi
  e le diverse posture sono variazioni dei modelli già inclusi.
- **I · Città.** Cerca i tavolini di Piazza Matteotti, le panchine occupate, gli stormi,
  le tende al vento, le sagome alle finestre e gli scaffali simulati nelle vetrine.
  Gli scooter sono varianti visive dei ciclisti e seguono gli stessi percorsi.
- **L · Visuali.** `C` passa anche all’abitacolo con cruscotto disegnato e volante animato,
  poi alla camera cinematografica. I tre specchi condividono una ripresa posteriore.
  In taxi premi `O` per fermare il turno e nascondere l’interfaccia. Trascina il mouse
  o usa le frecce per ruotare, la rotellina per avvicinarti e `Invio` per scaricare il PNG.
  Il fuoco segue il taxi. `O` o `Esc` riprendono la guida.
- **M · Luce.** Ombre morbide, fasci simulati nella foschia, riflesso della strada
  sul lunotto e luci domestiche progressive. L’antialiasing temporale opera con la
  camera ferma e senza pioggia; in movimento resta attivo il filtro spaziale.

**Contatore prestazioni**: premi `F3` (oppure apri `?view=3d&fps=1`) per vedere FPS, profilo attivo,
draw call e triangoli del frame. Da console sono disponibili `taxi3d.quality`, `taxi3d.qualityMode`,
`taxi3d.autoQuality`, `taxi3d.fps`, `taxi3d.gpu`, `taxi3d.setQuality("high" | "medium" | "low")` e
`taxi3d.setAutoQuality()`.

**Fallback**: se il post-processing non è supportato dalla GPU/driver, il gioco continua in rendering
diretto con un avviso; se il contesto WebGL si perde, compare un avviso che invita a ricaricare.

#### Meteo e atmosfera (pioggia, strada bagnata, riflessi)

Ispirata alle tecniche di **Threejs-Punk** (riflesso planare a metà risoluzione, increspature
della pioggia in spazio mondo, pioggia interamente su GPU), implementata in WebGL/GLSL con Three.js:

- **Pioggia**: 4200 streak instanziate sul GPU (`high`; 2300 su `medium`, 900 su `low`) che cadono
  in coordinate mondo attorno alla camera con vento, più schizzi a terra procedurali. Nessun
  calcolo per goccia sulla CPU. La pioggia non compare dentro i locali.
- **Strada bagnata**: l'asfalto si scurisce e abbassa la rugosità; pozze procedurali e increspature
  animano un **riflesso planare** della scena (camera specchiata, clip obliquo, target HDR a metà
  risoluzione, aggiornato ogni 2 frame su `high` e ogni 4 su `medium`). I riflessi sono pesati per
  bagnato/pozza e amplificati su luci e insegne; su `low` resta la sola risposta PBR dell'ambiente.
- **Cielo e luce**: con la pioggia il cielo procedurale mostra nubi in movimento, il sole cala, la
  foschia aumenta e gli emissivi (lampioni, vetrine, insegne) si accendono di più; il grading
  diventa più contrastato e freddo, con aberrazione cromatica e vignettatura maggiori.
- **Gocce e tergicristalli**: nella camera inseguimento le gocce rifrangono la scena,
  con bordo e riflesso luminoso; il passaggio dei tergicristalli pulisce la fascia centrale.
  Le gocce a schermo richiedono qualità `high` o `medium` e svaniscono in panoramica,
  a piedi e in pausa. I tergicristalli sul modello funzionano anche su `low`.
- **Carrozzeria bagnata**: vernice del taxi, vetri e altre automobili diventano più lucidi
  al crescere della pioggia.
- **Temporali**: durante la guida sotto pioggia intensa, lampi a impulsi illuminano cielo
  e città, seguiti da tuoni ritardati. Entrando in pausa o in un locale vengono
  annullati anche i tuoni già programmati.
- **Audio meteo**: scroscio, rombo e gocce irregolari sintetizzati con Web Audio,
  più il suono dei tergicristalli; nei locali la pioggia ha un mix ovattato e in pausa
  sfuma al silenzio.
- **Neon notturni**: insegne pulsanti, sfarfallio occasionale e chiazze colorate
  a terra, più intense sul bagnato, disegnate con mesh istanziate.
- **Meteo automatico**: `Venerdì Sera · Movida` piove, `Ora di Punta` ha pioggerella, gli altri
  turni sono sereni. In pausa il selettore **METEO** (`AUTO` / `SERENO` / `PIOGGIA`) forza il tempo;
  da URL `?weather=rain` o `?weather=clear`; da console `taxi3d.setWeather("auto" | "clear" | "rain")`
  e `taxi3d.rain`. La transizione dura qualche secondo.

**VISITA PIAZZA LIBERTÀ** apre una visita guidabile senza scadenza, con vista
panoramica iniziale (C passa all'inseguimento). La piazza ha tre modelli originali:
Loggia del Lionello, Loggia di San Giovanni e Torre dell'Orologio, oltre alla
pavimentazione in pietra. Sono interpretazioni stilizzate, non rilievi o scansioni.
Le sagome e le posizioni provengono dal dataset OSM già incluso; i materiali,
il quadrante e la scritta sono disegnati proceduralmente in `js/landmarks3d.js`.
Non vengono usate immagini Google Street View.
Riferimento descrittivo per fasce marmoree, arcate e finestre della Loggia:
https://it.wikipedia.org/wiki/Loggia_del_Lionello (consultato il 16 dicembre 2026).

### A piedi e locali di Udine (solo vista 3D)

Nella vista 3D, dopo aver fermato il taxi, premi **E** per scendere: il turno resta sospeso
(niente timer, chiamate o rivali) e puoi camminare per la città in terza persona con
`W A S D` / frecce. Un segnalino luminoso segna i tre locali reali di Udine ricostruiti con
modelli originali:

| Locale | Indirizzo | Carattere |
|---|---|---|
| **Osteria Senza Nome** | Via Trento | osteria in legno con vetrine, tenda a righe, botte e insegna |
| **Bar Torriani** | Via dei Torriani | palazzina con tenda, tavolini e ombrelloni |
| **Dai Croati** (id `love`, nome precedente) | Piazza Primo Maggio | chiosco rosso, bianco e blu; cevapcici, birra Jelen, slivovica |

Avvicinati alla porta e premi **E** per entrare: si apre l'interno 3D del locale (retrobanco
con bottiglie, bancone, sgabelli, lampade, tavolino con gli amici e il bartender). Dal menu
**AL BANCO** ordini bevande e piatti tipici: ognuno aggiorna la collezione **LOCALI DI UDINE**
(visitati, ordinazioni e bicchieri serviti), con frasi dei compagni di serata. **E** o il
pulsante **ESCI** riportano in strada.

Regola della serata: le bevande alcoliche alzano il **tasso brillo** (0–100% e oltre), che fa
ondeggiare la camminata, lo sterzo e la camera e riduce l'aderenza. Si risale sul taxi solo
sotto il **6%**: altrimenti bisogna fare due passi a piedi (circa 250 unità di cammino per
smaltire il 100%) — guidare brilli non è mai premiante. I locali non si attraversano né a piedi
né in taxi.

Il pulsante **SERATA AL BAR · SUD** nel menu avvia direttamente una visita libera con il taxi
parcheggiato in Via Trento davanti all'Osteria. Nel pannello locale si vedono anche i segnalini
sul posto (anelli e fasci di luce) e il prompt contestuale `E Entra · …` / `E Torna al taxi`.
La collezione è salvata a parte in `localStorage` sotto `taxiUdineBars_v1`.

Three.js 0.187.0 è incluso in `js/vendor/three/` (con gli addon ufficiali di post-processing in
`js/vendor/three/addons/`), licenza MIT nel file `LICENSE`; non serve una connessione durante il gioco.

Il taxi della vista 3D è un modello low-poly originale costruito a mano in
`js/view3d.js` (`buildTaxi`): carrozzeria bianca sagomata, abitacolo vetrato con
montanti, passaruota, cerchi a cinque razze, fari, paraurti, specchietti, insegna
TAXI illuminata e scritta sulle fiancate. Nessuna fotografia, scansione o immagine
Google Street View viene usata come modello o texture del veicolo.
La mappa OSM resta © OpenStreetMap contributors (ODbL).

| Tasti | Azione |
|---|---|
| `W A S D` o frecce | Accelera, sterza, frena; rilascia e premi di nuovo il freno da fermo per la retromarcia |
| `Spazio` (tocco breve) | Clacson: il traffico si scansa e il cliente ti nota |
| `Spazio` (premi e tieni ≥ 0,3 s) | Freno a mano: derapata |
| `M` o `Tab` | Apri / chiudi lo stradario di Udine (in pausa, con luoghi, chiamata e percorso) |
| `P` o `Esc` | Pausa (Riprendi, Riavvia turno, Esci al menu, selettori meteo e qualità 3D) |
| `C` | Cambia visuale 3D |
| `J` / `K` / `L` | Ultra: freccia sinistra / quattro frecce / freccia destra |
| `O` | Ultra: foto in taxi. `Invio` salva, `Esc` riprende la guida |
| `F3` | Mostra / nascondi il contatore FPS, draw call e triangoli (3D) |
| `E` (vista 3D, da fermo) | Scendi dal taxi / risali (solo se sobrio) / entra nel locale / esci dal locale |
| `W A S D` o frecce (a piedi) | Cammina e gira; avvicinati al segnalino luminoso e premi `E` |

Sulla mappa grande e sulla mini-mappa: freccia gialla = prossimo punto di guida, linea gialla =
percorso, cerchio giallo = cliente, cerchio verde = destinazione, puntini rossi/verdi = varchi ZTL
(rosso = multa, verde = libero), icona radio = prossima chiamata svelata dal Radar.

---

## Come si gioca

- **Chiamata radio**: un cliente ti aspetta in un luogo di Udine. Uno o più **taxi rivali** partono
  verso lo stesso cliente: chi arriva primo lo carica. Se arriva prima il rivale la chiamata è persa
  e dopo un paio di secondi ne arriva una nuova.
- **Ritiro**: entra nel cerchio giallo a meno di 115 px/s (in pratica: rallenta e passa dentro).
- **Consegna**: porta il passeggero al luogo di destinazione e fermati dentro il cerchio verde
  (sotto gli 85 px/s). Rilasciando l'acceleratore vicino al cliente o alla destinazione,
  la frenata assistita facilita la fermata. I cerchi hanno un raggio di 50 px.
- **Tassametro**: € 3,50 alla salita + € 2,50 ogni 1000 px percorsi con il passeggero a bordo.
- **Mancia**: parte dal massimo del turno (€ 5–8) e scende linearmente fino a zero con il tempo
  trascorso dalla chiamata. Il **Radar radio** allunga la finestra di +6 s per livello.
- **ZTL del centro storico**: ai varchi c'è un semaforo. Rosso = multa (€ 4–7 a seconda del turno),
  verde = passaggio libero. Attraversare il confine della ZTL lontano dai varchi (aiuole, piazze)
  è una scorciatoia senza multa. L'avviso in basso mostra lo stato del varco più vicino.
- **Multe e penali**: collisione con auto o taxi rivale € 2,50; sosta con il passeggero a bordo
  vicino a un altro luogo di Udine (indirizzo sbagliato) € 1,50.
- **Fine turno**: il turno non ha durata; finisce quando l'obiettivo di incasso è raggiunto e
  l'ultima corsa è chiusa. Ogni chiamata ha il suo tempo, calcolato sulla strada da fare. Il turno è
  superato, si sblocca quello successivo e i **crediti officina** sono `floor(netto)`; in caso
  contrario si riceve metà del netto (minimo 0) e il turno resta da riprovare. Il record di ogni
  turno è l'incasso lordo.
- **Officina**: i crediti si spendono in **Gomme da corsa** (aderenza +18% e sterzo +7% per livello),
  **Motore e turbo** (accelerazione +10% e velocità massima +8% per livello) e **Radar radio**
  (mancia +6 s per livello e preavviso della prossima chiamata mentre porti un passeggero).
  Tre livelli per potenziamento.

### Turni

| Turno | Durata | Obiettivo | Rivali | Mancia max | Varco ZTL (multa) |
|---|---|---|---|---|---|
| ☕ Turno Mattina | 200 s | € 35 | 1 | € 5 | 34% rosso (€ 4) |
| 🚌 Ora di Punta | 200 s | € 45 | 2 | € 6 | 55% rosso (€ 5) |
| 🌙 Venerdì Sera · Movida | 210 s | € 55 | 3 | € 7 | 72% rosso (€ 6) |
| ⚽ Partita allo Stadio Friuli | 220 s | € 65 | 3 | € 8 | 50% rosso (€ 7) |

I rivali sono più lenti e partono con un ritardo di reazione; più il turno è avanzato, più sono
veloci e numerosi. I turni e i loro parametri sono definiti in `js/game.js`
(array `SHIFTS`).

---

## Struttura del progetto

```
index.html            pagina unica: canvas, HUD, schermate (menu, turni, officina, aiuto, pausa, mappa, fine turno)
css/style.css         grafica pixel-art dell'interfaccia (palette calda, pannelli, HUD, schermate)
js/mapdata.js         mappa di Udine pre-cotta (strade, edifici, parchi, alberi, ZTL, 30 luoghi, grafo) — generata
js/map.js             caricamento mappa, collisioni con edifici, punti in ZTL, grafo stradale, Dijkstra/A*, routeTo
js/game.js            fisica del taxi, turni, chiamate, rivali, traffico, pedoni, multe, tassametro, mancia, salvataggi
js/render.js          disegno del mondo (stile 16-bit), minimappa, stradario grande, particelle, indicatori
js/audio.js           sintetizzatore Web Audio: musica chiptune per turno e menu, motore, derapate, clacson, radio, multa, jingle
js/main.js            collegamento dell'interfaccia DOM con window.TaxiGame (menu, officina, turni, fine turno, mappa)
js/view-switch.js     avvio della città 3D con schermata di caricamento (import dinamico di view3d.js)
js/view3d.js          scena Three.js: città, taxi, traffico, camera, luci PBR, cielo, ombre, densità urbana, post-processing,
                      qualità adattiva e meteo (pioggia su GPU, strada bagnata, riflessi planari, tergicristalli)
js/landmarks3d.js     modelli originali di Piazza Libertà e dei principali monumenti di Udine
js/bars3d.js          locali di Udine: esterni, interni 3D, menu, collezione, modalità a piedi e regola sobrietà
js/vendor/three/      Three.js 0.187.0 (MIT) per la vista 3D, con `LICENSE`
js/vendor/three/addons/  addon ufficiali r187 di post-processing (EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, OutputPass) — MIT
tools/osm/            pipeline dati OpenStreetMap (Python 3, solo libreria standard)
  tiles/              16 riquadri OSM già scaricati (cache dell'API ufficiale)
  udine_osm.json      dataset ridotto intermedio (strade con nodi OSM, edifici, parchi, POI)
  fetch_osm.py        scarica/legge i riquadri e produce udine_osm.json
  bake_map.py         costruisce js/mapdata.js (geometrie semplificate, grafo stradale, ZTL, luoghi)
  road_stats.txt      conteggio strade per tipo (diagnostica)
```

### Salvataggi

Tutto è salvato in `localStorage` sotto la chiave `taxiUdineSave_v1`: crediti, potenziamenti,
turni sbloccati, record per turno, consegne totali e stato dell'audio (mute). Un salvataggio
illeggibile o manomesso viene normalizzato o ignorato senza errori.
La collezione dei locali della vista 3D usa una chiave separata, `taxiUdineBars_v1`:
`{ visited: { osteria, torriani, love }, orders: { … }, sips }`.

---

## Dati della mappa e rigenerazione

La mappa copre il centro di Udine e i quartieri fino a Chiavris, Ospedale, Stadio Friuli e Viale
Venezia, ampliata verso est (Cussignacco, Paparotti, Laipacco) e sud (San Osvaldo, Baldasseria): riquadro 13.172–13.272 E, 46.010–46.092 N, a 3 px per metro (mondo 23170 × 27193 px; prima 12975 × 10612). L'origine storica (13.196 E, 46.084 N = 0,0) e la scala non sono cambiate: a ovest e a nord le coordinate sono negative (`world.x0`, `world.y0` in `mapdata.js`; `M.X0, M.Y0, M.X1, M.Y1` in `map.js`), così tutte le coordinate di prima restano valide.

Dati: **© OpenStreetMap contributors**, licenza **ODbL** (https://www.openstreetmap.org/copyright).
La mappa è stata scaricata dall'API ufficiale di OpenStreetMap (`api.openstreetmap.org/api/0.6/map`)
a riquadri, ridotta e semplificata per il gioco.

Per rigenerare `js/mapdata.js` (richiede Python 3 e PIL; se `tools/osm/tiles/` è già popolata
`fetch_osm.py` funziona anche senza rete):

```bash
python3 tools/osm/fetch_osm.py
python3 tools/osm/bake_map.py
```

- `fetch_osm.py` legge i riquadri XML, tiene le strade percorribili (rimuovendo tunnel e `service`),
  edifici, parchi, corsi d'acqua, alberi, fermate/POI e i nodi OSM di ogni strada.
- `bake_map.py` semplifica le geometrie in coordinate mondo, stringe gli edifici del 5% attorno al
  baricentro, genera i 30 luoghi simbolici (snap sul nodo stradale più vicino della componente
  principale), il poligono ZTL con 21 varchi e il grafo stradale topologico (10831 nodi, 11621 archi)
  usato dal router di gioco.

---

## Test e note tecniche

- Il gioco è pensato per desktop con tastiera; il layout si adatta da 1024×600 in su.
- Web Audio combina sintesi, registrazioni in `assets/sounds/` e radio locali in `audio/`.
- Nessuna risorsa esterna viene caricata a runtime: il gioco funziona anche offline.

## Cielo e luce (grafica)
- Il cielo è uno shader: di giorno ha nuvolette sparse, a nord le Alpi Carniche e le Prealpi Giulie (con un po' di neve), a sud nulla (pianura e mare). Con la pioggia le montagne si dissolvono nella foschia.
- Luce per turno: **Mattina** = sole basso a est, tinte calde; **Ora di punta** = sole da ovest, più dorato; **Movida** = notte. La direzione delle ombre segue il sole (`DAY_VARIANTS` in `view3d.js`).
- Le chiome degli alberi ondeggiano nel vento (più forte con la pioggia): shader sulle foglie, nessun costo di CPU.
- **Prestazioni:** le auto in sosta hanno tre livelli: entro ~100 m modello completo con ombra, fino a ~260 m scatole semplici, oltre niente (`updateParkedLOD` in `view3d.js`). Triangoli per fotogramma: da 2,5 a 1,0 milioni circa.
- **Tombini e caditoie:** sparsi in modo deterministico sulle strade (tombini in carreggiata, griglie lungo i cordoli), un solo draw call ciascuno (`roadDetails` in `view3d.js`). Le vie pedonali restano in porfido.

## Radio con musica vera
- **R** (o il pulsante radio) alterna **Radio 1**, **Radio 2**, **Radio Taxi**, **Friuli Dance**, **Rock Udine** e **Radio spenta**. Le prime due richiedono i file M4A. Le altre utilizzano i temi sintetici del gioco. Il volume si abbassa durante le battute.
- La stazione compare **solo se il file esiste** (controllo con una richiesta HEAD): su GitHub Pages, senza il file, il gioco funziona come prima.
- `audio/radio1.m4a` è anche in `GTT` (la musica è dell'autore del gioco), quindi Radio 1 funziona pure da GitHub Pages. In locale sull'iPhone: `python3 avvia-per-iphone.py` e apri l'indirizzo sulla stessa rete Wi-Fi (il server ora supporta le richieste Range che Safari richiede per l'audio; il video originale `Radio1.mp4` non è servito).
- Per rifare il file: `ffmpeg -i Radio1.mp4 -vn -af loudnorm=I=-16:TP=-1.5 -c:a aac -b:a 64k -ar 44100 -movflags +faststart radio1.m4a`

## Guida: frenata e inerzia
- Il freno ha una pressione progressiva (`brakeRamp`), una forza costante (`brake`) e, ad alta velocità, la resistenza dell'aria (`aeroBrake`): più vai veloce più spazio serve. Misure: da 125 px/s (52 km/h) ~2,0 s e ~130 px; da 80 ~1,4 s e ~58 px; da 40 ~1,1 s e ~16 px.
- Rilasciando il gas l'auto rallenta piano (`dragOn` 0,32): da 125 dopo 4 s è ancora a ~35.
- **Sospensioni:** la scocca del taxi è su molle poco smorzate (`susp` in `view3d.js`, K=44, C=4,2): il muso scende fino a ~6° in frenata e rimbalza di ~1,5° al rilascio, si alza di ~4° in accelerazione, e in curva si inclina verso l'esterno fino a ~7,5° con un'oscillazione di assestamento.

## Collisioni, proporzioni, camera, Despar
- **Urti:** il taxi ha due cerchi di collisione (muso e coda) contro edifici e ostacoli; le **auto parcheggiate** sono rettangoli solidi (`parkedSolid` in `view3d.js`) e i **pedoni** sono solidi anche a bassa velocità (sopra 45 px/s resta la multa).
- **Proporzioni:** all'aperto persone, folla e tavolini sono scalati con `PERSON_K = 0.55` (`models3d.js`); dentro i locali restano a scala piena come l'arredamento. Camera e passo a piedi sono adattati.
- **Camera:** l'asta della camera si accorcia subito quando un muro sta per coprire il taxi e si riallunga piano (controllo ogni ~3 fotogrammi, `camArm` in `view3d.js`).
- **Despar:** `js/shops3d.js` costruisce vetrina, insegna verde, porte scorrevoli, tettoia, volantini, banchi di frutta, carrelli e totem sulla facciata dell'edificio più vicino a Largo del Teatro; di notte si illumina.

## Urti con le auto parcheggiate e danni
- Sbattendo contro un'auto in sosta questa **si sposta e gira** (spinta, attrito, urti contro muri e altre auto in sosta con effetto a catena: `updateParkedDyn` in `view3d.js`).
- **Effetti:** scintille, frammenti di vetro e lamiera, nuvolette di polvere (`js/fx3d.js`), flash bianco e vignettatura rossa, scossa della camera, suono d'urto.
- **Danni all'auto parcheggiata:** più scura e sporca, accartocciata e inclinata, con fumo se molto danneggiata.
- **Danni al taxi** (`p.dmg` 0–1 in `game.js`, azzerati a inizio turno): carrozzeria scura, accartocciata e storta, fumo dal cofano oltre 0,4 e scintille oltre 0,8; con i danni va più piano (fino a -30%), accelera meno e tira da una parte.
- **Costo:** nei turni normali 2 € + 5 centesimi per ogni unità di impatto (≈6 € a 90 px/s) e un calo di reputazione; in prova libera nessuna multa.

## Ritmo dei passanti e vita in città
- Pedoni più lenti (circa 2-4 m/s invece di 8) e in 3D l'animazione del passo segue la velocità; a piedi camminata 15 e corsa 31 (prima 30 e 58); chi scappa corre a 24-32.
- Alcuni passanti si fermano per qualche secondo (vetrine, chiacchiere) e poi ripartono; più gente in giro (20 di giorno, 28 di sera, 36 in zona affollata).
- **Piccioni** nelle piazze (`initPigeons`/`updatePigeons` in `view3d.js`): becchettano e camminano, si alzano in volo se arrivi col taxi (più lontano se corri) e poi tornano a posarsi.

## iPhone: card più grandi e corsa
- Le card del turno, del cliente e della velocità sono più grandi (scala 0,86 / 0,80 / 0,82, prima 0,62 / 0,55 / 0,52) e meno trasparenti.
- A piedi il tasto CORRI non c'è più: tenendo premuto ▲ per 3 secondi l'omino inizia a correre (il tasto diventa arancione e il telefono vibra); rilasciando torna a camminare.

## Biciclette
- Fino a 14 ciclisti (7 di notte, metà su iPhone) pedalano sul bordo destro delle strade nel senso di marcia (`updateBikes` in `game.js`, modello e pedalata in `view3d.js`). Bici di colori diversi, casco, gambe che pedalano.
- Se il taxi arriva forte da dietro si scostano. Piano il taxi non li attraversa; sopra circa 32 px/s li butta a terra (caduta animata), multa di 12 € e reputazione in calo (in prova libera nessuna multa).

## Mappa ampliata (est e sud)
- Scaricati 14 nuovi riquadri OSM (`tools/osm/tiles/tile_e_*` e `tile_s_*`, `EXTRA` in `fetch_osm.py`). I nuovi dati sono messi in coda, così gli indici di strade ed edifici esistenti (monumenti, locali) non cambiano.
- Strade 2115 → 2830, edifici 9755 → 14895, parchi 273 → 487, rotonde 41 → 50, alberi 1872 → 2781. Rigenerati anche altezze, ponti, ferrovia e arredo urbano.
- 12 nuovi luoghi di chiamata in coda all'elenco (Centro Commerciale Panorama, Bowling 71, San Pio X, Campo Sportivo San Gottardo, Carabinieri Udine Est, Centro Sportivo Pellegrini, Parco degli Alpini, Eurospar Udine Est, Laipacco, San Osvaldo, Motorizzazione Civile, Piscina Swim).

## Ovest e nord: Stadio Friuli e Città Fiera
- Altri 28 riquadri OSM (`tile_w_*`, `tile_n_*`): strade 3764, edifici 22035, parchi 1536 in tutto. Il mondo ha ora bordi negativi: aggiornati ground 3D, collisioni di bordo, minimappa, stradario e vista 2D.
- `js/extras3d.js`: **Stadio Friuli** (ovale con gradinata bianconera, copertura, prato con linee, porte, 4 torri faro, insegna "Bluenergy Stadium") e **Città Fiera** (volume dalla sagoma OSM con fasce azzurra e arancione, grandi insegne, ingressi vetrati con pensilina, impianti sul tetto). Le sagome originali restano come collisioni.
- Nuovo luogo di chiamata "Città Fiera" (in coda all'elenco, 43 luoghi in tutto).

## Sud fino alla Tangenziale Sud (A23 esclusa)
- Altri 40 riquadri OSM (`tile_t_*`) per la fascia lat 46.010–46.044: in tutto 4694 strade, 27997 edifici, 1741 parchi. Include la Tangenziale Sud "Gastone Conti" (trunk, con raccordi); l'autostrada A23 non è inclusa (la classe `motorway` non viene scaricata).
- `fetch_osm.py` divide a metà i riquadri che l'API rifiuta per troppi nodi (`subtiles`).

## Pugno (a piedi)
- Il colpo ora arriva a metà gesto (170 ms dopo la pressione), valutando chi c'è davanti in quel momento; raggio ~6 m, cono largo, e chi è a meno di ~2 m si colpisce in ogni direzione. Prima contava solo la posizione al momento del tasto e solo i pedoni di strada.
- Colpiscono anche la folla dei locali (`crowd.punch`, via `hooks.punchExtra`): cadono e poi si rialzano protestando.
- Animazione: carica indietro, diretto con affondo e torsione del busto, ritorno; braccio destro sulle ossa (`swing` in `models3d.js`), sinistro in guardia.

- Il pulsante "Serata al bar" è stato tolto dal menu (la funzione `startBarNight` resta nel codice).

## Pizzeria Al Quadrifoglio (da Mario) e Casa di Marco
- `js/places3d.js`: la **Pizzeria Al Quadrifoglio da Mario** (Via Treppo) con tenda a strisce, insegna verde con quadrifogli, lavagna del menu, insegna "APERTO", tavolini con ombrellone e totem; la **casa di Marco**, amico del tassista (Via Lauzacco 11, a sud, Baldasseria Bassa) con portico, siepe, targa col civico, campanello "MARCO" e insegna "Casa di Marco · l'amico del tassista". Di notte le luci si accendono.
- Due nuovi luoghi di chiamata (in coda, 45 in tutto). Portare un cliente da Marco dà +2 € ("il caffè lo offro io") e una battuta; la serata con la pizza usa ora il nome "Pizzeria Al Quadrifoglio da Mario".

- Correzione luoghi: **Pizzeria Al Quadrifoglio** (Via Treppo) e **Pizzeria da Mario** (Via Baldasseria Bassa 106) sono ora due locali distinti; sull'insegna di Casa di Marco non c'è più la scritta "l'amico del tassista".
- Nuovo: **Bar Tabaccheria Manhattan** (Viale Palmanova 89): insegna blu, targa "T" dei tabacchi, distributore, tendina e tavolino. Come destinazione mostra l'avviso "il tassista si ferma a prendere le sigarette".

## Manhattan: sigarette e rissa
- A piedi, davanti al Bar Tabaccheria Manhattan (segnalino blu) con E si entra: dialogo col banconista, pacchetto di sigarette a € 5,50 (dai crediti).
- Appena le compri, 4 tizi burberi ti si buttano addosso: ti inseguono (17 px/s, più lenti di chi corre) e ogni pugno subito costa € 2 con scossone e lampo rosso. Con F li stendi (legittima difesa: nessuna multa né calo di reputazione); dopo ~28 s o da caduti scappano. `punchExtra` può ora restituire "defense".

## Stazione FS: folla e frequentatori
- `js/station3d.js`: 26 viaggiatori che passeggiano intorno alla stazione, più piccoli gruppi fermi ai margini (tipi equivoci: spacciatori e prostitute, solo atteggiamento e abiti, niente di esplicito). Le tonalità di pelle sono molto varie e vengono estratte dalla stessa tavolozza per ogni gruppo: il ruolo dipende dal comportamento, non dall'aspetto.
- `models3d.js`: `dressPerson(group, variant, skin)` ricolora i vertici "pelle" del modello (opzione `skinTone` di `createPersonFigure`).

## Via Roma, offerte in stazione, battuta
- **Via Roma**: ~75 negozi di quartiere sulle facciate dei due lati (macelleria halal, alimentari bengalesi e nordafricani, kebab, phone center e money transfer, pasticceria, spezie, barbiere, ristorante pakistano, internet point, gioielli…), con insegna colorata, vetrina, tendina e cassette di merce. Di notte le vetrine si accendono.
- **Stazione**: quando passi a piedi vicino a chi bazzica la zona, si fa avanti con una battuta (spacciatori e prostitute, solo a parole, ogni 40 s per persona). Si rifiuta proseguendo.
- Rissa del Manhattan: la battuta ora è «Cosa cazzo guardi, tassista?».

- Camera più vicina al taxi: inseguimento 64→42 di distanza e 30→21 di altezza; ravvicinata 30→22 e 14→11 (punto di mira più vicino).

- Camera ancora più vicina: inseguimento 30 di distanza e 15 di altezza; ravvicinata 16 e 9.

## Grafica
- Grading: curva a S leggera e toni separati (luci calde, ombre fredde; meno di notte e con la pioggia).
- Antialiasing: FXAA leggero nel passaggio di post-processing (solo i bordi a forte contrasto), oltre all'MSAA già presente; attivo dove il post-processing è attivo (high/medium).
- Asfalto: texture 256 con toppe, macchie d'olio e crepe.
- Edifici: 9 colori d'intonaco in più (21 in tutto). Alberi: 3 verdi in più (anche autunnale), scelti per albero e con il dondolio del vento. Auto parcheggiate: 5 colori in più.

## Edifici più vari, Ledra e rogge, piccioni nuovi
- **Edifici**: per ogni edificio una variante di finestre (architravi chiari o caldi, cornici scure, fioriere con fiori); cantonali a bugnato agli spigoli di alcuni edifici tradizionali; parapetto sul tetto piano, impianti e pannelli solari sui moderni, condizionatori e frangisole sulle facciate moderne.
- **Rogge e canali** (nuovo `waterways` in `mapdata.js`, da `fetch_osm.py`/`bake_map.py`): Canale Ledra (e rami di Castions e Santa Maria), Roggia di Udine, Roggia di Palma, Milleacque, Passons, Torrente Cormor. Disegnati in 3D come nastri d'acqua con sponda in pietra sotto strade e marciapiedi (dove le incrociano sembrano tombati) e sulle mappe 2D come linee blu.
- **Piccioni**: modello nuovo, in scala reale (circa 30 cm): corpo, testa con occhio arancio, becco, collo cangiante verde-viola, coda con groppone bianco, zampe rosa che camminano, ali chiuse a terra e battenti in volo; ora si alzano anche quando ti avvicini a piedi.

## Nuovi veicoli nel traffico
- 11 veicoli low-poly di **Rgsdev** (CC0, [OpenGameArt](https://opengameart.org/content/free-low-poly-vehicles-pack)), convertiti da FBX a GLB e messi in `assets/models/vehicles/`: autobus, camion, ambulanza, camion dei pompieri, furgone, SUV, utilitaria, pickup, berlina, sportiva e taxi (questi ultimi due non ancora usati).
- Caricati in `cars3d.js` come un'unica mesh a colori per vertice (un draw call a veicolo); SUV, utilitaria, pickup e sportiva vengono ridipinti con i colori del traffico. Nel traffico: bus e camion solo sulle strade larghe, ambulanza e pompieri rari. Se un modello non carica restano le forme costruite a mano.
- Non usati: Street Pack di Quaternius (lampioni e semafori in OBJ) e il pacchetto di Daniel Quevedo, per ora.

- Veicoli Rgsdev: tengono le normali del modello (ombreggiatura morbida, non più a facce piatte).

- Veicoli Rgsdev affinati al caricamento: normali "a spigolo" (morbide sulle curve, nette oltre ~50°), fari, fanali rossi, targhe e specchietti aggiunti.

- Guida: sterzo progressivo e meno nervoso ad alta velocità; derapata facile (sterzata decisa o colpetto di freno in curva) con spinta e "DERAPATA!" in uscita e piccolo bonus mancia se pulita; recupero dal testacoda (con AIUTO STERZO); fumo gomme in derapata/frenata, polvere fuori strada, scintille e FOV più largo nella spinta.

- Menu: pannello vetro con bordo neon, pulsanti in tinta con la locandina (rosa/ambra), GIOCA grande con bagliore, animazioni di ingresso e hover (disattivate con "riduci movimento"), solo CSS, menu sempre muto.

- Locandina del menu sostituita con la versione HQ 1536x1680 (JPG ricompresso, ~1,3 MB).

- Menu: locandina più grande con zoom lento e parallasse del mouse (spenta su touch e con "riduci movimento"), pannello sovrapposto; su telefono in orizzontale locandina intera a sinistra e pannello compatto a destra.

- Menu stile schermata iniziale: illustrazione a tutto schermo (icons/menu-bg.jpg) con zoom lento e parallasse, logo (icons/menu-logo.png) in alto a sinistra, voci grandi a sinistra con barra rosa-ambra sulla selezionata, navigazione con frecce su/giù e Invio, comandi audio/2D in basso a destra. La vecchia locandina icons/cover.jpg non è più usata.

- Menu di pausa con la stessa grafica del menu principale: logo, voci grandi a sinistra con barra rosa-ambra, frecce su/giù + Invio, selettori Meteo/Qualità compatti, sfondo di gioco sfocato.

- Turni, Officina, Come si gioca e Fine turno con la grafica del menu: pannelli vetro scuro con bordo rosa, titoli in stile Impact, carte e pulsanti arrotondati, fondo con la locandina sfocata.

- Missioni goliardiche (js/story.js, js/grigliata3d.js): **cliente brillo** nei turni notturni (stomaco: derapate/frenate/urti lo fanno vomitare, −€6 e −reputazione; a metà corsa cambia destinazione; chiede una sosta d'urgenza; mancia da sbronzo se va tutto bene); **Prosecco per Mattia** (Eurospar Udine Est → Laipacco, 6 bottiglie che si rompono con urti, derapate e frenate brusche, €2,5 a bottiglia); **Grigliata da Marco** (Mattia a Laipacco → Casa di Marco; la scena si anima con griglia, fumo, tavolo, invitati e battute a piedi). Il prosecco è offerto una volta per turno dopo la 3ª corsa; la grigliata segue subito dopo.

- **Carriera e progressione** (js/career.js, schermata CARRIERA nel menu): 8 gradi (da Apprendista di Piazza a Mito di Udine) con XP per corsa, turno e missione. Ogni grado sblocca qualcosa e dà crediti: L2 consegne express, L3 comitive, L4 tratte lunghe, L5 missione segreta padel, L6-8 mance +8/15/20%. 16 obiettivi con barra di avanzamento e premio. Riepilogo XP/gradi a fine turno.
- **Varietà delle corse** (js/game.js): tipi scelti a caso per grado (standard, urgente, tranquilla, commissioni, express, comitiva, tratta lunga), mai lo stesso due volte di fila; clienti con carattere (turista, studente, nonno alpino…) e umore (generoso/tirchio) che cambia la mancia.
- **Missione segreta padel**: dal grado 5, messaggio anonimo al Giardino Loris Fortuna, portare il cliente al nuovo luogo **Tennis Città di Udine** (Paderno, complesso Carlo de Braida) a tempo e senza varchi rossi. Luogo aggiunto in js/mapdata.js e tools/osm/bake_map.py.

- **Padel giocabile** (js/padel.js, js/padel3d.js) — *riscritto*: palla con fisica vera (gravità, rimbalzo a terra e sui vetri), regole del padel (un rimbalzo, rete, fuori), movimento in tutto il campo, colpo/pallonetto/secco/smash, avversario che calcola dove arriva la palla, vista 3D in prospettiva con spalti, suoni e effetti. Comandi: frecce/WASD muovono, SPAZIO colpo, Z pallonetto, X secco; su telefono si trascina e si usano i tre pulsanti. Versione precedente:: al Tennis Città di Udine c'è un campo da padel in 3D (vetri, rete, luci, 4 giocatori) sempre visibile. Nella missione segreta, all'arrivo parte la partita contro il Dott. Pittini: si muove con A/D o frecce (o trascinando il dito / pulsanti ◀ ▶), si colpisce con SPAZIO o RACCHETTA quando il cerchio è verde; i colpi laterali rimbalzano sui vetri. Primo a 5 punti. Vittoria = +€15, obiettivo «Smash vincente». Il turno è fermo durante la partita (G.modal).

- **Pannello RICHIESTA** (sotto il tassametro, js/game.js `requestInfo`, js/story.js `info`): durante la corsa restano a schermo tipo di richiesta, bonus, regola, barre di avanzamento (tempo, urti, guida brusca, bottiglie, stomaco, tappe, distanza) in verde/giallo/rosso, il cliente con il suo umore e la sua ultima battuta. Vale anche per storia, nonne, prosecco, brillo e padel; il vecchio indicatore viola è nascosto.
- **Messaggi più leggibili**: la durata dei toast cresce con la lunghezza (2,8–6,5 s), quelli importanti (richiesta, cliente, esito bonus) restano 5–8 s e non vengono scalzati dai minori; le carte della storia durano 8 s + 1 s ogni 20 caratteri.

- **Padel in 3D vero** (js/padel3dgame.js, usato da js/padel.js): la partita ora è una scena Three.js con campo texturizzato, vetri e reti metalliche, rete a maglia, spalti con pubblico che esulta, fari con alone, ombre, palla con scia e scintille, anello di portata verde e segno di atterraggio. I personaggi sono i modelli Quaternius rigged con animazioni vere (attesa, camminata, corsa) e gesti sovrapposti di colpo, pallonetto e smash (con saltello); chi vince saluta, chi perde cade. Se WebGL non parte resta il disegno 2D di riserva. Bug corretto: la schermata finale ora si chiude.

- **Salvataggio del turno / ripresa** (js/game.js `saveCheckpoint`, main.js): dopo ogni corsa conclusa il turno si salva nel dispositivo (posizione, incasso, tempo rimasto, consegne, stato delle missioni). Dal menu compare **RIPRENDI TURNO**; se il turno fallisce, la schermata finale offre **RIPRENDI DALL'ULTIMA CORSA** (si tolgono i crediti di consolazione già dati, quindi niente doppio incasso). Resta anche chiudendo la pagina. Iniziare un nuovo turno o vincere cancella il salvataggio.

- **iPhone in verticale**: tolto il blocco "Gira il telefono"; il manifest ora accetta ogni orientamento. In verticale i pulsanti VISTA/RADIO/MAPPA/PAUSA stanno in alto, i pannelli turno/commissioni e chiamata affiancati sotto, i messaggi sopra i comandi (gas/freno/sterzo restano in basso), e padel e schermate si adattano alla larghezza. L'orizzontale resta quello di prima.

- **Facciate e negozi del centro** (js/view3d.js, js/shopfronts3d.js): gli intonaci dei palazzi ora sono di quattro tipi (liscio, a chiazze, con colature di pioggia, scrostato con mattoni a vista), alcuni edifici hanno zoccolo alto a bugnato e pluviali in rame, le persiane hanno più colori. Nuovo modulo con cinque tipi di locale costruiti su misura (bar, tabaccheria con la T a bandiera, trattoria, kebab con spiedo che gira, gelateria), ognuno con colori, tende, insegne, tavolini e dettagli diversi; si appoggiano alle facciate lungo le vie del centro (nomi di fantasia, circa 130), compaiono man mano che il taxi si avvicina e ogni locale è fuso in pochi oggetti per non appesantire il telefono. Di notte le vetrine si accendono.

- **Locali reali, non inventati**: i negozi casuali sono stati tolti. js/shopfronts3d.js ora costruisce solo i locali elencati in `VENUES` (nome reale + via): Gnagne Sese (Via Marsala), Da Michele (Via Marco Volpe), Pieri Mortadele (Via Bartolini 8). Per aggiungerne uno basta una riga con nome, tipo (bar, tabacchi, ristorante, kebab, gelateria) e via.

- Aggiunti in `VENUES` (js/shopfronts3d.js): Da Pozzo (Piazzale Cella), Al Fagiano (Via Zanon), Al Marinaio (Via Grazzano). Restano da inserire Tabaccheria Bacchetti e Istanbul Kebab (serve la via). Sulle insegne dei locali veri niente scritte inventate.

- Aggiunto Buonissimo Kebab (Via Roma) in `VENUES`.

- Aggiunta la tabaccheria di Via Parini 35, con insegna "Tabacchi Fratelli Radio Marelli" (a richiesta del proprietario). L'insegna dei tabacchi ora mostra il nome del locale.

- Aggiunto Istanbul Kebab (Viale Palmanova 95; posizione stimata a circa 1,1 km dal centro, opzione `dist` in `VENUES`).

- Aggiunta Osteria da Lucia (Via di Mezzo 118) in `VENUES`.

- Aggiunta Casaupa (Via Val d'Aupa) con grafica a tema: murale rosso e nero con stelle, falce e martello e scritte a spray, striscione, bandiere rosse a sbalzo, serranda dipinta, panchina e bici fuori.

- **Locali reali nella logica del gioco** (js/venues.js, mapdata.js, js/game.js, js/bars3d.js, js/career.js):
  - i locali di `js/venues.js` sono anche luoghi per le corse (mapdata.js/bake_map.py): possono essere partenza o destinazione, compaiono su stradario e radio;
  - corse da/verso un locale: messaggi di contorno e, per bar e ristoranti, più spesso il cliente "generoso" (mancia più ricca);
  - la prima volta che porti un cliente in un locale: "Nuovo locale scoperto" e +10 XP; due nuovi obiettivi in Carriera (5 locali, tutti i locali);
  - a piedi si può entrare nei locali (bar, ristoranti, kebab, Casaupa) con interno 3D, menù, ordinazioni e collezione "Locali di Udine"; le tabaccherie hanno solo l'esterno.

- **Interni dei locali variati** (js/venueinterior3d.js): ogni locale reale ha pavimento (parquet, scacchi, cotto, piastrelle blu, cemento), colori e arredi propri: mortadelle e formaggi (Pieri Mortadele), jukebox e sciarpe (Gnagne Sese), botti e barattoli (Da Pozzo), tovaglie e candele (ristoranti), salvagente e quadro di mare (Al Marinaio), spiedo che gira e menù (kebab), bandiere rosse, dischi, divani e lucine (Casaupa).

- **Texture fotografiche (Poly Haven, CC0)**: in `assets/textures/` tre mappe di rilievo 1K (intonaco, intonaco chiaro, tegole) applicate a facciate e tetti con qualità media/alta; in qualità bassa (iPhone) restano le texture procedurali. Licenza in `assets/textures/LICENSE.txt`. Provato: i coppi con la foto diffusa venivano scuri, quindi uso solo il rilievo.

- **Altezze dei palazzi dalla Carta Tecnica Regionale (CTRN 1:5000) + DTM 1 m** (Regione autonoma FVG, IRDAT, licenza IODL 2.0: citare la fonte). `tools/osm/bake_heights_ctrn.py` ricava l'altezza come quota media dell'edificio meno quota del terreno e riscrive `js/heights.js`: 5.498 edifici del centro e dintorni (elemento 066112) con misura regionale, 4.851 altezze corrette rispetto alle stime OSM (differenza mediana 0,7 m), 187 nuove. I dati scaricati (circa 35 MB) restano fuori dal progetto: nel gioco finiscono solo le altezze.

- **Colle del Castello dal DTM 1 m (IRDAT FVG)**: altezza da 21 a 30 m, altopiano ovale (170x105 px) e versanti piu' lunghi a sud (430 px) che a nord (310) e est/ovest (380), come nel terreno vero. La spinta della salita sulla fisica dell'auto resta limitata (pendenza massima 0,36) per non rendere la guida piu' dura di prima. In `js/terrain.js`.

- **Prezzi nei bar**: "Tai di vino" 1,50 € (Osteria, Dalla Stronza e bar nuovi) e "Birra grande" 5 € (Torriani e bar nuovi).

- **Piazze pedonali rialzate** (Piazza Matteotti/San Giacomo e Piazza XX Settembre, `js/pedzones.js`, `js/pedzones3d.js`): il taxi non può salire sul rialzo (collisione al gradino in `map.js`/`game.js`, valida in 2D e 3D), il router non usa più le strade pedonali dentro le piazze, e in 3D il rialzo è reso con due gradini di pietra lungo il perimetro (l'interno resta a quota suolo, così pedoni e folla non cambiano quota). Il punto di partenza/arrivo "Piazza Matteotti" è stato spostato di pochi metri fuori dalla piazza. Fonte dei perimetri: anelli pedonali OSM.

- **Piazze pedonali, arredi dalle foto** (Wikimedia Commons, solo come riferimento: nessuna foto nel gioco): Piazza Matteotti con fontana (posizione OSM), colonna con la Madonna (posizione approssimativa), lampioni di ghisa a due bracci, dissuasori bianchi con fascia arancione agli spigoli; Piazza XX Settembre con lampioni e pilastrini di pietra con catena lungo il lato sulla strada.

- **Facciate delle due piazze pedonali** (`js/facadestyles.js`, letto da `js/view3d.js`): i palazzi entro 75 px dal bordo di Piazza Matteotti e Piazza XX Settembre hanno tinte pastello (ocra, giallo, salmone, crema, bianco; chiari e verde pallido in XX Settembre), imposte verdi/marroni, tetti in coppi e portici. A XX Settembre un palazzo neoclassico ha timpano e quattro colonne, e uno liberty ha una torretta d'angolo con cupola. Colori e forme dalle foto di Wikimedia Commons (nessuna foto nel gioco); i palazzi sono scelti per posizione, non per nome.

- **Dehors in Piazza Matteotti** (`js/pedzones3d.js`): ombrelloni bianchi con tavolini e sedie lungo i due lati delle case, con spazio libero attorno a fontana e colonna. **Viale Trieste alberato** (`js/view3d.js`, `TRIESTE`): fra le due carreggiate a senso unico c'è ora un'aiuola erbosa con cordoli e una fila di alberi al centro (come nelle foto trovate sul web, solo consultate e non copiate).

- **Alberi più alti**: platani di Viale Trieste e di Piazza Primo Maggio ora alti circa il doppio, con chioma più stretta; a Viale Trieste più fitti. A Piazza Primo Maggio restano solo sulla circonferenza esterna (tolti quelli lungo i viali interni e attorno alla rotonda centrale).

- **Giardino Loris Fortuna** (`js/view3d.js`): il parco ha ora circa 200 alberi alti di taglie diverse e cespugli bassi, generati in modo deterministico dentro il poligono e lontano dalle strade.

- **Tutti i parchi e giardini** (`js/view3d.js`): alberi alti e cespugli generati dentro ogni parco/giardino fra 8.000 e 500.000 px² (circa 120, fino a 220 alberi ciascuno), lontano dalle strade. Esclusa Piazza Primo Maggio (solo circonferenza) e i parchi enormi.

- **Corse più varie** (`js/map.js` `randomAddress`, `js/game.js`): prima clienti e destinazioni venivano solo dai 59 luoghi fissi, quindi le strade si ripetevano. Ora il 70% dei clienti chiama da un indirizzo casuale su una via con nome ("Via Parenzo 17", numero civico inventato) e il 70% delle destinazioni è un indirizzo casuale (1,5–4,8 km di percorso). I luoghi fissi restano per il restante 30% e per le storie.

- **Auto che compaiono dal nulla**: il traffico ora nasce ad almeno 1150 px (prima 780) e, se il taxi va forte, mai nel campo visivo davanti al muso entro 1600 px; le auto parcheggiate si vedono fino a 1000 px (prima 780).
- **Benzinai e riparazioni** (`js/stations.js`, `js/stations3d.js`, `js/game.js`): 12 distributori reali di Udine (posizioni da OpenStreetMap: IP, Esso, Eni/Agip, Q8). Il taxi ha uno stato 🔧 (HUD): gli urti contro muri, auto in sosta, traffico e rivali lo riducono; sotto il 60% le mance calano, sotto il 35% esce fumo. Fermandosi entro 28 m da un distributore il taxi si ripara da solo (circa 7 s per 100 punti, 0,08 € al punto, aggiunto alle spese). Pensilina, colonnine, minimarket, cartello con marchio e alone azzurro in 3D.

- **Auto parcheggiate**: i modelli dettagliati ora si vedono fino a 1000 px in Ultra (650 in Alta, 400 in Media; su mobile 300 come prima); i parallelepipedi semplificati restano solo oltre questa distanza. **Viale Trieste**: alberi dello spartitraffico tolti dove una via laterale lo attraversa e vicino ai bordi delle carreggiate.

- **Aggiornamenti di OpenCode (modalità Extreme e Ultra fasi D–Y), riletti e sincronizzati**: nuova qualità **Extreme** (`js/extreme.js`, `Avvia GTT Extreme.command`) con stagioni, ciclo orario, modalità foto, interni esplorabili (`js/interni.js`), eventi di piazza; **Città Ultra** (`js/cittaUltra.js`: alberi con tronchi ramificati e vento, pedoni, fontana), **flotta e persone** (`js/flottaUltra.js`, `js/vitaUltra.js`, `js/regiaUltra.js`), **atmosfera** (`js/atmosfera.js`), **guida Arcade+** (`js/arcade.js`, tasto in pausa per tornare alla classica), **audio** (`js/suono.js`, mixer, campioni CC0 in `assets/sounds` con crediti), mappe fotografiche 4K (`assets/textures/ultra/*4k*`, circa 15 MB solo per Extreme), test Node in `tests/`. Le mie modifiche (benzinai, danni, indirizzi casuali, alberi, facciate) sono rimaste intatte. Controllo: sintassi JS valida in tutti i file, nessun riferimento a file mancanti; non provato da me in browser.

- **Altri aggiornamenti di OpenCode, riletti e sincronizzati**: facciate fotografiche della Loggia del Lionello (`assets/textures/ultra/lionello-*.jpg`, foto Wikimedia Commons CC BY-SA 4.0, crediti in `assets/textures/LICENSE.txt`), palco e artisti di Piazza Primo Maggio (`js/palco.js`, `assets/models/people/palco.json`, animazione CMU Mocap), esterni (`js/esterni.js`), garage con livree e riparazione, merende per il cliente, portici attraversabili, eventi di viabilità che generano chiamate, anteprima **WebGPU città** (moduli Three.js `three.webgpu.min.js` e `three.tsl.js`), test `tests/citta.cjs`. Sintassi JS valida e nessun file mancante; non provato da me in browser.

- **Musica del menu** (`js/menumusic.js`, `audio/menu.m4a`, 3,4 MB, ricavata da `audio/dub.flac` con AAC a 160 kb/s): suona in loop nel menu principale dopo il primo tocco o tasto (limite dei browser), si dissolve quando inizia un turno e rispetta il tasto muto. L'originale `dub.flac` (33 MB) non viene pubblicato.
- **Aggiornamenti di OpenCode (monumenti e abitacolo)**: foto di San Giacomo e della Torre dell'Orologio (CC BY-SA 4.0, crediti in `assets/textures/LICENSE.txt`), texture coppi e facciate 4K con normali, interni del taxi con `U`.

- **Altri aggiornamenti di OpenCode (mobilità, sosta, danni, attività libere, BA–BC), riletti e sincronizzati**: pedoni e autobus alle fermate, sorpassi e soste del traffico, ambulanza dopo una caduta (`js/mobilita.js`); livello **SOSTA SU STRADA** nello stradario con dati SSM Udine (`js/sosta-data.js`, `js/parking-data.js`, `js/parking.js`); portiere e specchietti che si danneggiano e si riparano ai distributori (usa i miei `js/stations.js`: l'Esso di Viale Trieste è stato spostato e ridimensionato); attività libere in Piazza Libertà (`js/libera.js`); facciate fotografiche di Duomo e Castello (CC BY-SA 4.0, crediti in `assets/textures/LICENSE.txt`); passo dei personaggi da CMU 02_01 (`assets/models/people/passo.json`); 14 test Node in `tests/`; script `tools/osm/bake_parking.py` e `bake_heights_ctrn.py`. Sintassi JS valida e nessun file mancante; non provato da me in browser. `dub.flac` resta escluso dalla pubblicazione (c'è `audio/menu.m4a`).

- **Attività libere**: la scena di DA SAVIANO in Largo del Teatro è di fantasia. La consegna della pellicola rimane in Piazza Matteotti.

- **Altri aggiornamenti di OpenCode (iPhone 3D e sosta), riletti e sincronizzati**: controlli touch per le attività libere, i mezzi, le portiere, la modalità foto e i bar (`js/touch.js`, `css/style.css`, test `tests/iphone.cjs` e `tests/parita.cjs`); strisce di sosta da 48 poligoni OpenStreetMap con `fee` esplicito; ripartenza individuale delle auto in coda con Arcade+; nella musica del menu (`js/menumusic.js`, mio) e in `js/audio.js` correzioni per iOS, dove il volume dell'elemento audio può essere ignorato (il menu si ferma con `pause()` su touch e la radio parte dentro il gesto). Sintassi JS valida e nessun file mancante; non provato da me in browser o su iPhone.

- **Altri aggiornamenti di OpenCode, riletti e sincronizzati**: zaino a sei spicchi con `Q` (`js/zaino.js`), set **MAMM Ciclofocacceria** in Largo del Teatro (`js/set3d.js`, danni alla facciata dopo lo scoppio), tutti i profili 3D con abitacolo e cinema, qualità Extreme e Ultra disponibili su tutti i dispositivi con ritorno ad Auto se la GPU non regge, e test `auto3d`, `profili`, `zaino`. Sintassi JS valida e nessun file mancante; non provato da me in browser.

- **Aggiornamento di OpenCode (set del lanciarazzi)**: il nome del set in Largo del Teatro torna a **MAMM Ciclofocacceria** (scena di fantasia in un locale reale) al posto di "Studio 06"; modifiche a `js/libera.js`, `js/set3d.js`, `index.html`, `sw.js`, `tests/zaino.cjs`. Sintassi JS valida.

- **Schermata di caricamento 3D** (`js/view-switch.js`): copre il blocco iniziale mentre la città viene costruita (circa 4 s al primo avvio sul Mac in qualità Alta, misurato; meno con la cache). Misure: 60 FPS in qualità Alta, scatti brevi di 50–170 ms durante la ricostruzione della zona, circa 1 s all'inizio del turno; per questo la città non è stata divisa in riquadri.
- **Aggiornamenti di OpenCode del 22/12, sincronizzati**: salto, fiato e salute, stelle dei vigili, intervento dei soccorsi in Largo del Teatro (`js/interventi.js`), 120 suoni registrati (`js/registrazioni.js`, crediti CC0 e CC BY in `assets/sounds/registrazioni/CREDITI.md`). Sintassi JS valida e nessun file mancante.

- **Città costruita a fette** (`js/view3d.js`, `citySteps`/`streamCity`): quando il taxi si allontana, la nuova zona nasce in un gruppo nascosto, circa 5 ms a fotogramma, e sostituisce la vecchia in un colpo solo; auto in sosta, lampioni, portici, fermate ecc. sono preparati a parte e scambiati insieme. Il primo avvio e i salti lunghi restano immediati. Misure su Mac, qualità Alta, 6 ricostruzioni di fila: nessun fotogramma oltre 30 ms (prima 50–170 ms). In Ultra resta un singolo scatto di circa 180 ms. Chi aggiunge a `buildCity` nuovi elenchi globali deve inserirli in `cityLists()`/`cityMaps()`.

- **Lanciarazzi libero in città** (`js/razzi3d.js`, solo guida libera): arma modellata in spalla con le mani sulle impugnature, mira da sopra la spalla (tasto destro o `B`, clic o `F` per sparare; su touch **MIRA**, trascina, **FUOCO**), 6 colpi, uno al secondo, fino a 3 in volo, ricarica da Nico con `X` a 20 €. I missili esplodono su palazzi, terreno, mezzi e persone: auto in sosta spinte e danneggiate (`blastParked` in `js/view3d.js`), traffico fermo e fumante (`c.blast` in `js/game.js`), passanti a terra o in fuga senza sangue (`blast` in `js/crowd3d.js`), bruciature sui muri per 45 s, due stelle per esplosione con volante che arriva da lontano. Gli effetti sono in numero fisso, ridotto su touch. La missione si completa anche con un tiro libero sulla facciata. Misure su Mac, qualità Alta: 6 colpi di fila, 60 FPS, massimo 19 ms a fotogramma.
- **Set in Largo del Teatro**: il locale si chiama ora **DA SAVIANO** (prima MAMM Ciclofocacceria).

- **Esplosione potenziata in Ultra ed Extreme** (`js/razzi3d.js`): fuoco volumetrico che diventa fumo denso (texture 3D di rumore, fino a 3 scoppi insieme, 1 su touch), braci, più detriti e luce dello scoppio su facciate e strada. La luce è un termine unico aggiunto ai materiali in `js/view3d.js` (`patchBlast`, uniform `uBlastLight`, non su touch): non sostituirla con una `PointLight` creata durante il gioco, perché farebbe ricompilare tutti gli shader. In tutte le modalità la palla di fuoco non viene più tagliata dal muro colpito. Misure su Mac, finestra 1216×843, 5 colpi di fila: Extreme 60 FPS, massimo 18 ms; in Ultra un solo scatto di 183 ms alla prima raffica, causa non accertata.

- **Sette migliorie grafiche** (tutte modellate nel codice, nessun file scaricato):
  1. `js/hudlayout.js` (solo computer): in guida libera evento, obiettivo e messaggi si impilano nello spazio fra tassametro e minimappa, senza coprirsi.
  2. **Colle del Castello** (`hillGrass` in `js/view3d.js`): prato sui fianchi, circa 150 alberi e cespugli (70 su touch) lontani da strade e case. Tolte le celle del terreno di base sotto il porfido: le due superfici si compenetravano a chiazze. Tronchi rotondi.
  3. **Auto nitide**: in Media e Alta le auto in sosta usavano i colori per vertice anche da vicino; ora modello con texture (mappa colore a 1024, 512 su touch) entro 105/75 unità (85 su touch), versione ridotta con texture fino a 520, colori per vertice solo oltre. Vetri e fari definiti anche in Media e Alta (`setCarQuality(ultra, sharp)`).
  4. **Nico** (`js/libera.js`): felpa, berretto, occhiali e ciak agganciati alle ossa; non è più identico al giocatore.
  5. **Dehors e mercato** (`js/pedzones3d.js`, `js/extreme.js`): sedie con doghe e braccioli, tazzine, cassette di frutta per tipo.
  6. **Finestre** in Bassa, Media e Alta (`plainWindow` in `js/surfaces3d.js`): telaio, tende, tapparelle, vetrine con scaffali, tutto nello shader.
  7. **Danni** (`js/razzi3d.js`): intonaco staccato con mattoni a vista, vetri rotti sulle finestre vicine (60 s), auto in movimento annerite (`setBurnt` in `js/view3d.js`).
  Misure su Mac, finestra 1500×886, vicino al colle: Extreme, Alta, Media e Bassa touch 60 FPS, Ultra 59,7.
- **Versioni `?v=`**: `cars3d.js` e `models3d.js` sono importati da più file e devono avere lo stesso numero ovunque, altrimenti il browser ne carica due copie.

- **Colle senza distorsioni** (`js/view3d.js`): lo shader del rilievo alza ogni vertice e "stirava" tutto ciò che sta sul pendio (la salita arriva al 74%). `rigid(gruppo, modo)` precompensa la matrice: `suolo` per le auto, `asse` per le bici, `dritto` per le persone. Le case sul pendio sono livellate alla quota della strada (`buildingLevel`, `levelMesh`, `levelInstance`). Camera esterna, abitacolo e camera a piedi seguono la pendenza. Chi aggiunge un oggetto mobile alla scena deve passarlo a `rigid`. Il Castello mostrato è il palazzo vero in tutti i profili (prima, fuori da Extreme, c'era un castello con quattro torri).
- **Ciclisti nuovi** (`js/ciclisti3d.js`): quattro tipi di bici (città con cestino, corsa, trekking con borse, consegne) più lo scooter di Ultra/Extreme; persone vere in sella con mani e piedi su manubrio e pedali, casco, piega in curva, piede a terra da fermi.
- **Fermare e prendere qualsiasi mezzo** (`js/libera.js`, guida libera, a piedi): `G` ferma un ciclista o un'auto di passaggio entro 62 unità, un secondo `G` da vicino prende il mezzo; il proprietario scappa. Vale anche per le auto in sosta; gli autobus sono esclusi. Il mezzo del traffico lasciato resta in strada (`c.abandoned` in `js/game.js`) e si può riprendere. Una stella per le bici, due per le auto. Su touch compare il pulsante FERMA / PRENDI BICI / RUBA AUTO.

- **Loggiato della Salita al Castello** (`js/loggiato3d.js`): sostituisce l'edificio OSM 2733 con un portico ad archi che sale a gradoni, campata per campata, con scalinata interna percorribile a piedi, travi e lanterne. Aspetto di fantasia ispirato ai portici della zona, non un rilievo. In Classica (senza Arcade+) resta solido come prima.

- **Periferia e ambientazione** (tutto nel codice, nessun file scaricato):
  - **Suolo** (`js/periferia3d.js`, `hillGrass(groundMat, …)` in `js/view3d.js`): fuori dalla ZTL una "carta del suolo" disegnata a ogni zona (rosso prato, verde asfalto, blu ghiaia, nero lastre) decide che cosa mostra lo shader. Piazze, stazione e grandi edifici del centro restano lastricati.
  - **Giardini**: siepi, muretti, ringhiere, reti, staccionate, cancelli con cassetta postale, vialetti, alberi e cespugli attorno alle case entro 860 unità (430 su touch). Deterministici. Le recinzioni non hanno collisioni.
  - **Case** (`suburbHouse`): intonaci colorati, coppi, persiane o tapparelle, balconi, portone e garage sul lato strada; rimesse e box basse e semplici.
  - **Cordoli** più bassi e stretti, interrotti ai passi carrai; le superfici verticali non hanno più righe stirate (`planar` in `js/surfaces3d.js`).
  - **Negozi del centro**: vetrine affiancate e botteghe sotto i portici, 16 insegne generiche; Via Mercatovecchio porticata.
  - **Portoni in legno** in tutti i profili; **carte a terra** ridotte; **alberi di Ultra** anche in Media e Alta (`cityDetails.bind(true)`).
  - Misure su Mac, 1500×886: 60 FPS da fermi in Alta, Ultra, Extreme e Bassa touch; guidando 59–60 con pochi scatti di 50–67 ms al primo passaggio, nessuno al secondo (provato in Alta). Nessun passo della costruzione oltre 12 ms.

- **Urti con l'arredo urbano** (`js/urti3d.js`): ogni oggetto ha un tipo in `KINDS` con velocità a cui cade e a cui viene lanciato, freno, danno e materiale. Sotto soglia è solido e ferma il taxi; a terra si schiaccia passandoci sopra. Vale per lampioni, semafori, pensiline, panchine, cestini, dissuasori, rastrelliere, fontanelle, fioriere, siepi, muretti, reti, staccionate, cancelli, pilastri, cespugli, alberi giovani; coni e transenne dei cantieri volano via singolarmente. Alberi grandi, monumenti e colonne dei distributori sono fissi. Ciò che è caduto resta a terra per tutto il turno. A piedi le recinzioni sono solide (i cancelli no). Le esplosioni abbattono tutto nel raggio. Chi aggiunge un oggetto usa `crash.unit(tipo, x, z, yaw)` e `attachProp(...)` per le sue parti.
- **Passanti** (`js/passanti.js`, `js/models3d.js`): nascono anche nelle vie pedonali, svoltano agli incroci, si scansano fra loro, si fermano a parlare a coppie con gesti a turno, saltano via davanti al taxi (non sempre: più è veloce, meno ci riescono), se colpiti vengono sbalzati e poi si rialzano. Volti, tessuti e colori vari anche in Media e Alta; la vita di strada di Ultra anche in Alta. A piedi `E` saluta un passante.
- **Interni dei locali** (`js/arredi3d.js`, `js/bars3d.js`): bottiglie di quattro forme con etichetta, bicchieri trasparenti, banco a specchiature, finestre sulla via (giorno/sera), lavagna col menu del locale, macchina del caffè, tavoli con clienti seduti che parlano e bevono, barista che va allo scaffale a ogni ordine. Ingresso animato: passi verso la porta, dissolvenza, camminata fino al banco con la camera che segue (`approachBar`); con "riduci movimento" si entra subito.

- **Ruota delle armi, bombe a mano e molotov** (guida libera, a piedi): ruota a otto spicchi in `js/zaino.js`; le icone sono i modelli veri resi una volta sola (`js/oggetti3d.js`, funzione `icon`), al centro nome, scorte, danno, raggio e gittata. Gli indici di `equipped`: 0 mani, 1 torcia, 2 fotocamera, 3 kit, 4 pellicola, 5 lanciarazzi, 6 bombe, 7 molotov; la posizione sulla ruota è `at`, indipendente dall'indice.
  - `js/granate3d.js`: traiettoria mostrata mentre si mira, rimbalzi, spoletta di 2,6 s; la molotov si rompe al primo contatto e brucia 14 s (circa la metà con la pioggia). Il fuoco passa a siepi, staccionate, cespugli, panchine e alberi giovani (`flammable`, `char`, `ash` in `js/urti3d.js`), annerisce le auto in sosta e dopo circa 5 s le fa scoppiare (`heatParked` in `js/view3d.js`), ferma il traffico, fa scappare i passanti e toglie salute a chi ci cammina dentro. Fiamme in numero fisso, ridotte su touch.
  - Si parte con 3 bombe e 3 molotov; da Nico 20 € riempiono tutto (6 razzi, 6 bombe, 6 molotov). Due stelle per un'esplosione, una per un incendio.

- **Materiali dei palazzi** (`js/facciate3d.js`, foto in `assets/textures/palazzi/`, Poly Haven CC0):
  - Famiglie: `intonaco`, `curato`, `rovinato`, `scrostato` (con mattoni a vista), `mattoni`, `pietra` (anche zoccoli e colonne), `cemento`, `lamiera` (capannoni); coppi fotografici sui tetti. La casa prende famiglia e tinta dal suo seme, quindi è sempre la stessa.
  - Le foto (21 file, 12,3 MB) si scaricano dopo l'avvio solo in Alta, Ultra ed Extreme. In Media e Bassa restano le texture disegnate dal codice, con lo stesso invecchiamento.
  - Invecchiamento nello shader: umidità alla base, sporco e colature sotto la gronda, colature sotto i davanzali, toni diversi da casa a casa. Le `uv` dei muri non sono coordinate d'immagine: portano fase delle finestre e altezza + seme (`facades.tag`). Un nuovo muro va passato a `facades.facade(materiale, famiglia)` ed eventualmente a `tag`.
  - `js/surfaces3d.js` non tocca più i materiali in `facades.own`: l'intonaco unico di Ultra e `facciata4k` di Extreme non si usano più sui muri (`intonaco` resta per le cornici in Extreme).
  - "WebGPU città" (`js/esterni.js`): stesse foto, ma senza invecchiamento né mattoni a vista e con contrasto più forte. Corretto anche l'atlante delle vetrine (16 righe, non 8).
  - Misure su Mac: 60 FPS da fermi in tutti i profili a 860×433, e in Alta ed Extreme a 1720×866; in movimento in Extreme 59–60, con 1–2 scatti di 50–101 ms al primo passaggio.

- **Acqua** (`js/acqua3d.js`, `GameMap.waterAt` in `js/map.js`, `splash`/`plunge` in `js/game.js`):
  - `waterAt(x, y)` dice se c'è acqua scoperta: `deep` per i corsi con "Ledra" nel nome e per i laghetti, basso per le altre rogge e il Cormor. Dove passa una strada il canale è tombato e restituisce null.
  - Taxi nel Ledra o nel laghetto: tuffo, l'auto affonda per 3,6 s, poi torna sull'ultima strada; stato del taxi −18 (non in guida libera). Nelle rogge basse solo spruzzi e rallentamento. A piedi si affonda e si cammina piano.
  - I pool di gocce e cerchi sono fissi. `T.splash(x, y, waterAt, forza)` serve anche per altri oggetti. Gli arredi OSM che cadrebbero sopra il Ledra non vengono costruiti.
- **Al Laghetto Alcione** (Via dei Prati 44) e **Brasil Bar Café** (Viale Europa Unita 107): in `js/venues.js` con `at` (punto esatto del civico, da OpenStreetMap) ed `extra` (voci di menù in più); fermate in `js/mapdata.js` (id 59 e 60). Aspetto e arredi sono ancora quelli standard del tipo di locale, in attesa di indicazioni. Prezzi di grigliata (16 €) e cocktail (7 €) di fantasia.
- **Laghetti**: `lakes` in `js/mapdata.js`. Quello dell'Alcione non è nei dati OSM: forma, misura e posizione sono di fantasia. `mapdata.js` è generato da `tools/osm/bake_map.py`: rigenerandolo vanno rimessi `lakes` e le ultime due fermate.

- **Missione di Nongio** (`js/nongio3d.js`, guida libera): Nongio aspetta in Parco Cairoli (`PARK`; è il verde lungo Via Benedetto Cairoli, senza nome in OpenStreetMap), sale in auto, si va al laghetto e si incendia "La Baracca", capanno abbandonato **inventato** sulla riva opposta al ristorante. Tre molotov a segno (lancia anche lui dopo la tua prima), 17 s di rogo (a 10,5 s Nongio avverte delle bombole del gas), esplosione, poi ci si allontana: +120 €. Il ristorante vero "Al Laghetto Alcione" non è un bersaglio della missione: non sostituirlo alla baracca. In corso, la missione prende il posto di quella di Nico nell'indicazione in alto (`goal()`).
- **Gente**: i viaggiatori stanno sul piazzale pedonale della stazione (`js/station3d.js`); parte di loro è passata davanti al Brasil Bar Café. In `js/crowd3d.js` `EXTRA` aggiunge gruppi fissi con `folk` (persone, tavoli, solo notte, ballo, lampadine): Brasil e laghetto di notte.
- **Corporature**: `createPersonFigure({ full: "#colore" })` dà un corpo robusto con vestito di quel colore (`fullFigure` in `js/models3d.js` allarga i vertici attorno alle ossa, animazioni comprese).
- **Esplosione della baracca** (`js/fungo3d.js`): fungo di sfere istanziate in un solo oggetto riusato, più lampo, onda d'urto e anello di condensa; dura 30 s. `prepare()` compila gli shader all'arrivo al laghetto: senza, il botto fa uno scatto di 250 ms. A piedi l'inquadratura si alza da sola se si guarda il fungo (`look`). Entro 85 unità si perde salute, entro 55 si cade. Resta un cratere fino alla partita successiva. Con "riduci movimento" il lampo è più tenue e la camera non trema. `weapon.boom(x, y, z, forza)` e `weapon.quake(k)` in `js/razzi3d.js` sono riusabili.

- **Guida libera: missioni e salvataggio** (`js/missioni3d.js`, `js/lavori3d.js`, `js/libera.js`):
  - Soldi, kit, armi, pellicola e missioni fatte stanno in `localStorage` alla chiave `taxiUdineLibera` (ogni 2 s se cambia qualcosa, e quando si chiude la pagina). Non toccano il profilo del tassista. "Ricomincia da zero" è in fondo all'elenco.
  - L'elenco delle missioni è nello stradario (M, anche a piedi, o un clic sul riquadro in alto). `IDS`, `aim(id)` (obiettivo) e `offer(id)` (elenco) in `js/libera.js`: una missione nuova va aggiunta in tutti e tre. `G.pins` porta i segnaposto alle mappe; il percorso sulla strada usa `G.route` con `free:true`.
  - Nongio dopo la baracca: "Passaggio scottante" (seminare i vigili, stazione, 150 €) e "Un'auto per Nongio" (rubarne una e consegnarla in Via dei Prati, fino a 170 € secondo i danni).
- **Vigili della guida libera** (`js/inseguimento3d.js`): 1–5 stelle; vedono il giocatore solo senza muri in mezzo (150 unità a piedi, 260 in auto); restando fuori vista 10–22 s si seminano. Da 1 a 4 pattuglie (3 su touch), posti di blocco da tre stelle, sfondabili sopra 72. Multe 10/40/90/180/350 €; da tre stelle arresto, mezzo confiscato e armi sequestrate. Baracca: nessuna chiamata finché non esplode, poi cinque stelle con 16 s di vantaggio.
- **Riquadro obiettivo** (`#free-goal`): titolo, frase, freccia, distanza, soldi; i tasti compaiono solo quando servono.
- **Rifiniture**: bicchieri e cappellini agganciati alle ossa (`holdThings` in `js/crowd3d.js`, `userData.drink` in `js/models3d.js`); tutte le rogge scavate (`STREAM_Y`, uguale a `level` in `GameMap.waterAt`); cornici di finestra in rilievo (`casing`), cornicione a due gradini, vetri in ombra; piano terra a bugnato, scuro o chiaro nei palazzi alti (`js/facciate3d.js`); portoni davanti allo zoccolo e niente finestre dietro portoni e vetrine (`busy`).

- **Skate park dei Rizzi e festa hip hop** (`js/skate3d.js`): pista in cemento del Parco urbano "Ardito Desio", dietro l'università. Posizione e perimetro da OpenStreetMap (way 366318058, circa 30 × 30 m); bowl, bank, muretto e binari risultano nella scheda di skateparks.world, ma misure e disposizione sono di fantasia, come DJ e nome della festa ("Rizzi Jam").
  - Di giorno 3 skater; di notte (18–6) 6 skater, palco con DJ e MC, breaker a turno nel cerchio, pubblico (gruppo `skatepark` in `EXTRA` di `js/crowd3d.js`), fari e lampadine. Su touch 4 skater, 2 breaker, 14 persone.
  - `heightAt(u, v)` è la superficie: la usano gli skater e chi cammina (`skate.lift` in `js/bars3d.js`). Se si cambia una rampa va cambiata lì e nella geometria. Le auto trovano le rampe solide (`skate.solid`); investimenti, pugni ed esplosioni fanno cadere gli skater, che poi si rialzano.
  - Musica: base originale a 92 BPM calcolata una volta con `OfflineAudioContext` e mandata in ciclo; segue il cursore "Radio e musica", cala con la distanza e abbassa la radio dell'auto. Le pose seguono il tempo della musica.
  - Pose: `createPersonFigure({ hip: {}, rider: true })`, angoli in `userData.hip`, applicati da `hipPose` in `js/models3d.js` (`line` mette i piedi in riga sulla tavola).
  - `skateClear` in `js/view3d.js` tiene liberi dagli alberi pista e pubblico. Nuova fermata id 61 in `js/mapdata.js`: va rimessa se si rigenera il file.
- **Bar Verdi** (Viale XXIII Marzo 1848, 25; angolo Via Manzini, punto del bar "Verdi" in OpenStreetMap): in `js/venues.js`, che ora accetta anche `menu` (listino proprio), `tag`, `intro` e `sober`. Piatti e prezzi del pranzo sono di fantasia. Fermata id 62 in `js/mapdata.js`: va rimessa se si rigenera il file.
- **Dai Croati** ha sostituito "Love Street Food" in Piazza Primo Maggio (`js/bars3d.js`): nome, insegne, colori, menù e piatti sul banco. L'id interno resta `love` per non perdere i salvataggi. Prezzi di fantasia.
- **Missioni nei turni** (`js/turni3d.js`): dalla seconda corsa in poi, fra un cliente e l'altro, arriva una telefonata (1 accetta, 2 rifiuta, 16 s per decidere; rifiutata, torna due corse dopo). `PLAN` dice quali missioni escono in ogni turno: mattina pellicola; punta film e auto; movida baracca e fuga. Prima quelle mai fatte, poi a rotazione.
  - Accettando, `G.run` del turno finisce in `run.parent` e al suo posto parte una corsa di guida libera con `run.mission`: tempo, clienti e incasso sono fermi. Le stesse regole di `js/libera.js`, `nongio3d.js`, `lavori3d.js` valgono con `only()` = missione unica. Armi solo quelle della missione, niente soldi di guida libera.
  - Finita la missione (`state.over`) si seminano i vigili e si torna al taxi: `resume` rimette il turno. Paga in crediti officina (metà se la missione era già stata fatta), non nell'incasso. Arresto da tre stelle o abbandono (dallo stradario) = fallita. Multe del turno `FINE` 5–25 €. Se i vigili ti vedono alla guida del tuo taxi, reputazione −4.
  - Le missioni fatte nei turni valgono anche in guida libera (`storeDone`). Chiudendo la pagina a metà missione si riprende dall'ultima corsa. Solo nella vista 3D.
- **Motore del taxi** (`js/motore.js`, caricato prima di `suono.js`): un solo quattro cilindri calcolato all'avvio, senza file. Cicli a giri diversi, in tiro e in rilascio, sfumati fra loro; tre rapporti lunghi, perché l'auto arriva al massimo in poco più di un secondo. Sostituisce due registrazioni e un sintetizzatore che suonavano insieme con note diverse. I cicli MP3 (`seamless` in `js/suono.js`) perdono il silenzio ai bordi, che faceva un vuoto a ogni giro.
- **Voci** (`goodVoices` in `js/suono.js`): escluse le voci robotiche del Mac (Eddy, Flo, Grandma, Rocko…), che Chrome elenca; precedenza a quelle scaricate in qualità migliorata.
- **Movimento** (`js/view3d.js`): simulazione e disegno usano lo stesso orologio (`timer.update(stamp)`) e la camera insegue con `chaseTo`, che non dipende dal ritmo dei fotogrammi. Non tornare al semplice `lerp`: l'auto trema quando gli FPS variano.
- **Prestazioni** (`js/risparmio3d.js`), a parità di immagine:
  - Le posizioni si calcolano una volta per fotogramma (`placeAll`), saltando ciò che è nascosto; la città è ferma (`freeze`). `scene.matrixWorldAutoUpdate` è spento: chi disegna la scena per conto suo deve chiamare prima `placeAll()`. Un oggetto congelato (`_frozen`) che si muove non si aggiorna.
  - Persone: posa a fotogrammi alterni oltre 170 unità e uno su quattro fuori campo (`pace` in `js/models3d.js`); triangoli ridotti oltre 160 (`lighter`); ossa nascoste al motore grafico se non reggono oggetti.
  - Una sola lampada per tutti i locali (`streetLamp` in `js/bars3d.js`), davanti al più vicino. Ogni luce in più si paga su ogni pixel: non aggiungere `PointLight` nella scena principale.
  - Cornici delle finestre fuori dai riflessi. Provato e scartato: dividere la città in riquadri (più lento).

## Luce notturna precalcolata (centro e stazione, solo Extreme)

- `js/lucicalcolate.js`: di notte vetrine, finestre, insegne e lampioni illuminano davvero muri, portici, strada, auto e persone, con ombre e rimbalzi. Si aggancia in `patchTerrain` (`js/view3d.js`) a tutti i materiali Standard e Lambert, come la luce delle esplosioni: **un nuovo materiale non richiede nulla**. Solo computer ed Extreme; altrove `uBake.z` vale 0.
- Dati: `assets/textures/luce/X_Z.luce`, riquadri di 216 unità (72 m) da circa 300 KB, più `zone.json` con l'elenco. Coperti: riquadri 39–46 x 26–33 (San Giacomo, Mercatovecchio, Libertà, castello, Primo Maggio) e 44–51 x 41–44 (stazione, via Roma). Il gioco tiene in memoria 6x6 riquadri attorno alla telecamera e ne sostituisce al massimo uno per fotogramma. Dove finiscono i dati la luce sfuma e torna quella di prima.
- Le chiazze disegnate a terra (`lampPoolMesh`, `neonPoolMesh`) spariscono dove c'è la luce vera (`baked.covers`).
- **Se si cambiano palazzi, vetrine, insegne o lampioni in queste zone la luce va ricalcolata**, altrimenti resta quella vecchia. Con il gioco sulla porta 8793 e Chrome aperto con `--remote-debugging-port=9333`: `tools/luci/zona.sh <riquadro x> <riquadro z> <cartella di lavoro> assets/textures/luce` rifà un blocco di 4x4 riquadri (circa 2 minuti e mezzo su M4), poi `python3 tools/luci/elenco.py`. Lo stesso comando serve ad aggiungere zone nuove. Riquadro = coordinata del gioco / 216.
- Auto, persone e oggetti mobili sono esclusi. Le botteghe dettagliate esistono solo vicino al taxi: l'esportatore fa il giro della zona per raccoglierle. Le intensità dei tipi di luce (`g`) sono in `calcola-luci.mjs`.
- I materiali usano al massimo 13 texture su 16 disponibili: non aggiungerne altre a tutti i materiali senza controllare.

## Riflessi in Extreme senza righe

- In Extreme la scena è più piccola dell'immagine finale. Nel passaggio finale (`GradeShader`) **non usare `dFdx`/`dFdy` sulla profondità**: due pixel vicini possono leggere lo stesso punto e il calcolo dà righe. `eyeAt` legge i punti veri con `texelFetch`. La ricerca del riflesso ora affina il punto d'incontro con quattro dimezzamenti.
- Prova separata in WebGPU: `GTT-Prova-WebGPU` (non fa parte del gioco e non va pubblicata).

## Edifici simbolo costruiti in Blender (mai su telefono; prima serie da Alta in su)

- `js/edifici3d.js`: 18 modelli in `assets/models/edifici/` (Loggia, San Giovanni, Torre, San Giacomo, duomo e campanile, stazione, Teatro Nuovo, Grazie, Tempio Ossario, Palamostre, palazzo INA, Casa Veneziana, autostazione, castello con Santa Maria, Contadinanza e Arco Bollani). Tabella `SITES`: posizione, fronte, edificio OSM che sostituiscono.
- Il colore sta nei vertici e il materiale si sceglie dal nome ("Intonaco#f1dcc4"): un solo materiale per tipo. Muri con le foto di `js/facciate3d.js`; texture proprie in `assets/textures/edifici/`. `VetroAcceso` si accende al tramonto.
- `js/landmarks3d.js` tiene le versioni semplici per Media, Bassa e telefono: `conceal(sito, sì/no)` le nasconde quando c'è il modello nuovo. `arcade.rails` (`js/map.js`) sono le balaustre solide della Loggia.
- Sorgenti in `GTT-Prova-Blender/edifici` (da non pubblicare); si leggono con `LEGGIMI.md`. Le finiture dell'autostazione sono inventate: mancano foto.
- Fari notturni dei monumenti: `tools/luci/fari.json`. Riquadri di luce ricalcolati anche attorno a questi edifici.

### Seconda serie: palazzi, porte, stadio e case del centro
- Nove modelli in più: Palazzo D'Aronco (3133+3186), Porta Manin (3623), Porta Aquileia con le mura (1963+2117), Palazzo Antonini di Palladio (3054), Palazzo Antonini-Belgrado (4016), Palazzo Patriarcale con Sant'Antonio (9718), Stadio Friuli (7570+7568), case di piazza San Giacomo (6 edifici) e di via Mercatovecchio (20 edifici).
- Questi si caricano in **ogni** qualità del computer (`always` in `SITES`); su telefono restano le sagome semplici. `all:true` = l'ingombro per la telecamera vale anche per gli edifici in `also`.
- Le case sono generate da `e.py`: ogni fronte su strada è diviso in case di larghezza, colore, altezza e arcate diverse. Colori e finestre sono verosimili, non il rilievo delle singole case.
- **Portici percorribili e botteghe**: `js/portici-data.js` è generato (`porta-nel-gioco.py` nella cartella dei sorgenti): colonne, parete arretrata e vetrine per edificio. `js/view3d.js` li aggiunge ad `arcades` e `stores` a ogni ricostruzione della zona. Non modificarlo a mano.
- La vecchia Porta Aquileia di `js/extreme.js` era una quindicina di metri più a nord: si vede solo se manca il modello.

## Al Marinaio: locale di prova modellato in Blender (computer)
- **Interno** (`js/stanze3d.js`, `assets/models/locali/marinaio.glb`): la luce della sala è già calcolata in `assets/textures/locali/marinaio-luce.jpg`, quindi i materiali non usano le lampade del gioco. `luce` in `STANZE` è il valore del bianco stampato da `luce.py`: se si ricalcola l'immagine va aggiornato.
- `js/bars3d.js` costruisce l'interno di sempre e, quando il modello è pronto, nasconde tutto tranne persone, bicchieri, bottiglie, insegna, finestra, lavagna e macchina del caffè (`userData.stay`). Tavoli, banco e mensole del modello stanno alle stesse quote: se si spostano nel gioco vanno spostati anche nel modello.
- **Facciata** (`front()` in `js/edifici3d.js`, `marinaio-fuori.glb`): prende il posto di quella di `js/shopfronts3d.js`; urti, porta e segnalino non cambiano.
- Arredi inventati a partire dal carattere del locale (archi di mattoni, legno scuro, tovaglie a quadri): non è il rilievo del locale vero.
- Sorgenti: `GTT-Prova-Blender/locali` (`marinaio.py`, `fuori.py`, `luce.py`, `tex.py`), da non pubblicare. Per aggiungere un locale: modello, immagine delle luci, una riga in `STANZE` e una in `FRONTS`.

## HUD del computer: cruscotto

- `js/hudlayout.js` e `css/hud.css` (classe `hudb` su `<html>`, su computer **e telefono**; le misure del telefono sono in fondo a `css/hud.css`, sotto `.hudb.touch`, con casi a parte per schermi stretti e per il verticale). In basso il cruscotto (corsa, tassametro, velocità e via), in alto a destra la mappa tonda, in alto a sinistra obiettivi ed eventi, in basso a sinistra ZTL e vigili, in basso a destra i messaggi a fumetto, uno alla volta.
- **Al centro dello schermo non va nulla.** Gli elementi sono gli stessi di prima (stessi `id`), solo spostati: un avviso nuovo si fa con `game.toast(testo, "good|bad|info", ms)`; "Nome: frase" mostra il nome nel fumetto. `GttHud.say({from, text, note, color, urgent})` per messaggi propri.
- Un elemento nuovo fuori dal cruscotto va aggiunto a `NOTES`/`ACT_CLASS` in `js/hudlayout.js`, altrimenti si sovrappone.

## Sosta e semafori fuori dalla carreggiata

- `parkingSlots`/`findSlots` in `js/view3d.js`: i posti stanno in piazzole larghe `PARK_W` **a lato** della strada, con asfalto, strisce e cordolo. Un posto si crea solo se è libero da altre strade, case, acqua, alberi, fermate e lampioni, ed è permesso da `GttParking.rule`. Non si parcheggia più a `r.w/2-4.9`.
- I lampioni non si spostano (le luci notturne sono precalcolate): cedono i posti auto. Panchine, cestini e simili passano dietro alla piazzola.
- Semafori: OpenStreetMap li segna in mezzo all'incrocio; `corner` in `addFurniture` cerca l'angolo libero più vicino, uno solo per angolo.
- `GttMobility.registerBay` usa un posto vero (i vicini restano vuoti): chi si ferma esce dalla corsia. `curbLines` in `js/parking.js` non si disegna più.

## Mezzi costruiti in Blender

- `assets/models/mezzi/`: polizia locale, bus, pompieri, ambulanza, tre camion (furgonato, ribaltabile, cisterna), due sportive (coupé, GT), utilitaria, SUV e pickup. `_l.glb` = versione leggera, per telefono e auto in sosta lontane. Sorgente unico: `GTT-Prova-Blender/mezzi/mezzi.py`.
- `js/cars3d.js`: `EXTRA` (file e lunghezza), `MODELS` (più modelli per lo stesso tipo, scelti dal colore). Il nome del materiale conta: `paint` prende il colore del traffico, `windows`, `tires`, `wheels`, `headlights`, `rear lights`, `flashers…`, `amber` hanno la loro resa. In sosta: voci "tipo#colore" in `PARKED_MODELS`.
- Non più usati: `assets/models/vehicles/` e `reali/european-police-car.glb`.

## Mezzi solidi, bus che si fermano, prestazioni dei mezzi rubati

- `js/mobilita.js` (`GttMobility`): `SIZES` = ingombro di ogni tipo (mezza lunghezza, mezza larghezza); `push` spinge un punto fuori dalla carrozzeria, `gapTo` è la distanza dalla carrozzeria, `clash` l'urto con i mezzi lunghi, `own(G)` l'ingombro del mezzo guidato. Non usare più cerchi attorno al centro: un bus è lungo 45 unità.
- A piedi: `offCars` in `js/bars3d.js` vale anche da fermi. `walker` in `js/mobilita.js` ferma chiunque arrivi davanti al giocatore a piedi, bus di linea compresi; dopo 2,5 s suonano.
- Si rubano tutti i mezzi del traffico, anche i bus di linea e i camion (guida libera e missioni). `free.type` è il tipo guidato; lasciato il mezzo, resta `abandoned`.
- **Prestazioni**: tabella `PERF` in `js/mobilita.js` (punta, ripresa, sterzo, freni, tenuta, danni; 1 = taxi). I potenziamenti del garage valgono solo per il taxi. Le auto in sosta prendono il tipo da `PARKED_TYPES` in `js/libera.js`.
- Nongio non accetta bus e camion per "Un'auto per Nongio".
- **Tachimetro**: `GttMobility.kmh(v)` (velocità × 1,08) è l'unica conversione; usarla ovunque si mostri una velocità e tenere coerenti i limiti scritti nei testi (nonna: 92 di gioco = 100 km/h).

## Interazione con l'ambiente: oggetti, autobus, semafori, operai

- **Cose da usare con E** (`js/usa3d.js`): panchine, fontanelle, cestini, siepi (solo con i vigili che ti cercano e non ti vedono), pensiline. Gli oggetti sono le schede di `js/urti3d.js` (`crash.near`). Per aggiungerne uno: voce in `LABEL` e `REACH`, poi il gesto in `use()`. `foot.hiding` = nascosto, `foot.riding` = a bordo del bus. In guida libera si paga in euro, nel turno in crediti.
- **Autobus da passeggero**: destinazioni in `PLACES` (nomi di `GameMap.locs`), più "Vicino al taxi". Il bus è un mezzo di `G.traffic` con `line`: lo muove `step()` lungo `GameMap.routeTo`, non la simulazione normale. Senza soldi si sale lo stesso, con rischio di controllore.
- Traffico, pedoni e bici ora nascono attorno a `eye()` (`js/game.js`): il giocatore se è a piedi o sul bus, altrimenti il taxi.
- **Semafori** (`js/semafori.js`): incroci e linee di arresto ricavati da `FURNITURE.signal`; `limit()` ferma i mezzi, `ran()` dice se il giocatore è passato col rosso (primo avviso, poi multa di 8 € una volta su due, solo nel turno). Pali disegnati in `addFurniture`, lampada accesa in `signalGlow` (`js/view3d.js`). Palo abbattuto = nessun semaforo per quella strada. Ambulanze e pompieri passano. In pausa: SEMAFORI SÌ / LAMPEGGIANTI. Solo in 3D.
- **Danni che restano** (`js/cantieri3d.js`): `G.scars(x,z,id)` segnala un danno; dopo 45 s senza altri danni e senza inseguimento arriva il furgone con due operai, che rimettono in piedi gli oggetti (`crash.restore`) e cancellano bruciature e vetri rotti (`weapon.repair`). Lontano dal giocatore la riparazione avviene fuori scena. Le auto distrutte non vengono sostituite.

## Persone che reagiscono e fatti di strada

- **Dialoghi** (`js/dialoghi3d.js`): E su un passante apre il dialogo, le risposte sono i tasti 1–4. Ogni passante ha un carattere (`pd.mood`), può chiedere un euro, una foto o una strada (si risponde guardandosi intorno). "Novità?" può annunciare un fatto di strada vero. Chi è stato buttato a terra scappa (`pd.hurt`).
- **Testimoni** (`report` in `js/interventi.js`, solo guida libera): uno telefona per 5 s (`G.witness`), altri filmano (`pd.film`), gli altri scappano. Se la telefonata finisce arrivano i vigili; se lo convinci (E, 10 €) o la telefonata si interrompe, no. Senza testimoni non arriva nessuno. I mezzi occupati hanno sempre la vittima che chiama dopo 6 s; quelli parcheggiati no. Esplosioni e incendi avvisano sempre. Filmati = 5 s in più per seminarli.
- **Fatti di strada** (`js/eventi3d.js`): `KINDS` = guasto, scippo, portafoglio, tamponamento; uno alla volta, ogni 65–125 s, mai durante corse, chiamate, inseguimenti, missioni o su mezzi rubati. Per aggiungerne uno: `begin`, `where`, `text`, `target`, `use`, `frame`, `late`, `stop` ed eventuale `menu`. Le auto coinvolte stanno in `G.traffic` con `event`, `abandoned` e `kind` (tipo di mezzo fisso).
- Prova a mano dalla console: `taxi3d.bars.events.start("scippo")`.

## Prestazioni al primo uso, tetti, ostacoli sulla strada

- **Mai aggiungere o togliere luci mentre si gioca** (`visible`, `add`, `castShadow` di una luce): three.js ricompila tutti i materiali e il gioco si blocca fino a mezzo secondo. I fari del taxi a piedi restano nella scena a intensità zero (`beamPower` in `js/view3d.js`).
- Nel menu `prepareMenu` disegna una volta una sala fuori scena (`bars3d.warm`): gli effetti dei locali sono pronti alla prima visita. I volti dettagliati nascono uno per fotogramma (`sculpted` in `js/models3d.js`).
- **Tetti** (`addRoof`): padiglione solo su quadrilateri veri o piante quasi rettangolari; altrimenti falde che seguono il contorno. Il vecchio criterio (area oltre l'80% del rettangolo) faceva sporgere 6.500 tetti.
- **Ostacoli** (`barrier` in `js/mobilita.js`): davanti a taxi lasciato in strada, furgone degli operai e ambulanza ferma, il traffico si arresta secondo l'ingombro vero e, se c'è spazio, aggira (`c.dodge`). Le pattuglie si scostano (`avoid`); i mezzi di servizio sono solidi a piedi (`G.services`).
- Lampioni spenti di giorno (`DAY.lamp`). Cordolo delle rotonde interrotto dove entrano le strade (`addRoundabout`).
- **Edifici simbolo**: gli stessi ovunque; il telefono carica `nome_l.glb`.

## Pugni a chiunque e concerto serale

- `strike` in `js/models3d.js` fa cadere qualunque figura in scena (pubblico, chi siede, personaggi); passanti (`G.peds`) e folla dei locali si provano prima. `userData.untouchable` esclude una figura. L'ultimo colpo sta in `G.fright`.
- Il concerto serale di Piazza Primo Maggio è stato tolto su richiesta: non rimetterlo. Tra folla e tifosi qualcuno chiama sempre i vigili.

## Stesso gioco in ogni qualità (regola)

**Regola:** persone, mezzi, edifici, oggetti, eventi, missioni, danni e numeri di gioco sono identici da Bassa a Extreme e sul telefono. Fra una qualità e l'altra cambiano solo resa e definizione: texture, ombre, riflessi, effetti, distanza a cui si semplifica.
- Vietato mettere contenuti dietro `quality`, `extreme`, `MOBILE` o `TAXI_TOUCH`. Se qualcosa pesa, si alleggerisce (modello `_l`, meno triangoli lontano), non si toglie.
- `js/edifici3d.js`: tutti gli edifici sempre; sul telefono versioni leggere senza uv e pezzi minuti (`GTT-Prova-Blender/edifici/leggeri.py`: rilanciarlo per ogni modello nuovo, altrimenti sul telefono manca). Oltre 2.600 unità il telefono li scarica dalla memoria.
- `js/vitaUltra.js` (gente seduta, autista, cliente che saluta e sale) gira ovunque, come ombrelli, sala e facciata di Al Marinaio, portici percorribili.
- Prima di pubblicare: stessa sequenza (panchina, evento, autobus, pugno, semafori, locale) in bassa, media, alta, ultra, extreme e `&touch=1`.
- **La vista 2D non esiste più**: il gioco si apre sempre in 3D da `index.html` (il vecchio `?view=3d` è ignorato). `js/render.js` disegna solo minimappa e stradario. Se il 3D non parte, `js/view-switch.js` spiega il motivo e offre di riprovare.

## Revisione 170: notte, traffico, urti, soldi

- **Schermo nero di notte (qualità Alta)**: negli shader usare `pow(max(x,0.),n)` anche per i `varying`: con l'antialiasing hardware escono di poco dai limiti e un solo punto non valido, sfocato dal bloom, annerisce tutto. `view3d.js` ha anche un filtro di sicurezza sul bloom. Dopo ogni nuovo `ShaderMaterial` provare Alta di notte.
- **Traffico agli incroci** (`js/mobilita.js`): `bend` sceglie la strada successiva e rallenta, `turnInto` ci passa, `smooth` arrotonda la curva. Inversione solo nei vicoli ciechi. Non spostare `c.x/c.y` direttamente: si lavora su `road`, `s`, `dir`, `lat`.
- **Taxi rivali** (`driveAlongRoute` in `js/game.js`): tengono la destra e superano; `px/py` è il punto sul percorso, `x/y` quello disegnato.
- **Urti**: `countHit()` conta qualsiasi urto (arredo, auto in sosta, persone, bici, muri) per i bonus "senza urti". Un investimento = una multa sola.
- **Cliente**: sale e scende sotto i 45 km/h (`STOP_SPEED`).
- **Soldi**: `T.payFoot(euro)` per ogni spesa a piedi (contanti in guida libera, crediti nel turno). In guida libera niente multe per ZTL o tamponamenti.
- **Facciate**: `facadeBox` per porte e finestre (disegno solo davanti e dietro); ogni vetrina deve avere una voce in `stores`, con lato da `outward`, altrimenti l'insegna resta vuota.

## Infissi, balconi, vetrine e tende in Blender

- Sorgente: `GTT-Prova-Blender/facciate/kit.py` (da non pubblicare) → `assets/models/facciate/kit.glb`, 13 pezzi, circa 4.500 triangoli in tutto. Un solo materiale: colore e ombre dei contatti nei vertici, `uv.x`=1 dove vale la tinta dell'esemplare, `uv.y` = superficie (pietra, vernice, ferro, ottone, vetro).
- `js/view3d.js` elenca i pezzi in `fittings` con `fit(tipo, x, y, z, yaw verso l'esterno, tinta, scala x, scala y)`; `js/infissi3d.js` disegna solo quelli vicini (215 unità, 125 sul telefono), uguali in ogni qualità. Da lontano restano le scatole: devono stare **dietro** al pezzo (sporgenza massima 0,5 per finestre e persiane, 0,85 per i portoni).
- Per un pezzo nuovo: funzione in `kit.py`, voce in `MAX` di `js/infissi3d.js`, chiamata a `fit`.
- `takenBy` esclude i tratti occupati dai locali veri: vale per infissi, vetrine, insegne e luci.

## Alberi e arredo urbano in Blender

- `js/verde3d.js` carica prima della città `assets/models/arredo/arredo.glb` (lampioni, panchine, cestini, pensiline, semafori, fontane, rastrelliere…), `assets/models/alberi/alberi.glb` e `assets/textures/ultra/foglie.webp`. Sorgenti in `GTT-Prova-Blender/arredo` e `/alberi` (parte comune: `pezzi.py`), da non pubblicare.
- **Arredo**: in `addFurniture` si usa `kit("nome")`; le parti che si accendono (`vetro_*`, luci dei semafori) sono pezzi a parte con il loro materiale. Tutto resta abbattibile (`attachProp`).
- **Alberi**: `addTree(specie, x, z, scala, foglia, giro, unit, altezza)`, specie `platano`, `platano2`, `tiglio`, `giovane`, `cipresso`, più `cespuglio`. Ogni forma ha due versioni: `_b` a volumi (Bassa e telefono) e quella con le foglie (Media in su, `RICCHI` in `js/cittaUltra.js`). Posizioni e numero sono identici.
- Le foglie hanno opacità diverse: d'inverno `alphaTest` più alto ne toglie una parte.

## Locali, piazze e periferia in Blender

- Sorgenti in `GTT-Prova-Blender/dehors` e `/casa` → `assets/models/dehors/dehors.glb`, `assets/models/casa/casa.glb`, caricati da `js/verde3d.js`.
- `js/pezzi3d.js`: `piece(nome, tinta)` = geometria già colorata; `cluster([...])` = più pezzi fusi in una mesh; `storefront(larghezza, {...})` = fronte di un locale a campate; `tableSet` = tavolino con sedie.
- `js/shopfronts3d.js`: aspetto dei locali in `BARS_LOOK` e `REST_LOOK` (uno per locale, in ordine). I tavolini compaiono solo se stanno sul marciapiede (`userData.room`). Ogni locale prova i suoi punti sempre nello stesso ordine, quindi non cambia più posto fra una partita e l'altra.
- Recinzioni, cancelli, garage, comignoli e antenne: `tone(nome, numero)` in `js/periferia3d.js`.
- **Zone** (`ZONE` in `citySteps`): i gruppi di oggetti pesanti sono divisi in quadrati, così quelli fuori vista non costano. Non assumere più che un tipo di oggetto stia in un solo `InstancedMesh`.

## Sale dei locali in Blender

- Quattro sale comuni (`osteria`, `caffe`, `griglia`, `sociale`) più quella di Al Marinaio. Sorgente: `GTT-Prova-Blender/locali/sale.py` (riusa `marinaio.py`), poi `luce_sale.py`, che stampa il valore del bianco da riportare in `LUCE` (`js/stanze3d.js`) e prepara le luci piccole per il telefono (`-luce_l.jpg`).
- `STANZE` assegna sala e colori a ogni locale: `osteria(muro, doghe)`, `caffe(muro, legno)`, `griglia(colore, muro)`. La sala sostituisce solo pareti, banco, mensole, sgabelli e lampade; decorazioni, tavoli e quadri restano quelli di `js/venueinterior3d.js`.
- La telecamera sta contro la parete d'ingresso, al centro: in `sale.py` non mettere nulla su `FRO` fra -1,2 e 1,2.
- A piedi, vicino a un locale, `prefetchRoom` (`js/bars3d.js`) scarica la sala prima che si entri.

## Persone: accessori e colori

- `js/accessori3d.js` + `assets/models/people/accessori.glb` (sorgente `GTT-Prova-Blender/persone/accessori.py`): cappelli, occhiali, sciarpe, zaini, tracolle, borse, valigette. Il nome dice l'osso (`Head_`, `Chest_`, `Torso_`, `WristL_`); `wear` li fonde nella mesh del passante, che resta un solo disegno. `outfitOf` sceglie in modo stabile.
- Nel materiale delle persone `surfaceId` 5 = accessorio (nessuna tinta di pelle o vestiti).
- `simpleOutfit` dà anche al telefono e a Bassa vestiti, capelli e carnagioni diversi; le normali sono smussate ovunque.
- I dati dei vertici sono in formati compatti (`Uint8`/`Uint16` normalizzati): scrivere con `setXYZ`, non direttamente nell'array.
- Ombrelli, foglie e gocce della fontana (`js/cittaUltra.js`) ci sono in ogni qualità.

## Guida realistica (`js/fisica.js`)

- Modello ricavato dall'auto della versione Unreal: coppia motore, cinque marce, trazione posteriore, aderenza limitata delle gomme, trasferimento di carico su quattro molle, cordoli. I numeri comuni alle due versioni stanno in `AUTO`.
- `game.js` la usa quando `guida === 2` (predefinita). Il pulsante GUIDA nella pausa passa ad Arcade+ e Arcade classica, che usano le formule vecchie (`PHYS`). La bici rubata usa sempre quelle vecchie.
- `realistic()` in `game.js` traduce comandi, mezzo (`PERF`), meteo, fuori strada, danni e officina. Lo stato è in `p.fis`: `be` beccheggio, `ro` rollio, `z` altezza, `d` angolo ruote, `giri`, `marcia`, `slitta`, `ruota` (pattinamento). Con le altre guide `p.fis` è `null`.
- Vista (`view3d.js`), ruote e suono del motore (`motore.js`) leggono `p.fis`.
- Dentro si usano metri e newton (3 unità = 1 m) e passi fissi da 1/240 s, quindi la guida non dipende dai fotogrammi.
- `calma()` in `game.js` dà il 25% di tempo in più (turno, scadenze, mance) con la guida realistica; i rivali sono più lenti del 13%. Valori scelti a stima, da regolare giocando.

## Auto di Marco

- `assets/models/mezzi/auto_marco.glb` e versione leggera `_l` per il telefono: modello fornito dal proprietario (`GTT-Prova-Blender/mezzi/x1/originale.glb`), alleggerito da `x1/prepara.py`. Senza targa. Porta lo stemma del marchio: per toglierlo si elimina il materiale `blu`.
- È un'auto in sosta come le altre (`MARCO_CAR` in `js/view3d.js`, id `marco`), sempre nello stallo davanti a Casa di Marco: si ruba con G, si guida, si danneggia e resta dove la si lascia. Prestazioni in `PERF.marco` (`js/mobilita.js`).
- In `PARKED_MODELS` sta per ultima e `PARKED_COMMON` la esclude dal sorteggio delle altre auto in sosta: lasciarla in fondo.

## Release 182 · Casa di Marco, Pizzeria da Mario e auto nuove
- `js/luoghi3d.js`: luoghi rifatti dal vero in Blender, **gli stessi modelli della versione Unreal**. Casa di Marco in Via Lauzacco (dalle foto: casa bianca nel cortile col garage, edificio lungo, casetta rustica, arco in pietra, muretto, cancello, ghiaia) e piazzale della Pizzeria da Mario con 15 stalli, ponticello sulla roggia e cartello. Modelli in `assets/models/luoghi`, texture in `assets/textures/casa`; si caricano entro 1500 unità.
- Gli edifici generici 27478, 27479 e 27480 sono sostituiti (`REPLACED`). `GameMap.walls`: muretti solidi aggiunti da `map.js`. `GameMap.rebuilt(x,y)`: zone senza recinti e siepi generici.
- **Pizzeria da Mario**: la facciata finiva dentro i muri, ora è sul lato di Via Baldasseria Bassa (`places3d.js`).
- 15 auto nuove parcheggiate da Mario (`N_*.glb`, versione `_l` per il telefono e le auto lontane), da rubare con G nel giro libero. `EXTRA[...].lazy` in `cars3d.js`: si scaricano solo vicino al piazzale, non all'avvio. `PARKED_COMMON` è l'indice della BMW di Marco: i modelli dopo quello non finiscono fra le auto in sosta a caso.
- Ponticello: voce `small` in `Terrain.BRIDGES`; sopra non ci si bagna (`waterAt`).
- La porta di Casa di Marco e la BMW sono nel cortile; la grigliata è sul praticello dietro il muretto.
- Ultra ed Extreme: la BMW di Marco e le auto nuove non ricevono più le ruote generiche sopra le proprie.
- Autori dei modelli (CC BY 4.0): in "Come si gioca" e in `assets/models/mezzi/CREDITI-AUTO.txt`.
- I modelli si rigenerano da `GTT-Prova-Unreal/strumenti`: `nuove_blender.py`, `mario_blender.py`, `marco_texture.py`, `marco_blender.py`, poi `web_blender.py`.

## Release 183 · Platani in viale Palmanova e guardrail sui ponti

- `js/viali.js` (generato da `tools/osm/bake_viali.py`): 437 platani alti, uno ogni 20 metri sui due lati di viale Palmanova, da piazzale D'Annunzio fino in fondo, più il verde delle due rotonde del piazzale. Salta incroci, edifici e il distributore; toglie gli alberi generici troppo vicini. `view3d.js` li aggiunge a `PLATANI`, quindi valgono per tutti i livelli grafici.
- `js/levels3d.js`: guardrail d'acciaio con montanti davanti ai parapetti di ponti e cavalcavia.
- In Unreal gli stessi alberi arrivano con `strumenti/viali.py`: se si rigenera `viali.js`, rilanciare anche quello.

## Release 184 · Le auto di Marco in giro per la città

- `js/cars3d.js`: coupé, gt, utilitaria, suv e pickup non si usano più (i file restano in `assets/models/mezzi`). Al loro posto le auto `N_*`: in sosta quattordici combinazioni modello e colore (`PARKED_MODELS`), in marcia `MODELS` (sports, suv, hatch, pickup). `paint` è la vernice di partenza del modello: i materiali vicini a quel colore si ridipingono, `#ffffff` lascia i colori originali. Le varianti condividono la forma.
- Si caricano in sottofondo dopo l'avvio (`CITY_CARS` in `view3d.js`) o quando servono (`loadLazy`). Il telefono usa le versioni `_l`.
- `js/flottaUltra.js`: niente ruote e fari generici sulle auto che li hanno già (`own`).
- **`sw.js`**: dalla release 175 il filtro che elimina le cache vecchie conteneva il numero della versione, quindi non cancellava niente. Deve restare `startsWith("taxi-udine-")`: cambiando versione si tocca solo `CACHE`.

## Release 185 · Polizia, carabinieri, guardia di finanza e auto senza buchi

- Nuove pattuglie `N_ps_*`, `N_cc_*`, `N_gdf_defender` in `assets/models/mezzi`. In `js/cars3d.js`: `PATROLS` (misure dei lampeggianti), `CHASERS` (chi insegue), `liveries` (la carrozzeria con la sua immagine è una seconda mesh, il resto resta a colori per vertice).
- Guida libera: inseguono polizia e carabinieri (`G.police.model`), ai posti di blocco una Defender della finanza e una volante. La vecchia auto della polizia locale resta per le multe dei turni. Nel traffico gira qualche pattuglia, senza lampeggianti accesi.
- **Tutte le auto `N_*` rifatte**: la versione leggera (`_l`, usata in Bassa, sul telefono e per le auto lontane) aveva buchi perché ogni colore era sfoltito da solo. Ora l'auto resta saldata e ha 6.500-15.000 triangoli. I materiali delle auto disegnano anche il retro delle facce (`DoubleSide`): non toglierlo, alcuni modelli hanno facce rovesciate.
- Crediti: aggiunta la Giulietta di 3DDomino (CC BY 4.0) in "Come si gioca" e `CREDITI-AUTO.txt`.

## Release 186 · Altre sette auto

- In giro (sosta e traffico, vari colori, poco frequenti): Porsche 911 Carrera 4S (`p911`), Porsche Cayenne (`cayenne`), Skoda Superb RS (`superb`).
- Solo nel piazzale della Pizzeria da Mario, con i loro colori: Fiat Uno Sting, Nissan X-Trail, Peugeot 205 GTI, Porsche 911 Turbo S Cabrio (`uno`, `xtrail`, `p205`, `p911cab`). Il piazzale ha due stalli in più ai capi della fila e due posti lungo il marciapiede (`EXTRA` in `mario_blender.py`, `PARK` in `js/luoghi3d.js`).
- Crediti CC BY 4.0 aggiunti in "Come si gioca" e `CREDITI-AUTO.txt`.

## Release 187 · Difficoltà e scelta del taxi

- **`js/scelte.js`** (nuovo, caricato prima di `mobilita.js`): `GttScelte` con i tre livelli di difficoltà (basso, medio, alto) e i cinque taxi, salvati in `localStorage` (`gttScelte`). Gli stessi numeri stanno in `Scelte.h` nella versione Unreal: si cambiano insieme.
- Difficoltà: durata e obiettivo dei turni sono letti da `SHIFTS` tramite getter; le multe passano da `multa()` in `game.js`; danni in `bodyImpact` e `damageCar`; pattuglie in `inseguimento3d.js`; rivali in `game.js`.
- Menu **OPZIONI** nuovo (`#screen-options`), anche dalla pausa ("Difficoltà e taxi"). Scelta del taxi in `#screen-taxi`: si apre da sola la prima volta che si parte (`GttScelte.scelto` falso).
- Modelli: `buildTaxiModel` in `js/cars3d.js` usa scocca `T_*` e ruota `TR_*` separate (`assets/models/mezzi`), così le ruote girano e sterzano; livrea e danni passano da `tint`. In `view3d.js` il gruppo `shell` contiene berlina e modello scelto: se ne vede uno solo. L'abitacolo è lo stesso per tutti.
- Immagini in `assets/taxi`.

## Release 188 · Auto elettriche

- Tesla Model Y, Nissan X-Trail e XPENG hanno il suono da auto elettrica, come taxi scelto o prese in giro: elenco in `js/scelte.js` (`ELETTRICHE`), suoni calcolati in `js/motore.js` (`renderElettrico`, `Engine.electric`: sibilo, rotolamento, avviso per i pedoni sotto i 30 km/h). Alla partenza due note al posto del motorino d'avviamento (`js/suono.js`). `free.electric` dice se il mezzo preso è elettrico.

## Release 189 · Auto nuove, alieni, zombie e Arco Bollani

- **Auto** (sosta e traffico, `EXTRA`, `PARKED_MODELS`, `MODELS`, `CITY_CARS` in `js/cars3d.js`): BMW 3.0 CSL (`e9`), Acura Integra (`integra`), BMW M5 (`m5`), Audi Q3 (`q3b`), BMW X5 (`x5b`), Ford Transit Courier (`courier`), Xiaomi YU7 (`yu7`, elettrica), Abarth 595 (`abarth`). Golf GTI e Ferrari SF90 sono solo in Unreal: la licenza non permette, o non dice, se i file si possono pubblicare.
- `js/libera.js`: nome e categoria di guida per tutte le auto prese in giro, comprese quelle delle release 185 e 186 che risultavano "Berlina".
- **Zombie**: `js/zombi3d.js` (nuovo), dieci sul prato sotto i casermoni di viale Forze Armate (sei sul telefono). Vagano, inseguono piano chi è a piedi, mordono (9 di salute, da parare con Q); due pugni, un'esplosione o il taxi li stendono per 7 secondi. Le stesse regole sono in `Zombi.cpp` nella versione Unreal: si cambiano insieme. I modelli si caricano solo da vicino.
- **Alieni** del Bar Torriani: `realAliens` in `js/crowd3d.js` mette i modelli `assets/models/mostri/AL_*`; finché non sono pronti restano quelli di forme semplici. Demogorgone e Jawa solo in Unreal: sono personaggi di altri.
- **Arco Bollani**: rifatto dalla foto e spostato a cavallo della salita (`js/edifici3d.js`, muri in `js/map.js`, edificio 2986 in `js/mapdata.js`).
- Crediti in "Come si gioca", `CREDITI-AUTO.txt` e `assets/models/mostri/CREDITI.txt`. **Cinque auto sono CC BY-NC-SA (uso non commerciale)**: `integra`, `q3b`, `x5b`, `courier`, `yu7`. Se il gioco si vende o ha pubblicità vanno tolte.

## Per OpenCode · stato al 27 dicembre 2026

**Versione web: queste note riguardano la release 189.** Le novità web successive sono nella sezione "Release 190", più sotto. `CACHE` in `sw.js` è ora `taxi-udine-192`: va alzata a ogni modifica del gioco.

Il lavoro del 26 (sera) e del 27 dicembre è **solo nella versione Unreal**, che sta fuori da questo repository (cartella `GTT-Prova-Unreal`, accanto a questa) e non va pubblicata su GitHub. Le istruzioni complete sono nel suo `LEGGIMI.md`: leggerlo prima di toccarla.

Novità che esistono solo in Unreal:

- **Effetti degli urti**: breve fermo, scossa della telecamera, scintille, ammaccature nel punto colpito. Numeri in `Impatti.h`.
- **Arredi con fisica vera**: pali, cestini, panchine, cassoni e siepi si abbattono e rotolano. Elenco e pesi in `Danni.cpp`, forme in `FormeRottami.h`.
- **Paraurti e cofano che si staccano**, solo sui cinque taxi: numeri in `Pezzi.h`. Tornano a posto con la riparazione.
- **Sangue e arti che si staccano**, solo per i passanti: numeri in `Sangue.h`. Per scelta del proprietario sono sempre attivi e senza voce nel menu.
- **Parco della Rimembranza** in viale Diaz: 167 alberi (pini domestici, cedri, lecci, platani, cipressi), siepe, cespugli, fiori ed erba. Nella mappa web quel parco manca: lì c'è solo prato con panchine.
- **Bosco sul colle del Castello**, verso piazza Primo Maggio: 289 alberi più quattro monumentali con l'altezza vera.

Se il proprietario chiede di portare i due parchi nel web:

- Le piante sono già calcolate in `PiazzaUdine/Content/Dati/rimembranza.json` e `colle.json`, scritte da `strumenti/rimembranza.py` e `strumenti/colle.py`. Ogni voce è `[x, y, scala larga, scala alta, giro in gradi, quota]`; la quota c'è solo in `colle.json`. Posizioni e quota sono in centimetri di Unreal: per tornare alle unità web, `x_web = (x / 25000 + 11) * 750` e `z_web = (y / 25000 + 9) * 750`.
- Nel web la quota la dà già `Terrain`: la formula del colle è la stessa di `js/terrain.js`.
- Pino domestico e cedro sono modelli nuovi (`Sorgenti/rimembranza/*.glb`, in metri: nel web vanno moltiplicati per 3). Cipressi, platani e tigli derivano dagli stessi modelli del web.
- Gli alberi devono esserci in ogni qualità e sul telefono (vedi la regola "Stesso gioco in ogni qualità").
- Fonti da citare: Catalogo generale dei beni culturali, scheda ICCD14393740, per il parco; © OpenStreetMap contributors (ODbL), relazione 4510534, per il colle; Regione FVG per le misure degli alberi monumentali.

Regole di lavoro:

- Non portare queste novità nel web di propria iniziativa: decide il proprietario.
- Si lavora nella cartella `Game` e si copiano i file cambiati nella cartella `GTT` (questo repository). Commit e push li fa il proprietario con GitHub Desktop.
- Prove proporzionate alla modifica: solo quelle dei file toccati, il giro completo dopo cambiamenti grandi o su richiesta.
- Nei file del repository mai percorsi personali del computer (disco, cartella utente): solo i nomi delle cartelle di progetto.
- Un solo Unreal alla volta: due insieme riempiono la memoria del Mac (16 GB).

Ancora aperto in Unreal:

- Ogni tanto uno scatto di 0,17-0,29 secondi. Causa probabile, non dimostrata: il caricamento di un nuovo riquadro della città.
- Non ancora provati in gioco: pezzi staccati su Model Y, Stilo e Pandina, arti con le esplosioni, i due parchi di notte.
- Il vialetto pedonale del Parco della Rimembranza e la colonna romana di piazzale del Din non ci sono: proposti al proprietario, in attesa di risposta.

## Release 190 · Luce, suolo bagnato e riflessi in Extreme

Solo computer, solo profilo Extreme. Provata in Piazza Libertà e via Mercatovecchio; vale per tutta la città.

- `js/bagnato3d.js`: pozzanghere, pietra scurita e riflesso su ogni superficie Standard rivolta verso l'alto e vicina al suolo. Si aggancia in `patchTerrain`: **un nuovo pavimento non richiede nulla**. I prati sono esclusi dal colore. Negli altri profili resta il vecchio asfalto bagnato (`roadUniforms.uWet`, che in Extreme vale 0).
- **Mentre si disegna l'immagine riflessa nessun materiale può leggerla** (`uGwTex` va a null in `renderReflection`): altrimenti la scheda grafica scarta gli oggetti e nei riflessi spariscono i palazzi.
- Meteo nuovo `wet`, "Dopo la pioggia". `wetAmt` è l'acqua a terra: segue la pioggia e asciuga in circa 90 secondi.
- `js/aria3d.js`: foschia attraversata dal sole, letta dalla mappa delle ombre a un terzo della risoluzione e ricomposta in `GradeShader` (`airAt`).
- `js/riflessitaxi3d.js`: riflessi veri sul taxi, una faccia ogni tre fotogrammi; da fermi si aggiorna di rado. Le facce sono da 256 come l'ambiente generale, così non si ricompilano gli shader.
- Luce diurna di Extreme più contrastata (`applyLook`); senza turno il sole è più basso (`FREE_SKY`). La visita di Piazza Libertà parte dietro al taxi.
- Qualità adattiva: gli scatti di caricamento non contano, la media scarta il 10% di fotogrammi peggiori, e Extreme riduce la risoluzione interna prima di cambiare profilo. Immagine finale massima 3,7 milioni di pixel.
- Specchietti dell'abitacolo letti senza attesa (`readRenderTargetPixelsAsync`): prima fermavano la scheda grafica.
- `tests/iphone.cjs` fallisce anche con la release 189: cerca `.speed-panel`, che non risulta visibile.
- Falliscono allo stesso modo con la 189 anche `tests/strada.cjs` ("Nessun arredo mobile vicino") e `tests/extreme.cjs` (elenco degli edifici storici alla riga 64; saltata quella, l'ingresso in "Casa di Marco" alla riga 90). Quello che viene dopo quei punti non è verificato.

## Release 191 · Notte più vuota

- `js/game.js`, costante `NOTTE` e funzioni `quiet`, `lively`, `trafficNow`: di notte (dalle 22 alle 5:30, sfumando dalle 20 e fino alle 7) le auto calano del 70%, le bici da 14 a 3, i passanti stanno solo in centro (dentro la ZTL) o dove c'è un evento, più al massimo 3 in giro altrove. Dalle 2 alle 5:30 anche il centro si svuota. La gente davanti ai locali resta quella di `js/crowd3d.js`.
- Senza ora scelta vale il turno: Movida e Partita allo Stadio sono di notte. Vicino a un evento il calo delle auto è dimezzato.
- In Unreal le regole sono le stesse (`OreQuiete` e costanti in `Traffico.h`, `Quanti` in `Folla.cpp`): si cambiano insieme. In più, di notte stazione e stadio restano quasi vuoti se non c'è un evento.
- Unreal: la pagina "Scegli il tuo taxi" ha l'aspetto di quella web e si apre prima di ogni turno, giro libero e visita (`ChiediTaxi`); un turno ripreso tiene il suo taxi. Nel web si apre la prima volta e poi da Opzioni. Prova: `prove.sh notte`.
- `tests/libera.cjs`, `tests/citta.cjs` e `tests/mobilita.cjs` fallivano già con la 190, negli stessi punti.

## Release 192 · Brasil Bar Caffè e viale Europa Unita

- `js/brasil3d.js`: `brasilFront` costruisce la facciata (condominio chiaro con logge, Parrucchiere Shangai, Brasil Bar Caffè, negozio con la cornice arancione, dehors) e la usa `js/shopfronts3d.js`; `initBrasil`, chiamata da `js/bars3d.js`, muove traliccio, strisce, sfera a specchi, fari e musica. Le luci si accendono dalle 18 alle 6:30, a tempo con la canzone (`SONGS`: battute al minuto e primo colpo).
- Musica: `audio/brasil1.m4a`, `brasil2.m4a`, `brasil3.m4a`, un solo lettore, in fila. Si sente entro 110 metri, più forte di notte e da vicino; la radio si abbassa. Dentro il bar continua, lontano si ferma. Come il resto di `audio/` non entra nella cache di `sw.js`.
- La luce vera è quella condivisa dei locali (`lampSpots` in `js/bars3d.js`), che qui cambia colore: nessuna luce in più nella scena.
- Tigli di viale Europa Unita: `tools/osm/bake_viali.py` li aggiunge a `js/viali.js`; davanti al bar il marciapiede resta libero (`LARGO`).
- Unreal: stesso modello, esportato da `strumenti/brasil.js`; luci e musica in `Brasil.cpp`. Se cambia la facciata web va riesportata.

## Release 193 · Piazzale Cella

- **Lato ovest**: `assets/models/edifici/cella.glb` (`cella_l.glb` sul telefono), voce `cella` in `SITES` di `js/edifici3d.js`: sostituisce gli edifici 1086 e 1121. Torre curva con le logge, corpo basso giallo con i negozi, palazzo bianco curvo, palazzina di lamiera con le tende verdi.
- **Lato est**: `cellaest.glb`, voce `cellaest`: sostituisce l'edificio 1001. Hotel San Giorgio, casa ocra con Da Pozzo e l'alimentari, palazzo chiaro con la bifora, case rosa scrostate, Hotel Quo Vadis.
- Sorgenti: `GTT-Prova-Blender/edifici/f.py` e `g.py` (piante dalla mappa in `cella.json` e `cellaest.json`), da non pubblicare. Le altezze sono stimate dalle foto; i retri, le vetrine e tutto l'Hotel Quo Vadis sono inventati.
- **Da Pozzo** spostato dov'è nella mappa: `at` in `js/venues.js`, destinazione in `js/mapdata.js` e in `tools/osm/bake_map.py`. La facciata fa parte del modello (`NEL_MODELLO` in `js/edifici3d.js`): quella generica resta nascosta.
- La piazzetta è nella release 194.

## Release 194 · La piazzetta di Piazzale Cella

- **Modello** `assets/models/edifici/cellapiazza.glb` (`cellapiazza_l.glb` sul telefono), voce `cellapiazza` in `SITES` di `js/edifici3d.js`: porfido con le fasce bianche, cubi di pietra, stalli blu fra le aiuole, spartitraffico in porfido coi lampioni a due bracci, lanterne, siepi, ombrelloni, cartelli degli alberghi. Non sostituisce edifici.
- **`js/piazzetta3d.js`** (generato, non modificarlo a mano): alberi, luci dei lampioni, auto in sosta (si possono rubare) e ostacoli solidi. `js/view3d.js` li aggiunge alla zona; dentro `inPiazzetta` non mette arredi, stalli e alberi generici, e in `varcoPiazzetta` lascia aperto il cordolo agli accessi del parcheggio.
- Materiale nuovo `Porfido` in `js/edifici3d.js`; il faggio rosso usa `faggioMat`.
- Sorgenti: `GTT-Prova-Blender/edifici/h.py`, poi `piazzetta_js.py`; da non pubblicare. Forma da OpenStreetMap, adattata alle strade del gioco; numero e posto di alberi, cubi e lampioni sono stimati dalle foto.
- Ancora da fare sul lato ovest: il dehors con l'ombrellone e la fila dei bidoni colorati.

## Release 197 · Persone Microsoft, cane e gatto nuovi, traffico, fanali, sirene

- **Persone** (`js/models3d.js`): figure Microsoft Rocketbox `assets/models/people/R_*.glb` (`_l` sul telefono), caricate quando servono; `REAL_PEOPLE` è l'elenco, `SENIORS` gli anziani, che camminano più piano. Un passante su tre è una di queste figure. `man_Barba` (pelato, barba, occhiali da sole, camicia a quadri) è adattato da un'altra figura.
- **Ciclisti** (`js/ciclisti3d.js`): stesse figure Microsoft in sella, casco più basso.
- **Cane e gatto** (`js/vitaUltra.js`, `pet()`): `assets/models/animali/cane.glb` e `gatto.glb`. Crediti in "Come si gioca" e in `License.txt`.
- **Traffico** (`js/mobilita.js`, `js/game.js`): con la strada bloccata le auto aspettano o fanno retromarcia, senza spostarsi di lato né entrare una nell'altra. La sera si svuota fra le 19 e le 20:15 fuori dal centro (`quiet()`).
- **Inseguimenti** (`js/inseguimento3d.js`): sui cavalcavia le pattuglie seguono la quota della strada.
- **Mezzi di servizio rubati** (`js/libera.js`): G accende i lampeggianti, poi la sirena, poi spegne tutto; sul telefono c'è il pulsante. Posizione delle luci in `SERVICE` (`js/cars3d.js`).
- **Fanali**: modelli `assets/models/mezzi/N_*.glb` rifatti con fari e luci posteriori separati e accesi di notte.
- **Via Adria**: Smart e Yaris bianche parcheggiate (`auto` in `js/piazzetta3d.js`). `N_smart.glb` è adattato da un modello di Beztao centro de diseño (CC BY 4.0).
- **Mercato** (`js/extreme.js`): i banchi arrivano fino a terra. Il porfido del centro, i prati e il terreno sono stati alzati quasi a quota zero (`js/view3d.js`): prima arredi e panchine sembravano sospesi.
- **Auto nuove** (`EXTRA`, `MODELS`, `CITY_CARS` in `js/cars3d.js`): Sandero, Discovery, Range Rover Sport, Omoda 9, Mercedes G Brabus, 190, Sprinter, Classe V, GLE 63, corriera (`ena`), ambulanza (`vitoamb`), Alfa Giulia e Giulietta senza livrea. Crediti in `assets/models/mezzi/CREDITI-AUTO.txt` e in "Come si gioca".
- **Assetti** (`js/assetti.js`, caricato prima di `js/fisica.js`): peso, cavalli, trazione, distribuzione dei pesi, baricentro, tenuta, sterzo e tipo di motore di ogni auto. Il file è generato dalla versione Unreal: non va modificato a mano. `free.auto` è il modello preciso dell'auto rubata, `GttMobility.assetto(nome)` ne ricava anche i numeri della guida facile. Il taxi non cambia. Bus, camion e furgone generico usano ancora `PERF`.
- **Hyundai i10** grigia metallizzata parcheggiata davanti a casa di Marco (`I10_CAR` in `js/view3d.js`).
- **Cani** solo in periferia: fuori dalla ZTL e a più di 900 metri dal centro (`js/vitaUltra.js`).

## Release 196 · Ospedale Vecchio, San Francesco, piazza Venerio, viale Forze Armate, via Riccardo di Giusto, via Adria

- **Largo Ospedale Vecchio**: `ospedale.glb` sostituisce l'edificio 9618; `ospedalevia.glb` contiene sagrato, prato con la statua, stalli, paracarri con la catena e la facciata bianca davanti a 9683. Il retro della scuola Manzoni è in `manzoni.glb`. Una pattuglia è ferma negli stalli (`modello` nella voce `auto` di `PIAZZE`).
- **San Francesco e piazza Venerio**: `sanfrancesco.glb` (3130, 3053) e `venerio.glb` (9691, 3220, 3221, 3223). I graffiti sono inventati.
- **Rotonda di viale Forze Armate**: `forzearmate.glb` (chiesa 11399, campanile 12614, prato, isola della rotonda, cartelli). Qui `addRoundabout` disegna solo asfalto e cordolo esterno.
- **Via Riccardo di Giusto**: `giusto.glb` (12262, 12261) con il parcheggio.
- **Traversa di via Adria**: `adria.glb` (26043, 26045-26050, 26053, 26048, 26248). La strada manca in OpenStreetMap: la aggiunge `js/map.js` in fondo a `D.roads`, come `living_street`, quindi senza traffico. L'asfalto è nel modello.
- **`js/piazzetta3d.js`**: campo nuovo `bidoni` [x, z, giro, tipo]; si rovesciano come i cestini. `M.rebuilt` ha tre zone in più, senza recinti e giardini generici.
- Materiale nuovo `Asfalto` in `js/edifici3d.js`. Fianchi, retri e case non visibili nelle foto sono stimati; non ci sono numeri civici né nomi veri.
- Sorgenti in `GTT-Prova-Blender/edifici`: `posti.py` (attrezzi), `q.py` e `qv.py` (ospedale), `r.py` (San Francesco), `rv.py` (Venerio), `s.py` (rotonda), `t.py` (di Giusto), `u.py` (Adria).

## Release 195 · Piazza Garibaldi, Largo Bardelli, via Rialto

- **Scuola Manzoni**: `assets/models/edifici/manzoni.glb`, voce `manzoni` in `SITES`: sostituisce l'edificio 9617. Fronte dalla foto; fianchi, retro e tetto stimati.
- **Piazza**: `garibaldi.glb`, voce `garibaldi`: porfido, due prati, monumento a Garibaldi con ringhiera, fioriere. Le figure in bronzo sono semplificate; dell'iscrizione c'è solo il nome.
- **`js/piazzetta3d.js`** ora contiene un elenco, `PIAZZE`: una voce per piazza, con area, alberi, luci, auto e ostacoli. `saltaArredo` decide quali arredi della mappa restano.
- **Cedro**: specie nuova in `assets/models/alberi/cedro.glb`, unita ad `ALBERI` da `js/verde3d.js`; materiale `cedroMat`.
- **Largo Bardelli** (via Zanon e via Poscolle): `bardelli.glb` sostituisce gli edifici 9692, 9664 e 9658 (Cinema Centrale, palazzo a pannelli, farmacia, Al Gelso, torre grigia); `bardellipiazza.glb` è l'isola fiorita. L'ulivo è una specie nuova, `ulivo.glb`. La casa gialla d'angolo resta generica.
- **Via Rialto**: `rialto.glb` sostituisce 3190 (palazzo arancione), 9703 e 9702; `rialtovia.glb` contiene lastre, tavolini, fioriere e lampioni. Materiale nuovo `Lastre`. `natale.glb` è l'albero di Natale: visibile e solido solo con la stagione inverno (`inverno` in `SITES` e in `PIAZZE`).
- Nei tre posti solo i fronti visibili nelle foto sono ricostruiti: il resto degli isolati è inventato.
- Sorgenti in `GTT-Prova-Blender/edifici`: `l.py` e `m.py` (Bardelli), `n.py` e `o.py` (Rialto), `p.py` (albero di Natale), `isolato.py`, `ulivo_web.py`, `i.py` (scuola), `k.py` (piazza), `piazza.py` (attrezzi comuni), `piazzetta_js.py`, `cedro_web.py`.

## Release 198 · Piazzale D'Annunzio, autostazione, monumento, Mattia, fanali veri

- **Piazzale D'Annunzio**: `assets/models/edifici/dannunzio.glb`, voce `dannunzio` in `js/edifici3d.js`. Aiuole con la forma vera (OpenStreetMap), alberi, cartelli, Hotel Cristallo (edificio 1590), edicola (2017), palazzo d'angolo verso Porta Aquileia, balaustra all'imbocco del cavalcavia. I platani generici dentro le aiuole non si disegnano più.
- **Autostazione**: `autostazione.glb`: torre verde di via Leopardi (1587), blocco di viale Europa Unita (1588) con il passaggio dei pullman aperto, pensilina (2126), palazzina arancio (1502), corriere in sosta. In `js/map.js` 1588 e 2126 non bloccano più: gli ostacoli sono in `js/piazzetta3d.js`.
- **Monumento alla Resistenza** in piazzale XXVI Luglio: `resistenza.glb`, al posto dell'edificio 3227; nella rotonda non c'è più il palazzo.
- Sorgenti: `GTT-Prova-Blender/edifici/v.py`, `w.py`, `x.py` e `moderni.py`, poi `piazzetta_js.py`; da non pubblicare. Forme dalle foto; retri e lati nascosti sono stimati.
- **Missione «L'ultimo, giuro!»** (`js/story.js`, `offerMattia`): dopo la grigliata Mattia telefona e offre mille prosecchi. Tre bar, tre bicchieri con dieci secondi per scegliere (tasti 1, 2, 3): chi beve non guida e perde l'incasso; versarlo nella pianta riesce solo se Mattia non guarda; al vicino si passa una volta sola. Obiettivo nuovo `mattia` in `js/career.js`. Una corsa di storia può avere più tappe (`stops`) e un cliente visibile (`model`).
- **Mattia**: `R_man_Mattia.glb` (`MATTIA` in `js/models3d.js`), copia di `man_Barba` con la camicia blu e azzurra. Aspetta il taxi ed è alla grigliata; non è fra i passanti.
- **Fanali e lampeggianti**: si accendono le forme vere del modello, senza pallini. Defender della Guardia di Finanza rifatto.
- **Cavalcavia**: chi passa sotto non urta chi è sopra.
- **Viale Ledra**: distributore Eni fuori dalla strada, roggia infossata di 4 metri; le volanti non la scavalcano.
- **Tuffi** (`js/acqua3d.js`): spruzzi e schiuma nuovi, immagini in `assets/textures/acqua/`.
- **Pizzeria Da Mario**: parcheggio asfaltato.
- **Crediti**: Sandero e Omoda 9 sono modelli originali dell'autore del gioco.

## Modifiche del 28 dicembre

- Auto rubata e baracca sul lago sono un lavoro solo: si consegna l'auto in Via dei Prati, si brucia la baracca e si scappa con quella.
- Via dei Prati è di ghiaia (circa 65 km/h); sull'erba si va al massimo sui 45 km/h.
- Scritta «Missione compiuta» a ogni lavoro finito (`js/compiuta.js`).
- Improperi con voce e scritta (`js/improperi.js`).

## Modifiche del 30 dicembre

- **Piazzale D'Annunzio**: tre cartelli stavano sull'asfalto (uno nella corsia che sale sul cavalcavia); ora sono sulle aiuole (`dannunzio.glb`, `dannunzio_l.glb`, `ostacoli` in `js/piazzetta3d.js`).
- **Piazzale Cella**: la roggia passa sotto le rotonde, ma `waterAt` la dava per scoperta e il taxi affondava. `INTERRATE` in `js/map.js` elenca i tratti coperti (292 in tutta la città).
- **Alberi in strada**: `IN_STRADA` in `js/map.js` toglie 29 alberi della mappa finiti in carreggiata (via Manzini, via Flagogna, via Forgaria, viale Tullio, via dei Torriani).

## Per OpenCode · stato al 29 dicembre 2026

Tutto quello che segue è **solo nella versione Unreal** (cartella `GTT-Prova-Unreal`, da non pubblicare). Dettagli nel suo `LEGGIMI.md`. Il web non è cambiato; non portarci queste novità senza richiesta del proprietario.

**Rally del Natisone** (si parte dal Bar Gluteo, da piazza Chiodi a Manzano):

- Texture fotografiche per asfalto, sterrato con sassi, muretti dei ponti e porfido (Poly Haven, CC0); bordo strada sfumato verso l'erba. Materiali in `strumenti/rally_ue.py`, geometria in `strumenti/rally_mesh.py`.
- Piazza Chiodi rifatta per essere riconoscibile; vigne ridotte, che si sfondano; niente foglie in volo durante la gara.
- Guida: più sterzo ad alta velocità, derapata col freno a mano, ghiaia che schizza dalle ruote (`GuidaRally` in `TurnoRally.cpp`). Solo misurata, il proprietario deve ancora giudicarla.
- Scelta dell'auto fra quattro, come quella del taxi: Peugeot 205, Integra, Lancia Delta Integrale, Subaru Impreza. Il modello dell'Impreza è **CC BY-NC**: solo uso non commerciale.

**Casa di Marco, interno**: nuovo modello del proprietario (soggiorno, cucina, scala, vetrata sul giardino), al posto della stanza generica. `strumenti/casa_blender.py` e `casa_ue.py`; uscita, posto di Marco, TV e luci in `Interni.cpp/.h`. Prova `prove.sh resto_casa`.

Attenzione:

- Un `rally_ue.py` completo dura circa 40 minuti e ricrea i materiali del rally: per i soli modelli usare `RALLY_SOLO`.
- I test del rally scrivono `PiazzaUdine/Saved/rally_record.txt`: cancellarlo dopo.
- I nomi delle prove contano: lo stato registrato dipende dall'inizio del nome (`rally`, `gluteo`, `golpe`).

Da controllare: in `prove.sh resto` falliscono due verifiche, «spinta contro gli arredi» (nessun danno registrato) e «a bordo» dell'autobus. I passi delle stanze passano; la causa non è stata cercata e non si sa da quando succede.

## Crediti dei modelli

«Bazooka Rocket Launcher» di Kamal Kashyap, CC BY 4.0: https://sketchfab.com/3d-models/bazooka-rocket-launcher-bb63e345604e4b83b213f7451f8903b7

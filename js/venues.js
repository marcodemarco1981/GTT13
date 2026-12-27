// ============================================================
// LOCALI REALI DI UDINE (dati condivisi: 3D, corse, carriera).
// Solo locali indicati dal proprietario del gioco: niente nomi inventati.
// kind: bar | ristorante | kebab | tabacchi | centrosociale
// I punti di sosta delle corse sono in mapdata.js (stesso nome).
// ============================================================
window.TaxiVenues = [
  { name: "Gnagne Sese", kind: "bar", street: "Via Marsala" },
  { name: "Da Michele", kind: "bar", street: "Via Marco Volpe" },
  { name: "Pieri Mortadele", kind: "bar", street: "Via Bartolini", num: 8 },
  { name: "Da Pozzo", kind: "bar", street: "Piazzale Gio Batta Cella", num: 8, at: [7909, 9814] },
  { name: "Al Fagiano", kind: "ristorante", street: "Via Antonio Zanon" },
  { name: "Al Marinaio", kind: "ristorante", street: "Via Grazzano" },
  { name: "Buonissimo Kebab", kind: "kebab", street: "Via Roma" },
  { name: "Istanbul Kebab", kind: "kebab", street: "Viale Palmanova", num: 95, dist: 1100 },
  { name: "Tabacchi Fratelli Radio Marelli", kind: "tabacchi", street: "Via Giuseppe Parini", num: 35 },
  { name: "Casaupa", kind: "centrosociale", street: "Via Val d'Aupa" },
  { name: "Osteria da Lucia", kind: "ristorante", street: "Via di Mezzo", num: 118 },
  // at = punto esatto del civico (da OpenStreetMap): la facciata va sul muro più vicino, anche lontano dalla strada.
  { name: "Al Laghetto Alcione", kind: "ristorante", street: "Via dei Prati", num: 44, at: [15212, 15141],
    extra: [{ id: "grigliata", label: "Grigliata mista", desc: "Carne alla brace.", price: 16, alc: 0 }] },
  { name: "Brasil Bar Café", kind: "bar", street: "Viale Europa Unita", num: 107, at: [10407, 9219],
    extra: [{ id: "cocktail", label: "Cocktail", desc: "Con ghiaccio e lime.", price: 7, alc: 0.55 }] },
  // menu = listino proprio al posto di quello standard; tag e intro = scritte proprie.
  { name: "Bar Verdi", kind: "bar", street: "Viale XXIII Marzo 1848,", num: 25, at: [11950, 8499], tag: "Bar · pranzo italiano a prezzi modici",
    intro: "«Buongiorno! Il menù di pranzo è sulla lavagna.»", sober: "Pancia piena e si riparte.", menu: [
      { id: "pranzo", label: "Menù pranzo", desc: "Primo, secondo, acqua e caffè.", price: 11, alc: 0 },
      { id: "pasta", label: "Pasta al ragù", desc: "Piatto abbondante.", price: 6, alc: 0 },
      { id: "lasagne", label: "Lasagne al forno", desc: "Fatte in casa.", price: 7, alc: 0 },
      { id: "cotoletta", label: "Cotoletta e patate", desc: "Con contorno del giorno.", price: 8, alc: 0 },
      { id: "vino", label: "Tai di vino", desc: "Il classico tajut.", price: 1.5, alc: 0.5 },
      { id: "caffe", label: "Caffè espresso", desc: "Tazzina calda.", price: 1.3, alc: 0 }] },
];
// Frasi di contorno per le corse da/verso i locali.
window.TaxiVenueTalk = {
  bar: { pick: "esce dal bar con gli amici", drop: "Scende per un caffè o uno spritz.", mood: "generoso" },
  ristorante: { pick: "ha appena finito di cenare", drop: "Scende: tavolo prenotato per le otto.", mood: "generoso" },
  kebab: { pick: "esce con il panino in mano", drop: "Scende: profumo di spiedo e salsa piccante.", mood: null },
  tabacchi: { pick: "ha appena preso le sigarette", drop: "Scende a prendere il Lotto e le sigarette.", mood: null },
  centrosociale: { pick: "esce da una riunione", drop: "Scende: dentro c'è già il pieno di gente.", mood: null },
};

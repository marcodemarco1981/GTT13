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
  { name: "Da Pozzo", kind: "bar", street: "Piazzale Gio Batta Cella", num: 8 },
  { name: "Al Fagiano", kind: "ristorante", street: "Via Antonio Zanon" },
  { name: "Al Marinaio", kind: "ristorante", street: "Via Grazzano" },
  { name: "Buonissimo Kebab", kind: "kebab", street: "Via Roma" },
  { name: "Istanbul Kebab", kind: "kebab", street: "Viale Palmanova", num: 95, dist: 1100 },
  { name: "Tabacchi Fratelli Radio Marelli", kind: "tabacchi", street: "Via Giuseppe Parini", num: 35 },
  { name: "Casaupa", kind: "centrosociale", street: "Via Val d'Aupa" },
  { name: "Osteria da Lucia", kind: "ristorante", street: "Via di Mezzo", num: 118 },
];
// Frasi di contorno per le corse da/verso i locali.
window.TaxiVenueTalk = {
  bar: { pick: "esce dal bar con gli amici", drop: "Scende per un caffè o uno spritz.", mood: "generoso" },
  ristorante: { pick: "ha appena finito di cenare", drop: "Scende: tavolo prenotato per le otto.", mood: "generoso" },
  kebab: { pick: "esce con il panino in mano", drop: "Scende: profumo di spiedo e salsa piccante.", mood: null },
  tabacchi: { pick: "ha appena preso le sigarette", drop: "Scende a prendere il Lotto e le sigarette.", mood: null },
  centrosociale: { pick: "esce da una riunione", drop: "Scende: dentro c'è già il pieno di gente.", mood: null },
};

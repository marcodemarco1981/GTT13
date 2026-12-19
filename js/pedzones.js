// ============================================================
// PIAZZE PEDONALI RIALZATE DEL CENTRO (solo pedoni).
// Perimetri ricavati dagli anelli pedonali OSM di Piazza Matteotti (San Giacomo)
// e Piazza XX Settembre: il taxi non può salire sul rialzo.
// Usato da map.js (collisioni e percorsi) e da pedzones3d.js (gradini).
// ============================================================
window.TaxiPedZones = [
  { name: "Piazza Matteotti", flat: [8742, 6825, 8737, 6824, 8620, 6882, 8615, 6892, 8657, 7001, 8666, 7008, 8798, 6925, 8798, 6917, 8747, 6825] },
  { name: "Piazza XX Settembre", flat: [9023, 7542, 8984, 7470, 8981, 7466, 8972, 7464, 8964, 7465, 8852, 7526, 8848, 7530, 8845, 7540, 8845, 7547, 8877, 7616, 8882, 7619, 8889, 7620, 9019, 7553] },
];
// Arredi visti nelle foto (Wikimedia Commons): fontana di Giovanni da Udine (posizione OSM), colonna con la Madonna,
// lampioni di ghisa a due bracci, dissuasori bianchi con fascia arancione (Matteotti) e pilastrini con catena (XX Settembre).
window.TaxiPedFurniture = {
  fountain: { x: 8704, y: 6899 },
  column: { x: 8736, y: 6850 },   // posizione approssimativa: nelle foto sta sul lato lungo, oltre la fontana
  chainEdge: [[8889, 7620], [9019, 7553]],  // lato di Piazza XX Settembre verso Via Stringher
};

// Distributori di carburante reali di Udine (posizioni da OpenStreetMap, vie dalla rete stradale del gioco).
// x,y = punto del distributore; ang = direzione della strada vicina (gradi), per orientare la pensilina.
window.TaxiStations = [
  { name: "IP", street: "Via Monte San Michele", x: 9006, y: 1695, ang: -70 },
  { name: "Esso", street: "Viale Trieste", x: 11219, y: 5377, ang: 69, scale:.82 },
  { name: "Eni", street: "Viale del Ledra", x: 7348, y: 6920, ang: 74, scale:0.8 },
  { name: "Q8", street: "Via Martignacco", x: 7377, y: 4262, ang: 47 },
  { name: "IP", street: "Via Antonio Caccia", x: 9536, y: 4275, ang: 176 },
  { name: "Eni", street: "Viale 23 marzo 1848", x: 12190, y: 8136, ang: -99 },
  { name: "Agip Eni", street: "Viale Giuseppe Duodo", x: 7615, y: 9070, ang: 83 },
  { name: "IP", street: "Viale delle Ferriere 20", x: 8149, y: 9746, ang: 3 },
  { name: "Q8", street: "Via Mentana", x: 5561, y: 8115, ang: 151 },
  { name: "Q8 Easy", street: "Viale Palmanova", x: 11694, y: 10144, ang: -17 },
  { name: "IP", street: "Via Marsala", x: 9800, y: 10551, ang: -111 },
  { name: "Eni", street: "Viale Leonardo da Vinci", x: 4130, y: 3702, ang: -147 },
];
window.TaxiStationBrand = { "IP": "#1d4fa3", "Esso": "#d3202a", "Eni": "#f2c200", "Agip Eni": "#f2c200", "Q8": "#1f3e8f", "Q8 Easy": "#1f3e8f" };

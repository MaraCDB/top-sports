export const SPORTS = [
  { id: 'basket', name: 'Basket', color: '#ff9f4d', icon: '<circle cx="50" cy="50" r="44" fill="#f47a2a"/><path d="M91.3 35A44 44 0 0 1 13.5 74.6Q66 82 91.3 35Z" stroke="none" fill="#23264d" opacity=".16"/><path d="M20 30Q27 19 39 15" stroke="#ffc08a" stroke-width="5" fill="none"/><path d="M41 7Q62 48 57 93M7 43Q52 34 92 62M17 21Q45 40 27 87M71 11Q66 38 94 47" fill="none" stroke-width="4"/><circle cx="50" cy="50" r="44" fill="none"/>' },
  { id: 'football', name: 'Calcio', color: '#7eda57', icon: '<circle cx="50" cy="50" r="44" fill="#fff"/><path d="M51.6 51.8L53.0 43.0L54.3 34.5L46.5 30.5L38.9 27.3L32.4 33.4L26.6 40.1L30.1 47.6L34.4 55.3L42.9 53.6ZM33.3 9.3L29.3 11.3L26.0 14.8L31.9 14.0L38.6 14.6L46.1 11.1L53.7 9.2L52.2 6.7L50.5 6.0L41.8 6.8ZM6.1 52.4L6.8 54.1L9.3 55.6L10.9 47.9L14.0 40.3L13.1 33.6L13.7 27.6L10.5 31.0L8.6 35.0L6.5 43.6ZM83.8 70.2L82.1 64.5L79.1 58.2L72.0 61.2L64.0 63.7L61.9 71.8L59.3 79.0L65.7 81.7L71.5 83.0L78.2 77.2ZM37.2 89.9L39.5 86.9L42.1 82.4L35.6 77.1L29.7 70.6L22.9 71.1L17.1 70.7L18.8 77.3L21.8 82.7L29.1 87.1ZM81.4 20.5L75.8 17.8L69.2 16.4L69.7 22.2L69.5 29.1L76.2 34.7L81.9 40.9L86.3 38.0L89.3 35.6L86.1 27.6ZM66.6 90.5L58.2 93.1L49.5 94.0L47.8 93.9L46.0 93.8L54.4 93.8L63.5 91.9L69.7 89.3L74.8 86.4L70.8 88.8ZM87.4 73.1L90.2 67.9L92.5 61.5L93.9 52.4L93.6 44.0L93.8 45.9L93.9 47.6L93.4 56.4L91.2 64.9L89.6 69.1Z" fill="#23264d" stroke-width="2"/><path d="M38.9 27.3L38.5 20.3L38.6 14.6M26.6 40.1L19.7 40.0L14.0 40.3M51.6 51.8L57.9 57.9L64.0 63.7M34.4 55.3L31.7 63.2L29.7 70.6M54.3 34.5L62.1 31.4L69.5 29.1M26.0 14.8L19.2 20.6L13.7 27.6M53.7 9.2L61.7 12.0L69.2 16.4M9.3 55.6L12.5 63.4L17.1 70.7M78.7 16.7L80.4 18.2L81.4 20.5M17.9 80.1L19.6 81.8L21.8 82.7M59.3 79.0L50.7 81.4L42.1 82.4M79.1 58.2L81.2 49.6L81.9 40.9M71.5 83.0L69.5 87.5L66.6 90.5M83.8 70.2L88.3 67.9L91.2 64.9M37.2 89.9L43.2 92.8L49.5 94.0M89.3 35.6L92.5 41.4L93.9 47.6" fill="none" stroke-width="3.4"/><path d="M91.3 35A44 44 0 0 1 13.5 74.6Q66 82 91.3 35Z" stroke="none" fill="#23264d" opacity=".16"/><circle cx="50" cy="50" r="44" fill="none"/>' },
  { id: 'hurdles', name: 'Corsa', color: '#ff7b72', icon: '<path d="M25 46V84M75 46V84" stroke-width="13"/><path d="M12 87H38M62 87H88" stroke-width="13"/><path d="M25 46V84M75 46V84M12 87H38M62 87H88" stroke="#b9c6dc" stroke-width="5"/><rect x="5" y="18" width="90" height="30" rx="7" fill="#fff"/><path d="M20 20H36L26 46H10ZM51 20H67L57 46H41ZM82 20H92V24L87 46H72Z" fill="#e0342a" stroke="none"/><path d="M8 40H92V43Q92 46 88 46H12Q8 46 8 43Z" fill="#23264d" opacity=".16" stroke="none"/><rect x="5" y="18" width="90" height="30" rx="7" fill="none"/>' },
  { id: 'frisbee', name: 'Frisbee', color: '#ffd23f', icon: '<g transform="rotate(-20 50 50)"><path d="M5 46V55C5 71 25 81 50 81S95 71 95 55V46Z" fill="#1c6fc4"/><ellipse cx="50" cy="46" rx="45" ry="25" fill="#35a3ee"/><ellipse cx="50" cy="45" rx="31" ry="15.5" fill="#1f86d8" stroke="none"/><ellipse cx="50" cy="47" rx="29" ry="13.5" fill="#4fc0f5" stroke="none"/><ellipse cx="50" cy="47" rx="16" ry="7" fill="#8fe3fb" stroke="none"/><path d="M13 41Q18 29 34 26" stroke="#c9f2ff" stroke-width="4.5" fill="none"/></g>' },
];

export const STICKERS = [
  { id: 'firstBaskets', sport: 'basket', title: 'Primi canestri', hint: 'Fai 10 canestri', goal: 10, measure: 'made' },
  { id: 'ballMountain', sport: 'basket', title: 'Cento canestri', hint: 'Fai 100 canestri', goal: 100, measure: 'made' },
  { id: 'cloudAim', sport: 'basket', title: 'Mira alle nuvole', hint: 'Sbaglia 25 tiri', goal: 25, measure: 'missed' },
  { id: 'delivery', sport: 'basket', title: 'A domicilio', hint: 'Fatti riportare 10 palle', goal: 10, measure: 'returned' },
  { id: 'wholeTeam', sport: 'basket', title: 'Tutta la squadra', hint: 'Fatti aiutare da tutti', goal: 6, measure: 'animals' },
  { id: 'fireBall', sport: 'basket', title: 'Palla di fuoco', hint: '10 canestri in una partita', goal: 10, measure: 'bestMatch' },
  { id: 'firstGoals', sport: 'football', title: 'Primi gol', hint: 'Segna 10 gol', goal: 10, measure: 'made' },
  { id: 'cannonGoals', sport: 'football', title: 'Cannoniere', hint: 'Segna 100 gol', goal: 100, measure: 'made' },
  { id: 'lostGoal', sport: 'football', title: "Dov'è la porta?", hint: 'Tira fuori 25 volte', goal: 25, measure: 'off' },
  { id: 'keeperFriend', sport: 'football', title: 'Amico portiere', hint: 'Fatti parare 25 tiri', goal: 25, measure: 'saved' },
  { id: 'ballCaterpillar', sport: 'football', title: 'Cinque di fila', hint: 'Segna 5 gol di fila', goal: 5, measure: 'bestStreak' },
  { id: 'ballAvalanche', sport: 'football', title: 'Valanga di gol', hint: '10 gol in una partita', goal: 10, measure: 'bestMatch' },
  { id: 'jumps', sport: 'hurdles', title: 'Cento salti', hint: 'Salta 100 ostacoli', goal: 100, measure: 'cleared' },
  { id: 'wreck', sport: 'hurdles', title: 'Demolizioni', hint: 'Abbatti 25 ostacoli', goal: 25, measure: 'wrecked' },
  { id: 'friends', sport: 'hurdles', title: 'Che compagnia!', hint: 'Incontra tutti gli animali', goal: 5, measure: 'animals' },
  { id: 'sorry', sport: 'hurdles', title: 'Scusa!', hint: 'Scontrati 10 volte con gli animali', goal: 10, measure: 'bumped' },
  { id: 'splash', sport: 'hurdles', title: 'Splash!', hint: 'Finisci in 10 pozzanghere', goal: 10, measure: 'splashes' },
  { id: 'slip', sport: 'hurdles', title: 'Premio scivolone', hint: 'Scivola su 10 bucce di banana', goal: 10, measure: 'slips' },
  { id: 'firstKilometre', sport: 'frisbee', title: 'Un chilometro', hint: 'Vola per 1 km in tutto', goal: 1000, measure: 'metres' },
  { id: 'worldTour', sport: 'frisbee', title: 'Giro del mondo', hint: 'Vola per 5 km in tutto', goal: 5000, measure: 'metres' },
  { id: 'starCatcher', sport: 'frisbee', title: 'Acchiappa\u00adstelle', hint: 'Prendi 150 stelle', goal: 150, measure: 'stars' },
  { id: 'treeHit', sport: 'frisbee', title: 'Ciao, albero!', hint: 'Finisci su 10 alberi', goal: 10, measure: 'trees' },
  { id: 'kiteHit', sport: 'frisbee', title: 'Scusa, aquilone!', hint: 'Urta 10 aquiloni', goal: 10, measure: 'kites' },
  { id: 'flyingCatch', sport: 'frisbee', title: 'Presa al volo', hint: 'Fai prendere 50 dischi al cane', goal: 50, measure: 'catches' },
];

export const TREATS = {
  basket: 'Pallone anguria',
  football: 'Pallone polpetta',
  hurdles: 'Ostacoli gelato',
  frisbee: 'Frisbee ciambella',
};

/** The six stickers of a sport's album page. */
export function stickersOf(sportId) {
  return STICKERS.filter(({ sport }) => sport === sportId);
}

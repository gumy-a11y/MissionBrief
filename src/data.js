export const ROLES = { CDU: "Commandant d'unité", CDS: 'Chef de section', CDG: 'Chef de groupe' };
export const SECTIONS = [10, 20, 30, 40];
export const groupsOf = (s) => [s + 1, s + 2, s + 3, s + 4];

// « CDG-12 » → « Groupe 12 » ; « CDS-10 » → « Section 10 » ; « CDU » → « CDU »
export function seatLabel(seat, long = false) {
  if (!seat) return '';
  if (seat === 'CDU') return long ? "CDU · Commandant d'unité" : 'CDU';
  const [r, n] = seat.split('-');
  if (r === 'CDS') return long ? `CDS · Section ${n}` : `Section ${n}`;
  return long ? `CDG · Groupe ${n}` : `Groupe ${n}`;
}

export const MISSIONS = [
  ['Éclairer', "Progresser en observant pour détecter l'ennemi et renseigner l'échelon supérieur sans s'engager si possible."],
  ['Reconnaître', "Se déplacer vers un point, un axe ou une zone pour vérifier sa praticabilité, la présence ennemie ou l'état des lieux."],
  ['Surveiller', 'Observer en permanence un secteur ou un itinéraire depuis une position fixe pour signaler tout mouvement ou menace.'],
  ['Appuyer', "Fournir un appui de feu direct à d'autres éléments amis pour faciliter leur manœuvre ou neutraliser une menace."],
  ['Couvrir', "Protéger une unité amie en s'interposant ou en surveillant une direction dangereuse."],
  ['Défendre', "Interdire l'accès d'un point ou d'une position à l'ennemi par le feu et l'organisation du terrain."],
  ["S'emparer de", 'Conquérir et occuper un objectif précis, souvent après un appui et un assaut.'],
  ['Soutenir', 'Apporter une aide ponctuelle (ravitaillement, évacuation, sécurisation) selon le cadre de la mission.'],
  ['Rompre le contact', "Se désengager de l'ennemi de façon ordonnée pour se soustraire à son action."],
];

// Cadre d'ordre SMEPP (chef de groupe)
export const STEPS = [
  { k: 'S', t: 'Situation', fields: [{ g: 'Ennemi' }, ['eni_i', 'ENI – initial'], ['eni_s', 'ENI – secondaire'], ['eni_t', 'ENI – total'], { g: 'Amis' }, ['ami', 'AMI'], { g: 'Environnement' }, ['meteo', 'Météo'], ['popu', 'Population civile']] },
  { k: 'M', t: 'Mission', mission: true, fields: [['mission_txt', 'Libellé de la mission (qui, quoi, où, quand, pour quoi faire)']] },
  { k: 'E', t: 'Exécution', fields: [['artic', 'Articulation'], ['mis_eq', 'Missions aux équipes'], { g: 'Conduite à tenir' }, ['cat_cr', 'Comptes rendus'], ['cat_evasan', 'EVASAN'], ['cat_re', "Règles d'engagement"], { g: 'Liaisons' }, ['liaisons', 'Liaisons']] },
  { k: 'P', t: 'Place du groupe', sub: 'dans le dispositif de la section', fields: [['place_gr', 'Place du groupe']] },
  { k: 'P', t: 'Place du chef', sub: "et de l'adjoint dans le groupe", fields: [['place_chef', 'Chef de groupe'], ['place_adj', 'Adjoint']] },
  { k: '✓', t: 'Relecture', recap: true },
];

export const EXEMPLE = {
  eni_i: 'Groupe de miliciens (8 à 10 pax), armement léger et 1 ML, signalé ce matin à la Ferme des Aulnes. Mobile en pick-up sur la D12.',
  eni_s: "Renfort possible d'un groupe depuis La Ferté-Basse par la D12, délai estimé 30 min.",
  eni_t: "Une section de miliciens au total dans le secteur, attitude défensive autour des fermes et points d'eau.",
  ami: "La section s'installe en lisière sud du Bois de la Garenne. Le Gr 2 est à l'ouest vers Valmont, le Gr 3 en réserve dans le bois.",
  meteo: 'Ciel couvert, visibilité 3 km, pluie faible en fin de journée. Coucher du soleil 17 h 02.',
  popu: 'Valmont habité (≈ 200 hab.), population neutre. Circulation agricole sur la D12.',
  mission: 'Surveiller',
  mission_txt: 'Mon groupe, à partir de H, surveille depuis la Cote 182 la Ferme des Aulnes et la D12 entre le Carrefour de la Croix et La Ferté-Basse, afin de renseigner la section sur toute activité ennemie.',
  artic: "Éq. A : chef d'équipe + 3 (ML).\nÉq. B : chef d'équipe + 3.",
  mis_eq: "Éq. A : s'installe à l'ouest de la Cote 182, surveille la Ferme des Aulnes et le Carrefour de la Croix.\nÉq. B : s'installe au sud-est de la Cote 182, surveille la D12 vers La Ferté-Basse.",
  cat_cr: 'CR immédiat de tout contact. CR de mise en place, puis toutes les heures.',
  cat_evasan: 'Point de regroupement des blessés en lisière sud du Bois de la Garenne, derrière la Cote 182.',
  cat_re: 'Ouverture du feu uniquement en légitime défense ou sur ordre du chef de section.',
  liaisons: 'Radio réseau section, indicatif Bravo 1. Secours : coureur vers le PC section.',
  place_gr: "À l'est du dispositif de la section, sur la Cote 182, en avant de la lisière sud du Bois de la Garenne.",
  place_chef: "Avec l'Éq. A, à l'ouest de la Cote 182.",
  place_adj: "Avec l'Éq. B, au sud-est de la Cote 182.",
};

/* Terrain d'exercice fictif (affiché quand le fond IGN est inaccessible) */
export const GAZ = [
  { n: 'Valmont', t: 'village', c: [48.712, 4.236] },
  { n: 'La Ferté-Basse', t: 'hameau', c: [48.692, 4.268] },
  { n: 'Ferme des Aulnes', t: 'ferme', c: [48.700, 4.252] },
  { n: 'Carrefour de la Croix', t: 'carrefour', c: [48.700, 4.243] },
  { n: 'Cote 182', t: 'sommet', c: [48.705, 4.262] },
  { n: 'Cote 167', t: 'sommet', c: [48.688, 4.232] },
  { n: 'Bois de la Garenne', t: 'bois', c: [48.714, 4.268] },
  { n: 'Bois Noir', t: 'bois', c: [48.689, 4.233] },
  { n: 'Ruisseau de la Noue', t: "cours d'eau", c: [48.704, 4.240] },
  { n: 'D12', t: 'route', c: [48.700, 4.243] },
];
export const T = {
  garenne: [[48.712, 4.252], [48.7175, 4.255], [48.7205, 4.264], [48.7195, 4.276], [48.716, 4.283], [48.7105, 4.281], [48.709, 4.272], [48.7095, 4.260]],
  noir: [[48.6905, 4.2215], [48.6945, 4.2275], [48.6935, 4.2395], [48.6865, 4.2435], [48.6825, 4.2355], [48.6845, 4.2255]],
  noue: [[48.724, 4.222], [48.716, 4.238], [48.709, 4.243], [48.703, 4.240], [48.697, 4.250], [48.6925, 4.259], [48.686, 4.263], [48.678, 4.272]],
  d12: [[48.727, 4.212], [48.712, 4.236], [48.700, 4.243], [48.696, 4.255], [48.692, 4.268], [48.684, 4.292]],
  chem: [[48.700, 4.243], [48.7002, 4.2515], [48.7035, 4.2585], [48.7092, 4.2665]],
  chem2: [[48.712, 4.236], [48.716, 4.252], [48.7175, 4.256]],
};
export const CENTER = [48.702, 4.252];

export const TEEN_GAMES = [
  { id: 'boxing', title: 'Boxe', color: '#FF4A36', how: [['🥊', 'Frappe des deux mains, aussi vite que tu veux'], ['🛡️', 'Gant jaune allumé : mains devant le visage'], ['↔️', 'Gant rouge allumé : penche-toi ou accroupis-toi']] },
  { id: 'bowling', title: 'Bowling', color: '#2B59FF', how: [['↔️', 'Fais un pas de côté pour te placer'], ['🎳', 'Bras en arrière, puis lance vers l’avant'], ['🌀', 'Finis le geste sur le côté pour l’effet']] },
  { id: 'fitness', title: 'Fitness', color: '#FF6FB0', how: [['🧍', 'Recule : on doit voir tes genoux'], ['👀', 'Imite le coach'], ['🔥', 'Remplis l’objectif pour le bonus']] },
  { id: 'drive', title: 'Course et avion', color: '#FFD400', how: [], records: [['drive-car', 'France'], ['drive-suisse', 'Suisse'], ['drive-egypte', 'Égypte'], ['drive-japon', 'Japon'], ['drive-usa', 'États-Unis'], ['drive-bresil', 'Brésil'], ['drive-plane', 'Avion']] },
  { id: 'rail', title: 'Tir sur rails', color: '#12C2B0', how: [['👉', 'Vise avec le bras tendu'], ['💥', 'Coup de poignet vers le haut, ou bouton, pour tirer'], ['⬇️', 'Accroupis-toi : à l’abri, et ça recharge']] },
  { id: 'saber', title: 'Épées de lumière', color: '#8B4DFF', how: [['⚔️', 'Une épée dans chaque main'], ['🔵', 'Frappe les tirs pour les renvoyer'], ['✂️', 'Tranche les drones qui foncent']] },
  { id: 'athle', title: 'Athlétisme', color: '#FF8A1F', how: [['🏃', 'Cours sur place : plus tes pas sont rapides, plus tu vas vite'], ['🚧', 'Saute juste avant les haies'], ['🔫', 'Attends « Partez ! » pour démarrer']] },
  { id: 'ski', title: 'Descente à ski', color: '#3AA0FF', how: [['↔️', 'Penche-toi pour tourner et prendre les étoiles'], ['⬆️', 'Saute les troncs, lève les bras sur les tremplins'], ['⬇️', 'Accroupis-toi pour passer dessous et foncer']], records: [['ski', 'France'], ['ski-japon', 'Japon'], ['ski-canada', 'Canada'], ['ski-norvege', 'Norvège'], ['ski-chili', 'Chili']] },
  { id: 'equi', title: 'Équitation', color: '#6FAE3C', how: [['🐎', 'Secoue les deux mains : ton cheval accélère'], ['🙌', 'Devant un obstacle, lève les deux mains pour sauter'], ['↔️', 'Mains à droite ou à gauche pour tourner, écarte-les pour freiner']], records: [['equi-normandie', 'Normandie'], ['equi-camargue', 'Camargue'], ['equi-quebec', 'Québec'], ['equi-alpes', 'Alpes'], ['equi-farwest', 'Far West']] },
];
export const teenGame = (id) => TEEN_GAMES.find(g => g.id === id);

// ---- joueurs et records ----
export function teens(store) {
  const t = store.teens ||= {};
  t.players ||= ['Joueur 1']; t.current ??= 0; t.best ||= {};
  if (t.current >= t.players.length) t.current = 0;
  return t;
}
export const player = (store) => { const t = teens(store); return t.players[t.current]; };
export function best(store, id, who = player(store)) { return teens(store).best[who]?.[id] || 0; }
export function champion(store, id) {
  let r = null;
  for (const p of teens(store).players) { const s = best(store, id, p); if (s && (!r || s > r.score)) r = { name: p, score: s }; }
  return r;
}
// renvoie vrai si c'est un nouveau record du joueur
export function record(store, id, score) {
  const t = teens(store), p = player(store), b = t.best[p] ||= {};
  if (score > (b[id] || 0)) { b[id] = score; return true; }
  return false;
}

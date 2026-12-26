// Les 7 étapes de la carte d'aventure
export const GAMES = [
  { id: 'costume', title: 'La cabane aux déguisements', icon: '🎩', sticker: '👑', scoreIcon: '⭐', color: '#FF9A3D' },
  { id: 'bubbles', title: 'La rivière aux bulles', icon: '🌊', sticker: '🐳', scoreIcon: '🫧', color: '#4CC9F0' },
  { id: 'orchard', title: 'Le verger magique', icon: '🍓', sticker: '🍉', scoreIcon: '🍎', color: '#6CC36C' },
  { id: 'statue', title: 'La fête de la forêt', icon: '🎵', sticker: '🎈', scoreIcon: '🗿', color: '#B98AF0' },
  { id: 'skate', title: 'La descente en skate', icon: '🛹', sticker: '🏆', scoreIcon: '⭐', color: '#FF5F6D' },
  { id: 'balls', title: 'Les ballons rigolos', icon: '🏐', sticker: '🎯', scoreIcon: '⭐', color: '#3D8BFF' },
  { id: 'pets', title: 'Les bébés animaux', icon: '🐱', sticker: '💖', scoreIcon: '❤️', color: '#FF8FB1' },
];
export const gameById = (id) => GAMES.find(g => g.id === id);

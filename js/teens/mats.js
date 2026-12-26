// Matières photographiées (assets3d/mat, Poly Haven, licence libre CC0) et ambiances d'intérieur.
import { World, THREE, V } from './engine.js';
import { std } from './real.js';

const L = new THREE.TextureLoader(), T = new Map();
// image partagée par tous les jeux ; name : « gens/… » ou « mat/… »
export function tex(name, data = false) {
  const k = name + data; if (!T.has(k)) T.set(k, L.load('assets3d/' + name + '.webp')); const t = T.get(k); t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 6; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export const loadTex = (names) => Promise.all(names.map(async (n) => { const t = await L.loadAsync('assets3d/' + n + '.webp'); T.set(n + false, t); }));
// même image avec sa propre répétition
export function pbrTex(name, kind, x = 1, y = x) { const k = `${name}_${kind}/${x}/${y}`; if (!T.has(k)) { const b = tex(`mat/${name}_${kind}`, kind !== 'd'), t = b.clone(); t.repeat.set(x, y); T.set(k, t); if (!b.image) { const go = () => { if (b.image?.complete === false || !b.image) setTimeout(go, 60); else { t.needsUpdate = true; } }; go(); } } return T.get(k); }
const M = new Map();
// éclaircit une matière photographiée trop sombre (k > 1)
export const bright = (c, k) => new THREE.Color(c).multiplyScalar(k);
// matière complète : couleur, relief, brillance
export function pbr(name, { x = 1, y = x, n = 1, color = '#ffffff', map = true, own = false, hi = true, ...o } = {}) {
  const k = JSON.stringify([name, x, y, n, color.isColor ? color.toArray() : color, map, hi, o]); if (!own && M.has(k)) return M.get(k);
  const m = std({ color, normalMap: pbrTex(name, 'n', x, y), normalScale: new THREE.Vector2(n, n), roughness: 1, ...(map ? { map: pbrTex(name, 'd', x, y) } : {}), ...(hi ? { roughnessMap: pbrTex(name, 'r', x, y) } : { roughness: 0.75 }), ...o }); if (own) m.userData.own = true; else M.set(k, m); return m;
}
export const metal = (color = '#c9ced6', roughness = 0.3, o = {}) => { const k = 'm' + color + roughness + JSON.stringify(o); if (!M.has(k)) M.set(k, std({ color, metalness: 1, roughness, ...o })); return M.get(k); };
export const paint = (color, roughness = 0.4, o = {}) => { if (o.map) { const m = std({ color, roughness, ...o }); m.userData.own = true; return m; } const k = 'p' + color + roughness + JSON.stringify(o); if (!M.has(k)) M.set(k, std({ color, roughness, ...o })); return M.get(k); };
export const glow = (color, k = 3) => { const q = 'g' + color + k; if (!M.has(q)) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }); M.set(q, m); } return M.get(q); };

// Salle : pas de ciel, des panneaux lumineux qui éclairent et se reflètent dans les matières.
// lamps : [couleur, force, x, y, z, largeur, profondeur] ; wall : couleur renvoyée par les murs
export class RoomWorld extends World {
  constructor(stage, { fov = 58, key = [2.5, 7, 4], keyColor = '#fff2dd', keyPower = 3, shadowSize = 5, exposure = 0.95, wall = '#2a2d38', back = '#07080c', fog = null, env = 0.55, hemi = ['#9fb2d8', '#4a3b30', 0.5], lamps = [['#fff4e0', 14, 0, 4.8, 0, 3, 3], ['#ffffff', 9, -4.5, 3, 1, 1, 4], ['#ffffff', 9, 4.5, 3, -1, 1, 4]] } = {}) {
    super({ fov, sun: key, shadowSize }); this.real = true; this.exposure = exposure; this.hi = stage.hi; const s = this.scene, r = stage.r; s.background.dispose(); s.background = new THREE.Color(back); if (fog) s.fog = new THREE.Fog(back, fog[0], fog[1]);
    s.children.filter(o => o.isHemisphereLight).forEach(o => { o.color.set(hemi[0]); o.groundColor.set(hemi[1]); o.intensity = hemi[2]; }); this.sun.color.set(keyColor); this.sun.intensity = keyPower; this.sun.shadow.mapSize.setScalar(this.hi ? 2048 : 1024); this.sun.shadow.radius = 3;
    const e = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1), room = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: wall, side: THREE.BackSide })); room.scale.set(12, 6, 12); room.position.y = 2; e.add(room); const ms = [room.material];
    for (const [c, k, x, y, z, w, d] of lamps) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }), o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(w, 0.1 + (y < 4 ? 1.6 : 0), d); e.add(o); ms.push(m); }
    const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; const pm = new THREE.PMREMGenerator(r); this.envT = pm.fromScene(e, 0.03); pm.dispose(); r.toneMapping = tm; g.dispose(); ms.forEach(m => m.dispose()); s.environment = this.envT.texture; s.environmentIntensity = env;
  }
  // projecteur : halo et faisceau visible
  beam(from, to, color = '#fff2d0', r = 1.4, a = 0.09) {
    const d = V(...to).sub(V(...from)), l = d.length(), g = new THREE.CylinderGeometry(0.12, r, l, 24, 1, true), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, a: { value: a } }, vertexShader: 'varying float vY; varying vec3 vN, vE; void main() { vY = uv.y; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vE = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vY; varying vec3 vN, vE; uniform vec3 c; uniform float a; void main() { gl_FragColor = vec4(c, a * vY * vY * pow(abs(dot(vN, vE)), 1.5)); }' }); m.userData.own = true;
    const o = new THREE.Mesh(g, m); o.position.copy(V(...from)).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); o.renderOrder = 4; this.add(o); return o;
  }
  dispose() { super.dispose(); this.envT.dispose(); }
}
export const MATS = ['asphalt_track', 'bark_brown_02', 'brushed_concrete', 'cliff_side', 'coast_sand_01', 'concrete_floor', 'container_side', 'laminate_floor_02', 'leafy_grass', 'marble_tiles', 'rubber_tiles', 'rubberized_track'];
export async function loadMats() {
  const n = [...MATS.flatMap(m => ['d', 'n', 'r'].map(k => `${m}_${k}`)), 'fabric_pattern_07_n', 'fabric_pattern_07_r', 'leather_red_02_n', 'leather_red_02_r'];
  await Promise.all(n.map(async (f) => { T.set(`mat/${f}${!f.endsWith('_d')}`, await L.loadAsync(`assets3d/mat/${f}.webp`)); }));
}
// Version légère pour les puces intégrées : éclairage simplifié du décor (pas des personnages ni des métaux).
// amb : lumière d'ambiance, qui remplace les reflets de l'environnement.
const LT = new Map();
export function lighten(world, amb = [0.34, 0.4, 0.48]) {
  if (world.hi) return; const [r, g, b] = amb;
  world.scene.traverse((o) => {
    const m = o.material; if (!m?.isMeshStandardMaterial || o.isSkinnedMesh || m.transparent || m.metalness > 0.3 || o.userData.keep) return; const k = m.uuid + amb;
    if (!LT.has(k) || m.userData.own) { const q = new THREE.MeshLambertMaterial({ color: m.color, map: m.map, normalMap: m.normalMap, normalScale: m.normalScale, vertexColors: m.vertexColors, side: m.side, alphaTest: m.alphaTest }); if (m.emissive.getHex() && m.emissiveIntensity) { q.emissive.copy(m.emissive); q.emissiveIntensity = m.emissiveIntensity; } else { q.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(${r}, ${g}, ${b});`); }; q.customProgramCacheKey = () => 'lt' + amb; } q.userData.own = m.userData.own; if (m.userData.own) { m.dispose(); o.material = q; return; } LT.set(k, q); }
    o.material = LT.get(k);
  });
}

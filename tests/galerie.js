// Vue de contrôle des personnages (console : (await import('/tests/galerie.js')).show(['leo'], {...})).
import { THREE, V, mesh, plane } from '/js/teens/engine.js';
import { RealWorld } from '/js/teens/real.js';
import { Person, jersey, shorts } from '/js/teens/people.js';
import { RoomWorld, pbr } from '/js/teens/mats.js';
export function show(ids, { from = [0, 1.2, 4], to = [0, 0.95, 0], fov = 35, pose = {}, mood = 'ok', gap = 0.9, room = false, ry = 0.2, kit = (i) => ({ top: jersey({ base: ['#c4241c', '#1c4fb0', '#e8b90c', '#0f8f80', '#d9428a', '#e8701a'][i % 6], num: 7 + i, style: ['side', 'sash', 'chest'][i % 3] }), bottom: shorts('#1b2230', '#fff') }) } = {}) {
  const st = app.stage, w = room ? new RoomWorld(st) : new RealWorld(st, {}); w.camera.fov = fov; w.camera.updateProjectionMatrix(); mesh(plane(30, 30), pbr('rubberized_track', { x: 8 }), { parent: w.scene, outline: false, rot: [-Math.PI / 2, 0, 0] });
  const L = ids.map((id, i) => { const p = new Person(id, kit(i)); p.g.position.x = (i - (ids.length - 1) / 2) * gap; p.g.rotation.y = ry; w.add(p.g); p.mood(mood); for (let k = 0; k < 40; k++) { p.nextBlink = 3; p.pose({ hands: [[-0.27, 0.9, 0.08], [0.27, 0.9, 0.08]], ...pose }); } return p; });
  w.camera.position.set(...from); w.camera.lookAt(...to); w.camera.updateMatrixWorld(); w.sunAt(V());
  document.body.querySelectorAll('canvas').forEach(c => { if (c !== st.canvas) c.style.visibility = 'hidden'; }); st.show(true); if (app.loop0 == null) { app.loop0 = 1; } app.scene = { three: true, world: w, update() {}, draw() {}, exit() { w.dispose(); }, onClick() {} }; return L;
}
void THREE;

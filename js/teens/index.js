// Point d'entrée des jeux en 3D (tous ceux des Grands, plus les ballons et les bébés animaux des Petits).
import { Stage } from './engine.js';
import { Rig } from './rig.js';
import { ArcadeScene } from './menu.js';
import { BoxingGame } from './boxing.js';
import { BowlingGame } from './bowling.js';
import { FitnessGame } from './fitness.js';
import { DriveGame } from './drive.js';
import { RailGame } from './rail.js';
import { SaberGame } from './saber.js';
import { AthleGame } from './athle.js';
import { SkiGame } from './ski.js';
import { loadPeople, peopleTex } from './people.js';
import { loadMats, loadTex } from './mats.js';
import { RideGame } from './ride.js';
import { Hype } from './crowd.js';
import { BallsScene } from '../kids/balls.js';
import { PetsScene } from '../kids/pets.js';

export async function setupTeens(app) {
  app.hype = new Hype(app.sound); app.hype.load();
  await Promise.all([loadPeople(), loadTex(peopleTex()), loadMats()]);
  app.stage = new Stage(document.getElementById('stage3d'));
  app.rig = new Rig();
  Object.assign(app.scenes, {
    arcade: new ArcadeScene(app), boxing: new BoxingGame(app), bowling: new BowlingGame(app), fitness: new FitnessGame(app),
    drive: new DriveGame(app), rail: new RailGame(app), saber: new SaberGame(app), athle: new AthleGame(app), ski: new SkiGame(app), equi: new RideGame(app),
    balls: new BallsScene(app), pets: new PetsScene(app),
  });
}

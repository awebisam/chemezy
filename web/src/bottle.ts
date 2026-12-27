import * as THREE from "three/webgpu";
import type { Chemical } from "./api";
import { animate, smooth } from "./animate";
import { glass, liquidMaterial } from "./materials";

const HEIGHT = 1.9;
const POUR_ANGLE = 1.95; // radians, a little past horizontal
const MOUTH_WHILE_POURING = new THREE.Vector2(0.4, 3.05);

// Half of the bottle's outline. Spinning it around the middle makes the bottle.
const OUTLINE = [
  [0, 0.01], [0.5, 0.01], [0.55, 0.07], [0.55, 1.15], [0.5, 1.32], [0.22, 1.52], [0.2, 1.8], [0.26, 1.82], [0.26, HEIGHT],
].map(([x, y]) => new THREE.Vector2(x, y));

export class Bottle {
  readonly group = new THREE.Group();
  /** Where the bottle stands when nobody is pouring it. */
  home = new THREE.Vector3();

  constructor(readonly chemical: Chemical) {
    const body = new THREE.Mesh(new THREE.LatheGeometry(OUTLINE, 48), glass);
    body.castShadow = true;
    body.renderOrder = 3;

    const liquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 1.05, 40),
      liquidMaterial(chemical.color),
    );
    liquid.position.y = 0.57;
    liquid.renderOrder = 1;

    this.group.add(body, liquid);
  }

  standAt(home: THREE.Vector3) {
    this.home = home;
    this.group.position.copy(home);
  }

  /** Lifts the bottle, tips it over the beaker, runs `whileTipped`, and puts it back. */
  async pour(whileTipped: () => Promise<void>) {
    const side = Math.sign(this.home.x);
    const lifted = this.home.clone().setY(2.4);
    // The bottle turns around its base, so work back from where the mouth must be.
    const tipped = new THREE.Vector3(
      side * (MOUTH_WHILE_POURING.x + Math.sin(POUR_ANGLE) * HEIGHT),
      MOUTH_WHILE_POURING.y - Math.cos(POUR_ANGLE) * HEIGHT,
      0,
    );
    const tip = (t: number) => {
      this.group.position.lerpVectors(lifted, tipped, smooth(t));
      this.group.rotation.z = side * POUR_ANGLE * smooth(t);
    };
    const lift = (t: number) => {
      this.group.position.lerpVectors(this.home, lifted, smooth(t));
    };

    await animate(0.5, lift);
    await animate(0.7, tip);
    await whileTipped();
    await animate(0.6, (t) => tip(1 - t));
    await animate(0.5, (t) => lift(1 - t));
  }

  static mouth(side: number) {
    return new THREE.Vector3(side * MOUTH_WHILE_POURING.x, MOUTH_WHILE_POURING.y, 0);
  }
}

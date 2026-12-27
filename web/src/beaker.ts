import * as THREE from "three/webgpu";
import type { Effect } from "./api";
import { animate, smooth } from "./animate";
import { Bottle } from "./bottle";
import { glass, liquidMaterial, tint } from "./materials";

const RADIUS = 0.95;
const HEIGHT = 2.2;
const FLOOR = 0.06;
const POUR_DEPTH = 0.62;
const ROOM_TEMPERATURE = 20;
const BUBBLES = 140;
const GRAINS = 500;

export class Beaker {
  readonly group = new THREE.Group();
  temperature = ROOM_TEMPERATURE;

  private depth = 0;
  private pours = 0;
  private readonly liquid: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshPhysicalMaterial>;
  private readonly stream: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshPhysicalMaterial>;
  private readonly mercury: THREE.Mesh;
  private readonly bubbles = instancedBalls(BUBBLES, "#ffffff");
  private readonly grains = instancedBalls(GRAINS, "#ffffff");

  constructor() {
    const outline = [
      [0, 0.01], [RADIUS - 0.08, 0.01], [RADIUS, 0.09], [RADIUS, HEIGHT - 0.06], [RADIUS + 0.07, HEIGHT],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const shell = new THREE.Mesh(new THREE.LatheGeometry(outline, 64), glass);
    shell.castShadow = true;
    shell.renderOrder = 3;

    // One unit tall and standing on its base, so its scale is the depth.
    const column = new THREE.CylinderGeometry(RADIUS - 0.04, RADIUS - 0.04, 1, 64).translate(0, 0.5, 0);
    this.liquid = new THREE.Mesh(column, liquidMaterial("#ffffff"));
    this.liquid.position.y = FLOOR;
    this.liquid.renderOrder = 1;

    this.stream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.045, 1, 16).translate(0, 0.5, 0),
      liquidMaterial("#ffffff"),
    );
    this.stream.renderOrder = 2;
    this.stream.visible = false;

    const thermometer = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 2.6, 8, 16).translate(0, 1.36, 0), glass);
    tube.renderOrder = 2;
    const red = new THREE.MeshStandardMaterial({ color: "#c8281e", roughness: 0.4 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12).translate(0, 0.06, 0), red);
    this.mercury = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 10).translate(0, 0.5, 0), red);
    this.mercury.position.y = 0.06;
    thermometer.add(tube, bulb, this.mercury);
    thermometer.position.set(-0.3, 0.1, -0.45);
    thermometer.rotation.set(-0.12, 0, 0.2);

    this.group.add(shell, this.liquid, this.stream, thermometer, this.bubbles, this.grains);
    this.empty();
  }

  empty() {
    this.depth = 0;
    this.pours = 0;
    this.bubbles.count = 0;
    this.grains.count = 0;
    this.setTemperature(ROOM_TEMPERATURE);
    this.showDepth();
  }

  /** Fills from a bottle on the given side (-1 is left, 1 is right). */
  async fill(color: string, side: number) {
    const mouth = Bottle.mouth(side);
    const startDepth = this.depth;
    const startColor = this.liquid.material.color.clone();
    const mixed = new THREE.Color(color);
    if (this.pours > 0) mixed.lerp(startColor, 0.5);
    else startColor.copy(mixed);
    this.pours += 1;

    tint(this.stream.material, new THREE.Color(color));
    this.stream.visible = true;
    await animate(1.6, (t) => {
      this.depth = startDepth + POUR_DEPTH * t;
      tint(this.liquid.material, new THREE.Color().lerpColors(startColor, mixed, t));
      this.showDepth();

      // Falls quickly at the start and runs dry from the top at the end.
      const surface = FLOOR + this.depth;
      const bottom = THREE.MathUtils.lerp(mouth.y, surface, Math.min(t / 0.15, 1));
      const top = THREE.MathUtils.lerp(mouth.y, surface, Math.max((t - 0.85) / 0.15, 0));
      this.stream.position.set(mouth.x, bottom, 0);
      this.stream.scale.y = Math.max(top - bottom, 0.001);
    });
    this.stream.visible = false;
  }

  play(effect: Effect): Promise<void> {
    switch (effect.type) {
      case "bubbles":
        return this.fizz();
      case "heat":
        return this.warm(effect.degrees_celsius);
      case "solid":
        return this.settle(effect.color);
    }
  }

  private async fizz() {
    const seconds = 7;
    const balls = Array.from({ length: BUBBLES }, () => ({
      ...randomSpot(RADIUS - 0.12),
      start: Math.random() * 0.8 * seconds,
      rise: 0.7 + Math.random() * 0.6,
      size: 0.018 + Math.random() * 0.035,
    }));
    this.bubbles.count = BUBBLES;
    await animate(seconds, (t) => {
      const now = t * seconds;
      balls.forEach((ball, i) => {
        const travelled = (now - ball.start) / ball.rise;
        const visible = travelled > 0 && travelled < 1;
        // Bubbles grow as they rise, and pop at the surface.
        place(this.bubbles, i, ball.x, FLOOR + travelled * this.depth, ball.z, visible ? ball.size * (0.6 + 0.4 * travelled) : 0);
      });
      this.bubbles.instanceMatrix.needsUpdate = true;
    });
    this.bubbles.count = 0;
  }

  private async warm(degrees: number) {
    const start = this.temperature;
    await animate(3, (t) => this.setTemperature(start + degrees * smooth(t)));
  }

  private async settle(color: string) {
    (this.grains.material as THREE.MeshStandardMaterial).color.set(color);
    const grains = Array.from({ length: GRAINS }, () => ({
      ...randomSpot(RADIUS - 0.1),
      from: 0.15 + Math.random() * 0.8,
      to: FLOOR + Math.random() * 0.2,
      delay: Math.random() * 0.45,
      size: 0.025 + Math.random() * 0.03,
    }));
    const start = this.liquid.material.color.clone();
    const clear = new THREE.Color("#b4d2d8");
    this.grains.count = GRAINS;
    await animate(7, (t) => {
      // The copper leaves the water as it turns solid, and takes the blue with it.
      tint(this.liquid.material, new THREE.Color().lerpColors(start, clear, smooth(t)));
      grains.forEach((grain, i) => {
        const appear = Math.min(t / 0.1, 1);
        const fall = smooth(Math.min(Math.max((t - grain.delay) / 0.5, 0), 1));
        const y = THREE.MathUtils.lerp(FLOOR + grain.from * this.depth, grain.to, fall);
        place(this.grains, i, grain.x, y, grain.z, grain.size * appear);
      });
      this.grains.instanceMatrix.needsUpdate = true;
    });
  }

  private setTemperature(celsius: number) {
    this.temperature = celsius;
    this.mercury.scale.y = 0.5 + celsius * 0.045;
  }

  private showDepth() {
    this.liquid.visible = this.depth > 0;
    this.liquid.scale.y = Math.max(this.depth, 0.001);
  }
}

const matrix = new THREE.Matrix4();

function place(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, size: number) {
  mesh.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(x, y, z));
}

/** Many small balls drawn in one go, which is far faster than one mesh each. */
function instancedBalls(count: number, color: string) {
  const mesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 2),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5 }),
    count,
  );
  mesh.frustumCulled = false;
  return mesh;
}

/** A random point in a circle. The square root spreads the points out evenly. */
function randomSpot(radius: number) {
  const angle = Math.random() * Math.PI * 2;
  const distance = Math.sqrt(Math.random()) * radius;
  return { x: Math.cos(angle) * distance, z: Math.sin(angle) * distance };
}

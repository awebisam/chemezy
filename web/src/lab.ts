import * as THREE from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Chemical } from "./api";
import { advanceAnimations } from "./animate";
import { Beaker } from "./beaker";
import { Bottle } from "./bottle";

// A wide screen has room beside the beaker. On a phone the bottles go in front.
const WIDE = { bottles: [-3.7, -2.1, 2.1, 3.7], row: 0.35, distance: 12, slope: 0.2, lookAt: 1.35 };
const NARROW = { bottles: [-1.86, -0.62, 0.62, 1.86], row: 3.2, distance: 22, slope: 0.4, lookAt: 0.9 };

/** The room: camera, lights, bench, beaker and bottles. */
export class Lab {
  readonly beaker = new Beaker();
  readonly bottles: Bottle[];
  onFrame = () => {};

  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  private readonly controls: OrbitControls;

  private constructor(private readonly renderer: THREE.WebGPURenderer, chemicals: Chemical[]) {
    this.bottles = chemicals.map((chemical) => new Bottle(chemical));

    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(60, 12, 9),
      new THREE.MeshStandardMaterial({ color: "#b98d5c", roughness: 0.55 }),
    );
    bench.position.set(0, -6, 1.5);
    bench.receiveShadow = true;

    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 30),
      new THREE.MeshStandardMaterial({ color: "#a9c0b7", roughness: 0.95 }),
    );
    wall.position.z = -3;
    wall.receiveShadow = true;

    const window = new THREE.DirectionalLight("#fff3dc", 2.3);
    window.position.set(-5, 8, 6);
    window.castShadow = true;
    window.shadow.mapSize.set(2048, 2048);
    window.shadow.radius = 6;
    Object.assign(window.shadow.camera, { left: -8, right: 8, top: 8, bottom: -4 });

    this.scene.add(bench, wall, window, this.beaker.group, ...this.bottles.map((b) => b.group));
    this.scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.4;

    this.controls = new OrbitControls(this.camera, renderer.domElement);
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.enableDamping = true;
    this.controls.minPolarAngle = 1.0;
    this.controls.maxPolarAngle = 1.5;
    this.controls.minAzimuthAngle = -0.7;
    this.controls.maxAzimuthAngle = 0.7;
  }

  /** The renderer starts up asynchronously, and a constructor cannot wait. */
  static async open(canvas: HTMLCanvasElement, chemicals: Chemical[]): Promise<Lab> {
    // This renderer can use WebGPU or WebGL 2. Only WebGL 2 has been checked so
    // far, so it is chosen here. Remove `forceWebGL` to try WebGPU.
    const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: true });
    await renderer.init();
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const lab = new Lab(renderer, chemicals);
    lab.resize();
    window.addEventListener("resize", () => lab.resize());

    const timer = new THREE.Timer();
    renderer.setAnimationLoop(() => {
      timer.update();
      // After a pause, such as a hidden tab, carry on instead of jumping ahead.
      advanceAnimations(Math.min(timer.getDelta(), 0.1));
      lab.controls.update();
      lab.onFrame();
      renderer.render(lab.scene, lab.camera);
    });
    return lab;
  }

  /** Where a point in the lab lands on the page, in pixels. */
  toPage(point: THREE.Vector3) {
    const spot = point.clone().project(this.camera);
    return {
      x: ((spot.x + 1) / 2) * window.innerWidth,
      y: ((1 - spot.y) / 2) * window.innerHeight,
    };
  }

  private resize() {
    const { innerWidth: width, innerHeight: height } = window;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    const layout = this.camera.aspect > 1 ? WIDE : NARROW;
    this.bottles.forEach((bottle, i) => {
      bottle.standAt(new THREE.Vector3(layout.bottles[i], 0, layout.row));
    });
    // Between the two, step back until the outer bottles fit.
    const distance = layout === WIDE ? Math.max(layout.distance, 18 / this.camera.aspect) : layout.distance;
    this.controls.target.set(0, layout.lookAt, 0);
    this.camera.position.set(0, layout.lookAt + distance * layout.slope, distance);
    this.camera.updateProjectionMatrix();
  }
}

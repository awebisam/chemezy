import * as THREE from "three/webgpu";
import { float, mix, normalView, positionViewDirection } from "three/tsl";

// Glass is clear when you look straight through it and shows up at its edges.
const edge = normalView.dot(positionViewDirection).abs().oneMinus().pow(2.5);

export const glass = new THREE.MeshPhysicalNodeMaterial({
  color: "#48655e",
  roughness: 0.05,
  transparent: true,
  side: THREE.DoubleSide,
  depthWrite: false,
});
glass.opacityNode = mix(float(0.06), float(0.7), edge);

export function liquidMaterial(color: string) {
  const material = new THREE.MeshPhysicalMaterial({
    roughness: 0.12,
    transparent: true,
    depthWrite: false,
  });
  tint(material, new THREE.Color(color));
  return material;
}

/** Colours a liquid. The stronger the colour, the harder it is to see through. */
export function tint(material: THREE.MeshPhysicalMaterial, color: THREE.Color) {
  const { r, g, b } = color;
  material.color.copy(color);
  material.opacity = 0.25 + 0.6 * (Math.max(r, g, b) - Math.min(r, g, b));
}

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** A shared, low-poly cluster with real hexagonal facets and pointed terminations. */
export function createAmethystGeometry() {
  const crystals = [
    [0, 0, 0, 1.65, 0.32, 0, 0],
    [-0.46, -0.22, 0.05, 1.25, 0.26, 0, 0.3],
    [0.45, -0.22, 0.1, 1.35, 0.27, 0.1, -0.32],
    [-0.2, -0.3, 0.42, 0.95, 0.24, 0.32, 0.15],
    [0.24, -0.3, -0.38, 1.12, 0.25, -0.3, -0.18],
    [-0.42, -0.38, -0.3, 0.8, 0.22, -0.3, 0.35],
    [0.42, -0.38, 0.38, 0.75, 0.23, 0.3, -0.35],
  ];
  const palette = ['#b778ed', '#8750c9', '#d2a0ff', '#9c62df', '#ae78eb', '#7742b0', '#be87f2'];
  const parts = crystals.map(([x, y, z, height, radius, rx, rz], index) => {
    const geometry = new THREE.LatheGeometry([
      new THREE.Vector2(0, -0.65),
      new THREE.Vector2(radius * 0.8, -0.6),
      new THREE.Vector2(radius, height * 0.45 - 0.6),
      new THREE.Vector2(radius * 0.9, height * 0.78 - 0.6),
      new THREE.Vector2(0, height - 0.6),
    ], 6).toNonIndexed();
    geometry.rotateX(rx).rotateZ(rz).translate(x, y, z);
    geometry.computeVertexNormals();
    const color = new THREE.Color(palette[index]);
    const colors = new Float32Array(geometry.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
  });
  const geometry = mergeGeometries(parts)!;
  parts.forEach(part => part.dispose());
  geometry.computeBoundingBox();
  geometry.center();
  return geometry;
}

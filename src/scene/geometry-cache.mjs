import { BoxGeometry, CylinderGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Scene-lifetime ownership: consumers must clone before changing UVs/vertices and
// must not dispose a shared geometry when removing an individual mesh.
// RoundedBoxGeometry expands a subdivided box into independent triangles.
// Restore the original grid indices, retaining separate vertices at UV seams.
const segments = 3, subdivisions = segments * 2 + 1;
const grid = new BoxGeometry(1, 1, 1, subdivisions, subdivisions, subdivisions);
function roundedBox(width, height, depth, radius) {
  const box = new RoundedBoxGeometry(width, height, depth, segments, radius);
  for (const name of ['position', 'normal', 'uv']) {
    const source = box.getAttribute(name);
    const compact = grid.getAttribute(name).clone();
    for (let i = 0; i < grid.index.count; i++) compact.copyAt(grid.index.getX(i), source, i);
    box.setAttribute(name, compact);
  }
  box.setIndex(grid.index);
  return box;
}

const boxes = new Map(), cylinders = new Map();
export function boxGeometry(width, height, depth, radius = 0) {
  const key = `${width},${height},${depth},${radius}`;
  if (!boxes.has(key)) boxes.set(key, radius ? roundedBox(width, height, depth, radius) : new BoxGeometry(width, height, depth));
  return boxes.get(key);
}
export function cylinderGeometry(top, bottom, height, segments) {
  const key = `${top},${bottom},${height},${segments}`;
  if (!cylinders.has(key)) cylinders.set(key, new CylinderGeometry(top, bottom, height, segments));
  return cylinders.get(key);
}

import * as THREE from 'three';
import { materials as m, random } from '../textures/materials';
import { mesh, cylinder, rod } from './geometry';
type Parent = THREE.Object3D;

const foliage = m.green.clone();
foliage.color.set(0xffffff);
foliage.vertexColors = true;
foliage.side = THREE.DoubleSide;

type Leaves = { vertices: number[], indices: number[], colors: number[] };

function leaf({ vertices, indices, colors }: Leaves, position: THREE.Vector3, length: number, width: number, angle: number, lean: number) {
  const offset = vertices.length / 3;
  const rotation = new THREE.Euler(lean, angle, .2);
  const point = new THREE.Vector3();
  const color = new THREE.Color().setHSL(.25 + random() * .05, .3 + random() * .15, .17 + random() * .07);
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, halfWidth = Math.pow(Math.sin(t * Math.PI), .75) * width;
    for (const side of [-1, 0, 1]) {
      point.set(side * halfWidth, t * length, Math.sin(t * Math.PI * .8) * length * .2 + Math.abs(side) * halfWidth * .3);
      point.applyEuler(rotation).add(position);
      vertices.push(point.x, point.y, point.z);
      colors.push(color.r, color.g, color.b);
    }
  }
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) {
    const a = offset + i * 3 + j; indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
  }
}

export function plant(parent: Parent, x: number, z: number, size = 1) {
  const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(size); parent.add(group);
  cylinder(group, .3, .245, .55, 0, .295, 0, m.black);
  cylinder(group, .27, .27, .02, 0, .56, 0, m.soil);
  const leaves: Leaves = { vertices: [], indices: [], colors: [] };
  for (let i = 0; i < 10; i++) {
    const angle = i * 2.4, height = .7 + random() * .7, reach = .15 + random() * .45;
    const tip = new THREE.Vector3(Math.sin(angle) * reach, .5 + height, Math.cos(angle) * reach);
    rod(group, [0, .5, 0], tip.toArray(), .012, m.green, { cast: false });
    leaf(leaves, tip, .55 + random() * .35, .14 + random() * .09, angle, .45 + random() * .7);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(leaves.vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(leaves.colors, 3));
  geometry.setIndex(leaves.indices);
  geometry.computeVertexNormals();
  mesh(group, geometry, foliage, 0, 0, 0);
}

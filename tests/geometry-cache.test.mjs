import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boxGeometry, cylinderGeometry } from '../src/scene/geometry-cache.mjs';
test('geometry cache shares equal parameters and isolates radius, size and segment changes',()=>{
 assert.equal(boxGeometry(1,2,3),boxGeometry(1,2,3));assert.notEqual(boxGeometry(1,2,3),boxGeometry(2,2,3));
 assert.equal(boxGeometry(1,2,3,.1),boxGeometry(1,2,3,.1));assert.notEqual(boxGeometry(1,2,3,.1),boxGeometry(1,2,3,.2));
 assert.equal(cylinderGeometry(1,1,2,28),cylinderGeometry(1,1,2,28));assert.notEqual(cylinderGeometry(1,1,2,28),cylinderGeometry(1,1,2,64));
 const shared=boxGeometry(1,2,3), clone=shared.clone();const original=shared.getAttribute('uv').getX(0);clone.getAttribute('uv').setX(0,.123);assert.equal(shared.getAttribute('uv').getX(0),original);
});

test('indexed rounded boxes preserve every triangle, normal and UV seam', () => {
  for (const radius of [.1, .9]) {
    const expected = new RoundedBoxGeometry(1, 2, 3, 3, radius);
    const box = boxGeometry(1, 2, 3, radius);
    assert.ok(box.attributes.position.count < expected.attributes.position.count / 4);
    const expanded = box.toNonIndexed();
    for (const name of ['position', 'normal', 'uv']) {
      assert.deepEqual(expanded.attributes[name].array, expected.attributes[name].array);
    }
  }
});

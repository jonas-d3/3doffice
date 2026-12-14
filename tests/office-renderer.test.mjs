import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Scene, DirectionalLight, PerspectiveCamera, BoxGeometry, Mesh, WebGLRenderTarget } from 'three';
import { officeRenderer } from '../src/scene/office-renderer.mjs';

function setup() {
  const scene = new Scene(), camera = new PerspectiveCamera(50, 1, .1, 100);
  camera.position.z = 8;
  const sun = new DirectionalLight();
  sun.position.z = 10;
  sun.position.y = 0;
  Object.assign(sun.shadow.camera, { left: -10, right: 10 });
  const a = new Mesh(new BoxGeometry()), b = a.clone(), outside = a.clone();
  a.castShadow = b.castShadow = outside.castShadow = true;
  b.position.x = -3;
  outside.position.x = 8;
  scene.add(sun, sun.target, a, b, outside);
  const shadow = sun.shadow;
  const renderer = { render() { shadow.map ??= new WebGLRenderTarget(100, 100); } };
  const render = officeRenderer(renderer, scene, camera, sun);
  render();
  return { render, renderer, shadow, scene, camera, a, b, outside };
}

test('camera movement reuses shadows and offscreen captures require a full refresh', () => {
  const { render, renderer, shadow, camera, outside } = setup();
  camera.position.x = .5;
  renderer.render = () => {
    assert.equal(shadow.autoUpdate, false);
    assert.equal(outside.visible, false);
  };
  render();
  assert.equal(outside.visible, true);
  renderer.render = () => {
    assert.equal(shadow.autoUpdate, true);
    assert.equal(shadow.map.scissorTest, false);
    assert.equal(outside.visible, true);
  };
  render(true);
});

test('moving and removing a caster clears its old footprint and restores render state', () => {
  const { render, renderer, shadow, scene, a, b, outside } = setup();
  a.position.x = 2;
  renderer.render = () => {
    const rect = shadow.map.scissor;
    assert.equal(shadow.map.scissorTest, true);
    assert.ok(rect.x <= 47 && rect.x + rect.z >= 63 && rect.z < 25);
    assert.equal(a.castShadow, true);
    assert.equal(b.castShadow, false);
    assert.equal(outside.visible, false);
  };
  render();
  assert.equal(b.castShadow, true);
  assert.equal(outside.visible, true);
  assert.equal(shadow.map.scissorTest, false);
  scene.remove(a);
  renderer.render = () => {
    assert.equal(shadow.map.scissorTest, true);
    assert.ok(shadow.map.scissor.x > 50);
    throw new Error('test failure');
  };
  assert.throws(render, /test failure/);
  assert.equal(scene.matrixWorldAutoUpdate, true);
  assert.equal(b.castShadow, true);
  assert.equal(outside.visible, true);
  assert.equal(shadow.map.scissorTest, false);
});

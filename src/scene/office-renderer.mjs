import { Box3, Frustum, Matrix4 } from 'three';

// The office has one fixed directional light. Its depth texture persists between
// frames. Redraw both the previous and current footprints of moving casters.
export function officeRenderer(renderer, scene, camera, sun) {
  const shadow = sun.shadow;
  const entries = new Map();
  const dirty = new Box3(), projection = new Matrix4(), frustum = new Frustum();
  const skipped = [], hidden = [];
  let frame = 0;
  // Three normally updates this when allocating the map, after our first visit.
  shadow.camera.updateProjectionMatrix();

  function visit(mesh) {
    if (!mesh.isMesh || !mesh.castShadow) return;
    let entry = entries.get(mesh);
    if (!entry) {
      entry = { matrix: new Matrix4(), world: new Box3(), footprint: new Box3() };
      entries.set(mesh, entry);
    }
    entry.frame = frame;
    const position = mesh.geometry.attributes.position;
    const version = mesh.instanceMatrix?.version;
    const sameShape = entry.position === position && entry.version === position.version;
    if (sameShape &&
        entry.instances === version && entry.count === mesh.count && entry.matrix.equals(mesh.matrixWorld)) return;
    dirty.union(entry.footprint);
    if (!mesh.geometry.boundingBox || (entry.position && !sameShape)) mesh.geometry.computeBoundingBox();
    if (mesh.isInstancedMesh) {
      mesh.computeBoundingBox();
      entry.world.copy(mesh.boundingBox);
    } else {
      entry.world.copy(mesh.geometry.boundingBox);
    }
    entry.position = position;
    entry.version = position.version;
    entry.instances = version;
    entry.count = mesh.count;
    entry.matrix.copy(mesh.matrixWorld);
    entry.world.applyMatrix4(entry.matrix);
    entry.footprint.copy(entry.world).applyMatrix4(shadow.matrix);
    dirty.union(entry.footprint);
  }

  function removeMissing(entry, mesh) {
    if (entry.frame === frame) return;
    dirty.union(entry.footprint);
    entries.delete(mesh);
  }

  function cull(entry, mesh) {
    if (shadow.autoUpdate && dirty.intersectsBox(entry.footprint)) return;
    // Room walls and furniture batches have much tighter boxes than the
    // renderer's spheres. Never hide children, lights or shadow contributors.
    if (!mesh.children.length && mesh.frustumCulled && !frustum.intersectsBox(entry.world)) {
      mesh.visible = false;
      hidden.push(mesh);
    } else if (shadow.autoUpdate) {
      mesh.castShadow = false;
      skipped.push(mesh);
    }
  }

  return function render(otherCameraRendered = false) {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    shadow.updateMatrices(sun);
    dirty.makeEmpty();
    frame++;
    scene.traverseVisible(visit);
    entries.forEach(removeMissing);

    // Offscreen monitors share the sun but use different cutaway walls.
    const map = shadow.map;
    const partial = map && !otherCameraRendered;
    if (partial && !dirty.isEmpty()) {
      // Snap outwards and include a texel for rasterization precision. Every
      // static object overlapping the cleared pixels must cast again too.
      const x = Math.max(0, Math.floor(dirty.min.x * map.width) - 1);
      const y = Math.max(0, Math.floor(dirty.min.y * map.height) - 1);
      const right = Math.min(map.width, Math.ceil(dirty.max.x * map.width) + 1);
      const top = Math.min(map.height, Math.ceil(dirty.max.y * map.height) + 1);
      dirty.min.set(x / map.width, y / map.height, -Infinity);
      dirty.max.set(right / map.width, top / map.height, Infinity);
      map.scissor.set(x, y, Math.max(0, right - x), Math.max(0, top - y));
      map.scissorTest = true;
    }
    if (partial) {
      shadow.autoUpdate = !dirty.isEmpty();
      entries.forEach(cull);
    }
    scene.matrixWorldAutoUpdate = false;
    try {
      renderer.render(scene, camera);
    } finally {
      scene.matrixWorldAutoUpdate = true;
      shadow.autoUpdate = true;
      if (map) map.scissorTest = false;
      for (const mesh of hidden) mesh.visible = true;
      for (const mesh of skipped) mesh.castShadow = true;
      hidden.length = skipped.length = 0;
    }
  };
}

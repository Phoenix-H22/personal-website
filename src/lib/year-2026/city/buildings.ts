import { BoxGeometry, InstancedBufferAttribute, InstancedMesh, Object3D, type Material } from "three";

import type { Block } from "@/lib/year-2026/city/plan";

const HELPER = new Object3D();

function unitBox() {
  const box = new BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  return box;
}

/** Any number of blocks in one draw. The material reads the size and the seed of each. */
export function buildingMesh(blocks: readonly Block[], material: Material): InstancedMesh {
  const geometry = unitBox();
  const mesh = new InstancedMesh(geometry, material, blocks.length);
  const sizes = new Float32Array(blocks.length * 3);
  const seeds = new Float32Array(blocks.length);
  blocks.forEach(({ x, z, width, depth, height, seed, base = 0 }, index) => {
    HELPER.position.set(x, base, z);
    HELPER.scale.set(width, height, depth);
    HELPER.updateMatrix();
    mesh.setMatrixAt(index, HELPER.matrix);
    sizes.set([width, height, depth], index * 3);
    seeds[index] = seed;
  });
  geometry.setAttribute("aSize", new InstancedBufferAttribute(sizes, 3));
  geometry.setAttribute("aSeed", new InstancedBufferAttribute(seeds, 1));
  mesh.frustumCulled = false;
  return mesh;
}

import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { COLLISION_MODEL_URLS } from './collisionModels';
import type { AsteroidData, ObstacleData, FuelOrbData } from './types';

/** Bake collision dimensions into geometry: animation can keep its unit scale. */
export function useSpaceModels(asteroids: AsteroidData[], obstacles: ObstacleData[], fuels: FuelOrbData[]) {
  const { nodes } = useGLTF('/models/space-kit.glb');
  const collisionAssets = useGLTF(COLLISION_MODEL_URLS);
  const collisionTemplates = useMemo(() => collisionAssets.map(({ scene }) => {
    scene.updateMatrixWorld(true);
    let source: THREE.Mesh | undefined;
    scene.traverse(object => { if (object instanceof THREE.Mesh) source = object; });
    if (!source || Array.isArray(source.material)) throw new Error('Expected one textured mesh per collision asset');
    // Bake glTF node transforms, then normalize uniformly to preserve proportions.
    const geometry = source.geometry.clone().applyMatrix4(source.matrixWorld);
    geometry.computeBoundingBox();
    const size = geometry.boundingBox!.getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z, 0.0001);
    geometry.center().scale(1 / longest, 1 / longest, 1 / longest);
    size.divideScalar(longest);
    return { geometry, size, material: source.material as THREE.MeshStandardMaterial };
  }), [collisionAssets]);
  const models = useMemo(() => {
    const fit = (name: string, dimensions: [number, number, number]) => {
      const geometry = (nodes[name] as THREE.Mesh).geometry.clone();
      geometry.computeBoundingBox();
      const size = geometry.boundingBox!.getSize(new THREE.Vector3());
      geometry.center();
      geometry.scale(dimensions[0] / size.x, dimensions[1] / size.y, dimensions[2] / size.z);
      return geometry;
    };
    return {
      asteroids: asteroids.map(a => fit(`Asteroid${a.id % 4}`, [a.scale*1.8,a.scale*1.65,a.scale*1.8])),
      obstacles: obstacles.map(o => {
        const template = collisionTemplates[o.id % collisionTemplates.length];
        const scale = Math.max(...o.size);
        // Gameplay uses these same bounds for ship, player-shot and enemy-shot hits.
        o.size = [template.size.x * scale, template.size.y * scale, template.size.z * scale];
        const material = template.material.clone();
        material.transparent = true;
        return { geometry: template.geometry, material, scale };
      }),
      fuels: fuels.map(f => fit('FuelCell', [f.scale*1.25,f.scale*2,f.scale*1.25])),
      meteor: fit('Asteroid2', [2,2,2]),
    };
  }, [nodes, collisionTemplates, asteroids, obstacles, fuels]);
  useEffect(() => () => {
    [...models.asteroids,...models.fuels,models.meteor].forEach(g => g.dispose());
    models.obstacles.forEach(o => o.material.dispose());
  }, [models]);
  useEffect(() => () => {
    collisionTemplates.forEach(t => t.geometry.dispose());
  }, [collisionTemplates]);
  return models;
}

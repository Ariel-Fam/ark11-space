import { useMemo, useRef } from "react";
import type { MutableRefObject } from "react";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { FlightInput } from "./gamepad";
import { segmentHitsBox, segmentHitsSphere } from "./collision";

import type {
  AsteroidData,
  EnemyDroidData,
  FallingHazardData,
  GameData,
  ObstacleData,
} from "./types";

interface ProjectilesProps {
  shipRef: MutableRefObject<THREE.Group | null>;
  keys: MutableRefObject<FlightInput>;
  gameData: MutableRefObject<GameData>;
  obstaclesRef: MutableRefObject<ObstacleData[]>;
  asteroidsRef: MutableRefObject<AsteroidData[]>;
  fallingHazardsRef: MutableRefObject<FallingHazardData[]>;
  enemyDroidsRef: MutableRefObject<EnemyDroidData[]>;
  onHazardDestroyed: (points?: number) => void;
  onObstacleDestroyed: () => void;
}

const POOL_SIZE = 20;

export function Projectiles({ shipRef, keys, gameData, obstaclesRef, asteroidsRef,
  fallingHazardsRef, enemyDroidsRef, onHazardDestroyed, onObstacleDestroyed }: ProjectilesProps) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const pool = useMemo(() => Array.from({length: POOL_SIZE}, () => ({
    pos: new THREE.Vector3(), previous: new THREE.Vector3(), dir: new THREE.Vector3(), life: 0,
  })), []);
  const transform = useMemo(() => new THREE.Object3D(), []);
  const axis = useMemo(() => new THREE.Vector3(0,0,1), []);
  const cooldown = useRef(0);
  useFrame((_, delta) => {
    if (!mesh.current || !shipRef.current) return;
    if (gameData.current.state !== 'playing') {
      if (gameData.current.state !== 'paused') mesh.current.count = 0;
      return;
    }
    const d = Math.min(delta, .05);
    cooldown.current -= d;
    if ((keys.current.KeyV || keys.current.Space || keys.current.PadFire) && cooldown.current <= 0) {
      const shot = pool.find(p => p.life <= 0);
      if (shot) {
        shot.dir.set(0,0,-1).applyQuaternion(shipRef.current.quaternion);
        shot.pos.copy(shipRef.current.position).addScaledVector(shot.dir, 6);
        shot.life = 1.4; cooldown.current = .12;
      }
    }
    let visible = 0;
    for (const shot of pool) {
      if (shot.life <= 0) continue;
      shot.previous.copy(shot.pos);
      shot.pos.addScaledVector(shot.dir, 320*d); shot.life -= d;
      // Swept segments prevent fast shots tunneling through thin objects.
      let hit = false;
      for (const o of obstaclesRef.current) {
        if (!o.destroyed && segmentHitsBox(shot.previous,shot.pos,o.position,o.size)) {
          o.destroyed=true; o.destructionProgress=0; hit=true;
          onObstacleDestroyed(); onHazardDestroyed(); break;
        }
      }
      if (!hit) for (const a of asteroidsRef.current) {
        if (!a.destroyed && segmentHitsSphere(shot.previous,shot.pos,a.position,a.scale+.8)) {
          a.destroyed=true; a.destructionProgress=0; hit=true; onHazardDestroyed(); break;
        }
      }
      if (!hit) for (const h of fallingHazardsRef.current) {
        if (h.active && !h.destroyed && segmentHitsSphere(shot.previous,shot.pos,h.position,h.scale+.9)) {
          h.destroyed=true; h.destructionProgress=0; hit=true; onHazardDestroyed(); break;
        }
      }
      if (!hit) for (const e of enemyDroidsRef.current) {
        if (!e.destroyed && segmentHitsSphere(shot.previous,shot.pos,e.position,e.size*.85)) {
          e.destroyed=true; e.destructionProgress=0; hit=true; onHazardDestroyed(400); break;
        }
      }
      if (hit) shot.life=0;
      if (shot.life<=0) continue;
      transform.position.copy(shot.pos);
      transform.quaternion.setFromUnitVectors(axis,shot.dir);
      transform.updateMatrix(); mesh.current.setMatrixAt(visible++,transform.matrix);
    }
    mesh.current.count=visible; mesh.current.instanceMatrix.needsUpdate=true;
  });
  return <instancedMesh ref={mesh} args={[undefined,undefined,POOL_SIZE]} frustumCulled={false}>
    <boxGeometry args={[.3,.3,5]} /><meshBasicMaterial color="#b4f7ff" toneMapped={false} />
  </instancedMesh>;
}

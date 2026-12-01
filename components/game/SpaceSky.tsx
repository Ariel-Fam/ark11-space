import { useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import * as THREE from 'three';

export function SpaceSky({ count }: { count: number }) {
  const texture = useLoader(RGBELoader, '/space.hdr');
  texture.mapping = THREE.EquirectangularReflectionMapping;
  const group = useRef<THREE.Group>(null);
  const stars = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = ['#781c40', '#b63251', '#843fce', '#bb7aff', '#c5dfff'].map(c => new THREE.Color(c));
    let seed = 811;
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < count; i++) {
      const y = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const r = 850 + random() * 200;
      const ring = Math.sqrt(1 - y * y);
      positions.set([Math.cos(angle) * ring * r, y * r, Math.sin(angle) * ring * r], i * 3);
      palette[i % palette.length].toArray(colors, i * 3);
    }
    return { positions, colors };
  }, [count]);
  useFrame(({ camera }) => { group.current?.position.copy(camera.position); });
  return <>
    <primitive attach="background" object={texture} />
    <primitive attach="environment" object={texture} />
    <group ref={group}>
      <points frustumCulled={false} renderOrder={-1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars.positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[stars.colors, 3]} />
        </bufferGeometry>
        <shaderMaterial transparent depthWrite={false} fog={false} vertexColors uniforms={{}}
          vertexShader={`varying vec3 tint; void main() { tint=color; vec4 p=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*p; gl_PointSize=3.0+2.0*color.b; }`}
          fragmentShader={`varying vec3 tint; void main() { float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; gl_FragColor=vec4(tint,1.-smoothstep(.2,1.,r)); }`} />
      </points>
    </group>
  </>;
}

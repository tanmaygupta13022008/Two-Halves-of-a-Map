import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { createParchmentHalfTexture, createSoftGlowTexture } from './threeTextures';

function LobbyHalvesMesh({ partnerPresent }: { partnerPresent: boolean }) {
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);
  const threadRef = useRef<THREE.Mesh>(null);
  const progress = useRef(0);

  const leftTex = useMemo(() => createParchmentHalfTexture('left'), []);
  const rightTex = useMemo(() => createParchmentHalfTexture('right'), []);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);

  const threadGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.9, -0.15, 0.1),
        new THREE.Vector3(-0.35, 0.14, 0.2),
        new THREE.Vector3(0.0, 0.0, 0.24),
        new THREE.Vector3(0.35, -0.14, 0.2),
        new THREE.Vector3(0.9, 0.15, 0.1),
      ],
      false,
      'centripetal'
    );
    return new THREE.TubeGeometry(curve, 120, 0.015, 10, false);
  }, []);

  const motes = useMemo(() => {
    const count = 48;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 15.7) * 43758.54;
      const s2 = Math.sin(i * 63.1) * 23421.63;
      const s3 = Math.sin(i * 29.4) * 19482.12;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 7.5;
      arr[i * 3 + 1] = (s2 - Math.floor(s2) - 0.5) * 4.2;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 2.5 - 0.6;
    }
    return arr;
  }, []);

  useEffect(() => {
    return () => {
      leftTex.dispose();
      rightTex.dispose();
      glowTex.dispose();
      threadGeom.dispose();
    };
  }, [leftTex, rightTex, glowTex, threadGeom]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const target = partnerPresent ? 1 : 0;
    progress.current = THREE.MathUtils.lerp(progress.current, target, delta * 2.6);
    const p = progress.current;

    if (leftRef.current && rightRef.current) {
      const offsetX = THREE.MathUtils.lerp(1.42, 0.86, p);
      const tiltY = THREE.MathUtils.lerp(0.28, 0.06, p);
      const bob = Math.sin(t * 0.9) * 0.045;

      leftRef.current.position.set(-offsetX, bob, 0);
      leftRef.current.rotation.set(-0.14, tiltY, 0.02);

      rightRef.current.position.set(offsetX, -bob * 0.8, 0);
      rightRef.current.rotation.set(-0.14, -tiltY, -0.02);
    }

    if (threadRef.current) {
      const mat = threadRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(0.18, 0.95, p);
      threadRef.current.scale.set(THREE.MathUtils.lerp(1.35, 0.95, p), 1, 1);
    }
  });

  return (
    <>
      <ambientLight intensity={0.95} color="#fff3e0" />
      <directionalLight position={[2, 4, 5]} intensity={1.1} color="#ffe8cb" />
      <pointLight position={[0, 0.2, 2.2]} intensity={partnerPresent ? 1.4 : 0.4} color="#e03a52" />

      <group ref={leftRef} position={[-1.42, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.45, 1.82, 0.03]} />
          <meshStandardMaterial map={leftTex} roughness={0.8} />
        </mesh>
      </group>

      <group ref={rightRef} position={[1.42, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.45, 1.82, 0.03]} />
          <meshStandardMaterial
            map={rightTex}
            roughness={0.8}
            transparent
            opacity={partnerPresent ? 1 : 0.42}
          />
        </mesh>
      </group>

      <mesh ref={threadRef} geometry={threadGeom}>
        <meshBasicMaterial color={[2.5, 0.32, 0.48]} toneMapped={false} transparent opacity={0.2} />
      </mesh>

      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[motes, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={glowTex}
          color="#f6dfc0"
          size={0.13}
          transparent
          opacity={0.45}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>

      <EffectComposer>
        <Bloom intensity={0.65} luminanceThreshold={1.0} luminanceSmoothing={0.7} mipmapBlur />
      </EffectComposer>
    </>
  );
}

export default function LobbyMapHalvesCanvas({ partnerPresent }: { partnerPresent: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 4.5], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="h-full w-full"
    >
      <fog attach="fog" args={['#141017', 4.5, 10]} />
      <LobbyHalvesMesh partnerPresent={partnerPresent} />
    </Canvas>
  );
}

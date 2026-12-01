import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { createParchmentHalfTexture, createSoftGlowTexture } from './threeTextures';

interface SplitMapProps {
  joined: boolean;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
}

function FloatingSplitMap({ joined, mouseRef }: SplitMapProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);
  const threadRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const astrolabeRef = useRef<THREE.Mesh>(null);
  const joinProgress = useRef(0);

  const leftTex = useMemo(() => createParchmentHalfTexture('left'), []);
  const rightTex = useMemo(() => createParchmentHalfTexture('right'), []);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);

  // Graceful S-curve thread bridging both map halves
  const threadGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.92, -0.22, 0.14),
        new THREE.Vector3(-0.35, 0.16, 0.24),
        new THREE.Vector3(0.0, 0.02, 0.28),
        new THREE.Vector3(0.35, -0.14, 0.24),
        new THREE.Vector3(0.92, 0.22, 0.14),
      ],
      false,
      'centripetal'
    );
    return new THREE.TubeGeometry(curve, 140, 0.018, 12, false);
  }, []);

  const motes = useMemo(() => {
    const count = 64;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 19.13) * 43758.54;
      const s2 = Math.sin(i * 91.71) * 19283.42;
      const s3 = Math.sin(i * 37.91) * 28471.19;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 8;
      arr[i * 3 + 1] = (s2 - Math.floor(s2) - 0.5) * 5;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 3 - 0.8;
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
    const target = joined ? 1 : 0;
    joinProgress.current = THREE.MathUtils.lerp(joinProgress.current, target, delta * 3.4);
    const p = joinProgress.current;

    if (rootRef.current) {
      const rx = -0.18 - mouseRef.current.y * 0.12 + Math.sin(t * 0.45) * 0.03;
      const ry = mouseRef.current.x * 0.2 + Math.cos(t * 0.35) * 0.04;
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, rx, delta * 3);
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, ry, delta * 3);
      rootRef.current.position.y = Math.sin(t * 0.8) * 0.05;
    }

    if (leftRef.current && rightRef.current) {
      // Drift apart (-1.28 / +1.28) vs snap together (-0.82 / +0.82)
      const xOffset = THREE.MathUtils.lerp(1.26, 0.82, p);
      const tilt = THREE.MathUtils.lerp(0.24, 0.04, p);
      const zLift = THREE.MathUtils.lerp(-0.14, 0.02, p);

      leftRef.current.position.x = -xOffset;
      leftRef.current.position.z = zLift;
      leftRef.current.rotation.y = tilt;

      rightRef.current.position.x = xOffset;
      rightRef.current.position.z = zLift;
      rightRef.current.rotation.y = -tilt;
    }

    if (threadRef.current) {
      const mat = threadRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(0.28, 1.0, p);
      const scaleX = THREE.MathUtils.lerp(1.22, 0.92, p);
      threadRef.current.scale.set(scaleX, 1, 1);
    }

    if (ringRef.current) {
      const ringMat = ringRef.current.material as THREE.MeshBasicMaterial;
      ringMat.opacity = THREE.MathUtils.lerp(0.15, 0.95, p);
      const s = THREE.MathUtils.lerp(0.65, 1.15 + Math.sin(t * 3) * 0.08, p);
      ringRef.current.scale.setScalar(s);
    }

    if (astrolabeRef.current) {
      astrolabeRef.current.rotation.z = t * 0.14;
      astrolabeRef.current.rotation.x = 0.42 + Math.sin(t * 0.3) * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={0.95} color="#fff5e6" />
      <directionalLight position={[3, 4, 5]} intensity={1.1} color="#ffeed6" />
      <pointLight position={[0, 0.4, 2.2]} intensity={1.2} color="#e03a52" distance={6} />

      <group ref={rootRef}>
        {/* Orbiting Astrolabe Ring Behind Map Halves */}
        <mesh ref={astrolabeRef} position={[0, 0, -0.55]}>
          <torusGeometry args={[2.05, 0.01, 12, 96]} />
          <meshBasicMaterial color="#d8be92" transparent opacity={0.25} />
        </mesh>

        {/* Left Parchment Half */}
        <group ref={leftRef} position={[-1.26, 0, -0.14]} rotation={[0, 0.24, 0]}>
          <mesh>
            <boxGeometry args={[1.6, 2.02, 0.035]} />
            <meshStandardMaterial map={leftTex} roughness={0.78} metalness={0.05} />
          </mesh>
          {/* Anchor Pin on Left Half */}
          <mesh position={[0.16, -0.22, 0.04]}>
            <cylinderGeometry args={[0.04, 0.04, 0.05, 16]} />
            <meshBasicMaterial color={[2.2, 0.35, 0.48]} toneMapped={false} />
          </mesh>
        </group>

        {/* Right Parchment Half */}
        <group ref={rightRef} position={[1.26, 0, -0.14]} rotation={[0, -0.24, 0]}>
          <mesh>
            <boxGeometry args={[1.6, 2.02, 0.035]} />
            <meshStandardMaterial map={rightTex} roughness={0.78} metalness={0.05} />
          </mesh>
          {/* Anchor Pin on Right Half */}
          <mesh position={[-0.16, 0.22, 0.04]}>
            <cylinderGeometry args={[0.04, 0.04, 0.05, 16]} />
            <meshBasicMaterial color={[2.2, 0.35, 0.48]} toneMapped={false} />
          </mesh>
        </group>

        {/* Connecting Red Thread */}
        <mesh ref={threadRef} geometry={threadGeom}>
          <meshBasicMaterial color={[2.7, 0.32, 0.48]} toneMapped={false} transparent opacity={0.35} />
        </mesh>

        {/* Central Confluence Ring */}
        <mesh ref={ringRef} position={[0, 0.02, 0.28]}>
          <torusGeometry args={[0.12, 0.014, 16, 48]} />
          <meshBasicMaterial color={[3.0, 0.55, 0.65]} toneMapped={false} transparent opacity={0.2} />
        </mesh>
      </group>

      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[motes, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={glowTex}
          color="#f6dfc0"
          size={0.14}
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>

      <EffectComposer>
        <Bloom intensity={0.7} luminanceThreshold={1.0} luminanceSmoothing={0.7} mipmapBlur />
      </EffectComposer>
    </>
  );
}

export default function HeroMapCanvas({ joined, mouseRef }: SplitMapProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 4.7], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="h-full w-full"
    >
      <fog attach="fog" args={['#141017', 4.5, 11]} />
      <FloatingSplitMap joined={joined} mouseRef={mouseRef} />
    </Canvas>
  );
}

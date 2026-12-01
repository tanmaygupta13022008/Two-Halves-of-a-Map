import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { createSoftGlowTexture } from './threeTextures';

interface GameBackdropProps {
  chapter: number;
  glitchActive: boolean;
}

function Game3DAtmosphere({ chapter, glitchActive }: GameBackdropProps) {
  const ringOuterRef = useRef<THREE.Mesh>(null);
  const ringInnerRef = useRef<THREE.Mesh>(null);
  const threadRef = useRef<THREE.Mesh>(null);
  const motesRef = useRef<THREE.Points>(null);

  const glowTex = useMemo(() => createSoftGlowTexture(), []);

  const threadGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-4.2, -1.6, -0.8),
        new THREE.Vector3(-2.1, 0.9, -0.3),
        new THREE.Vector3(0.0, -0.2, 0.1),
        new THREE.Vector3(2.1, 0.85, -0.3),
        new THREE.Vector3(4.2, -1.5, -0.8),
      ],
      false,
      'centripetal'
    );
    return new THREE.TubeGeometry(curve, 160, 0.014, 10, false);
  }, []);

  const motes = useMemo(() => {
    const count = 75;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 14.31) * 43758.54;
      const s2 = Math.sin(i * 71.19) * 28471.13;
      const s3 = Math.sin(i * 39.87) * 19482.77;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 9.0;
      arr[i * 3 + 1] = (s2 - Math.floor(s2) - 0.5) * 6.0;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 3.5 - 1.2;
    }
    return arr;
  }, []);

  useEffect(() => {
    return () => {
      glowTex.dispose();
      threadGeom.dispose();
    };
  }, [glowTex, threadGeom]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const speed = glitchActive ? 6.5 : 0.18;

    if (ringOuterRef.current) {
      ringOuterRef.current.rotation.z += delta * speed;
      ringOuterRef.current.rotation.x = Math.sin(t * 0.35) * 0.18 + 0.45;
    }
    if (ringInnerRef.current) {
      ringInnerRef.current.rotation.z -= delta * speed * 1.4;
      ringInnerRef.current.rotation.y = Math.cos(t * 0.3) * 0.22;
    }
    if (threadRef.current) {
      const mat = threadRef.current.material as THREE.MeshBasicMaterial;
      const baseOpacity = 0.28 + chapter * 0.18;
      mat.opacity = glitchActive ? 0.95 : baseOpacity + Math.sin(t * 2.0) * 0.08;
    }
    if (motesRef.current) {
      motesRef.current.rotation.y = t * 0.03;
    }
  });

  const intensity = 1.4 + chapter * 0.45;

  return (
    <>
      <ambientLight intensity={0.45} />

      {/* Rotating 3D Astrolabe Compass Rings */}
      <mesh ref={ringOuterRef} position={[0, 0, -1.3]}>
        <torusGeometry args={[2.35, 0.012, 12, 96]} />
        <meshBasicMaterial color="#d8be92" transparent opacity={0.22} />
      </mesh>
      <mesh ref={ringInnerRef} position={[0, 0, -1.1]}>
        <torusGeometry args={[1.75, 0.009, 12, 80]} />
        <meshBasicMaterial color="#e03a52" transparent opacity={0.28} />
      </mesh>

      {/* Luminous Red Thread Filament */}
      <mesh ref={threadRef} geometry={threadGeom}>
        <meshBasicMaterial color={[intensity, 0.3, 0.46]} toneMapped={false} transparent opacity={0.45} />
      </mesh>

      {/* Drifting Candlelight Motes */}
      <points ref={motesRef}>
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
        <Bloom intensity={0.65} luminanceThreshold={1.0} luminanceSmoothing={0.7} mipmapBlur />
      </EffectComposer>
    </>
  );
}

export default function GameMap3DCanvas(props: GameBackdropProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 4.8], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="h-full w-full"
    >
      <fog attach="fog" args={['#141017', 4.0, 10.5]} />
      <Game3DAtmosphere {...props} />
    </Canvas>
  );
}

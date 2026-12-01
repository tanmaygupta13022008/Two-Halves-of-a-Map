import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { createParchmentHalfTexture, createSoftGlowTexture } from './threeTextures';

function AuthSilkAndMaps({ mouseRef }: { mouseRef: React.MutableRefObject<{ x: number; y: number }> }) {
  const groupRef = useRef<THREE.Group>(null);
  const leftHalfRef = useRef<THREE.Mesh>(null);
  const rightHalfRef = useRef<THREE.Mesh>(null);
  const astrolabeOuterRef = useRef<THREE.Mesh>(null);
  const astrolabeInnerRef = useRef<THREE.Mesh>(null);
  const knotRef = useRef<THREE.Mesh>(null);

  const leftTex = useMemo(() => createParchmentHalfTexture('left'), []);
  const rightTex = useMemo(() => createParchmentHalfTexture('right'), []);

  const threadGeometries = useMemo(() => {
    const curves = [
      // Primary silk strand weaving between both map halves
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-4.2, -1.1, -0.9),
          new THREE.Vector3(-1.35, 0.35, 0.45),
          new THREE.Vector3(-0.35, -0.18, 0.72),
          new THREE.Vector3(0.42, 0.28, 0.7),
          new THREE.Vector3(1.35, -0.32, 0.45),
          new THREE.Vector3(4.2, 1.0, -0.9),
        ],
        false,
        'centripetal'
      ),
      // Secondary companion filament
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-4.0, 0.9, -0.8),
          new THREE.Vector3(-1.5, -0.45, 0.35),
          new THREE.Vector3(-0.1, 0.32, 0.58),
          new THREE.Vector3(1.5, -0.38, 0.35),
          new THREE.Vector3(4.0, -0.9, -0.85),
        ],
        false,
        'centripetal'
      ),
    ];

    return curves.map((curve, idx) => ({
      geometry: new THREE.TubeGeometry(curve, 180, idx === 0 ? 0.015 : 0.0085, 12, false),
      color: idx === 0 ? new THREE.Color(2.4, 0.32, 0.48) : new THREE.Color(1.45, 0.22, 0.34),
      opacity: idx === 0 ? 0.95 : 0.58,
    }));
  }, []);

  useEffect(() => {
    return () => {
      leftTex.dispose();
      rightTex.dispose();
      threadGeometries.forEach((item) => item.geometry.dispose());
    };
  }, [leftTex, rightTex, threadGeometries]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      const targetRotY = mouseRef.current.x * 0.2 + Math.sin(t * 0.22) * 0.07;
      const targetRotX = -mouseRef.current.y * 0.14 + Math.cos(t * 0.18) * 0.05;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, delta * 2.4);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, delta * 2.4);
      groupRef.current.position.y = Math.sin(t * 0.45) * 0.08;
    }

    if (leftHalfRef.current && rightHalfRef.current) {
      leftHalfRef.current.position.y = Math.sin(t * 0.65) * 0.07;
      leftHalfRef.current.rotation.y = 0.26 + Math.sin(t * 0.35) * 0.05;

      rightHalfRef.current.position.y = -Math.sin(t * 0.65) * 0.07;
      rightHalfRef.current.rotation.y = -0.26 - Math.sin(t * 0.35) * 0.05;
    }

    if (astrolabeOuterRef.current && astrolabeInnerRef.current) {
      astrolabeOuterRef.current.rotation.z = t * 0.12;
      astrolabeInnerRef.current.rotation.z = -t * 0.18;
    }

    if (knotRef.current) {
      knotRef.current.scale.setScalar(1 + Math.sin(t * 2.2) * 0.12);
    }
  });

  return (
    <group ref={groupRef}>
      <ambientLight intensity={0.95} color="#fff4e2" />
      <directionalLight position={[2, 4, 5]} intensity={1.1} color="#ffe8cb" />
      <pointLight position={[0, 0.2, 2.5]} intensity={1.3} color="#e03a52" />

      {/* Rotating 3D Astrolabe Compass Rings */}
      <mesh ref={astrolabeOuterRef} position={[0, 0, -0.95]} rotation={[0.35, 0, 0]}>
        <torusGeometry args={[2.15, 0.011, 12, 96]} />
        <meshBasicMaterial color="#d8be92" transparent opacity={0.28} />
      </mesh>
      <mesh ref={astrolabeInnerRef} position={[0, 0, -0.75]} rotation={[-0.25, 0.2, 0]}>
        <torusGeometry args={[1.55, 0.008, 12, 80]} />
        <meshBasicMaterial color="#e03a52" transparent opacity={0.32} />
      </mesh>

      {/* Left & Right Floating Parchment Map Halves */}
      <mesh ref={leftHalfRef} position={[-1.18, 0, -0.1]} rotation={[-0.1, 0.26, 0.04]}>
        <boxGeometry args={[1.38, 1.74, 0.03]} />
        <meshStandardMaterial map={leftTex} roughness={0.8} transparent opacity={0.92} />
      </mesh>

      <mesh ref={rightHalfRef} position={[1.18, 0, -0.1]} rotation={[-0.1, -0.26, -0.04]}>
        <boxGeometry args={[1.38, 1.74, 0.03]} />
        <meshStandardMaterial map={rightTex} roughness={0.8} transparent opacity={0.92} />
      </mesh>

      {/* Weaving Red Silk Threads */}
      {threadGeometries.map((item, idx) => (
        <mesh key={idx} geometry={item.geometry}>
          <meshBasicMaterial
            color={item.color}
            toneMapped={false}
            transparent
            opacity={item.opacity}
          />
        </mesh>
      ))}

      {/* Central Confluence Ring */}
      <mesh ref={knotRef} position={[0.04, 0.05, 0.68]} rotation={[0.25, 0.15, 0]}>
        <torusGeometry args={[0.1, 0.012, 16, 48]} />
        <meshBasicMaterial color={[2.8, 0.55, 0.68]} toneMapped={false} />
      </mesh>
    </group>
  );
}

function CandlelightMotes() {
  const pointsRef = useRef<THREE.Points>(null);
  const spriteTexture = useMemo(() => createSoftGlowTexture(), []);

  const positions = useMemo(() => {
    const count = 85;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 24634.6345;
      const s3 = Math.sin(i * 45.164) * 19384.2134;
      arr[i * 3] = (s1 - Math.floor(s1) - 0.5) * 9.5;
      arr[i * 3 + 1] = (s2 - Math.floor(s2) - 0.5) * 5.8;
      arr[i * 3 + 2] = (s3 - Math.floor(s3) - 0.5) * 4.5 - 1.2;
    }
    return arr;
  }, []);

  useEffect(() => {
    return () => {
      spriteTexture.dispose();
    };
  }, [spriteTexture]);

  useFrame((state) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.02;
    pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.08;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={spriteTexture}
        color="#f6dfc0"
        size={0.14}
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

export default function RedThreadCanvas({
  mouseRef,
}: {
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
}) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 5.1], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="h-full w-full"
    >
      <fog attach="fog" args={['#120f14', 4.4, 11.2]} />
      <AuthSilkAndMaps mouseRef={mouseRef} />
      <CandlelightMotes />
      <EffectComposer>
        <Bloom intensity={0.75} luminanceThreshold={1.0} luminanceSmoothing={0.65} mipmapBlur />
      </EffectComposer>
    </Canvas>
  );
}

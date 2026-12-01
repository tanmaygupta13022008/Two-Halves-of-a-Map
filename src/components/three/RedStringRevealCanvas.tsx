import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import gsap from 'gsap';
import * as THREE from 'three';
import { createParchmentHalfTexture, createSoftGlowTexture } from './threeTextures';

interface RevealCanvasProps {
  trustScore: number;
  onTimelineComplete?: () => void;
}

function RevealTimelineRig({ trustScore, onTimelineComplete }: RevealCanvasProps) {
  const { camera } = useThree();
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);
  const threadLeftRef = useRef<THREE.Mesh>(null);
  const threadRightRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const burstRef = useRef<THREE.Points>(null);

  const animState = useRef({
    halvesSnap: 0,
    threadDraw: 0,
    burst: 0,
  });

  const leftTex = useMemo(() => createParchmentHalfTexture('left'), []);
  const rightTex = useMemo(() => createParchmentHalfTexture('right'), []);
  const glowTex = useMemo(() => createSoftGlowTexture(), []);

  // Two curves converging at the central meeting point (0, 0, 0.16)
  const { leftGeom, rightGeom } = useMemo(() => {
    const cLeft = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-1.25, -0.45, 0.08),
        new THREE.Vector3(-0.7, 0.25, 0.14),
        new THREE.Vector3(-0.25, -0.08, 0.18),
        new THREE.Vector3(0, 0, 0.18),
      ],
      false,
      'centripetal'
    );
    const cRight = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(1.25, 0.42, 0.08),
        new THREE.Vector3(0.7, -0.22, 0.14),
        new THREE.Vector3(0.25, 0.08, 0.18),
        new THREE.Vector3(0, 0, 0.18),
      ],
      false,
      'centripetal'
    );
    return {
      leftGeom: new THREE.TubeGeometry(cLeft, 140, 0.02, 10, false),
      rightGeom: new THREE.TubeGeometry(cRight, 140, 0.02, 10, false),
    };
  }, []);

  const burstPositions = useMemo(() => {
    const count = 80;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 0.25 + ((i * 17) % 10) * 0.14;
      arr[i * 3] = Math.cos(angle) * radius;
      arr[i * 3 + 1] = Math.sin(angle) * radius;
      arr[i * 3 + 2] = 0.22 + (((i * 7) % 5) - 2) * 0.08;
    }
    return arr;
  }, []);

  useEffect(() => {
    // GSAP Timeline Sequence (Section 9)
    const tl = gsap.timeline({
      onComplete: () => {
        onTimelineComplete?.();
      },
    });

    camera.position.set(0, 0, 3.8);

    tl.to(camera.position, {
      z: 5.1,
      duration: 1.1,
      ease: 'power2.out',
    })
      .to(
        animState.current,
        {
          halvesSnap: 1,
          duration: 1.4,
          ease: 'power3.inOut',
        },
        0.3
      )
      .to(
        animState.current,
        {
          threadDraw: 1,
          duration: 1.6,
          ease: 'power2.inOut',
        },
        1.2
      )
      .to(
        animState.current,
        {
          burst: 1,
          duration: 1.0,
          ease: 'elastic.out(1, 0.6)',
        },
        2.5
      );

    return () => {
      tl.kill();
    };
  }, [camera, onTimelineComplete]);

  useEffect(() => {
    return () => {
      leftTex.dispose();
      rightTex.dispose();
      glowTex.dispose();
      leftGeom.dispose();
      rightGeom.dispose();
    };
  }, [leftTex, rightTex, glowTex, leftGeom, rightGeom]);

  const intensityMultiplier = 1.6 + (trustScore / 100) * 1.8;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const { halvesSnap, threadDraw, burst } = animState.current;

    if (leftRef.current && rightRef.current) {
      const offsetX = THREE.MathUtils.lerp(1.55, 0.8, halvesSnap);
      const tilt = THREE.MathUtils.lerp(0.32, 0, halvesSnap);
      leftRef.current.position.x = -offsetX;
      leftRef.current.rotation.y = tilt;
      rightRef.current.position.x = offsetX;
      rightRef.current.rotation.y = -tilt;
    }

    // Progressively draw TubeGeometry via setDrawRange
    const totalIndices = leftGeom.index ? leftGeom.index.count : 0;
    const drawCount = Math.floor(totalIndices * threadDraw);
    leftGeom.setDrawRange(0, drawCount);
    rightGeom.setDrawRange(0, drawCount);

    if (ringRef.current) {
      const pulse = burst * (1 + Math.sin(t * 3.5) * 0.12);
      ringRef.current.scale.setScalar(Math.max(0.001, pulse));
    }

    if (burstRef.current) {
      burstRef.current.scale.setScalar(0.2 + burst * 1.15);
      const mat = burstRef.current.material as THREE.PointsMaterial;
      mat.opacity = burst * 0.75;
    }
  });

  return (
    <>
      <ambientLight intensity={0.95} color="#fff3e0" />
      <directionalLight position={[2, 4, 5]} intensity={1.1} color="#ffe8cb" />
      <pointLight position={[0, 0, 2]} intensity={1.6} color="#e03a52" />

      <group rotation={[-0.12, 0, 0]}>
        <group ref={leftRef} position={[-1.55, 0, 0]}>
          <mesh>
            <boxGeometry args={[1.6, 2.02, 0.035]} />
            <meshStandardMaterial map={leftTex} roughness={0.8} />
          </mesh>
        </group>

        <group ref={rightRef} position={[1.55, 0, 0]}>
          <mesh>
            <boxGeometry args={[1.6, 2.02, 0.035]} />
            <meshStandardMaterial map={rightTex} roughness={0.8} />
          </mesh>
        </group>

        <mesh ref={threadLeftRef} geometry={leftGeom}>
          <meshBasicMaterial
            color={[intensityMultiplier, 0.3, 0.45]}
            toneMapped={false}
          />
        </mesh>

        <mesh ref={threadRightRef} geometry={rightGeom}>
          <meshBasicMaterial
            color={[intensityMultiplier, 0.3, 0.45]}
            toneMapped={false}
          />
        </mesh>

        <mesh ref={ringRef} position={[0, 0, 0.2]} scale={0.001}>
          <torusGeometry args={[0.16, 0.016, 16, 48]} />
          <meshBasicMaterial color={[3.1, 0.55, 0.65]} toneMapped={false} />
        </mesh>

        <points ref={burstRef} scale={0.2}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[burstPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial
            map={glowTex}
            color="#ffd7be"
            size={0.18}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            sizeAttenuation
          />
        </points>
      </group>

      <EffectComposer>
        <Bloom intensity={0.85} luminanceThreshold={1.0} luminanceSmoothing={0.65} mipmapBlur />
      </EffectComposer>
    </>
  );
}

export default function RedStringRevealCanvas(props: RevealCanvasProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 3.8], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="h-full w-full"
    >
      <fog attach="fog" args={['#120f14', 4.5, 11]} />
      <RevealTimelineRig {...props} />
    </Canvas>
  );
}

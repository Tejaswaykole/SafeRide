import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, Line, useGLTF } from '@react-three/drei';
import type { MotionValue } from 'framer-motion';
import { SAFERIDE_SENSORS, type SensorComponentSpec } from '../data/experienceStages';
import { FEATURE_FLAGS } from '../config/features';

interface SafeRideVehicle3DProps {
  scrollProgress: MotionValue<number>;
  reducedMotion: boolean;
  infotainmentEnabled: boolean;
  isMobile: boolean;
  speedKmh: number;
  activeSensorId: SensorComponentSpec['id'];
  onSelectSensor?: (sensor: SensorComponentSpec) => void;
}

const DRACO_PATH = '/draco/gltf/';
const MODEL_PATH = '/models/ferrari.glb';

useGLTF.preload(MODEL_PATH, DRACO_PATH);

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function seg(p: number, start: number, end: number): number {
  if (end <= start) return 1;
  const t = clamp01((p - start) / (end - start));
  return t * t * (3 - 2 * t);
}

function lerpVec3(
  out: THREE.Vector3,
  a: [number, number, number],
  b: [number, number, number],
  t: number,
) {
  out.set(
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  );
}

interface CameraKeyframe {
  at: number;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  { at: 0.0, pos: [-2.85, 1.32, -3.45], target: [0.0, 0.52, 0.0] },
  { at: 0.12, pos: [-3.65, 1.05, -0.30], target: [0.0, 0.52, 0.08] },
  { at: 0.26, pos: [-2.65, 1.58, -2.70], target: [0.0, 0.58, 0.0] },
  { at: 0.40, pos: [2.55, 1.28, -2.55], target: [0.0, 0.58, -0.05] },
  { at: 0.48, pos: [-0.04, 1.04, 0.14], target: [0.04, 0.935, -0.52] },
  { at: 0.57, pos: [-0.346, 0.90, 0.04], target: [-0.346, 0.80, -0.346] },
  { at: 0.655, pos: [0.58, 1.05, 0.28], target: [0.0, 0.64, -0.18] },
  { at: 0.705, pos: [0.68, 1.08, 0.08], target: [0.24, 0.86, -0.46] },
  { at: 0.755, pos: [-0.72, 1.52, 0.25], target: [0.0, 1.14, -0.28] },
  { at: 0.805, pos: [-0.48, 1.12, 0.12], target: [0.0, 0.74, -0.50] },
  { at: 0.86, pos: [-2.95, 1.38, -2.95], target: [0.0, 0.56, 0.0] },
  { at: 1.0, pos: [-3.05, 1.28, -3.05], target: [0.0, 0.54, 0.0] },
];

function CameraRig({
  scrollProgress,
  reducedMotion,
}: {
  scrollProgress: MotionValue<number>;
  reducedMotion: boolean;
}) {
  const { camera } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const currentTarget = useMemo(() => new THREE.Vector3(0, 0.52, 0), []);

  useFrame((state, delta) => {
    const p = reducedMotion ? 0.38 : scrollProgress.get();

    let k0 = CAMERA_KEYFRAMES[0];
    let k1 = CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1];
    for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
      if (p >= CAMERA_KEYFRAMES[i].at && p <= CAMERA_KEYFRAMES[i + 1].at) {
        k0 = CAMERA_KEYFRAMES[i];
        k1 = CAMERA_KEYFRAMES[i + 1];
        break;
      }
    }

    const span = k1.at - k0.at;
    const localT = span > 0 ? clamp01((p - k0.at) / span) : 0;
    const eased = localT * localT * (3 - 2 * localT);

    lerpVec3(desiredPos, k0.pos, k1.pos, eased);
    lerpVec3(desiredTarget, k0.target, k1.target, eased);

    // Subtle final idle cinematic camera breathing (0.85 -> 1.0)
    if (!reducedMotion && p >= 0.85) {
      const idleFactor = seg(p, 0.85, 0.92);
      desiredPos.x += Math.sin(state.clock.elapsedTime * 0.45) * 0.14 * idleFactor;
      desiredPos.y += Math.cos(state.clock.elapsedTime * 0.35) * 0.04 * idleFactor;
    }

    const damp = 1 - Math.exp(-14 * Math.min(delta, 0.05));
    camera.position.lerp(desiredPos, damp);
    currentTarget.lerp(desiredTarget, damp);
    camera.lookAt(currentTarget);
  });

  return null;
}

function MovingStudioLighting({ reducedMotion }: { reducedMotion: boolean }) {
  const keyLightRef = useRef<THREE.DirectionalLight>(null);

  useFrame((state) => {
    if (!keyLightRef.current || reducedMotion) return;
    const t = state.clock.elapsedTime * 0.35;
    keyLightRef.current.position.x = -5 + Math.sin(t) * 1.4;
    keyLightRef.current.position.z = -5.5 + Math.cos(t) * 1.1;
  });

  return (
    <directionalLight
      ref={keyLightRef}
      position={[-5, 7.5, -5.5]}
      intensity={1.95}
      color="#ffffff"
      castShadow
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
    />
  );
}

function MovingRoadMarkings({
  scrollProgress,
  reducedMotion,
  speedKmh,
}: {
  scrollProgress: MotionValue<number>;
  reducedMotion: boolean;
  speedKmh: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const offsetRef = useRef(0);
  const dashes = useMemo(() => [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2], []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const p = reducedMotion ? 1 : scrollProgress.get();
    const active = seg(p, 0.8, 0.86);
    groupRef.current.visible = active > 0.02;
    if (!reducedMotion && active > 0.02 && speedKmh > 0) {
      offsetRef.current = (offsetRef.current + delta * (speedKmh / 24)) % 1.4;
      groupRef.current.position.z = offsetRef.current;
    }
  });

  return (
    <group ref={groupRef}>
      {dashes.map((z, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, z]}>
          <planeGeometry args={[0.08, 0.65]} />
          <meshBasicMaterial color="#087d80" transparent opacity={0.42} />
        </mesh>
      ))}
    </group>
  );
}

function SensorLabelSprite({
  text,
  isFocused,
}: {
  text: string;
  isFocused: boolean;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 340;
    canvas.height = 56;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(226, 239, 240, 0.96)';
      ctx.strokeStyle = '#087d80';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(4, 4, 332, 48, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#062f3d';
      ctx.font = 'bold 19px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 170, 29);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [text]);

  useEffect(() => {
    return () => texture.dispose();
  }, [texture]);

  return (
    <sprite visible={isFocused} position={[0, 0.14, 0]} scale={[0.82, 0.135, 1]} renderOrder={15}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

function SensorHardwareMesh({
  id,
  isFocused,
}: {
  id: SensorComponentSpec['id'];
  isFocused: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ringRef.current) return;
    ringRef.current.visible = isFocused;
    if (isFocused) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.18;
      ringRef.current.scale.setScalar(s);
    }
  });

  return (
    <group>
      {id === 'mq3' && (
        <group>
          <mesh>
            <cylinderGeometry args={[0.024, 0.024, 0.028, 24]} />
            <meshStandardMaterial color="#e85a1b" roughness={0.38} metalness={0.15} />
          </mesh>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.004, 24]} />
            <meshStandardMaterial color="#b9cdd2" roughness={0.35} metalness={0.85} />
          </mesh>
        </group>
      )}
      {id === 'mpu6050' && (
        <group scale={1.55}>
          <mesh>
            <boxGeometry args={[0.056, 0.01, 0.044]} />
            <meshStandardMaterial color="#155da0" roughness={0.35} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.008, 0]}>
            <boxGeometry args={[0.022, 0.008, 0.022]} />
            <meshStandardMaterial color="#10181c" roughness={0.3} metalness={0.35} />
          </mesh>
          <mesh position={[0.02, 0.007, 0.015]}>
            <sphereGeometry args={[0.004, 12, 12]} />
            <meshBasicMaterial color="#4ad0d2" />
          </mesh>
        </group>
      )}
      {id === 'dht11' && (
        <group scale={1.55}>
          <mesh position={[0, 0.012, 0]}>
            <boxGeometry args={[0.042, 0.048, 0.024]} />
            <meshStandardMaterial color="#2393c7" roughness={0.38} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.014, 0.013]}>
            <boxGeometry args={[0.028, 0.028, 0.003]} />
            <meshStandardMaterial color="#0b3e54" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.018, 0]}>
            <boxGeometry args={[0.032, 0.014, 0.01]} />
            <meshStandardMaterial color="#b9cdd2" roughness={0.25} metalness={0.85} />
          </mesh>
        </group>
      )}
      {id === 'neo6m' && (
        <group scale={1.6}>
          <mesh>
            <boxGeometry args={[0.06, 0.01, 0.06]} />
            <meshStandardMaterial color="#155da0" roughness={0.35} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.012, 0]}>
            <boxGeometry args={[0.042, 0.014, 0.042]} />
            <meshStandardMaterial color="#d9cfb8" roughness={0.45} metalness={0.15} />
          </mesh>
          <mesh position={[0, 0.021, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.004, 16]} />
            <meshStandardMaterial color="#c8b470" roughness={0.2} metalness={0.9} />
          </mesh>
        </group>
      )}
      {id === 'esp32' && (
        <group scale={1.6}>
          <mesh>
            <boxGeometry args={[0.075, 0.014, 0.052]} />
            <meshStandardMaterial color="#062f3d" roughness={0.32} metalness={0.65} />
          </mesh>
          <mesh position={[0, 0.012, 0]}>
            <boxGeometry args={[0.048, 0.01, 0.036]} />
            <meshStandardMaterial color="#b9cdd2" roughness={0.22} metalness={0.88} />
          </mesh>
          <mesh position={[0.028, 0.01, 0.018]}>
            <sphereGeometry args={[0.0045, 12, 12]} />
            <meshBasicMaterial color="#16865f" />
          </mesh>
        </group>
      )}

      {/* Subtle Pulsing Focus Ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} renderOrder={14}>
        <ringGeometry args={[0.055, 0.078, 32]} />
        <meshBasicMaterial color="#4ad0d2" transparent opacity={0.92} side={THREE.DoubleSide} depthTest={false} />
      </mesh>
    </group>
  );
}

function DataPulse({
  from,
  to,
  speed = 0.8,
  offset = 0,
  color = '#4ad0d2',
}: {
  from: [number, number, number];
  to: [number, number, number];
  speed?: number;
  offset?: number;
  color?: string;
}) {
  const dotRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!dotRef.current) return;
    const t = (state.clock.elapsedTime * speed + offset) % 1;
    dotRef.current.position.set(
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t,
      from[2] + (to[2] - from[2]) * t,
    );
  });

  return (
    <>
      <Line points={[from, to]} color="#087d80" lineWidth={1.6} transparent opacity={0.72} />
      <mesh ref={dotRef}>
        <sphereGeometry args={[0.022, 12, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </>
  );
}

function SafeRideVehicleModel({
  scrollProgress,
  reducedMotion,
  infotainmentEnabled,
  speedKmh,
  activeSensorId,
  onSelectSensor,
}: {
  scrollProgress: MotionValue<number>;
  reducedMotion: boolean;
  infotainmentEnabled: boolean;
  speedKmh: number;
  activeSensorId: SensorComponentSpec['id'];
  onSelectSensor?: (sensor: SensorComponentSpec) => void;
}) {
  const gltf = useGLTF(MODEL_PATH, DRACO_PATH);
  const rootScene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const partMap = useMemo(() => {
    const map = new Map<string, { obj: THREE.Object3D; basePos: THREE.Vector3 }>();
    rootScene.traverse((child) => {
      if (child.name) {
        map.set(child.name, {
          obj: child,
          basePos: child.position.clone(),
        });
      }
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.name === 'Body_Color') {
          mesh.material = new THREE.MeshPhysicalMaterial({
            name: 'SafeRide_Body',
            color: new THREE.Color('#2c7482'),
            metalness: 0.7,
            roughness: 0.16,
            clearcoat: 1.0,
            clearcoatRoughness: 0.08,
            envMapIntensity: 1.45,
          });
        } else if (mat && mat.name === 'Glass_Gray') {
          mesh.material = new THREE.MeshPhysicalMaterial({
            name: 'SafeRide_Glass',
            color: new THREE.Color('#1a3d49'),
            metalness: 0.1,
            roughness: 0.05,
            transparent: true,
            opacity: 0.5,
            clearcoat: 1.0,
          });
        }
      }
    });
    return map;
  }, [rootScene]);

  const mq3HairlineRef = useRef<THREE.Mesh>(null);
  const infoMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const sensorGroupRef = useRef<THREE.Group>(null);
  const chassisPlateRef = useRef<THREE.Mesh>(null);

  const infoTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#062f3d';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#087d80';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 492, 236);

      ctx.fillStyle = '#6ad0d2';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('SAFERIDE CABIN MONITOR', 28, 46);

      ctx.fillStyle = '#8bb8be';
      ctx.font = '14px monospace';
      ctx.fillText('EXPERIMENTAL CONCEPT INTERFACE', 28, 70);

      ctx.fillStyle = '#0b3e4f';
      ctx.fillRect(28, 92, 215, 92);
      ctx.fillStyle = '#8bb8be';
      ctx.font = '13px sans-serif';
      ctx.fillText('VEHICLE SAFETY', 44, 120);
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('SAFE • READY', 44, 158);

      ctx.fillStyle = '#0b3e4f';
      ctx.fillRect(268, 92, 215, 92);
      ctx.fillStyle = '#8bb8be';
      ctx.font = '13px sans-serif';
      ctx.fillText('CABIN AIR (MQ-3)', 284, 120);
      ctx.fillStyle = '#e2eff0';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('CLEAR', 284, 158);

      ctx.fillStyle = '#093544';
      ctx.fillRect(28, 198, 455, 34);
      ctx.fillStyle = '#b9d3d7';
      ctx.font = '14px monospace';
      ctx.fillText('GPS: LOCKED  |  ON-BOARD CHIP: ACTIVE', 44, 220);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  const mq3MeshTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#8b999e';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#3f4d52';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 128; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 128);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(128, i);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      infoTexture.dispose();
      mq3MeshTexture.dispose();
    };
  }, [infoTexture, mq3MeshTexture]);

  useFrame((state, delta) => {
    const p = reducedMotion ? 1 : scrollProgress.get();

    const liftIn = seg(p, 0.63, 0.67);
    const liftOut = seg(p, 0.82, 0.86);
    const cutawayLiftY = liftIn * (1 - liftOut) * 0.88;

    const animatePart = (
      name: string,
      start: number,
      end: number,
      offset: [number, number, number],
      scaleFrom = 0.88,
      extraLiftY = 0,
    ) => {
      const entry = partMap.get(name);
      if (!entry) return;
      const t = seg(p, start, end);
      entry.obj.visible = t > 0.01;
      entry.obj.position.set(
        entry.basePos.x + (1 - t) * offset[0],
        entry.basePos.y + (1 - t) * offset[1] + extraLiftY,
        entry.basePos.z + (1 - t) * offset[2],
      );
      entry.obj.scale.setScalar(scaleFrom + (1 - scaleFrom) * t);
    };

    if (chassisPlateRef.current) {
      const tCh = seg(p, 0.0, 0.09);
      chassisPlateRef.current.scale.setScalar(0.75 + 0.25 * tCh);
    }
    animatePart('metal', 0.0, 0.09, [0, -0.55, 0], 0.9);
    animatePart('plastic_gray', 0.01, 0.09, [0, -0.5, 0], 0.9);
    animatePart('carbon fibre', 0.02, 0.1, [0, -0.45, 0], 0.9);
    animatePart('brakes', 0.03, 0.11, [0, -0.4, 0], 0.9);

    animatePart('wheel_fl', 0.09, 0.16, [-1.1, 0, 0], 0.85);
    animatePart('wheel_fr', 0.09, 0.16, [1.1, 0, 0], 0.85);
    animatePart('wheel_rl', 0.11, 0.18, [-1.1, 0, 0], 0.85);
    animatePart('wheel_rr', 0.11, 0.18, [1.1, 0, 0], 0.85);

    // Subtle wheel rotation synchronized with road speed during driving/timeline/dashboard
    if (!reducedMotion && p >= 0.80 && speedKmh > 0) {
      const rotDelta = delta * (speedKmh / 12);
      for (const wName of ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) {
        const w = partMap.get(wName);
        if (w) w.obj.rotation.x -= rotDelta;
      }
    }

    animatePart('carpet', 0.18, 0.24, [0, 0.75, 0], 0.92);
    animatePart('interior_dark', 0.19, 0.25, [0, 0.85, 0], 0.92);
    animatePart('interior_light', 0.2, 0.26, [0, 0.9, 0], 0.92);
    animatePart('leather', 0.2, 0.26, [0, 0.95, 0], 0.92);
    animatePart('steering_wheel', 0.21, 0.27, [0, 0.4, 0.3], 0.88);

    animatePart('body', 0.26, 0.34, [0, 1.35, 0], 0.94, cutawayLiftY);
    animatePart('trim', 0.27, 0.35, [0, 1.2, 0], 0.94, cutawayLiftY);
    animatePart('carbon_fibre_trim', 0.28, 0.35, [0, 1.0, 0], 0.94, cutawayLiftY);
    animatePart('blue', 0.29, 0.35, [0, 0.9, 0], 0.95, cutawayLiftY);
    animatePart('yellow_trim', 0.3, 0.36, [0, 0.85, 0], 0.95, cutawayLiftY);

    animatePart('glass', 0.34, 0.41, [0, 1.15, 0], 0.95, cutawayLiftY);
    animatePart('wipers', 0.35, 0.41, [0, 0.6, -0.3], 0.95, cutawayLiftY);
    animatePart('grills', 0.36, 0.42, [0, 0.2, -0.7], 0.92, cutawayLiftY);
    animatePart('chrome', 0.36, 0.42, [0, 0.3, -0.35], 0.95, cutawayLiftY);
    animatePart('lights', 0.37, 0.42, [0, 0.2, -0.6], 0.92, cutawayLiftY);
    animatePart('leds', 0.38, 0.42, [0, 0.18, -0.5], 0.92, cutawayLiftY);
    animatePart('lights_red', 0.38, 0.42, [0, 0.18, 0.6], 0.92, cutawayLiftY);

    // Gradual Headlight & Taillight Illumination once lighting optics lock in
    const lightsGlow = seg(p, 0.38, 0.46);
    const ledsEntry = partMap.get('leds');
    if (ledsEntry && (ledsEntry.obj as THREE.Mesh).isMesh) {
      const mat = (ledsEntry.obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.emissive = new THREE.Color('#d9f9fa');
        mat.emissiveIntensity = lightsGlow * 1.4;
      }
    }

    if (infoMatRef.current) {
      const infoOn = infotainmentEnabled ? seg(p, 0.43, 0.5) : 0;
      infoMatRef.current.emissiveIntensity = infoOn * 1.15;
    }

    if (mq3HairlineRef.current) {
      const mq3Active = seg(p, 0.52, 0.56) * (1 - seg(p, 0.83, 0.86));
      mq3HairlineRef.current.visible = mq3Active > 0.02;
      const mat = mq3HairlineRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.55 + Math.sin(state.clock.elapsedTime * 3.0) * 0.35;
    }

    if (sensorGroupRef.current) {
      const sensorsOn = seg(p, 0.63, 0.66) * (1 - seg(p, 0.86, 0.9));
      sensorGroupRef.current.visible = sensorsOn > 0.02;
    }
  });

  const chipPos: [number, number, number] = [0.0, 0.74, -0.50];
  const cloudPos: [number, number, number] = [0.0, 1.55, -0.50];

  return (
    <group>
      <mesh ref={chassisPlateRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <ringGeometry args={[2.35, 2.42, 72]} />
        <meshStandardMaterial color="#087d80" transparent opacity={0.42} roughness={0.4} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]} receiveShadow>
        <circleGeometry args={[2.35, 72]} />
        <meshStandardMaterial color="#bdd3d7" roughness={0.62} metalness={0.14} />
      </mesh>

      <MovingRoadMarkings
        scrollProgress={scrollProgress}
        reducedMotion={reducedMotion}
        speedKmh={speedKmh}
      />

      <primitive object={rootScene} />

      {/* Clean Floating OEM 3D Center Infotainment Display */}
      {FEATURE_FLAGS.ENABLE_INFOTAINMENT_DEMO && infotainmentEnabled && (
        <group position={[0.04, 0.935, -0.52]} rotation={[-0.12, -0.06, 0]}>
          <mesh position={[0, -0.072, -0.01]}>
            <boxGeometry args={[0.055, 0.035, 0.02]} />
            <meshStandardMaterial color="#122730" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.26, 0.138, 0.012]} />
            <meshStandardMaterial color="#0b1f28" roughness={0.25} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.007]}>
            <planeGeometry args={[0.242, 0.122]} />
            <meshStandardMaterial
              ref={infoMatRef}
              map={infoTexture}
              emissiveMap={infoTexture}
              emissive="#ffffff"
              emissiveIntensity={0}
              roughness={0.15}
              metalness={0.1}
            />
          </mesh>
        </group>
      )}

      {/* Flush In-Plane Factory MQ-3 Sensor inlaid cleanly on upper steering-wheel hub */}
      <group position={[-0.346, 0.842, -0.348]} rotation={[Math.PI / 2 - 0.34, 0, 0]}>
        <mesh position={[0, 0.0004, 0]}>
          <cylinderGeometry args={[0.0165, 0.0165, 0.0008, 32]} />
          <meshStandardMaterial color="#232e33" roughness={0.45} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.0007, 0]}>
          <cylinderGeometry args={[0.0138, 0.0138, 0.0008, 32]} />
          <meshStandardMaterial color="#d85218" roughness={0.4} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.001, 0]}>
          <cylinderGeometry args={[0.0118, 0.0118, 0.0008, 32]} />
          <meshStandardMaterial map={mq3MeshTexture} roughness={0.32} metalness={0.85} />
        </mesh>
        <mesh ref={mq3HairlineRef} position={[0, 0.0015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.0158, 0.0172, 32]} />
          <meshBasicMaterial color="#4ad0d2" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Interactive 3D Sensor Hardware Models + Animated Data Conduits */}
      <group ref={sensorGroupRef}>
        {SAFERIDE_SENSORS.map((sensor) => {
          const isFocused = hoveredId === sensor.id || activeSensorId === sensor.id;
          return (
            <group
              key={sensor.id}
              position={sensor.position3D}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredId(sensor.id);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredId(null);
                document.body.style.cursor = 'auto';
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectSensor?.(sensor);
              }}
            >
              <SensorHardwareMesh id={sensor.id} isFocused={isFocused} />
              <SensorLabelSprite text={sensor.shortLabel} isFocused={isFocused} />
            </group>
          );
        })}

        {/* Sensor -> Computerized Chip Signal Pulses */}
        {SAFERIDE_SENSORS.filter((s) => s.id !== 'esp32').map((sensor, idx) => (
          <DataPulse
            key={sensor.id}
            from={sensor.position3D}
            to={chipPos}
            speed={0.75 + idx * 0.12}
            offset={idx * 0.22}
          />
        ))}

        {/* Computerized Chip -> Cloud/Backend Uplink Beam */}
        <DataPulse from={chipPos} to={cloudPos} speed={0.95} offset={0.1} color="#16865f" />
      </group>
    </group>
  );
}

export function SafeRideVehicle3D({
  scrollProgress,
  reducedMotion,
  infotainmentEnabled,
  isMobile,
  speedKmh,
  activeSensorId,
  onSelectSensor,
}: SafeRideVehicle3DProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={isMobile ? [1, 1.15] : [1, 1.5]}
      camera={{ position: [-2.85, 1.32, -3.45], fov: isMobile ? 40 : 34 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        stencil: false,
      }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.9} color="#eef7f8" />
      <MovingStudioLighting reducedMotion={reducedMotion} />
      <directionalLight position={[5, 4, 4]} intensity={1.1} color="#a4dcdf" />
      <hemisphereLight args={['#e2eff0', '#8bb0b7', 0.7]} />

      <Environment resolution={128} frames={1}>
        <group rotation={[-Math.PI / 4, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={3.0}
            color="#ffffff"
            scale={[12, 3.5, 1]}
            position={[0, 5.5, 1.5]}
          />
          <Lightformer
            form="rect"
            intensity={2.0}
            color="#98e0e2"
            scale={[9, 2.5, 1]}
            position={[-6, 2.5, -4]}
            rotation={[0, Math.PI / 3, 0]}
          />
          <Lightformer
            form="ring"
            intensity={1.4}
            color="#e2eff0"
            scale={7}
            position={[5, 3.5, 4]}
          />
        </group>
      </Environment>

      <CameraRig scrollProgress={scrollProgress} reducedMotion={reducedMotion} />
      <SafeRideVehicleModel
        scrollProgress={scrollProgress}
        reducedMotion={reducedMotion}
        infotainmentEnabled={infotainmentEnabled}
        speedKmh={speedKmh}
        activeSensorId={activeSensorId}
        onSelectSensor={onSelectSensor}
      />

      <ContactShadows
        position={[0, 0.004, 0]}
        opacity={0.44}
        scale={9}
        blur={2.0}
        far={3.5}
        resolution={256}
        frames={1}
        color="#062f3d"
      />
    </Canvas>
  );
}

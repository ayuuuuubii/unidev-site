"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";

export type StageApp = { slug: string; screens: string[] };

// Screen proportions of the captured app screens (390 × 844).
const SCREEN_W = 0.72;
const SCREEN_H = SCREEN_W * (844 / 390);

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** A flat rounded rectangle whose UVs run 0..1 across it, so a screenshot maps edge to edge. */
function screenGeometry(w: number, h: number, r: number) {
  const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 24);
  const pos = g.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / w + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / h + 0.5;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

type Style = "ios" | "android";

/** One phone, modelled in code: an extruded body, a glass front, the live screen and its camera cut-out. */
function Phone({ style, textures, index, position, rotation }: { style: Style; textures: THREE.Texture[]; index: RefObject<number>; position: [number, number, number]; rotation: [number, number, number] }) {
  const ios = style === "ios";
  const bodyW = SCREEN_W + (ios ? 0.07 : 0.05);
  const bodyH = SCREEN_H + (ios ? 0.07 : 0.05);
  const corner = ios ? 0.12 : 0.085;

  const body = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(roundedRect(bodyW - 0.04, bodyH - 0.04, corner - 0.02), {
      depth: 0.055, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: ios ? 3 : 8, curveSegments: 28,
    });
    g.center();
    return g;
  }, [bodyW, bodyH, corner, ios]);
  const glass = useMemo(() => new THREE.ShapeGeometry(roundedRect(bodyW - 0.012, bodyH - 0.012, corner - 0.004), 28), [bodyW, bodyH, corner]);
  const screen = useMemo(() => screenGeometry(SCREEN_W, SCREEN_H, corner - 0.03), [corner]);
  const island = useMemo(() => new THREE.ShapeGeometry(roundedRect(0.2, 0.058, 0.029), 16), []);

  const front = useRef<THREE.MeshBasicMaterial>(null);
  const back = useRef<THREE.MeshBasicMaterial>(null);
  const shown = useRef(-1);
  const fade = useRef(1);

  // Cross-fade to the next screen whenever the shared index moves on.
  useFrame((_, dt) => {
    const want = (index.current ?? 0) % textures.length;
    if (want !== shown.current && front.current && back.current) {
      back.current.map = front.current.map ?? textures[want];
      front.current.map = textures[want];
      back.current.needsUpdate = front.current.needsUpdate = true;
      shown.current = want;
      fade.current = 0;
    }
    if (front.current && fade.current < 1) {
      fade.current = Math.min(1, fade.current + dt * 2.4);
      front.current.opacity = fade.current;
    }
  });

  const frameColor = ios ? "#3a3a40" : "#1d1f25";
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={body}>
        <meshPhysicalMaterial color={frameColor} metalness={ios ? 1 : 0.6} roughness={ios ? 0.28 : 0.42} clearcoat={ios ? 0.4 : 1} clearcoatRoughness={0.2} />
      </mesh>
      <mesh geometry={glass} position={[0, 0, 0.0476]}>
        <meshPhysicalMaterial color="#050506" roughness={0.08} metalness={0} clearcoat={1} />
      </mesh>
      <mesh geometry={screen} position={[0, 0, 0.0482]}>
        <meshBasicMaterial ref={back} toneMapped={false} map={textures[0]} />
      </mesh>
      <mesh geometry={screen} position={[0, 0, 0.0486]}>
        <meshBasicMaterial ref={front} toneMapped={false} transparent map={textures[0]} />
      </mesh>
      {ios ? (
        <mesh geometry={island} position={[0, SCREEN_H / 2 - 0.06, 0.049]}>
          <meshBasicMaterial color="#000" />
        </mesh>
      ) : (
        <mesh position={[0, SCREEN_H / 2 - 0.05, 0.049]}>
          <circleGeometry args={[0.022, 24]} />
          <meshBasicMaterial color="#000" />
        </mesh>
      )}
      {/* Side buttons */}
      <mesh position={[bodyW / 2 + 0.004, 0.32, 0]}>
        <boxGeometry args={[0.012, ios ? 0.26 : 0.18, 0.03]} />
        <meshStandardMaterial color={frameColor} metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[-bodyW / 2 - 0.004, 0.42, 0]}>
        <boxGeometry args={[0.012, 0.13, 0.03]} />
        <meshStandardMaterial color={frameColor} metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  );
}

function useScreens(urls: string[]) {
  const textures = useTexture(urls) as THREE.Texture[];
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    for (const t of textures) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = gl.capabilities.getMaxAnisotropy();
      t.needsUpdate = true;
    }
  }, [textures, gl]);
  return textures;
}

function Rig({ apps, progress, still, pick, fill }: { apps: StageApp[]; progress: RefObject<number>; still: boolean; pick?: RefObject<number>; fill?: boolean }) {
  const group = useRef<THREE.Group>(null);
  const left = useScreens(apps[0].screens);
  const mid = useScreens(apps[1].screens);
  const right = useScreens(apps[2].screens);
  const idx = [useRef(0), useRef(0), useRef(0)];
  const clock = useRef(0);
  const picked = useRef(-1);
  const { viewport } = useThree();
  // Home band: sized to the width. Product gallery (fill): as large as the box allows, by width and height.
  const scale = fill ? Math.min(viewport.width / 2.9, viewport.height / 1.95) : Math.min(1, viewport.width / 3.6);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    // A chosen screen (a thumbnail on the product page) jumps all three phones to it, then they carry on cycling.
    if (pick && pick.current !== picked.current) { picked.current = pick.current; clock.current = pick.current * 3.6; }
    clock.current += dt;
    // Each phone steps to its next screen, staggered, every few seconds.
    idx.forEach((r, n) => { r.current = Math.floor((clock.current + n * 1.3) / 3.6); });
    if (still) return;
    const p = progress.current ?? 0;
    const t = state.clock.elapsedTime;
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, state.pointer.x * 0.28 + (p - 0.5) * 0.5, 0.06);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -state.pointer.y * 0.12, 0.06);
    g.position.y = Math.sin(t * 0.8) * 0.03;
    const spread = 0.86 + p * 0.22;
    g.children[0].position.x = -spread;
    g.children[2].position.x = spread;
  });

  return (
    <group ref={group} scale={scale}>
      <Phone style="android" textures={left} index={idx[0]} position={[-0.95, -0.08, -0.35]} rotation={[0, 0.42, 0.04]} />
      <Phone style="ios" textures={mid} index={idx[1]} position={[0, 0, 0.1]} rotation={[0, 0, 0]} />
      <Phone style="android" textures={right} index={idx[2]} position={[0.95, -0.08, -0.35]} rotation={[0, -0.42, -0.04]} />
    </group>
  );
}

/** The live 3D stage: three phones (Android, iOS, Android) showing real app screens, lit like a product studio. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => { onReady(); }, [onReady]);
  return null;
}

export default function StageCanvas({ apps, progress, onReady, pick, fill }: { apps: StageApp[]; progress: RefObject<number>; onReady: () => void; pick?: RefObject<number>; fill?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [still, setStill] = useState(false);
  useEffect(() => {
    setStill(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} className="mk-stage3d-canvas">
      <Canvas
        dpr={[1, 2]}
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 0, 4.4], fov: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.4} />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={3} position={[0, 3, 3]} scale={[6, 1.2, 1]} />
          <Lightformer form="rect" intensity={2} color="#b9a8ff" position={[-4, 0, 2]} rotation-y={Math.PI / 2.5} scale={[4, 3, 1]} />
          <Lightformer form="rect" intensity={1.6} color="#e4ffb0" position={[4, -1, 2]} rotation-y={-Math.PI / 2.5} scale={[4, 3, 1]} />
          <Lightformer form="ring" intensity={1.2} position={[0, 0, -4]} scale={3} />
        </Environment>
        <Suspense fallback={null}>
          <Rig apps={apps} progress={progress} still={still} pick={pick} fill={fill} />
          <Ready onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
  );
}

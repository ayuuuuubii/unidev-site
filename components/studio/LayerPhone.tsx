"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { LAYERS } from "./site-config";
import { layerT } from "./layer-timing";

const U = 1 / 100; // screen points to scene units
const SW = LAYERS.screen.w * U;
const SH = LAYERS.screen.h * U;
const SELECT = "#1a1aff";

/** A rounded rectangle whose UVs run 0..1 across its box, so a cropped texture fills it exactly. */
function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, 10);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  return g;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

type Props = {
  progress: React.RefObject<number>;
  pointer: React.RefObject<{ x: number; y: number }>;
};

function Scene({ progress, pointer }: Props) {
  const group = useRef<THREE.Group>(null);
  const source = useTexture(LAYERS.screen.src);
  const tex = useMemo(() => {
    const screen = source.clone();
    screen.colorSpace = THREE.SRGBColorSpace;
    screen.anisotropy = 8;
    screen.needsUpdate = true;
    return screen;
  }, [source]);
  useEffect(() => () => tex.dispose(), [tex]);
  const full = useRef<THREE.MeshBasicMaterial>(null);

  // One cropped copy of the screen per layer, plus its box and outline.
  const layers = useMemo(() => {
    return LAYERS.items.map((l, i) => {
      const t = tex.clone();
      t.colorSpace = THREE.SRGBColorSpace;
      t.repeat.set(l.w / LAYERS.screen.w, l.h / LAYERS.screen.h);
      t.offset.set(l.x / LAYERS.screen.w, 1 - (l.y + l.h) / LAYERS.screen.h);
      t.needsUpdate = true;
      const w = l.w * U;
      const h = l.h * U;
      const home = new THREE.Vector3((l.x + l.w / 2 - LAYERS.screen.w / 2) * U, (LAYERS.screen.h / 2 - (l.y + l.h / 2)) * U, 0.02 + i * 0.002);
      const apart = new THREE.Vector3(home.x + 0.35 + i * 0.12, home.y * 1.06, 0.9 + i * 0.62);
      const pad = 0.05;
      const outline = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-w / 2 - pad, -h / 2 - pad, 0),
        new THREE.Vector3(w / 2 + pad, -h / 2 - pad, 0),
        new THREE.Vector3(w / 2 + pad, h / 2 + pad, 0),
        new THREE.Vector3(-w / 2 - pad, h / 2 + pad, 0),
      ]);
      return { ...l, i, pw: l.w, ph: l.h, tex: t, geo: roundedRect(w, h, i === 0 ? 0.42 : 0.14), outline, home, apart, w, h };
    });
  }, [tex]);

  const screenGeo = useMemo(() => roundedRect(SW, SH, 0.46), []);
  const islandGeo = useMemo(() => roundedRect(1.12, 0.33, 0.165), []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const lines = useRef<(THREE.LineBasicMaterial | null)[]>([]);
  const tags = useRef<(HTMLDivElement | null)[]>([]);
  const cur = useRef({ rx: 0.28, ry: -0.78 });

  useFrame((_, dt) => {
    const p = progress.current ?? 0;
    const turn = ease(clamp01(p / 0.92));
    const ptr = pointer.current ?? { x: 0, y: 0 };
    const k = 1 - Math.pow(0.001, dt);
    const rx = THREE.MathUtils.lerp(0.28, 0.02, turn) - ptr.y * 0.12;
    const ry = THREE.MathUtils.lerp(-0.78, 0.0, turn) + ptr.x * 0.18;
    cur.current.rx += (rx - cur.current.rx) * k;
    cur.current.ry += (ry - cur.current.ry) * k;
    if (group.current) {
      group.current.rotation.set(cur.current.rx, cur.current.ry, 0);
      group.current.position.x = THREE.MathUtils.lerp(-0.9, 0, turn);
    }
    layers.forEach((l, i) => {
      const t = ease(layerT(p, i));
      const g = refs.current[i];
      if (g) g.position.lerpVectors(l.apart, l.home, t);
      const m = lines.current[i];
      if (m) m.opacity = (1 - t) * 0.95;
      const tag = tags.current[i];
      if (tag) tag.style.opacity = String(Math.max(0, 1 - t * 1.6));
    });
    // Once everything is in place, the full screen fades in under the layers to close the seams.
    if (full.current) full.current.opacity = clamp01((p - 0.9) / 0.08);
  });

  return (
    <group ref={group}>
      <RoundedBox args={[SW + 0.3, SH + 0.3, 0.34]} radius={0.58} smoothness={8} position={[0, 0, -0.18]}>
        <meshPhysicalMaterial color="#17171d" metalness={0.55} roughness={0.32} clearcoat={0.6} clearcoatRoughness={0.25} />
      </RoundedBox>
      <mesh geometry={screenGeo} position={[0, 0, 0.002]}>
        <meshBasicMaterial color="#fdf3ea" toneMapped={false} />
      </mesh>
      <mesh geometry={screenGeo} position={[0, 0, 0.004]}>
        <meshBasicMaterial ref={full} map={tex} transparent opacity={0} toneMapped={false} />
      </mesh>
      {layers.map((l, i) => (
        <group key={l.name} ref={(el) => void (refs.current[i] = el)} position={l.apart}>
          <mesh geometry={l.geo}>
            <meshBasicMaterial map={l.tex} toneMapped={false} />
          </mesh>
          <lineLoop geometry={l.outline}>
            <lineBasicMaterial ref={(el) => void (lines.current[i] = el)} color={SELECT} transparent />
          </lineLoop>
          <Html position={[-l.w / 2 - 0.05, l.h / 2 + 0.05, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
            <div
              ref={(el) => void (tags.current[i] = el)}
              className="-translate-y-full whitespace-nowrap rounded-t-[4px] bg-select px-1.5 py-0.5 text-[11px] font-medium leading-4 text-white"
            >
              {l.name}
              <span className="ml-1.5 opacity-70">
                {l.pw} × {l.ph}
              </span>
            </div>
          </Html>
        </group>
      ))}
      <mesh geometry={islandGeo} position={[0, SH / 2 - 0.3, 0.06]}>
        <meshBasicMaterial color="#050507" />
      </mesh>
    </group>
  );
}

/** The phone and its floating layers. Transparent, so the page's own gradient shows behind it. */
export default function LayerPhone(props: Props & { running: boolean }) {
  return (
    <Canvas
      frameloop={props.running ? "always" : "never"}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0, 20], fov: 32 }}
      style={{ background: "transparent" }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 6, 8]} intensity={1.6} />
      <directionalLight position={[-6, -2, 4]} intensity={0.6} color="#c9b8ff" />
      <Scene progress={props.progress} pointer={props.pointer} />
    </Canvas>
  );
}

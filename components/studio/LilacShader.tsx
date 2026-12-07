"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * uniDev's own shader-gradient plane (knowledge-plan 2b: gradients are made in-house).
 * Takes ShaderGradient-style settings (see ./gradients.ts), so a customer's config can be pasted in.
 */
import { WEB02_GRADIENT, type GradientSettings } from "./gradients";

// Classic 3D Perlin noise (Stefan Gustavson, public domain / MIT).
const NOISE = /* glsl */ `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x,289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
vec3 fade(vec3 t){return t*t*t*(t*(t*6.0-15.0)+10.0);}
float cnoise(vec3 P){
  vec3 Pi0=floor(P);vec3 Pi1=Pi0+vec3(1.0);Pi0=mod(Pi0,289.0);Pi1=mod(Pi1,289.0);
  vec3 Pf0=fract(P);vec3 Pf1=Pf0-vec3(1.0);
  vec4 ix=vec4(Pi0.x,Pi1.x,Pi0.x,Pi1.x);vec4 iy=vec4(Pi0.yy,Pi1.yy);
  vec4 iz0=Pi0.zzzz;vec4 iz1=Pi1.zzzz;
  vec4 ixy=permute(permute(ix)+iy);vec4 ixy0=permute(ixy+iz0);vec4 ixy1=permute(ixy+iz1);
  vec4 gx0=ixy0/7.0;vec4 gy0=fract(floor(gx0)/7.0)-0.5;gx0=fract(gx0);
  vec4 gz0=vec4(0.5)-abs(gx0)-abs(gy0);vec4 sz0=step(gz0,vec4(0.0));
  gx0-=sz0*(step(0.0,gx0)-0.5);gy0-=sz0*(step(0.0,gy0)-0.5);
  vec4 gx1=ixy1/7.0;vec4 gy1=fract(floor(gx1)/7.0)-0.5;gx1=fract(gx1);
  vec4 gz1=vec4(0.5)-abs(gx1)-abs(gy1);vec4 sz1=step(gz1,vec4(0.0));
  gx1-=sz1*(step(0.0,gx1)-0.5);gy1-=sz1*(step(0.0,gy1)-0.5);
  vec3 g000=vec3(gx0.x,gy0.x,gz0.x);vec3 g100=vec3(gx0.y,gy0.y,gz0.y);
  vec3 g010=vec3(gx0.z,gy0.z,gz0.z);vec3 g110=vec3(gx0.w,gy0.w,gz0.w);
  vec3 g001=vec3(gx1.x,gy1.x,gz1.x);vec3 g101=vec3(gx1.y,gy1.y,gz1.y);
  vec3 g011=vec3(gx1.z,gy1.z,gz1.z);vec3 g111=vec3(gx1.w,gy1.w,gz1.w);
  vec4 norm0=taylorInvSqrt(vec4(dot(g000,g000),dot(g010,g010),dot(g100,g100),dot(g110,g110)));
  g000*=norm0.x;g010*=norm0.y;g100*=norm0.z;g110*=norm0.w;
  vec4 norm1=taylorInvSqrt(vec4(dot(g001,g001),dot(g011,g011),dot(g101,g101),dot(g111,g111)));
  g001*=norm1.x;g011*=norm1.y;g101*=norm1.z;g111*=norm1.w;
  float n000=dot(g000,Pf0);float n100=dot(g100,vec3(Pf1.x,Pf0.yz));
  float n010=dot(g010,vec3(Pf0.x,Pf1.y,Pf0.z));float n110=dot(g110,vec3(Pf1.xy,Pf0.z));
  float n001=dot(g001,vec3(Pf0.xy,Pf1.z));float n101=dot(g101,vec3(Pf1.x,Pf0.y,Pf1.z));
  float n011=dot(g011,vec3(Pf0.x,Pf1.yz));float n111=dot(g111,Pf1);
  vec3 fade_xyz=fade(Pf0);
  vec4 n_z=mix(vec4(n000,n100,n010,n110),vec4(n001,n101,n011,n111),fade_xyz.z);
  vec2 n_yz=mix(n_z.xy,n_z.zw,fade_xyz.y);
  return 2.2*mix(n_yz.x,n_yz.y,fade_xyz.x);
}`;

const VERT = /* glsl */ `
uniform float uTime; uniform float uSpeed; uniform float uDensity; uniform float uStrength;
varying vec3 vPos; varying vec3 vWorld;
${NOISE}
void main(){
  float t = uTime * uSpeed;
  float distortion = 0.75 * cnoise(0.43 * position * uDensity + t);
  vec3 pos = position + normal * distortion * uStrength;
  vPos = pos;
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAG = /* glsl */ `
uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform float uBrightness; uniform float uGrain; uniform float uTime;
varying vec3 vPos; varying vec3 vWorld;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 color = mix(mix(uC1, uC2, smoothstep(-3.0, 3.0, vPos.x)), uC3, clamp(vPos.z, 0.0, 1.0));
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 l = normalize(vec3(0.3, 0.8, -0.6));
  float diff = abs(dot(n, l));
  float spec = pow(max(abs(dot(reflect(-l, n), normalize(cameraPosition - vWorld))), 0.0), 24.0) * 0.12;
  color = color * (0.84 + 0.22 * diff) + spec * 0.6;
  color *= uBrightness;
  if (uGrain > 0.5) color += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.07;
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  #include <colorspace_fragment>
}`;

const rad = THREE.MathUtils.degToRad;

function Plane({ s, moving }: { s: GradientSettings; moving: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const { camera, gl, invalidate } = useThree();
  // One uniforms object for the material's life; settings changes (live tweaks) update the values in place.
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpeed: { value: 0 },
      uDensity: { value: 0 },
      uStrength: { value: 0 },
      uBrightness: { value: 1 },
      uGrain: { value: 0 },
      uC1: { value: new THREE.Color() },
      uC2: { value: new THREE.Color() },
      uC3: { value: new THREE.Color() },
    }),
    [],
  );
  useEffect(() => {
    const u = mat.current?.uniforms;
    if (!u) return;
    u.uSpeed.value = s.speed;
    u.uDensity.value = s.density;
    u.uStrength.value = s.strength;
    u.uBrightness.value = s.brightness;
    u.uGrain.value = s.grain ? 1 : 0;
    (u.uC1.value as THREE.Color).set(s.color1);
    (u.uC2.value as THREE.Color).set(s.color2);
    (u.uC3.value as THREE.Color).set(s.color3);
    gl.setClearColor(s.color3);
    invalidate();
  }, [s, gl, invalidate]);

  useEffect(() => {
    const phi = rad(s.polar);
    const theta = rad(s.azimuth);
    camera.position.set(s.distance * Math.sin(phi) * Math.sin(theta), s.distance * Math.cos(phi), s.distance * Math.sin(phi) * Math.cos(theta));
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [camera, invalidate, s.polar, s.azimuth, s.distance]);

  useFrame((_, dt) => {
    if (mat.current && moving) mat.current.uniforms.uTime.value += Math.min(dt, 0.05);
  });

  return (
    <mesh scale={s.scale} position={s.position} rotation={[rad(s.rotation[0]), rad(s.rotation[1]), rad(s.rotation[2])]}>
      <planeGeometry args={[10, 10, 128, 256]} />
      <shaderMaterial ref={mat} vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} side={THREE.DoubleSide} />
    </mesh>
  );
}

export default function LilacShader({ settings = WEB02_GRADIENT, moving = true }: { settings?: GradientSettings; moving?: boolean }) {
  return (
    <Canvas
      style={{ position: "absolute", inset: 0 }}
      dpr={1}
      frameloop={moving ? "always" : "demand"}
      camera={{ fov: 45, near: 0.1, far: 100 }}
      gl={{ antialias: false, powerPreference: "low-power", alpha: false }}
      onCreated={({ gl }) => gl.setClearColor(settings.color3)}
    >
      <Plane s={settings} moving={moving} />
    </Canvas>
  );
}

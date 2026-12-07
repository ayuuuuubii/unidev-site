/** Shader-gradient settings (ShaderGradient-style), drawn by uniDev's own LilacShader. Kept apart so pages can import them without three.js. */
export type GradientSettings = {
  color1: string;
  color2: string;
  color3: string;
  density: number;
  strength: number;
  speed: number;
  brightness: number;
  grain: boolean;
  azimuth: number; // degrees
  polar: number; // degrees
  distance: number;
  position: [number, number, number];
  rotation: [number, number, number]; // degrees
  scale: number; // plane scale (ShaderGradient's plane is 10×10)
};

/** WEB01: first eval run (lilac). */
export const WEB01_GRADIENT: GradientSettings = {
  color1: "#828aff",
  color2: "#cb6edb",
  color3: "#d1d2ff",
  density: 1.3,
  strength: 2.9,
  speed: 0.4,
  brightness: 1.2,
  grain: true,
  azimuth: 188,
  polar: 110,
  distance: 14.2,
  position: [-1.4, 0, 0],
  rotation: [0, 10, 50],
  scale: 2.2,
};

/** WEB02: the customer's brief for the studio website (blue, mauve, lavender). */
export const WEB02_GRADIENT: GradientSettings = {
  color1: "#0000ff",
  color2: "#ba80b9",
  color3: "#d0bce1",
  density: 1.3,
  strength: 4,
  speed: 0.4,
  brightness: 1.2,
  grain: true,
  azimuth: 180,
  polar: 90,
  distance: 3.6,
  position: [-1.4, 0, 0],
  rotation: [0, 10, 50],
  scale: 1,
};

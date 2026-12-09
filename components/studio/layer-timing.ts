/** How far layer i is on its way home (0..1) at scroll progress p (0..1). Shared by the 3D scene and the layers panel. */
export function layerT(p: number, i: number) {
  const start = 0.08 + i * 0.09;
  return Math.min(1, Math.max(0, (p - start) / 0.3));
}

// Tiny orthographic renderer. Keep the shader as the page's only WebGL context.
// Units are blocks. +Y points down the screen, +Z points toward the viewer.
type V = [number, number, number];
type Frame = [V, V, V, V]; // origin followed by three local axes
export const world: Frame = [[0,0,0], [1,0,0], [0,1,0], [0,0,1]];

function point([o,a,b,c]: Frame, x: number, y: number, z: number): V {
  return [o[0]+x*a[0]+y*b[0]+z*c[0], o[1]+x*a[1]+y*b[1]+z*c[1], o[2]+x*a[2]+y*b[2]+z*c[2]];
}
const mix = (a: V, b: V, c: number, s: number): V =>
  [a[0]*c+b[0]*s, a[1]*c+b[1]*s, a[2]*c+b[2]*s];

export function joint(parent: Frame, x: number, y: number, z: number, pitch=0, yaw=0, roll=0): Frame {
  const basis: Frame = [point(parent,x,y,z), parent[1], parent[2], parent[3]];
  function rotate(i: number, j: number, angle: number) {
    if (!angle) return;
    const c = Math.cos(angle), s = Math.sin(angle), a = basis[i], b = basis[j];
    basis[i] = mix(a,b,c,s);
    basis[j] = mix(b,a,c,-s);
  }
  rotate(1,2,roll);
  rotate(3,1,yaw);
  rotate(2,3,pitch);
  return basis;
}

export function voxelStage(ctx: CanvasRenderingContext2D, size: number) {
  const image = ctx.createImageData(size,size);
  const pixels = image.data;
  const depth = new Float32Array(size*size);
  const unit = size/30;
  const radius = Math.max(2,Math.round(unit*.38));
  const taps = [-radius, radius, -size*radius, size*radius, -2, 2, -2*size, 2*size];
  function begin() {
    depth.fill(-1000);
    pixels.fill(0);
  }

  // Invert the projected face basis once per visible quad. Each pixel
  // then needs only two incremental coordinates and a depth comparison.
  function face(o: V, normal: V, d: number, a: V, w: number, b: V, h: number, color: number) {
    const sign = normal[2] < 0 ? -1 : 1;
    const nz = normal[2]*sign;
    if (nz < .001) return;
    const nx = normal[0]*sign, ny = normal[1]*sign;
    const cx = size*.5 + (o[0]+nx*d)*unit;
    const cy = size*.5 + (o[1]+ny*d)*unit;
    const cz = o[2]+nz*d;
    const rx = (Math.abs(a[0])*w+Math.abs(b[0])*h)*unit;
    const ry = (Math.abs(a[1])*w+Math.abs(b[1])*h)*unit;
    const left = Math.max(0,Math.floor(cx-rx)), right = Math.min(size,Math.ceil(cx+rx));
    const top = Math.max(0,Math.floor(cy-ry)), bottom = Math.min(size,Math.ceil(cy+ry));
    const inv = 1/(unit*(a[0]*b[1]-a[1]*b[0]));
    const du = inv*b[1], dv = -inv*a[1];
    const light = .76+.34*Math.max(0,-.46*nx-.73*ny+.51*nz)+.065*nz;
    const red = color>>16, green = color>>8&255, blue = color&255;
    const rim = Math.max(0,nx-.72)*44;
    for (let y=top; y<bottom; y++) {
      let u = (left+.5-cx)*du-(y+.5-cy)*inv*b[0];
      let v = (left+.5-cx)*dv+(y+.5-cy)*inv*a[0];
      for (let x=left; x<right; x++,u+=du,v+=dv) {
        if (Math.abs(u)>w || Math.abs(v)>h) continue;
        const i = y*size+x;
        const z = cz+a[2]*u+b[2]*v;
        if (z <= depth[i]) continue;
        depth[i] = z;
        const l = light+.08-.16*y/size-.06*x/size;
        pixels[4*i] = red*l+rim*.36;
        pixels[4*i+1] = green*l+rim*.6;
        pixels[4*i+2] = blue*l+rim+4;
        pixels[4*i+3] = 255;
      }
    }
  }

  function box(f: Frame, color: number, x: number,y: number,z: number,w: number,h: number,d: number) {
    const o = point(f,x,y,z);
    const [,a,b,c] = f;
    face(o,c,d/2,a,w/2,b,h/2,color);
    face(o,a,w/2,b,h/2,c,d/2,color);
    face(o,b,h/2,c,d/2,a,w/2,color);
  }

  function finish() {
    // Short-range contact shadows and a thin catchlight along raised edges.
    for (let i=0; i<depth.length; i++) {
      const z=depth[i];
      if (z < -100) continue;
      let occlusion = 0;
      for (let k=0;k<8;k++) {
        const diff=depth[i+taps[k]]-z;
        if (diff>.24 && diff<5) occlusion += k<4 ? .053 : .045;
      }
      const edge = z-depth[i-1]>.22 || z-depth[i-size]>.22 ? 21 : 0;
      const j=4*i;
      pixels[j]=pixels[j]*(1-occlusion)+edge;
      pixels[j+1]=pixels[j+1]*(1-occlusion)+edge;
      pixels[j+2]=pixels[j+2]*(1-occlusion)+edge;
    }
    ctx.putImageData(image,0,0);
  }
  return {begin,box,finish};
}

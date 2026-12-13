import { joint, voxelStage, world } from "./voxel";

const gold = 0xffb536, honey = 0xffc346, caramel = 0xc47624;
const milk = 0xffe6b9, mocha = 0xa57964, ink = 0x281e25;
const pi = Math.PI;
export const resting = {
  yaw: 0, pitch: 0, roll: 0, lift: 0, stretch: 1, cheer: 0, toss: 0, lid: 0,
  cover:0, peek:0, approve:0, wave: 0, think: 0, code: 0, shades: 0, gazeX: 0, gazeY: 0, burst: 0, wink: 0,
};
export type Pose = typeof resting;

export function loopModel(ctx: CanvasRenderingContext2D, size: number) {
  const { begin, box, finish } = voxelStage(ctx,size);
  return (p: Pose, t: number) => {
    begin();
    const camera = joint(world,0,-.7,0,-.14,-.17);
    const jump = p.lift;
    const center = joint(camera,0, .45-jump+8*(1-p.stretch),0,p.pitch,p.yaw,p.roll);
    // Tuck in while airborne, leaving clearance for the feet and waving hand.
    for (let i=1;i<=3;i++) {
      const v=center[i], k=1-.054*jump;
      center[i]=[v[0]*k,v[1]*k,v[2]*k];
    }
    const body = joint(center,0,0,0,-.10*p.gazeY+.17*p.code-.12*p.think,.18*p.gazeX,
      .022*Math.sin(t*2.7)-.14*p.think);
    const scale = p.stretch + .012*Math.sin(3*t);
    body[2] = [body[2][0]*scale,body[2][1]*scale,body[2][2]*scale];
    // Nested volumes give the sloth a stepped silhouette from every angle.
    for (const [w,h,d] of [[16,9,7],[14,12,9],[12,14,10],[9,16,9],[10,11,11]]) {
      box(body,gold,0,0,0,w,h,d);
    }
    box(body,gold,0,-1.8,4.7,12,8,1.8);
    box(body,gold,0,-1.8,4.3,14,6,2.4);
    for (const side of [-1,1]) {
      box(body,caramel,side*1.1,-8.25,1.2,1.43,1.5,2);
      box(body,caramel,side*1.58,-6.29,4.83,1,.89,.45);
      box(body,caramel,side*5,1.5,-5,.9,1,1);
      const foot = joint(center,side*4.8,6.6,1.6,-.13-.09*jump,side*.18,side*.06*jump);
      box(foot,honey,0,0,1.1,3.55,2.5,5);
      box(foot,gold,0,.4,3.3,3.55,1.7,1.5);
    }
    for (const [x,y] of [[-1.6,3.05],[.6,4.22],[2.5,5.63]]) {
      box(body,0xe29225,x,y,5.08,.94,.93,y<5?1:.17);
    }
    // Cream face, angled eye markings, tiny square eyes and tongue.
    const mask = joint(body,0,-1.95,5.7);
    box(mask,milk,0,0,0,10.8,5.3,.48);
    box(mask,milk,0,0,0,12.4,4,.46);
    box(mask,milk,0,-2.62,0,8.2,1,.46);
    const blink = Math.min(1,Math.max(0,1-Math.abs(t%3.87-3.5)*10));
    for (const s of [-1,1]) {
      box(mask,mocha,s*3.35,-.4,.28,2.34,2,.26);
      box(mask,mocha,s*4.05,.08,.28,2.2,2.15,.26);
      box(mask,mocha,s*4.47,.72,.28,1.7,1.55,.26);
      const closed = Math.max(blink,s>0?p.wink:0);
      box(mask,ink,s*2.91+p.gazeX*.24,-.08+p.gazeY*.21+.21*p.code,.52,.9,1-.86*closed,.35);
    }
    box(mask,ink,0,.38,.48,1.32,.62,.47);
    box(mask,ink,0,1.46,.33,1.64,.58+.35*p.cheer,.28);
    for (const s of [-1,1]) box(mask,ink,s*.93,1.1,.33,.41,.53,.27);
    box(mask,0xff9a78,0,1.72+.16*p.cheer,.46,.91,.29,.12);

    if (p.shades>.01) {
      const glasses = joint(mask,0,-7.2*(1-p.shades),1,0,0,.18*(1-p.shades));
      box(glasses,ink,0,-.78,0,11.8,.59,.44);
      for (const s of [-1,1]) {
        box(glasses,ink,s*3,0,0,4.2,1.7,.5);
        box(glasses,ink,s*3,.84,0,3.2,.9,.5);
        for (let j=0;j<3;j++) box(glasses,0xa6caff,3*s-.98+j*.44,.34-j*.44,.27,.46,.46,.1);
      }
    }

    // Hinged forearms move over the eyes. Separate fingers open a gap on reveal.
    const blend=p.cover;
    if (blend>0) {
      for(const side of [-1,1]) {
        const peek=side>0?p.peek:0;
        const shoulder=joint(body,side*5.8,2.1,5.25,0,0,side*(.29+blend*2.15));
        const hand=joint(body,side*(6.1-3.1*blend),2.3-4.25*blend,7.3);
        box(shoulder,gold,0,2.25,1.05,2.15,5.3,1.8);
        box(hand,honey,0,1.05+.6*peek,0,3.8,1.46,1.75);
        box(hand,honey,0,-.32-.38*peek,0,3.85,1.33,1.76);
        box(hand,gold,0,-1.44-.38*peek,0,3.12,.98,1.7);
        box(hand,gold,side*1.68,.37,0,.73,2.65,1.68);
      }
    }
    if(blend<1) {
      const typing = p.code*Math.sin(19*t);
      const raised = joint(body,6,2,4.8, .14+.25*p.code, -.12-.41*p.code-.4*p.think,
        -.78+p.wave*.46-.55*p.cheer+(-1.85+.11*Math.sin(13*t))*p.think+3.44*p.code+.07*typing+.06*Math.sin(3*t));
      // Retract the waving arm as the hands rise or the thumb turns up.
      for(let i=1;i<=3;i++) {
        const k=(1-blend)*(1-.99*p.approve);
        raised[i]=[raised[i][0]*k,raised[i][1]*k,raised[i][2]*k];
      }
      box(raised,gold,2.5,0,0,6,2.05,2.35);
      box(raised,honey,6.1,0,0,2.4,2.42,2.55);
      box(raised,honey,7.36,0,0,.75,1.4,1.65);
      const paw = joint(body,-6,2.15,4.05,-.28+.65*p.cheer+.12*typing,-.19,-.1);
      for(let i=1;i<=3;i++) paw[i]=[paw[i][0]*(1-blend),paw[i][1]*(1-blend),paw[i][2]*(1-blend)];
      box(paw,gold,0,.25,1,2.24,2.25,3.9);
      box(paw,honey,0,.1,3.18,2.6,2.25,2.4);
      if(p.approve>0) {
        const up=joint(body,6,2,5.2,0,0,-.23);
        const k=p.approve;
        for(let i=1;i<=3;i++) up[i]=[up[i][0]*k,up[i][1]*k,up[i][2]*k];
        box(up,gold,1.7,0,0,4.5,2.25,2.25);
        box(up,honey,5,-.05,0,3.6,3.3,2.6);
        box(up,honey,4.25,-2,0,1.5,3.3,2.1);
        box(up,honey,6.65,-.2,0,1.18,2.3,2.25);
      }
    }

    // Independent hinge and spin axis let the laptop kickflip while LOOP stays put.
    const laptop = joint(camera,-3.35+3.1*p.toss,7.22-9*p.toss,7.55,0,0,-.22*p.toss);
    const base = joint(laptop,0,0,0,p.lid);
    box(base,0x35323e,0,0,0,9,.64,4.8);
    for (let j=0;j<3;j++) box(base,0x1d1922,0,-.34,.3+j*.58,7,.1,.4);
    const screen = joint(base,0,0,2.12,-.16);
    box(screen,0x302d38,0,-2.16,0,8.95,4.7,.65);
    box(screen,0x91e4cd,0,-2.16,-.34,8.2,4,.09);
    for (const s of [-1,1]) box(screen,0xfff8ef,1.04*s,-2.51,.39,.76,1.66,.14);
    box(screen,0xfff8ef,0,-1.45,.39,1.88,.75,.14);

    if (p.burst>0 && p.burst<1) {
      for (let i=0;i<14;i++) {
        const a = i*pi/7+.25*p.burst;
        const r = (12.6+i%3*.7)*(1-(1-p.burst)**3);
        const spark = joint(world,r*Math.cos(a),r*Math.sin(a)-1+p.burst*2,11,2*a,p.burst*6,a);
        const w = (.78+.16*(i%3))*Math.sin(pi*p.burst);
        box(spark,[0xffb133,0xaefbe2,0xad92ff,0xfff2c5][i%4],0,0,0,w,w*1.64,w);
      }
    }
    finish();
  };
}

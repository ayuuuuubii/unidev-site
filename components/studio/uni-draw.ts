// Uni, the studio character: pixel drawing on a 128x112 canvas. Ported from paddle/studio/uni-motion.html.

export const UNI_COLORS = {
  outline: "#2c104c",
  shadow: "#5212a0",
  body: "#7422e5",
  light: "#ba80ff",
  shine: "#d8b3ff",
  lime: "#c3fa31",
  ink: "#21162b",
  paper: "#ffffff",
};

export const UNI_ACTIONS = {
  Idle: { frames: 4, say: "Ready when you are.", alt: "Uni waiting" },
  Hello: { frames: 6, say: "Hi, I’m Uni.", alt: "Uni waving" },
  Asking: { frames: 4, say: "I have a question before I start.", alt: "Uni asking a question" },
  Thinking: { frames: 4, say: "Reading your brief…", alt: "Uni thinking" },
  Search: { frames: 4, say: "Searching the design knowledge…", alt: "Uni searching with a magnifier" },
  Typing: { frames: 4, say: "Generating with your AI…", alt: "Uni typing at a laptop" },
  Building: { frames: 4, say: "Building the preview…", alt: "Uni assembling an interface" },
  Showcase: { frames: 4, say: "Your design is ready.", alt: "Uni presenting a design" },
  Success: { frames: 6, say: "Quality check passed.", alt: "Uni celebrating" },
  Error: { frames: 4, say: "Your AI didn’t answer. Check the connection and try again.", alt: "Uni worried, something went wrong" },
} as const;

export type UniAction = keyof typeof UNI_ACTIONS;
export type Pointer = { dx: number; dy: number };

type Ctx = CanvasRenderingContext2D;
const C = UNI_COLORS;

export function drawUni(ctx: Ctx, state: UniAction, f: number, pointer: Pointer = { dx: 0, dy: 0 }) {
  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const shape = (p: number[][], c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  const hand = (x: number, y: number) => {
    rect(x - 1, y - 1, 9, 8, C.outline);
    rect(x, y, 7, 6, C.body);
    rect(x, y, 6, 2, C.light);
  };
  const card = (x: number, y: number, w = 20, h = 19) => {
    rect(x - 1, y - 1, w + 2, h + 2, C.outline);
    rect(x, y, w, h, C.paper);
    rect(x, y, w, 4, C.lime);
    rect(x + 3, y + 1, 2, 2, C.ink);
    rect(x + 7, y + 1, 2, 2, C.ink);
    rect(x + 3, y + 8, w - 6, 2, C.body);
    rect(x + 3, y + 13, w - 9, 2, C.shadow);
  };
  const bubble = (x: number, y: number) => {
    rect(x - 1, y - 1, 18, 20, C.outline);
    rect(x, y, 16, 18, C.paper);
    rect(x + 2, y + 18, 4, 3, C.outline);
    rect(x + 3, y + 18, 2, 2, C.paper);
  };
  const eyes = (mode: "open" | "closed" | "happy" | "x", dx = 0, dy = 0) => {
    const L = [44, 65],
      R = [62, 65];
    if (mode === "closed") {
      rect(43 + dx, 69, 6, 2, C.ink);
      rect(61 + dx, 69, 6, 2, C.ink);
      return;
    }
    if (mode === "happy") {
      [[45, 66], [62, 66]].forEach(([x, y]) => {
        rect(x, y, 3, 2, C.ink);
        rect(x - 2, y + 2, 2, 3, C.ink);
        rect(x + 3, y + 2, 2, 3, C.ink);
      });
      return;
    }
    if (mode === "x") {
      [L, R].forEach(([x, y]) => {
        for (let i = 0; i < 5; i++) {
          rect(x - 1 + i, y + 1 + i, 2, 2, C.ink);
          rect(x + 3 - i, y + 1 + i, 2, 2, C.ink);
        }
      });
      return;
    }
    rect(L[0] + dx, L[1] + dy, 4, 8, C.ink);
    rect(R[0] + dx, R[1] + dy, 4, 8, C.ink);
    rect(L[0] + dx + 1, L[1] + dy + 1, 1, 2, C.paper);
    rect(R[0] + dx + 1, R[1] + dy + 1, 1, 2, C.paper);
  };

  ctx.clearRect(0, 0, 128, 112);
  let jump = 0,
    sx = 1,
    sy = 1,
    shake = 0;
  if (state === "Success") {
    jump = [0, 2, -4, -7, -4, 0][f];
    if (f === 1 || f === 5) {
      sx = 1.06;
      sy = 0.94;
    }
    if (f === 3) {
      sx = 0.96;
      sy = 1.05;
    }
  }
  if (state === "Idle" && (f === 1 || f === 2)) sy = 1.015;
  if (state === "Error") shake = [0, -2, 2, 0][f];
  ctx.save();
  ctx.translate(shake, jump);
  ctx.translate(57, 94);
  ctx.scale(sx, sy);
  ctx.translate(-57, -94);
  const body = [[30, 20], [34, 20], [34, 17], [48, 17], [48, 20], [51, 20], [51, 52], [54, 52], [54, 56], [60, 56], [60, 52], [63, 52], [63, 20], [66, 20], [66, 17], [80, 17], [80, 20], [84, 20], [84, 70], [80, 70], [80, 80], [75, 80], [75, 85], [39, 85], [39, 81], [33, 81], [33, 74], [30, 74]];
  shape(body.map(([x, y]) => [x + 3, y + 3]), C.outline);
  shape(body, C.shadow);
  shape(body.map(([x, y]) => [x - 2, y - 2]), C.body);
  rect(32, 20, 13, 4, C.shine);
  rect(30, 24, 7, 5, C.light);
  rect(30, 29, 4, 6, C.light);
  rect(65, 20, 13, 4, C.shine);
  rect(63, 24, 6, 6, C.light);
  rect(52, 56, 10, 3, C.light);
  rect(32, 39, 3, 3, C.light);
  rect(38, 77, 34, 4, C.shadow);

  if (state === "Success" && (f === 2 || f === 3)) eyes("happy");
  else if (state === "Error") eyes("x");
  else if (state === "Idle") eyes(f === 3 ? "closed" : "open", pointer.dx, pointer.dy);
  else if (f === 2 && (state === "Typing" || state === "Showcase")) eyes("closed");
  else if (state === "Thinking" || state === "Asking") eyes("open", 1, f === 2 ? -2 : -1);
  else eyes("open");
  rect(38, 73, 4, 4, C.shine);
  rect(69, 73, 4, 4, C.shine);
  rect(39, 85, 10, 5, C.outline);
  rect(37, 89, 13, 5, C.shadow);
  rect(37, 89, 10, 3, C.body);
  rect(65, 85, 9, 5, C.outline);
  rect(65, 89, 13, 5, C.shadow);
  rect(65, 89, 10, 3, C.body);
  if (state !== "Success" || (f !== 2 && f !== 3)) hand(25, 75);
  if (state !== "Hello" && state !== "Error") hand(81, 75);
  if (state === "Hello") {
    rect(80, 63, 5, 14, C.shadow);
    hand(84 + [0, 1, 3, 4, 3, 1][f], 58 + [3, 1, 0, -2, 0, 1][f]);
  }
  if (state === "Typing") {
    rect(38, 82, 41, 20, C.outline);
    rect(40, 84, 37, 15, "#29212f");
    rect(38, 100, 44, 3, C.ink);
    rect(56, 90, 3, 3, C.lime);
    rect(61, 90, 3, 3, C.lime);
    hand(35, 81 - (f === 1 ? 2 : 0));
    hand(76, 81 - (f === 2 ? 2 : 0));
  }
  if (state === "Thinking") {
    hand(73, 72);
    for (let i = 0; i < (f % 3) + 1; i++) rect(47 + i * 9, 8, 4, 4, C.shadow);
  }
  if (state === "Building") {
    for (let i = 0; i < 3; i++) card(94, 59 + i * 12, 19, 9);
    const y = [78, 59, 45, 45][f];
    rect(97, y, 8, 8, C.lime);
    if (f !== 3) hand(86, y + 4);
  }
  if (state === "Showcase") {
    const y = 51 - (f === 1 ? 2 : 0);
    card(92, y, 26, 27);
    rect(85, 71, 7, 3, C.shadow);
    hand(84, 68);
  }
  if (state === "Success" && (f === 2 || f === 3)) {
    hand(23, 51);
    hand(82, 51);
    for (let i = 0; i < 6; i++) rect(18 + i * 17, 25 + (i % 3) * 15 + (f === 3 ? -3 : 0), 3, 3, i % 2 ? C.lime : C.light);
  }
  if (state === "Search") {
    const x = 74 + [0, 3, -2, 0][f];
    rect(x + 4, 77, 5, 12, C.shadow);
    hand(x + 3, 84);
    const p = [[x - 5, 57], [x + 5, 57], [x + 5, 60], [x + 9, 60], [x + 9, 73], [x + 5, 73], [x + 5, 77], [x - 5, 77], [x - 5, 74], [x - 9, 74], [x - 9, 60], [x - 5, 60]];
    shape(p, C.outline);
    rect(x - 5, 60, 10, 14, "#e1c4ff");
    rect(x - 7, 63, 14, 9, "#e1c4ff");
    rect(x - 2, 63, 3, 8, C.ink);
    rect(x - 4, 61, 3, 2, C.paper);
    rect(105, 65, 8, 8, C.lime);
  }
  if (state === "Asking") {
    const y = 2 - (f % 2);
    bubble(88, y);
    rect(92, y + 3, 7, 2, C.body);
    rect(98, y + 5, 2, 4, C.body);
    rect(94, y + 9, 4, 2, C.body);
    rect(94, y + 11, 2, 2, C.body);
    rect(94, y + 14, 2, 2, C.body);
    hand(81, 75);
  }
  if (state === "Error") {
    bubble(88, 2);
    rect(95, 5, 3, 8, C.body);
    rect(95, 15, 3, 3, C.body);
    rect(84, 64, 7, 4, "#7ec8ff");
    rect(85, 68, 5, 3, "#7ec8ff");
    hand(81, 79);
  }
  ctx.restore();
}

/** The small head-only Uni (16x16) for chat, buttons and the header. */
export function drawUniMini(c: Ctx, closed = false) {
  const R = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  c.clearRect(0, 0, 16, 16);
  R(1, 2, 6, 13, C.outline);
  R(9, 2, 6, 13, C.outline);
  R(1, 8, 14, 7, C.outline);
  R(2, 3, 4, 11, C.body);
  R(10, 3, 4, 11, C.body);
  R(2, 9, 12, 5, C.body);
  R(2, 3, 4, 1, C.shine);
  R(10, 3, 4, 1, C.shine);
  if (closed) {
    R(4, 11, 3, 1, C.ink);
    R(9, 11, 3, 1, C.ink);
  } else {
    R(5, 10, 2, 3, C.ink);
    R(9, 10, 2, 3, C.ink);
  }
}

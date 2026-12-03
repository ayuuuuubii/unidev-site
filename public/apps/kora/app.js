/* Kora AI assistant: chat with streamed answers, voice mode, image generation, prompt library */
(function () {
  var app = document.querySelector(".app");
  var $ = function (s, r) { return (r || app).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || app).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ic = function (name, size) { return '<i data-i="' + name + '"' + (size ? ' data-s="' + size + '"' : "") + "></i>"; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var fmt = function (s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); };

  /* ───────── Canned answers ───────── */
  var ANSWERS = {
    plan: {
      title: "Lisbon on a student budget",
      q: "Plan a 3-day trip to Lisbon on a student budget",
      blocks: [
        { p: "Here’s a 3-day Lisbon plan that stays under **€180**, hostel included." },
        { ol: [
          "**Day 1, Alfama and Baixa.** Get lost in the alleys, lunch at a tasca for about €12, then sunset from Miradouro da Graça. It’s free.",
          "**Day 2, Belém.** Tram 15 out, a pastel de nata where they were invented, then walk the river to LX Factory.",
          "**Day 3, Sintra.** The train from Rossio is about €5 return. Pick one palace, not three, and bring lunch."
        ] },
        { p: "Want me to turn this into a packing list, or find hostels near Rossio?" }
      ],
      follow: ["Make a packing list", "Find cheap hostels", "Add a food plan"]
    },
    code: {
      title: "Debounce fires twice",
      q: "My JavaScript debounce fires twice. Why?",
      blocks: [
        { p: "Every render creates a **new** debounced function, so each one keeps its own timer. Create it once and clear the old timeout:" },
        { code: "debounce.js", lines: [
          '<span class="k">function</span> <span class="f">debounce</span>(fn, wait = <span class="s">300</span>) {',
          '  <span class="k">let</span> t;',
          '  <span class="k">return</span> (...args) => {',
          '    <span class="f">clearTimeout</span>(t); <span class="c">// cancel the last call</span>',
          '    t = <span class="f">setTimeout</span>(() => fn(...args), wait);',
          "  };",
          "}",
          "",
          '<span class="c">// make it once, outside the render</span>',
          '<span class="k">const</span> onSearch = <span class="f">debounce</span>(q => <span class="f">fetchResults</span>(q));'
        ] },
        { p: "In React, wrap it in **useMemo** so the same function survives re-renders." }
      ],
      follow: ["Show the React version", "Add a cancel method", "Explain clearTimeout"]
    },
    mail: {
      title: "Email to my landlord",
      q: "Write an email asking my landlord to fix the heating",
      blocks: [
        { p: "Here’s a polite but firm draft:" },
        { p: "**Subject:** Heating not working in flat 3B" },
        { p: "Hello Mr Moreau, the heating in my flat stopped working on Monday and the rooms drop to 14°C at night. Could you send someone to look at it this week? I’m home after 5 pm on weekdays, or I can leave a key with the concierge." },
        { p: "Thank you for your help,\nLina Haddad" }
      ],
      follow: ["Make it more formal", "Translate to French", "Make it shorter"]
    }
  };
  function generic(q) {
    return {
      title: q.length > 34 ? q.slice(0, 32) + "…" : q,
      q: q,
      blocks: [
        { p: "Good one. Here’s how I’d approach it:" },
        { ol: [
          "**Start with the goal.** Say in one line what a good result looks like, so we know when we’re done.",
          "**Split it into small steps.** Three to five is plenty. Do the hardest one first, while you’re fresh.",
          "**Check as you go.** After each step, look back at the goal and cut anything that doesn’t serve it."
        ] },
        { p: "Tell me a bit more about your situation and I’ll make this specific to you." }
      ],
      follow: ["Give me an example", "Make it shorter", "Turn it into a checklist"]
    };
  }

  /* ───────── Composer ───────── */
  $$(".composer").forEach(function (c) {
    var input = $("[data-input]", c);
    input.addEventListener("input", function () { c.classList.toggle("has-text", input.value.trim().length > 0); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); submit(c); } });
    $("[data-send]", c).addEventListener("click", function () { submit(c); });
  });
  function submit(c) {
    var input = $("[data-input]", c);
    var q = input.value.trim();
    if (!q) return;
    input.value = ""; c.classList.remove("has-text");
    input.blur();
    var a = generic(q);
    if (App.current() === "chat") ask(a); else App.go("chat", { answer: a, fresh: true });
  }
  $$("[data-ask]").forEach(function (b) {
    b.addEventListener("click", function () { App.go("chat", { answer: ANSWERS[b.dataset.ask], fresh: true }); });
  });

  /* ───────── Chat thread ───────── */
  var thread = $("[data-thread]");
  var chatScr = $('[data-screen="chat"]');
  var run = 0; // bumps to cancel a running stream
  var used = 18;

  App.on("chat", function (el, data) {
    if (!data || data === "back") return;
    run++;
    thread.innerHTML = "";
    $("[data-chat-title]").textContent = data.answer.title;
    if (data.instant) { addUser(data.answer.q); renderAnswer(data.answer, false); }
    else gsap.delayedCall(0.35, function () { ask(data.answer); });
  });

  function scrollDown(smooth) {
    chatScr.scrollTo({ top: chatScr.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" });
  }
  function addUser(q) {
    var m = document.createElement("div");
    m.className = "msg me";
    m.textContent = q;
    thread.append(m);
    gsap.from(m, { y: 14, opacity: 0, duration: reduce ? 0 : 0.35, ease: "power3.out" });
    return m;
  }
  function ask(answer) {
    run++;
    addUser(answer.q);
    used = Math.min(40, used + 1);
    $("[data-usage]").textContent = used + " of 40";
    $(".meter i").style.setProperty("--p", (used / 40).toFixed(3));
    scrollDown(true);
    gsap.delayedCall(0.5, function () { renderAnswer(answer, true); });
  }
  function aiShell() {
    var m = document.createElement("div");
    m.className = "msg ai";
    m.innerHTML = '<div class="orb" aria-hidden="true"><i></i><i></i><i></i></div><div class="body"></div>';
    thread.append(m);
    return m;
  }

  // Streams the answer block by block, word by word. Instant when stream is false.
  function renderAnswer(answer, stream) {
    var my = run;
    var m = aiShell();
    var body = $(".body", m);
    var queue = [];
    answer.blocks.forEach(function (b) {
      if (b.p) queue.push({ kind: "p", text: b.p });
      if (b.ol) queue.push({ kind: "ol", items: b.ol });
      if (b.code) queue.push({ kind: "code", name: b.code, lines: b.lines });
    });
    if (!stream || reduce) {
      queue.forEach(function (b) { body.append(build(b)); });
      finish(m, answer);
      return;
    }
    var dot = document.createElement("span");
    dot.className = "typing-dot";
    body.append(dot);
    var qi = 0;
    function nextBlock() {
      if (my !== run) return;
      if (qi >= queue.length) { dot.remove(); finish(m, answer); return; }
      var b = queue[qi++];
      if (b.kind === "p") typeInto(body, "p", b.text, nextBlock);
      else if (b.kind === "ol") {
        var ol = document.createElement("ol");
        body.insertBefore(ol, dot);
        var li = 0;
        (function nextItem() {
          if (my !== run) return;
          if (li >= b.items.length) { nextBlock(); return; }
          typeInto(ol, "li", b.items[li++], nextItem);
        })();
      } else {
        var box = build({ kind: "code", name: b.name, lines: [] });
        body.insertBefore(box, dot);
        var pre = $("pre", box), ln = 0;
        (function nextLine() {
          if (my !== run) return;
          if (ln >= b.lines.length) { nextBlock(); return; }
          pre.innerHTML += (ln ? "\n" : "") + b.lines[ln++];
          scrollDown();
          gsap.delayedCall(0.07, nextLine);
        })();
      }
    }
    function typeInto(parent, tag, text, done) {
      var el = document.createElement(tag);
      parent === body ? body.insertBefore(el, dot) : parent.append(el);
      var words = text.split(/(\s+)/), i = 0;
      (function step() {
        if (my !== run) return;
        i += 2;
        el.textContent = words.slice(0, i).join("").replace(/\*\*/g, "");
        scrollDown();
        if (i < words.length) gsap.delayedCall(0.028 + Math.random() * 0.03, step);
        else { el.innerHTML = fmt(text).replace(/\n/g, "<br>"); gsap.delayedCall(0.12, done); }
      })();
    }
    gsap.delayedCall(0.6, nextBlock);
  }
  function build(b) {
    if (b.kind === "p") { var p = document.createElement("p"); p.innerHTML = fmt(b.text).replace(/\n/g, "<br>"); return p; }
    if (b.kind === "ol") { var ol = document.createElement("ol"); ol.innerHTML = b.items.map(function (t) { return "<li>" + fmt(t) + "</li>"; }).join(""); return ol; }
    var box = document.createElement("div");
    box.className = "code";
    box.innerHTML = "<header><span>" + esc(b.name) + '</span><button class="tap" data-copy-code>Copy</button></header><pre></pre>';
    $("pre", box).innerHTML = b.lines.join("\n");
    return box;
  }
  function finish(m, answer) {
    var body = $(".body", m);
    var acts = document.createElement("div");
    acts.className = "acts";
    acts.innerHTML =
      '<button class="tap" data-act="copy" aria-label="Copy answer">' + ic("copy") + "</button>" +
      '<button class="tap" data-act="up" aria-label="Good answer" aria-pressed="false">' + ic("thumbs-up") + "</button>" +
      '<button class="tap" data-act="down" aria-label="Bad answer" aria-pressed="false">' + ic("thumbs-down") + "</button>" +
      '<button class="tap" data-act="again" aria-label="Regenerate">' + ic("refresh-cw") + "</button>";
    var follow = document.createElement("div");
    follow.className = "follow";
    follow.innerHTML = answer.follow.map(function (f) { return '<button class="chip tap" data-follow>' + esc(f) + "</button>"; }).join("");
    body.append(acts, follow);
    App.icons(m);
    m._answer = answer;
    gsap.from([acts, follow], { opacity: 0, y: 8, stagger: 0.08, duration: reduce ? 0 : 0.35, ease: "power2.out" });
    scrollDown(true);
  }
  thread.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act],[data-follow],[data-copy-code]");
    if (!b) return;
    if (b.hasAttribute("data-copy-code")) { App.toast("Code copied", "copy"); return; }
    if (b.hasAttribute("data-follow")) { $$(".follow").forEach(function (f) { f.remove(); }); ask(generic(b.textContent)); return; }
    var m = b.closest(".msg");
    var act = b.dataset.act;
    if (act === "copy") App.toast("Answer copied", "copy");
    else if (act === "up" || act === "down") {
      var on = b.getAttribute("aria-pressed") !== "true";
      $$("[data-act=up],[data-act=down]", m).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", String(on));
      if (on) { gsap.fromTo(b, { scale: 0.7 }, { scale: 1, duration: 0.4, ease: "back.out(3)" }); App.toast("Thanks, that helps Kora learn", act === "up" ? "thumbs-up" : "thumbs-down"); }
    } else if (act === "again") {
      var a = m._answer;
      run++;
      gsap.to(m, { opacity: 0, height: 0, duration: reduce ? 0 : 0.25, onComplete: function () { m.remove(); renderAnswer(a, true); } });
    }
  });

  /* ───────── Voice ───────── */
  var vState = $("[data-v-state]"), vText = $("[data-v-text]"), orb = $("[data-orb]");
  var voiceTl = null, orbTween = null, muted = false;
  var SCRIPT = [
    { you: "Can you help me practise for a barista job interview tomorrow?", kora: "Of course. I’ll be the café manager. First question: why do you want to work here?" },
    { you: "I love the morning rush, and I already know latte art.", kora: "Nice start. Add one busy shift you handled well, and keep it under thirty seconds." }
  ];
  function orbMode(mode) {
    if (orbTween) orbTween.kill();
    if (reduce) return;
    if (mode === "listen") orbTween = gsap.to(orb, { scale: 1.06, duration: 0.35, repeat: -1, yoyo: true, ease: "sine.inOut", repeatRefresh: true });
    else if (mode === "think") orbTween = gsap.to(orb, { scale: 0.86, rotation: "+=180", duration: 1.2, repeat: -1, yoyo: true, ease: "sine.inOut" });
    else orbTween = gsap.to(orb, { scale: function () { return 1 + Math.random() * 0.14; }, duration: 0.18, repeat: -1, yoyo: true, repeatRefresh: true, ease: "sine.inOut" });
  }
  function type(tl, text, dur) {
    var o = { n: 0 };
    tl.to(o, { n: text.length, duration: dur, ease: "none", onUpdate: function () { vText.textContent = text.slice(0, Math.round(o.n)); } });
  }
  function startVoice() {
    stopVoice();
    vText.textContent = "";
    voiceTl = gsap.timeline({ repeat: -1, onUpdate: function () { if (App.current() !== "voice") stopVoice(); } });
    SCRIPT.forEach(function (x) {
      voiceTl.call(function () { vState.textContent = "Listening…"; vText.style.color = "var(--ink-2)"; orbMode("listen"); });
      type(voiceTl, x.you, x.you.length * 0.045);
      voiceTl.to({}, { duration: 0.5 });
      voiceTl.call(function () { vState.textContent = "Thinking…"; orbMode("think"); });
      voiceTl.to({}, { duration: 1.1 });
      voiceTl.call(function () { vState.textContent = "Speaking"; vText.style.color = "var(--ink)"; vText.textContent = ""; orbMode("speak"); });
      type(voiceTl, x.kora, x.kora.length * 0.05);
      voiceTl.to({}, { duration: 1.6 });
      voiceTl.call(function () { vText.textContent = ""; });
    });
  }
  function stopVoice() {
    if (voiceTl) voiceTl.kill();
    if (orbTween) orbTween.kill();
    voiceTl = orbTween = null;
    gsap.set(orb, { scale: 1, rotation: 0 });
  }
  App.on("voice", function (el, data) {
    muted = false;
    $("[data-mute]").setAttribute("aria-pressed", "false");
    gsap.delayedCall(0.4, startVoice);
  });
  ["home", "chat", "explore", "history", "profile", "image"].forEach(function (id) { App.on(id, stopVoice); });
  $("[data-mute]").addEventListener("click", function () {
    muted = !muted;
    this.setAttribute("aria-pressed", String(muted));
    this.innerHTML = ic(muted ? "mic-off" : "mic"); App.icons(this);
    if (!voiceTl) return;
    if (muted) { voiceTl.pause(); if (orbTween) orbTween.pause(); vState.textContent = "Your mic is off"; }
    else { voiceTl.resume(); if (orbTween) orbTween.resume(); }
  });
  $("[data-v-caption]").addEventListener("click", function () {
    var on = this.getAttribute("aria-pressed") !== "true";
    this.setAttribute("aria-pressed", String(on));
    vText.classList.toggle("off", !on);
  });

  /* ───────── Image generation ───────── */
  var style = "dusk", ratio = 1, gallery = $("[data-gallery]");
  $$("[data-style]").forEach(function (b) {
    b.addEventListener("click", function () {
      style = b.dataset.style;
      $$("[data-style]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
  });
  $$("[data-ratio]").forEach(function (b) {
    b.addEventListener("click", function () {
      ratio = parseFloat(b.dataset.ratio);
      $$("[data-ratio]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
  });
  var genBtn = $("[data-generate]");
  genBtn.addEventListener("click", generate);
  App.on("image", function (el, data) { if (data !== "back" && !gallery.children.length) gsap.delayedCall(0.5, generate); });

  function generate() {
    if (genBtn.disabled) return;
    genBtn.disabled = true;
    genBtn.lastChild.textContent = " Generating…";
    gallery.innerHTML = "";
    var seed = $("[data-img-prompt]").value.length;
    var shots = [];
    for (var i = 0; i < 4; i++) {
      var s = document.createElement("div");
      s.className = "shot load";
      s.style.setProperty("--ar", (1 / ratio).toFixed(3));
      gallery.append(s);
      shots.push(s);
    }
    gsap.from(shots, { scale: 0.92, opacity: 0, stagger: 0.06, duration: reduce ? 0 : 0.4, ease: "power3.out" });
    shots.forEach(function (s, i) {
      gsap.delayedCall(reduce ? 0 : 1.1 + i * 0.35, function () {
        var c = document.createElement("canvas");
        var w = 320, h = Math.round(320 * ratio);
        c.width = w; c.height = h;
        paint(c.getContext("2d"), w, h, style, seed * 7 + i * 131);
        s.append(c);
        s.insertAdjacentHTML("beforeend", '<button class="save tap" aria-label="Save image">' + ic("download") + "</button>");
        App.icons(s);
        s.classList.remove("load");
        gsap.from(c, { opacity: 0, scale: 1.08, filter: "blur(12px)", duration: reduce ? 0 : 0.7, ease: "power2.out" });
        if (i === 3) { genBtn.disabled = false; genBtn.lastChild.textContent = " Generate 4 more"; }
      });
    });
  }
  gallery.addEventListener("click", function (e) { if (e.target.closest(".save")) App.toast("Saved to Photos", "check"); });

  function rng(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
  var PALETTES = {
    dusk: ["#2b1b3d", "#8a3b5c", "#ff8a65", "#ffd29a", "#1a1226"],
    neon: ["#0b0820", "#2a0f4a", "#ff4fd8", "#3ef0ff", "#120a2e"],
    paper: ["#f4e9d8", "#f2b8a2", "#9fc9b5", "#4f7a8a", "#2f4858"],
    mono: ["#111", "#3a3a3a", "#8a8a8a", "#d9d9d9", "#050505"]
  };
  function paint(g, w, h, kind, seed) {
    var r = rng(seed), P = PALETTES[kind];
    var sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, P[0]); sky.addColorStop(0.55, P[1]); sky.addColorStop(1, P[2]);
    g.fillStyle = kind === "paper" ? P[0] : sky;
    g.fillRect(0, 0, w, h);
    var horizon = h * (0.55 + r() * 0.15);
    if (kind === "paper") {
      // layered paper hills
      for (var l = 0; l < 4; l++) {
        g.fillStyle = P[(l + 1) % P.length];
        g.shadowColor = "rgba(0,0,0,.18)"; g.shadowBlur = 10; g.shadowOffsetY = -3;
        g.beginPath(); g.moveTo(0, h);
        var base = h * (0.42 + l * 0.14), amp = 14 + r() * 20, ph = r() * 6;
        for (var x = 0; x <= w; x += 8) g.lineTo(x, base + Math.sin(x / (40 + l * 12) + ph) * amp);
        g.lineTo(w, h); g.closePath(); g.fill();
      }
      g.shadowColor = "transparent";
      g.fillStyle = "#f7c873"; g.beginPath(); g.arc(w * (0.25 + r() * 0.5), h * 0.22, 26 + r() * 10, 0, 7); g.fill();
      return;
    }
    // sun or moon
    var sx = w * (0.3 + r() * 0.4), sy = horizon - h * (0.28 + r() * 0.1);
    var glow = g.createRadialGradient(sx, sy, 4, sx, sy, w * 0.45);
    glow.addColorStop(0, kind === "mono" ? "rgba(255,255,255,.5)" : P[3]); glow.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.fillStyle = kind === "neon" ? P[2] : P[3];
    g.beginPath(); g.arc(sx, sy, 22 + r() * 16, 0, 7); g.fill();
    if (kind === "neon") {
      g.strokeStyle = P[3]; g.lineWidth = 1.2; g.globalAlpha = 0.6;
      for (var gy = horizon; gy < h; gy += (gy - horizon) * 0.25 + 6) { g.beginPath(); g.moveTo(0, gy); g.lineTo(w, gy); g.stroke(); }
      for (var gx = -w; gx < w * 2; gx += 30) { g.beginPath(); g.moveTo(w / 2, horizon); g.lineTo(gx, h); g.stroke(); }
      g.globalAlpha = 1;
    }
    // skyline
    g.fillStyle = P[4];
    var x0 = 0;
    while (x0 < w) {
      var bw = 14 + r() * 26, bh = 20 + r() * h * 0.28;
      g.fillRect(x0, horizon - bh, bw, bh + h);
      if (kind !== "mono") {
        g.fillStyle = kind === "neon" ? P[3] : P[3];
        g.globalAlpha = 0.55;
        for (var wy = horizon - bh + 6; wy < horizon - 4; wy += 9) for (var wx = x0 + 4; wx < x0 + bw - 4; wx += 7) if (r() > 0.6) g.fillRect(wx, wy, 3, 4);
        g.globalAlpha = 1; g.fillStyle = P[4];
      }
      x0 += bw + 2;
    }
    g.fillRect(0, horizon, w, h);
    // projector beam
    if (kind === "dusk" || kind === "mono") {
      var px = w * (0.15 + r() * 0.2), py = horizon - 8;
      var beam = g.createLinearGradient(px, py, w, h * 0.1);
      beam.addColorStop(0, "rgba(255,255,255,.55)"); beam.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = beam;
      g.beginPath(); g.moveTo(px, py); g.lineTo(w, h * 0.02); g.lineTo(w, h * 0.3); g.closePath(); g.fill();
    }
    // grain
    var img = g.getImageData(0, 0, w, h), d = img.data;
    for (var k = 0; k < d.length; k += 4) { var n = (r() - 0.5) * 18; d[k] += n; d[k + 1] += n; d[k + 2] += n; }
    g.putImageData(img, 0, 0);
  }

  /* ───────── Explore ───────── */
  var PROMPTS = [
    { cat: "work", t: "Summarise a long PDF", s: "The five points that actually matter", i: "file-text", c: "#7cc4ff" },
    { cat: "work", t: "Draft a meeting agenda", s: "30 minutes, three decisions", i: "list", c: "#ff8a65" },
    { cat: "work", t: "Reply to a tricky email", s: "Firm, friendly, under 100 words", i: "mail", c: "#c8a6ff", key: "mail" },
    { cat: "study", t: "Explain it like I’m 15", s: "Any topic, no jargon", i: "lightbulb", c: "#7ee0b5" },
    { cat: "study", t: "Quiz me before my exam", s: "Ten questions, one at a time", i: "target", c: "#ff8a65" },
    { cat: "study", t: "Fix my code", s: "Paste it, get the bug and the why", i: "code", c: "#7cc4ff", key: "code" },
    { cat: "write", t: "Sharpen my CV bullet points", s: "Numbers first, verbs that work", i: "pen-line", c: "#c8a6ff" },
    { cat: "write", t: "Write a wedding toast", s: "Two minutes, warm and a bit funny", i: "sparkles", c: "#ff8a65" },
    { cat: "life", t: "Plan meals for the week", s: "Under €40, one shop", i: "shopping-cart", c: "#7ee0b5" },
    { cat: "life", t: "Start running from zero", s: "Eight weeks to a 5 km", i: "footprints", c: "#7cc4ff" },
    { cat: "life", t: "Plan a 3-day trip", s: "Lisbon on a student budget", i: "calendar", c: "#ff8a65", key: "plan" }
  ];
  var cat = "all", pq = "", plist = $("[data-prompts]");
  function renderPrompts() {
    var q = pq.toLowerCase();
    var rows = PROMPTS.filter(function (p) { return (cat === "all" || p.cat === cat) && (!q || (p.t + " " + p.s).toLowerCase().indexOf(q) > -1); });
    plist.innerHTML = rows.length ? rows.map(function (p) {
      return '<li><button class="tap" data-p="' + PROMPTS.indexOf(p) + '"><span class="p-ic" style="--c:' + p.c + '">' + ic(p.i, 18) + "</span><span><b>" + esc(p.t) + "</b><small>" + esc(p.s) + "</small></span>" + ic("chevron-right", 18) + "</button></li>";
    }).join("") : '<li class="empty">No prompts match “' + esc(pq) + "”. Try another word.</li>";
    App.icons(plist);
  }
  $$("[data-cat]").forEach(function (b) {
    b.addEventListener("click", function () {
      cat = b.dataset.cat;
      $$("[data-cat]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      renderPrompts();
      gsap.from($$("li", plist), { y: 10, opacity: 0, stagger: 0.03, duration: reduce ? 0 : 0.3, ease: "power2.out" });
    });
  });
  $("[data-pq]").addEventListener("input", function () { pq = this.value.trim(); renderPrompts(); });
  plist.addEventListener("click", function (e) {
    var b = e.target.closest("[data-p]");
    if (!b) return;
    var p = PROMPTS[+b.dataset.p];
    App.go("chat", { answer: p.key ? ANSWERS[p.key] : generic(p.t + ": " + p.s.toLowerCase()), fresh: true });
  });
  renderPrompts();

  /* ───────── History ───────── */
  var HIST = [
    { day: "Today", t: "Lisbon on a student budget", s: "Day 3, Sintra. Pick one palace, not three.", i: "calendar", key: "plan" },
    { day: "Today", t: "Debounce fires twice", s: "Make it once, outside the render.", i: "code", key: "code" },
    { day: "Yesterday", t: "Email to my landlord", s: "Heating not working in flat 3B", i: "mail", key: "mail" },
    { day: "Yesterday", t: "Spanish verbs quiz", s: "8 of 10. Review the preterite.", i: "target" },
    { day: "Previous 7 days", t: "CV for a barista job", s: "Served 200 covers a shift at…", i: "pen-line" },
    { day: "Previous 7 days", t: "Meal plan under €40", s: "Batch-cook the lentils on Sunday.", i: "shopping-cart" },
    { day: "Previous 7 days", t: "Inflation, explained simply", s: "Your €10 buys a bit less each year.", i: "lightbulb" },
    { day: "Previous 7 days", t: "Wedding toast for Sam", s: "Start with the camping story.", i: "sparkles" }
  ];
  var hq = "", histEl = $("[data-hist]");
  function renderHist() {
    var q = hq.toLowerCase();
    var rows = HIST.filter(function (h) { return !q || (h.t + " " + h.s).toLowerCase().indexOf(q) > -1; });
    if (!HIST.length) { histEl.innerHTML = '<p class="empty">No chats yet. Ask Kora something from the Kora tab.</p>'; return; }
    if (!rows.length) { histEl.innerHTML = '<p class="empty">No chats match “' + esc(hq) + "”.</p>"; return; }
    var html = "", day = null;
    rows.forEach(function (h) {
      if (h.day !== day) { if (day) html += "</ul>"; day = h.day; html += '<p class="day">' + day + '</p><ul class="hist">'; }
      html += '<li><button class="tap" data-h="' + HIST.indexOf(h) + '"><span class="h-ic">' + ic(h.i) + "</span><span><b>" + esc(h.t) + "</b><small>" + esc(h.s) + "</small></span></button></li>";
    });
    histEl.innerHTML = html + "</ul>";
    App.icons(histEl);
  }
  $("[data-hq]").addEventListener("input", function () { hq = this.value.trim(); renderHist(); });
  histEl.addEventListener("click", function (e) {
    var b = e.target.closest("[data-h]");
    if (!b) return;
    var h = HIST[+b.dataset.h];
    var a = h.key ? ANSWERS[h.key] : generic(h.t);
    App.go("chat", { answer: Object.assign({}, a, { title: h.t }), instant: true });
  });
  $("[data-new-chat]").addEventListener("click", function () {
    App.tab("home");
    gsap.delayedCall(0.45, function () { $('[data-composer="home"] [data-input]').focus(); });
  });
  renderHist();

  /* ───────── Sheets ───────── */
  $$("[data-model]").forEach(function (b) {
    b.addEventListener("click", function () {
      var name = b.dataset.model;
      $$("[data-model]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      $("[data-model-name]").textContent = name;
      $("[data-model-row]").textContent = name;
      App.close(function () { App.toast("Switched to " + name, "sparkles"); });
    });
  });
  $$("[data-voice]").forEach(function (b) {
    b.addEventListener("click", function () {
      $$("[data-voice]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      $("[data-voice-row]").textContent = b.dataset.voice;
      App.toast(b.dataset.voice + " will speak in voice chats", "volume-2");
    });
  });
  $$("[data-attach]").forEach(function (b) {
    b.addEventListener("click", function () {
      var label = { photo: "Photo added", file: "File added", camera: "Scan added" }[b.dataset.attach];
      App.close(function () { App.toast(label, "paperclip"); });
    });
  });
  $$("[data-plan]").forEach(function (b) {
    b.addEventListener("click", function () { $$("[data-plan]").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); }); });
  });
  $("[data-subscribe]").addEventListener("click", function () {
    App.close(function () {
      App.toast("Your 7-day Plus trial has started", "crown");
      $(".me .muted").textContent = "lina@kora.example · Plus trial";
      var up = $(".upsell");
      $("b", up).textContent = "You’re on Kora Plus";
      $("small", up).textContent = "Trial ends in 7 days";
      $("[data-usage]").textContent = "Unlimited";
      $(".meter i").style.setProperty("--p", "1");
    });
  });
  $("[data-copy-link]").addEventListener("click", function () { App.close(function () { App.toast("Link copied", "copy"); }); });
  $("[data-clear]").addEventListener("click", function () {
    HIST.length = 0;
    renderHist();
    App.close(function () { App.toast("All chats cleared", "trash-2"); });
  });

  /* ───────── First load ───────── */
  if (!reduce) {
    gsap.from(".hero > *", { y: 18, opacity: 0, stagger: 0.12, duration: 0.8, ease: "power3.out", delay: 0.2 });
    gsap.from(".idea", { y: 22, opacity: 0, stagger: 0.07, duration: 0.7, ease: "power3.out", delay: 0.45, clearProps: "transform,opacity" });
    gsap.from('[data-composer="home"]', { y: 30, opacity: 0, duration: 0.7, ease: "power3.out", delay: 0.7 });
  }
})();

/* Stride fitness: activity rings, plans, a guided workout player with an animated coach figure, progress charts */
(function () {
  var app = document.querySelector(".app");
  var $ = function (s, r) { return (r || app).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || app).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ic = function (name, size) { return '<i data-i="' + name + '"' + (size ? ' data-s="' + size + '"' : "") + "></i>"; };
  var NS = "http://www.w3.org/2000/svg";

  $$(".rings circle, .t-arc").forEach(function (c) { c.setAttribute("pathLength", "100"); });

  /* ───────── The coach figure: 11 joints, two key poses per move ───────── */
  var J = ["h", "n", "p", "e1", "w1", "e2", "w2", "k1", "f1", "k2", "f2"];
  function P(a) { var o = {}; J.forEach(function (k, i) { o[k + "x"] = a[i * 2]; o[k + "y"] = a[i * 2 + 1]; }); return o; }
  var STAND = [120, 40, 120, 58, 120, 110, 136, 84, 142, 108, 104, 84, 98, 108, 128, 145, 132, 180, 112, 145, 108, 180];
  var POSES = {
    squat: [STAND, [106, 72, 110, 90, 134, 134, 132, 104, 158, 100, 128, 106, 154, 104, 112, 140, 122, 180, 108, 142, 116, 180]],
    pushup: [[178, 132, 164, 138, 110, 150, 164, 158, 164, 180, 160, 158, 160, 180, 84, 164, 58, 178, 86, 166, 60, 180],
             [180, 158, 166, 164, 112, 170, 150, 160, 164, 180, 146, 162, 160, 180, 85, 175, 58, 179, 87, 176, 60, 180]],
    lunge: [STAND, [118, 64, 118, 82, 118, 130, 128, 106, 132, 128, 110, 106, 106, 128, 146, 142, 148, 180, 104, 166, 82, 180]],
    jack: [STAND, [120, 34, 120, 52, 120, 104, 140, 40, 150, 18, 100, 40, 90, 18, 136, 140, 152, 176, 104, 140, 88, 176]],
    press: [[120, 40, 120, 58, 120, 110, 150, 72, 148, 48, 90, 72, 92, 48, 128, 145, 132, 180, 112, 145, 108, 180],
            [120, 40, 120, 58, 120, 110, 148, 42, 144, 16, 92, 42, 96, 16, 128, 145, 132, 180, 112, 145, 108, 180]],
    plank: [[176, 140, 162, 146, 110, 152, 160, 176, 184, 178, 156, 176, 180, 178, 84, 164, 58, 178, 86, 166, 60, 180],
            [176, 144, 162, 150, 110, 158, 160, 176, 184, 178, 156, 176, 180, 178, 84, 167, 58, 178, 86, 169, 60, 180]],
    run: [[124, 40, 122, 58, 116, 108, 136, 78, 150, 64, 104, 82, 96, 98, 138, 130, 128, 162, 104, 142, 84, 168],
          [124, 42, 122, 60, 116, 110, 104, 82, 96, 98, 136, 78, 150, 64, 102, 140, 88, 170, 138, 130, 130, 162]],
    stretch: [STAND, [108, 46, 112, 62, 120, 112, 100, 40, 86, 20, 106, 38, 92, 16, 132, 146, 142, 180, 110, 146, 100, 180]]
  };
  var TEMPO = { squat: 0.9, pushup: 0.75, lunge: 1, jack: 0.42, press: 0.8, plank: 1.6, run: 0.32, stretch: 1.4 };

  function Figure(svg) {
    svg.innerHTML = "";
    var ground = document.createElementNS(NS, "line");
    ground.setAttribute("class", "ground");
    ground.setAttribute("x1", 30); ground.setAttribute("x2", 210); ground.setAttribute("y1", 186); ground.setAttribute("y2", 186);
    svg.append(ground);
    var path = document.createElementNS(NS, "path");
    var head = document.createElementNS(NS, "circle");
    head.setAttribute("r", 14);
    svg.append(path, head);
    var st = P(STAND), tween = null;
    function draw() {
      var s = st;
      path.setAttribute("d",
        "M" + s.nx + " " + s.ny + "L" + s.px + " " + s.py +
        "M" + s.nx + " " + s.ny + "L" + s.e1x + " " + s.e1y + "L" + s.w1x + " " + s.w1y +
        "M" + s.nx + " " + s.ny + "L" + s.e2x + " " + s.e2y + "L" + s.w2x + " " + s.w2y +
        "M" + s.px + " " + s.py + "L" + s.k1x + " " + s.k1y + "L" + s.f1x + " " + s.f1y +
        "M" + s.px + " " + s.py + "L" + s.k2x + " " + s.k2y + "L" + s.f2x + " " + s.f2y);
      head.setAttribute("cx", s.hx); head.setAttribute("cy", s.hy);
    }
    draw();
    var api = {
      kind: null,
      stop: function () { if (tween) tween.kill(); tween = null; },
      pose: function (arr, dur) {
        api.stop();
        if (!dur || reduce) { Object.assign(st, P(arr)); draw(); return; }
        tween = gsap.to(st, Object.assign({ duration: dur, ease: "power2.inOut", onUpdate: draw }, P(arr)));
      },
      loop: function (kind, onRep) {
        api.stop();
        api.kind = kind;
        var pp = POSES[kind];
        if (reduce) { api.pose(pp[1]); return; }
        var half = 0;
        tween = gsap.timeline({ repeat: -1 })
          .to(st, Object.assign({ duration: 0.35, ease: "power2.inOut", onUpdate: draw }, P(pp[0])))
          .to(st, Object.assign({ duration: TEMPO[kind], ease: "sine.inOut", onUpdate: draw, repeat: -1, yoyo: true,
            onRepeat: function () { half++; if (half % 2 === 0 && onRep) onRep(); } }, P(pp[1])));
      },
      pause: function () { if (tween) tween.pause(); },
      resume: function () { if (tween) tween.resume(); }
    };
    return api;
  }

  /* ───────── Plans ───────── */
  var M = function (name, kind, secs) { return { name: name, kind: kind, secs: secs }; };
  var PLANS = {
    upper: { name: "Upper body power", kind: "strength", c: "var(--train)", mins: 32, kcal: 280, week: "Week 3 of 6", prog: 0.42,
      sub: "Push, press and hold. Builds shoulders, chest and a core that keeps up.",
      moves: [M("Push-ups", "pushup", 40), M("Shoulder press", "press", 40), M("Plank hold", "plank", 30), M("Jumping jacks", "jack", 30), M("Squats", "squat", 40), M("Lunges", "lunge", 40)] },
    legs: { name: "Legs and glutes", kind: "strength", c: "#ffb59f", mins: 28, kcal: 250, week: "Week 1 of 4", prog: 0.12,
      sub: "Squats and lunges at a steady tempo, then a plank to finish.",
      moves: [M("Squats", "squat", 45), M("Reverse lunges", "lunge", 45), M("Jumping jacks", "jack", 30), M("Pulse squats", "squat", 40), M("Walking lunges", "lunge", 40), M("Plank hold", "plank", 40)] },
    run: { name: "Couch to 5 km", kind: "cardio", c: "var(--steps)", mins: 30, kcal: 310, week: "Week 5 of 8", prog: 0.6,
      sub: "Jog, walk, repeat. Eight weeks from the sofa to your first 5 km.",
      moves: [M("Easy jog", "run", 60), M("Jumping jacks", "jack", 30), M("Fast strides", "run", 45), M("Easy jog", "run", 60), M("Cool-down stretch", "stretch", 40)] },
    hiit: { name: "20-minute burn", kind: "cardio", c: "#ffd34d", mins: 20, kcal: 240, week: "Any day", prog: 0,
      sub: "Short, loud and done before your coffee cools.",
      moves: [M("Jumping jacks", "jack", 40), M("Squat jumps", "squat", 40), M("Push-ups", "pushup", 40), M("High knees", "run", 40), M("Lunges", "lunge", 40), M("Plank hold", "plank", 40)] },
    flow: { name: "Morning mobility", kind: "mobility", c: "#d6c6ff", mins: 12, kcal: 60, week: "Daily", prog: 0.8,
      sub: "Loosen hips, back and shoulders in twelve calm minutes.",
      moves: [M("Side reach", "stretch", 40), M("Lunge stretch", "lunge", 45), M("Side reach", "stretch", 40), M("Plank hold", "plank", 30), M("Overhead reach", "press", 40)] },
    core: { name: "Core in 15", kind: "strength", c: "#9ee6c8", mins: 15, kcal: 120, week: "Week 2 of 4", prog: 0.3,
      sub: "Four moves, three rounds. Your back will thank you.",
      moves: [M("Plank hold", "plank", 40), M("Push-ups", "pushup", 30), M("Plank hold", "plank", 40), M("Jumping jacks", "jack", 30)] }
  };
  var kindFilter = "all", listEl = $("[data-plans]");
  function renderPlans() {
    var ids = Object.keys(PLANS).filter(function (id) { return kindFilter === "all" || PLANS[id].kind === kindFilter; });
    listEl.innerHTML = ids.map(function (id) {
      var p = PLANS[id];
      return '<button class="pcard tap" data-plan="' + id + '"><span class="p-art" style="--c:' + p.c + '"><svg class="fig" viewBox="0 0 240 200" aria-hidden="true"></svg></span>' +
        '<span class="p-txt"><small>' + p.week + "</small><b>" + p.name + '</b><span class="p-meta">' + p.mins + " min · " + p.moves.length + " moves</span>" +
        '<span class="bar-p"><i style="--p:' + p.prog + '"></i></span></span></button>';
    }).join("");
    $$(".pcard", listEl).forEach(function (b) {
      var p = PLANS[b.dataset.plan];
      Figure($("svg", b)).pose(POSES[p.moves[0].kind][1]);
    });
  }
  $$("[data-kind]").forEach(function (b) {
    b.addEventListener("click", function () {
      kindFilter = b.dataset.kind;
      $$("[data-kind]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      renderPlans();
      gsap.from($$(".pcard", listEl), { y: 14, opacity: 0, stagger: 0.05, duration: reduce ? 0 : 0.35, ease: "power2.out" });
    });
  });
  listEl.addEventListener("click", function (e) { var b = e.target.closest("[data-plan]"); if (b) App.go("plan", b.dataset.plan); });
  renderPlans();

  /* ───────── Plan detail ───────── */
  var planFig = Figure($('[data-fig="plan"]')), curPlan = "upper";
  App.on("plan", function (el, id) {
    if (id === "back") { planFig.loop(PLANS[curPlan].moves[0].kind); return; }
    curPlan = id || "upper";
    var p = PLANS[curPlan];
    $("[data-p-hero]").style.setProperty("--c", p.c);
    $("[data-p-kind]").textContent = p.kind.charAt(0).toUpperCase() + p.kind.slice(1) + " · " + p.week;
    $("[data-p-name]").textContent = p.name;
    $("[data-p-sub]").textContent = p.sub;
    $("[data-p-mins]").textContent = p.mins;
    $("[data-p-moves]").textContent = p.moves.length;
    $("[data-p-kcal]").textContent = p.kcal;
    $("[data-p-list]").innerHTML = p.moves.map(function (m) {
      return "<li><span><b>" + m.name + "</b><small>" + (m.kind === "plank" ? "Hold " : "Work ") + m.secs + " s · rest 10 s</small></span></li>";
    }).join("");
    $("[data-save-plan]").setAttribute("aria-pressed", "false");
    planFig.loop(p.moves[0].kind);
  });
  $("[data-p-start]").addEventListener("click", function () { App.go("player", curPlan, { modal: true }); });
  $("[data-save-plan]").addEventListener("click", function () {
    var on = this.getAttribute("aria-pressed") !== "true";
    this.setAttribute("aria-pressed", String(on));
    gsap.fromTo(this, { scale: 0.7 }, { scale: 1, duration: 0.45, ease: "back.out(3)" });
    App.toast(on ? "Saved to your plans" : "Removed from your plans", "heart");
  });
  $("[data-open-plan]").addEventListener("click", function (e) {
    if (e.target.closest("[data-start]")) { curPlan = "upper"; App.go("player", "upper", { modal: true }); return; }
    App.go("plan", "upper");
  });

  /* ───────── Workout player ───────── */
  var fig = Figure($('[data-fig="player"]'));
  var S = null; // session
  var arc = $("[data-t-arc]"), secsEl = $("[data-secs]"), repsEl = $("[data-reps]"), timerBox = $(".timer");
  function startWorkout(id) {
    stopTicker();
    var p = PLANS[id];
    S = { id: id, plan: p, idx: 0, phase: "work", left: 0, total: 0, playing: true, reps: 0, allReps: 0, token: 0 };
    $("[data-pl-title]").textContent = p.name;
    $("[data-segs]").innerHTML = p.moves.map(function () { return "<i></i>"; }).join("");
    setToggle(true);
    beginMove(0);
  }
  function beginMove(i) {
    var p = S.plan, m = p.moves[i];
    S.idx = i; S.phase = "work"; S.total = S.left = m.secs; S.reps = 0;
    $("[data-phase]").textContent = m.kind === "plank" ? "Hold" : "Work";
    $("[data-phase]").classList.remove("rest");
    timerBox.classList.remove("rest");
    $("[data-set]").textContent = "Move " + (i + 1) + " of " + p.moves.length;
    $("[data-move]").textContent = m.name;
    repsEl.textContent = m.kind === "plank" ? "–" : "0";
    $(".reps small").textContent = m.kind === "plank" ? "hold still" : "reps";
    var nx = p.moves[i + 1];
    $("[data-up-next]").textContent = nx ? "Next: " + nx.name : "Last move. Finish strong.";
    gsap.fromTo([$("[data-move]"), $("[data-set]")], { y: 12, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: reduce ? 0 : 0.4, ease: "power3.out" });
    $$("[data-segs] i").forEach(function (s, k) { s.style.setProperty("--p", k < i ? 1 : 0); });
    fig.loop(m.kind, function () {
      if (!S || S.phase !== "work" || m.kind === "plank") return;
      S.reps++; S.allReps++;
      repsEl.textContent = S.reps;
      gsap.fromTo(repsEl, { scale: 1.25 }, { scale: 1, duration: 0.3, ease: "back.out(3)" });
    });
    if (!S.playing) fig.pause();
    paintTimer(true);
    schedule();
  }
  function beginRest() {
    var nx = S.plan.moves[S.idx + 1];
    S.phase = "rest"; S.total = S.left = 10;
    $("[data-phase]").textContent = "Rest";
    $("[data-phase]").classList.add("rest");
    timerBox.classList.add("rest");
    $("[data-set]").textContent = "Up next";
    $("[data-move]").textContent = nx.name;
    $("[data-up-next]").textContent = "Breathe. Shake it out.";
    fig.pose(STAND, 0.5);
    paintTimer(true);
    schedule();
  }
  function paintTimer(reset) {
    secsEl.textContent = S.left;
    var off = 100 - (100 * S.left) / S.total;
    if (reset || reduce) gsap.set(arc, { strokeDashoffset: off });
    else gsap.to(arc, { strokeDashoffset: off, duration: 1, ease: "none" });
    if (S.phase === "work") {
      var seg = $$("[data-segs] i")[S.idx];
      if (seg) seg.style.setProperty("--p", (1 - S.left / S.total).toFixed(3));
    }
  }
  function schedule() {
    stopTicker();
    if (!S || !S.playing) return;
    var tok = S.token;
    S.call = gsap.delayedCall(1, function () { if (S && tok === S.token) tick(); });
  }
  function stopTicker() { if (S) { S.token++; if (S.call) S.call.kill(); } }
  function tick() {
    S.left--;
    if (S.left > 0) { paintTimer(); schedule(); return; }
    paintTimer();
    if (S.phase === "work") {
      if (S.idx + 1 < S.plan.moves.length) beginRest();
      else finish();
    } else beginMove(S.idx + 1);
  }
  function setToggle(playing) {
    var b = $("[data-toggle]");
    b.innerHTML = ic(playing ? "pause" : "play", 28);
    b.setAttribute("aria-label", playing ? "Pause" : "Resume");
    App.icons(b);
  }
  $("[data-toggle]").addEventListener("click", function () {
    if (!S) return;
    S.playing = !S.playing;
    setToggle(S.playing);
    if (S.playing) { fig.resume(); schedule(); } else { fig.pause(); stopTicker(); }
  });
  $("[data-next]").addEventListener("click", function () {
    if (!S) return;
    if (S.idx + 1 < S.plan.moves.length) beginMove(S.idx + 1); else finish();
  });
  $("[data-prev]").addEventListener("click", function () { if (S) beginMove(Math.max(0, S.phase === "rest" ? S.idx : S.idx - 1)); });
  $$("[data-rep]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!S || S.plan.moves[S.idx].kind === "plank" || S.phase !== "work") return;
      var d = +b.dataset.rep;
      if (S.reps + d < 0) return;
      S.reps += d; S.allReps += d;
      repsEl.textContent = S.reps;
    });
  });
  $("[data-sound]").addEventListener("click", function () {
    var on = this.getAttribute("aria-pressed") !== "true";
    this.setAttribute("aria-pressed", String(on));
    App.toast(on ? "Voice coach on" : "Voice coach muted", "volume-2");
  });
  $("[data-quit]").addEventListener("click", function () {
    if (!S) { App.back(); return; }
    if (S.idx === 0 && S.left > S.total - 4) { endWorkout(); App.back(); return; }
    $("[data-quit-done]").textContent = S.idx;
    S.wasPlaying = S.playing;
    if (S.playing) $("[data-toggle]").click();
    App.sheet("quit");
  });
  $("[data-quit-yes]").addEventListener("click", function () {
    var done = S ? S.idx : 0;
    endWorkout();
    App.close(function () { App.back(); gsap.delayedCall(0.4, function () { App.toast("Saved " + done + " finished moves", "check"); }); });
  });
  App.on("sheet:quit", function () {});
  function endWorkout() { stopTicker(); fig.stop(); S = null; }
  function finish() {
    var p = S.plan, reps = S.allReps;
    endWorkout();
    $$("[data-segs] i").forEach(function (s) { s.style.setProperty("--p", 1); });
    $("[data-d-min]").textContent = p.mins;
    $("[data-d-kcal]").textContent = p.kcal;
    $("[data-d-reps]").textContent = Math.max(reps, 12);
    $(".share-card b").textContent = p.name;
    $(".share-card span").textContent = p.mins + " min · " + p.kcal + " kcal · day 13";
    trained += p.mins; burned += p.kcal; worked = true;
    App.go("done", null, { replace: true });
  }
  App.on("player", function (el, id) { if (id && id !== "back") startWorkout(id); });
  ["today", "plans", "progress", "profile"].forEach(function (id) { App.on(id, function () { if (S) endWorkout(); }); });

  /* ───────── Done ───────── */
  App.on("done", function (el) {
    if (reduce) return;
    gsap.fromTo(".medal", { scale: 0, rotation: -30 }, { scale: 1, rotation: 0, duration: 0.9, ease: "elastic.out(1, 0.5)", delay: 0.25 });
    gsap.from(".done-in > :not(.medal)", { y: 18, opacity: 0, stagger: 0.07, duration: 0.5, ease: "power3.out", delay: 0.45 });
    var colors = ["#c4f230", "#ff5a36", "#3fb8ff", "#ffffff", "#d6c6ff"];
    for (var i = 0; i < 36; i++) {
      var c = document.createElement("i");
      c.style.cssText = "position:absolute;z-index:5;top:-12px;left:" + (Math.random() * 100) + "%;width:8px;height:14px;border-radius:2px;pointer-events:none;background:" + colors[i % colors.length];
      el.append(c);
      gsap.to(c, { y: 700 + Math.random() * 200, x: (Math.random() - 0.5) * 140, rotation: Math.random() * 720, duration: 1.8 + Math.random() * 1.4, delay: 0.2 + Math.random() * 0.5, ease: "power1.in", onComplete: c.remove.bind(c) });
    }
  });
  $$("[data-feel]").forEach(function (b) {
    b.addEventListener("click", function () { $$("[data-feel]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); });
  });
  $("[data-finish]").addEventListener("click", function () { App.home("today"); });
  $$("[data-share-to]").forEach(function (b) {
    b.addEventListener("click", function () { App.close(function () { App.toast(b.dataset.shareTo === "Copy link" ? "Link copied" : "Shared to " + b.dataset.shareTo, "check"); }); });
  });

  /* ───────── Today: rings, counters, water ───────── */
  var goal = 620, burned = 486, trained = 34, steps = 7842, worked = false;
  var todayFig = Figure($('[data-fig="today"]'));
  todayFig.loop("pushup");
  function animateToday() {
    var pct = { move: burned / goal, train: trained / 45, steps: steps / 10000 };
    $$("[data-ring]").forEach(function (r, i) {
      var to = 100 - Math.min(1, pct[r.dataset.ring]) * 100;
      if (reduce) gsap.set(r, { strokeDashoffset: to });
      else gsap.fromTo(r, { strokeDashoffset: 100 }, { strokeDashoffset: to, duration: 1.6, delay: 0.15 + i * 0.12, ease: "power3.out" });
    });
    var vals = [burned, trained, steps];
    $$("[data-count]").forEach(function (el, i) {
      var o = { v: 0 }, sep = el.hasAttribute("data-sep");
      gsap.to(o, { v: vals[i], duration: reduce ? 0 : 1.6, delay: 0.15 + i * 0.12, ease: "power3.out", onUpdate: function () { var n = Math.round(o.v); el.textContent = sep ? n.toLocaleString("en-US") : n; } });
    });
    if (worked) {
      var today = $(".week .today");
      today.classList.add("done");
      $(".st-head b").textContent = "13-day streak";
      $(".st-head small").textContent = "Done for today. See you tomorrow.";
      $(".wcard small").textContent = "Done · " + trained + " min trained today";
    }
  }
  App.on("today", function (el, data) { if (data !== "back") animateToday(); });

  var water = 5;
  function renderWater() {
    $("[data-water]").textContent = water;
    $("[data-glasses]").innerHTML = new Array(8).fill(0).map(function (_, i) { return '<i class="' + (i < water ? "full" : "") + '"></i>'; }).join("");
  }
  $("[data-water-add]").addEventListener("click", function () {
    if (water >= 8) { App.toast("You’ve hit your water goal today", "droplet"); return; }
    water++;
    renderWater();
    var g = $$("[data-glasses] i")[water - 1];
    gsap.from(g, { scaleY: 0.4, transformOrigin: "bottom", duration: 0.45, ease: "back.out(2.5)" });
    if (water === 8) App.toast("Water goal done. Nice.", "droplet");
  });
  renderWater();

  /* ───────── Goal sheet ───────── */
  var range = $("[data-goal-range]");
  range.addEventListener("input", function () { $("[data-goal-val]").textContent = range.value; });
  App.on("sheet:goal", function () { range.value = goal; $("[data-goal-val]").textContent = goal; });
  $("[data-goal-save]").addEventListener("click", function () {
    goal = +range.value;
    $$("[data-goal]").forEach(function (g) { g.textContent = goal; });
    App.close(function () {
      App.toast("Move goal set to " + goal + " kcal", "target");
      if (App.current() === "today") animateToday();
    });
  });

  /* ───────── Progress ───────── */
  var RANGES = {
    week: { label: "Minutes trained this week", total: 211, delta: "+18% on last week", max: 60,
      bars: [["M", 32], ["T", 45], ["W", 0], ["T", 28], ["F", 52], ["S", 20], ["S", 34]] },
    month: { label: "Minutes trained per week", total: 756, delta: "+9% on last month", max: 240,
      bars: [["W1", 180], ["W2", 205], ["W3", 160], ["W4", 211]] }
  };
  var rangeKey = "week";
  function renderBars() {
    var r = RANGES[rangeKey], bars = r.bars.slice();
    if (rangeKey === "week") bars[6] = ["S", 34 + (worked ? trained - 34 : 0)];
    var total = bars.reduce(function (a, b) { return a + b[1]; }, 0);
    var hi = Math.max.apply(null, bars.map(function (b) { return b[1]; }));
    $("[data-range-label]").textContent = r.label;
    $("[data-delta]").textContent = r.delta;
    var chart = $("[data-bars]");
    chart.style.setProperty("--n", bars.length);
    chart.innerHTML = bars.map(function (b, i) {
      var cls = i === bars.length - 1 ? "now" : b[1] === hi ? "hi" : "";
      return '<span class="' + cls + '"><i style="--h:' + Math.min(1, b[1] / r.max).toFixed(3) + '"></i>' + b[0] + "</span>";
    }).join("");
    var o = { v: 0 }, out = $("[data-total]");
    gsap.to(o, { v: total, duration: reduce ? 0 : 1, ease: "power2.out", onUpdate: function () { out.textContent = Math.round(o.v); } });
    if (!reduce) gsap.from($$("i", chart), { scaleY: 0, stagger: 0.05, duration: 0.7, ease: "power3.out" });
  }
  var WEIGHTS = [75.8, 75.6, 75.9, 75.4, 75.2, 75.3, 74.9, 74.8, 74.9, 74.6, 74.4, 74.2];
  function renderLine() {
    var w = 300, h = 100, lo = 73.8, hi = 76.2;
    var pts = WEIGHTS.map(function (v, i) { return [(i / (WEIGHTS.length - 1)) * w, 6 + (1 - (v - lo) / (hi - lo)) * (h - 12)]; });
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("");
    var stroke = $("[data-stroke]"), area = $("[data-area]"), dot = $("[data-dot]");
    stroke.setAttribute("d", d);
    area.setAttribute("d", d + "L" + w + " 110L0 110Z");
    var last = pts[pts.length - 1];
    dot.setAttribute("cx", last[0]); dot.setAttribute("cy", last[1]);
    if (reduce) return;
    var len = stroke.getTotalLength();
    gsap.fromTo(stroke, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut" });
    gsap.fromTo(area, { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 0.8 });
    gsap.fromTo(dot, { scale: 0, transformOrigin: "center", transformBox: "fill-box" }, { scale: 1, duration: 0.5, delay: 1.3, ease: "back.out(3)" });
  }
  $$("[data-range]").forEach(function (b) {
    b.addEventListener("click", function () {
      rangeKey = b.dataset.range;
      $$("[data-range]").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
      renderBars();
    });
  });
  App.on("progress", function (el, data) { if (data !== "back") { renderBars(); renderLine(); } });

  /* ───────── Profile ───────── */
  $("[data-connect]").addEventListener("click", function () {
    var st = $("[data-connect-state]");
    var on = st.textContent !== "Connected";
    st.textContent = on ? "Connected" : "Connect";
    st.classList.toggle("on", on);
    App.toast(on ? "Health app connected. Steps sync every hour." : "Health app disconnected", "heart-pulse");
  });

  /* ───────── First load ───────── */
  animateToday();
  if (!reduce) {
    gsap.from(".top, .rings-card, .row-head, .wcard, .streak, .minis", { y: 20, opacity: 0, stagger: 0.07, duration: 0.7, ease: "power3.out", delay: 0.1, clearProps: "transform,opacity" });
  }
})();

/* Wayfare flight booking app: behaviour. Airlines are invented for the demo. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var D = reduce ? 0 : 1;
  var ic = function (n, s) { return App.svg(n).replace("<svg", '<svg class="ic" style="width:' + (s || 18) + "px;height:" + (s || 18) + 'px"'); };

  var AP = {
    CMN: ["Casablanca", "Mohammed V International", "Morocco", 0],
    RAK: ["Marrakech", "Menara", "Morocco", 1],
    LIS: ["Lisbon", "Humberto Delgado", "Portugal", 6],
    MAD: ["Madrid", "Barajas", "Spain", 5],
    CDG: ["Paris", "Charles de Gaulle", "France", 9],
    LHR: ["London", "Heathrow", "United Kingdom", 10],
    AMS: ["Amsterdam", "Schiphol", "Netherlands", 11],
    IST: ["Istanbul", "Istanbul Airport", "Türkiye", 16],
    DXB: ["Dubai", "Dubai International", "UAE", 26],
    JFK: ["New York", "John F. Kennedy", "United States", 30],
  };
  var AIR = {
    KA: ["Kasbah Air", "#c2410c"],
    AZ: ["Azur Jet", "#0e7490"],
    MR: ["Meridian", "#15803d"],
    NB: ["Northbay", "#1d4ed8"],
  };
  var S = { from: "CMN", to: "LIS", trip: "round", dep: new Date(2026, 11, 18), ret: new Date(2026, 11, 27), ad: 1, ch: 0, cabin: "Economy" };
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var fmt = function (d) { return DAYS[d.getDay()] + ", " + d.getDate() + " " + MON[d.getMonth()]; };
  var short = function (d) { return d.getDate() + " " + MON[d.getMonth()]; };
  var pax = function () { return S.ad + S.ch; };

  function paintForm() {
    $("[data-from-code]").textContent = S.from; $("[data-from-city]").textContent = AP[S.from][0];
    $("[data-to-code]").textContent = S.to; $("[data-to-city]").textContent = AP[S.to][0];
    $("[data-dep]").textContent = fmt(S.dep);
    $("[data-ret]").textContent = S.trip === "one" || !S.ret ? "Add return" : fmt(S.ret);
    $("[data-ret-cell]").classList.toggle("off", S.trip === "one");
    var t = S.ad + " adult" + (S.ad > 1 ? "s" : "") + (S.ch ? ", " + S.ch + " child" + (S.ch > 1 ? "ren" : "") : "");
    $("[data-pax]").textContent = t + " · " + S.cabin;
  }
  paintForm();

  // ── Sky scene behind the search header: stars, drifting clouds, a plane on its route ──
  (function skyScene() {
    var st = "", i;
    for (i = 0; i < 26; i++) st += '<circle class="star" cx="' + Math.round(seed(i * 3.1) * 390) + '" cy="' + Math.round(seed(i * 7.7) * 170) + '" r="' + (0.6 + seed(i * 1.9) * 1.1).toFixed(1) + '" fill="#fff" opacity="' + (0.25 + seed(i * 5.3) * 0.5).toFixed(2) + '"/>';
    var cloud = function (x, y, s, o) { return '<g class="cloud" opacity="' + o + '" transform="translate(' + x + " " + y + ") scale(" + s + ')"><ellipse cx="0" cy="0" rx="34" ry="12"/><circle cx="-12" cy="-8" r="12"/><circle cx="8" cy="-12" r="15"/><circle cx="24" cy="-4" r="10"/></g>'; };
    $("[data-sky]").innerHTML = '<svg viewBox="0 0 390 260" preserveAspectRatio="xMidYMid slice"><g>' + st + "</g>" +
      '<defs><radialGradient id="skyGlow"><stop offset="0" stop-color="#ffb547" stop-opacity=".35"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></radialGradient></defs><circle cx="340" cy="30" r="90" fill="url(#skyGlow)" class="glow"/>' +
      cloud(70, 150, 1.3, 0.07) + cloud(300, 120, 1, 0.1) + cloud(200, 205, 1.6, 0.06) +
      '<path id="skyRoute" d="M-30 200 Q190 30 430 150" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="1.5" stroke-dasharray="3 7"/>' +
      '<g class="sky-plane"><path d="M-12 0 L10 -3 L14 0 L10 3 Z M-2 -1 L-6 -10 L-2 -10 L5 -1 Z M-2 1 L-6 10 L-2 10 L5 1 Z M-11 -1 L-13 -5 L-10 -5 L-7 -1 Z M-11 1 L-13 5 L-10 5 L-7 1 Z" fill="#fff" opacity=".9"/></g></svg>';
    if (reduce) return;
    $$("[data-sky] .cloud").forEach(function (c, j) { gsap.to(c, { x: j % 2 ? -50 : 60, duration: 14 + j * 5, ease: "sine.inOut", yoyo: true, repeat: -1 }); });
    gsap.to("[data-sky] .star", { opacity: 0.08, duration: 1.4, ease: "sine.inOut", stagger: { each: 0.15, repeat: -1, yoyo: true } });
    gsap.to("[data-sky] .glow", { scale: 1.25, transformOrigin: "50% 50%", duration: 3, yoyo: true, repeat: -1, ease: "sine.inOut" });
    var rp = $("#skyRoute"), pl = $("[data-sky] .sky-plane"), L = rp.getTotalLength(), o = { p: 0 };
    gsap.to(o, { p: 1, duration: 11, ease: "none", repeat: -1, onUpdate: function () {
      var a = rp.getPointAtLength(o.p * L), b = rp.getPointAtLength(Math.min(L, o.p * L + 1));
      pl.setAttribute("transform", "translate(" + a.x + " " + a.y + ") rotate(" + (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI) + ") scale(.8)");
    } });
  })();

  // trip type: a pill that slides under the chosen option
  var ttInd = $(".tt-ind");
  function moveInd(b, instant) { gsap.to(ttInd, { x: b.offsetLeft - 4, width: b.offsetWidth, duration: instant ? 0 : 0.55 * D, ease: "expo.out" }); }
  addEventListener("load", function () { moveInd($("[data-trip][aria-selected=true]"), true); });
  if (document.fonts) document.fonts.ready.then(function () { moveInd($("[data-trip][aria-selected=true]"), true); });
  $$("[data-trip]").forEach(function (b) {
    b.addEventListener("click", function () {
      S.trip = b.dataset.trip;
      $$("[data-trip]").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
      moveInd(b);
      if (S.trip !== "one" && !S.ret) S.ret = new Date(S.dep.getTime() + 7 * 864e5);
      paintForm();
      gsap.fromTo("[data-ret-cell]", { scale: 0.96 }, { scale: 1, duration: 0.4 * D, ease: "back.out(2)" });
    });
  });
  $("[data-swap]").addEventListener("click", function () {
    var t = S.from; S.from = S.to; S.to = t;
    gsap.to(this, { rotation: "+=180", duration: 0.5 * D, ease: "back.out(1.6)" });
    gsap.fromTo("[data-from-code], [data-from-city]", { x: 70, opacity: 0 }, { x: 0, opacity: 1, duration: 0.55 * D, ease: "expo.out" });
    gsap.fromTo("[data-to-code], [data-to-city]", { x: -70, opacity: 0 }, { x: 0, opacity: 1, duration: 0.55 * D, ease: "expo.out" });
    paintForm();
  });
  $("[data-note]").addEventListener("click", function () { App.toast("Price alert: Lisbon is now $129 round trip", "bell"); });

  // Deals
  // each deal card is a small dusk scene with the city's landmark drawn in SVG
  var DEALS = [["LIS", 129], ["MAD", 118], ["CDG", 164], ["IST", 236], ["LHR", 189]];
  var SCENE = {
    LIS: ["#1d3f72", "#ff9f6e", "#ffd38a", "#0f2547"],
    MAD: ["#7d2a0e", "#ffb55e", "#fff0c2", "#3f1305"],
    CDG: ["#0c4a5e", "#8fd3dc", "#ffffff", "#072c38"],
    IST: ["#12402c", "#f2c46b", "#fff3d0", "#0a2619"],
    LHR: ["#14306e", "#9db7ee", "#ffffff", "#0a1b45"],
  };
  var MARK = {
    CDG: '<path d="M110 34 h4 l2 26 l6 40 l10 44 l12 28 h-14 q-10 -22 -18 -22 q-8 0 -18 22 h-14 l12 -28 l10 -44 l6 -40z"/><rect x="99" y="98" width="26" height="4"/><rect x="92" y="140" width="40" height="4"/><rect x="111" y="22" width="2" height="14"/>',
    LHR: '<rect x="40" y="132" width="128" height="40"/><rect x="44" y="122" width="6" height="12"/><rect x="64" y="122" width="6" height="12"/><rect x="84" y="124" width="6" height="10"/><rect x="134" y="122" width="6" height="12"/><rect x="154" y="122" width="6" height="12"/><rect x="100" y="62" width="20" height="110"/><rect x="97" y="56" width="26" height="9"/><path d="M99 57 L110 24 L121 57Z"/><circle cx="110" cy="80" r="6.5" fill="#ffe7a8"/>',
    IST: '<rect x="56" y="148" width="112" height="24"/><path d="M60 150 a18 16 0 0 1 36 0z M128 150 a18 16 0 0 1 36 0z"/><rect x="74" y="128" width="76" height="22"/><path d="M78 130 a34 30 0 0 1 68 0z"/><rect x="111" y="90" width="2" height="12"/><rect x="58" y="72" width="5" height="100"/><path d="M56 74 L60.5 50 L65 74Z"/><rect x="157" y="72" width="5" height="100"/><path d="M155 74 L159.5 50 L164 74Z"/>',
    LIS: '<rect x="104" y="90" width="32" height="82"/><rect x="100" y="82" width="40" height="10"/><rect x="100" y="76" width="5" height="7"/><rect x="110" y="76" width="5" height="7"/><rect x="125" y="76" width="5" height="7"/><rect x="135" y="76" width="5" height="7"/><rect x="112" y="60" width="16" height="22"/><rect x="112" y="55" width="4" height="6"/><rect x="124" y="55" width="4" height="6"/><path d="M114 120 a6 6 0 0 1 12 0 v12 h-12z" fill="#ffd38a" opacity=".7"/>',
    MAD: '<rect x="52" y="112" width="112" height="60"/><rect x="80" y="96" width="56" height="18"/><rect x="100" y="84" width="16" height="13"/><path d="M66 172 v-30 a8 8 0 0 1 16 0 v30z M100 172 v-34 a8 8 0 0 1 16 0 v34z M134 172 v-30 a8 8 0 0 1 16 0 v30z" fill="#ffb55e" opacity=".85"/><circle cx="30" cy="150" r="14"/><rect x="28" y="150" width="4" height="22"/>',
  };
  var FAR = {
    LIS: '<rect x="20" y="104" width="5" height="68"/><path d="M0 132 Q22 148 22 104 Q80 158 168 116" fill="none" stroke-width="2"/>',
    MAD: '<path d="M0 150 q30 -18 60 -6 q30 12 60 -10 q26 -16 48 -4 v42 h-168z"/>',
    CDG: '<path d="M0 156 h20 v-18 h14 v18 h12 v-28 h16 v28 h10 v-12 h14 v12 h82 v16 h-168z"/>',
    IST: '<path d="M0 160 q40 -20 84 -6 q40 12 84 -4 v22 h-168z"/>',
    LHR: '<path d="M0 158 h168 v14 h-168z"/><path d="M0 154 q42 -10 84 0 t84 0" fill="none" stroke-width="2"/>',
  };
  function dealArt(code) {
    var c = SCENE[code], id = "g" + code;
    return '<svg viewBox="0 0 168 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient></defs>' +
      '<rect width="168" height="200" fill="url(#' + id + ')"/>' +
      '<g class="sunc"><circle cx="128" cy="96" r="34" fill="' + c[2] + '" opacity=".18"/><circle cx="128" cy="96" r="20" fill="' + c[2] + '" opacity=".9"/></g>' +
      '<g fill="#fff" opacity=".22"><ellipse cx="40" cy="78" rx="22" ry="6"/><ellipse cx="52" cy="73" rx="12" ry="7"/><ellipse cx="150" cy="54" rx="16" ry="4"/></g>' +
      '<g class="far" fill="' + c[3] + '" stroke="' + c[3] + '" opacity=".45">' + FAR[code] + "</g>" +
      '<g class="near" fill="' + c[3] + '">' + MARK[code] + '<rect y="170" width="168" height="30"/></g></svg>';
  }
  $("[data-deals]").innerHTML = DEALS.map(function (d) {
    return '<button class="deal tap" data-deal="' + d[0] + '">' + dealArt(d[0]) + '<span class="d-txt"><span>' + AP[d[0]][0] + "</span><strong>" + d[0] + '</strong><span>from <b>$' + d[1] + "</b></span></span></button>";
  }).join("");
  $("[data-deals]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-deal]"); if (!b) return;
    S.from = "CMN"; S.to = b.dataset.deal; paintForm(); search();
  });

  // Airport sheet
  var picking = "from";
  function apList() {
    var q = ($("[data-ap-q]").value || "").toLowerCase();
    var other = picking === "from" ? S.to : S.from;
    var list = Object.keys(AP).filter(function (k) { return k !== other && (!q || (k + " " + AP[k].join(" ")).toLowerCase().indexOf(q) > -1); });
    $("[data-ap-list]").innerHTML = list.length ? list.map(function (k) {
      return '<li><button class="tap' + (S[picking] === k ? " on" : "") + '" data-ap="' + k + '"><span class="code">' + k + "</span><span><b>" + AP[k][0] + "</b><small>" + AP[k][1] + " · " + AP[k][2] + "</small></span></button></li>";
    }).join("") : '<li class="none">No airport matches “' + q.replace(/</g, "") + '”.</li>';
  }
  $$("[data-pick-airport]").forEach(function (b) {
    b.addEventListener("click", function () {
      picking = b.dataset.pickAirport;
      $("[data-ap-title]").textContent = picking === "from" ? "Flying from" : "Flying to";
      $("[data-ap-q]").value = ""; apList(); App.sheet("airport");
    });
  });
  $("[data-ap-q]").addEventListener("input", apList);
  $("[data-ap-list]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-ap]"); if (!b) return;
    S[picking] = b.dataset.ap;
    App.close(function () { paintForm(); gsap.fromTo('[data-' + picking + '-code]', { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5 * D, ease: "back.out(2)" }); });
  });

  // Calendar sheet
  var TODAY = new Date(2026, 11, 2);
  var selA = null, selB = null;
  function cal() {
    var html = "";
    [[2026, 11], [2027, 0]].forEach(function (ym) {
      var first = new Date(ym[0], ym[1], 1), n = new Date(ym[0], ym[1] + 1, 0).getDate();
      html += '<span class="m">' + ["January", "December"][ym[1] ? 1 : 0] + " " + ym[0] + "</span>";
      var pad = (first.getDay() + 6) % 7;
      for (var i = 0; i < pad; i++) html += "<span></span>";
      for (var d = 1; d <= n; d++) {
        var dt = new Date(ym[0], ym[1], d), t = dt.getTime(), cls = "";
        if (selA && t === selA.getTime()) cls += " a";
        if (selB && t === selB.getTime()) cls += " b";
        if (selA && selB && t > selA.getTime() && t < selB.getTime()) cls += " in";
        if (selA && !selB && S.trip !== "one" && t === selA.getTime()) cls += " b";
        html += '<button class="' + cls.trim() + '" data-day="' + t + '"' + (dt < TODAY ? " disabled" : "") + ">" + d + "</button>";
      }
    });
    $("[data-cal]").innerHTML = html;
    var ok = $("[data-cal-ok]");
    if (S.trip === "one") { ok.textContent = selA ? "Select " + fmt(selA) : "Pick a date"; ok.disabled = !selA; }
    else { ok.textContent = selA && selB ? "Select " + short(selA) + " – " + short(selB) : selA ? "Now pick your return" : "Pick your dates"; ok.disabled = !(selA && selB); }
    $("[data-cal-hint]").textContent = S.trip === "one" ? "Tap the day you fly." : "Tap your departure date, then your return.";
  }
  App.on("sheet:dates", function () { selA = S.dep; selB = S.trip === "one" ? null : S.ret; cal(); });
  $("[data-cal]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-day]"); if (!b || b.disabled) return;
    var d = new Date(+b.dataset.day);
    if (S.trip === "one") selA = d;
    else if (!selA || selB || d <= selA) { selA = d; selB = null; }
    else selB = d;
    cal();
  });
  $("[data-cal-ok]").addEventListener("click", function () {
    S.dep = selA; if (S.trip !== "one") S.ret = selB;
    App.close(paintForm);
  });

  // Travellers sheet
  $$("[data-p]").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.dataset.p, v = S[k] + +b.dataset.d;
      if (k === "ad" && (v < 1 || v > 9)) return;
      if (k === "ch" && (v < 0 || v > 6)) return;
      S[k] = v; $('[data-n="' + k + '"]').textContent = v; paintForm();
    });
  });
  $$("[data-cabin]").forEach(function (b) {
    b.addEventListener("click", function () {
      S.cabin = b.dataset.cabin;
      $$("[data-cabin]").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); });
      paintForm();
    });
  });

  // ── Search ──
  function seed(n) { var x = Math.sin(n) * 10000; return x - Math.floor(x); }
  function flights(dayShift) {
    var dist = Math.abs(AP[S.to][3] - AP[S.from][3]) || 3;
    var base = 60 + dist * 9 + (S.cabin === "Premium" ? 140 : S.cabin === "Business" ? 420 : 0);
    var codes = Object.keys(AIR), list = [];
    for (var i = 0; i < 7; i++) {
      var r = seed(i * 7.1 + dist + dayShift * 3.3);
      var stops = dist > 12 ? (r > 0.35 ? 1 : 0) : r > 0.7 ? 1 : 0;
      var depMin = Math.round((5 * 60 + seed(i * 3.7 + dayShift) * 17 * 60) / 5) * 5;
      var dur = Math.round((dist * 11 + 70 + stops * (75 + seed(i + 9) * 90)) / 5) * 5;
      var air = codes[Math.floor(seed(i * 2.3 + dist) * codes.length)];
      var vias = ["MAD", "LIS", "CDG", "IST", "AMS"].filter(function (v) { return v !== S.to && v !== S.from; });
      list.push({
        id: i, air: air, no: air + " " + (100 + Math.floor(seed(i * 5.5 + dist) * 800)),
        dep: depMin, arr: (depMin + dur + (AP[S.to][3] > 20 ? 180 : 60)) % 1440, dur: dur, stops: stops,
        via: vias[Math.floor(seed(i * 4.1) * vias.length)],
        price: Math.round(base * (0.75 + seed(i * 9.9 + dayShift) * 0.8) - stops * 22),
      });
    }
    return list;
  }
  var hm = function (m) { return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  var dur = function (m) { return Math.floor(m / 60) + "h " + (m % 60 ? (m % 60) + "m" : "").trim(); };
  var shift = 0, sort = "best", F = { stops: "any", time: [], max: 420 }, LIST = [];

  function search() {
    if (S.from === S.to) { App.toast("Pick two different airports", "info"); return; }
    shift = 0;
    $("[data-s-from]").textContent = S.from; $("[data-s-to]").textContent = S.to;
    App.go("seeking");
  }
  $("[data-find]").addEventListener("click", search);
  // clouds that stream past while we search, and the airlines being checked
  (function () {
    var cl = "";
    for (var i = 0; i < 2; i++) cl += '<svg viewBox="0 0 780 844" preserveAspectRatio="none" style="top:0;height:100%;opacity:' + (i ? 0.1 : 0.06) + '"><g fill="#fff">' +
      [0, 390].map(function (off) { return [[60, 140 + i * 300, 1.4], [260, 360 + i * 120, 1], [180, 640 - i * 80, 1.8], [340, 760, 1.1]].map(function (c) { var x = c[0] + off, y = c[1], s = c[2]; return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + 50 * s + '" ry="' + 16 * s + '"/><circle cx="' + (x - 16 * s) + '" cy="' + (y - 10 * s) + '" r="' + 16 * s + '"/><circle cx="' + (x + 12 * s) + '" cy="' + (y - 16 * s) + '" r="' + 20 * s + '"/>'; }).join(""); }).join("") + "</g></svg>";
    $("[data-seek-clouds]").innerHTML = cl;
    $("[data-seek-air]").innerHTML = Object.keys(AIR).map(function (k) { return '<span style="--c:' + AIR[k][1] + '">' + k + "<em>" + App.svg("check") + "</em></span>"; }).join("");
  })();
  App.on("seeking", function () {
    var path = $(".arc-path"), trail = $(".arc-trail"), plane = $(".arc-plane"), L = path.getTotalLength(), o = { p: 0, n: 0 };
    var badges = $$("[data-seek-air] span"), loops = [];
    badges.forEach(function (b) { b.classList.remove("ok"); gsap.set(b.querySelector("em"), { scale: 0 }); });
    trail.style.strokeDasharray = L; trail.style.strokeDashoffset = L;
    gsap.set("[data-seek-bar]", { scaleX: 0 });
    if (!reduce) {
      loops.push(gsap.fromTo(".radar", { attr: { r: 8 }, opacity: 0.9 }, { attr: { r: 46 }, opacity: 0, duration: 1.6, ease: "power1.out", stagger: { each: 0.5, repeat: -1 } }));
      $$("[data-seek-clouds] svg").forEach(function (s, i) { loops.push(gsap.fromTo(s, { xPercent: 0 }, { xPercent: -50, duration: i ? 2.2 : 4, ease: "none", repeat: -1 })); });
      gsap.from(".seek-codes b", { y: 20, opacity: 0, stagger: 0.1, duration: 0.6, ease: "expo.out" });
    }
    gsap.timeline({ onComplete: function () { loops.forEach(function (t) { t.kill(); }); App.go("results", null, { replace: true }); } })
      .to(o, {
        p: 1, n: 142, duration: 2.8 * D + 0.3, ease: "power1.inOut",
        onUpdate: function () {
          var a = path.getPointAtLength(o.p * L), b = path.getPointAtLength(Math.min(L, o.p * L + 1));
          plane.setAttribute("transform", "translate(" + a.x + " " + a.y + ") rotate(" + (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI) + ") scale(1.3)");
          trail.style.strokeDashoffset = L * (1 - o.p);
          $("[data-count]").textContent = Math.round(o.n);
          gsap.set("[data-seek-bar]", { scaleX: o.p });
          badges.forEach(function (bd, i) {
            if (o.p > 0.15 + i * 0.2 && !bd.classList.contains("ok")) { bd.classList.add("ok"); gsap.to(bd.querySelector("em"), { scale: 1, duration: 0.4 * D, ease: "back.out(3)" }); gsap.fromTo(bd, { y: 6 }, { y: 0, duration: 0.4 * D, ease: "back.out(3)" }); }
          });
        },
      })
      .fromTo(".arc-end", { attr: { r: 6 } }, { attr: { r: 10 }, duration: 0.2, yoyo: true, repeat: 1 });
  });

  function days() {
    var html = "";
    for (var i = -3; i <= 3; i++) {
      var d = new Date(S.dep.getTime() + i * 864e5);
      var low = Math.min.apply(null, flights(i).map(function (f) { return f.price; }));
      html += '<button class="day tap" data-shift="' + i + '" aria-pressed="' + (i === shift) + '"' + (d < TODAY ? " disabled" : "") + ">" + DAYS[d.getDay()] + "<b>" + d.getDate() + "</b><small>$" + low + "</small></button>";
    }
    $("[data-days]").innerHTML = html;
  }
  function ticket(f) {
    var a = AIR[f.air];
    var bars = "";
    for (var i = 0; i < 18; i++) bars += '<i style="width:' + (1 + Math.round(seed(f.id * 31 + i) * 3)) + 'px"></i>';
    return '<li><button class="ticket tap" data-f="' + f.id + '">' +
      '<div class="t-top"><span class="air-badge" style="--c:' + a[1] + '">' + f.air + "</span>" + a[0] + (f.best ? '<span class="tagline">Best value</span>' : "") + "</div>" +
      '<div class="t-mid"><div><strong>' + hm(f.dep) + "</strong><span>" + S.from + '</span></div><div class="t-line">' + dur(f.dur) + '<i class="path' + (f.stops ? "" : " direct") + '"></i>' + (f.stops ? "1 stop · " + f.via : "Direct") + '</div><div class="r"><strong>' + hm(f.arr) + "</strong><span>" + S.to + "</span></div></div>" +
      '<div class="t-bot"><div><b>$' + f.price + "</b> <small>per person</small></div><span class=\"bars-code\" aria-hidden=\"true\">" + bars + "</span></div></button></li>";
  }
  function results(animate) {
    LIST = flights(shift);
    var cheapest = Math.min.apply(null, LIST.map(function (f) { return f.price; }));
    LIST.forEach(function (f) { f.score = f.price + f.dur * 0.6 + f.stops * 60; });
    var bestId = LIST.slice().sort(function (a, b) { return a.score - b.score; })[0].id;
    LIST.forEach(function (f) { f.best = f.id === bestId; });
    var list = LIST.filter(function (f) {
      if (F.stops !== "any" && f.stops > +F.stops) return false;
      if (f.price > F.max) return false;
      if (F.time.length) {
        var h = Math.floor(f.dep / 60), slot = h < 5 ? "n" : h < 12 ? "m" : h < 18 ? "a" : "e";
        if (F.time.indexOf(slot) < 0) return false;
      }
      return true;
    }).sort(function (a, b) { return sort === "cheap" ? a.price - b.price : sort === "fast" ? a.dur - b.dur : a.score - b.score; });
    var d = new Date(S.dep.getTime() + shift * 864e5);
    $("[data-r-title]").textContent = S.from + " → " + S.to;
    $("[data-r-sub]").textContent = fmt(d) + " · " + pax() + " traveller" + (pax() > 1 ? "s" : "") + " · " + S.cabin;
    $("[data-r-count]").textContent = list.length + " flights · from $" + cheapest + (S.trip === "one" ? " one way" : " round trip");
    $("[data-tickets]").innerHTML = list.length ? list.map(ticket).join("") : '<li class="none">No flights match your filters. Try a higher price or more stops.</li>';
    if (animate && !reduce) gsap.from("[data-tickets] li", { y: 40, rotationX: -40, opacity: 0, transformPerspective: 800, transformOrigin: "50% 0%", duration: 0.75, stagger: 0.07, ease: "expo.out", clearProps: "transform" });
  }
  App.on("results", function (s, data) {
    if (data === "back") return;
    days(); results(true);
    if (!reduce) gsap.from(".day", { y: 10, opacity: 0, stagger: 0.03, duration: 0.4, ease: "power2.out", delay: 0.1 });
  });
  $("[data-days]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-shift]"); if (!b || b.disabled) return;
    shift = +b.dataset.shift;
    $$(".day").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    results(true);
  });
  $$("[data-sort]").forEach(function (b) {
    b.addEventListener("click", function () {
      sort = b.dataset.sort;
      $$("[data-sort]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      var st = Flip_state();
      results(false);
      Flip_play(st);
    });
  });
  // Light FLIP for re-sorting tickets (no plugin needed for a list this small)
  function Flip_state() { var m = {}; $$("[data-tickets] [data-f]").forEach(function (t) { m[t.dataset.f] = t.getBoundingClientRect().top; }); return m; }
  function Flip_play(m) {
    if (reduce) return;
    var k = $(".screen").getBoundingClientRect().height / $(".screen").offsetHeight;
    $$("[data-tickets] [data-f]").forEach(function (t) {
      var before = m[t.dataset.f];
      if (before == null) { gsap.from(t, { opacity: 0, duration: 0.3 }); return; }
      var dy = (before - t.getBoundingClientRect().top) / k;
      if (dy) gsap.from(t, { y: dy, duration: 0.6, ease: "expo.out" });
    });
  }

  // Filters
  function opt(group, multi) {
    $(group).addEventListener("click", function (e) {
      var b = e.target.closest("[data-v]"); if (!b) return;
      if (multi) b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
      else $$("[data-v]", $(group)).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
  }
  opt("[data-f-stops]"); opt("[data-f-time]", true);
  var maxR = $("[data-f-max]");
  maxR.addEventListener("input", function () { $("[data-f-max-l]").textContent = "$" + maxR.value; });
  $("[data-f-reset]").addEventListener("click", function () {
    $$("[data-f-stops] [data-v]").forEach(function (x, i) { x.setAttribute("aria-pressed", String(i === 0)); });
    $$("[data-f-time] [data-v]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
    maxR.value = 420; $("[data-f-max-l]").textContent = "$420";
  });
  $("[data-f-apply]").addEventListener("click", function () {
    F.stops = $("[data-f-stops] [aria-pressed=true]").dataset.v;
    F.time = $$("[data-f-time] [aria-pressed=true]").map(function (x) { return x.dataset.v; });
    F.max = +maxR.value;
    App.close(function () { results(true); });
  });

  // ── Details ──
  var FL = null, fare = 0;
  var FARES = [["Light", 0, ["Cabin bag 8 kg", "Seat at check-in"]], ["Standard", 38, ["Checked bag 23 kg", "Pick your seat", "Meal"]], ["Flex", 96, ["2 bags", "Free changes", "Refundable"]]];
  var screenEl = $(".screen"), morphFrom = null;
  var scale = function () { return screenEl.getBoundingClientRect().width / screenEl.offsetWidth; };
  function relRect(el, base) { var r = el.getBoundingClientRect(), s = base.getBoundingClientRect(), k = scale(); return { left: (r.left - s.left) / k, top: (r.top - s.top) / k, width: r.width / k, height: r.height / k }; }
  $("[data-tickets]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-f]"); if (!b) return;
    FL = LIST.filter(function (f) { return f.id === +b.dataset.f; })[0];
    morphFrom = reduce ? null : { el: b, rect: relRect(b, screenEl) };
    App.go("detail");
  });
  // the tapped ticket flies up and turns into the route card on the details screen
  function morphTo(hero, scr) {
    var m = morphFrom; morphFrom = null;
    if (!m) { heroPlay(0.25); return; }
    var to = relRect(hero, scr), clone = m.el.cloneNode(true), box = document.createElement("div");
    box.className = "morph"; box.appendChild(clone);
    box.style.cssText = "left:" + m.rect.left + "px;top:" + m.rect.top + "px;width:" + m.rect.width + "px;height:" + m.rect.height + "px";
    screenEl.appendChild(box);
    m.el.style.visibility = "hidden"; hero.style.opacity = 0;
    gsap.timeline({ onComplete: function () { m.el.style.visibility = ""; } })
      .to(clone, { opacity: 0, duration: 0.18 }, 0)
      .to(box, { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: 24, backgroundColor: "#0b1f3a", duration: 0.6, ease: "expo.inOut" }, 0)
      .add(function () { hero.style.opacity = 1; heroPlay(0); })
      .to(box, { opacity: 0, duration: 0.25, onComplete: function () { box.remove(); } });
  }
  function heroPlay(delay) {
    var line = $(".r-line"), plane = $(".r-plane"), L = line.getTotalLength(), o = { p: 0 };
    var via = $(".r-via"), hasVia = FL.stops > 0;
    line.style.strokeDasharray = L; line.style.strokeDashoffset = L;
    gsap.set(via, { opacity: 0, scale: 0, transformOrigin: "170px 53px" });
    gsap.killTweensOf(".r-pulse");
    gsap.timeline({ delay: delay })
      .to(o, { p: 1, duration: reduce ? 0 : 1.5, ease: "power2.inOut", onUpdate: function () {
        var a = line.getPointAtLength(o.p * L), b = line.getPointAtLength(Math.min(L, o.p * L + 1));
        plane.setAttribute("transform", "translate(" + a.x + " " + a.y + ") rotate(" + (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI) + ")");
        line.style.strokeDashoffset = L * (1 - o.p);
        if (hasVia && o.p > 0.5 && !via._on) { via._on = 1; gsap.to(via, { opacity: 1, scale: 1, duration: 0.4 * D, ease: "back.out(3)" }); }
      } })
      .fromTo(".r-pulse", { attr: { r: 6 }, opacity: 1 }, { attr: { r: 24 }, opacity: 0, duration: 1.2, ease: "power1.out", repeat: reduce ? 0 : 2 });
    via._on = 0;
    if (!reduce) gsap.from(".rh-row > div", { y: 14, opacity: 0, stagger: 0.08, duration: 0.6, ease: "expo.out", delay: delay + 0.1 });
  }
  function dTotal() { return (FL.price + FARES[fare][1]) * pax(); }
  App.on("detail", function (s, data) {
    if (!FL || data === "back") return;
    fare = 1;
    var d = new Date(S.dep.getTime() + shift * 864e5), a = AIR[FL.air];
    var legs;
    if (FL.stops) {
      var l1 = Math.round(FL.dur * 0.42 / 5) * 5, lay = 75, l2 = FL.dur - l1 - lay;
      legs = leg(FL.dep, S.from, a, FL.no, l1) + '<div class="lay">Change planes in ' + AP[FL.via][0] + " · " + dur(lay) + " layover</div>" + leg(FL.dep + l1 + lay, FL.via, a, FL.air + " " + (+FL.no.split(" ")[1] + 1), l2) + end(FL.arr, S.to);
    } else legs = leg(FL.dep, S.from, a, FL.no, FL.dur) + end(FL.arr, S.to);
    $("[data-itin]").innerHTML = '<p class="dim" style="margin-bottom:14px">' + fmt(d) + " · " + dur(FL.dur) + " · " + (FL.stops ? "1 stop" : "Direct") + "</p>" + legs;
    $("[data-fares]").innerHTML = FARES.map(function (f, i) {
      return '<button class="fare tap" role="radio" aria-checked="' + (i === fare) + '" data-fare="' + i + '"><b>' + f[0] + "</b><strong>" + (f[1] ? "+$" + f[1] : "Included") + "</strong><ul>" + f[2].map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></button>";
    }).join("");
    $("[data-d-total]").textContent = "$" + dTotal();
    $("[data-h-from]").textContent = S.from; $("[data-h-fcity]").textContent = AP[S.from][0];
    $("[data-h-to]").textContent = S.to; $("[data-h-tcity]").textContent = AP[S.to][0];
    $("[data-h-dur]").textContent = dur(FL.dur);
    $("[data-h-stops]").textContent = FL.stops ? "1 stop · " + FL.via : "Direct";
    $("[data-h-via]").textContent = FL.via;
    s.scrollTop = 0;
    morphTo($("[data-hero]"), s);
    if (!reduce) gsap.from(".itin, [data-screen=detail] .h2, .fare", { y: 30, opacity: 0, stagger: 0.07, duration: 0.7, ease: "expo.out", delay: 0.35 });
  });
  function leg(t, code, a, no, len) {
    return '<div class="leg"><span class="t">' + hm(t) + "<small>" + code + '</small></span><span class="rail"><i></i></span><div class="info"><b>' + AP[code][0] + " · " + AP[code][1] + "</b><span>" + a[0] + " · " + no + " · " + dur(len) + '</span><div class="pill-row"><em>' + S.cabin + "</em><em>Wi-Fi</em><em>USB power</em></div></div></div>";
  }
  function end(t, code) { return '<div class="leg"><span class="t">' + hm(t) + "<small>" + code + '</small></span><span class="rail"><i></i></span><div class="info"><b>' + AP[code][0] + " · " + AP[code][1] + "</b><span>Arrive</span></div></div>"; }
  $("[data-fares]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-fare]"); if (!b) return;
    fare = +b.dataset.fare;
    $$("[data-fare]").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); });
    var o = { v: parseInt($("[data-d-total]").textContent.slice(1), 10) };
    gsap.to(o, { v: dTotal(), duration: 0.5 * D, ease: "power2.out", onUpdate: function () { $("[data-d-total]").textContent = "$" + Math.round(o.v); } });
  });
  $("[data-save]").addEventListener("click", function () { this.style.color = "#c2410c"; App.toast("Flight saved. We'll tell you if the price drops", "heart"); });
  $("[data-to-seats]").addEventListener("click", function () { App.go("seats"); });

  // ── Seats ──
  var seat = null, xl = false;
  function seatmap() {
    var html = "";
    for (var r = 1; r <= 16; r++) {
      if (r === 10) html += '<div class="exit"><span>EXIT</span><span>EXIT</span></div>';
      html += '<div class="srow">';
      "ABC DEF".split("").forEach(function (c) {
        if (c === " ") { html += '<span class="num">' + r + "</span>"; return; }
        var taken = seed(r * 13 + c.charCodeAt(0) + FL.id) > 0.58;
        var big = r <= 3 || r === 10;
        html += '<button class="seat' + (big ? " xl" : "") + '" data-seat="' + r + c + '" aria-label="Seat ' + r + c + (taken ? ", taken" : "") + '" aria-pressed="false"' + (taken ? " disabled" : "") + ">" + r + c + "</button>";
      });
      html += "</div>";
    }
    $("[data-seatmap]").innerHTML = html;
  }
  App.on("seats", function () {
    seat = null; seatmap();
    $("[data-seat-name]").textContent = "Seat –"; $("[data-seat-kind]").textContent = "No seat yet";
    $("[data-book]").disabled = true;
    $("[data-book]").textContent = "Book · $" + dTotal();
    if (!reduce) gsap.from(".srow", { opacity: 0, y: 8, stagger: 0.025, duration: 0.3, ease: "power2.out", delay: 0.2 });
  });
  $("[data-seatmap]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-seat]"); if (!b || b.disabled) return;
    $$("[data-seat][aria-pressed=true]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
    b.setAttribute("aria-pressed", "true");
    seat = b.dataset.seat; xl = b.classList.contains("xl");
    var c = seat.slice(-1);
    var where = c === "A" || c === "F" ? "Window" : c === "C" || c === "D" ? "Aisle" : "Middle";
    $("[data-seat-name]").textContent = "Seat " + seat;
    $("[data-seat-kind]").textContent = where + (xl ? " · Extra legroom" : "");
    var b2 = $("[data-book]"); b2.disabled = false;
    b2.textContent = "Book · $" + (dTotal() + (xl ? 18 * pax() : 0));
    gsap.fromTo(b, { scale: 0.8 }, { scale: 1.12, duration: 0.4 * D, ease: "back.out(3)" });
    if (!reduce) {
      var ring = document.createElement("i"); ring.className = "seat-ring";
      var rr = relRect(b, $(".cabin"));
      ring.style.cssText = "left:" + rr.left + "px;top:" + rr.top + "px;width:" + rr.width + "px;height:" + rr.height + "px";
      $(".cabin").appendChild(ring);
      gsap.fromTo(ring, { scale: 1, opacity: 1 }, { scale: 2.1, opacity: 0, duration: 0.7, ease: "power2.out", onComplete: function () { ring.remove(); } });
    }
  });
  var booked = null, paying = false;
  $("[data-book]").addEventListener("click", function () {
    if (paying) return;
    var btn = this, d = new Date(S.dep.getTime() + shift * 864e5);
    booked = { fl: FL, seat: seat, date: d, from: S.from, to: S.to, fare: FARES[fare][0] };
    paintPass();
    // pay: the button turns into a spinner, then a tick, then the pass prints
    paying = true;
    btn.innerHTML = '<span class="spin"></span> Paying';
    setTimeout(function () {
      btn.innerHTML = ic("check", 20) + " Paid";
      gsap.fromTo(btn, { scale: 0.96 }, { scale: 1, duration: 0.4 * D, ease: "back.out(3)" });
      setTimeout(function () { paying = false; App.go("pass", null, { modal: true }); }, reduce ? 0 : 450);
    }, reduce ? 0 : 1000);
  });
  function paintPass() {
    var f = booked.fl, a = AIR[f.air];
    var badge = $("[data-p-badge]"); badge.textContent = f.air; badge.style.setProperty("--c", a[1]);
    $("[data-p-air]").textContent = a[0]; $("[data-p-flight]").textContent = f.no;
    $("[data-p-from]").textContent = booked.from; $("[data-p-fcity]").textContent = AP[booked.from][0];
    $("[data-p-to]").textContent = booked.to; $("[data-p-tcity]").textContent = AP[booked.to][0];
    $("[data-p-dep]").textContent = hm(f.dep); $("[data-p-arr]").textContent = hm(f.arr);
    $("[data-p-date]").textContent = short(booked.date); $("[data-p-seat]").textContent = booked.seat;
    $("[data-p-board]").textContent = hm((f.dep + 1440 - 35) % 1440);
    // a decorative 2D code with the three corner squares
    var cells = "";
    for (var y = 0; y < 25; y++) for (var x = 0; x < 25; x++) {
      var fin = function (cx, cy) { var dx = x - cx, dy = y - cy; if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null; return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx > 1 && dx < 5 && dy > 1 && dy < 5); };
      var v = fin(0, 0); if (v == null) v = fin(18, 0); if (v == null) v = fin(0, 18);
      if (v == null) v = seed(x * 31 + y * 17 + f.id * 7) > 0.52;
      cells += v ? "<i></i>" : "<b></b>";
    }
    $("[data-qr]").innerHTML = cells;
  }
  // the pass prints down out of a slot, its code fills in, then a shine sweeps across
  App.on("pass", function () {
    if (reduce) return;
    gsap.timeline({ delay: 0.35 })
      .fromTo(".pass", { clipPath: "inset(0% 0% 100% 0% round 26px)", y: -40 }, { clipPath: "inset(0% 0% 0% 0% round 26px)", y: 0, duration: 1.2, ease: "power2.out" })
      .from(".pass-plane", { x: -40, opacity: 0, duration: 0.8, ease: "expo.out" }, 0.4)
      .from(".pass-grid > div", { y: 10, opacity: 0, stagger: 0.05, duration: 0.4, ease: "power2.out" }, 0.6)
      .from(".qr i", { opacity: 0, duration: 0.15, stagger: { amount: 0.6, from: "random" } }, 0.8)
      .fromTo(".shine", { xPercent: -120 }, { xPercent: 120, duration: 1.1, ease: "power2.inOut" }, 1.5)
      .from(".pass-cta", { y: 30, opacity: 0, duration: 0.6, ease: "expo.out" }, 1.2);
  });
  $("[data-done]").addEventListener("click", function () { App.tab("trips"); });
  $("[data-wallet]").addEventListener("click", function () { App.toast("Boarding pass saved to your phone", "wallet"); });

  // Trips
  function trips() {
    if (!booked) {
      $("[data-trips]").innerHTML = '<div class="empty">' + ic("plane-takeoff", 48) + "<b>No trips yet</b><span>Book a flight and your boarding pass lands here.</span></div>";
      return;
    }
    var f = booked.fl, left = Math.round((booked.date - TODAY) / 864e5);
    var map = '<svg class="tmap" viewBox="0 0 300 54" aria-hidden="true"><path d="M8 46 Q150 -14 292 46" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="2" stroke-dasharray="3 6"/><path class="t-arc" d="M8 46 Q150 -14 292 46" fill="none" stroke="#ffb547" stroke-width="2.5" stroke-linecap="round"/><circle cx="8" cy="46" r="4.5" fill="#ffb547"/><circle cx="292" cy="46" r="4.5" fill="#fff"/></svg>';
    $("[data-trips]").innerHTML = '<button class="trip-card tap" data-open-pass><span class="count-down">' + ic("clock", 14) + " In " + left + " day" + (left === 1 ? "" : "s") + "</span>" + map + '<span class="dim">Upcoming · ' + fmt(booked.date) + '</span><div class="codes"><span>' + booked.from + "</span>" + ic("plane", 24) + "<span>" + booked.to + '</span></div><div class="meta"><span>' + AIR[f.air][0] + " " + f.no.split(" ")[1] + "</span><span>" + hm(f.dep) + "</span><span>Seat " + booked.seat + "</span><span>" + booked.fare + "</span></div></button>";
  }
  trips();
  App.on("trips", function () {
    trips();
    if (!booked || reduce) return;
    var arc = $(".t-arc"), L = arc.getTotalLength();
    arc.style.strokeDasharray = L;
    gsap.timeline()
      .from(".trip-card", { y: 30, scale: 0.96, opacity: 0, duration: 0.6, ease: "expo.out" })
      .fromTo(arc, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1, ease: "power2.inOut" }, 0.2)
      .from(".trip-card .codes > *", { y: 12, opacity: 0, stagger: 0.08, duration: 0.5, ease: "expo.out" }, 0.3);
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-open-pass]")) App.go("pass", null, { modal: true });
    var p = e.target.closest("[data-pf]"); if (p) App.toast(p.dataset.pf + " opens here", "info");
  });

  App.on("search", function () {
    moveInd($("[data-trip][aria-selected=true]"), true);
    if (!reduce) gsap.from(".form, .deal", { y: 24, opacity: 0, stagger: 0.05, duration: 0.6, ease: "expo.out" });
  });
  // first paint: the header settles, then the form and the deal cards rise in
  if (!reduce) addEventListener("load", function () {
    gsap.timeline()
      .from(".sky-top > *", { y: -14, opacity: 0, stagger: 0.07, duration: 0.6, ease: "expo.out" })
      .from(".trip-type", { y: 10, opacity: 0, duration: 0.5, ease: "expo.out" }, 0.15);
  });
})();

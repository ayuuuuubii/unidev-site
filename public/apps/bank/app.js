/* Fennec banking app: behaviour */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var usd = function (n) { return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CAT = {
    food: { i: "shopping-bag", t: "#e7f6ee", c: "#11875a" },
    eat: { i: "utensils", t: "#fdf0e1", c: "#c77a12" },
    move: { i: "navigation", t: "#e8eeff", c: "#2453ff" },
    bill: { i: "receipt", t: "#fde8e4", c: "#c2412c" },
    in: { i: "arrow-down-left", t: "#e3f4ec", c: "#11875a" },
    out: { i: "arrow-up-right", t: "#efedf8", c: "#3b3f4a" },
    trip: { i: "plane", t: "#e6f4fb", c: "#1677a6" },
  };
  var TX = [
    { n: "Northwind Studio", s: "Salary", a: 3850, c: "in", d: "Today" },
    { n: "Atlas Groceries", s: "Groceries · Maârif", a: -84.2, c: "food", d: "Today" },
    { n: "City Rides", s: "Transport", a: -12.5, c: "move", d: "Today" },
    { n: "Café Riad", s: "Eating out", a: -9.4, c: "eat", d: "Yesterday" },
    { n: "Yassine Berrada", s: "Transfer received", a: 120, c: "in", d: "Yesterday" },
    { n: "Medina Fibre", s: "Internet bill", a: -39, c: "bill", d: "Yesterday" },
    { n: "Sky Lines", s: "Flight · Casablanca to Lisbon", a: -214.8, c: "trip", d: "Mon, 30 Nov" },
    { n: "Lina Haddad", s: "Dinner split", a: -32, c: "out", d: "Mon, 30 Nov" },
    { n: "Atlas Groceries", s: "Groceries · Gauthier", a: -56.75, c: "food", d: "Mon, 30 Nov" },
    { n: "Power & Water Co.", s: "Electricity", a: -61.3, c: "bill", d: "Sun, 29 Nov" },
  ];
  function row(t) {
    var k = CAT[t.c];
    return '<li><span class="tile" style="--t:' + k.t + ";--i:" + k.c + '">' + App.svg(k.i).replace("<svg", '<svg class="ic" style="width:20px;height:20px"') + "</span>" +
      "<div><b>" + t.n + "</b><small>" + t.s + "</small></div><b" + (t.a > 0 ? ' class="pos"' : "") + ">" + (t.a > 0 ? "+" : "−") + usd(Math.abs(t.a)) + "</b></li>";
  }
  $("[data-recent]").innerHTML = TX.slice(0, 5).map(row).join("");

  // Activity feed with filter and search
  var filter = "all";
  function feed() {
    var q = ($("[data-q]").value || "").toLowerCase();
    var list = TX.filter(function (t) {
      if (filter === "in" && t.a < 0) return false;
      if (filter === "out" && t.a > 0) return false;
      return !q || (t.n + " " + t.s).toLowerCase().indexOf(q) > -1;
    });
    if (!list.length) { $("[data-feed]").innerHTML = '<p class="empty">No payments match “' + q.replace(/</g, "") + '”.</p>'; return; }
    var html = "", day = "";
    list.forEach(function (t, i) {
      if (t.d !== day) { if (day) html += "</ul>"; day = t.d; html += '<p class="day">' + day + '</p><ul class="tx">'; }
      html += row(t);
      if (i === list.length - 1) html += "</ul>";
    });
    $("[data-feed]").innerHTML = html;
  }
  feed();
  $("[data-q]").addEventListener("input", feed);
  $$("[data-f]").forEach(function (b) {
    b.addEventListener("click", function () {
      filter = b.dataset.f;
      $$("[data-f]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      feed();
      if (!reduce) gsap.from("[data-feed] li", { y: 10, opacity: 0, stagger: 0.03, duration: 0.35, ease: "power2.out" });
    });
  });

  // Balance: count up once, hide and show
  var balance = 12480.52, hidden = false;
  var moneyEl = $("[data-money]");
  function paintMoney(v) { moneyEl.textContent = hidden ? "••••••" : usd(v); moneyEl.classList.toggle("hide", hidden); }
  function countTo(to) {
    var o = { v: balance };
    balance = to;
    gsap.to(o, { v: to, duration: reduce ? 0 : 1.1, ease: "power3.out", onUpdate: function () { paintMoney(o.v); } });
  }
  addEventListener("load", function () {
    var o = { v: 0 };
    gsap.to(o, { v: balance, duration: reduce ? 0 : 1.4, ease: "expo.out", delay: 0.2, onUpdate: function () { paintMoney(o.v); } });
    if (!reduce) {
      gsap.from(".split i", { scaleX: 0, duration: 0.9, ease: "expo.out", stagger: 0.08, delay: 0.4 });
      gsap.from(".cards-rail .card", { x: 60, opacity: 0, duration: 0.8, ease: "expo.out", stagger: 0.08, delay: 0.1 });
      gsap.from(".quick button", { y: 16, opacity: 0, duration: 0.5, ease: "power3.out", stagger: 0.05, delay: 0.35 });
    }
  });
  $("[data-eye]").addEventListener("click", function () {
    hidden = !hidden;
    this.innerHTML = App.svg(hidden ? "eye-off" : "eye").replace("<svg", '<svg class="ic" style="width:16px;height:16px"');
    this.setAttribute("aria-label", hidden ? "Show balance" : "Hide balance");
    paintMoney(balance);
  });

  // Card rail dots
  var rail = $("[data-rail]");
  rail.addEventListener("scroll", function () {
    var i = Math.round(rail.scrollLeft / 312);
    $$("[data-dots] i").forEach(function (d, j) { d.classList.toggle("on", i === j); });
  }, { passive: true });

  // ── Cards screen ──
  var CARDS = [
    { k: "Everyday", cls: "c-cobalt", num: "4821", full: "4821 7750 1192 4821", net: "debit", spent: 3240.5, limit: 5000 },
    { k: "Travel", cls: "c-metal", num: "7703", full: "5390 2214 8806 7703", net: "credit", spent: 1210, limit: 4000 },
    { k: "Vault", cls: "c-sand", num: "0092", full: "4012 8890 3301 0092", net: "savings", spent: 0, limit: 2000 },
  ];
  var cur = 0, flipped = false;
  var frozen = [false, false, false];
  var big = $("[data-big]");
  function paintCard() {
    var c = CARDS[cur];
    big.className = "big-card " + c.cls;
    $("[data-kind]").textContent = c.k;
    $("[data-num]").textContent = "•••• •••• •••• " + c.num;
    $("[data-full]").textContent = c.full;
    $("[data-net]").textContent = c.net;
    gsap.set(".frost", { autoAlpha: frozen[cur] ? 1 : 0 });
    $("[data-freeze]").classList.toggle("on", frozen[cur]);
    $("[data-freeze] em").textContent = frozen[cur] ? "Unfreeze" : "Freeze";
    paintLimit();
  }
  function paintLimit() {
    var c = CARDS[cur];
    $("[data-limit-line]").innerHTML = usd(c.spent) + " <small>of " + usd(c.limit).replace(".00", "") + "</small>";
    $("[data-limit-left]").textContent = usd(Math.max(0, c.limit - c.spent)).replace(".00", "") + " left";
    $("[data-meter]").style.setProperty("--p", Math.min(1, c.spent / c.limit).toFixed(3));
  }
  function pick(i) {
    if (i === cur) return;
    var dir = i > cur ? 1 : -1;
    if (flipped) { flipped = false; gsap.set(big, { rotationY: 0 }); }
    $$("[data-pick]").forEach(function (b) { b.setAttribute("aria-selected", String(+b.dataset.pick === i)); });
    gsap.timeline()
      .to(big, { x: -40 * dir, opacity: 0, rotation: -2 * dir, duration: reduce ? 0 : 0.18, ease: "power2.in" })
      .add(function () { cur = i; paintCard(); })
      .fromTo(big, { x: 40 * dir, rotation: 2 * dir }, { x: 0, opacity: 1, rotation: 0, duration: reduce ? 0 : 0.5, ease: "expo.out" });
  }
  $$("[data-pick]").forEach(function (b) { b.addEventListener("click", function () { pick(+b.dataset.pick); }); });
  $$("[data-card]").forEach(function (b) {
    b.addEventListener("click", function () { var i = +b.dataset.card; App.tab("cards"); setTimeout(function () { pick(i); }, 120); });
  });
  $("[data-flip]").addEventListener("click", function () {
    flipped = !flipped;
    gsap.to(big, { rotationY: flipped ? 180 : 0, duration: reduce ? 0 : 0.8, ease: "expo.inOut" });
    this.classList.toggle("on", flipped);
  });
  big.addEventListener("click", function (e) { if (!e.target.closest("[data-copy]")) $("[data-flip]").click(); });
  $("[data-copy]").addEventListener("click", function () {
    try { navigator.clipboard.writeText(CARDS[cur].full.replace(/ /g, "")); } catch (e) {}
    App.toast("Card number copied", "copy");
  });
  $("[data-freeze]").addEventListener("click", function () {
    frozen[cur] = !frozen[cur];
    if (flipped) $("[data-flip]").click();
    gsap.to(".frost", { autoAlpha: frozen[cur] ? 1 : 0, duration: 0.45 });
    if (frozen[cur] && !reduce) gsap.fromTo(big, { scale: 0.97 }, { scale: 1, duration: 0.6, ease: "elastic.out(1,0.5)" });
    this.classList.toggle("on", frozen[cur]);
    $("em", this).textContent = frozen[cur] ? "Unfreeze" : "Freeze";
    App.toast(frozen[cur] ? CARDS[cur].k + " card frozen" : CARDS[cur].k + " card is active again", "snowflake");
  });
  App.on("cards", function () {
    if (!reduce) gsap.from(".card-actions button", { y: 14, opacity: 0, stagger: 0.05, duration: 0.45, ease: "power3.out", delay: 0.1 });
  });

  // Limit sheet
  var range = $("[data-lim-range]");
  function paintLim(v) { $("[data-lim]").textContent = (+v).toLocaleString("en-US"); }
  App.on("sheet:limit", function () { range.value = CARDS[cur].limit; paintLim(range.value); });
  range.addEventListener("input", function () { paintLim(range.value); });
  $$("[data-lim-set]").forEach(function (b) {
    b.addEventListener("click", function () {
      var o = { v: +range.value };
      gsap.to(o, { v: +b.dataset.limSet, duration: 0.5, ease: "power3.out", onUpdate: function () { range.value = Math.round(o.v / 250) * 250; paintLim(Math.round(o.v)); } });
    });
  });
  $("[data-lim-save]").addEventListener("click", function () {
    CARDS[cur].limit = +range.value;
    App.close(function () { paintLimit(); App.toast("Limit set to $" + (+range.value).toLocaleString("en-US"), "check"); });
  });

  // PIN: hold to reveal
  var hold = $("[data-hold]"), pinCells = $$("[data-pin] span"), PIN = "4826";
  function reveal(on) {
    pinCells.forEach(function (c, i) {
      gsap.to(c, { rotationX: 90, duration: 0.12, delay: i * 0.05, onComplete: function () { c.textContent = on ? PIN[i] : "•"; gsap.to(c, { rotationX: 0, duration: 0.18 }); } });
    });
  }
  hold.addEventListener("pointerdown", function () { reveal(true); });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { hold.addEventListener(ev, function () { if (pinCells[0].textContent !== "•") reveal(false); }); });

  // Small sheets
  $("[data-copy-link]").addEventListener("click", function () { App.toast("Payment link copied", "copy"); });
  $$("[data-topup]").forEach(function (b) {
    b.addEventListener("click", function () {
      var add = +b.dataset.topup;
      App.close(function () { App.toast(usd(add) + " added to Everyday", "check"); countTo(balance + add); });
    });
  });
  $("[data-exchange]").addEventListener("click", function () { App.close(function () { App.toast("Exchanged $500.00 to €461.35", "arrow-left-right"); }); });
  $$("[data-new-card]").forEach(function (b) {
    b.addEventListener("click", function () { var v = b.dataset.newCard === "virtual"; App.close(function () { App.toast(v ? "Virtual card ready to use" : "Metal card ordered", "credit-card"); }); });
  });

  // ── Send flow ──
  var PEOPLE = [
    ["Yassine Berrada", "YB", "#cfe0ff", "#173a99", "•••• 2210"],
    ["Lina Haddad", "LH", "#ffe1d1", "#8a3a12", "•••• 9031"],
    ["Omar Tazi", "OT", "#d6f2e3", "#11603f", "•••• 4477"],
    ["Nora El Fassi", "NE", "#f6e2f0", "#7c2a5e", "•••• 1180"],
    ["Karim Alaoui", "KA", "#fff0c2", "#7a5800", "•••• 6623"],
    ["Sofia Bennani", "SB", "#e1ecf2", "#24506a", "•••• 3349"],
  ];
  function av(p, cls) { return '<span class="avatar ' + (cls || "") + '" style="background:' + p[2] + ";color:" + p[3] + '">' + p[1] + "</span>"; }
  $("[data-faces]").innerHTML = PEOPLE.slice(0, 5).map(function (p, i) { return '<button class="tap" data-person="' + i + '">' + av(p) + p[0].split(" ")[0] + "</button>"; }).join("");
  function people(q) {
    var list = PEOPLE.map(function (p, i) { return [p, i]; }).filter(function (x) { return !q || x[0][0].toLowerCase().indexOf(q) > -1; });
    $("[data-people]").innerHTML = list.length ? list.map(function (x) {
      return '<li><button class="tap" data-person="' + x[1] + '">' + av(x[0]) + "<div><b>" + x[0][0] + "</b><small>Fennec · " + x[0][4] + "</small></div></button></li>";
    }).join("") : '<li class="empty">Nobody called “' + q.replace(/</g, "") + '”. Try an IBAN.</li>';
  }
  people("");
  $("[data-who]").addEventListener("input", function () { people(this.value.toLowerCase()); });
  var who = PEOPLE[0], amt = "0";
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-person]");
    if (b) App.go("amount", +b.dataset.person);
    if (e.target.closest("[data-home]")) App.tab("home");
  });
  App.on("amount", function (s, i) {
    if (typeof i !== "number") return;
    who = PEOPLE[i]; amt = "0"; paintAmt();
    $("[data-to]").textContent = "To " + who[0].split(" ")[0];
    var a = $("[data-to-av]"); a.textContent = who[1]; a.style.background = who[2]; a.style.color = who[3];
    resetKnob();
  });
  function paintAmt() {
    $("[data-amt]").textContent = amt;
    var ok = parseFloat(amt) > 0;
    $("[data-slide]").setAttribute("aria-disabled", String(!ok));
  }
  $("[data-pad]").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var k = b.textContent.trim();
    if (!k) amt = amt.length > 1 ? amt.slice(0, -1) : "0";
    else if (k === ".") { if (amt.indexOf(".") < 0) amt += "."; }
    else if (amt === "0") amt = k;
    else if (!/\.\d\d$/.test(amt) && amt.replace(".", "").length < 7) amt += k;
    paintAmt();
    if (!reduce) gsap.fromTo("[data-amt]", { scale: 1.06 }, { scale: 1, duration: 0.3, ease: "power2.out" });
  });
  $$("[data-add]").forEach(function (b) {
    b.addEventListener("click", function () { amt = String((parseFloat(amt) || 0) + +b.dataset.add); paintAmt(); });
  });

  // Slide to send
  var knob = $("[data-knob]"), slide = $("[data-slide]"), sx = null, kx = 0;
  function maxX() { return slide.offsetWidth - knob.offsetWidth - 12; }
  function resetKnob() { kx = 0; gsap.to(knob, { x: 0, duration: 0.4, ease: "expo.out" }); gsap.to(".slide-txt", { opacity: 0.8, duration: 0.2 }); }
  knob.addEventListener("pointerdown", function (e) {
    if (slide.getAttribute("aria-disabled") === "true") { gsap.fromTo(slide, { x: -6 }, { x: 0, duration: 0.4, ease: "elastic.out(1,0.3)" }); return; }
    sx = e.clientX; knob.setPointerCapture(e.pointerId);
  });
  knob.addEventListener("pointermove", function (e) {
    if (sx == null) return;
    var s = parseFloat(getComputedStyle($(".device")).getPropertyValue("--s")) || 1;
    kx = Math.max(0, Math.min(maxX(), (e.clientX - sx) / s));
    gsap.set(knob, { x: kx });
    gsap.set(".slide-txt", { opacity: 0.8 * (1 - kx / maxX()) });
  });
  knob.addEventListener("pointerup", function () {
    if (sx == null) return; sx = null;
    if (kx > maxX() * 0.85) send(); else resetKnob();
  });
  knob.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && slide.getAttribute("aria-disabled") !== "true") { e.preventDefault(); send(); } });
  knob.addEventListener("click", function (e) { if (e.detail === 0 && slide.getAttribute("aria-disabled") !== "true") send(); });
  function send() {
    var n = parseFloat(amt);
    gsap.to(knob, { x: maxX(), duration: 0.2 });
    $("[data-sent-amt]").textContent = usd(n) + " sent";
    $("[data-sent-to]").textContent = who[0].split(" ")[0] + " will see it in seconds.";
    TX.unshift({ n: who[0], s: "Transfer sent", a: -n, c: "out", d: "Today" });
    $("[data-recent]").innerHTML = TX.slice(0, 5).map(row).join("");
    feed();
    setTimeout(function () { App.go("sent", null, { replace: true }); countTo(balance - n); }, 220);
  }
  App.on("sent", function () {
    var c = $(".tick circle"), p = $(".tick path");
    var lc = 2 * Math.PI * 54, lp = p.getTotalLength();
    gsap.set(c, { strokeDasharray: lc, strokeDashoffset: lc });
    gsap.set(p, { strokeDasharray: lp, strokeDashoffset: lp });
    gsap.timeline({ delay: 0.25 })
      .to(c, { strokeDashoffset: 0, duration: reduce ? 0 : 0.6, ease: "power2.inOut" })
      .to(p, { strokeDashoffset: 0, duration: reduce ? 0 : 0.4, ease: "power3.out" }, "-=0.1")
      .from(".done-in h1, .done-in p, .receipt, .done-cta", { y: 18, opacity: 0, stagger: 0.07, duration: reduce ? 0 : 0.5, ease: "power3.out" }, "-=0.2");
  });

  App.on("activity", function () {
    if (!reduce) gsap.fromTo("[data-bars] i", { scaleY: 0 }, { scaleY: 1, duration: 0.8, ease: "expo.out", stagger: 0.05, delay: 0.15 });
  });
})();

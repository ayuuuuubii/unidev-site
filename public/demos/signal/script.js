/* Signal analytics dashboard: views, date ranges, SVG charts, live feed, users table, settings. No dependencies. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (n) { return Math.round(n).toLocaleString("en-US"); };
  var short = function (n) { return n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : n >= 1e4 ? (n / 1e3).toFixed(1) + "k" : fmt(n); };
  var NS = "http://www.w3.org/2000/svg";

  // Seeded random so every range shows stable numbers.
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  /* ---------- Data ---------- */
  function series(days, seed, base, growth, noise) {
    var r = rng(seed), out = [];
    for (var i = 0; i < days; i++) {
      var weekday = new Date(Date.now() - (days - 1 - i) * 864e5).getDay();
      var weekend = weekday === 0 || weekday === 6 ? 0.78 : 1;
      out.push(Math.max(1, base * (1 + growth * i / days) * weekend * (1 + (r() - 0.5) * noise)));
    }
    return out;
  }
  function build(days) {
    var v = series(days, 11 + days, 4200, 0.35, 0.28);
    var prev = series(days, 97 + days, 3700, 0.2, 0.3);
    var s = v.map(function (x, i) { return x * (0.038 + 0.006 * Math.sin(i / 3)); });
    var sum = function (a) { return a.reduce(function (t, x) { return t + x; }, 0); };
    var vs = sum(v), ps = sum(prev), ss = sum(s), pss = sum(prev) * 0.036;
    return {
      days: days, visitors: v, prev: prev, signups: s,
      kpis: [
        { label: "Visitors", value: short(vs), delta: (vs / ps - 1) * 100, data: v },
        { label: "Sign-ups", value: fmt(ss), delta: (ss / pss - 1) * 100, data: s },
        { label: "Conversion", value: (ss / vs * 100).toFixed(2) + "%", delta: ((ss / vs) / 0.036 - 1) * 100, data: v.map(function (x, i) { return s[i] / x; }) },
        { label: "Avg. session", value: "3m " + (12 + days % 40) + "s", delta: -2.4, data: series(days, 5, 190, -0.05, 0.2) }
      ]
    };
  }
  var range = 30, D = build(range);

  /* ---------- KPIs with sparklines ---------- */
  function sparkPath(data, w, h, pad) {
    var min = Math.min.apply(null, data), max = Math.max.apply(null, data), k = (max - min) || 1;
    return data.map(function (d, i) { return (i ? "L" : "M") + (i / (data.length - 1) * w).toFixed(1) + " " + (pad + (1 - (d - min) / k) * (h - pad * 2)).toFixed(1); }).join(" ");
  }
  function paintKpis() {
    $("[data-kpis]").innerHTML = D.kpis.map(function (k) {
      var up = k.delta >= 0, col = up ? "var(--good)" : "var(--bad)";
      return '<article class="card kpi"><span class="kpi-label">' + k.label + '</span><span class="kpi-value">' + k.value + '</span>' +
        '<span class="kpi-delta ' + (up ? "up" : "down") + '">' + (up ? "+" : "") + k.delta.toFixed(1) + '% <span>vs previous ' + range + ' days</span></span>' +
        '<svg viewBox="0 0 200 34" preserveAspectRatio="none" aria-hidden="true"><path d="' + sparkPath(k.data, 200, 34, 3) + '" fill="none" stroke="' + col + '" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg></article>';
    }).join("");
  }

  /* ---------- Line chart ---------- */
  var chartEl = $("[data-line]"), tip = $("[data-tip]");
  function paintLine() {
    var W = chartEl.clientWidth || 800, H = chartEl.clientHeight || 300, L = 44, R = 8, T = 10, B = 26;
    var n = D.visitors.length, max = Math.max.apply(null, D.visitors.concat(D.prev)) * 1.1;
    var x = function (i) { return L + i / (n - 1) * (W - L - R); };
    var y = function (v) { return T + (1 - v / max) * (H - T - B); };
    var sMax = Math.max.apply(null, D.signups) * 1.6;
    var y2 = function (v) { return T + (1 - v / sMax) * (H - T - B); };
    var path = function (arr, fy) { return arr.map(function (v, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + fy(v).toFixed(1); }).join(" "); };
    var grid = "", labels = "";
    for (var g = 0; g <= 4; g++) {
      var gy = T + g / 4 * (H - T - B);
      grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '"/>';
      labels += '<text x="' + (L - 8) + '" y="' + (gy + 4) + '" text-anchor="end">' + short(max * (1 - g / 4)) + '</text>';
    }
    var step = Math.ceil(n / 6);
    for (var i = 0; i < n; i += step) {
      var d = new Date(Date.now() - (n - 1 - i) * 864e5);
      labels += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + '</text>';
    }
    var a = path(D.visitors, y);
    chartEl.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Visitors and sign-ups over the last ' + range + ' days">' +
      '<defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffb547" stop-opacity=".28"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></linearGradient></defs>' +
      '<g class="grid">' + grid + '</g>' + labels +
      '<path class="prev" d="' + path(D.prev, y) + '"/>' +
      '<path class="area-a" d="' + a + ' L' + x(n - 1) + ' ' + (H - B) + ' L' + L + ' ' + (H - B) + 'Z"/>' +
      '<path class="line-a draw" d="' + a + '"/><path class="line-b draw" d="' + path(D.signups, y2) + '"/>' +
      '<g class="hover" visibility="hidden"><line class="hover-line" y1="' + T + '" y2="' + (H - B) + '"/><circle class="dot-a" r="5"/><circle class="dot-b" r="5"/></g>' +
      '<rect x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + H + '" fill="transparent" data-hit/></svg>';
    $$(".draw", chartEl).forEach(function (p) { p.style.setProperty("--len", Math.ceil(p.getTotalLength())); });
    var svg = $("svg", chartEl), hov = $(".hover", svg), hit = $("[data-hit]", svg);
    function move(ev) {
      var box = svg.getBoundingClientRect(), px = (ev.clientX - box.left) * (W / box.width);
      var idx = Math.max(0, Math.min(n - 1, Math.round((px - L) / (W - L - R) * (n - 1))));
      hov.setAttribute("visibility", "visible");
      $("line", hov).setAttribute("x1", x(idx)); $("line", hov).setAttribute("x2", x(idx));
      $(".dot-a", hov).setAttribute("cx", x(idx)); $(".dot-a", hov).setAttribute("cy", y(D.visitors[idx]));
      $(".dot-b", hov).setAttribute("cx", x(idx)); $(".dot-b", hov).setAttribute("cy", y2(D.signups[idx]));
      var day = new Date(Date.now() - (n - 1 - idx) * 864e5).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
      tip.innerHTML = "<strong>" + day + "</strong><div><span>Visitors</span><b>" + fmt(D.visitors[idx]) + "</b></div><div><span>Sign-ups</span><b>" + fmt(D.signups[idx]) + "</b></div><div><span>Last period</span><b>" + fmt(D.prev[idx]) + "</b></div>";
      tip.hidden = false;
      var tx = ev.clientX + 16; if (tx + 180 > innerWidth) tx = ev.clientX - 186;
      tip.style.left = tx + "px"; tip.style.top = (ev.clientY - 20) + "px";
    }
    hit.addEventListener("pointermove", move);
    hit.addEventListener("pointerleave", function () { hov.setAttribute("visibility", "hidden"); tip.hidden = true; });
  }

  /* ---------- Sources ---------- */
  function paintSources() {
    var r = rng(range * 7), base = [["Google search", 38, "#ffb547"], ["Direct", 22, "#5cc8ff"], ["LinkedIn", 14, "#4ade80"], ["Newsletter", 11, "#f472b6"], ["Product Hunt", 8, "#a3aebb"]];
    var rows = base.map(function (b) { return [b[0], Math.max(3, b[1] + (r() - 0.5) * 8), b[2]]; });
    var tot = rows.reduce(function (t, x) { return t + x[1]; }, 0);
    var el = $("[data-sources]");
    el.innerHTML = rows.map(function (s) { var pct = s[1] / tot * 100; return '<li><span>' + s[0] + '</span><b>' + pct.toFixed(1) + '%</b><span class="bar"><i style="--c:' + s[2] + '" data-w="' + pct * 2.2 + '"></i></span></li>'; }).join("");
    requestAnimationFrame(function () { requestAnimationFrame(function () { $$("i[data-w]", el).forEach(function (i) { i.style.width = Math.min(100, i.dataset.w) + "%"; }); }); });
  }

  /* ---------- Live ---------- */
  var live = 184, spark = [], PAGES = ["/pricing", "/", "/docs/install", "/blog/q4-report", "/signup", "/features/funnels", "/changelog"], CITIES = ["Lyon", "Austin", "Berlin", "Osaka", "Lisbon", "Toronto", "Seoul", "Madrid"];
  var liveR = rng(42);
  for (var s = 0; s < 40; s++) spark.push(170 + liveR() * 40);
  function tick() {
    live = Math.max(90, Math.round(live + (liveR() - 0.48) * 14));
    spark.push(live); spark.shift();
    $("[data-live]").textContent = live;
    $("[data-spark]").innerHTML = '<svg viewBox="0 0 200 56" preserveAspectRatio="none" aria-hidden="true"><path d="' + sparkPath(spark, 200, 56, 4) + '" fill="none" stroke="#4ade80" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>';
    var feed = $("[data-feed]");
    var li = document.createElement("li");
    li.innerHTML = "<span>" + CITIES[Math.floor(liveR() * CITIES.length)] + " viewed " + PAGES[Math.floor(liveR() * PAGES.length)] + "</span><span>now</span>";
    feed.insertBefore(li, feed.firstChild);
    $$("li", feed).forEach(function (x, i) { if (i > 0) x.lastChild.textContent = (i * 2) + "s ago"; if (i > 5) x.remove(); });
  }

  /* ---------- Funnel ---------- */
  var FUNNEL = { all: [100, 46, 21, 9.8, 3.6], desktop: [100, 52, 26, 12.4, 4.9], mobile: [100, 39, 15, 6.9, 2.1] };
  var STEPS = ["Visited site", "Viewed pricing", "Started sign-up", "Activated", "Paid plan"];
  function paintFunnel() {
    var dev = $("[data-device]").value, f = FUNNEL[dev], top = D.visitors.reduce(function (t, x) { return t + x; }, 0) * (dev === "desktop" ? 0.58 : dev === "mobile" ? 0.42 : 1);
    var el = $("[data-funnel]");
    el.innerHTML = f.map(function (p, i) {
      var drop = i ? (100 - p / f[i - 1] * 100).toFixed(0) + "% drop-off" : "Starting point";
      return '<li class="f-step"><div class="f-top"><span>' + STEPS[i] + '</span><strong>' + short(top * p / 100) + '</strong></div><div class="f-col"><i data-v="' + p + '"></i></div><span class="f-drop' + (i ? "" : " first") + '">' + (i ? drop : drop) + ' · ' + p + '%</span></li>';
    }).join("");
    requestAnimationFrame(function () { requestAnimationFrame(function () { $$("i[data-v]", el).forEach(function (i) { i.style.setProperty("--v", Math.max(2, i.dataset.v) + "%"); }); }); });
    var worst = 1, wv = 0;
    for (var k = 1; k < f.length; k++) { var dv = 1 - f[k] / f[k - 1]; if (dv > wv) { wv = dv; worst = k; } }
    $("[data-funnel-notes]").innerHTML =
      '<article class="card note"><span class="muted">Overall conversion</span><strong>' + f[4] + '%</strong><p>Visitors who reached a paid plan in the last ' + range + ' days.</p></article>' +
      '<article class="card note"><span class="muted">Biggest drop-off</span><strong>' + STEPS[worst - 1] + ' → ' + STEPS[worst] + '</strong><p>' + Math.round(wv * 100) + '% leave at this step. Start your next experiment here.</p></article>' +
      '<article class="card note"><span class="muted">Median time to pay</span><strong>' + (dev === "mobile" ? "6.2" : "4.1") + ' days</strong><p>From first visit to first payment.</p></article>';
  }
  $("[data-device]").addEventListener("change", paintFunnel);

  /* ---------- Users table ---------- */
  var FIRST = ["Ava", "Liam", "Mia", "Noah", "Zoe", "Omar", "Lena", "Hugo", "Ines", "Kai", "Sara", "Tom", "Yuki", "Elif", "Ravi", "Nora", "Felix", "Amara", "Jonas", "Chloe", "Mateo", "Ivy", "Sven", "Lucia", "Dev", "Maya", "Leo", "Aisha", "Finn", "Rosa", "Theo", "Hana", "Marco", "Lily", "Adam", "Selin"];
  var LAST = ["Chen", "Moreau", "Silva", "Novak", "Okafor", "Berg", "Kaya", "Rossi", "Tanaka", "Haddad", "Kim", "Fischer", "Garcia", "Dubois", "Patel", "Larsen"];
  var COLORS = ["#ffb547", "#5cc8ff", "#4ade80", "#f472b6", "#c4b5fd", "#fca5a5"];
  var ur = rng(7);
  var USERS = FIRST.map(function (f, i) {
    var l = LAST[Math.floor(ur() * LAST.length)], plan = ["Free", "Growth", "Scale"][Math.floor(ur() * 3)];
    var seen = Math.floor(ur() * ur() * 60 * 24 * 30);
    return { name: f + " " + l, email: (f + "." + l).toLowerCase() + "@example.com", plan: plan, events: Math.floor(ur() * 9000 + 40), seen: seen, status: seen < 60 * 24 * 3 ? "active" : seen < 60 * 24 * 14 ? "idle" : "churned", color: COLORS[i % COLORS.length] };
  });
  var tbl = { q: "", plan: "all", sort: "seen", dir: "asc", page: 0, size: 8 };
  function ago(m) { return m < 60 ? m + " min ago" : m < 1440 ? Math.floor(m / 60) + " h ago" : Math.floor(m / 1440) + " d ago"; }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function paintUsers() {
    var q = tbl.q.toLowerCase();
    var list = USERS.filter(function (u) { return (tbl.plan === "all" || u.plan === tbl.plan) && (!q || u.name.toLowerCase().indexOf(q) > -1 || u.email.indexOf(q) > -1); });
    list.sort(function (a, b) { var A = a[tbl.sort], B = b[tbl.sort]; var c = typeof A === "string" ? A.localeCompare(B) : A - B; return tbl.dir === "asc" ? c : -c; });
    var pages = Math.max(1, Math.ceil(list.length / tbl.size));
    tbl.page = Math.min(tbl.page, pages - 1);
    var rows = list.slice(tbl.page * tbl.size, tbl.page * tbl.size + tbl.size);
    $("[data-user-count]").textContent = list.length + " of " + USERS.length + " users";
    $("[data-rows]").innerHTML = rows.length ? rows.map(function (u) {
      return '<tr><td><span class="user"><i style="background:' + u.color + '">' + u.name.split(" ").map(function (p) { return p[0]; }).join("") + '</i><span>' + esc(u.name) + '<small>' + esc(u.email) + '</small></span></span></td>' +
        '<td class="plan">' + u.plan + '</td><td class="num">' + fmt(u.events) + '</td><td>' + ago(u.seen) + '</td><td><span class="pill ' + u.status + '">' + u.status.charAt(0).toUpperCase() + u.status.slice(1) + '</span></td></tr>';
    }).join("") : '<tr class="empty-row"><td colspan="5">No users match "' + esc(tbl.q) + '". Try another name or clear the plan filter.</td></tr>';
    $("[data-page-info]").textContent = "Page " + (tbl.page + 1) + " of " + pages;
    $('[data-page="-1"]').disabled = tbl.page === 0;
    $('[data-page="1"]').disabled = tbl.page >= pages - 1;
    $$("[data-sort]").forEach(function (b) { if (b.dataset.sort === tbl.sort) b.dataset.dir = tbl.dir; else delete b.dataset.dir; });
  }
  $("[data-search]").addEventListener("input", function (e) { tbl.q = e.target.value.trim(); tbl.page = 0; paintUsers(); });
  $("[data-plan]").addEventListener("change", function (e) { tbl.plan = e.target.value; tbl.page = 0; paintUsers(); });
  $$("[data-sort]").forEach(function (b) { b.addEventListener("click", function () { if (tbl.sort === b.dataset.sort) tbl.dir = tbl.dir === "asc" ? "desc" : "asc"; else { tbl.sort = b.dataset.sort; tbl.dir = b.dataset.sort === "events" ? "desc" : "asc"; } paintUsers(); }); });
  $$("[data-page]").forEach(function (b) { b.addEventListener("click", function () { tbl.page += +b.dataset.page; paintUsers(); }); });

  /* ---------- Settings ---------- */
  $("[data-settings]").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, ok = true;
    var name = f.name.value.trim(), domain = f.domain.value.trim();
    function set(field, msg) { f[field].setAttribute("aria-invalid", msg ? "true" : "false"); $('[data-err="' + field + '"]').textContent = msg; if (msg) ok = false; }
    set("name", name ? "" : "Enter a workspace name.");
    set("domain", /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(domain) ? "" : "Enter a domain like example.com, without https://.");
    var msg = $("[data-saved]");
    if (!ok) { msg.textContent = ""; return; }
    $(".ws strong").textContent = name;
    $(".ws-avatar").textContent = name.charAt(0).toUpperCase();
    msg.textContent = "Saved. Changes apply to the next report.";
    setTimeout(function () { msg.textContent = ""; }, 3000);
  });

  /* ---------- Navigation, range, export ---------- */
  var TITLES = { overview: "Overview", funnels: "Funnels", users: "Users", settings: "Settings" };
  var side = $("[data-side]"), menu = $("[data-menu]"), current = "overview";
  function show(view) {
    current = view;
    $$("[data-panel]").forEach(function (p) { p.hidden = p.dataset.panel !== view; });
    $$("[data-view]").forEach(function (b) { if (b.dataset.view === view) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    $("[data-title]").textContent = TITLES[view];
    $("[data-range-group]").style.visibility = view === "overview" || view === "funnels" ? "visible" : "hidden";
    if (view === "overview") paintLine();
    if (view === "funnels") paintFunnel();
    side.classList.remove("open"); menu.setAttribute("aria-expanded", "false");
    history.replaceState(null, "", "#" + view);
  }
  $$("[data-view]").forEach(function (b) { b.addEventListener("click", function () { show(b.dataset.view); $("#view").focus({ preventScroll: true }); }); });
  menu.addEventListener("click", function () { var o = side.classList.toggle("open"); menu.setAttribute("aria-expanded", String(o)); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && side.classList.contains("open")) { side.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); menu.focus(); } });
  $$("[data-range]").forEach(function (b) {
    b.addEventListener("click", function () {
      range = +b.dataset.range; D = build(range);
      $$("[data-range]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      paintKpis(); paintSources();
      if (current === "overview") paintLine(); else paintFunnel();
    });
  });
  $("[data-export]").addEventListener("click", function () {
    var rows = [["date", "visitors", "signups"]];
    D.visitors.forEach(function (v, i) { rows.push([new Date(Date.now() - (D.visitors.length - 1 - i) * 864e5).toISOString().slice(0, 10), Math.round(v), Math.round(D.signups[i])]); });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.map(function (r) { return r.join(","); }).join("\n")], { type: "text/csv" }));
    a.download = "signal-" + range + "-days.csv"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  var rt, lastW = innerWidth; addEventListener("resize", function () { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rt); rt = setTimeout(function () { if (current === "overview") paintLine(); }, 150); });

  paintKpis(); paintSources(); paintUsers(); for (var t = 0; t < 5; t++) tick();
  setInterval(tick, 2000);
  var start = (location.hash || "").slice(1);
  show(TITLES[start] ? start : "overview");
})();

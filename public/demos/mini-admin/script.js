/* Mini Admin: stats, weekly chart, top products, orders table, dark mode. No dependencies. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var usd = function (n) { return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 }); };
  var root = document.documentElement;

  // Dark mode: saved choice, else the system setting.
  var saved = null; try { saved = localStorage.getItem("mini-theme"); } catch (e) { /* ignore */ }
  var dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  var toggle = $("[data-theme-toggle]");
  function theme(d) { root.dataset.theme = d ? "dark" : "light"; toggle.checked = d; $('meta[name="theme-color"]').content = d ? "#0f1317" : "#f4f6f8"; }
  theme(dark);
  toggle.addEventListener("change", function () { theme(toggle.checked); try { localStorage.setItem("mini-theme", toggle.checked ? "dark" : "light"); } catch (e) { /* ignore */ } });

  $("[data-date]").textContent = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  // Data
  var NAMES = ["Ella Brooks", "Marcus Lee", "Priya Shah", "Tom Becker", "Sofia Rossi", "Jamal Carter", "Hana Sato", "Liam Walsh", "Nadia Haddad", "Oscar Lind", "Grace Kim", "Diego Ramos"];
  var STATUS = ["shipped", "shipped", "pending", "shipped", "refunded", "pending", "shipped", "shipped", "pending", "shipped", "shipped", "pending"];
  var ORDERS = NAMES.map(function (n, i) { return { id: 2318 - i, name: n, date: Date.now() - i * 5.5 * 36e5, total: [86, 142, 39, 220, 64, 118, 57, 305, 74, 98, 49, 163][i], status: STATUS[i] }; });
  var WEEK = { revenue: [1840, 2210, 1960, 2640, 2380, 3120, 2760], orders: [21, 26, 22, 31, 27, 36, 32] };

  function stats() {
    var pending = ORDERS.filter(function (o) { return o.status === "pending"; }).length;
    $("[data-pending-badge]").textContent = pending;
    var rev = WEEK.revenue.reduce(function (a, b) { return a + b; }, 0), ord = WEEK.orders.reduce(function (a, b) { return a + b; }, 0);
    var S = [["Revenue", usd(rev), "+12.4%", true], ["Orders", ord, "+8.1%", true], ["Average order", usd(rev / ord), "+3.9%", true], ["Pending", pending, pending > 3 ? "Needs attention" : "On track", pending <= 3]];
    $("[data-stats]").innerHTML = S.map(function (s, i) {
      return '<article class="stat"><span>' + s[0] + '</span><strong>' + s[1] + '</strong><small class="' + (s[3] ? "up" : "down") + '">' + s[2] + (i < 3 ? " <i>vs last week</i>" : "") + "</small></article>";
    }).join("");
  }

  var metric = "revenue";
  function chart() {
    var d = WEEK[metric], max = Math.max.apply(null, d) * 1.1, el = $("[data-chart]"), today = 6;
    el.innerHTML = d.map(function (v, i) {
      var day = new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString("en-US", { weekday: "short" });
      return '<div class="col' + (i === today ? " today" : "") + '"><em>' + (metric === "revenue" ? usd(v) : v) + '</em><div><i data-h="' + v / max * 100 + '"></i></div><b>' + day + '</b></div>';
    }).join("");
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", (metric === "revenue" ? "Revenue" : "Orders") + " for the last 7 days");
    requestAnimationFrame(function () { requestAnimationFrame(function () { $$("i[data-h]", el).forEach(function (i) { i.style.height = i.dataset.h + "%"; }); }); });
  }
  $$("[data-metric]").forEach(function (b) { b.addEventListener("click", function () { metric = b.dataset.metric; $$("[data-metric]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); chart(); }); });

  $("[data-top]").innerHTML = [["☕", "Ceramic pour-over set", "64 sold", 3136], ["🧴", "Hand soap refill, 1 L", "112 sold", 2240], ["🕯️", "Cedar candle", "58 sold", 1682], ["🧺", "Linen bread basket", "41 sold", 1189], ["🌿", "Herb kitchen kit", "37 sold", 925]]
    .map(function (p) { return '<li><span class="thumb" aria-hidden="true">' + p[0] + '</span><span><strong>' + p[1] + '</strong><small>' + p[2] + '</small></span><b>' + usd(p[3]) + "</b></li>"; }).join("");

  var q = "", status = "all";
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function rows() {
    var list = ORDERS.filter(function (o) { return (status === "all" || o.status === status) && (!q || o.name.toLowerCase().indexOf(q) > -1 || String(o.id).indexOf(q) > -1); });
    $("[data-rows]").innerHTML = list.length ? list.map(function (o) {
      var t = new Date(o.date);
      return '<tr><td><strong>#' + o.id + '</strong></td><td>' + esc(o.name) + '</td><td>' + t.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + ", " + t.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) + '</td><td class="money">' + usd(o.total) + '</td>' +
        '<td><span class="status ' + o.status + '">' + o.status.charAt(0).toUpperCase() + o.status.slice(1) + '</span></td><td class="r">' + (o.status === "pending" ? '<button class="act" type="button" data-ship="' + o.id + '">Mark shipped</button>' : "") + "</td></tr>";
    }).join("") : '<tr class="empty"><td colspan="6">No orders match. Clear the search or pick another status.</td></tr>';
  }
  $("[data-q]").addEventListener("input", function (e) { q = e.target.value.trim().toLowerCase().replace("#", ""); rows(); });
  $("[data-status]").addEventListener("change", function (e) { status = e.target.value; rows(); });
  $("[data-rows]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-ship]"); if (!b) return;
    ORDERS.find(function (o) { return o.id === +b.dataset.ship; }).status = "shipped";
    rows(); stats();
  });

  // Mobile menu
  var side = $("[data-side]"), menu = $("[data-menu]");
  menu.addEventListener("click", function () { var o = side.classList.toggle("open"); menu.setAttribute("aria-expanded", String(o)); });
  $$("a", side).forEach(function (a) {
    a.addEventListener("click", function () {
      $$("a", side).forEach(function (x) { x.removeAttribute("aria-current"); }); a.setAttribute("aria-current", "page");
      side.classList.remove("open"); menu.setAttribute("aria-expanded", "false");
    });
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && side.classList.contains("open")) { side.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); menu.focus(); } });

  stats(); chart(); rows();
})();

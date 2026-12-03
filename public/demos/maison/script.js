/* Maison furniture store: products, filters, quick view, bag. No dependencies. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return "$" + n.toLocaleString("en-US"); };

  /* ---------- Furniture drawings (SVG, coloured by data-color) ---------- */
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function tint(hex, keep) {
    var n = parseInt(hex.slice(1), 16), bg = [243, 238, 230];
    var c = [n >> 16, (n >> 8) & 255, n & 255].map(function (v, i) { return Math.round(v * keep + bg[i] * (1 - keep)); });
    return "rgb(" + c.join(",") + ")";
  }
  var WOOD = "#7a5638";
  var ART = {
    sofa: function (c) {
      return '<svg viewBox="0 0 300 150"><rect x="20" y="28" width="260" height="70" rx="22" fill="' + shade(c, -18) + '"/>' +
        '<rect x="6" y="58" width="44" height="66" rx="18" fill="' + c + '"/><rect x="250" y="58" width="44" height="66" rx="18" fill="' + c + '"/>' +
        '<rect x="40" y="80" width="110" height="40" rx="12" fill="' + shade(c, 12) + '"/><rect x="150" y="80" width="110" height="40" rx="12" fill="' + shade(c, 6) + '"/>' +
        '<rect x="30" y="122" width="10" height="22" rx="3" fill="' + WOOD + '"/><rect x="260" y="122" width="10" height="22" rx="3" fill="' + WOOD + '"/></svg>';
    },
    armchair: function (c) {
      return '<svg viewBox="0 0 160 150"><rect x="28" y="16" width="104" height="80" rx="26" fill="' + shade(c, -16) + '"/>' +
        '<rect x="8" y="56" width="34" height="64" rx="15" fill="' + c + '"/><rect x="118" y="56" width="34" height="64" rx="15" fill="' + c + '"/>' +
        '<rect x="36" y="80" width="88" height="38" rx="12" fill="' + shade(c, 12) + '"/>' +
        '<path d="M26 120 20 146M134 120 140 146" stroke="' + WOOD + '" stroke-width="7" stroke-linecap="round"/></svg>';
    },
    chair: function (c) {
      return '<svg viewBox="0 0 120 170"><rect x="26" y="8" width="68" height="62" rx="12" fill="' + c + '"/>' +
        '<rect x="34" y="18" width="52" height="8" rx="4" fill="' + shade(c, 25) + '"/>' +
        '<rect x="18" y="84" width="84" height="16" rx="6" fill="' + shade(c, -10) + '"/>' +
        '<path d="M32 70v14M88 70v14" stroke="' + c + '" stroke-width="8"/>' +
        '<path d="M26 100 20 164M94 100 100 164M40 100v60M80 100v60" stroke="' + c + '" stroke-width="7" stroke-linecap="round"/></svg>';
    },
    bed: function (c) {
      return '<svg viewBox="0 0 300 150"><rect x="10" y="20" width="70" height="120" rx="10" fill="' + WOOD + '"/>' +
        '<rect x="70" y="72" width="222" height="46" rx="10" fill="#efe9de"/>' +
        '<rect x="88" y="56" width="58" height="26" rx="12" fill="#fbf8f3"/>' +
        '<rect x="120" y="70" width="172" height="48" rx="12" fill="' + c + '"/>' +
        '<rect x="70" y="118" width="226" height="16" rx="4" fill="' + shade(WOOD, -10) + '"/>' +
        '<rect x="276" y="128" width="10" height="16" fill="' + WOOD + '"/></svg>';
    },
    pendant: function (c) {
      return '<svg viewBox="0 0 160 170"><path d="M80 0v62" stroke="#22201c" stroke-width="2"/>' +
        '<path d="M30 118a50 50 0 0 1 100 0Z" fill="' + c + '"/><rect x="72" y="58" width="16" height="14" rx="3" fill="#22201c"/>' +
        '<ellipse cx="80" cy="122" rx="20" ry="7" fill="#fff4d6"/><ellipse cx="80" cy="150" rx="56" ry="10" fill="' + c + '" opacity=".18"/></svg>';
    },
    floorlamp: function (c) {
      return '<svg viewBox="0 0 100 300"><path d="M50 70v200" stroke="' + c + '" stroke-width="5"/>' +
        '<path d="M20 70 32 18h36l12 52Z" fill="#efe4cf" stroke="' + shade(c, 40) + '" stroke-width="2"/>' +
        '<ellipse cx="50" cy="280" rx="30" ry="8" fill="' + c + '"/></svg>';
    },
    coffeetable: function (c) {
      return '<svg viewBox="0 0 240 90"><ellipse cx="120" cy="26" rx="112" ry="20" fill="' + shade(c, 18) + '"/>' +
        '<path d="M8 26v8c0 11 50 20 112 20s112-9 112-20v-8c0 11-50 20-112 20S8 37 8 26Z" fill="' + c + '"/>' +
        '<path d="M60 50 50 88M180 50l10 38M120 54v34" stroke="' + shade(c, -20) + '" stroke-width="7" stroke-linecap="round"/></svg>';
    },
    table: function (c) {
      return '<svg viewBox="0 0 260 150"><rect x="6" y="30" width="248" height="18" rx="5" fill="' + c + '"/>' +
        '<rect x="6" y="48" width="248" height="6" fill="' + shade(c, -22) + '"/>' +
        '<path d="M30 54 22 146M230 54l8 92M60 54v92M200 54v92" stroke="' + shade(c, -10) + '" stroke-width="9" stroke-linecap="round"/></svg>';
    },
    sideboard: function (c) {
      return '<svg viewBox="0 0 280 160"><rect x="10" y="22" width="260" height="104" rx="8" fill="' + c + '"/>' +
        '<path d="M75 30v88M140 30v88M205 30v88" stroke="' + shade(c, -24) + '" stroke-width="2"/>' +
        '<path d="M65 74v12M130 74v12M195 74v12M260 74v12" stroke="#d9c49a" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M28 126 22 154M252 126l6 28" stroke="' + shade(c, -30) + '" stroke-width="8" stroke-linecap="round"/></svg>';
    },
    stool: function (c) {
      return '<svg viewBox="0 0 120 170"><ellipse cx="60" cy="24" rx="50" ry="14" fill="' + shade(c, 16) + '"/>' +
        '<path d="M10 24v8c0 8 22 14 50 14s50-6 50-14v-8c0 8-22 14-50 14S10 32 10 24Z" fill="' + c + '"/>' +
        '<path d="M28 42 16 166M92 42l12 124M60 46v120" stroke="' + shade(c, -18) + '" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M24 120h72" stroke="' + shade(c, -18) + '" stroke-width="5"/></svg>';
    },
    shelf: function (c) {
      return '<svg viewBox="0 0 180 220"><path d="M14 6v208M166 6v208" stroke="' + shade(c, -20) + '" stroke-width="8"/>' +
        '<path d="M14 50h152M14 110h152M14 170h152" stroke="' + c + '" stroke-width="10"/>' +
        '<rect x="30" y="20" width="14" height="30" fill="#4b5a3c"/><rect x="48" y="26" width="12" height="24" fill="#c58f45"/>' +
        '<circle cx="128" cy="92" r="16" fill="#e8dfd1"/><rect x="40" y="136" width="44" height="34" rx="4" fill="#b9a07c"/></svg>';
    },
    tablelamp: function (c) {
      return '<svg viewBox="0 0 120 170"><path d="M22 70 34 14h52l12 56Z" fill="#efe4cf" stroke="' + shade(c, 30) + '" stroke-width="2"/>' +
        '<path d="M60 70v52" stroke="' + c + '" stroke-width="5"/><path d="M34 160c0-26 12-38 26-38s26 12 26 38Z" fill="' + c + '"/></svg>';
    }
  };
  function draw(type, color) { return (ART[type] || ART.chair)(color || "#8c6b4f"); }
  $$("[data-art]").forEach(function (el) { el.innerHTML = draw(el.dataset.art, el.dataset.color); });

  /* ---------- Catalogue ---------- */
  var FINISH = {
    "Natural linen": "#cdbb9c", "Sand bouclé": "#e2d6c3", "Olive": "#6d7a55", "Rust": "#a5583a", "Charcoal": "#3d3a36",
    "Natural oak": "#c19a6b", "Smoked oak": "#7a5638", "Walnut": "#5a3d28", "Black oak": "#2e2a26",
    "Brass": "#c58f45", "Chalk": "#e9e4da", "Forest": "#2f3a2a"
  };
  var PRODUCTS = [
    { id: "alba", name: "Alba three-seat sofa", type: "seating", room: "living", art: "sofa", price: 1890, badge: "Bestseller", finishes: ["Natural linen", "Olive", "Charcoal"], desc: "Deep seat, feather-wrapped cushions and removable linen covers on a solid oak frame. 220 cm wide." },
    { id: "otto", name: "Otto lounge chair", type: "seating", room: "living", art: "armchair", price: 890, finishes: ["Rust", "Sand bouclé", "Olive"], desc: "A low, wide reading chair with a curved back that holds you upright without feeling stiff." },
    { id: "ines", name: "Inès dining chair", type: "seating", room: "dining", art: "chair", price: 320, finishes: ["Walnut", "Natural oak", "Black oak"], desc: "Steam-bent back, woven paper-cord seat. Light enough to lift with one hand." },
    { id: "lune", name: "Lune coffee table", type: "tables", room: "living", art: "coffeetable", price: 640, badge: "New", finishes: ["Smoked oak", "Walnut", "Natural oak"], desc: "Oval top in solid smoked oak on three splayed legs. Rounded edges for homes with children." },
    { id: "tavola", name: "Tavola dining table", type: "tables", room: "dining", art: "table", price: 1450, finishes: ["Natural oak", "Walnut", "Black oak"], desc: "Seats six, or eight with the extension leaf. Hard-wax finish that shrugs off wine and water." },
    { id: "rive", name: "Rive sideboard", type: "storage", room: "dining", art: "sideboard", price: 1280, finishes: ["Walnut", "Natural oak", "Black oak"], desc: "Four doors with soft-close hinges and adjustable shelves. Brass pulls age with use." },
    { id: "nid", name: "Nid bed frame", type: "storage", room: "bedroom", art: "bed", price: 1690, badge: "New", finishes: ["Olive", "Natural linen", "Charcoal"], desc: "Queen-size frame with a padded oak headboard and slatted base. No box spring needed." },
    { id: "cove", name: "Cove bookshelf", type: "storage", room: "living", art: "shelf", price: 760, finishes: ["Natural oak", "Smoked oak", "Walnut"], desc: "Three deep shelves that take art books and records. Fixes to the wall with the included bracket." },
    { id: "pico", name: "Pico counter stool", type: "seating", room: "dining", art: "stool", price: 260, finishes: ["Natural oak", "Black oak", "Walnut"], desc: "Turned legs and a dished seat at counter height, 65 cm. A footrest ring keeps it steady." },
    { id: "orbe", name: "Orbe pendant light", type: "lighting", room: "lighting", art: "pendant", price: 340, finishes: ["Brass", "Chalk", "Forest"], desc: "Spun-metal dome on a 2 m fabric cord. Takes a standard E27 bulb, dimmable." },
    { id: "faro", name: "Faro floor lamp", type: "lighting", room: "lighting", art: "floorlamp", price: 420, finishes: ["Forest", "Brass", "Chalk"], desc: "Linen shade on a slim steel stem, 160 cm tall. Foot switch on the cord." },
    { id: "soli", name: "Soli table lamp", type: "lighting", room: "bedroom", art: "tablelamp", price: 210, finishes: ["Chalk", "Forest", "Brass"], desc: "Glazed ceramic base with a pleated shade. Warm, low light for a bedside table." }
  ];
  var byId = function (id) { return PRODUCTS.find(function (p) { return p.id === id; }); };

  /* ---------- Grid, filters, sort ---------- */
  var grid = $("[data-grid]");
  var countEl = $("[data-result-count]");
  var state = { filter: "all", room: null, sort: "featured" };
  var ROOM_NAME = { living: "living room", dining: "dining", bedroom: "bedroom", lighting: "lighting" };

  function render() {
    var list = PRODUCTS.filter(function (p) {
      if (state.room) return p.room === state.room || (state.room === "lighting" && p.type === "lighting");
      return state.filter === "all" || p.type === state.filter;
    });
    if (state.sort === "low") list = list.slice().sort(function (a, b) { return a.price - b.price; });
    if (state.sort === "high") list = list.slice().sort(function (a, b) { return b.price - a.price; });
    countEl.textContent = list.length + (list.length === 1 ? " piece" : " pieces") + (state.room ? " for the " + ROOM_NAME[state.room] : "");
    if (!list.length) { grid.innerHTML = '<li class="empty">Nothing here yet. Try another filter.</li>'; return; }
    grid.innerHTML = list.map(function (p) {
      var col = FINISH[p.finishes[0]];
      return '<li class="card">' +
        '<div class="card-media" style="--tone:' + tint(col, 0.22) + '">' +
        (p.badge ? '<span class="card-badge">' + p.badge + '</span>' : "") +
        '<div class="art">' + draw(p.art, col) + '</div>' +
        '<button class="card-quick" type="button" data-quick="' + p.id + '">Quick view</button></div>' +
        '<div class="card-top"><h3>' + p.name + '</h3><span class="card-price">' + money(p.price) + '</span></div>' +
        '<p class="card-meta"><span class="dots">' + p.finishes.map(function (f) { return '<i style="background:' + FINISH[f] + '" title="' + f + '"></i>'; }).join("") + '</span>' + p.finishes.length + ' finishes</p></li>';
    }).join("");
  }

  $$("[data-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.filter = b.dataset.filter; state.room = null;
      $$("[data-filter]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      render();
    });
  });
  $("[data-sort]").addEventListener("change", function (e) { state.sort = e.target.value; render(); });
  $$("[data-room]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.room = b.dataset.room; state.filter = "all";
      $$("[data-filter]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      render();
      $("#shop").scrollIntoView({ behavior: "smooth" });
    });
  });
  // Real room counts
  $$("[data-room]").forEach(function (b) {
    var r = b.dataset.room;
    var n = PRODUCTS.filter(function (p) { return p.room === r || (r === "lighting" && p.type === "lighting"); }).length;
    var s = $("small", b); if (s) s.textContent = n + (n === 1 ? " piece" : " pieces");
  });

  /* ---------- Dialog helpers (focus trap, Esc) ---------- */
  var lastFocus = null;
  function openLayer(el) {
    lastFocus = document.activeElement;
    el.hidden = false; document.body.style.overflow = "hidden";
    var f = $("button, [href], input, select", el); if (f) f.focus();
  }
  function closeLayer(el) {
    el.hidden = true; document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  function trap(el, e) {
    if (e.key === "Escape") { closeLayer(el); return; }
    if (e.key !== "Tab") return;
    var f = $$("button, [href], input, select", el).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }

  /* ---------- Quick view ---------- */
  var modal = $("[data-modal]");
  var qv = { p: null, finish: null, qty: 1 };
  function paintQv() {
    var col = FINISH[qv.finish];
    $("[data-qv-art]").innerHTML = draw(qv.p.art, col);
    $("[data-qv-art]").style.setProperty("--tone", tint(col, 0.22));
    $("[data-qv-finish]").textContent = qv.finish;
    $("[data-qv-qty]").textContent = qv.qty;
    $$(".swatch", modal).forEach(function (s) { s.setAttribute("aria-checked", String(s.dataset.finish === qv.finish)); });
  }
  function openQuick(id) {
    var p = byId(id); if (!p) return;
    qv = { p: p, finish: p.finishes[0], qty: 1 };
    $("[data-qv-type]").textContent = p.type.charAt(0).toUpperCase() + p.type.slice(1);
    $("[data-qv-title]").textContent = p.name;
    $("[data-qv-price]").textContent = money(p.price);
    $("[data-qv-desc]").textContent = p.desc;
    var sw = $("[data-qv-swatches]");
    sw.setAttribute("role", "radiogroup");
    sw.innerHTML = p.finishes.map(function (f) {
      return '<button type="button" class="swatch" role="radio" data-finish="' + f + '" aria-label="' + f + '" style="background:' + FINISH[f] + '"></button>';
    }).join("");
    paintQv();
    openLayer(modal);
  }
  grid.addEventListener("click", function (e) { var b = e.target.closest("[data-quick]"); if (b) openQuick(b.dataset.quick); });
  modal.addEventListener("click", function (e) {
    if (e.target.closest("[data-close-modal]")) { closeLayer(modal); return; }
    var s = e.target.closest(".swatch"); if (s) { qv.finish = s.dataset.finish; paintQv(); return; }
    var q = e.target.closest("[data-qty]"); if (q) { qv.qty = Math.max(1, Math.min(9, qv.qty + Number(q.dataset.qty))); paintQv(); return; }
    if (e.target.closest("[data-qv-add]")) { addToBag(qv.p.id, qv.finish, qv.qty); closeLayer(modal); openBag(); }
  });
  modal.addEventListener("keydown", function (e) { trap(modal, e); });

  /* ---------- Bag ---------- */
  var KEY = "maison-bag";
  var FREE = 500;
  var bag = [];
  try { bag = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { bag = []; }
  bag = bag.filter(function (l) { return byId(l.id); });
  var drawer = $("[data-drawer]");
  var countBadge = $("[data-bag-count]");

  function save() { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch (e) { /* storage off */ } }
  function total() { return bag.reduce(function (s, l) { return s + byId(l.id).price * l.qty; }, 0); }
  function addToBag(id, finish, qty) {
    var line = bag.find(function (l) { return l.id === id && l.finish === finish; });
    if (line) line.qty = Math.min(9, line.qty + qty); else bag.push({ id: id, finish: finish, qty: qty });
    save(); paintBag();
    countBadge.classList.remove("bump"); void countBadge.offsetWidth; countBadge.classList.add("bump");
  }
  function paintBag() {
    var items = bag.reduce(function (s, l) { return s + l.qty; }, 0);
    countBadge.hidden = items === 0; countBadge.textContent = items;
    var t = total();
    $("[data-bag-total]").textContent = money(t);
    var left = FREE - t;
    $("[data-ship-text]").textContent = t === 0 ? "Free delivery on orders over " + money(FREE) + "." : left > 0 ? "Add " + money(left) + " more for free delivery." : "Your order ships free.";
    $("[data-ship-fill]").style.width = Math.min(100, (t / FREE) * 100) + "%";
    $("[data-checkout]").disabled = items === 0;
    $("[data-checkout-msg]").textContent = "";
    var list = $("[data-bag-list]");
    if (!bag.length) { list.innerHTML = '<li class="bag-empty">Your bag is empty.</li>'; return; }
    list.innerHTML = bag.map(function (l, i) {
      var p = byId(l.id); var col = FINISH[l.finish];
      return '<li class="bag-item"><div class="bag-thumb" style="--tone:' + tint(col, 0.22) + '">' + draw(p.art, col) + '</div>' +
        '<div><h4>' + p.name + '</h4><small>' + l.finish + '</small>' +
        '<div class="bag-qty"><button type="button" data-line="' + i + '" data-step="-1" aria-label="Decrease">−</button><span>' + l.qty + '</span><button type="button" data-line="' + i + '" data-step="1" aria-label="Increase">+</button></div></div>' +
        '<div class="bag-side"><strong>' + money(p.price * l.qty) + '</strong><button type="button" class="bag-remove" data-remove="' + i + '">Remove</button></div></li>';
    }).join("");
  }
  function openBag() { paintBag(); openLayer(drawer); }
  $("[data-open-bag]").addEventListener("click", openBag);
  drawer.addEventListener("click", function (e) {
    if (e.target.closest("[data-close-bag]")) { closeLayer(drawer); return; }
    var st = e.target.closest("[data-step]");
    if (st) {
      var l = bag[Number(st.dataset.line)];
      l.qty += Number(st.dataset.step);
      if (l.qty < 1) bag.splice(Number(st.dataset.line), 1); else l.qty = Math.min(9, l.qty);
      save(); paintBag(); return;
    }
    var rm = e.target.closest("[data-remove]");
    if (rm) { bag.splice(Number(rm.dataset.remove), 1); save(); paintBag(); return; }
    if (e.target.closest("[data-checkout]")) {
      $("[data-checkout-msg]").textContent = "This is a template demo. Connect Shopify, Stripe or your own checkout here.";
    }
  });
  drawer.addEventListener("keydown", function (e) { trap(drawer, e); });

  /* ---------- Menu, newsletter, year, reveal ---------- */
  var menuBtn = $(".menu-btn"), nav = $("#nav");
  menuBtn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }); });

  $("[data-news]").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("input", e.target);
    $("[data-news-msg]").textContent = "Thanks. You'll hear from us when the winter pieces land.";
    input.value = "";
  });
  $("[data-year]").textContent = new Date().getFullYear();

  $$(".sec-head, .room, .mat-list li, .visit-in > *").forEach(function (el) { el.classList.add("reveal"); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else { $$(".reveal").forEach(function (el) { el.classList.add("in"); }); }

  render();
  paintBag();
})();

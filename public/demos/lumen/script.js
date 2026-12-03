/* Lumen skincare shop: routine builder, skin filter, ingredients, bag with samples. No dependencies. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return "$" + n; };

  /* ---------- Bottle drawings ---------- */
  function dark(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    var f = function (v) { return Math.max(0, Math.min(255, v + a)); };
    return "rgb(" + f(n >> 16) + "," + f((n >> 8) & 255) + "," + f(n & 255) + ")";
  }
  var LABEL = '<rect x="22" y="__Y" width="56" height="__H" rx="4" fill="#fff" opacity=".9"/><rect x="30" y="__T" width="40" height="3" rx="1.5" fill="#1d2a33" opacity=".7"/><rect x="34" y="__U" width="32" height="2" rx="1" fill="#1d2a33" opacity=".3"/>';
  function label(y, h) { return LABEL.replace("__Y", y).replace("__H", h).replace("__T", y + h * 0.35).replace("__U", y + h * 0.6); }
  var BOTTLE = {
    pump: function (c) {
      return '<svg viewBox="0 0 100 220" preserveAspectRatio="xMidYMax meet"><path d="M44 8h26v8H52v16h-8Z" fill="#1d2a33"/><rect x="40" y="30" width="20" height="18" rx="3" fill="#1d2a33"/>' +
        '<rect x="12" y="46" width="76" height="170" rx="18" fill="' + c + '"/><rect x="18" y="54" width="8" height="150" rx="4" fill="#fff" opacity=".35"/>' + label(110, 56) + '</svg>';
    },
    dropper: function (c) {
      return '<svg viewBox="0 0 100 220" preserveAspectRatio="xMidYMax meet"><rect x="40" y="10" width="20" height="40" rx="10" fill="#1d2a33"/><rect x="34" y="46" width="32" height="22" rx="3" fill="' + dark(c, -60) + '"/>' +
        '<path d="M20 90c0-14 10-22 30-22s30 8 30 22v110c0 9-7 16-16 16H36c-9 0-16-7-16-16Z" fill="' + c + '"/><rect x="26" y="96" width="7" height="104" rx="3.5" fill="#fff" opacity=".35"/>' + label(124, 50) + '</svg>';
    },
    jar: function (c) {
      return '<svg viewBox="0 0 120 220" preserveAspectRatio="xMidYMax meet"><rect x="14" y="118" width="92" height="30" rx="8" fill="' + dark(c, -40) + '"/>' +
        '<rect x="8" y="144" width="104" height="72" rx="18" fill="' + c + '"/><rect x="16" y="152" width="8" height="54" rx="4" fill="#fff" opacity=".35"/>' +
        '<rect x="32" y="162" width="56" height="36" rx="4" fill="#fff" opacity=".9"/><rect x="42" y="174" width="36" height="3" rx="1.5" fill="#1d2a33" opacity=".7"/><rect x="46" y="184" width="28" height="2" rx="1" fill="#1d2a33" opacity=".3"/></svg>';
    },
    tube: function (c) {
      return '<svg viewBox="0 0 100 220" preserveAspectRatio="xMidYMax meet"><path d="M20 10h60l-6 16H26Z" fill="' + dark(c, -30) + '"/><path d="M18 26h64l-4 150H22Z" fill="' + c + '"/>' +
        '<rect x="34" y="176" width="32" height="40" rx="6" fill="#1d2a33"/><rect x="24" y="34" width="7" height="130" rx="3.5" fill="#fff" opacity=".35"/>' + label(84, 52) + '</svg>';
    },
    mist: function (c) {
      return '<svg viewBox="0 0 100 220" preserveAspectRatio="xMidYMax meet"><rect x="36" y="16" width="28" height="30" rx="6" fill="#1d2a33"/><rect x="62" y="24" width="10" height="6" rx="2" fill="#1d2a33"/>' +
        '<rect x="20" y="44" width="60" height="172" rx="30" fill="' + c + '"/><rect x="27" y="58" width="7" height="140" rx="3.5" fill="#fff" opacity=".35"/>' + label(112, 54) + '</svg>';
    }
  };
  function bottle(type, color) { return (BOTTLE[type] || BOTTLE.pump)(color); }
  $$("[data-bottle]").forEach(function (el) { el.innerHTML = bottle(el.dataset.bottle, el.dataset.color); });

  /* ---------- Catalogue ---------- */
  var P = [
    { id: "cleanser", name: "Oat cream cleanser", step: "Cleanse", art: "pump", color: "#e7ddcc", price: 24, skins: ["dry", "sensitive"], ing: ["oat", "glycerin"], desc: "A milky wash that leaves skin soft, never tight." },
    { id: "gel", name: "Clarifying gel cleanser", step: "Cleanse", art: "tube", color: "#cfe0d8", price: 22, skins: ["oily"], ing: ["zinc", "glycerin"], desc: "A low-foam gel that clears oil without stripping." },
    { id: "niacin", name: "10% niacinamide serum", step: "Treat", art: "dropper", color: "#dfe3ee", price: 32, skins: ["oily", "sensitive"], ing: ["niacinamide", "zinc"], desc: "Calms redness and evens tone over four weeks.", tag: "Bestseller" },
    { id: "retinal", name: "Gentle retinal serum", step: "Treat", art: "dropper", color: "#f2d9c9", price: 46, skins: ["dry", "oily"], ing: ["retinal", "squalane"], desc: "Low-strength retinal for smoother skin, evenings only.", tag: "Evening" },
    { id: "barrier", name: "Barrier cream", step: "Moisturise", art: "jar", color: "#e8e1f0", price: 34, skins: ["dry", "sensitive"], ing: ["ceramides", "squalane"], desc: "A rich cream that repairs a damaged skin barrier." },
    { id: "lotion", name: "Light daily lotion", step: "Moisturise", art: "pump", color: "#d9e8e6", price: 28, skins: ["oily", "sensitive"], ing: ["glycerin", "niacinamide"], desc: "Weightless hydration that sinks in under a minute." },
    { id: "spf", name: "Mineral SPF 40", step: "Protect", art: "tube", color: "#f4e6c8", price: 30, skins: ["dry", "oily", "sensitive"], ing: ["zinc", "squalane"], desc: "Sheer zinc sunscreen with no white cast.", tag: "New" },
    { id: "mist", name: "Overnight oat mask", step: "Protect", art: "mist", color: "#e5ecd9", price: 26, skins: ["dry", "sensitive"], ing: ["oat", "ceramides"], desc: "A sleeping mist that locks in moisture overnight." }
  ];
  var byId = function (id) { return P.find(function (p) { return p.id === id; }); };
  var tone = function (hex) { var n = parseInt(hex.slice(1), 16); var m = function (v) { return Math.round(v * 0.55 + 255 * 0.45); }; return "rgb(" + m(n >> 16) + "," + m((n >> 8) & 255) + "," + m(n & 255) + ")"; };

  /* ---------- Routine ---------- */
  var ROUTINE = {
    am: [["cleanser", "Cleanse", "Wash with lukewarm water for 30 seconds."], ["niacin", "Treat", "Three drops, pressed in while skin is damp."], ["lotion", "Moisturise", "A pea-sized amount over face and neck."], ["spf", "Protect", "Two finger lengths, reapply at midday."]],
    pm: [["cleanser", "Cleanse", "Massage for a minute to lift sunscreen."], ["retinal", "Treat", "Start twice a week, then every night."], ["barrier", "Moisturise", "Seal in the serum and soothe."], ["mist", "Protect", "Three sprays before bed for overnight moisture."]]
  };
  var time = "am";
  function paintRoutine() {
    var r = ROUTINE[time];
    $("[data-steps]").innerHTML = r.map(function (s) {
      var p = byId(s[0]);
      return '<li class="step"><span class="step-label"><span>' + money(p.price) + '</span></span><div class="step-art">' + bottle(p.art, p.color) + '</div><h3>' + p.name + '</h3><p>' + s[2] + '</p></li>';
    }).join("");
    var sum = r.reduce(function (t, s) { return t + byId(s[0]).price; }, 0);
    var deal = Math.round(sum * 0.85);
    $("[data-routine-total]").innerHTML = (time === "am" ? "Morning" : "Evening") + " routine: <strong>" + money(deal) + "</strong> <span class='muted'><s>" + money(sum) + "</s> · 15% off as a set</span>";
  }
  $$("[data-time]").forEach(function (b) {
    b.addEventListener("click", function () {
      time = b.dataset.time;
      $$("[data-time]").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
      paintRoutine();
    });
  });
  $("[data-add-routine]").addEventListener("click", function () {
    ROUTINE[time].forEach(function (s) { add(s[0], true); });
    toast((time === "am" ? "Morning" : "Evening") + " routine added to your bag");
  });

  /* ---------- Products ---------- */
  var skin = "all";
  function paintProducts() {
    var list = P.filter(function (p) { return skin === "all" || p.skins.indexOf(skin) > -1; });
    $("[data-count]").textContent = list.length + " products" + (skin === "all" ? "" : " for " + skin + " skin");
    $("[data-products]").innerHTML = list.map(function (p) {
      return '<li class="product" id="p-' + p.id + '"><div class="p-media" style="--tone:' + tone(p.color) + '">' + (p.tag ? '<span class="p-tag">' + p.tag + '</span>' : "") + bottle(p.art, p.color) + '</div>' +
        '<div class="p-row"><h3>' + p.name + '</h3><span class="p-price">' + money(p.price) + '</span></div><p class="p-desc">' + p.desc + '</p>' +
        '<button class="p-add" type="button" data-add="' + p.id + '">Add to bag</button></li>';
    }).join("");
  }
  $$("[data-skin]").forEach(function (b) {
    b.addEventListener("click", function () {
      skin = b.dataset.skin;
      $$("[data-skin]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      paintProducts();
    });
  });
  $("[data-products]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-add]"); if (!b) return;
    add(b.dataset.add);
    b.classList.add("added"); b.textContent = "Added";
    setTimeout(function () { b.classList.remove("added"); b.textContent = "Add to bag"; }, 1400);
  });

  /* ---------- Ingredients ---------- */
  var ING = {
    niacinamide: ["Niacinamide", "Vitamin B3", "Strengthens the skin barrier, calms redness and makes pores look smaller. We use 10%, the strength studied most for redness."],
    ceramides: ["Ceramides", "Skin-identical lipids", "The fats that hold skin cells together. Adding them back repairs dry, flaky or reactive skin."],
    oat: ["Colloidal oat", "Finely milled oats", "Soothes itching and irritation. One of the few ingredients approved as a skin protectant."],
    squalane: ["Squalane", "From olives", "A light oil your skin already makes. It softens without clogging pores."],
    zinc: ["Zinc", "Zinc oxide and PCA", "In sunscreen it reflects UV. In serums and cleansers it helps control oil."],
    retinal: ["Retinal", "Vitamin A", "Speeds up skin renewal for smoother texture. Gentler than retinoic acid and faster than retinol."],
    glycerin: ["Glycerin", "Plant-derived", "Draws water into the skin and keeps it there. Simple, cheap and very effective."]
  };
  var ingList = $("[data-ing-list]"), ingCard = $("[data-ing-card]");
  ingList.innerHTML = Object.keys(ING).map(function (k, i) { return '<button type="button" role="tab" aria-selected="' + (i === 0) + '" data-ing="' + k + '">' + ING[k][0] + '</button>'; }).join("");
  function paintIng(k) {
    var d = ING[k], used = P.filter(function (p) { return p.ing.indexOf(k) > -1; });
    ingCard.classList.remove("swap"); void ingCard.offsetWidth; ingCard.classList.add("swap");
    ingCard.innerHTML = '<span class="ing-from">' + d[1] + '</span><h3>' + d[0] + '</h3><p>' + d[2] + '</p><p class="muted">Found in ' + used.length + ' product' + (used.length === 1 ? "" : "s") + ':</p>' +
      '<div class="ing-uses">' + used.map(function (p) { return '<a href="#p-' + p.id + '" data-jump="' + p.id + '">' + p.name + '</a>'; }).join("") + '</div>';
  }
  ingList.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ing]"); if (!b) return;
    $$("[data-ing]").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
    paintIng(b.dataset.ing);
  });
  ingCard.addEventListener("click", function (e) {
    if (!e.target.closest("[data-jump]")) return;
    if (skin !== "all") { skin = "all"; $$("[data-skin]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.skin === "all")); }); paintProducts(); }
  });
  paintIng("niacinamide");

  /* ---------- Bag ---------- */
  var KEY = "lumen-bag", SAMPLES = ["Barrier cream", "Niacinamide serum", "Mineral SPF", "Oat cleanser", "Retinal serum"];
  var data = { lines: [], samples: [] };
  try { data = JSON.parse(localStorage.getItem(KEY)) || data; } catch (e) { /* ignore */ }
  data.lines = (data.lines || []).filter(function (l) { return byId(l.id); });
  data.samples = (data.samples || []).filter(function (s) { return SAMPLES.indexOf(s) > -1; }).slice(0, 2);
  var drawer = $("[data-drawer]"), countEl = $("[data-bag-count]");
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ } }
  function add(id, quiet) {
    var l = data.lines.find(function (x) { return x.id === id; });
    if (l) l.qty = Math.min(9, l.qty + 1); else data.lines.push({ id: id, qty: 1 });
    save(); paintBag();
    countEl.classList.remove("bump"); void countEl.offsetWidth; countEl.classList.add("bump");
    if (!quiet) toast(byId(id).name + " added");
  }
  function paintBag() {
    var n = data.lines.reduce(function (s, l) { return s + l.qty; }, 0);
    countEl.textContent = n;
    var total = data.lines.reduce(function (s, l) { return s + byId(l.id).price * l.qty; }, 0);
    $("[data-bag-total]").textContent = money(total);
    $("[data-checkout]").disabled = n === 0;
    $("[data-checkout-msg]").textContent = n ? "Free shipping on every order." : "";
    $("[data-bag-list]").innerHTML = data.lines.length ? data.lines.map(function (l, i) {
      var p = byId(l.id);
      return '<li class="bag-item"><div class="bag-thumb" style="--tone:' + tone(p.color) + '">' + bottle(p.art, p.color) + '</div><div><h4>' + p.name + '</h4>' +
        '<div class="bag-qty"><button type="button" data-i="' + i + '" data-d="-1" aria-label="Decrease">−</button><span>' + l.qty + '</span><button type="button" data-i="' + i + '" data-d="1" aria-label="Increase">+</button></div></div>' +
        '<span class="bag-price">' + money(p.price * l.qty) + '</span></li>';
    }).join("") : '<li class="bag-empty">Your bag is empty. Start with the routine above.</li>';
    $("[data-sample-count]").textContent = data.samples.length + "/2";
    $("[data-samples]").innerHTML = SAMPLES.map(function (s) {
      var on = data.samples.indexOf(s) > -1;
      return '<button type="button" class="sample" aria-pressed="' + on + '" data-sample="' + s + '"' + (!on && data.samples.length >= 2 ? " disabled" : "") + '>' + s + '</button>';
    }).join("");
  }
  var lastFocus;
  function openBag() { lastFocus = document.activeElement; paintBag(); drawer.hidden = false; document.body.style.overflow = "hidden"; $(".x-btn", drawer).focus(); }
  function closeBag() { drawer.hidden = true; document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); }
  $("[data-open-bag]").addEventListener("click", openBag);
  drawer.addEventListener("click", function (e) {
    if (e.target.closest("[data-close-bag]")) return closeBag();
    var q = e.target.closest("[data-d]");
    if (q) { var i = +q.dataset.i; data.lines[i].qty += +q.dataset.d; if (data.lines[i].qty < 1) data.lines.splice(i, 1); else data.lines[i].qty = Math.min(9, data.lines[i].qty); save(); paintBag(); return; }
    var s = e.target.closest("[data-sample]");
    if (s) { var k = data.samples.indexOf(s.dataset.sample); if (k > -1) data.samples.splice(k, 1); else if (data.samples.length < 2) data.samples.push(s.dataset.sample); save(); paintBag(); return; }
    if (e.target.closest("[data-checkout]")) $("[data-checkout-msg]").textContent = data.samples.length < 2 ? "Pick your two free samples first." : "This is a template demo. Connect Shopify, Stripe or your own checkout here.";
  });
  drawer.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeBag();
    if (e.key !== "Tab") return;
    var f = $$("button:not(:disabled)", drawer).filter(function (x) { return x.offsetParent !== null; });
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });

  /* ---------- Toast, menu, newsletter ---------- */
  var toastEl = $("[data-toast]"), tt;
  function toast(msg) { toastEl.textContent = msg; toastEl.hidden = false; toastEl.style.animation = "none"; void toastEl.offsetWidth; toastEl.style.animation = ""; clearTimeout(tt); tt = setTimeout(function () { toastEl.hidden = true; }, 2200); }
  var menu = $(".menu-btn"), nav = $("#nav");
  menu.addEventListener("click", function () { var o = nav.classList.toggle("open"); menu.setAttribute("aria-expanded", String(o)); });
  $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); }); });
  $("[data-news]").addEventListener("submit", function (e) { e.preventDefault(); $("input", e.target).value = ""; $("[data-news-msg]").textContent = "You're on the list. First letter arrives next month."; });
  $("[data-year]").textContent = new Date().getFullYear();

  paintRoutine(); paintProducts(); paintBag();
})();

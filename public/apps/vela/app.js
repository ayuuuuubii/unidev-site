/* Vela fashion shop: drawn garments that recolour with the swatch, shared-element open, fly-to-bag, bag, checkout, tracking */
(function () {
  var app = document.querySelector(".app");
  var $ = function (s, r) { return (r || app).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || app).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ic = function (name, size) { return '<i data-i="' + name + '"' + (size ? ' data-s="' + size + '"' : "") + "></i>"; };
  var eur = function (n) { return "€" + (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0); };

  /* ───────── Garment drawings (viewBox 200 × 240), filled with the chosen colour ───────── */
  var ART = {
    coat: function (h) {
      return '<ellipse class="floor" cx="100" cy="233" rx="66" ry="6"/>' +
        '<path fill="' + h + '" d="M52 42 L28 62 L16 196 L40 201 L54 104 Z"/>' +
        '<path fill="' + h + '" d="M148 42 L172 62 L184 196 L160 201 L146 104 Z"/><path class="shade2" d="M148 42 L172 62 L184 196 L160 201 L146 104 Z"/>' +
        '<path fill="' + h + '" d="M64 22 L136 22 L150 42 L152 228 L48 228 L50 42 Z"/>' +
        '<path class="shade" d="M84 22 L116 22 L100 60 Z"/>' +
        '<path class="shade" d="M64 22 L84 22 L100 92 L90 112 L58 52 Z"/><path class="hi" d="M136 22 L116 22 L100 92 L110 112 L142 52 Z"/>' +
        '<path class="ln" d="M100 92 L100 228"/><path class="ln" d="M60 168 L84 164"/><path class="ln" d="M116 164 L140 168"/>' +
        '<path class="ln" d="M18 184 L41 188"/><path class="ln" d="M182 184 L159 188"/>' +
        '<circle class="btn-d" cx="108" cy="122" r="4"/><circle class="btn-d" cx="108" cy="152" r="4"/><circle class="btn-d" cx="108" cy="182" r="4"/>';
    },
    knit: function (h) {
      var rib = "";
      for (var x = 56; x <= 144; x += 6) rib += '<path class="ln" d="M' + x + ' 191 L' + x + ' 201"/>';
      return '<ellipse class="floor" cx="100" cy="214" rx="72" ry="6"/>' +
        '<path fill="' + h + '" d="M66 30 Q100 46 134 30 L168 48 L190 150 L166 160 L150 98 L150 204 L50 204 L50 98 L34 160 L10 150 L32 48 Z"/>' +
        '<path class="shade2" d="M134 30 L168 48 L190 150 L166 160 L150 98 L150 204 L128 204 L132 40 Z"/>' +
        '<path class="shade" d="M66 30 Q100 46 134 30 L130 38 Q100 56 70 38 Z"/>' +
        '<rect class="shade" x="50" y="188" width="100" height="16"/>' +
        '<path class="shade" d="M14 136 L38 146 L34 160 L10 150 Z"/><path class="shade" d="M186 136 L162 146 L166 160 L190 150 Z"/>' +
        '<path class="lnw" d="M84 58 q8 10 0 20 q-8 10 0 20 q8 10 0 20 q-8 10 0 20 q8 10 0 20 q-8 10 0 20"/>' +
        '<path class="lnw" d="M116 58 q8 10 0 20 q-8 10 0 20 q8 10 0 20 q-8 10 0 20 q8 10 0 20 q-8 10 0 20"/>' +
        '<path class="ln" d="M100 54 L100 186"/>' + rib;
    },
    trousers: function (h) {
      return '<ellipse class="floor" cx="100" cy="233" rx="74" ry="6"/>' +
        '<path fill="' + h + '" d="M60 22 L140 22 L144 50 L166 228 L112 228 L100 96 L88 228 L34 228 L56 50 Z"/>' +
        '<path class="shade2" d="M100 96 L112 228 L166 228 L144 50 L140 38 L104 38 Z"/>' +
        '<path class="shade" d="M60 22 L140 22 L141 38 L59 38 Z"/>' +
        '<rect class="btn-d" x="74" y="20" width="5" height="20" rx="2" opacity=".5"/><rect class="btn-d" x="121" y="20" width="5" height="20" rx="2" opacity=".5"/>' +
        '<path class="ln" d="M100 38 L100 92"/><path class="ln" d="M64 42 L76 72"/><path class="ln" d="M136 42 L124 72"/>' +
        '<path class="lnw" d="M78 46 L62 224"/><path class="lnw" d="M122 46 L138 224"/>';
    },
    dress: function (h) {
      return '<ellipse class="floor" cx="100" cy="233" rx="70" ry="6"/>' +
        '<path fill="none" stroke="' + h + '" stroke-width="4" stroke-linecap="round" d="M82 20 L84 62 M118 20 L116 62"/>' +
        '<path fill="' + h + '" d="M80 58 Q100 70 120 58 L124 98 Q150 168 164 228 L36 228 Q50 168 76 98 Z"/>' +
        '<path class="shade2" d="M124 98 Q150 168 164 228 L132 228 Q124 160 118 104 Z"/>' +
        '<path class="shade" d="M80 58 Q100 70 120 58 L121 66 Q100 80 79 66 Z"/>' +
        '<path class="ln" d="M76 98 Q100 108 124 98"/>' +
        '<path class="lnw" d="M92 112 Q86 170 74 226"/><path class="ln" d="M110 112 Q118 170 130 226"/><path class="lnw" d="M100 110 L100 226"/>';
    },
    shoe: function (h) {
      return '<ellipse class="floor" cx="100" cy="180" rx="86" ry="6"/>' +
        '<path fill="' + h + '" d="M24 150 L26 122 Q30 102 54 98 L88 92 Q104 74 124 76 L146 100 Q178 110 180 138 L180 156 L24 156 Z"/>' +
        '<path class="shade2" d="M146 100 Q178 110 180 138 L180 156 L150 156 Q156 124 140 104 Z"/>' +
        '<path class="shade" d="M24 150 L26 122 Q30 104 50 100 L44 150 Z"/>' +
        '<path class="hi" d="M62 142 Q100 100 140 112 L144 124 Q104 116 70 152 Z"/>' +
        '<path class="ln" d="M96 92 L108 104 M104 86 L116 98 M112 82 L124 94"/>' +
        '<path fill="#f2f1ec" stroke="rgba(0,0,0,.18)" stroke-width="2" d="M18 152 L184 152 Q190 152 188 162 L184 170 Q182 174 176 174 L26 174 Q18 174 18 166 Z"/>' +
        '<path class="ln" d="M24 164 L182 164"/>';
    },
    bag: function (h) {
      return '<ellipse class="floor" cx="100" cy="222" rx="76" ry="6"/>' +
        '<path fill="none" stroke="' + h + '" stroke-width="9" stroke-linecap="round" d="M72 94 Q72 40 100 40 Q128 40 128 94"/>' +
        '<path fill="none" stroke="rgba(0,0,0,.16)" stroke-width="9" stroke-linecap="round" d="M72 94 Q72 40 100 40 Q128 40 128 94"/>' +
        '<path fill="' + h + '" d="M42 90 L158 90 L170 214 L30 214 Z"/>' +
        '<path class="shade2" d="M130 106 L159.5 106 L170 214 L136 214 Z"/>' +
        '<path class="shade" d="M42 90 L158 90 L159.5 106 L40.5 106 Z"/>' +
        '<path fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.6" stroke-dasharray="4 4" d="M46 112 L154 112 L164 208 L36 208 Z"/>' +
        '<rect class="btn-d" x="94" y="98" width="12" height="16" rx="3"/>';
    }
  };
  function art(kind, hex) { return '<svg class="g" viewBox="0 0 200 240" aria-hidden="true">' + ART[kind](hex) + "</svg>"; }

  /* ───────── Catalogue ───────── */
  var C = function (n, hex, fam) { return { n: n, hex: hex, fam: fam }; };
  var PRODUCTS = [
    { id: "arlo", n: "Arlo wool coat", k: "coat", cat: "coats", p: 189, t: "#d9cfc2", tag: "New", saves: 412,
      c: [C("Camel", "#c49a6c", "neutral"), C("Charcoal", "#3b3c40", "dark"), C("Ecru", "#e9e2d3", "neutral")],
      line: "Brushed wool with a soft drop shoulder. Long enough to cover a blazer.", det: "80% wool, 20% recycled polyamide. Fully lined. Two welt pockets, horn-look buttons. Dry clean." },
    { id: "mira", n: "Mira cable knit", k: "knit", cat: "knit", p: 79, t: "#e3e6de", tag: "New", saves: 388,
      c: [C("Oat", "#d9cbb3", "neutral"), C("Sage", "#9fb29a", "green"), C("Rust", "#b5552f", "warm")],
      line: "A chunky cable you’ll wear every week from October to March.", det: "70% lambswool, 30% alpaca. Relaxed fit, ribbed cuffs and hem. Hand wash cold." },
    { id: "pleat", n: "Pleat wide trousers", k: "trousers", cat: "trousers", p: 69, t: "#e4e4e6", saves: 254,
      c: [C("Black", "#1f1f22", "dark"), C("Stone", "#bdb6a8", "neutral"), C("Navy", "#27324d", "cool")],
      line: "Front pleats, a high waist and a leg that moves when you walk.", det: "64% recycled polyester, 32% viscose, 4% elastane. Side pockets. Machine wash 30°." },
    { id: "sola", n: "Sola slip dress", k: "dress", cat: "dresses", p: 89, t: "#ecdfe0", tag: "Low stock", saves: 506,
      c: [C("Oxblood", "#6e1f2a", "warm"), C("Champagne", "#e6d3b3", "neutral"), C("Ink", "#1d2433", "dark")],
      line: "Bias-cut satin that skims, with straps you can adjust.", det: "100% recycled satin. Midi length, bias cut. Hand wash cold, hang to dry." },
    { id: "run", n: "Run 01 trainers", k: "shoe", cat: "shoes", p: 119, t: "#e9e6e1", tag: "New", saves: 341,
      c: [C("Chalk", "#eeeeea", "neutral"), C("Clay", "#c27a58", "warm"), C("Black", "#262626", "dark")],
      line: "Light, cushioned and plain enough to go with everything.", det: "Leather and suede upper, recycled rubber sole, removable insole. Fits true to size." },
    { id: "tote", n: "Tote 24 leather", k: "bag", cat: "bags", p: 139, t: "#e8e2d8", saves: 298,
      c: [C("Tan", "#b07a4f", "warm"), C("Black", "#232323", "dark"), C("Olive", "#6b6b3f", "green")],
      line: "Fits a laptop, a lunch and the jumper you took off.", det: "Vegetable-tanned leather, cotton lining, inner zip pocket. 38 × 32 × 14 cm." },
    { id: "hale", n: "Hale quilted coat", k: "coat", cat: "coats", p: 159, t: "#dfe3e8", saves: 176,
      c: [C("Navy", "#2c3a56", "cool"), C("Olive", "#5d6247", "green"), C("Black", "#202022", "dark")],
      line: "Light quilting that packs into its own pocket.", det: "Recycled nylon shell, recycled down-alternative fill. Water repellent. Machine wash 30°." },
    { id: "rib", n: "Rib merino crew", k: "knit", cat: "knit", p: 65, t: "#ece5dc", tag: "New", saves: 221,
      c: [C("Ivory", "#ece6da", "neutral"), C("Navy", "#26324a", "cool"), C("Burgundy", "#6b2433", "warm")],
      line: "Fine merino rib that layers under a coat without bulk.", det: "100% extra-fine merino. Slim fit. Machine wash 30° on wool." },
    { id: "lin", n: "Linen drawstring trousers", k: "trousers", cat: "trousers", p: 59, t: "#e7e9e2", saves: 140,
      c: [C("Sand", "#d6c7a8", "neutral"), C("Olive", "#71765a", "green")],
      line: "Easy linen with a drawstring, for the days you don’t want a belt.", det: "100% European linen. Elastic back waist. Machine wash 40°." },
    { id: "court", n: "Court low trainers", k: "shoe", cat: "shoes", p: 99, t: "#e4e7ea", saves: 205,
      c: [C("Navy", "#2b3a5c", "cool"), C("Chalk", "#efefea", "neutral"), C("Forest", "#355e45", "green")],
      line: "A clean court shape in soft leather.", det: "Leather upper, padded collar, stitched rubber cupsole. Fits true to size." }
  ];
  var byId = {};
  PRODUCTS.forEach(function (p, i) { p.i = i; byId[p.id] = p; });
  function sizesOf(p) {
    if (p.k === "bag") return { list: ["One size"], off: -1, cls: "one" };
    if (p.k === "shoe") return { list: ["38", "39", "40", "41", "42", "43", "44", "45"], off: (p.i % 5) + 1, cls: "wide" };
    return { list: ["XS", "S", "M", "L", "XL"], off: p.i % 3 === 0 ? 4 : p.i % 3 === 1 ? 0 : -1, cls: "" };
  }

  /* ───────── State ───────── */
  var saved = { sola: true, tote: true };
  var bag = [{ id: "mira", c: 0, size: "M", qty: 1 }];
  var promo = false, order = null;

  /* ───────── Cards ───────── */
  function card(p) {
    return '<div class="card" data-id="' + p.id + '" role="link" tabindex="0" aria-label="' + p.n + '">' +
      '<div class="c-art" style="--t:' + p.t + '">' + (p.tag ? '<span class="c-tag' + (p.tag === "Low stock" ? " low" : "") + '">' + p.tag + "</span>" : "") +
      '<button class="like tap" data-like="' + p.id + '" aria-label="Save ' + p.n + '" aria-pressed="' + !!saved[p.id] + '">' + ic("heart") + "</button>" +
      art(p.k, p.c[shownColour(p)].hex) + "</div>" +
      '<div class="c-txt"><b>' + p.n + "</b><span>" + eur(p.p) + '</span><span class="c-dots">' +
      p.c.map(function (c) { return '<i style="--s:' + c.hex + '"></i>'; }).join("") + "</span></div></div>";
  }
  function shownColour(p) {
    if (typeof F === "undefined" || !Object.keys(F.fams).length) return 0;
    for (var i = 0; i < p.c.length; i++) if (F.fams[p.c[i].fam]) return i;
    return 0;
  }
  function fill(el, list, empty) {
    el.innerHTML = list.length ? list.map(card).join("") : empty || "";
    App.icons(el);
  }
  app.addEventListener("click", function (e) {
    var like = e.target.closest("[data-like]");
    if (like) { toggleSave(like.dataset.like, like); return; }
    var c = e.target.closest(".card[data-id]");
    if (c) openProduct(c.dataset.id, $(".c-art", c));
  });
  app.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    var c = e.target.closest && e.target.closest(".card[data-id]");
    if (c) openProduct(c.dataset.id, $(".c-art", c));
  });
  function toggleSave(id, btn) {
    saved[id] = !saved[id];
    if (!saved[id]) delete saved[id];
    $$('[data-like="' + id + '"]').forEach(function (b) { b.setAttribute("aria-pressed", String(!!saved[id])); });
    if (cur && cur.id === id) $("[data-pd-like]").setAttribute("aria-pressed", String(!!saved[id]));
    if (btn && !reduce) gsap.fromTo(btn, { scale: 0.6 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
    paintBadges();
    if (App.current() === "saved") renderSaved();
    App.toast(saved[id] ? "Saved. Find it in Saved." : "Removed from Saved", "heart");
  }

  /* ───────── Home ───────── */
  function renderHome() {
    $('[data-art="arlo"]').innerHTML = art("coat", "#c49a6c");
    $$("[data-mini]").forEach(function (s) { var m = s.dataset.mini.split(":"); s.innerHTML = art(m[0], m[1]); });
    fill($('[data-rail="new"]'), PRODUCTS.filter(function (p) { return p.tag === "New" || p.id === "sola"; }));
    fill($('[data-grid="trend"]'), PRODUCTS.slice().sort(function (a, b) { return b.saves - a.saves; }).slice(0, 4));
  }
  $("[data-open]").addEventListener("click", function () { openProduct("arlo", $(".h-art", this)); });
  $$("[data-cat-go]").forEach(function (b) {
    b.addEventListener("click", function () { setCat(b.dataset.catGo); App.tab("shop"); });
  });

  /* ───────── Shop: search, categories, filters ───────── */
  var F = { cat: "all", q: "", sort: "new", max: 200, fams: {} };
  var draft = null;
  function setCat(cat) {
    F.cat = cat;
    $$("[data-cat]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.cat === cat)); });
  }
  function renderShop(animate) {
    var q = F.q.toLowerCase();
    var famOn = Object.keys(F.fams).length > 0;
    var list = PRODUCTS.filter(function (p) {
      return (F.cat === "all" || p.cat === F.cat) && p.p <= F.max &&
        (!q || (p.n + " " + p.cat).toLowerCase().indexOf(q) > -1) &&
        (!famOn || p.c.some(function (c) { return F.fams[c.fam]; }));
    });
    if (F.sort === "low") list.sort(function (a, b) { return a.p - b.p; });
    if (F.sort === "high") list.sort(function (a, b) { return b.p - a.p; });
    $("[data-found]").textContent = list.length === 1 ? "1 piece" : list.length + " pieces";
    fill($('[data-grid="shop"]'), list, '<p class="empty"><b>Nothing matches yet</b>Try another word, or clear the filters.</p>');
    $("[data-fdot]").hidden = !(F.sort !== "new" || F.max < 200 || famOn);
    if (animate && !reduce) gsap.from($$('[data-grid="shop"] .card'), { y: 16, opacity: 0, stagger: 0.04, duration: 0.4, ease: "power2.out", clearProps: "transform,opacity" });
  }
  $$("[data-cat]").forEach(function (b) { b.addEventListener("click", function () { setCat(b.dataset.cat); renderShop(true); }); });
  $("[data-q]").addEventListener("input", function () { F.q = this.value.trim(); renderShop(); });
  App.on("shop", function (el, data) { if (data !== "back") renderShop(true); });

  App.on("sheet:filter", function () {
    draft = { sort: F.sort, max: F.max, fams: Object.assign({}, F.fams) };
    paintFilter();
  });
  function paintFilter() {
    $$("[data-sort]").forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.sort === draft.sort)); });
    $("[data-max]").value = draft.max;
    $("[data-max-label]").textContent = "€" + draft.max;
    $$("[data-fc]").forEach(function (b) { b.setAttribute("aria-pressed", String(!!draft.fams[b.dataset.fc])); });
  }
  $$("[data-sort]").forEach(function (b) { b.addEventListener("click", function () { draft.sort = b.dataset.sort; paintFilter(); }); });
  $("[data-max]").addEventListener("input", function () { draft.max = +this.value; $("[data-max-label]").textContent = "€" + draft.max; });
  $$("[data-fc]").forEach(function (b) {
    b.addEventListener("click", function () { var f = b.dataset.fc; if (draft.fams[f]) delete draft.fams[f]; else draft.fams[f] = true; paintFilter(); });
  });
  $("[data-f-reset]").addEventListener("click", function () { draft = { sort: "new", max: 200, fams: {} }; paintFilter(); });
  $("[data-f-apply]").addEventListener("click", function () {
    F.sort = draft.sort; F.max = draft.max; F.fams = draft.fams;
    App.close(function () { renderShop(true); });
  });

  /* ───────── Product page ───────── */
  var cur = null, floatTw = null;
  function openProduct(id, fromEl) {
    if (App.current() === "product" && cur && cur.id === id) return;
    var p = byId[id];
    if (fromEl && !reduce && App.current() !== "product") {
      var s = scale(), a = app.getBoundingClientRect(), r = fromEl.getBoundingClientRect();
      var fly = document.createElement("div");
      fly.className = "fly";
      fly.style.cssText = "--t:" + p.t + ";left:" + (r.left - a.left) / s + "px;top:" + (r.top - a.top) / s + "px;width:" + r.width / s + "px;height:" + r.height / s + "px;border-radius:20px";
      fly.innerHTML = art(p.k, p.c[0].hex);
      app.append(fly);
      App.go("product", { id: id });
      var art0 = $("[data-pd-art]");
      gsap.set(art0, { opacity: 0 });
      gsap.to(fly, { left: 0, top: 0, width: app.offsetWidth, height: 470, borderRadius: 0, duration: 0.6, ease: "expo.inOut",
        onComplete: function () {
          gsap.set(art0, { opacity: 1 });
          gsap.to(fly, { opacity: 0, duration: 0.25, onComplete: function () { fly.remove(); } });
        } });
      gsap.fromTo($("svg", fly), { scale: 1 }, { scale: 0.92, duration: 0.6, ease: "expo.inOut" });
    } else if (App.current() === "product") {
      // from "Wear it with": swap in place
      gsap.to($(".scr.product"), { scrollTop: 0, duration: reduce ? 0 : 0.4, ease: "power2.out" });
      renderProduct(id, 0);
      gsap.from(".pd-art svg", { opacity: 0, y: 20, duration: reduce ? 0 : 0.5, ease: "power3.out" });
    } else App.go("product", { id: id });
  }
  function scale() { return app.getBoundingClientRect().width / app.offsetWidth || 1; }
  App.on("product", function (el, data) { if (data && data !== "back") renderProduct(data.id, data.c || 0); });

  function renderProduct(id, ci) {
    var p = byId[id];
    cur = { id: id, c: ci, size: null };
    $("[data-pd-media]").style.setProperty("--t", p.t);
    $("[data-pd-art]").innerHTML = art(p.k, p.c[ci].hex);
    startFloat();
    $("[data-pd-cat]").textContent = { coats: "Coats", knit: "Knitwear", trousers: "Trousers", dresses: "Dresses", shoes: "Shoes", bags: "Bags" }[p.cat];
    $("[data-pd-name]").textContent = p.n;
    $("[data-pd-price]").textContent = eur(p.p);
    $("[data-pd-tag]").textContent = p.line;
    $("[data-pd-details]").textContent = p.det;
    $("[data-pd-like]").setAttribute("aria-pressed", String(!!saved[id]));
    $("[data-swatches]").innerHTML = p.c.map(function (c, i) {
      return '<button class="tap" role="radio" aria-checked="' + (i === ci) + '" aria-label="' + c.n + '" data-sw="' + i + '" style="--s:' + c.hex + '"></button>';
    }).join("");
    $("[data-pd-colour]").textContent = p.c[ci].n;
    var sz = sizesOf(p);
    var sizes = $("[data-sizes]");
    sizes.className = "sizes " + sz.cls;
    sizes.innerHTML = sz.list.map(function (s, i) {
      return '<button class="tap" role="radio" aria-checked="false" data-size="' + s + '"' + (i === sz.off ? " disabled aria-label=\"" + s + ', sold out"' : "") + ">" + s + "</button>";
    }).join("");
    if (sz.list.length === 1) { cur.size = sz.list[0]; sizes.firstChild.setAttribute("aria-checked", "true"); }
    $("[data-pd-size]").textContent = cur.size || "Pick one";
    $("[data-add-label]").textContent = "Add to bag · " + eur(p.p);
    var others = PRODUCTS.filter(function (o) { return o.cat !== p.cat; });
    var pick = [others[(p.i * 3) % others.length], others[(p.i * 3 + 2) % others.length], others[(p.i * 3 + 5) % others.length]];
    fill($('[data-rail="with"]'), pick.filter(function (x, i, arr) { return arr.indexOf(x) === i; }));
  }
  function startFloat() {
    if (floatTw) floatTw.kill();
    if (reduce) return;
    floatTw = gsap.to("[data-pd-art] svg", { y: -8, duration: 2.2, repeat: -1, yoyo: true, ease: "sine.inOut" });
  }
  $("[data-swatches]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-sw]");
    if (!b || !cur) return;
    var i = +b.dataset.sw;
    if (i === cur.c) return;
    var p = byId[cur.id], dir = i > cur.c ? 1 : -1;
    cur.c = i;
    $$("[data-sw]").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); });
    $("[data-pd-colour]").textContent = p.c[i].n;
    var box = $("[data-pd-art]"), old = $("svg", box);
    box.insertAdjacentHTML("beforeend", art(p.k, p.c[i].hex));
    var nw = box.lastElementChild;
    if (floatTw) floatTw.kill();
    if (reduce) { old.remove(); return; }
    gsap.to(old, { xPercent: -30 * dir, opacity: 0, scale: 0.94, duration: 0.45, ease: "power2.in", onComplete: function () { old.remove(); } });
    gsap.fromTo(nw, { xPercent: 30 * dir, opacity: 0, scale: 0.94 }, { xPercent: 0, opacity: 1, scale: 1, duration: 0.6, delay: 0.12, ease: "power3.out", onComplete: startFloat });
  });
  $("[data-sizes]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-size]");
    if (!b || b.disabled || !cur) return;
    cur.size = b.dataset.size;
    $$("[data-size]").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); });
    $("[data-pd-size]").textContent = cur.size;
  });
  $("[data-pd-like]").addEventListener("click", function () { if (cur) toggleSave(cur.id, this); });

  // Add to bag, with the drawing flying into the bag icon
  $("[data-add]").addEventListener("click", function () {
    if (!cur) return;
    var p = byId[cur.id];
    if (!cur.size) {
      var sz = $("[data-sizes]");
      sz.classList.remove("shake"); void sz.offsetWidth; sz.classList.add("shake");
      App.toast("Pick a size first", "ruler");
      return;
    }
    var line = bag.filter(function (l) { return l.id === cur.id && l.c === cur.c && l.size === cur.size; })[0];
    if (line) line.qty++; else bag.push({ id: cur.id, c: cur.c, size: cur.size, qty: 1 });
    var target = $(".scr.product .bagbtn");
    if (!reduce) {
      var s = scale(), a = app.getBoundingClientRect(), r = $("[data-pd-art]").getBoundingClientRect(), t = target.getBoundingClientRect();
      var fly = document.createElement("div");
      fly.className = "fly";
      fly.style.cssText = "--t:transparent;background:none;left:" + (r.left - a.left) / s + "px;top:" + (r.top - a.top) / s + "px;width:" + r.width / s + "px;height:" + r.height / s + "px";
      fly.innerHTML = art(p.k, p.c[cur.c].hex);
      app.append(fly);
      gsap.to(fly, { left: (t.left - a.left) / s - 20, top: (t.top - a.top) / s - 20, width: 80, height: 90, opacity: 0.2, duration: 0.7, ease: "power3.in",
        onComplete: function () { fly.remove(); paintBadges(true); } });
    } else paintBadges();
    App.toast("Added to bag: " + p.n + ", " + cur.size, "check");
  });

  /* ───────── Badges ───────── */
  function paintBadges(bump) {
    var n = bag.reduce(function (a, l) { return a + l.qty; }, 0);
    $$("[data-count]").forEach(function (c) {
      c.textContent = n; c.hidden = n === 0;
      if (bump && !reduce) gsap.fromTo(c, { scale: 1.6 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
    });
    var sv = Object.keys(saved).length, sb = $("[data-saved-badge]");
    sb.textContent = sv; sb.hidden = sv === 0;
  }

  /* ───────── Saved ───────── */
  function renderSaved() {
    var list = PRODUCTS.filter(function (p) { return saved[p.id]; });
    $("[data-saved-count]").textContent = list.length === 1 ? "1 piece" : list.length + " pieces";
    fill($('[data-grid="saved"]'), list, '<p class="empty"><b>Nothing saved yet</b>Tap the heart on anything you like and it lands here.</p>');
  }
  App.on("saved", function () { renderSaved(); });

  /* ───────── Bag ───────── */
  function totals(extra) {
    var sub = bag.reduce(function (a, l) { return a + byId[l.id].p * l.qty; }, 0);
    var disc = promo ? Math.round(sub * 0.1 * 100) / 100 : 0;
    var ship = sub - disc >= 80 || sub === 0 ? 0 : 4.95;
    ship += extra || 0;
    return { sub: sub, disc: disc, ship: ship, total: sub - disc + ship };
  }
  function renderBag() {
    var el = $("[data-lines]");
    if (!bag.length) {
      el.innerHTML = '<li class="empty"><b>Your bag is empty</b>Find something you’ll wear a lot.<br><br><button class="chip tap" data-tab="shop" aria-pressed="true">Start shopping</button></li>';
      $("[data-bag-foot]").hidden = true;
      return;
    }
    $("[data-bag-foot]").hidden = false;
    el.innerHTML = bag.map(function (l, i) {
      var p = byId[l.id];
      return '<li class="line" data-line="' + i + '"><span class="l-art" style="--t:' + p.t + '">' + art(p.k, p.c[l.c].hex) + "</span>" +
        '<span class="l-txt"><b>' + p.n + "</b><small>" + p.c[l.c].n + " · " + l.size + "</small><strong>" + eur(p.p * l.qty) + "</strong></span>" +
        '<button class="l-del tap" data-del aria-label="Remove ' + p.n + '">' + ic("x", 18) + "</button>" +
        '<span class="qty"><button class="tap" data-q-step="-1" aria-label="One less">' + ic("minus", 16) + "</button><span>" + l.qty + '</span><button class="tap" data-q-step="1" aria-label="One more">' + ic("plus", 16) + "</button></span></li>";
    }).join("");
    App.icons(el);
    var t = totals();
    $("[data-sub]").textContent = eur(t.sub);
    $("[data-disc-row]").hidden = !promo;
    $("[data-disc]").textContent = "−" + eur(t.disc);
    $("[data-ship]").textContent = t.ship ? eur(t.ship) : "Free";
    $("[data-total]").textContent = eur(t.total);
  }
  $("[data-lines]").addEventListener("click", function (e) {
    var li = e.target.closest("[data-line]");
    if (!li) return;
    var i = +li.dataset.line;
    var step = e.target.closest("[data-q-step]");
    if (step) {
      bag[i].qty += +step.dataset.qStep;
      if (bag[i].qty < 1) { removeLine(li, i); return; }
      renderBag(); paintBadges();
    } else if (e.target.closest("[data-del]")) removeLine(li, i);
  });
  function removeLine(li, i) {
    var p = byId[bag[i].id];
    gsap.to(li, { x: -40, opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, duration: reduce ? 0 : 0.3, ease: "power2.in", onComplete: function () {
      bag.splice(i, 1); renderBag(); paintBadges();
      App.toast(p.n + " removed", "trash-2");
    } });
  }
  $("[data-promo]").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = this, v = $("[data-code]").value.trim().toUpperCase();
    f.classList.remove("ok", "bad"); void f.offsetWidth;
    if (v === "VELA10") { promo = true; f.classList.add("ok"); renderBag(); App.toast("VELA10 applied: 10% off", "ticket-percent"); }
    else { f.classList.add("bad"); App.toast(v ? "That code isn’t valid. Try VELA10." : "Type a code first", "ticket-percent"); }
  });
  App.on("bag", function () { renderBag(); });

  /* ───────── Checkout ───────── */
  var express = 0;
  function renderCheckout() {
    var t = totals(express);
    $("[data-co-items]").textContent = eur(t.sub - t.disc);
    $("[data-co-ship]").textContent = t.ship ? eur(t.ship) : "Free";
    $("[data-co-total]").textContent = eur(t.total);
    $("[data-co-btn]").textContent = eur(t.total);
    $("[data-wallet]").textContent = document.documentElement.dataset.os === "android" ? "Google Pay" : "Apple Pay";
  }
  App.on("checkout", function (el, data) { if (data !== "back") renderCheckout(); });
  $$("[data-ship-opt]").forEach(function (b) {
    b.addEventListener("click", function () {
      express = +b.dataset.shipOpt;
      $$("[data-ship-opt]").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); });
      renderCheckout();
    });
  });
  $$("[data-pay]").forEach(function (b) {
    b.addEventListener("click", function () { $$("[data-pay]").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); }); });
  });
  $("[data-addr]").addEventListener("click", function () { App.toast("Addresses are saved in your account", "map-pin"); });
  $("[data-place]").addEventListener("click", function () {
    var btn = this;
    if (btn.disabled) return;
    btn.disabled = true;
    btn.firstChild.textContent = "Paying… ";
    gsap.delayedCall(reduce ? 0 : 1.2, function () {
      order = { items: bag.slice(), express: express };
      bag = []; promo = false;
      paintBadges();
      $("[data-promo]").classList.remove("ok");
      $("[data-code]").value = "";
      btn.disabled = false;
      btn.firstChild.textContent = "Place order · ";
      $("[data-order-note]").hidden = false;
      $("[data-order-note] small").textContent = express ? "Arriving tomorrow before 1 pm" : "Arriving Thursday";
      App.go("track", { placed: true }, { replace: true });
    });
  });

  /* ───────── Tracking ───────── */
  App.on("track", function (el, data) {
    if (data === "back") return;
    var placed = data && data.placed;
    var items = order ? order.items : [{ id: "arlo", c: 0 }, { id: "run", c: 0 }];
    $("[data-t-items]").innerHTML = items.map(function (l) { var p = byId[l.id]; return '<span style="--t:' + p.t + '">' + art(p.k, p.c[l.c].hex) + "</span>"; }).join("");
    $("[data-t-title]").innerHTML = placed ? "Thanks, Léa.<br>It’s on its way." : "Your order is<br>on its way.";
    $("[data-t-sub]").textContent = order && order.express ? "Arriving tomorrow before 1 pm. We’ll message you when it’s out for delivery." : "Arriving Thursday. We’ll message you when it’s out for delivery.";
    var steps = $$("[data-steps] li");
    steps.forEach(function (s) { s.classList.remove("on", "now"); });
    var reach = placed ? 1 : 2, fill = [0, 0.25, 0.5, 0.75, 1][reach];
    var tl = gsap.timeline({ defaults: { ease: "power2.out" } });
    if (placed && !reduce) tl.fromTo("[data-t-check]", { scale: 0 }, { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.5)" }, 0.3);
    gsap.set("[data-r-fill]", { scaleX: 0 });
    gsap.set("[data-r-truck]", { left: "0%" });
    steps.forEach(function (s, i) {
      if (i > reach) return;
      tl.call(function () { s.classList.add("on"); if (i === reach) s.classList.add("now"); }, null, reduce ? 0 : 0.6 + i * 0.45);
    });
    tl.to("[data-r-fill]", { scaleX: fill, duration: reduce ? 0 : 0.45 * (reach + 1), ease: "power1.inOut" }, reduce ? 0 : 0.6);
    tl.to("[data-r-truck]", { left: fill * 100 + "%", duration: reduce ? 0 : 0.45 * (reach + 1), ease: "power1.inOut" }, reduce ? 0 : 0.6);
  });
  $$("[data-track-close]").forEach(function (b) { b.addEventListener("click", function () { App.home("home"); }); });

  /* ───────── Menu ───────── */
  $("[data-menu-orders]").addEventListener("click", function () { App.close(function () { App.go("track"); }); });
  $$("[data-menu-toast]").forEach(function (b) {
    b.addEventListener("click", function () { var t = b.dataset.menuToast; App.close(function () { App.toast(t, "info"); }); });
  });

  /* ───────── First load ───────── */
  renderHome();
  renderShop();
  paintBadges();
  if (!reduce) {
    gsap.from(".hero", { y: 24, opacity: 0, duration: 0.8, ease: "power3.out", delay: 0.15, clearProps: "transform,opacity" });
    gsap.from(".h-art svg", { y: 40, rotation: 4, opacity: 0, duration: 1.1, ease: "power3.out", delay: 0.35 });
    gsap.from(".cats button", { y: 14, opacity: 0, stagger: 0.05, duration: 0.5, ease: "power2.out", delay: 0.5, clearProps: "transform,opacity" });
  }
})();

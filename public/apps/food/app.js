/* M Snack food delivery app: behaviour. Menu and prices follow the M Snack menu. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var D = reduce ? 0 : 1;

  // ── Menu ──
  var groups = [];
  var DESC = {
    Tacos: "French-style tacos, grilled flat, with fries, cheese sauce and your meat inside.",
    Pasticcios: "Baked pasta with your meat, cream and a golden cheese crust.",
    Pizzas: "Stone-baked dough, tomato base and mozzarella. Calzone folds it in half.",
    Burgers: "Toasted sesame bun, fresh salad, cheddar and the house sauce.",
    Twisters: "Soft tortilla wrap, rolled tight and toasted on the grill.",
    Sandwichs: "Baguette sandwich with fries tucked in and the house sauce.",
    Plats: "A full plate with rice, fries and a fresh salad on the side.",
    "Plats express": "Crispy and ready fast. Comes with one dip.",
    Salades: "Fresh, crunchy and made when you order.",
  };
  // soft plate colour behind each category's illustration
  var TINT = ["#ffe6c2", "#fde0cc", "#ffdcd0", "#fff0c4", "#f7e8cc", "#ffe7bf", "#e6f1dc", "#ffdcc4", "#dff1d6"];
  function add(label, names, variants, prices) {
    var g = groups.length;
    groups.push({
      label: label,
      items: names.split("|").map(function (n, i) {
        var id = g + "-" + i;
        return {
          id: id, name: n, cat: label,
          img: ART.item(g, n),
          cut: ART.item(g, n),
          tint: TINT[g],
          v: variants.split("|").map(function (vn, j) { return { n: vn, p: Array.isArray(prices[i]) ? prices[i][j] : prices[i] }; }),
        };
      }),
    });
  }
  var meats = "Poulet|Viande hachée|Mixte|Chawarma poulet|Kebab viande hachée|Nuggets|Tenders|Cordon bleu|Fruits de mer";
  add("Tacos", meats, "Large|2X Large", [[33, 55], [33, 55], [35, 60], [33, 55], [33, 55], [35, 60], [35, 60], [35, 60], [40, 70]]);
  add("Pasticcios", meats, "Portion", [35, 35, 35, 35, 35, 35, 35, 35, 40]);
  add("Pizzas", "Margarita|Viande hachée|Thon|Poulet|Végétarienne|Fruits de mer|4 fromages|4 saisons|Pepperoni", "Small|Large|Calzone", [[25, 45, 25], [33, 55, 35], [33, 55, 35], [33, 55, 35], [35, 60, 35], [40, 65, 40], [40, 65, 40], [40, 65, 40], [40, 60, 35]]);
  add("Burgers", "Double cheeseburger|Double chicken burger|Chicken burger|Cheeseburger", "Burger only|With a drink", [[50, 55], [50, 55], [33, 38], [33, 38]]);
  add("Twisters", "Tenders ou nuggets|Poulet grillé|Kebab|Poulet chawarma", "Portion", [35, 35, 35, 35]);
  add("Sandwichs", "Viande hachée|Thon|Poulet|Tenders hachés", "Portion", [23, 23, 23, 23]);
  add("Plats", "Chawarma|Kebab|Émincé de poulet|Tenders|Poulet crémé|Taï poulet", "Plate", [40, 40, 40, 40, 40, 40]);
  add("Plats express", "Wings|Mixte chicken|Nuggets|Chicken fillets", "Portion", [35, 40, 35, 35]);
  groups[7].items[0].v = [{ n: "6 pieces", p: 35 }, { n: "10 pieces", p: 55 }];
  groups[7].items[2].v[0].n = "5 pieces";
  groups[7].items[3].v[0].n = "3 pieces";
  add("Salades", "Maison|César|Mexicaine|Pêcheur", "Plate", [33, 35, 35, 40]);
  var ALL = {};
  groups.forEach(function (g) { g.items.forEach(function (it) { ALL[it.id] = it; }); });
  var CAT_IMG = ["Mixte", "Viande hachée", "Pepperoni", "Double cheeseburger", "Kebab", "Viande hachée", "Chawarma", "Wings", "César"].map(function (n, i) { return ART.item(i, n); });
  // static illustrations in the markup
  $$("img[data-art]").forEach(function (im) { im.src = ART.named(im.getAttribute("data-art")); });
  var dh = function (n) { return n + " DH"; };
  var from = function (it) { return Math.min.apply(null, it.v.map(function (v) { return v.p; })); };
  var plus = function (id) { return '<span class="plus" data-quick="' + id + '" role="button" aria-label="Add">' + App.svg("plus").replace("<svg", '<svg class="ic" style="width:18px;height:18px"') + "</span>"; };

  // ── Home ──
  $("[data-cats]").innerHTML = groups.map(function (g, i) {
    return '<button class="cat tap" data-cat="' + i + '"><span style="background:' + TINT[i] + '"><img src="' + CAT_IMG[i] + '" alt="" loading="lazy"></span>' + (g.label === "Plats express" ? "Express" : g.label) + "</button>";
  }).join("");
  $("[data-fast]").innerHTML = ["7-0", "4-1", "0-3", "3-2"].map(function (id) {
    var it = ALL[id];
    return '<button class="wide-card tap" data-open="' + id + '"><div class="ph" style="--tint:' + it.tint + '"><img src="' + it.img + '" alt=""></div><div><b>' + it.name + '</b><span class="muted">' + it.cat + ' · <span class="price">' + dh(from(it)) + "</span> · 15 min</span></div></button>";
  }).join("");
  $("[data-best]").innerHTML = ["0-0", "3-0", "2-2", "0-2", "6-0", "3-1"].map(function (id) {
    var it = ALL[id];
    return '<button class="tile tap" data-open="' + id + '"><div class="ph" style="--tint:' + it.tint + '"><img src="' + it.img + '" alt=""></div><b>' + it.name + "</b><small>" + it.cat + '</small><div class="row"><span class="price">' + dh(from(it)) + "</span>" + plus(id) + "</div></button>";
  }).join("");

  // ── Menu ──
  var curCat = 0;
  $("[data-cat-tabs]").innerHTML = groups.map(function (g, i) { return '<button role="tab" class="tap" data-ct="' + i + '" aria-selected="' + (i === 0) + '">' + g.label + "</button>"; }).join("");
  function item(it) {
    return '<li><button class="item tap" data-open="' + it.id + '"><img src="' + it.img + '" alt="" style="--tint:' + it.tint + '"><div><b>' + it.name + "</b><small>" + it.cat + " · " + it.v.map(function (v) { return v.n; }).join(", ") + '</small><span class="price">' + dh(from(it)) + "</span></div>" + plus(it.id) + "</button></li>";
  }
  function menu() {
    var q = ($("[data-q]").value || "").trim().toLowerCase();
    var list = q ? Object.keys(ALL).map(function (k) { return ALL[k]; }).filter(function (it) { return (it.name + " " + it.cat).toLowerCase().indexOf(q) > -1; }) : groups[curCat].items;
    $("[data-list]").innerHTML = list.length ? list.map(item).join("") : '<li class="empty">Nothing called “' + q.replace(/</g, "") + '” on the menu.</li>';
    if (!reduce) gsap.from("[data-list] li", { y: 14, opacity: 0, duration: 0.4, stagger: 0.035, ease: "power3.out" });
  }
  function pickCat(i) {
    curCat = i;
    $$("[data-ct]").forEach(function (b) { b.setAttribute("aria-selected", String(+b.dataset.ct === i)); });
    var b = $('[data-ct="' + i + '"]');
    b.parentNode.scrollTo({ left: b.offsetLeft - 20, behavior: reduce ? "auto" : "smooth" });
    $("[data-q]").value = "";
    menu();
  }
  $("[data-cat-tabs]").addEventListener("click", function (e) { var b = e.target.closest("[data-ct]"); if (b) pickCat(+b.dataset.ct); });
  $("[data-q]").addEventListener("input", menu);
  menu();

  // ── Product ──
  var P = null, size = 0, qty = 1;
  function total() { return P.v[size].p * qty; }
  function paintTotal() { $("[data-qty]").textContent = qty; $("[data-p-total]").textContent = dh(total()); }
  App.on("product", function (s, id) {
    if (!id || !ALL[id]) return;
    P = ALL[id]; size = P.v.length > 1 && id === "0-1" ? 1 : 0; qty = 1;
    var img = $("[data-p-img]");
    img.src = P.cut || P.img;
    img.classList.toggle("photo", !P.cut);
    $("[data-p-name]").textContent = P.name;
    $("[data-p-cat]").textContent = P.cat;
    $("[data-p-desc]").textContent = DESC[P.cat];
    $("[data-sizes]").innerHTML = P.v.map(function (v, j) {
      return '<button class="size tap" role="radio" aria-checked="' + (j === size) + '" data-size="' + j + '"><span><span class="r"></span>' + v.n + "</span><span>" + dh(v.p) + "</span></button>";
    }).join("");
    paintTotal();
    if (!reduce) {
      gsap.fromTo(img, P.cut ? { y: 60, rotation: -12, scale: 0.8, opacity: 0 } : { scale: 1.08, opacity: 0 }, { y: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.9, ease: "expo.out", delay: 0.15 });
      gsap.from(".p-body > *", { y: 16, opacity: 0, stagger: 0.04, duration: 0.5, ease: "power3.out", delay: 0.2 });
    }
  });
  $("[data-sizes]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-size]"); if (!b) return;
    size = +b.dataset.size;
    $$("[data-size]").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); });
    paintTotal();
  });
  $("[data-inc]").addEventListener("click", function () { if (qty < 20) { qty++; paintTotal(); } });
  $("[data-dec]").addEventListener("click", function () { if (qty > 1) { qty--; paintTotal(); } });
  $("[data-fav]").addEventListener("click", function () {
    var on = this.classList.toggle("on");
    this.style.color = on ? "#ff5b14" : "";
    gsap.fromTo(this, { scale: 0.8 }, { scale: 1, duration: 0.5, ease: "elastic.out(1,0.4)" });
    App.toast(on ? "Saved to favourites" : "Removed from favourites", "heart");
  });

  // ── Cart ──
  var cart = []; // {id, size, qty}
  function count() { return cart.reduce(function (s, l) { return s + l.qty; }, 0); }
  function sub() { return cart.reduce(function (s, l) { return s + ALL[l.id].v[l.size].p * l.qty; }, 0); }
  function badge() {
    var b = $("[data-badge]"), n = count();
    b.textContent = n; b.dataset.n = n;
    if (n) gsap.fromTo(b, { scale: 1.6 }, { scale: 1, duration: 0.5 * D, ease: "elastic.out(1,0.4)" });
  }
  badge();
  function addToCart(id, s, q, fromImg) {
    var line = cart.find(function (l) { return l.id === id && l.size === s; });
    if (line) line.qty += q; else cart.push({ id: id, size: s, qty: q });
    // the dish flies into the cart tab
    var screen = $(".screen"), target = $('.tabs [data-tab="cart"] .pill');
    if (fromImg && target && !reduce) {
      var sr = screen.getBoundingClientRect(), k = sr.width / screen.offsetWidth;
      var a = fromImg.getBoundingClientRect(), t = target.getBoundingClientRect();
      var fly = document.createElement("img");
      fly.src = fromImg.src; fly.className = "fly";
      var w = Math.min(a.width, 180) / k;
      fly.style.cssText = "width:" + w + "px;height:" + w + "px;left:" + ((a.left + a.width / 2 - sr.left) / k - w / 2) + "px;top:" + ((a.top + a.height / 2 - sr.top) / k - w / 2) + "px";
      screen.appendChild(fly);
      var dx = (t.left + t.width / 2 - sr.left) / k - ((a.left + a.width / 2 - sr.left) / k);
      var dy = (t.top + t.height / 2 - sr.top) / k - ((a.top + a.height / 2 - sr.top) / k);
      gsap.timeline({ onComplete: function () { fly.remove(); badge(); } })
        .to(fly, { x: dx, duration: 0.75, ease: "power1.in" }, 0)
        .to(fly, { y: dy, duration: 0.75, ease: "back.in(1.4)" }, 0)
        .to(fly, { scale: 0.12, rotation: 200, duration: 0.75, ease: "power2.in" }, 0);
    } else badge();
    renderCart();
  }
  $("[data-add]").addEventListener("click", function () {
    var img = $("[data-p-img]");
    App.back();
    var id = P.id, s = size, q = qty;
    setTimeout(function () { addToCart(id, s, q, img); App.toast(q + " × " + ALL[id].name + " added", "shopping-bag"); }, 80);
  });
  function renderCart() {
    var body = $("[data-cart-body]");
    if (!cart.length) {
      body.innerHTML = '<div class="empty-cart"><img src="' + ART.named("burger") + '" alt="" width="520" height="520"><h2 class="h2">Your cart is empty</h2><p class="muted">Pick something hot from the menu.</p><button class="btn main tap" data-tab="menu">Browse the menu</button></div>';
      return;
    }
    var s = sub(), fee = 10;
    body.innerHTML = '<ul class="lines">' + cart.map(function (l, i) {
      var it = ALL[l.id];
      return '<li class="line"><img src="' + it.img + '" alt="" style="--tint:' + it.tint + '"><div><b>' + it.name + "</b><small>" + it.cat + " · " + it.v[l.size].n + '</small><span class="price">' + dh(it.v[l.size].p * l.qty) + '</span></div><div class="qty"><button class="tap" data-l="' + i + '" data-d="-1" aria-label="One less">' + App.svg("minus").replace("<svg", '<svg class="ic" style="width:16px;height:16px"') + "</button><b>" + l.qty + '</b><button class="tap" data-l="' + i + '" data-d="1" aria-label="One more">' + App.svg("plus").replace("<svg", '<svg class="ic" style="width:16px;height:16px"') + "</button></div></li>";
    }).join("") + "</ul>" +
      '<div class="sum"><div><span class="muted">Subtotal</span><b>' + dh(s) + '</b></div><div><span class="muted">Delivery</span><b>' + dh(fee) + '</b></div><div class="total"><span>Total</span><span>' + dh(s + fee) + "</span></div></div>" +
      '<div class="cart-cta"><button class="btn main tap" data-checkout>Checkout · ' + dh(s + fee) + "</button></div>";
  }
  renderCart();
  $("[data-cart-body]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-l]");
    if (b) {
      var l = cart[+b.dataset.l]; l.qty += +b.dataset.d;
      if (l.qty < 1) cart.splice(+b.dataset.l, 1);
      renderCart(); badge();
    }
    if (e.target.closest("[data-checkout]")) {
      $("[data-pay-sub]").textContent = "Total " + dh(sub() + 10) + " · arrives in about 25 minutes";
      App.sheet("pay");
    }
  });
  App.on("cart", function () { if (!reduce) gsap.from(".line, .sum, .cart-cta", { y: 16, opacity: 0, stagger: 0.05, duration: 0.45, ease: "power3.out" }); });

  // radio groups in sheets
  $$(".addr-list").forEach(function (g) {
    g.addEventListener("click", function (e) {
      var b = e.target.closest(".addr-opt"); if (!b) return;
      $$(".addr-opt", g).forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); });
      if (b.dataset.a) {
        $("[data-addr]").firstChild.textContent = b.dataset.a + " ";
        App.close(function () { App.toast("Delivering to " + b.dataset.a.split(",")[0], "map-pin"); });
      }
    });
  });

  // ── Order tracking ──
  var tracking = null;
  $("[data-place]").addEventListener("click", function () {
    cart = []; renderCart(); badge();
    App.close(function () { App.go("track", null, { modal: true }); startTracking(); });
  });
  function startTracking() {
    if (tracking) tracking.kill();
    var route = $(".route"), rider = $(".rider");
    var L = route.getTotalLength();
    var st = { p: 0, eta: 18 };
    var steps = $$("[data-steps] li");
    function stage(n, label) {
      steps.forEach(function (s, i) { s.className = i < n ? "done" : i === n ? "on" : ""; });
      $("[data-status]").textContent = label;
      paintLive(label);
    }
    function place() {
      var pt = route.getPointAtLength(st.p * L);
      rider.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ")");
      route.style.strokeDasharray = L;
      route.style.strokeDashoffset = (-st.p * L).toFixed(1);
      $("[data-eta]").textContent = Math.max(1, Math.round(st.eta)) + " min";
    }
    stage(1, "Preparing");
    place();
    tracking = gsap.timeline()
      .to(st, { eta: 14, duration: 3.5, ease: "none", onUpdate: place })
      .add(function () { stage(2, "On the way"); App.toast("Hamza picked up your order", "navigation"); })
      .to(st, { p: 1, eta: 1, duration: 14, ease: "power1.inOut", onUpdate: place })
      .add(function () {
        stage(4, "Delivered");
        $("[data-eta]").textContent = "Now";
        App.toast("Delivered. Enjoy your meal!", "circle-check");
        paintLive("Delivered");
      });
    if (!reduce) gsap.from(".track-card > *", { y: 20, opacity: 0, stagger: 0.06, duration: 0.5, ease: "power3.out", delay: 0.3 });
  }
  function paintLive(label) {
    $("[data-live]").innerHTML = '<button class="live-card tap" data-go="track" data-modal><span class="live-dot"></span><div><b>Order #2481 · ' + label + '</b><span class="muted">Hamza is bringing it to ' + $("[data-addr]").firstChild.textContent.split(",")[0] + "</span></div>" + App.svg("chevron-right").replace("<svg", '<svg class="ic"') + "</button>";
  }
  $("[data-back-home]").addEventListener("click", function () { App.tab("orders"); });
  $("[data-msg]").addEventListener("click", function () { App.toast("Chat with Hamza opened", "message-circle"); });
  $("[data-call]").addEventListener("click", function () { App.toast("Calling Hamza…", "phone"); });

  // ── Global taps ──
  document.addEventListener("click", function (e) {
    var q = e.target.closest("[data-quick]");
    if (q) {
      e.stopPropagation();
      var it = ALL[q.dataset.quick];
      var img = q.closest(".tile, .item").querySelector("img");
      addToCart(it.id, 0, 1, img);
      App.toast(it.name + " · " + it.v[0].n + " added", "shopping-bag");
      return;
    }
    var o = e.target.closest("[data-open]");
    if (o) { App.go("product", o.dataset.open); return; }
    var c = e.target.closest("[data-cat]");
    if (c) { App.tab("menu"); setTimeout(function () { pickCat(+c.dataset.cat); }, 60); return; }
    var r = e.target.closest("[data-reorder]");
    if (r) { App.go("product", r.dataset.reorder); }
  }, true);

  // ── Splash and sign in ──
  App.on("splash", function () {
    gsap.timeline({ onComplete: function () { App.home(new URLSearchParams(location.search).get("start") === "home" ? "home" : "login"); } })
      .from(".s-logo", { y: -30, opacity: 0, duration: 0.7 * D, ease: "expo.out" })
      .from(".s-burger", { y: -340, rotation: -20, duration: 0.9 * D, ease: "bounce.out" }, 0.25)
      .from(".s-line", { y: 14, opacity: 0, duration: 0.5 * D, ease: "power3.out" }, 0.9)
      .to({}, { duration: 1.1 * D + 0.2 });
  });
  App.on("login", function () {
    if (!reduce) gsap.from(".auth-hero img", { y: 120, rotation: 10, duration: 1, ease: "expo.out" });
  });
  var phone = $("[data-phone]");
  phone.addEventListener("input", function () {
    var d = phone.value.replace(/\D/g, "").slice(0, 9);
    phone.value = d.replace(/^(\d)(\d{0,2})(\d{0,2})(\d{0,2})(\d{0,2}).*/, function (m, a, b, c, e, f) { return [a, b, c, e, f].filter(Boolean).join(" "); });
    $("[data-field]").classList.remove("bad");
  });
  $("[data-login]").addEventListener("click", function () {
    var d = phone.value.replace(/\D/g, "");
    if (d.length !== 9 || !/^[5-7]/.test(d)) {
      $("[data-field]").classList.add("bad");
      gsap.fromTo(".input", { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1,0.3)" });
      phone.focus();
      return;
    }
    $("[data-sent-to]").textContent = "We sent it to +212 " + phone.value + ".";
    App.go("otp");
  });
  $("[data-guest]").addEventListener("click", function () { App.home("home"); });
  App.on("otp", function () {
    var cells = $$("[data-otp] span"), code = "2468";
    cells.forEach(function (c) { c.textContent = ""; c.classList.remove("on"); });
    var tl = gsap.timeline({ delay: 0.7 });
    cells.forEach(function (c, i) {
      tl.add(function () { c.textContent = code[i]; c.classList.add("on"); gsap.fromTo(c, { scale: 0.85 }, { scale: 1, duration: 0.3, ease: "back.out(2)" }); }, i * 0.32);
    });
    tl.add(function () { App.toast("Signed in as +212 " + (phone.value || "6 12 34 56 78"), "check"); App.home("home"); }, "+=0.5");
  });
  App.on("home", function () {
    if (!reduce) gsap.from(".promo, .cats .cat, .rail .wide-card, .grid .tile", { y: 20, opacity: 0, stagger: 0.03, duration: 0.5, ease: "power3.out" });
  });
})();

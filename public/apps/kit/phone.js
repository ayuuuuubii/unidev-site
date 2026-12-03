/* uniDev app demo kit: frame, router, sheets, toasts, icons, iOS/Android switch. Needs gsap. */
(function () {
  var html = document.documentElement;
  var qs = new URLSearchParams(location.search);
  var me = document.currentScript;
  var embed = qs.get("embed") === "1";
  var store = {};
  try { store = window.localStorage; } catch (e) {}
  var os = qs.get("os") || (store && store.getItem && store.getItem("unidev-os")) || "ios";
  if (os !== "android") os = "ios";
  html.dataset.os = os;
  if (embed) html.classList.add("embed");
  var native = !embed && Math.min(innerWidth, screen.width) <= 520;
  if (native) html.classList.add("native");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var I = window.ICONS || {};
  function svg(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (I[name] || "") + "</svg>";
  }
  function icons(root) {
    (root || document).querySelectorAll("i[data-i]").forEach(function (el) {
      var s = document.createElement("span");
      s.className = "ic " + el.className;
      s.innerHTML = svg(el.dataset.i);
      if (el.dataset.s) { s.style.width = s.style.height = el.dataset.s + "px"; }
      if (el.dataset.w) { s.querySelector("svg").setAttribute("stroke-width", el.dataset.w); }
      el.replaceWith(s);
    });
  }

  var screenEl = document.querySelector(".screen");
  var app = document.querySelector(".app");

  // Chrome around the app: status bar, camera, home indicator, scrim, toast
  var bar = document.createElement("div");
  bar.className = "sbar";
  bar.innerHTML =
    '<span class="time">9:41</span><span class="ics">' +
    '<svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>' +
    '<svg viewBox="0 0 16 12"><path d="M8 2.6c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .8C5.2.8 2.7 1.9.8 3.7L2 5c1.6-1.5 3.7-2.4 6-2.4Zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.6 6.6 0 0 0 8 4.4c-1.8 0-3.4.7-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3Zm0 3.5c.4 0 .8.2 1.1.4L8 11.3 6.9 10.1c.3-.2.7-.4 1.1-.4Z"/></svg>' +
    '<svg viewBox="0 0 27 12"><rect x=".5" y=".5" width="23" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="18" height="8" rx="2"/><rect x="25" y="4" width="1.6" height="4" rx=".8" opacity=".4"/></svg></span>';
  var cam = document.createElement("div"); cam.className = "cam";
  var home = document.createElement("div"); home.className = "homebar";
  var scrim = document.createElement("div"); scrim.className = "scrim";
  var toast = document.createElement("div"); toast.className = "toast"; toast.setAttribute("role", "status");
  screenEl.append(bar, cam, home, scrim, toast);
  function setClock() {
    var d = new Date();
    bar.querySelector(".time").textContent = os === "ios" ? "9:41" : d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  setClock();

  // Desktop controls
  // "Get this design" goes straight to this design's product page, where it is bought.
  var slug = me && me.dataset.product;
  var buyHref = slug ? "/product/" + encodeURIComponent(slug) : "/#apps";
  var ctl = document.createElement("div");
  ctl.className = "ctl";
  ctl.innerHTML =
    '<a href="/">uniDev</a><div class="seg" role="group" aria-label="Platform">' +
    '<button type="button" data-os="ios">iOS</button><button type="button" data-os="android">Android</button></div>' +
    '<a class="buy" target="_top" href="' + buyHref + '">Get this design</a>';
  document.body.appendChild(ctl);
  function paintSeg() {
    ctl.querySelectorAll("[data-os]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.os === os)); });
  }
  paintSeg();
  function setOS(next) {
    if (next !== "ios" && next !== "android") return;
    os = next;
    html.dataset.os = os;
    try { store.setItem("unidev-os", os); } catch (e) {}
    paintSeg(); setClock(); fit();
    document.dispatchEvent(new CustomEvent("os", { detail: os }));
  }
  ctl.addEventListener("click", function (e) { var b = e.target.closest("[data-os]"); if (b) setOS(b.dataset.os); });
  addEventListener("message", function (e) { if (e.data && e.data.unidevOS) setOS(e.data.unidevOS); });

  // Fit the phone into the space above the control bar, a little under full size, centred in that space.
  function fit() {
    if (native || embed) return;
    var dev = document.querySelector(".device");
    var h = dev.offsetHeight, w = dev.offsetWidth;
    var top = 28, gap = 24;
    var bottom = ctl.offsetHeight + 18 + gap;
    var room = innerHeight - top - bottom;
    var s = Math.min(0.9, room / h, (innerWidth - 32) / w);
    dev.style.setProperty("--s", s.toFixed(3));
    dev.style.setProperty("--dev-top", Math.max(12, top + (room - h * s) / 2).toFixed(0) + "px");
  }
  addEventListener("resize", fit);

  // ── Router ──
  var screens = {};
  app.querySelectorAll(".scr").forEach(function (s) { screens[s.dataset.screen] = s; });
  var start = app.querySelector(".scr.on") || app.querySelector(".scr");
  start.classList.add("on");
  var stack = [start.dataset.screen];
  var hooks = {};
  var busy = false;

  app.addEventListener("scroll", function (e) {
    if (e.target === screens[stack[stack.length - 1]]) screenEl.classList.toggle("scrolled", e.target.scrollTop > 6);
  }, true);
  function paintBar(el) {
    screenEl.classList.toggle("scrolled", el.scrollTop > 6);
    screenEl.classList.toggle("light-bar", el.dataset.sbar === "light");
  }
  function enter(id, data) {
    (hooks[id] || []).forEach(function (fn) { fn(screens[id], data); });
    if (screens[id]) {
      var tabs = app.querySelector(".tabs");
      if (tabs) {
        var show = screens[id].classList.contains("has-tabs");
        gsap.to(tabs, { yPercent: show ? 0 : 140, autoAlpha: show ? 1 : 0, duration: reduce ? 0 : 0.35, ease: show ? "expo.out" : "power2.in" });
        app.querySelectorAll("[data-tab]").forEach(function (t) { if (t.closest(".tabs")) t.setAttribute("aria-current", String(t.dataset.tab === id)); });
      }
    }
  }
  function show(to, from, kind, done) {
    var D = reduce ? 0 : 1;
    to.classList.add("on");
    paintBar(to);
    gsap.set(to, { zIndex: 5 });
    if (from) gsap.set(from, { zIndex: kind === "pop" ? 6 : 4 });
    var tl = gsap.timeline({
      defaults: { ease: "expo.out" },
      onComplete: function () {
        if (from) { from.classList.remove("on"); gsap.set(from, { clearProps: "transform,opacity,zIndex,filter" }); }
        gsap.set(to, { clearProps: "transform,opacity,zIndex,filter" });
        busy = false;
        if (done) done();
      },
    });
    if (kind === "tab" || !from) {
      tl.fromTo(to, { opacity: 0 }, { opacity: 1, duration: 0.28 * D, ease: "power2.out" });
    } else if (kind === "modal") {
      tl.fromTo(to, { yPercent: 100 }, { yPercent: 0, duration: 0.6 * D });
    } else if (kind === "unmodal") {
      gsap.set(from, { zIndex: 6 });
      tl.to(from, { yPercent: 100, duration: 0.45 * D, ease: "power3.in" });
    } else if (os === "android") {
      if (kind === "push") tl.fromTo(to, { yPercent: 6, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.4 * D });
      else tl.to(from, { yPercent: 6, opacity: 0, duration: 0.3 * D, ease: "power2.in" });
    } else if (kind === "push") {
      tl.fromTo(to, { xPercent: 100 }, { xPercent: 0, duration: 0.55 * D }, 0)
        .to(from, { xPercent: -28, filter: "brightness(0.92)", duration: 0.55 * D }, 0);
    } else {
      tl.fromTo(from, { xPercent: 0 }, { xPercent: 100, duration: 0.45 * D, ease: "power3.out" }, 0)
        .fromTo(to, { xPercent: -28, filter: "brightness(0.92)" }, { xPercent: 0, filter: "brightness(1)", duration: 0.45 * D, ease: "power3.out" }, 0);
    }
  }

  var modals = {};
  var App = {
    get os() { return os; },
    svg: svg,
    icons: icons,
    on: function (id, fn) { (hooks[id] = hooks[id] || []).push(fn); },
    current: function () { return stack[stack.length - 1]; },
    go: function (id, data, opts) {
      if (busy || !screens[id] || id === App.current()) return;
      busy = true;
      opts = opts || {};
      var from = screens[App.current()];
      if (opts.replace) stack.pop();
      stack.push(id);
      if (opts.modal) modals[id] = true;
      screens[id].scrollTop = 0;
      enter(id, data);
      show(screens[id], from, opts.modal ? "modal" : "push");
    },
    back: function () {
      if (busy || stack.length < 2) return;
      busy = true;
      var leaving = stack.pop();
      var to = screens[App.current()];
      var kind = modals[leaving] ? "unmodal" : "pop";
      delete modals[leaving];
      enter(App.current(), "back");
      show(to, screens[leaving], kind);
    },
    home: function (id) {
      // back to a tab root, dropping the stack
      var from = screens[App.current()];
      stack = [id];
      modals = {};
      enter(id, null);
      busy = true;
      show(screens[id], from === screens[id] ? null : from, "tab");
    },
    tab: function (id) {
      if (busy || id === App.current()) return;
      App.home(id);
      app.querySelectorAll("[data-tab]").forEach(function (t) { t.setAttribute("aria-current", String(t.dataset.tab === id)); });
    },
    sheet: function (id) {
      var sh = app.querySelector('.sheet[data-sheet="' + id + '"]');
      if (!sh) return;
      App._sheet = sh;
      sh.scrollTop = 0;
      enter("sheet:" + id, sh);
      gsap.to(scrim, { autoAlpha: 1, duration: 0.3 });
      gsap.fromTo(sh, { y: sh.offsetHeight || 600, visibility: "visible" }, { y: 0, duration: reduce ? 0 : 0.55, ease: "expo.out" });
    },
    close: function (cb) {
      var sh = App._sheet;
      if (!sh) { if (cb) cb(); return; }
      App._sheet = null;
      gsap.to(scrim, { autoAlpha: 0, duration: 0.25 });
      gsap.to(sh, { y: sh.offsetHeight + 20, duration: reduce ? 0 : 0.32, ease: "power3.in", onComplete: function () { gsap.set(sh, { visibility: "hidden" }); if (cb) cb(); } });
    },
    toast: function (text, icon) {
      toast.innerHTML = (icon ? svg(icon).replace("<svg", '<svg class="ic" style="width:18px;height:18px"') : "") + "<span></span>";
      toast.querySelector("span").textContent = text;
      gsap.killTweensOf(toast);
      gsap.timeline()
        .fromTo(toast, { yPercent: -140, autoAlpha: 1 }, { yPercent: 0, duration: 0.5, ease: "back.out(1.6)" })
        .to(toast, { yPercent: -140, duration: 0.35, ease: "power2.in", delay: 2 })
        .set(toast, { autoAlpha: 0 });
    },
  };
  window.App = App;

  // Delegated taps
  app.addEventListener("click", function (e) {
    var t = e.target.closest("[data-go],[data-back],[data-tab],[data-sheet-open],[data-close]");
    if (!t || !app.contains(t)) return;
    if (t.hasAttribute("data-back")) App.back();
    else if (t.dataset.tab) App.tab(t.dataset.tab);
    else if (t.dataset.sheetOpen) App.sheet(t.dataset.sheetOpen);
    else if (t.hasAttribute("data-close")) App.close();
    else if (t.dataset.go) App.go(t.dataset.go, t.dataset.arg, { modal: t.hasAttribute("data-modal") });
  });
  scrim.addEventListener("click", function () { App.close(); });

  // Drag a sheet down to close it
  var drag = null;
  app.addEventListener("pointerdown", function (e) {
    var sh = e.target.closest(".sheet");
    if (!sh || sh !== App._sheet || e.target.closest("input,button,a,.no-drag")) return;
    drag = { sh: sh, y0: e.clientY, dy: 0 };
  });
  addEventListener("pointermove", function (e) {
    if (!drag) return;
    var s = parseFloat(getComputedStyle(document.querySelector(".device")).getPropertyValue("--s")) || 1;
    drag.dy = Math.max(0, (e.clientY - drag.y0) / s);
    gsap.set(drag.sh, { y: drag.dy });
  });
  addEventListener("pointerup", function () {
    if (!drag) return;
    if (drag.dy > 110) App.close();
    else gsap.to(drag.sh, { y: 0, duration: 0.4, ease: "expo.out" });
    drag = null;
  });

  // Material ripple on Android
  app.addEventListener("pointerdown", function (e) {
    if (os !== "android" || reduce) return;
    var t = e.target.closest(".tap,.iconbtn,.btn");
    if (!t) return;
    t.classList.add("ripple");
    var r = t.getBoundingClientRect();
    var d = document.createElement("span");
    var size = Math.max(r.width, r.height) * 2.2;
    d.className = "ripple-dot";
    d.style.cssText = "width:" + size + "px;height:" + size + "px;left:" + (e.clientX - r.left - size / 2) / (r.width / t.offsetWidth) + "px;top:" + (e.clientY - r.top - size / 2) / (r.height / t.offsetHeight) + "px";
    t.appendChild(d);
    gsap.to(d, { scale: 1, opacity: 0, duration: 0.6, ease: "power2.out", onComplete: function () { d.remove(); } });
  });

  // Keyboard: Escape closes a sheet or goes back
  addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (App._sheet) App.close(); else App.back();
  });

  icons(document);
  paintBar(start);
  fit();
  if (me && me.dataset.name) document.title = me.dataset.name + " · app design by uniDev";
  addEventListener("load", function () { enter(start.dataset.screen, null); });

  // Embedded on a page: stop every animation while this phone is scrolled out of view, so the page around it
  // scrolls smoothly. Inside a frame, IntersectionObserver measures against the top page's viewport.
  if (embed && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      var on = entries[entries.length - 1].isIntersecting;
      html.classList.toggle("is-off", !on);
      if (window.gsap) {
        gsap.globalTimeline.paused(!on);
        if (on) gsap.ticker.wake(); else gsap.ticker.sleep();
      }
    }).observe(html);
  }
})();

// Portfolio template by uniDev: theme switch, mobile menu, scroll effects and form message.
// No libraries. Animations are skipped for visitors who ask for reduced motion.
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Theme */
  document.getElementById("theme").addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });

  /* Mobile menu */
  var nav = document.getElementById("nav");
  var menu = document.getElementById("menu");
  var header = document.getElementById("header");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    header.classList.toggle("menu-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.style.overflow = open ? "hidden" : "";
  }
  menu.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.tagName === "A") setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); } });

  /* Header state and scroll progress */
  var bar = document.getElementById("progress");
  var lastY = 0, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";
    header.classList.toggle("scrolled", y > 20);
    if (!nav.classList.contains("open")) header.classList.toggle("hide", y > lastY && y > 400);
    lastY = y; ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Split hero words into letters for the entrance animation */
  var i = 0;
  document.querySelectorAll("[data-split]").forEach(function (el) {
    var text = el.textContent;
    el.textContent = "";
    el.setAttribute("aria-hidden", "true");
    text.split("").forEach(function (c) {
      var s = document.createElement("span");
      s.className = "ch";
      s.style.setProperty("--i", i++);
      s.textContent = c;
      el.appendChild(s);
    });
  });

  /* Seamless marquee: repeat the content once */
  document.querySelectorAll("[data-marquee]").forEach(function (track) {
    track.innerHTML += track.innerHTML;
    Array.prototype.slice.call(track.children, track.children.length / 2).forEach(function (c) { c.setAttribute("aria-hidden", "true"); });
  });

  /* Count-up numbers */
  function countUp(el) {
    var end = parseFloat(el.getAttribute("data-count"));
    if (reduce) { el.textContent = end; return; }
    var start = null, dur = 1600;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* Scroll reveal (staggered inside each parent) */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      en.target.querySelectorAll("[data-count]").forEach(countUp);
      io.unobserve(en.target);
    });
  }, { rootMargin: "0px 0px -10% 0px" }) : null;
  document.querySelectorAll("[data-reveal]").forEach(function (el) {
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.hasAttribute("data-reveal"); });
    el.style.setProperty("--d", Math.min(sibs.indexOf(el), 5) * 90 + "ms");
    if (io && !reduce) io.observe(el);
    else { el.classList.add("in"); el.querySelectorAll("[data-count]").forEach(countUp); }
  });

  /* Local time in the hero */
  var clock = document.getElementById("clock");
  function tick() {
    try { clock.textContent = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Lisbon" }); }
    catch (e) { clock.textContent = new Date().toTimeString().slice(0, 5); }
  }
  tick(); setInterval(tick, 30000);

  /* Project preview that follows the mouse (desktop only) */
  var preview = document.getElementById("preview");
  var rows = document.querySelectorAll(".row");
  if (finePointer && !reduce && preview) {
    rows.forEach(function (row, n) {
      var slot = document.createElement("div");
      slot.className = "card-slot";
      slot.setAttribute("style", row.getAttribute("style"));
      slot.appendChild(row.querySelector(".thumb").cloneNode(true));
      preview.appendChild(slot);
      row.addEventListener("mouseenter", function () {
        preview.querySelectorAll(".card-slot").forEach(function (s, k) { s.classList.toggle("active", k === n); });
        preview.classList.add("on");
      });
      row.addEventListener("mouseleave", function () { preview.classList.remove("on"); });
    });
    var mx = 0, my = 0, px = 0, py = 0;
    window.addEventListener("mousemove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    (function follow() {
      px += (mx - px) * 0.14; py += (my - py) * 0.14;
      var tilt = Math.max(-8, Math.min(8, (mx - px) * 0.15));
      preview.style.transform = "translate3d(" + (px + 40) + "px," + (py - 140) + "px,0) rotate(" + tilt + "deg)";
      requestAnimationFrame(follow);
    })();
  }

  /* Footer year */
  document.getElementById("year").textContent = new Date().getFullYear();

  // This form only shows a message. To receive messages, point "action" at a form service
  // (for example Formspree or Netlify Forms) and remove the preventDefault line below.
  var form = document.getElementById("form");
  var note = document.getElementById("note");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { note.textContent = "Please fill in your name, a valid email and a few words about the project."; return; }
    note.textContent = "Thanks! Your message is ready to send. Connect the form to a service to receive it.";
    form.reset();
  });
})();

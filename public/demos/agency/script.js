// Agency template by uniDev: theme switch, mobile menu, scroll effects, case carousel and form message.
// No libraries. Animations are skipped for visitors who ask for reduced motion.
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (id) { return document.getElementById(id); };

  /* Theme */
  $("theme").addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });

  /* Mobile menu */
  var nav = $("nav"), menu = $("menu"), header = $("header");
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

  /* Hero headline: split into words for the entrance */
  document.querySelectorAll("[data-words]").forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w + "</span></span>";
    }).join(" ");
  });

  /* Statement: split into words that light up while scrolling */
  var scrubWords = [];
  document.querySelectorAll("[data-scrub]").forEach(function (el) {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w) { return '<span class="sw">' + w + "</span>"; }).join(" ");
    scrubWords = scrubWords.concat(Array.prototype.slice.call(el.querySelectorAll(".sw")));
  });
  var scrubBox = document.querySelector("[data-scrub]");

  /* Marquee: repeat content for a seamless loop */
  document.querySelectorAll("[data-marquee]").forEach(function (track) {
    var n = track.children.length;
    track.innerHTML += track.innerHTML;
    Array.prototype.slice.call(track.children, n).forEach(function (c) { c.setAttribute("aria-hidden", "true"); });
  });

  /* Scroll: header state and the statement highlight */
  var lastY = 0, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("scrolled", y > 20);
    if (!nav.classList.contains("open")) header.classList.toggle("hide", y > lastY && y > 500);
    lastY = y;
    if (scrubBox && !reduce) {
      var r = scrubBox.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = Math.min(Math.max((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0), 1);
      var lit = Math.round(p * scrubWords.length);
      scrubWords.forEach(function (w, i) { w.classList.toggle("lit", i < lit); });
    }
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Count-up numbers */
  function countUp(el) {
    var end = parseFloat(el.getAttribute("data-count"));
    if (reduce) { el.textContent = end; return; }
    var t0 = null;
    (function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1800, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  /* Scroll reveal, staggered among siblings */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      en.target.querySelectorAll("[data-count]").forEach(countUp);
      io.unobserve(en.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;
  document.querySelectorAll("[data-reveal]").forEach(function (el) {
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.hasAttribute("data-reveal"); });
    el.style.setProperty("--d", Math.min(sibs.indexOf(el), 5) * 100 + "ms");
    if (io && !reduce) io.observe(el);
    else { el.classList.add("in"); el.querySelectorAll("[data-count]").forEach(countUp); }
  });

  /* Services: keep one open at a time */
  var services = document.querySelectorAll(".service");
  services.forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) services.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* Case carousel buttons */
  var cases = $("cases"), prev = $("prev"), next = $("next");
  function step(dir) {
    var card = cases.querySelector(".case");
    cases.scrollBy({ left: dir * (card.offsetWidth + 20), behavior: reduce ? "auto" : "smooth" });
  }
  function updateNav() {
    prev.disabled = cases.scrollLeft < 8;
    next.disabled = cases.scrollLeft + cases.clientWidth > cases.scrollWidth - 8;
  }
  prev.addEventListener("click", function () { step(-1); });
  next.addEventListener("click", function () { step(1); });
  cases.addEventListener("scroll", updateNav, { passive: true });
  cases.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });
  updateNav();

  /* Magnetic buttons (mouse only) */
  if (finePointer && !reduce) {
    document.querySelectorAll(".magnetic").forEach(function (b) {
      b.addEventListener("mousemove", function (e) {
        var r = b.getBoundingClientRect();
        var x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        b.style.transform = "translate(" + x * 0.25 + "px," + y * 0.35 + "px)";
      });
      b.addEventListener("mouseleave", function () { b.style.transform = ""; });
    });
  }

  /* Footer year */
  $("year").textContent = new Date().getFullYear();

  // This form only shows a message. To receive enquiries, point "action" at a form service
  // (for example Formspree or Netlify Forms) and remove the preventDefault line below.
  var form = $("form"), note = $("note");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { note.textContent = "Please add your name, a valid email and a few project details."; return; }
    note.textContent = "Thanks! Your enquiry is ready to send. Connect the form to a service to receive it.";
    form.reset();
  });
})();

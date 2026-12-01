// SaaS launch template by uniDev: theme switch, mobile menu, live dashboard demo, tabs,
// pricing toggle and waitlist form message. No libraries; motion respects reduced-motion settings.
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  }
  menu.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.tagName === "A") setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); } });
  document.addEventListener("click", function (e) { if (nav.classList.contains("open") && !header.contains(e.target)) setMenu(false); });

  /* Header state + dashboard tilt that flattens as you scroll */
  var app = document.querySelector(".app");
  var lastY = 0, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("scrolled", y > 20);
    if (!nav.classList.contains("open")) header.classList.toggle("hide", y > lastY && y > 600);
    lastY = y;
    if (app && !reduce) {
      var p = Math.min(y / 420, 1);
      app.style.setProperty("--tilt", (18 - 18 * p).toFixed(2) + "deg");
      app.style.setProperty("--sc", (0.94 + 0.06 * p).toFixed(3));
    }
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Scroll reveal */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      io.unobserve(en.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;
  document.querySelectorAll("[data-reveal]").forEach(function (el) {
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.hasAttribute("data-reveal"); });
    el.style.setProperty("--d", Math.min(sibs.indexOf(el), 5) * 80 + "ms");
    if (io && !reduce) io.observe(el); else el.classList.add("in");
  });

  /* Retention heatmap cells */
  var heat = $("heat");
  if (heat) {
    var cells = "";
    for (var r = 0; r < 5; r++) for (var c = 0; c < 10; c++) {
      var o = Math.max(0.08, 1 - c * 0.085 - r * 0.07 + (Math.random() * 0.12 - 0.06));
      cells += '<i style="--o:' + o.toFixed(2) + '"></i>';
    }
    heat.innerHTML = cells;
  }

  /* Live numbers and event feeds (paused when the tab is hidden) */
  var users = 12480, events = 1204331;
  var fmt = function (n) { return n.toLocaleString("en-US"); };
  var feedEvents = [["signup_completed", "#22c55e"], ["project_created", "#6a5cff"], ["invite_sent", "#f59e0b"], ["plan_upgraded", "#c04bf0"], ["export_csv", "#0ea5e9"], ["dashboard_shared", "#14b8a6"]];
  var people = [["Maria", "completed signup", "Lisbon", "#22c55e"], ["Devon", "upgraded to Team", "Austin", "#6a5cff"], ["Yuki", "invited 3 teammates", "Osaka", "#f59e0b"], ["Lena", "created a funnel", "Berlin", "#c04bf0"], ["Omar", "shared a dashboard", "Cairo", "#14b8a6"], ["Priya", "exported a report", "Pune", "#0ea5e9"], ["Checkout", "error on Safari", "Paris", "#ef4444"]];
  function push(list, html, max) {
    if (!list) return;
    var li = document.createElement("li");
    li.innerHTML = html;
    list.insertBefore(li, list.firstChild);
    while (list.children.length > max) list.removeChild(list.lastChild);
  }
  var k = 0;
  function liveTick() {
    if (document.hidden) return;
    users += Math.floor(Math.random() * 7) - 2;
    events += Math.floor(Math.random() * 180) + 40;
    $("k-users").textContent = fmt(users);
    $("k-events").textContent = fmt(events);
    k++;
    if (k % 2 === 0) {
      var f = feedEvents[Math.floor(Math.random() * feedEvents.length)];
      push($("feed"), '<i style="--c:' + f[1] + '"></i>' + f[0] + "<span>now</span>", 3);
    }
    if (k % 3 === 0) {
      var p = people[Math.floor(Math.random() * people.length)];
      push($("stream"), '<i style="--c:' + p[3] + '"></i><b>' + p[0] + "</b>&nbsp;" + p[1] + "<span>" + p[2] + "</span>", 4);
    }
  }
  if (!reduce) setInterval(liveTick, 1200);

  /* Spotlight that follows the cursor on feature tiles */
  document.querySelectorAll(".spot").forEach(function (t) {
    t.addEventListener("pointermove", function (e) {
      var r = t.getBoundingClientRect();
      t.style.setProperty("--mx", e.clientX - r.left + "px");
      t.style.setProperty("--my", e.clientY - r.top + "px");
    });
  });

  /* Tabs (arrow keys move between them) */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function select(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(t); });
    t.addEventListener("keydown", function (e) {
      var n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!n) return;
      var next = tabs[(i + n + tabs.length) % tabs.length];
      select(next); next.focus();
    });
  });

  /* Pricing: monthly / yearly toggle with a quick number flip */
  var billing = document.querySelector(".billing");
  document.querySelectorAll(".bill").forEach(function (b) {
    b.addEventListener("click", function () {
      var mode = b.getAttribute("data-bill");
      document.querySelectorAll(".bill").forEach(function (o) {
        var on = o === b;
        o.classList.toggle("on", on);
        o.setAttribute("aria-pressed", String(on));
      });
      billing.classList.toggle("yearly", mode === "yearly");
      document.querySelectorAll(".price b").forEach(function (p) {
        var value = p.getAttribute("data-" + mode);
        if (p.textContent === value) return;
        if (reduce) { p.textContent = value; return; }
        p.classList.add("flip");
        setTimeout(function () { p.textContent = value; p.classList.remove("flip"); }, 220);
      });
    });
  });

  /* Testimonials marquee: repeat content for a seamless loop */
  document.querySelectorAll("[data-marquee]").forEach(function (row) {
    var n = row.children.length;
    row.innerHTML += row.innerHTML;
    Array.prototype.slice.call(row.children, n).forEach(function (c) { c.setAttribute("aria-hidden", "true"); });
  });

  /* Footer year */
  $("year").textContent = new Date().getFullYear();

  // The waitlist form only shows a message. To collect emails, point "action" at a form or
  // newsletter service (for example Formspree, Mailchimp or ConvertKit) and remove preventDefault below.
  var form = $("form"), note = $("note");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { note.textContent = "Please enter a valid work email."; $("email").focus(); return; }
    note.textContent = "You're on the list! Connect the form to a service to collect sign-ups.";
    form.reset();
  });
})();

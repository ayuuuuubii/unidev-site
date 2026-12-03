/* Launch landing page (Quill): countdown, waitlist form, typing editor, focus timer, billing toggle. No dependencies. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Countdown: launch date is 23 days from the first visit, kept in localStorage so it counts down for real.
  var launch;
  try { launch = +localStorage.getItem("quill-launch"); } catch (e) { launch = 0; }
  if (!launch || launch < Date.now()) { launch = Date.now() + 23 * 864e5 + 6 * 36e5; try { localStorage.setItem("quill-launch", launch); } catch (e) { /* ignore */ } }
  var cd = $("[data-countdown]");
  function count() {
    var s = Math.max(0, Math.floor((launch - Date.now()) / 1000));
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    cd.textContent = d + "d " + String(h).padStart(2, "0") + "h " + String(m).padStart(2, "0") + "m " + String(sec).padStart(2, "0") + "s";
  }
  count(); setInterval(count, 1000);

  // Waitlist form
  var form = $("[data-join]"), msg = $("[data-join-msg]");
  var joined = false;
  try { joined = localStorage.getItem("quill-joined") === "1"; } catch (e) { /* ignore */ }
  function done() { msg.className = "join-msg ok"; msg.textContent = "You're on the list. We'll email you a week before launch."; $("button", form).textContent = "You're in"; $("button", form).disabled = true; $("input", form).disabled = true; }
  if (joined) done();
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("input", form), v = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      form.classList.add("err"); input.setAttribute("aria-invalid", "true");
      msg.className = "join-msg"; msg.textContent = "Enter an email address like you@example.com."; input.focus(); return;
    }
    form.classList.remove("err"); input.setAttribute("aria-invalid", "false");
    try { localStorage.setItem("quill-joined", "1"); } catch (err) { /* ignore */ }
    done();
  });

  // Typing editor
  var TEXT = ["Most of my best ideas arrive before nine. Not because mornings are magic, but because nothing has asked anything of me yet.", "So I stopped opening email first. I open a blank page, set a goal of 300 words and write until the timer ends."];
  var typer = $("[data-typer]"), wordsEl = $("[data-words]"), ring = $("[data-ring]");
  var paras = TEXT.map(function () { var p = document.createElement("p"); typer.appendChild(p); return p; });
  var caret = document.createElement("span"); caret.className = "caret";
  var pi = 0, ci = 0, base = 412;
  function words() { return typer.textContent.trim().split(/\s+/).filter(Boolean).length; }
  function paint() {
    var n = base + words(); wordsEl.textContent = n;
    ring.style.strokeDashoffset = 119.4 * (1 - Math.min(1, n / 800));
  }
  function type() {
    if (pi >= TEXT.length) { setTimeout(function () { paras.forEach(function (p) { p.textContent = ""; }); pi = 0; ci = 0; type(); }, 4000); return; }
    var p = paras[pi];
    p.textContent = TEXT[pi].slice(0, ++ci); p.className = "on"; p.appendChild(caret);
    paras.forEach(function (x, i) { if (i !== pi) x.className = ""; });
    paint();
    if (ci >= TEXT[pi].length) { pi++; ci = 0; setTimeout(type, 700); }
    else setTimeout(type, TEXT[pi][ci - 1] === "." ? 360 : 28 + Math.random() * 50);
  }
  if (reduce) { paras.forEach(function (p, i) { p.textContent = TEXT[i]; }); paras[1].className = "on"; paint(); } else type();

  // Focus timer in the feature card
  var t = 25 * 60, timer = $("[data-timer]");
  if (!reduce) setInterval(function () { t = t <= 0 ? 25 * 60 : t - 1; timer.textContent = Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); }, 1000);

  // Billing toggle
  $$("[data-bill]").forEach(function (b) {
    b.addEventListener("click", function () {
      var y = b.dataset.bill === "year";
      $$("[data-bill]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      $("[data-price]").textContent = y ? "$6" : "$8";
      $("[data-per]").textContent = y ? "/ month, billed yearly" : "/ month";
    });
  });

  $("[data-year]").textContent = new Date().getFullYear();
})();

// Theme switch, mobile menu and contact form message.
(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.setAttribute("data-theme", saved || (prefersDark ? "dark" : "light"));

  document.getElementById("theme").addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });

  var nav = document.getElementById("nav");
  var menu = document.getElementById("menu");
  menu.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); }
  });

  document.getElementById("year").textContent = new Date().getFullYear();

  // This form only shows a message. To receive messages, point "action" at a form service
  // (for example Formspree or Netlify Forms) and remove the preventDefault line below.
  var form = document.getElementById("form");
  var note = document.getElementById("note");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { note.textContent = "Please fill in your name, a valid email and a message."; return; }
    note.textContent = "Thanks, your message is ready to send. Connect the form to a service to receive it.";
    form.reset();
  });
})();

// Floating banner shown on uniDev's live demos only. The ZIP files do not include it.
(function () {
  // Inside the small previews on uniDev's homepage the banner is not needed.
  try { if (window.self !== window.top || /[?&]shot=1/.test(location.search)) return; } catch (e) { return; }
  var s = document.currentScript;
  var name = (s && s.getAttribute("data-name")) || "Template";
  var price = (s && s.getAttribute("data-price")) || "";
  var slug = (s && s.getAttribute("data-slug")) || "";
  var bar = document.createElement("div");
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "uniDev live demo");
  bar.style.cssText =
    "position:fixed;left:50%;bottom:16px;z-index:2147483000;transform:translateX(-50%);display:flex;align-items:center;gap:14px;" +
    "max-width:calc(100vw - 24px);padding:10px 10px 10px 18px;border-radius:999px;background:#0e0e12;color:#fff;" +
    "font:500 14px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 18px 40px -12px rgba(0,0,0,.5);";
  var label = document.createElement("span");
  label.textContent = "Live demo: " + name + " template" + (price ? " · " + price : "");
  label.style.cssText = "white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
  var buy = document.createElement("a");
  buy.href = slug ? "/product/" + slug : "/templates";
  buy.textContent = price === "Free" ? "Get it free" : "Buy this template";
  buy.style.cssText =
    "flex:none;padding:10px 16px;border-radius:999px;background:#c8f169;color:#0e0e12;font-weight:650;text-decoration:none;";
  bar.appendChild(label);
  bar.appendChild(buy);
  document.body.appendChild(bar);
  document.body.style.paddingBottom = "72px";
})();

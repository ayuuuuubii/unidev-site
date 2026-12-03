/* Ledger finance dashboard: overview, invoices with a builder, customers, P&L report. No dependencies. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var usd = function (n, cents) { return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }); };
  var DAY = 864e5, today = new Date(); today.setHours(0, 0, 0, 0);
  var dShort = function (d) { return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* ---------- Data ---------- */
  var CUSTOMERS = [
    { id: "fern", name: "Fern & Field", city: "Portland", color: "#1f6b4a" },
    { id: "atlas", name: "Atlas Coffee Co.", city: "Austin", color: "#8a5a2b" },
    { id: "nova", name: "Nova Dental", city: "Chicago", color: "#2f5596" },
    { id: "otto", name: "Otto Bikes", city: "Denver", color: "#c2412d" },
    { id: "lumi", name: "Lumi Yoga", city: "San Diego", color: "#7a4e9c" },
    { id: "harbor", name: "Harbor Books", city: "Boston", color: "#3b6470" }
  ];
  var cust = function (id) { return CUSTOMERS.find(function (c) { return c.id === id; }); };
  var KEY = "ledger-invoices";
  function seed() {
    var rows = [
      ["fern", -40, 30, 4800, "paid"], ["atlas", -35, 14, 1250, "paid"], ["nova", -28, 30, 6400, "paid"], ["otto", -24, 14, 2200, "overdue"],
      ["lumi", -20, 14, 980, "overdue"], ["harbor", -16, 30, 3150, "sent"], ["fern", -12, 30, 5200, "sent"], ["atlas", -9, 14, 1250, "sent"],
      ["nova", -6, 14, 1800, "sent"], ["otto", -3, 30, 2650, "sent"], ["lumi", -1, 30, 1450, "draft"], ["harbor", 0, 30, 760, "draft"]
    ];
    return rows.map(function (r, i) { return { no: 1041 + i, customer: r[0], issued: today.getTime() + r[1] * DAY, terms: r[2], amount: r[3], status: r[4] }; });
  }
  var invoices;
  try { invoices = JSON.parse(localStorage.getItem(KEY)); } catch (e) { invoices = null; }
  if (!Array.isArray(invoices) || !invoices.length) invoices = seed();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(invoices)); } catch (e) { /* ignore */ } }
  var due = function (inv) { return inv.issued + inv.terms * DAY; };
  // Sent invoices past their due date become overdue.
  invoices.forEach(function (inv) { if (inv.status === "sent" && due(inv) < today.getTime()) inv.status = "overdue"; });

  /* ---------- Overview ---------- */
  $("[data-today]").textContent = today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  function countUp(el, to) {
    var t0 = performance.now(), d = 900;
    (function f(t) { var p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3); el.textContent = usd(Math.round(to * e)); if (p < 1) requestAnimationFrame(f); })(t0);
  }
  function paintOverview() {
    var open = invoices.filter(function (i) { return i.status === "sent" || i.status === "overdue"; });
    var late = invoices.filter(function (i) { return i.status === "overdue"; });
    var sum = function (a) { return a.reduce(function (t, i) { return t + i.amount; }, 0); };
    $("[data-outstanding]").textContent = usd(sum(open));
    $("[data-outstanding-n]").textContent = open.length + " unpaid invoice" + (open.length === 1 ? "" : "s");
    $("[data-overdue]").textContent = usd(sum(late));
    $("[data-overdue-n]").textContent = late.length ? late.length + " past due, oldest " + Math.round((today - Math.min.apply(null, late.map(due))) / DAY) + " days" : "Nothing overdue";
    var soon = open.slice().sort(function (a, b) { return due(a) - due(b); }).filter(function (i) { return due(i) < today.getTime() + 14 * DAY; }).slice(0, 5);
    $("[data-due]").innerHTML = soon.length ? soon.map(function (i) {
      var d = Math.round((due(i) - today) / DAY), c = cust(i.customer);
      return '<li><span class="days' + (d < 0 ? " late" : "") + '"><b>' + Math.abs(d) + '</b>' + (d < 0 ? "late" : "days") + '</span><span class="who"><strong>' + esc(c.name) + '</strong><small>#' + i.no + ' · ' + usd(i.amount) + '</small></span>' +
        '<button class="remind" type="button" data-remind="' + i.no + '">Remind</button></li>';
    }).join("") : '<li><span class="who"><strong>Nothing due in the next two weeks.</strong></span></li>';
  }
  $("[data-due]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-remind]"); if (!b || b.classList.contains("done")) return;
    b.classList.add("done"); b.textContent = "Sent";
    toast("Reminder sent for invoice #" + b.dataset.remind);
  });

  var MONTHS = [];
  for (var m = 5; m >= 0; m--) { var d = new Date(today.getFullYear(), today.getMonth() - m, 1); MONTHS.push(d.toLocaleDateString("en-US", { month: "short" })); }
  var FLOW_IN = [21400, 18900, 24600, 22100, 27800, 25300], FLOW_OUT = [16200, 17100, 18400, 16900, 19200, 18100];
  function paintFlow() {
    var max = Math.max.apply(null, FLOW_IN.concat(FLOW_OUT)) * 1.1, el = $("[data-flow]");
    el.innerHTML = MONTHS.map(function (mo, i) {
      return '<div class="month"><div class="pair" tabindex="0"><span class="tag">' + mo + ': in ' + usd(FLOW_IN[i]) + ', out ' + usd(FLOW_OUT[i]) + '</span><i class="in" data-h="' + FLOW_IN[i] / max * 100 + '"></i><i class="out" data-h="' + FLOW_OUT[i] / max * 100 + '"></i></div><b>' + mo + '</b></div>';
    }).join("");
    requestAnimationFrame(function () { requestAnimationFrame(function () { $$("i[data-h]", el).forEach(function (i) { i.style.height = i.dataset.h + "%"; }); }); });
    var net = FLOW_IN[5] - FLOW_OUT[5], prev = FLOW_IN[4] - FLOW_OUT[4];
    $("[data-flow-note]").innerHTML = "You kept <strong>" + usd(net) + "</strong> this month, " + (net >= prev ? "up " : "down ") + Math.abs(Math.round((net / prev - 1) * 100)) + "% on " + MONTHS[4] + ".";
  }
  var TX = [["in", "Payment from Nova Dental", "Invoice #1043", 6400], ["out", "Figma", "Software", -75], ["out", "WeWork Pearl District", "Rent", -2400], ["in", "Payment from Atlas Coffee Co.", "Invoice #1042", 1250], ["out", "Adobe Creative Cloud", "Software", -89.99], ["out", "Payroll", "3 employees", -11850]];
  $("[data-tx]").innerHTML = TX.map(function (t, i) {
    var dt = new Date(today.getTime() - i * 1.7 * DAY);
    return '<li><span class="tx-ico ' + t[0] + '">' + t[1].replace("Payment from ", "").slice(0, 2).toUpperCase() + '</span><span class="who"><strong>' + t[1] + '</strong><small>' + t[2] + ' · ' + dShort(dt) + '</small></span><span class="amt' + (t[3] > 0 ? " plus" : "") + '">' + (t[3] > 0 ? "+" : "−") + usd(Math.abs(t[3]), t[3] % 1 !== 0) + '</span></li>';
  }).join("");

  /* ---------- Invoices ---------- */
  var filter = "all";
  function paintInvoices() {
    var counts = { all: invoices.length };
    invoices.forEach(function (i) { counts[i.status] = (counts[i.status] || 0) + 1; });
    $$("[data-status]").forEach(function (b) { var k = b.dataset.status; b.innerHTML = b.textContent.replace(/\s*\d+$/, "").trim() + " <em>" + (counts[k] || 0) + "</em>"; });
    var list = invoices.filter(function (i) { return filter === "all" || i.status === filter; }).sort(function (a, b) { return b.no - a.no; });
    $("[data-invoices]").innerHTML = list.length ? list.map(function (i) {
      var c = cust(i.customer), act = i.status === "draft" ? "Send" : i.status === "paid" ? "" : "Mark paid";
      return '<tr><td class="no">#' + i.no + '</td><td>' + esc(c.name) + '</td><td>' + dShort(new Date(i.issued)) + '</td><td>' + dShort(new Date(due(i))) + '</td><td class="money">' + usd(i.amount, true) + '</td>' +
        '<td><span class="badge ' + i.status + '">' + i.status.charAt(0).toUpperCase() + i.status.slice(1) + '</span></td><td class="r">' + (act ? '<button class="row-act" type="button" data-act="' + i.no + '">' + act + '</button>' : "") + '</td></tr>';
    }).join("") : '<tr class="empty-row"><td colspan="7">No ' + filter + ' invoices. Create one with New invoice.</td></tr>';
  }
  $$("[data-status]").forEach(function (b) { b.addEventListener("click", function () { filter = b.dataset.status; $$("[data-status]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); paintInvoices(); }); });
  $("[data-invoices]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var inv = invoices.find(function (i) { return i.no === +b.dataset.act; });
    if (inv.status === "draft") { inv.status = "sent"; inv.issued = today.getTime(); toast("Invoice #" + inv.no + " sent to " + cust(inv.customer).name); }
    else { inv.status = "paid"; toast("Invoice #" + inv.no + " marked as paid"); }
    save(); paintInvoices(); paintOverview(); paintCustomers();
  });

  /* ---------- Customers ---------- */
  function paintCustomers() {
    $("[data-cust-count]").textContent = CUSTOMERS.length + " active customers";
    $("[data-customers]").innerHTML = CUSTOMERS.map(function (c) {
      var mine = invoices.filter(function (i) { return i.customer === c.id; });
      var paid = mine.filter(function (i) { return i.status === "paid"; }).reduce(function (t, i) { return t + i.amount; }, 0);
      var owed = mine.filter(function (i) { return i.status === "sent" || i.status === "overdue"; }).reduce(function (t, i) { return t + i.amount; }, 0);
      var late = mine.some(function (i) { return i.status === "overdue"; });
      var pct = paid + owed ? paid / (paid + owed) * 100 : 100;
      return '<li class="cust"><div class="cust-top"><span class="cust-logo" style="background:' + c.color + '">' + c.name[0] + '</span><div><h3>' + esc(c.name) + '</h3><span class="muted">' + c.city + ' · ' + mine.length + ' invoices</span></div></div>' +
        '<div class="bar-mini" aria-label="' + Math.round(pct) + '% collected"><i style="width:' + pct + '%"></i></div>' +
        '<dl><div><dt>Paid to date</dt><dd>' + usd(paid) + '</dd></div><div><dt>Outstanding</dt><dd class="' + (late ? "red" : "") + '">' + usd(owed) + '</dd></div></dl></li>';
    }).join("");
  }

  /* ---------- Reports ---------- */
  (function paintReports() {
    var rows = MONTHS.map(function (mo, i) { return [mo, FLOW_IN[i], FLOW_OUT[i]]; });
    var tr = function (r, tag) { var p = r[1] - r[2]; return "<tr><" + tag + ">" + r[0] + "</" + tag + '><td class="money">' + usd(r[1]) + '</td><td class="money">' + usd(r[2]) + '</td><td class="money' + (p < 0 ? " neg" : "") + '">' + usd(p) + '</td><td class="money">' + (p / r[1] * 100).toFixed(1) + "%</td></tr>"; };
    $("[data-pl]").innerHTML = rows.map(function (r) { return tr(r, "td"); }).join("");
    var tot = rows.reduce(function (t, r) { return [t[0], t[1] + r[1], t[2] + r[2]]; }, ["Total", 0, 0]);
    $("[data-pl-total]").innerHTML = tr(tot, "td");
    var CATS = [["Payroll", 58, "#1f6b4a"], ["Rent", 14, "#8a5a2b"], ["Software", 9, "#2f5596"], ["Contractors", 12, "#e8c9a8"], ["Other", 7, "#87908b"]];
    var C = 2 * Math.PI * 70, off = 0;
    var circles = CATS.map(function (c) { var len = c[1] / 100 * C, s = '<circle r="70" cx="100" cy="100" stroke="' + c[2] + '" stroke-dasharray="0 ' + C + '" data-len="' + (len - 2) + '" stroke-dashoffset="' + (-off) + '"/>'; off += len; return s; }).join("");
    $("[data-donut]").innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true">' + circles + '</svg><div class="donut-center"><strong>' + usd(tot[2]) + '</strong><span>spent in 6 months</span></div>';
    $("[data-cats]").innerHTML = CATS.map(function (c) { return '<li><i style="background:' + c[2] + '"></i><span>' + c[0] + '</span><b>' + c[1] + '%</b></li>'; }).join("");
  })();
  function growDonut() { requestAnimationFrame(function () { requestAnimationFrame(function () { $$("[data-donut] circle").forEach(function (c) { c.setAttribute("stroke-dasharray", c.dataset.len + " " + (2 * Math.PI * 70)); }); }); }); }

  /* ---------- Invoice builder ---------- */
  var modal = $("[data-modal]"), form = $("[data-invoice-form]"), linesEl = $("[data-lines]"), lastFocus;
  $("[data-cust-select]").innerHTML = CUSTOMERS.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join("");
  function lineRow(desc, qty, rate) {
    var div = document.createElement("div"); div.className = "line";
    div.innerHTML = '<input class="desc" aria-label="Description" placeholder="Brand identity design" value="' + esc(desc || "") + '">' +
      '<input class="qty" aria-label="Quantity" type="number" min="0" step="1" value="' + (qty || 1) + '">' +
      '<input class="rate" aria-label="Rate in dollars" type="number" min="0" step="0.01" value="' + (rate || "") + '" placeholder="0.00">' +
      '<span class="amt">$0.00</span><button class="rm" type="button" aria-label="Remove line">×</button>';
    linesEl.appendChild(div);
  }
  function totals() {
    var sub = 0;
    $$(".line", linesEl).forEach(function (l) { var a = (+$(".qty", l).value || 0) * (+$(".rate", l).value || 0); $(".amt", l).textContent = usd(a, true); sub += a; });
    var tax = sub * +$("[data-tax]").value;
    $("[data-sub]").textContent = usd(sub, true); $("[data-taxv]").textContent = usd(tax, true); $("[data-total]").textContent = usd(sub + tax, true);
    return sub + tax;
  }
  function nextNo() { return Math.max.apply(null, invoices.map(function (i) { return i.no; })) + 1; }
  function openModal() {
    lastFocus = document.activeElement;
    linesEl.innerHTML = ""; lineRow("Website design, 3 pages", 1, 2400); lineRow("Photography, half day", 1, 650);
    $("[data-form-err]").textContent = ""; $("[data-next-no]").textContent = "#" + nextNo();
    totals(); modal.hidden = false; document.body.style.overflow = "hidden"; $("select", form).focus();
  }
  function closeModal() { modal.hidden = true; document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); }
  $("[data-new-invoice]").addEventListener("click", openModal);
  modal.addEventListener("click", function (e) {
    if (e.target.closest("[data-close]")) return closeModal();
    if (e.target.closest("[data-add-line]")) { lineRow(); totals(); $$(".line .desc", linesEl).pop().focus(); return; }
    var rm = e.target.closest(".rm"); if (rm) { if ($$(".line", linesEl).length > 1) rm.parentNode.remove(); totals(); }
  });
  form.addEventListener("input", totals);
  modal.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
    if (e.key !== "Tab") return;
    var f = $$("button, input, select", form).filter(function (x) { return x.offsetParent !== null; });
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
  function create(status) {
    var ok = true;
    $$(".line", linesEl).forEach(function (l) {
      var d = $(".desc", l), r = $(".rate", l);
      d.setAttribute("aria-invalid", String(!d.value.trim())); r.setAttribute("aria-invalid", String(!(+r.value > 0)));
      if (!d.value.trim() || !(+r.value > 0)) ok = false;
    });
    if (!ok) { $("[data-form-err]").textContent = "Each line needs a description and a rate above zero."; return; }
    var inv = { no: nextNo(), customer: form.customer.value, issued: today.getTime(), terms: +form.terms.value, amount: Math.round(totals() * 100) / 100, status: status };
    invoices.push(inv); save(); closeModal();
    paintInvoices(); paintOverview(); paintCustomers();
    toast(status === "draft" ? "Invoice #" + inv.no + " saved as a draft" : "Invoice #" + inv.no + " sent to " + cust(inv.customer).name);
    show("invoices");
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); create("sent"); });
  $("[data-save-draft]").addEventListener("click", function () { create("draft"); });

  /* ---------- Navigation, toast ---------- */
  var VIEWS = ["overview", "invoices", "customers", "reports"];
  function show(v) {
    $$("[data-panel]").forEach(function (p) { p.hidden = p.dataset.panel !== v; });
    $$(".tabs [data-go]").forEach(function (a) { if (a.dataset.go === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    if (v === "overview") paintFlow();
    if (v === "reports") growDonut();
    history.replaceState(null, "", "#" + v);
    scrollTo(0, 0);
  }
  document.addEventListener("click", function (e) { var a = e.target.closest("[data-go]"); if (!a) return; e.preventDefault(); show(a.dataset.go); $("#view").focus({ preventScroll: true }); });
  var toastEl = $("[data-toast]"), tt;
  function toast(msg) { toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(tt); tt = setTimeout(function () { toastEl.hidden = true; }, 2600); }

  countUp($("[data-count]"), 48210);
  paintOverview(); paintInvoices(); paintCustomers();
  var start = location.hash.slice(1);
  show(VIEWS.indexOf(start) > -1 ? start : "overview");
})();

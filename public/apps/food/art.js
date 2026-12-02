/* M Snack: every dish is drawn here as an SVG illustration (no photographs).
   window.ART.item(groupIndex, name) and window.ART.named(key) return data URIs for <img src>. */
(function () {
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = hash(seed); return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function lg(id, a, b, vertical) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (vertical ? 0 : 1) + '" y2="' + (vertical ? 1 : 0) + '"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; }
  function rg(id, a, b) { return '<radialGradient id="' + id + '" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></radialGradient>'; }
  function wrap(defs, body) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>' + defs + "</defs>" + body + "</svg>";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
  }
  var shadow = function (cy, rx) { return '<ellipse cx="100" cy="' + (cy || 176) + '" rx="' + (rx || 70) + '" ry="9" fill="#3b1a07" opacity=".13"/>'; };
  // point inside a disc
  function inDisc(r, R) { var a = r() * Math.PI * 2, d = R * Math.sqrt(r()); return [100 + Math.cos(a) * d, 100 + Math.sin(a) * d]; }

  // meat tones from the item name
  function tone(name) {
    var n = (name || "").toLowerCase();
    if (/fruits de mer|pêcheur|crevette/.test(n)) return { a: "#f39a6b", b: "#d8653a", sea: true };
    if (/thon/.test(n)) return { a: "#d9a199", b: "#b4736b" };
    if (/hach|kebab|viande|chawarma$/.test(n) && !/poulet/.test(n)) return { a: "#8a4a2b", b: "#55291a" };
    if (/mixte/.test(n)) return { a: "#c98236", b: "#6e3920", mix: true };
    return { a: "#e5a444", b: "#b46a22" }; // chicken, tenders, nuggets
  }
  function chunks(r, t, n, cx, cy, w, h) {
    var o = "";
    for (var i = 0; i < n; i++) {
      var x = cx + (r() - 0.5) * w, y = cy + (r() - 0.5) * h, c = t.mix && i % 2 ? "#7a4026" : t.a;
      if (t.sea) o += shrimp(x, y, r() * 360, 0.8);
      else o += '<rect x="' + (x - 7) + '" y="' + (y - 5) + '" width="14" height="10" rx="4" fill="' + c + '" transform="rotate(' + Math.round(r() * 80 - 40) + " " + x + " " + y + ')"/><rect x="' + (x - 5) + '" y="' + (y - 4) + '" width="7" height="2.4" rx="1.2" fill="#fff" opacity=".25" transform="rotate(' + Math.round(r() * 80 - 40) + " " + x + " " + y + ')"/>';
    }
    return o;
  }
  function shrimp(x, y, rot, k) {
    return '<g transform="translate(' + x + " " + y + ") rotate(" + rot + ") scale(" + (k || 1) + ')"><path d="M-9 2 A9 9 0 1 1 3 9" fill="none" stroke="#f08a5d" stroke-width="7" stroke-linecap="round"/><path d="M-9 2 A9 9 0 1 1 3 9" fill="none" stroke="#ffd2b8" stroke-width="2" stroke-dasharray="2 4" stroke-linecap="round"/><path d="M3 9 l5 3 l-1 -6z" fill="#e2683a"/></g>';
  }
  function lettuceWave(x1, x2, y, color, amp) {
    var d = "M" + x1 + " " + (y + 4), n = 10, step = (x2 - x1) / n;
    for (var i = 0; i < n; i++) d += " q" + step / 2 + " " + (i % 2 ? amp : -amp) + " " + step + " 0";
    d += " L" + x2 + " " + (y + 10) + " L" + x1 + " " + (y + 10) + "Z";
    return '<path d="' + d + '" fill="' + color + '"/>';
  }

  // ── Burger ──
  function burger(name) {
    var n = name.toLowerCase(), dbl = /double/.test(n), chick = /chicken/.test(n), r = rng("b" + name);
    var defs = lg("bun", "#f6bd5c", "#d9852d", true) + lg("bunb", "#eaa548", "#c9772a", true) + lg("meat", chick ? "#eeae4c" : "#87482a", chick ? "#bf7424" : "#4f2617", true);
    var o = shadow(176, 74), y = 172;
    o += '<path d="M36 ' + (y - 26) + ' h128 a10 10 0 0 1 10 10 v2 a14 14 0 0 1 -14 14 h-120 a14 14 0 0 1 -14 -14 v-2 a10 10 0 0 1 10 -10z" fill="url(#bunb)"/>';
    y -= 22;
    var layers = dbl ? 2 : 1;
    for (var L = 0; L < layers; L++) {
      var py = y - 24;
      o += '<rect x="30" y="' + py + '" width="140" height="26" rx="13" fill="url(#meat)"/>';
      if (chick) for (var b = 0; b < 12; b++) o += '<circle cx="' + (36 + b * 11.5) + '" cy="' + (py + 3) + '" r="5" fill="#f0b552"/>';
      for (var k = 0; k < 9; k++) o += '<ellipse cx="' + (40 + r() * 120) + '" cy="' + (py + 9 + r() * 12) + '" rx="' + (2 + r() * 3) + '" ry="1.6" fill="' + (chick ? "#9c5a17" : "#2f150b") + '" opacity=".5"/>';
      var c = py - 4;
      o += '<path d="M26 ' + c + " L174 " + c + " L168 " + (c + 9) + " L158 " + (c + 9) + " L154 " + (c + 20) + " Q150 " + (c + 25) + " 146 " + (c + 20) + " L142 " + (c + 9) + " L112 " + (c + 9) + " L108 " + (c + 15) + " Q104 " + (c + 19) + " 100 " + (c + 15) + " L96 " + (c + 9) + " L64 " + (c + 9) + " L60 " + (c + 22) + " Q56 " + (c + 27) + " 52 " + (c + 22) + " L48 " + (c + 9) + ' L32 ' + (c + 9) + 'Z" fill="#ffc62e"/><path d="M30 ' + (c + 1) + ' H170" stroke="#ffe08a" stroke-width="2" stroke-linecap="round"/>';
      y = c + 2;
    }
    o += '<rect x="38" y="' + (y - 12) + '" width="124" height="11" rx="5.5" fill="#e3432b"/><rect x="48" y="' + (y - 10) + '" width="30" height="3" rx="1.5" fill="#ff8a6e"/>';
    y -= 10;
    o += lettuceWave(24, 176, y - 10, "#5cb645", 7);
    y -= 8;
    var top = y - 2;
    o += '<path d="M28 ' + top + " C28 " + (top - 66) + " 172 " + (top - 66) + " 172 " + top + " Q172 " + (top + 7) + " 164 " + (top + 7) + " H36 Q28 " + (top + 7) + " 28 " + top + 'Z" fill="url(#bun)"/>';
    o += '<path d="M52 ' + (top - 30) + " Q74 " + (top - 50) + " 104 " + (top - 50) + '" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".35"/>';
    for (var s = 0; s < 13; s++) { var sx = 48 + r() * 104, sy = top - 10 - r() * 36 * (1 - Math.abs(sx - 100) / 70); o += '<ellipse cx="' + sx + '" cy="' + sy + '" rx="3" ry="1.5" fill="#fff4d8" transform="rotate(' + Math.round(r() * 120 - 60) + " " + sx + " " + sy + ')"/>'; }
    return wrap(defs, o);
  }

  // ── Pizza ──
  function pizza(name) {
    var n = name.toLowerCase(), r = rng("p" + name);
    var defs = rg("crust", "#f7c879", "#c9772d") + rg("sauce", "#e8553a", "#bf321c");
    var o = shadow(178, 76) + '<circle cx="100" cy="98" r="80" fill="url(#crust)"/><circle cx="100" cy="98" r="80" fill="none" stroke="#a65a1f" stroke-width="1.5" opacity=".4"/>';
    o += '<g transform="translate(0 -2)"><circle cx="100" cy="100" r="68" fill="url(#sauce)"/>';
    var cheeses = /4 fromages/.test(n) ? ["#ffd56e", "#fff2c2", "#f5b944", "#efe8d2"] : ["#ffd76f", "#ffe594"];
    for (var i = 0; i < 20; i++) { var p = inDisc(r, 56); o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (7 + r() * 7) + '" fill="' + cheeses[i % cheeses.length] + '" opacity=".95"/>'; }
    if (/4 fromages/.test(n)) for (var v = 0; v < 8; v++) { var q = inDisc(r, 50); o += '<path d="M' + q[0] + " " + q[1] + " l6 3 l3 -4" + '" stroke="#5a7fa8" stroke-width="1.4" fill="none"/>'; }
    var T = function (fn, count) { for (var j = 0; j < count; j++) { var p = inDisc(r, 54); o += fn(p[0], p[1], r() * 360); } };
    var basil = function (x, y, a) { return '<g transform="rotate(' + a + " " + x + " " + y + ')"><ellipse cx="' + x + '" cy="' + y + '" rx="9" ry="5" fill="#2f8f3a"/><path d="M' + (x - 8) + " " + y + " H" + (x + 8) + '" stroke="#6cc35a" stroke-width="1"/></g>'; };
    var olive = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="#2b2724"/><circle cx="' + x + '" cy="' + y + '" r="1.8" fill="#c63b22"/>'; };
    var pepper = function (x, y, a) { return '<path d="M' + (x - 8) + " " + y + " q8 -9 16 0" + '" stroke="#3fae4a" stroke-width="3.5" fill="none" stroke-linecap="round" transform="rotate(' + a + " " + x + " " + y + ')"/>'; };
    var mush = function (x, y, a) { return '<g transform="rotate(' + a + " " + x + " " + y + ')"><path d="M' + (x - 7) + " " + y + " a7 6 0 0 1 14 0z" + '" fill="#e9dbc4"/><rect x="' + (x - 2) + '" y="' + y + '" width="4" height="6" rx="1.5" fill="#d8c6a8"/></g>'; };
    var pep = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="9.5" fill="#b9321f"/><circle cx="' + x + '" cy="' + y + '" r="9.5" fill="none" stroke="#8e2214" stroke-width="1.2"/><circle cx="' + (x - 3) + '" cy="' + (y - 2) + '" r="1.4" fill="#f7a08a"/><circle cx="' + (x + 3) + '" cy="' + (y + 3) + '" r="1.2" fill="#f7a08a"/>'; };
    var crumb = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (3 + r() * 2.5) + '" fill="#6d3a22"/>'; };
    var chick = function (x, y, a) { return '<rect x="' + (x - 7) + '" y="' + (y - 4.5) + '" width="14" height="9" rx="3.5" fill="#e0a046" transform="rotate(' + a + " " + x + " " + y + ')"/>'; };
    var tuna = function (x, y, a) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="6" ry="4" fill="#cf9389" transform="rotate(' + a + " " + x + " " + y + ')"/>'; };
    var onion = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="6" fill="none" stroke="#e7d4f2" stroke-width="1.8"/>'; };
    if (/margarita/.test(n)) T(basil, 6);
    else if (/pepperoni/.test(n)) T(pep, 11);
    else if (/viande/.test(n)) { T(crumb, 26); T(olive, 4); }
    else if (/thon/.test(n)) { T(tuna, 14); T(onion, 6); T(olive, 4); }
    else if (/poulet/.test(n)) { T(chick, 12); T(pepper, 5); }
    else if (/végé/.test(n)) { T(pepper, 9); T(mush, 6); T(olive, 6); }
    else if (/fruits de mer/.test(n)) { T(function (x, y, a) { return shrimp(x, y, a, 0.75); }, 9); T(basil, 3); }
    else if (/4 saisons/.test(n)) { T(mush, 5); T(olive, 5); T(pepper, 5); T(pep, 3); }
    else T(basil, 4);
    for (var k = 0; k < 4; k++) { var a = k * 45 * Math.PI / 180; o += '<line x1="' + (100 - Math.cos(a) * 68) + '" y1="' + (100 - Math.sin(a) * 68) + '" x2="' + (100 + Math.cos(a) * 68) + '" y2="' + (100 + Math.sin(a) * 68) + '" stroke="#8f3a16" stroke-width="1.4" opacity=".28"/>'; }
    o += "</g>";
    return wrap(defs, o);
  }

  // ── French tacos ──
  function tacos(name) {
    var t = tone(name), r = rng("t" + name);
    var defs = lg("tor", "#f6d494", "#dca154", true) + lg("face", "#fff3cf", "#ffe08a", true);
    defs += lg("tor2", "#e9b56a", "#c98638", true) + lg("sleeve", "#ff7a2e", "#e9480c", true);
    var grill = function (w, h) { var g = ""; for (var i = 0; i < 4; i++) g += '<path d="M' + (12 + i * w / 4) + ' 8 l-10 ' + (h - 16) + '" stroke="#8f4d1c" stroke-width="5" stroke-linecap="round" opacity=".5"/>'; return g; };
    // branded paper sleeve with a zigzag top edge
    var sleeve = function (w, y, h) {
      var d = "M0 " + (y + 4);
      for (var x = 0; x < w; x += 8) d += " L" + (x + 4) + " " + y + " L" + Math.min(x + 8, w) + " " + (y + 4);
      d += " V" + (h - 16) + " Q" + w + " " + h + " " + (w - 16) + " " + h + " H16 Q0 " + h + " 0 " + (h - 16) + "Z";
      return '<path d="' + d + '" fill="url(#sleeve)"/><rect x="0" y="' + (y + 12) + '" width="' + w + '" height="5" fill="#fff" opacity=".85"/><rect x="0" y="' + (y + 21) + '" width="' + w + '" height="2" fill="#fff" opacity=".6"/><circle cx="' + w / 2 + '" cy="' + (y + 36) + '" r="9" fill="#fff"/><text x="' + w / 2 + '" y="' + (y + 40) + '" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="11" fill="#e9480c">M</text>';
    };
    var o = shadow(180, 74);
    o += '<g transform="translate(94 34) rotate(11)"><rect width="78" height="112" rx="16" fill="url(#tor2)"/>' + grill(78, 60) + '<rect x="8" y="6" width="34" height="5" rx="2.5" fill="#fff" opacity=".3"/>' + sleeve(78, 58, 112) + "</g>";
    o += '<g transform="translate(30 50) rotate(-8)"><rect width="92" height="124" rx="18" fill="url(#tor)"/>';
    o += '<rect x="7" y="7" width="78" height="52" rx="12" fill="url(#face)"/>';
    for (var f = 0; f < 8; f++) { var fx = 12 + r() * 60, fy = 12 + r() * 36; o += '<rect x="' + fx + '" y="' + fy + '" width="18" height="6" rx="2" fill="#ffc93c" stroke="#e5a020" stroke-width="1" transform="rotate(' + Math.round(r() * 70 - 35) + " " + fx + " " + fy + ')"/>'; }
    o += chunks(r, t, 6, 46, 32, 62, 30);
    o += '<path d="M7 50 q8 10 16 0 q8 12 16 0 q8 9 16 0 q8 11 16 0 q7 8 14 0 V60 H7Z" fill="#ffd54a"/>';
    o += sleeve(92, 64, 124) + "</g>";
    return wrap(defs, o);
  }

  // ── Pasticcio (baked pasta dish) ──
  function pasticcio(name) {
    var t = tone(name), r = rng("pc" + name);
    var defs = rg("crust", "#f8cd63", "#d98a2c") + lg("dish", "#fbf7f1", "#e2d7c8", true);
    var o = shadow(172, 84);
    o += '<ellipse cx="18" cy="112" rx="12" ry="8" fill="#e5dacb"/><ellipse cx="182" cy="112" rx="12" ry="8" fill="#e5dacb"/>';
    o += '<ellipse cx="100" cy="124" rx="84" ry="46" fill="#d6c9b7"/><ellipse cx="100" cy="112" rx="84" ry="46" fill="url(#dish)"/>';
    o += '<ellipse cx="100" cy="110" rx="70" ry="35" fill="url(#crust)"/>';
    for (var i = 0; i < 16; i++) { var a = r() * Math.PI * 2, d = Math.sqrt(r()); o += '<ellipse cx="' + (100 + Math.cos(a) * d * 58) + '" cy="' + (110 + Math.sin(a) * d * 27) + '" rx="' + (4 + r() * 6) + '" ry="' + (2.5 + r() * 3) + '" fill="#b8621d" opacity=".55"/>'; }
    for (var j = 0; j < 4; j++) { var x = 58 + r() * 84; o += '<path d="M' + x + ' 92 q6 -6 12 0" stroke="#fff6cf" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>'; }
    for (var g = 0; g < 10; g++) { var gx = 50 + r() * 100, gy = 96 + r() * 28; o += '<circle cx="' + gx + '" cy="' + gy + '" r="1.6" fill="#3f8f3a"/>'; }
    o += '<g transform="translate(0 -6)">' + chunks(r, t, 3, 100, 112, 70, 16) + "</g>";
    for (var s = 0; s < 3; s++) o += '<path d="M' + (78 + s * 20) + ' 64 q-6 -10 0 -20 q6 -10 0 -20" stroke="#d9c4a8" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>';
    return wrap(defs, o);
  }

  // ── Twister wrap ──
  function twister(name) {
    var t = tone(name), r = rng("w" + name);
    var defs = lg("tw", "#f8e2b2", "#e2b46c", true);
    function half(tx, ty, rot, id) {
      var g = '<g transform="translate(' + tx + " " + ty + ") rotate(" + rot + ')"><rect width="118" height="46" rx="23" fill="url(#tw)"/>';
      for (var i = 0; i < 6; i++) g += '<ellipse cx="' + (14 + r() * 80) + '" cy="' + (8 + r() * 30) + '" rx="' + (5 + r() * 6) + '" ry="3" fill="#b9762f" opacity=".35"/>';
      g += '<rect x="10" y="6" width="70" height="5" rx="2.5" fill="#fff" opacity=".35"/>';
      g += '<ellipse cx="114" cy="23" rx="15" ry="23" fill="#f9ebcd"/><clipPath id="' + id + '"><ellipse cx="114" cy="23" rx="12" ry="19.5"/></clipPath><g clip-path="url(#' + id + ')"><rect x="100" y="0" width="30" height="46" fill="#fff6e4"/>';
      g += '<path d="M100 10 q7 -6 14 0 t14 0 V18 H100Z" fill="#5cb645"/><rect x="100" y="17" width="30" height="9" fill="' + t.a + '"/><rect x="100" y="25" width="30" height="5" fill="#e3432b"/><path d="M100 30 q7 5 14 0 t14 0 V36 H100Z" fill="#fff"/>';
      return g + "</g></g>";
    }
    return wrap(defs, shadow(176, 76) + half(28, 46, 14, "c1") + half(18, 104, -10, "c2"));
  }

  // ── Baguette sandwich ──
  function sandwich(name) {
    var t = tone(name), r = rng("s" + name);
    var defs = lg("bread", "#f3be67", "#cf8230", true);
    var o = shadow(172, 80) + '<g transform="rotate(-12 100 110)">';
    for (var f = 0; f < 6; f++) { var fx = 20 + f * 30 + r() * 10; o += '<rect x="' + fx + '" y="96" width="9" height="26" rx="2.5" fill="#ffc93c" stroke="#e5a020" transform="rotate(' + Math.round(r() * 50 - 25) + " " + fx + ' 110)"/>'; }
    o += '<path d="M14 118 Q14 140 40 140 H160 Q186 140 186 118 Z" fill="#d98b36"/>';
    o += lettuceWave(16, 184, 104, "#5cb645", 6);
    o += chunks(r, t, 9, 100, 112, 150, 6);
    o += '<path d="M12 110 C14 70 186 70 188 110 Z" fill="url(#bread)"/>';
    for (var s = 0; s < 5; s++) o += '<ellipse cx="' + (44 + s * 28) + '" cy="88" rx="11" ry="4" fill="#fbdc98" transform="rotate(-24 ' + (44 + s * 28) + ' 88)"/>';
    o += '<path d="M30 96 Q60 80 96 80" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".3"/>';
    return wrap(defs, o + "</g>");
  }

  // ── Full plate ──
  function plat(name) {
    var t = tone(name), r = rng("pl" + name);
    var defs = rg("plate", "#ffffff", "#ede6db");
    var o = shadow(180, 78) + '<circle cx="100" cy="100" r="84" fill="url(#plate)"/><circle cx="100" cy="100" r="66" fill="none" stroke="#e7dfd2" stroke-width="2"/>';
    for (var i = 0; i < 22; i++) { var a = r() * 6.28, d = Math.sqrt(r()) * 22; var x = 72 + Math.cos(a) * d, y = 76 + Math.sin(a) * d; o += '<ellipse cx="' + x + '" cy="' + y + '" rx="7" ry="5" fill="#fffaf0" stroke="#ece2cd"/>'; }
    for (var k = 0; k < 7; k++) o += '<circle cx="' + (62 + r() * 22) + '" cy="' + (66 + r() * 22) + '" r="1.5" fill="#d9a43a"/>';
    for (var f = 0; f < 8; f++) { var fx = 116 + f * 5, fy = 62 + (f % 3) * 4; o += '<rect x="' + fx + '" y="' + fy + '" width="9" height="34" rx="3" fill="#ffc93c" stroke="#e5a020" transform="rotate(' + (f * 8 - 28) + " " + (fx + 4) + " " + (fy + 17) + ')"/>'; }
    var greens = ["#4caf50", "#7cc35a", "#2f8f3c"];
    for (var l = 0; l < 9; l++) { var lx = 66 + r() * 30, ly = 118 + r() * 26; o += '<ellipse cx="' + lx + '" cy="' + ly + '" rx="11" ry="6" fill="' + greens[l % 3] + '" transform="rotate(' + Math.round(r() * 180) + " " + lx + " " + ly + ')"/>'; }
    o += '<circle cx="74" cy="132" r="6" fill="#e3432b"/><circle cx="90" cy="124" r="5" fill="#e3432b"/><circle cx="82" cy="140" r="6" fill="none" stroke="#b26bcf" stroke-width="2"/>';
    for (var m = 0; m < 6; m++) { var mx = 122 + (m % 3) * 12, my = 116 + Math.floor(m / 3) * 16; o += '<rect x="' + mx + '" y="' + my + '" width="26" height="11" rx="5" fill="' + (t.mix && m % 2 ? "#7a4026" : t.a) + '" transform="rotate(' + (m * 9 - 20) + " " + mx + " " + my + ')"/><path d="M' + (mx + 4) + " " + (my + 3) + " h14" + '" stroke="' + t.b + '" stroke-width="2" stroke-linecap="round" transform="rotate(' + (m * 9 - 20) + " " + mx + " " + my + ')"/>'; }
    return wrap(defs, o);
  }

  // ── Fried chicken (wings, nuggets, fillets) ──
  function fried(name) {
    var n = name.toLowerCase(), r = rng("f" + name);
    var defs = rg("glaze", "#ee9a45", "#a9461a") + rg("crisp", "#f6c15a", "#c27a26") + lg("cup", "#ffffff", "#e9e1d4", true);
    var o = shadow(178, 82);
    var wing = function (x, y, a) { return '<g transform="translate(' + x + " " + y + ") rotate(" + a + ')"><path d="M-26 0 C-26 -20 6 -22 22 -8 L30 -4 Q36 0 30 4 L22 8 C6 22 -26 20 -26 0Z" fill="url(#glaze)"/><path d="M-16 -8 Q-4 -15 10 -10" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".4"/><circle cx="-6" cy="4" r="1.6" fill="#fff1c9"/><circle cx="6" cy="-2" r="1.6" fill="#fff1c9"/><circle cx="-12" cy="-2" r="1.4" fill="#5cb645"/></g>'; };
    var nug = function (x, y, a) { return '<g transform="translate(' + x + " " + y + ") rotate(" + a + ')"><path d="M-16 -4 C-16 -16 4 -16 14 -10 C22 -4 18 12 6 13 C-8 15 -16 8 -16 -4Z" fill="url(#crisp)"/><circle cx="-6" cy="-4" r="2" fill="#ffe08a"/><circle cx="4" cy="4" r="2" fill="#d48a2e"/><circle cx="8" cy="-6" r="1.6" fill="#ffe08a"/></g>'; };
    var strip = function (x, y, a) { return '<g transform="translate(' + x + " " + y + ") rotate(" + a + ')"><rect x="-32" y="-10" width="64" height="20" rx="10" fill="url(#crisp)"/><path d="M-26 -4 h40 M-22 3 h36" stroke="#ffe08a" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 5"/></g>'; };
    if (/wings/.test(n)) o += wing(70, 130, 12) + wing(118, 136, -18) + wing(86, 96, -30) + wing(56, 92, 40);
    else if (/nuggets/.test(n)) [[60, 128], [94, 136], [74, 100], [108, 104], [52, 98], [88, 72]].forEach(function (p, i) { o += nug(p[0], p[1], i * 50); });
    else if (/fillet/.test(n)) o += strip(80, 136, -8) + strip(86, 108, 10) + strip(74, 82, -16);
    else o += wing(64, 132, 10) + strip(96, 104, -20) + nug(110, 138, 30) + nug(60, 96, 120) + wing(100, 74, -40);
    o += '<g transform="translate(152 124)"><ellipse cx="0" cy="16" rx="26" ry="9" fill="#d8cdbd"/><path d="M-26 0 L-22 16 Q0 26 22 16 L26 0Z" fill="url(#cup)"/><ellipse cx="0" cy="0" rx="26" ry="10" fill="#fff"/><ellipse cx="0" cy="1" rx="21" ry="7.5" fill="' + (r() > 0.5 ? "#e2532e" : "#fff0c2") + '"/><ellipse cx="-6" cy="-1" rx="6" ry="2" fill="#fff" opacity=".5"/></g>';
    return wrap(defs, o);
  }

  // ── Salad bowl ──
  function salad(name) {
    var n = name.toLowerCase(), r = rng("sa" + name);
    var defs = rg("bowl", "#ffffff", "#e7dfd2");
    var o = shadow(180, 80) + '<circle cx="100" cy="100" r="84" fill="url(#bowl)"/><circle cx="100" cy="100" r="72" fill="#f3ede3"/>';
    var greens = ["#3f9f45", "#6fc05a", "#2b8338", "#9fd46a", "#58b04a"];
    for (var i = 0; i < 26; i++) { var p = inDisc(r, 52); o += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + (12 + r() * 8) + '" ry="' + (7 + r() * 4) + '" fill="' + greens[i % 5] + '" transform="rotate(' + Math.round(r() * 180) + " " + p[0] + " " + p[1] + ')"/>'; }
    var T = function (fn, count) { for (var j = 0; j < count; j++) { var p = inDisc(r, 50); o += fn(p[0], p[1], r() * 360); } };
    var tomato = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="7" fill="#e3432b"/><circle cx="' + (x - 2) + '" cy="' + (y - 2) + '" r="2" fill="#ff9c86"/>'; };
    var cuc = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="7" fill="#cbe9a0" stroke="#3f8f3a" stroke-width="1.6"/>'; };
    var crouton = function (x, y, a) { return '<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="10" height="10" rx="2.5" fill="#e2a64e" transform="rotate(' + a + " " + x + " " + y + ')"/>'; };
    var parm = function (x, y, a) { return '<path d="M' + x + " " + y + " l10 -3 l-3 8z" + '" fill="#fff6d2" transform="rotate(' + a + " " + x + " " + y + ')"/>'; };
    var corn = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#ffd23f"/>'; };
    var bean = function (x, y, a) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="4" ry="2.6" fill="#8a2b2b" transform="rotate(' + a + " " + x + " " + y + ')"/>'; };
    var avo = function (x, y, a) { return '<path d="M' + (x - 10) + " " + y + " q10 -10 20 0 q-10 6 -20 0z" + '" fill="#b6d66a" stroke="#4d7a2a" stroke-width="1.4" transform="rotate(' + a + " " + x + " " + y + ')"/>'; };
    var egg = function (x, y) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="10" ry="8" fill="#fff"/><circle cx="' + x + '" cy="' + y + '" r="4.6" fill="#ffc22e"/>'; };
    var chick = function (x, y, a) { return '<rect x="' + (x - 9) + '" y="' + (y - 4) + '" width="18" height="8" rx="4" fill="#e0a046" transform="rotate(' + a + " " + x + " " + y + ')"/>'; };
    if (/césar/.test(n)) { T(chick, 7); T(crouton, 8); T(parm, 8); }
    else if (/mexicaine/.test(n)) { T(corn, 16); T(bean, 10); T(avo, 4); T(tomato, 3); }
    else if (/pêcheur/.test(n)) { T(function (x, y, a) { return shrimp(x, y, a, 0.85); }, 6); T(egg, 2); T(tomato, 3); }
    else { T(tomato, 6); T(cuc, 6); T(function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="6" fill="none" stroke="#b26bcf" stroke-width="1.8"/>'; }, 4); }
    return wrap(defs, o);
  }

  var BY_GROUP = [tacos, pasticcio, pizza, burger, twister, sandwich, plat, fried, salad];
  var cache = {};
  window.ART = {
    item: function (g, name) { var k = g + "|" + name; return cache[k] || (cache[k] = BY_GROUP[g](name)); },
    named: function (key) {
      return ({ burger: function () { return window.ART.item(3, "Double cheeseburger"); }, tacos: function () { return window.ART.item(0, "Mixte"); }, pizza: function () { return window.ART.item(2, "Pepperoni"); }, wings: function () { return window.ART.item(7, "Wings"); }, salade: function () { return window.ART.item(8, "Pêcheur"); } })[key]();
    },
  };
})();

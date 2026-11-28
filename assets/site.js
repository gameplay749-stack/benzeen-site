/* benzeen.app scripts: one file, so the Content-Security-Policy can allow scripts from this site only.
   Each part does nothing on pages without its elements. */

/* Google Analytics (GA4). The loader is in each page's head; this sets it up without an inline script.
   Visitors in the EEA, the UK and Switzerland start with analytics and ad storage denied, as Google's
   consent mode expects; everyone else gets measurement. IP addresses aren't stored by GA4. */
(function () {
  var tag = document.querySelector('script[src^="https://www.googletagmanager.com/gtag/js"]');
  if (!tag) return;
  var id = tag.src.split("id=")[1];
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  var eea = ["AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IS","IE","IT","LV","LI","LT","LU","MT","NL","NO","PL","PT","RO","SK","SI","ES","SE","GB","CH"];
  gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied", region: eea });
  gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "granted" });
  gtag("js", new Date());
  gtag("config", id);
  /* Store clicks as a named event (mark app_store_click as a key event in GA4); beacon so it survives leaving the page. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="apps.apple.com"], a[href*="play.google.com"]');
    if (!a) return;
    gtag("event", "app_store_click", {
      store: a.href.indexOf("apple.com") > -1 ? "app_store" : "google_play",
      page_lang: document.documentElement.lang || "",
      link_url: a.href,
      transport_type: "beacon"
    });
  });
})();

/* Gentle scroll-in for sections. */
(function () {
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var els = document.querySelectorAll(".band h2, .steps li, .feat, .shots img, .uae li, .privacy-in, .faq details, .end-in > *, .doc section");
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  els.forEach(function (el) {
    if (el.getBoundingClientRect().top < window.innerHeight) return;  // already on screen: leave it be
    var i = Array.prototype.indexOf.call(el.parentNode.children, el);
    el.style.setProperty("--i", Math.min(i, 6));
    el.classList.add("reveal");
    el.addEventListener("transitionend", function done() {
      el.classList.remove("reveal", "in");
      el.style.removeProperty("--i");
      el.removeEventListener("transitionend", done);
    });
    io.observe(el);
  });
})();

/* Fuel guide: how many litres the amount buys. */
(function () {
  var amount = document.getElementById("amount"), grade = document.getElementById("grade"), out = document.getElementById("litres");
  if (!amount || !grade || !out) return;
  amount.form.addEventListener("submit", function (e) { e.preventDefault(); });
  function update() {
    var aed = parseFloat(String(amount.value).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(",", "."));
    var price = parseFloat(grade.value);
    out.textContent = aed > 0 && price > 0 ? (aed / price).toFixed(2) : "–";
  }
  amount.addEventListener("input", update);
  grade.addEventListener("change", update);
  update();
})();

/* Charts (tools/site/charts.py): hover, tap and keyboard tooltips. They only repeat what the tables show. */
(function () {
  var hiders = [];
  function fill(tip, title, rows) {
    tip.textContent = "";
    var t = document.createElement("div");
    t.className = "tip-t";
    t.textContent = title;
    tip.appendChild(t);
    rows.forEach(function (r) {
      var row = document.createElement("div"), v = document.createElement("b"), n = document.createElement("span");
      row.className = "tip-r";
      if (r.k) { var key = document.createElement("i"); key.className = "key-line " + r.k; row.appendChild(key); }
      v.textContent = r.v;
      n.textContent = r.n;
      row.appendChild(v);
      row.appendChild(n);
      tip.appendChild(row);
    });
    tip.hidden = false;
  }

  document.querySelectorAll(".lc").forEach(function (lc) {
    var fig = lc.parentNode, data = JSON.parse(fig.querySelector("script[type='application/json']").textContent);
    var plot = lc.querySelector(".lc-plot"), cross = plot.querySelector(".lc-cross"), tip = plot.querySelector(".chart-tip");
    var dots = plot.querySelectorAll(".lc-dot[hidden]"), last = data.x.length - 1, cur = -1;
    function show(i) {
      cur = i;
      cross.style.left = data.x[i] + "%";
      cross.hidden = false;
      data.s.forEach(function (s, j) {
        dots[j].style.left = data.x[i] + "%";
        dots[j].style.top = s.y[i] + "px";
        dots[j].hidden = false;
      });
      fill(tip, data.t[i], data.s.map(function (s) { return { k: s.k, v: s.v[i], n: s.n }; }));
      var w = plot.clientWidth, px = data.x[i] / 100 * w, tw = tip.offsetWidth, left = px + 14;
      if (left + tw > w) left = px - 14 - tw;
      if (left < 0) left = Math.max(0, Math.min(w - tw, px - tw / 2));
      tip.style.left = left + "px";
    }
    function hide() {
      cur = -1;
      cross.hidden = tip.hidden = true;
      dots.forEach(function (d) { d.hidden = true; });
    }
    function nearest(clientX) {
      var r = plot.getBoundingClientRect(), x = (clientX - r.left) / r.width * 100, best = 0;
      data.x.forEach(function (v, i) { if (Math.abs(v - x) < Math.abs(data.x[best] - x)) best = i; });
      return best;
    }
    plot.addEventListener("pointermove", function (e) { show(nearest(e.clientX)); });
    plot.addEventListener("pointerdown", function (e) { show(nearest(e.clientX)); });
    plot.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && document.activeElement !== plot) hide(); });
    plot.addEventListener("focus", function () { show(cur < 0 ? last : cur); });
    plot.addEventListener("blur", hide);
    plot.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { hide(); return; }
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      var from = cur < 0 ? last : cur, dir = e.key === "ArrowRight" ? 1 : -1, best = -1;
      data.x.forEach(function (v, i) {
        var d = (v - data.x[from]) * dir;
        if (d > 0 && (best < 0 || d < (data.x[best] - data.x[from]) * dir)) best = i;
      });
      if (best >= 0) show(best);
    });
    hiders.push([fig, hide]);
  });

  document.querySelectorAll(".tl-wrap").forEach(function (fig) {
    var tl = fig.querySelector(".tl"), tip = fig.querySelector(".chart-tip"), on = null;
    var bars = Array.prototype.slice.call(fig.querySelectorAll(".tl-bar"));
    function segs(bar) { return Array.prototype.slice.call(bar.querySelectorAll(".tl-seg")); }
    function show(seg) {
      if (on) on.classList.remove("on");
      on = seg;
      seg.classList.add("on");
      fill(tip, seg.parentNode.getAttribute("data-name"), [{ v: seg.getAttribute("data-v"), n: seg.getAttribute("data-d") }]);
      var fr = fig.getBoundingClientRect(), sr = seg.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      var left = Math.max(0, Math.min(fr.width - tw, sr.left - fr.left + sr.width / 2 - tw / 2));
      var top = sr.top - fr.top - th - 8;
      if (top < 0) top = sr.bottom - fr.top + 8;
      tip.style.left = left + "px";
      tip.style.top = top + "px";
    }
    function hide() {
      if (on) on.classList.remove("on");
      on = null;
      tip.hidden = true;
    }
    tl.addEventListener("pointerover", function (e) { var s = e.target.closest(".tl-seg"); if (s) show(s); });
    tl.addEventListener("pointerdown", function (e) { var s = e.target.closest(".tl-seg"); if (s) show(s); });
    tl.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && document.activeElement !== tl) hide(); });
    tl.addEventListener("focus", function () { show(on || segs(bars[0])[0]); });
    tl.addEventListener("blur", hide);
    tl.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { hide(); return; }
      if (!on) return;
      var bar = on.parentNode, list = segs(bar), i = list.indexOf(on), next = null;
      if (e.key === "ArrowRight") next = list[i + 1];
      else if (e.key === "ArrowLeft") next = list[i - 1];
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        var nb = bars[bars.indexOf(bar) + (e.key === "ArrowDown" ? 1 : -1)];
        if (nb) {
          var r = on.getBoundingClientRect(), mid = r.left + r.width / 2;
          next = segs(nb).filter(function (s) { var q = s.getBoundingClientRect(); return q.left <= mid && q.right >= mid; })[0] || segs(nb)[0];
        }
      } else return;
      e.preventDefault();
      if (next) show(next);
    });
    hiders.push([fig, hide]);
  });

  document.addEventListener("pointerdown", function (e) {
    hiders.forEach(function (h) { if (!h[0].contains(e.target)) h[1](); });
  });
})();

/* Guides: ask Google AdSense to fill each ad unit (its loader is in the page head). One push per unit. */
(function () {
  var units = document.querySelectorAll("ins.adsbygoogle");
  if (!units.length) return;
  window.adsbygoogle = window.adsbygoogle || [];
  units.forEach(function () { window.adsbygoogle.push({}); });
})();

/* Salik cost guide: what Salik costs a month and a year. Rates come from the form's data attributes. */
(function () {
  var form = document.getElementById("salik-calc");
  if (!form) return;
  var peak = parseFloat(form.getAttribute("data-peak")), off = parseFloat(form.getAttribute("data-off"));
  var month = document.getElementById("sc-month"), year = document.getElementById("sc-year");
  var ar = document.documentElement.lang === "ar";
  function num(id) {
    var v = String(document.getElementById(id).value).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); });
    var n = parseFloat(v);
    return n > 0 ? n : 0;
  }
  function fmt(n) { return Math.round(n).toLocaleString(ar ? "ar-AE-u-nu-latn" : "en-GB"); }
  function update() {
    var days = Math.min(num("sc-days"), 31);
    var m = (num("sc-peak") * peak + num("sc-off") * off) * days + num("sc-sun") * off * 52 / 12;
    month.textContent = fmt(m);
    year.textContent = fmt(m * 12);
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  form.addEventListener("input", update);
  update();
})();

/* Insurance guide: the legal price range for a 13-month policy (CBUAE tariffs, from the form's data). */
(function () {
  var form = document.getElementById("ins-calc");
  if (!form) return;
  var tpl = form.getAttribute("data-tpl").split(";").map(function (r) { return r.split(",").map(Number); });
  var type = document.getElementById("ic-type"), cyl = document.getElementById("ic-cyl"), value = document.getElementById("ic-value");
  var comp = document.getElementById("ic-comp"), third = document.getElementById("ic-tpl");
  var ar = document.documentElement.lang === "ar";
  function fmt(n) { return Math.round(n).toLocaleString(ar ? "ar-AE-u-nu-latn" : "en-GB"); }
  function update() {
    var opt = type.options[type.selectedIndex], min = parseFloat(opt.getAttribute("data-min")), rate = parseFloat(opt.getAttribute("data-rate"));
    var v = parseFloat(String(value.value).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }));
    var max = v > 0 ? Math.max(min, v * rate) : min;
    comp.textContent = max > min ? fmt(min) + "–" + fmt(max) : fmt(min);
    var row = tpl[parseInt(cyl.value, 10)], off = type.value === "4x4" ? 2 : 0;
    third.textContent = fmt(row[off]) + "–" + fmt(row[off + 1]);
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  update();
})();

/* Trip fuel cost guide: litres and dirhams for a drive at this month's price. */
(function () {
  var form = document.getElementById("trip-calc");
  if (!form) return;
  var ar = document.documentElement.lang === "ar";
  function num(id) {
    var n = parseFloat(String(document.getElementById(id).value).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(",", "."));
    return n > 0 ? n : 0;
  }
  function fmt(n, d) { return n.toLocaleString(ar ? "ar-AE-u-nu-latn" : "en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function update() {
    var km = num("tc-km") * (document.getElementById("tc-return").checked ? 2 : 1), kml = num("tc-kml"), price = num("tc-grade");
    var litres = kml > 0 ? km / kml : 0;
    document.getElementById("tc-l").textContent = kml > 0 ? fmt(litres, 1) : "–";
    document.getElementById("tc-aed").textContent = kml > 0 ? fmt(litres * price, 2) : "–";
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  update();
})();

/* Petrol vs diesel vs hybrid guide: monthly and yearly fuel cost for three cars at this month's prices. */
(function () {
  var form = document.getElementById("pdh-calc");
  if (!form) return;
  var ar = document.documentElement.lang === "ar", diesel = parseFloat(form.getAttribute("data-diesel"));
  function num(id) {
    var n = parseFloat(String(document.getElementById(id).value).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(",", "."));
    return n > 0 ? n : 0;
  }
  function fmt(n) { return Math.round(n).toLocaleString(ar ? "ar-AE-u-nu-latn" : "en-GB"); }
  function put(key, kml, price, km) {
    var month = kml > 0 ? km / kml * price : 0;
    document.getElementById("pdh-" + key + "-m").textContent = kml > 0 ? fmt(month) : "–";
    document.getElementById("pdh-" + key + "-y").textContent = kml > 0 ? fmt(month * 12) : "–";
  }
  function update() {
    var km = num("pdh-km"), petrol = num("pdh-grade");
    put("p", num("pdh-p"), petrol, km);
    put("d", num("pdh-d"), diesel, km);
    put("h", num("pdh-h"), petrol, km);
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  update();
})();

// EV charging cost calculator (ev-charging-cost-uae): kWh = km × kWh/100 km ÷ 100, cost = kWh × AED/kWh (rates in data-*).
(function () {
  var form = document.getElementById("ev-calc");
  if (!form) return;
  var ar = document.documentElement.lang === "ar";
  function num(id) {
    var n = parseFloat(String(document.getElementById(id).value).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(",", "."));
    return n > 0 ? n : 0;
  }
  function fmt(n) { return Math.round(n).toLocaleString(ar ? "ar-AE-u-nu-latn" : "en-GB"); }
  function put(key, month, ok) {
    document.getElementById("ev-" + key + "-m").textContent = ok ? fmt(month) : "–";
    document.getElementById("ev-" + key + "-y").textContent = ok ? fmt(month * 12) : "–";
  }
  function update() {
    var km = num("ev-km"), kwh = km * num("ev-kwh") / 100, kml = num("ev-kml");
    ["h1", "h4", "ac", "dc"].forEach(function (k) {
      put(k, kwh * parseFloat(form.getAttribute("data-" + k)), num("ev-kwh") > 0);
    });
    put("p", kml > 0 ? km / kml * num("ev-grade") : 0, kml > 0);
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  update();
})();

// Fine discount calculator (fine-discount-calculator): 35% within 60 days of the violation, 25% up to a year (data-hi, data-lo).
(function () {
  var form = document.getElementById("fd-calc");
  if (!form) return;
  var ar = document.documentElement.lang === "ar", loc = ar ? "ar-AE-u-nu-latn" : "en-GB";
  var hi = parseFloat(form.getAttribute("data-hi")), lo = parseFloat(form.getAttribute("data-lo"));
  var em = document.getElementById("fd-em"), date = document.getElementById("fd-date"), serious = document.getElementById("fd-serious");
  var DAY = 86400000;
  function midnight(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  if (!date.value) {
    var start = midnight(new Date());
    start.setDate(start.getDate() - parseInt(date.getAttribute("data-days-ago") || "0", 10));
    date.value = start.getFullYear() + "-" + String(start.getMonth() + 1).padStart(2, "0") + "-" + String(start.getDate()).padStart(2, "0");
  }
  function num(id) {
    var n = parseFloat(String(document.getElementById(id).value).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(",", "."));
    return n > 0 ? n : 0;
  }
  function fmt(n) { return Math.round(n).toLocaleString(loc); }
  function day(d) { return d.toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" }); }
  function update() {
    var aed = num("fd-aed"), today = midnight(new Date()), p = String(date.value).split("-");
    var v = p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : today;
    if (isNaN(v) || v > today) v = today;
    var end35 = new Date(v.getTime()); end35.setDate(end35.getDate() + 60);
    var end25 = new Date(v.getTime()); end25.setFullYear(end25.getFullYear() + 1);
    var rate = 0, when;
    if (em.value === "other") {
      when = ar ? "لا خصم دائم مؤكد في هذه الإمارات. تحقّق من تطبيق الشرطة، فقد تكون هناك حملة خصم." : "No standing discount we could confirm here. Check your police app in case a discount campaign is on.";
    } else if (serious.checked) {
      when = ar ? "المخالفات الجسيمة لا تحصل على خصم." : "Serious violations get no discount.";
    } else if (today <= end35) {
      rate = hi;
      var left = Math.round((end35 - today) / DAY);
      when = ar ? "خصم 35% حتى " + day(end35) + " (بقي " + fmt(left) + " يومًا)، ثم 25% حتى " + day(end25) + "."
                : "35% off until " + day(end35) + " (" + fmt(left) + (left === 1 ? " day" : " days") + " left), then 25% off until " + day(end25) + ".";
    } else if (today < end25) {
      rate = lo;
      when = ar ? "انتهى خصم 35% في " + day(end35) + ". خصم 25% حتى " + day(end25) + "."
                : "The 35% ended on " + day(end35) + ". 25% off until " + day(end25) + ".";
    } else {
      when = ar ? "مرّت سنة على المخالفة، فلا خصم عليها." : "It's been more than a year, so there's no discount left.";
    }
    document.getElementById("fd-pay").textContent = fmt(aed * (1 - rate));
    document.getElementById("fd-save").textContent = rate > 0
      ? (ar ? "توفّر " + fmt(aed * rate) + " درهم" : "you save AED " + fmt(aed * rate))
      : (ar ? "دون خصم" : "no discount");
    document.getElementById("fd-when").textContent = when;
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  update();
})();

/* App Store campaign tags (added 28 Nov 2026). Every App Store link gets ct=<page>, so App Store Connect
   (Analytics > Acquisition > Campaigns) shows which page each install came from. Apple only counts the
   campaign when pt (the provider token from App Store Connect's campaign link generator) is set. */
var BZ_STORE = { pt: "129521830", appUrl: "https://apps.apple.com/ae/app/benzeen-uae-fuel-car-costs/id6816716627" };
function bzPageKey() {
  var p = location.pathname.replace(/\.html$/, "").replace(/^\/+|\/+$/g, "");
  var ar = p === "ar" || p.indexOf("ar/") === 0;
  p = p.replace(/^ar\/?/, "") || "home";
  return { slug: p, ar: ar, ct: "web-" + (p + (ar ? "-ar" : "")).slice(0, 32) };
}
function bzStoreLink(href, ct) {
  try {
    var u = new URL(href);
    u.searchParams.set("ct", ct.slice(0, 40));
    u.searchParams.set("mt", "8");
    if (BZ_STORE.pt) u.searchParams.set("pt", BZ_STORE.pt);
    return u.toString();
  } catch (e) { return href; }
}
(function () {
  var key = bzPageKey();
  document.querySelectorAll('a[href*="apps.apple.com"]').forEach(function (a) { a.href = bzStoreLink(a.href, key.ct); });
})();

/* Sticky "Get the app" bar on guide pages, with a line that fits the topic. Hidden on Android (iPhone app
   only for now), while the page's own App Store badge is on screen, and for 14 days after it's closed. */
(function () {
  var badge = document.querySelector(".cta-store");
  if (!badge || /Android/i.test(navigator.userAgent)) return;
  var STORE_KEY = "bz-appbar-closed";
  try { var t = +localStorage.getItem(STORE_KEY); if (t && Date.now() - t < 14 * 864e5) return; } catch (e) {}
  var key = bzPageKey(), ar = key.ar;
  var lines = {
    fuel: ["Log fill-ups and see what your car really costs.", "سجّل تعبئات الوقود واعرف كم تكلّفك سيارتك فعلًا."],
    toll: ["Counts your Salik and Darb tolls automatically.", "يحسب رسوم سالك ودرب تلقائيًا."],
    fines: ["Keep your fines and car costs in one place.", "احفظ مخالفاتك وتكاليف سيارتك في مكان واحد."],
    any: ["Every dirham your car costs, in one free app.", "كل درهم تنفقه على سيارتك، في تطبيق مجاني واحد."]
  };
  var topic = { "uae-fuel-prices": "fuel", "fuel-cost-per-trip": "fuel", "petrol-vs-diesel-vs-hybrid-uae": "fuel",
    "ev-charging-cost-uae": "fuel", "salik-darb-toll-rates": "toll", "salik-monthly-cost": "toll",
    "salik-top-up-and-fines": "toll", "uae-traffic-fines": "fines", "dubai-parking-fines": "fines",
    "fog-rain-driving-fines": "fines" }[key.slug] || "any";
  var bar = document.createElement("aside");
  bar.className = "appbar";
  bar.setAttribute("aria-label", ar ? "تطبيق Benzeen" : "Benzeen app");
  var icon = document.createElement("img");
  icon.src = "/assets/icon-192.png"; icon.alt = ""; icon.width = 40; icon.height = 40;
  var text = document.createElement("p");
  var strong = document.createElement("strong"); strong.textContent = "Benzeen_"; strong.dir = "ltr";
  text.appendChild(strong); text.appendChild(document.createTextNode(" " + lines[topic][ar ? 1 : 0]));
  var go = document.createElement("a");
  go.className = "btn appbar-go"; go.rel = "noopener";
  go.href = bzStoreLink(BZ_STORE.appUrl, key.ct + "-bar");
  go.textContent = ar ? "حمّل التطبيق" : "Get the app";
  var close = document.createElement("button");
  close.type = "button"; close.className = "appbar-x"; close.textContent = "×";
  close.setAttribute("aria-label", ar ? "إغلاق" : "Close");
  close.addEventListener("click", function () {
    bar.remove(); document.body.classList.remove("has-appbar");
    try { localStorage.setItem(STORE_KEY, String(Date.now())); } catch (e) {}
  });
  bar.appendChild(icon); bar.appendChild(text); bar.appendChild(go); bar.appendChild(close);
  document.body.appendChild(bar);
  var shown = false, badgeVisible = false, scrolledEnough = false;
  function sync() {
    var want = scrolledEnough && !badgeVisible;
    if (want !== shown) { shown = want; bar.classList.toggle("on", want); document.body.classList.toggle("has-appbar", want); }
  }
  addEventListener("scroll", function () { scrolledEnough = scrollY > innerHeight * 0.6; sync(); }, { passive: true });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { badgeVisible = es[0].isIntersecting; sync(); }).observe(badge);
  }
})();

/* Cloudflare Web Analytics: cookieless page-view counts, so visits are counted even where GA4 consent is off. */
(function () {
  if (location.hostname !== "benzeen.app") return;
  var s = document.createElement("script");
  s.defer = true;
  s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.setAttribute("data-cf-beacon", '{"token": "c1a7558319a34aa8a10c83985b393bec"}');
  document.head.appendChild(s);
})();

/* Microsoft Clarity (heatmaps and session recordings), once its project id is filled in. Visitors whose
   time zone is in Europe get Clarity's no-cookie mode, matching how GA4 treats the EEA, UK and Switzerland. */
(function () {
  var CLARITY_ID = "zkr22urf1b";
  if (!CLARITY_ID || location.hostname !== "benzeen.app") return;
  window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
  var tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  if (/^Europe\/|^Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)/.test(tz)) {
    window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "denied" });
  }
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.clarity.ms/tag/" + CLARITY_ID;
  document.head.appendChild(s);
})();

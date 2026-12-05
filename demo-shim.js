/* Read-only demo: answers API calls from recorded test data (window.__DEMO__),
   so the app runs on static hosting with no backend. Anything that would
   change data is politely refused. */
(function () {
  var D = window.__DEMO__ || {};
  var FIX = D.fixtures || {};
  var API = D.apiPrefix || "/api";
  var realFetch = window.fetch.bind(window);
  if (D.localStorage) {
    try { Object.keys(D.localStorage).forEach(function (k) { if (!localStorage.getItem(k)) localStorage.setItem(k, D.localStorage[k]); }); } catch (e) {}
  }
  function norm(u) {
    var q = [];
    u.searchParams.forEach(function (v, k) { q.push([k, v]); });
    q.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0; });
    var s = q.map(function (p) { return encodeURIComponent(p[0]) + "=" + encodeURIComponent(p[1]).replace(/%20/g, "+"); }).join("&");
    return u.pathname + (s ? "?" + s : "");
  }
  function json(status, body) {
    return Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), {
      status: status, headers: { "Content-Type": "application/json" } }));
  }
  var READ_ONLY = "This is a read-only demo with test data. Changes are switched off.";
  window.fetch = function (input, init) {
    var url = new URL(typeof input === "string" ? input : input.url, location.href);
    var i = url.pathname.indexOf(API + "/");
    if (i < 0) return realFetch(input, init);
    var path = url.pathname.slice(i);
    url = new URL(path + url.search, location.origin);
    var method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
    var k = norm(url);
    if (method === "GET") {
      if (k in FIX) return json(200, FIX[k]);
      var bare = url.pathname;
      if (bare in FIX) return json(200, FIX[bare]);
      var hit = Object.keys(FIX).find(function (f) { return f.split("?")[0] === bare; });
      if (hit) return json(200, FIX[hit]);
      console.warn("[demo] no data for", k);
      return json(404, { detail: "Not part of this demo.", message: "Not part of this demo." });
    }
    if (D.allowPost && D.allowPost[k] !== undefined) return json(200, D.allowPost[k]);
    if (/\/auth\/logout$/.test(url.pathname)) return json(204);
    return json(403, { detail: READ_ONLY, message: READ_ONLY });
  };
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("div");
    b.textContent = (D.bannerText || "Demo · read-only · test data");
    b.setAttribute("role", "status");
    b.style.cssText = "position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:2147483647;" +
      "font:600 12px/1 system-ui,sans-serif;padding:8px 14px;border-radius:999px;color:#fff;" +
      "background:" + (D.bannerColor || "#334155") + ";box-shadow:0 6px 20px rgba(0,0,0,.25);pointer-events:none;opacity:.92";
    document.body.appendChild(b);
  });
})();

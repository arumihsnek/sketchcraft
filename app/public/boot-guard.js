// If the interface's script cannot start (older web views parse errors, #665), the window would stay empty: black in a
// dark system. This plain, old-syntax script (so it runs anywhere) shows what happened instead. Text only: it can't be
// translated before the app's own script loads, and nothing here is built from page or error markup.
(function () {
  var GRACE_MS = 4000; // an error early in loading is not yet a failure: the app may still mount
  var GIVE_UP_MS = 20000; // nothing has appeared by then
  var RECHECK_MS = 1000; // a slow start can still mount after the notice: then take it away
  var shown = false;
  var firstError = "";

  function mounted() {
    var root = document.getElementById("root");
    return !!root && root.childElementCount > 0;
  }

  function line(parent, tag, text, cls) {
    var el = document.createElement(tag);
    el.textContent = text;
    if (cls) el.className = cls;
    parent.appendChild(el);
  }

  function show() {
    if (shown || mounted()) return;
    shown = true;
    var box = document.createElement("div");
    box.className = "boot-failed";
    box.setAttribute("role", "alert");
    line(box, "h1", "SketchCraft could not start");
    line(box, "p", "This computer's web view may be too old to run it. On a Mac that means macOS 10.15 (Catalina) with Safari older than 15; updating Safari in System Preferences > Software Update can fix it.");
    var gl2 = typeof window.WebGL2RenderingContext !== "undefined";
    if (!gl2) line(box, "p", "This web view has no WebGL 2, which the 3D view needs.");
    line(box, "p", "If you report this, include the lines below.");
    line(box, "pre", [firstError || "(no error was reported)", navigator.userAgent].join("\n"));
    document.body.appendChild(box);
    var recheck = setInterval(function () {
      if (!mounted()) return;
      clearInterval(recheck);
      if (box.parentNode) box.parentNode.removeChild(box);
    }, RECHECK_MS);
  }

  window.addEventListener(
    "error",
    function (e) {
      if (mounted()) return;
      if (!firstError) firstError = String((e && e.message) || "error") + (e && e.filename ? " (" + e.filename + ":" + e.lineno + ")" : "");
      setTimeout(show, GRACE_MS);
    },
    true
  );
  setTimeout(show, GIVE_UP_MS);
})();

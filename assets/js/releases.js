// The BurrTools releases on GitHub, and which of their files is for the
// visitor's computer. Used by the homepage and by download/.
window.BurrReleases = (function () {
  "use strict";

  var API = "https://api.github.com/repos/burr-tools/burr-tools/releases";
  var CACHE = "burrtools-releases", CACHE_MS = 10 * 60 * 1000;
  var SYSTEMS = { windows: "Windows", macos: "macOS", linux: "Linux" };

  // ---------- the visitor's computer ----------

  // One of SYSTEMS, "mobile", or null for anything else.
  // An iPad says it is a Mac, but no Mac has a touch screen.
  function detectSystem() {
    var ua = navigator.userAgent;
    if (/iPhone|iPad|iPod|Android/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "mobile";
    if (/Windows/.test(ua)) return "windows";
    if (/Macintosh/.test(ua)) return "macos";
    if (/Linux|X11|CrOS/.test(ua)) return "linux";
    return null;
  }

  // "arm", "x86" or null for unknown. Only Chromium browsers tell; every
  // browser on a Mac claims an Intel one in its user agent, so that says nothing.
  function detectCpu() {
    if (/Linux (aarch64|arm)/.test(navigator.userAgent)) return Promise.resolve("arm");
    var data = navigator.userAgentData;
    if (!data || !data.getHighEntropyValues) return Promise.resolve(null);
    return data.getHighEntropyValues(["architecture"]).then(
      function (v) { return v.architecture || null; },
      function () { return null; });
  }

  // ---------- the releases ----------

  function getJson(url) {
    return fetch(url, { headers: { Accept: "application/vnd.github+json" } }).then(function (r) {
      if (!r.ok) throw new Error(url + ": " + r.status);
      return r.json();
    });
  }

  // { latest: a release, all: every release, newest first }
  // GitHub answers 60 requests an hour for one address, so an answer is kept
  // for ten minutes, and longer if GitHub does not give a new one.
  function load() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(CACHE)); } catch (e) { /* none, or not allowed */ }
    var answer = saved && Date.now() - saved.time < CACHE_MS ? Promise.resolve(saved) :
      Promise.all([getJson(API + "?per_page=100"), getJson(API + "/latest")]).then(function (r) {
        var fresh = { time: Date.now(), latest: r[1].tag_name, releases: r[0].filter(function (x) { return !x.draft; }) };
        try { localStorage.setItem(CACHE, JSON.stringify(fresh)); } catch (e) { /* works without */ }
        return fresh;
      }).catch(function (error) {
        if (saved) return saved;
        throw error;
      });
    return answer.then(function (a) {
      return { all: a.releases, latest: a.releases.filter(function (r) { return r.tag_name === a.latest; })[0] };
    });
  }

  // What a release file is, from its name. main: the one to install.
  function classify(asset) {
    var n = asset.name;
    if (/^burrTxt2?(-.*macos.*)?$/.test(n)) return { system: "macos", what: "command-line solver" };
    if (/\.dmg$/.test(n)) return { system: "macos", main: true };
    if (/-app\.zip$/.test(n)) return { system: "macos", what: "the app without the examples" };
    if (/BigSur/.test(n)) return { system: "macos", main: true };
    if (/linux/i.test(n)) return { system: "linux", main: true };
    if (/windows|Win10/i.test(n)) return { system: "windows", main: true };
    return {};
  }

  // Files whose names do not say: the macOS ones are Apple Silicon, except the 2020 build.
  function runsOn(asset, system, cpu) {
    var n = asset.name;
    if (!cpu || /universal/i.test(n) || system === "windows") return true;   // Windows on ARM runs x86-64
    var fileCpu = /arm64|aarch64/i.test(n) ? "arm" : /x86_64|BigSur/i.test(n) ? "x86"
      : system === "macos" ? "arm" : "x86";
    return fileCpu === cpu;
  }

  function mainFiles(release, system) {
    return release.assets.filter(function (a) {
      var c = classify(a);
      return c.main && c.system === system;
    });
  }

  // The latest release with a file for this system: a new release has no files
  // for a few minutes, and may lack a system's. file is undefined if none of
  // that release's runs on this cpu; the answer is null if no release has any.
  function pick(releases, system, cpu) {
    var release = [releases.latest].concat(releases.all.filter(function (r) {
      return r !== releases.latest && !r.prerelease && /^v\d/.test(r.tag_name);
    })).filter(function (r) { return mainFiles(r, system).length; })[0];
    if (!release) return null;
    return { release: release, file: mainFiles(release, system).filter(function (a) { return runsOn(a, system, cpu); })[0] };
  }

  // ---------- in words ----------

  function version(release) { return release.tag_name.replace(/^v(?=\d)/, ""); }
  function size(asset) { return (asset.size / 1e6).toFixed(1) + " MB"; }
  function type(asset) { return /\.(tar\.gz|\w+)$/.exec(asset.name)[0]; }
  function describe(picked) {
    return "BurrTools " + version(picked.release) + ", " + size(picked.file) + " " + type(picked.file) +
      (/macos-arm64/.test(picked.file.name) ? " for Apple Silicon" : "");
  }

  return {
    SYSTEMS: SYSTEMS, detectSystem: detectSystem, detectCpu: detectCpu, load: load, classify: classify,
    mainFiles: mainFiles, pick: pick, version: version, size: size, type: type, describe: describe
  };
})();

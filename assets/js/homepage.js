/* Yupeng Su — homepage (cards + tasteful motion, vanilla JS) */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Theme (initial attribute is already applied inline in <head> to prevent FOUC) */
  var root = document.documentElement;
  var themeBtn = $("#themeToggle");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var cur = root.getAttribute("data-theme");
    if (!cur) { cur = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light"; }
    var next = cur === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
  });

  /* Mobile menu */
  var navToggle = $("#navToggle"), navLinks = $("#navLinks");
  function setMenu(open) {
    if (!navLinks || !navToggle) return;
    navLinks.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (navToggle) navToggle.addEventListener("click", function () { setMenu(!navLinks.classList.contains("is-open")); });
  $$("#navLinks a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });

  /* Sticky nav + back-to-top */
  var nav = $("#nav"), toTop = $("#toTop");
  window.addEventListener("scroll", function () {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle("is-stuck", y > 8);
    if (toTop) toTop.classList.toggle("is-show", y > 500);
  }, { passive: true });
  if (toTop) toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

  /* Scroll-spy */
  var linkFor = {};
  $$("#navLinks a[href^='#']").forEach(function (a) { linkFor[a.getAttribute("href").slice(1)] = a; });
  var sections = ["about", "news", "publications", "experience", "education"].map(function (id) { return document.getElementById(id); }).filter(Boolean);
  function activateLink(id) {
    var link = linkFor[id]; if (!link) return;
    $$("#navLinks a").forEach(function (x) { x.classList.remove("is-active"); });
    link.classList.add("is-active");
  }
  if ("IntersectionObserver" in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) activateLink(en.target.id);
      });
    }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* Scroll reveal (staggered inside pub-list) */
  var reveals = $$(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var ro = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var sibs = $$(".reveal", el.parentNode);
        var i = sibs.indexOf(el);
        el.style.transitionDelay = (i > 0 ? Math.min(i, 6) * 60 : 0) + "ms";
        el.classList.add("is-in");
        obs.unobserve(el);
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  /* Project previews: the title art plays once when it comes into view (MuonQ's levels slide to
     mu-law spacing, ReFold's turns fold, LLM-Barber's pole turns) and again when the entry is hovered */
  var pvs = $$(".pv");
  if (reduce || !("IntersectionObserver" in window)) {
    pvs.forEach(function (el) { el.classList.add("is-on"); });
  } else {
    var po = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-on");
        obs.unobserve(en.target);
      });
    }, { threshold: 0.6 });
    pvs.forEach(function (el) {
      po.observe(el);
      if (el.classList.contains("pv--barber")) return;
      var busy = false;
      el.parentNode.addEventListener("pointerenter", function () {
        if (!el.classList.contains("is-on") || busy) return;
        busy = true;
        el.classList.add("is-reset");
        el.classList.remove("is-on");
        setTimeout(function () {
          el.classList.remove("is-reset");
          el.classList.add("is-on");
          setTimeout(function () { busy = false; }, 2000);
        }, 380);
      });
    });
  }

  /* Publication track filter + About pillar jump */
  var pubSection = document.getElementById("publications");
  var pubTabs = $$(".pub-tab"), pubGroups = $$(".pub-group");
  function setTrack(track) {
    var isAll = track === "all";
    var first = true;
    if (pubSection) {
      pubSection.classList.toggle("pubs--all", isAll);
      pubSection.classList.toggle("pubs--filtered", !isAll);
    }
    pubTabs.forEach(function (b) {
      var on = b.getAttribute("data-track") === track;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    pubGroups.forEach(function (g) {
      var gid = g.getAttribute("data-group");
      var show = isAll ? true : (gid === track);
      g.hidden = !show;
      g.classList.toggle("is-first-shown", show && first);
      if (show) {
        first = false;
        $$(".reveal", g).forEach(function (el) { el.classList.add("is-in"); });
        $$(".pv", g).forEach(function (el) { el.classList.add("is-on"); });
      }
    });
  }
  pubTabs.forEach(function (b) {
    b.addEventListener("click", function () { setTrack(b.getAttribute("data-track")); });
  });
  $$("[data-jump-track]").forEach(function (a) {
    a.addEventListener("click", function () { setTrack(a.getAttribute("data-jump-track")); });
  });

  /* Smooth count-up from currently displayed value */
  function countUp(el, target) {
    target = parseInt(target, 10); if (isNaN(target)) return;
    var from = parseInt((el.textContent || "").replace(/,/g, ""), 10);
    if (isNaN(from) || from > target) from = 0;
    if (reduce || from === target) { el.textContent = target.toLocaleString(); return; }
    var dur = 700, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var val = Math.round(from + (1 - Math.pow(1 - p, 3)) * (target - from));
      el.textContent = val.toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* Live total citations */
  var totalEl = document.getElementById("total-cite");
  var S = window.SITE || {};
  if (totalEl && S.repo) {
    var base = S.useCdn
      ? "https://cdn.jsdelivr.net/gh/" + S.repo + "@"
      : "https://raw.githubusercontent.com/" + S.repo + "/";
    fetch(base + "google-scholar-stats/gs_data.json?t=" + Date.now(), { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (data) { if (data.citedby != null) countUp(totalEl, data.citedby); })
      .catch(function () {});
  }
})();

/* ==========================================================
   OCG Consulting — script commun
   - menu, animations, compteurs
   - consentement cookies + Google Analytics 4 / pixel Meta / LinkedIn
   - mesure des demandes (formulaire, téléphone, WhatsApp, e-mail)
   - formulaire de devis (EmailJS)
   La configuration (identifiants) est injectée dans chaque page
   par build.py dans window.OCG.
   ========================================================== */
(function () {
  "use strict";
  var CFG = window.OCG || {};
  var LANG = document.documentElement.lang === "en" ? "en" : "fr";
  document.documentElement.classList.remove("no-js");

  function store(key, val) {
    try {
      if (val === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, val);
    } catch (e) {
      if (val === undefined) {
        var m = document.cookie.match(new RegExp("(?:^|; )" + key + "=([^;]*)"));
        return m ? decodeURIComponent(m[1]) : null;
      }
      document.cookie = key + "=" + encodeURIComponent(val) + "; max-age=15552000; path=/; SameSite=Lax";
    }
    return null;
  }

  /* ---------- Navigation ---------- */
  var navbar = document.getElementById("navbar");
  if (navbar) {
    var onScroll = function () { navbar.classList.toggle("scrolled", window.scrollY > 30); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
  var burger = document.getElementById("hamburger");
  var menu = document.getElementById("mobileMenu");
  var overlay = document.getElementById("mobileOverlay");
  var closeBtn = document.getElementById("mobileMenuClose");
  function openMenu() {
    burger.classList.add("active"); burger.setAttribute("aria-expanded", "true");
    menu.classList.add("open"); overlay.classList.add("open");
    document.body.style.overflow = "hidden";
    if (closeBtn) closeBtn.focus();
  }
  function closeMenu() {
    if (!menu) return;
    burger.classList.remove("active"); burger.setAttribute("aria-expanded", "false");
    menu.classList.remove("open"); overlay.classList.remove("open");
    document.body.style.overflow = "";
  }
  if (burger && menu) {
    burger.addEventListener("click", function () { menu.classList.contains("open") ? closeMenu() : openMenu(); });
    overlay.addEventListener("click", closeMenu);
    if (closeBtn) closeBtn.addEventListener("click", closeMenu);
    menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* ---------- Apparition au défilement ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("visible"); ro.unobserve(en.target); }
      });
    }, { threshold: 0.08 });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- Compteurs ---------- */
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && counters.length) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, target = parseInt(el.getAttribute("data-count"), 10);
        var prefix = el.getAttribute("data-prefix") || "", suffix = el.getAttribute("data-suffix") || "";
        var cur = 0, step = Math.max(1, target / 90);
        var t = setInterval(function () {
          cur = Math.min(cur + step, target);
          el.textContent = prefix + Math.floor(cur) + suffix;
          if (cur >= target) clearInterval(t);
        }, 16);
        co.unobserve(el);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { co.observe(el); });
  }

  /* ==========================================================
     CONSENTEMENT + OUTILS DE MESURE
     ========================================================== */
  var CONSENT_KEY = "ocg_consent_v1";
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  function loadScript(src) {
    var s = document.createElement("script");
    s.async = true; s.src = src; document.head.appendChild(s);
    return s;
  }

  // Google Analytics 4 — mode de consentement Google (v2) : tout est
  // refusé par défaut ; GA4 n'écrit aucun cookie avant l'accord.
  if (CFG.ga4) {
    gtag("consent", "default", {
      ad_storage: "denied", analytics_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied", wait_for_update: 500
    });
    gtag("js", new Date());
    gtag("config", CFG.ga4);
    loadScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CFG.ga4));
  }

  var marketingLoaded = false;
  function loadMarketing() {
    if (marketingLoaded) return;
    marketingLoaded = true;
    // Pixel Meta
    if (CFG.metaPixel) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", CFG.metaPixel);
      window.fbq("track", "PageView");
    }
    // Balise LinkedIn (Insight Tag)
    if (CFG.linkedinPartner) {
      window._linkedin_partner_id = CFG.linkedinPartner;
      window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
      window._linkedin_data_partner_ids.push(CFG.linkedinPartner);
      if (!window.lintrk) {
        window.lintrk = function (a, b) { window.lintrk.q.push([a, b]); };
        window.lintrk.q = [];
      }
      loadScript("https://snap.licdn.com/li.lms-analytics/insight.min.js");
    }
  }

  function applyConsent(choice) {
    if (choice === "granted") {
      if (CFG.ga4) gtag("consent", "update", {
        ad_storage: "granted", analytics_storage: "granted", ad_user_data: "granted", ad_personalization: "granted"
      });
      loadMarketing();
    } else if (CFG.ga4) {
      gtag("consent", "update", {
        ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied"
      });
    }
  }

  var banner = document.getElementById("cookieBanner");
  var hasTools = !!(CFG.ga4 || CFG.metaPixel || CFG.linkedinPartner);
  function showBanner() {
    if (!banner) return;
    banner.classList.add("show"); document.body.classList.add("cookie-open");
  }
  function hideBanner() {
    if (!banner) return;
    banner.classList.remove("show"); document.body.classList.remove("cookie-open");
  }
  var saved = store(CONSENT_KEY);
  if (saved) applyConsent(saved);
  else if (hasTools) showBanner();

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-consent]");
    if (!t) return;
    var v = t.getAttribute("data-consent");
    if (v === "open") { showBanner(); return; }
    store(CONSENT_KEY, v);
    applyConsent(v);
    hideBanner();
  });

  /* ---------- Mesure des demandes ---------- */
  // Un seul événement GA4 « generate_lead » à marquer comme événement clé,
  // avec le paramètre lead_type : formulaire | telephone | whatsapp | email.
  function trackLead(type, extra) {
    var params = { lead_type: type, page_location: location.href, page_language: LANG };
    if (extra) for (var k in extra) params[k] = extra[k];
    try { if (CFG.ga4) gtag("event", "generate_lead", params); } catch (e) {}
    try { if (window.fbq) window.fbq("track", type === "formulaire" ? "Lead" : "Contact", { lead_type: type }); } catch (e) {}
    try { if (window.lintrk && CFG.linkedinConversion) window.lintrk("track", { conversion_id: CFG.linkedinConversion }); } catch (e) {}
  }
  window.ocgTrackLead = trackLead;

  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a) return;
    var href = a.getAttribute("href");
    if (href.indexOf("tel:") === 0) trackLead("telephone");
    else if (href.indexOf("mailto:") === 0) trackLead("email");
    else if (href.indexOf("wa.me/") !== -1 || href.indexOf("api.whatsapp.com") !== -1) trackLead("whatsapp");
  });

  /* ==========================================================
     FORMULAIRE DE DEVIS (EmailJS)
     ========================================================== */
  var form = document.getElementById("contactForm");
  if (form) {
    // Pré-sélection du service depuis l'adresse : /contact/?norme=iso-9001
    try {
      var q = new URLSearchParams(location.search).get("norme");
      var sel = document.getElementById("f-service");
      if (q && sel) {
        for (var i = 0; i < sel.options.length; i++) {
          if (sel.options[i].getAttribute("data-slug") === q) { sel.selectedIndex = i; break; }
        }
      }
    } catch (e) {}

    var emailjsReady = false;
    if (CFG.emailjs && CFG.emailjs.publicKey) {
      var s = loadScript("https://cdn.jsdelivr.net/npm/@emailjs/browser@4.4.1/dist/email.min.js");
      s.onload = function () { window.emailjs.init({ publicKey: CFG.emailjs.publicKey }); emailjsReady = true; };
    }
    var T = {
      fr: { sending: "Envoi en cours…", send: "Envoyer ma demande →", none: "Non renseigné" },
      en: { sending: "Sending…", send: "Send my request →", none: "Not provided" }
    }[LANG];
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = document.getElementById("submitBtn");
      var ok = document.getElementById("formSuccess");
      var err = document.getElementById("formError");
      ok.classList.remove("show"); err.classList.remove("show");
      if (form.querySelector('[name="website"]').value) return; // robot
      if (!emailjsReady) { err.classList.add("show"); return; }
      btn.disabled = true; btn.textContent = T.sending;
      var service = document.getElementById("f-service").value || T.none;
      window.emailjs.send(CFG.emailjs.serviceId, CFG.emailjs.templateId, {
        prenom: document.getElementById("f-prenom").value.trim(),
        nom: document.getElementById("f-nom").value.trim(),
        entreprise: (document.getElementById("f-societe") || {}).value || T.none,
        email: document.getElementById("f-email").value.trim(),
        tel: document.getElementById("f-tel").value.trim() || T.none,
        service: service,
        message: document.getElementById("f-message").value.trim(),
        page: location.pathname,
        langue: LANG
      }).then(function () {
        ok.classList.add("show");
        form.reset();
        trackLead("formulaire", { service: service });
      }).catch(function () {
        err.classList.add("show");
      }).finally(function () {
        btn.disabled = false; btn.textContent = T.send;
      });
    });
  }
})();

/**
 * Main UI & Interaction Controller
 * ---------------------------------------------------------------------------
 * Handles theme switching, EN/AR i18n + RTL direction, preloader, sticky nav,
 * scroll-spy, mobile drawer, hero typewriter, scroll reveals, GPA count-up,
 * project category filtering, hover tilt, cursor glow, focus-trapped modal,
 * safe testimonials carousel, back-to-top button, and contact form validation.
 */

(function () {
  "use strict";

  var STORAGE_THEME = "portfolio-theme";
  var STORAGE_LANG = "portfolio-lang";
  var CONTACT_EMAIL = "mustafataha572006@gmail.com";
  // ADD LINK HERE: Optional Formspree endpoint (e.g. "https://formspree.io/f/your_id")
  // You may also set data-form-endpoint="..." directly on <form id="contact-form"> in index.html.
  var FORMSPREE_ENDPOINT = "";

  var dictionary = window.I18N_DICTIONARY || { en: {}, ar: {} };
  var reducedMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var prefersReducedMotion = reducedMotionQuery ? reducedMotionQuery.matches : false;
  var isDesktopPointer = window.matchMedia
    ? window.matchMedia("(hover: hover) and (pointer: fine)").matches
    : false;

  var currentTheme = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  var currentLang = document.documentElement.getAttribute("lang") === "ar" ? "ar" : "en";

  // Helper to safely read translation strings
  function t(key) {
    var langPack = dictionary[currentLang] || dictionary.en || {};
    if (Object.prototype.hasOwnProperty.call(langPack, key)) {
      return langPack[key];
    }
    if (dictionary.en && Object.prototype.hasOwnProperty.call(dictionary.en, key)) {
      return dictionary.en[key];
    }
    return key;
  }

  // =========================================================================
  // 1. Preloader
  // =========================================================================
  function initPreloader() {
    var preloader = document.getElementById("preloader");
    if (!preloader) return;

    function hidePreloader() {
      preloader.classList.add("is-hidden");
    }

    if (document.readyState === "complete") {
      setTimeout(hidePreloader, prefersReducedMotion ? 0 : 180);
    } else {
      window.addEventListener("load", function () {
        setTimeout(hidePreloader, prefersReducedMotion ? 0 : 220);
      });
      // Failsafe in case external CDN resources are slow
      setTimeout(hidePreloader, 1800);
    }
  }

  // =========================================================================
  // 2. Theme Management (Light / Dark)
  // =========================================================================
  var themeToggleBtn = document.getElementById("theme-toggle");
  var themeMetaTag = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme, persist) {
    currentTheme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", currentTheme);

    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("aria-pressed", String(currentTheme === "dark"));
    }
    if (themeMetaTag) {
      themeMetaTag.setAttribute("content", currentTheme === "dark" ? "#000000" : "#FAF7F0");
    }
    if (window.Background3D && typeof window.Background3D.setTheme === "function") {
      window.Background3D.setTheme(currentTheme);
    }
    if (persist) {
      try {
        localStorage.setItem(STORAGE_THEME, currentTheme);
      } catch (e) {
        // Ignore storage errors in private browsing modes
      }
    }
  }

  function initTheme() {
    applyTheme(currentTheme, false);

    if (themeToggleBtn) {
      themeToggleBtn.addEventListener("click", function () {
        applyTheme(currentTheme === "dark" ? "light" : "dark", true);
      });
    }

    if (window.matchMedia) {
      var colorSchemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
      var onSystemChange = function (e) {
        try {
          if (!localStorage.getItem(STORAGE_THEME)) {
            applyTheme(e.matches ? "dark" : "light", false);
          }
        } catch (err) {
          applyTheme(e.matches ? "dark" : "light", false);
        }
      };
      if (colorSchemeQuery.addEventListener) {
        colorSchemeQuery.addEventListener("change", onSystemChange);
      }
    }
  }

  // =========================================================================
  // 3. Internationalization (EN / AR + RTL)
  // =========================================================================
  var langToggleBtn = document.getElementById("lang-toggle");
  var menuToggleBtn = document.getElementById("menu-toggle");
  var modalState = {
    isOpen: false,
    cardEl: null
  };
  var carouselController = null;
  var typewriterController = null;

  function applyLanguage(lang, persist) {
    currentLang = lang === "ar" ? "ar" : "en";
    var isRtl = currentLang === "ar";

    document.documentElement.setAttribute("lang", currentLang);
    document.documentElement.setAttribute("dir", isRtl ? "rtl" : "ltr");

    // Translate text nodes safely with textContent
    var textNodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < textNodes.length; i++) {
      var el = textNodes[i];
      var key = el.getAttribute("data-i18n");
      var val = t(key);
      if (typeof val === "string") {
        el.textContent = val;
      }
    }

    // Translate placeholders
    var placeholderNodes = document.querySelectorAll("[data-i18n-placeholder]");
    for (var j = 0; j < placeholderNodes.length; j++) {
      var pEl = placeholderNodes[j];
      var pKey = pEl.getAttribute("data-i18n-placeholder");
      var pVal = t(pKey);
      if (typeof pVal === "string") {
        pEl.setAttribute("placeholder", pVal);
      }
    }

    // Translate aria-labels
    var ariaNodes = document.querySelectorAll("[data-i18n-aria]");
    for (var k = 0; k < ariaNodes.length; k++) {
      var aEl = ariaNodes[k];
      var aKey = aEl.getAttribute("data-i18n-aria");
      var aVal = t(aKey);
      if (typeof aVal === "string") {
        aEl.setAttribute("aria-label", aVal);
      }
    }

    // Update meta description & title
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content", t("meta.description"));
    }
    document.title = t("meta.title");

    // Sync menu button aria-label if open
    if (menuToggleBtn) {
      var isMenuOpen = menuToggleBtn.getAttribute("aria-expanded") === "true";
      menuToggleBtn.setAttribute("aria-label", t(isMenuOpen ? "nav.menuClose" : "nav.menuOpen"));
    }

    // Ensure GPA remains Western numerals "3.6"
    var gpaValEl = document.getElementById("gpa-value");
    if (gpaValEl && gpaValEl.getAttribute("data-counted") === "true") {
      gpaValEl.textContent = "3.6";
    }

    if (typewriterController) {
      typewriterController.restart();
    }
    if (carouselController) {
      carouselController.refreshDirection();
    }
    if (modalState.isOpen && modalState.cardEl) {
      populateModalFromCard(modalState.cardEl);
    }

    if (persist) {
      try {
        localStorage.setItem(STORAGE_LANG, currentLang);
      } catch (e) {
        // Ignore storage errors
      }
    }
  }

  function initLanguage() {
    applyLanguage(currentLang, false);
    if (langToggleBtn) {
      langToggleBtn.addEventListener("click", function () {
        applyLanguage(currentLang === "en" ? "ar" : "en", true);
      });
    }
  }

  // =========================================================================
  // 4. Sticky Header, Mobile Drawer, Scroll-Spy & Back-to-Top
  // =========================================================================
  function initNavigation() {
    var header = document.getElementById("site-header");
    var drawer = document.getElementById("mobile-drawer");
    var backToTopBtn = document.getElementById("back-to-top");
    var navLinks = document.querySelectorAll(".nav-link, .mobile-nav-link");
    var sections = document.querySelectorAll("main > section[id]");

    function setDrawerOpen(open) {
      if (!drawer || !menuToggleBtn) return;
      drawer.classList.toggle("is-open", open);
      drawer.setAttribute("aria-hidden", String(!open));
      menuToggleBtn.setAttribute("aria-expanded", String(open));
      menuToggleBtn.setAttribute("aria-label", t(open ? "nav.menuClose" : "nav.menuOpen"));
    }

    if (menuToggleBtn && drawer) {
      menuToggleBtn.addEventListener("click", function () {
        var expanded = menuToggleBtn.getAttribute("aria-expanded") === "true";
        setDrawerOpen(!expanded);
      });

      var mobileLinks = drawer.querySelectorAll("a");
      for (var i = 0; i < mobileLinks.length; i++) {
        mobileLinks[i].addEventListener("click", function () {
          setDrawerOpen(false);
        });
      }

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && drawer.classList.contains("is-open")) {
          setDrawerOpen(false);
          menuToggleBtn.focus();
        }
      });

      window.addEventListener("resize", function () {
        if (window.innerWidth >= 1024 && drawer.classList.contains("is-open")) {
          setDrawerOpen(false);
        }
      });
    }

    function updateScrollUI() {
      var y = window.scrollY;
      if (header) {
        header.classList.toggle("is-scrolled", y > 24);
      }
      if (backToTopBtn) {
        backToTopBtn.classList.toggle("is-visible", y > 420);
      }
    }

    window.addEventListener("scroll", updateScrollUI, { passive: true });
    updateScrollUI();

    if (backToTopBtn) {
      backToTopBtn.addEventListener("click", function () {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion ? "auto" : "smooth"
        });
      });
    }

    // Active link highlighting using IntersectionObserver
    function setActiveLink(sectionId) {
      for (var j = 0; j < navLinks.length; j++) {
        var link = navLinks[j];
        var isMatch = link.getAttribute("data-section") === sectionId;
        link.classList.toggle("active", isMatch);
        if (isMatch) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      }
    }

    if ("IntersectionObserver" in window && sections.length) {
      var navObserver = new IntersectionObserver(
        function (entries) {
          var bestEntry = null;
          for (var m = 0; m < entries.length; m++) {
            if (entries[m].isIntersecting) {
              var visHeight = entries[m].intersectionRect ? entries[m].intersectionRect.height : 0;
              var bestHeight = bestEntry && bestEntry.intersectionRect ? bestEntry.intersectionRect.height : -1;
              if (!bestEntry || visHeight > bestHeight) {
                bestEntry = entries[m];
              }
            }
          }
          if (bestEntry) {
            setActiveLink(bestEntry.target.id);
          }
        },
        {
          rootMargin: "-30% 0px -55% 0px",
          threshold: [0, 0.01, 0.05, 0.2]
        }
      );

      for (var s = 0; s < sections.length; s++) {
        navObserver.observe(sections[s]);
      }
    }
  }

  // =========================================================================
  // 5. Hero Role Typewriter Effect
  // =========================================================================
  function initTypewriter() {
    var roleEl = document.getElementById("typed-role");
    if (!roleEl) return null;

    var timerId = null;
    var roleIndex = 0;
    var charIndex = 0;
    var isDeleting = false;

    function getRoles() {
      var roles = t("hero.roles");
      return Array.isArray(roles) && roles.length ? roles : ["Data Science & Data Analysis"];
    }

    function clearTimer() {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    }

    function step() {
      var roles = getRoles();
      var currentRole = roles[roleIndex % roles.length];

      if (prefersReducedMotion) {
        roleEl.textContent = roles[0];
        return;
      }

      if (!isDeleting) {
        charIndex += 1;
        roleEl.textContent = currentRole.slice(0, charIndex);
        if (charIndex >= currentRole.length) {
          isDeleting = true;
          timerId = setTimeout(step, 1750);
          return;
        }
        timerId = setTimeout(step, 54);
      } else {
        charIndex -= 1;
        roleEl.textContent = currentRole.slice(0, Math.max(charIndex, 0));
        if (charIndex <= 0) {
          isDeleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          timerId = setTimeout(step, 320);
          return;
        }
        timerId = setTimeout(step, 30);
      }
    }

    function restart() {
      clearTimer();
      roleIndex = 0;
      charIndex = 0;
      isDeleting = false;
      var roles = getRoles();
      if (prefersReducedMotion) {
        roleEl.textContent = roles[0];
      } else {
        roleEl.textContent = "";
        timerId = setTimeout(step, 260);
      }
    }

    restart();
    return { restart: restart };
  }

  // =========================================================================
  // 6. Scroll Reveal, Skill Bars & GPA Count-Up Animation
  // =========================================================================
  function initScrollAnimations() {
    var revealEls = document.querySelectorAll(".reveal");
    var skillCards = document.querySelectorAll(".skill-card");
    var gpaValueEl = document.getElementById("gpa-value");
    var gpaBadgeEl = document.getElementById("gpa-badge");
    var gpaAnimated = false;

    function animateGpaCount() {
      if (!gpaValueEl || gpaAnimated) return;
      gpaAnimated = true;
      var target = parseFloat(gpaValueEl.getAttribute("data-target") || "3.6");

      if (prefersReducedMotion) {
        gpaValueEl.textContent = target.toFixed(1);
        gpaValueEl.setAttribute("data-counted", "true");
        return;
      }

      var duration = 1100;
      var start = performance.now();

      function tick(now) {
        var progress = Math.min((now - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        var value = eased * target;
        gpaValueEl.textContent = value.toFixed(1);

        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          gpaValueEl.textContent = target.toFixed(1);
          gpaValueEl.setAttribute("data-counted", "true");
        }
      }

      requestAnimationFrame(tick);
    }

    if (!("IntersectionObserver" in window) || prefersReducedMotion) {
      for (var i = 0; i < revealEls.length; i++) {
        revealEls[i].classList.add("is-visible");
      }
      for (var j = 0; j < skillCards.length; j++) {
        skillCards[j].classList.add("is-visible");
      }
      animateGpaCount();
      return;
    }

    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        for (var k = 0; k < entries.length; k++) {
          if (entries[k].isIntersecting) {
            entries[k].target.classList.add("is-visible");
            observer.unobserve(entries[k].target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    for (var r = 0; r < revealEls.length; r++) {
      revealObserver.observe(revealEls[r]);
    }

    for (var s = 0; s < skillCards.length; s++) {
      revealObserver.observe(skillCards[s]);
    }

    if (gpaBadgeEl) {
      var gpaObserver = new IntersectionObserver(
        function (entries, observer) {
          if (entries[0] && entries[0].isIntersecting) {
            animateGpaCount();
            observer.disconnect();
          }
        },
        { threshold: 0.4 }
      );
      gpaObserver.observe(gpaBadgeEl);
    }
  }

  // =========================================================================
  // 7. Project Category Filter Tabs
  // =========================================================================
  function initProjectFilters() {
    var filterButtons = document.querySelectorAll(".filter-btn");
    var projectCards = document.querySelectorAll("#projects-grid .project-card");
    if (!filterButtons.length || !projectCards.length) return;

    function applyFilter(category) {
      for (var i = 0; i < filterButtons.length; i++) {
        var btn = filterButtons[i];
        var active = btn.getAttribute("data-filter") === category;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
      }

      for (var j = 0; j < projectCards.length; j++) {
        var card = projectCards[j];
        var cats = (card.getAttribute("data-categories") || "").split(/\s+/);
        var match = category === "all" || cats.indexOf(category) !== -1;
        card.classList.toggle("is-hidden", !match);
        if (match) {
          card.classList.add("is-visible");
        }
      }
    }

    for (var b = 0; b < filterButtons.length; b++) {
      filterButtons[b].addEventListener("click", function () {
        applyFilter(this.getAttribute("data-filter") || "all");
      });
    }
  }

  // =========================================================================
  // 8. Desktop Card Hover Tilt & Subtle Cursor Glow
  // =========================================================================
  function initDesktopEffects() {
    if (!isDesktopPointer || prefersReducedMotion) return;

    // Subtle Cursor Glow
    var glowEl = document.getElementById("cursor-glow");
    if (glowEl) {
      var mouseX = -500;
      var mouseY = -500;
      var glowX = -500;
      var glowY = -500;
      var glowActive = false;

      document.addEventListener(
        "mousemove",
        function (e) {
          mouseX = e.clientX;
          mouseY = e.clientY;
          if (!glowActive) {
            glowActive = true;
            glowEl.classList.add("is-active");
          }
        },
        { passive: true }
      );

      document.addEventListener("mouseleave", function () {
        glowActive = false;
        glowEl.classList.remove("is-active");
      });

      (function updateGlow() {
        if (!prefersReducedMotion) {
          glowX += (mouseX - glowX) * 0.16;
          glowY += (mouseY - glowY) * 0.16;
          glowEl.style.transform = "translate3d(" + glowX + "px, " + glowY + "px, 0) translate(-50%, -50%)";
          requestAnimationFrame(updateGlow);
        }
      })();
    }

    // Subtle 3D Tilt on Project Cards
    var tiltCards = document.querySelectorAll(".tilt-card");
    for (var i = 0; i < tiltCards.length; i++) {
      (function (card) {
        card.addEventListener("mousemove", function (e) {
          var rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var x = (e.clientX - rect.left) / rect.width - 0.5;
          var y = (e.clientY - rect.top) / rect.height - 0.5;
          var rotateX = (-y * 5).toFixed(2);
          var rotateY = (x * 5).toFixed(2);
          card.style.transform = "perspective(900px) rotateX(" + rotateX + "deg) rotateY(" + rotateY + "deg) translateY(-4px)";
        });

        card.addEventListener("mouseleave", function () {
          card.style.transform = "";
        });
      })(tiltCards[i]);
    }
  }

  // =========================================================================
  // 9. Accessible Lightbox Modal (Esc to close + Focus Trap)
  // =========================================================================
  var modalBackdrop = document.getElementById("lightbox-modal");
  var modalDialog = modalBackdrop ? modalBackdrop.querySelector(".modal-dialog") : null;
  var modalCloseBtn = document.getElementById("modal-close");
  var modalMediaEl = document.getElementById("modal-media");
  var modalCategoryEl = document.getElementById("modal-category");
  var modalTitleEl = document.getElementById("modal-title");
  var modalDescEl = document.getElementById("modal-desc");
  var modalTagsEl = document.getElementById("modal-tags");
  var modalActionLink = document.getElementById("modal-action-link");
  var lastFocusedTrigger = null;

  function populateModalFromCard(card) {
    if (!modalBackdrop || !card) return;

    var titleKey = card.getAttribute("data-title-key");
    var descKey = card.getAttribute("data-desc-key");
    var categoryKey = card.getAttribute("data-category-key");
    var categoryLabel = categoryKey ? t(categoryKey) : (card.getAttribute("data-category-label") || "");
    var tagsRaw = card.getAttribute("data-tags") || "";
    var imageHint = card.getAttribute("data-image-hint") || "assets/images/";
    var actionUrl = card.getAttribute("data-action-url") || "#";
    var actionKey = card.getAttribute("data-action-key") || "projects.detailsBtn";

    modalTitleEl.textContent = titleKey ? t(titleKey) : "";
    modalDescEl.textContent = descKey ? t(descKey) : "";
    modalCategoryEl.textContent = categoryLabel;

    // Render tags safely via createElement + textContent
    while (modalTagsEl.firstChild) {
      modalTagsEl.removeChild(modalTagsEl.firstChild);
    }
    if (tagsRaw) {
      var tags = tagsRaw.split(",");
      for (var i = 0; i < tags.length; i++) {
        var trimmed = tags[i].trim();
        if (trimmed) {
          var li = document.createElement("li");
          li.textContent = trimmed;
          modalTagsEl.appendChild(li);
        }
      }
    }

    // Update modal action link (hide on photo-only gallery tiles)
    var hideAction = card.getAttribute("data-hide-action") === "true";
    if (hideAction) {
      modalActionLink.style.display = "none";
    } else {
      modalActionLink.style.display = "";
      modalActionLink.textContent = t(actionKey);
      modalActionLink.setAttribute("href", actionUrl);
      if (actionUrl && actionUrl !== "#") {
        modalActionLink.setAttribute("target", "_blank");
        modalActionLink.setAttribute("rel", "noopener noreferrer");
      } else {
        modalActionLink.removeAttribute("target");
        modalActionLink.removeAttribute("rel");
      }
    }

    // Check if card already has a real <img> inserted by user, otherwise show styled placeholder
    var existingImg = card.querySelector("img");
    var existingDynamicImg = modalMediaEl.querySelector("img.modal-real-img");
    if (existingDynamicImg) {
      existingDynamicImg.remove();
    }
    var placeholderBox = modalMediaEl.querySelector(".modal-placeholder");
    var hintEl = document.getElementById("modal-image-hint");
    if (hintEl) {
      hintEl.textContent = imageHint;
    }

    if (existingImg && existingImg.getAttribute("src")) {
      if (placeholderBox) placeholderBox.style.display = "none";
      var imgClone = document.createElement("img");
      imgClone.className = "modal-real-img";
      imgClone.src = existingImg.getAttribute("src");
      imgClone.alt = existingImg.getAttribute("alt") || modalTitleEl.textContent;
      modalMediaEl.appendChild(imgClone);
    } else if (placeholderBox) {
      placeholderBox.style.display = "flex";
    }
  }

  function initLightboxModal() {
    if (!modalBackdrop || !modalDialog) return;

    function getFocusableElements() {
      return modalDialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
    }

    function openModal(card, trigger) {
      lastFocusedTrigger = trigger || document.activeElement;
      modalState.isOpen = true;
      modalState.cardEl = card;
      populateModalFromCard(card);

      modalBackdrop.classList.add("is-open");
      modalBackdrop.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";

      if (modalCloseBtn) {
        modalCloseBtn.focus();
      } else {
        modalDialog.focus();
      }
    }

    function closeModal() {
      if (!modalState.isOpen) return;
      modalState.isOpen = false;
      modalState.cardEl = null;

      modalBackdrop.classList.remove("is-open");
      modalBackdrop.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";

      if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
        lastFocusedTrigger.focus();
      }
      lastFocusedTrigger = null;
    }

    var triggers = document.querySelectorAll("[data-open-modal]");
    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener("click", function () {
        var card = this.closest("[data-modal-type]");
        if (card) {
          openModal(card, this);
        }
      });
    }

    if (modalCloseBtn) {
      modalCloseBtn.addEventListener("click", closeModal);
    }

    modalBackdrop.addEventListener("click", function (e) {
      if (e.target === modalBackdrop) {
        closeModal();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (!modalState.isOpen) return;

      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }

      if (e.key === "Tab") {
        var focusables = getFocusableElements();
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  // =========================================================================
  // 10. Testimonials Carousel (Safe DOM + textContent only)
  // =========================================================================
  function initTestimonialsCarousel() {
    var carousel = document.getElementById("testimonials-carousel");
    var track = document.getElementById("testimonials-track");
    var dotsContainer = document.getElementById("carousel-dots");
    var prevBtn = document.getElementById("carousel-prev");
    var nextBtn = document.getElementById("carousel-next");
    var items = Array.isArray(window.TESTIMONIALS_DATA) ? window.TESTIMONIALS_DATA : [];

    if (!carousel || !track || !dotsContainer || !items.length) return null;

    var currentIndex = 0;
    var autoTimer = null;
    var isPaused = false;
    var touchStartX = 0;
    var dots = [];

    function createInitialAvatar(nameText) {
      var span = document.createElement("span");
      span.setAttribute("aria-hidden", "true");
      var trimmed = (nameText || "?").trim();
      span.textContent = trimmed ? trimmed.charAt(0).toUpperCase() : "?";
      return span;
    }

    // Build slides safely without innerHTML
    while (track.firstChild) {
      track.removeChild(track.firstChild);
    }
    while (dotsContainer.firstChild) {
      dotsContainer.removeChild(dotsContainer.firstChild);
    }

    for (var i = 0; i < items.length; i++) {
      (function (item, idx) {
        var slide = document.createElement("article");
        slide.className = "testimonial-slide";
        slide.setAttribute("role", "group");
        slide.setAttribute("aria-roledescription", "slide");
        slide.setAttribute("aria-label", String(idx + 1) + " / " + String(items.length));

        var quoteMark = document.createElement("span");
        quoteMark.className = "testimonial-quote-mark";
        quoteMark.setAttribute("aria-hidden", "true");
        quoteMark.textContent = "\u201C";
        slide.appendChild(quoteMark);

        var msgEl = document.createElement("blockquote");
        msgEl.className = "testimonial-message";
        msgEl.style.margin = "0";
        msgEl.textContent = item.message || "";
        slide.appendChild(msgEl);

        var authorWrap = document.createElement("div");
        authorWrap.className = "testimonial-author";

        var avatarBox = document.createElement("div");
        avatarBox.className = "testimonial-avatar";

        if (item.avatar && typeof item.avatar === "string" && item.avatar.trim() !== "") {
          var avatarImg = document.createElement("img");
          avatarImg.src = item.avatar.trim();
          avatarImg.alt = item.name || "";
          avatarImg.addEventListener("error", function () {
            while (avatarBox.firstChild) {
              avatarBox.removeChild(avatarBox.firstChild);
            }
            avatarBox.appendChild(createInitialAvatar(item.name));
          });
          avatarBox.appendChild(avatarImg);
        } else {
          avatarBox.appendChild(createInitialAvatar(item.name));
        }

        var metaBox = document.createElement("div");
        var nameEl = document.createElement("p");
        nameEl.className = "testimonial-name";
        nameEl.textContent = item.name || "";

        var roleEl = document.createElement("p");
        roleEl.className = "testimonial-role";
        roleEl.textContent = item.role || "";

        metaBox.appendChild(nameEl);
        metaBox.appendChild(roleEl);

        authorWrap.appendChild(avatarBox);
        authorWrap.appendChild(metaBox);
        slide.appendChild(authorWrap);
        track.appendChild(slide);

        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "carousel-dot" + (idx === 0 ? " active" : "");
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-selected", String(idx === 0));
        dot.setAttribute("aria-label", t("testimonials.dotLabel") + " " + String(idx + 1));
        dot.addEventListener("click", function () {
          goTo(idx);
          resetAutoSlide();
        });
        dotsContainer.appendChild(dot);
        dots.push(dot);
      })(items[i], i);
    }

    function updatePosition() {
      var isRtl = document.documentElement.getAttribute("dir") === "rtl";
      var offset = isRtl ? currentIndex * 100 : -currentIndex * 100;
      track.style.transform = "translate3d(" + String(offset) + "%, 0, 0)";

      for (var d = 0; d < dots.length; d++) {
        var active = d === currentIndex;
        dots[d].classList.toggle("active", active);
        dots[d].setAttribute("aria-selected", String(active));
        dots[d].setAttribute("aria-label", t("testimonials.dotLabel") + " " + String(d + 1));
      }
    }

    function goTo(index) {
      currentIndex = (index + items.length) % items.length;
      updatePosition();
    }

    function stopAutoSlide() {
      if (autoTimer !== null) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    }

    function startAutoSlide() {
      stopAutoSlide();
      if (prefersReducedMotion || isPaused || items.length < 2 || document.hidden) return;
      autoTimer = setInterval(function () {
        goTo(currentIndex + 1);
      }, 6000);
    }

    function resetAutoSlide() {
      startAutoSlide();
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        goTo(currentIndex - 1);
        resetAutoSlide();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        goTo(currentIndex + 1);
        resetAutoSlide();
      });
    }

    carousel.addEventListener("mouseenter", function () {
      isPaused = true;
      stopAutoSlide();
    });

    carousel.addEventListener("mouseleave", function () {
      isPaused = false;
      startAutoSlide();
    });

    carousel.addEventListener("focusin", function () {
      isPaused = true;
      stopAutoSlide();
    });

    carousel.addEventListener("focusout", function (e) {
      if (!carousel.contains(e.relatedTarget)) {
        isPaused = false;
        startAutoSlide();
      }
    });

    // Touch swipe support (direction-aware for LTR & RTL)
    carousel.addEventListener(
      "touchstart",
      function (e) {
        if (e.touches && e.touches.length) {
          touchStartX = e.touches[0].clientX;
        }
      },
      { passive: true }
    );

    carousel.addEventListener(
      "touchend",
      function (e) {
        if (!e.changedTouches || !e.changedTouches.length) return;
        var deltaX = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(deltaX) > 42) {
          var isRtl = document.documentElement.getAttribute("dir") === "rtl";
          var swipeNext = isRtl ? deltaX > 0 : deltaX < 0;
          goTo(swipeNext ? currentIndex + 1 : currentIndex - 1);
          resetAutoSlide();
        }
      },
      { passive: true }
    );

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopAutoSlide();
      } else {
        startAutoSlide();
      }
    });

    updatePosition();
    startAutoSlide();

    return {
      refreshDirection: updatePosition
    };
  }

  // =========================================================================
  // 11. Contact Form Validation, Submission & Mailto Fallback
  // =========================================================================
  function initContactForm() {
    var form = document.getElementById("contact-form");
    if (!form) return;

    var nameInput = document.getElementById("contact-name");
    var emailInput = document.getElementById("contact-email");
    var messageInput = document.getElementById("contact-message");
    var honeypotInput = document.getElementById("contact-website");

    var nameErr = document.getElementById("error-name");
    var emailErr = document.getElementById("error-email");
    var messageErr = document.getElementById("error-message");
    var submitBtn = document.getElementById("contact-submit");
    var submitLabel = submitBtn ? submitBtn.querySelector(".btn-label") : null;
    var statusBox = document.getElementById("form-status");

    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var hasTriedSubmit = false;

    function setFieldError(input, errEl, key) {
      if (errEl) {
        if (key) {
          errEl.setAttribute("data-i18n", key);
          errEl.textContent = t(key);
        } else {
          errEl.removeAttribute("data-i18n");
          errEl.textContent = "";
        }
      }
      if (input) {
        input.setAttribute("aria-invalid", key ? "true" : "false");
      }
    }

    function validateFields() {
      var valid = true;
      var nameVal = nameInput.value.trim();
      var emailVal = emailInput.value.trim();
      var msgVal = messageInput.value.trim();

      if (!nameVal) {
        setFieldError(nameInput, nameErr, "contact.errNameRequired");
        valid = false;
      } else if (nameVal.length < 2) {
        setFieldError(nameInput, nameErr, "contact.errNameShort");
        valid = false;
      } else {
        setFieldError(nameInput, nameErr, "");
      }

      if (!emailVal) {
        setFieldError(emailInput, emailErr, "contact.errEmailRequired");
        valid = false;
      } else if (!emailRegex.test(emailVal)) {
        setFieldError(emailInput, emailErr, "contact.errEmailInvalid");
        valid = false;
      } else {
        setFieldError(emailInput, emailErr, "");
      }

      if (!msgVal) {
        setFieldError(messageInput, messageErr, "contact.errMsgRequired");
        valid = false;
      } else if (msgVal.length < 10) {
        setFieldError(messageInput, messageErr, "contact.errMsgShort");
        valid = false;
      } else {
        setFieldError(messageInput, messageErr, "");
      }

      return valid;
    }

    function setLoading(loading) {
      if (!submitBtn) return;
      submitBtn.disabled = loading;
      submitBtn.classList.toggle("is-loading", loading);
      if (submitLabel) {
        submitLabel.textContent = t(loading ? "contact.sendingBtn" : "contact.submitBtn");
      }
    }

    function showStatus(type, message, mailtoHref) {
      if (!statusBox) return;
      while (statusBox.firstChild) {
        statusBox.removeChild(statusBox.firstChild);
      }
      statusBox.className = "form-status " + (type === "success" ? "is-success" : "is-error");
      var textNode = document.createTextNode(message);
      statusBox.appendChild(textNode);

      if (mailtoHref) {
        var link = document.createElement("a");
        link.className = "form-status-link";
        link.href = mailtoHref;
        link.textContent = t("contact.mailtoLinkText");
        statusBox.appendChild(link);
      }
    }

    [nameInput, emailInput, messageInput].forEach(function (field) {
      if (!field) return;
      field.addEventListener("input", function () {
        if (hasTriedSubmit) {
          validateFields();
        }
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      hasTriedSubmit = true;

      if (!validateFields()) {
        var firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      // Honeypot check: silently ignore automated bot submissions
      if (honeypotInput && honeypotInput.value.trim() !== "") {
        form.reset();
        showStatus("success", t("contact.successFormspree"));
        return;
      }

      var endpoint = (form.getAttribute("data-form-endpoint") || FORMSPREE_ENDPOINT || "").trim();
      var payload = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        message: messageInput.value.trim()
      };

      if (!endpoint) {
        // Fallback to mailto: when no backend endpoint is configured
        setLoading(true);
        var subject = encodeURIComponent("Portfolio Inquiry from " + payload.name);
        var body = encodeURIComponent(
          "Name: " + payload.name + "\nEmail: " + payload.email + "\n\nMessage:\n" + payload.message
        );
        var mailtoUrl = "mailto:" + CONTACT_EMAIL + "?subject=" + subject + "&body=" + body;

        setTimeout(function () {
          setLoading(false);
          window.location.href = mailtoUrl;
          showStatus("success", t("contact.successMailto"), mailtoUrl);
          form.reset();
          hasTriedSubmit = false;
        }, 320);
        return;
      }

      // Submit to configured Formspree endpoint
      setLoading(true);
      fetch(endpoint, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      })
        .then(function (response) {
          if (!response.ok) {
            throw new Error("Submission failed");
          }
          form.reset();
          hasTriedSubmit = false;
          showStatus("success", t("contact.successFormspree"));
        })
        .catch(function () {
          showStatus("error", t("contact.errorSubmit"));
        })
        .finally(function () {
          setLoading(false);
        });
    });
  }

  // =========================================================================
  // 12. Reduced Motion Listener & Bootstrap
  // =========================================================================
  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener("change", function (e) {
      prefersReducedMotion = e.matches;
      if (typewriterController) {
        typewriterController.restart();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initPreloader();
    initTheme();
    typewriterController = initTypewriter();
    carouselController = initTestimonialsCarousel();
    initLanguage();
    initNavigation();
    initScrollAnimations();
    initProjectFilters();
    initDesktopEffects();
    initLightboxModal();
    initContactForm();
  });
})();

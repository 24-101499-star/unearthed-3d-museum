window.addEventListener("DOMContentLoaded", () => {
  if (typeof gsap === "undefined") return;

  const plugins = [];
  if (typeof ScrollTrigger !== "undefined") plugins.push(ScrollTrigger);
  if (typeof TextPlugin !== "undefined") plugins.push(TextPlugin);
  if (plugins.length) gsap.registerPlugin(...plugins);

  if (typeof ScrollTrigger !== "undefined") {
    ScrollTrigger.config({
      ignoreMobileResize: true,
      autoRefreshEvents: "visibilitychange,DOMContentLoaded,load"
    });
  }

  const isMobile = window.matchMedia("(max-width: 767px)").matches;
  const isTablet = window.matchMedia("(min-width: 768px) and (max-width: 1024px)").matches;
  const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const smoothScrub = isMobile ? 0.5 : 1.1;

  const navbar = document.querySelector(".navbar");
  const heroTitle = document.getElementById("hero-title") || document.querySelector(".hero-title");
  const navItems = document.querySelectorAll(".nav-item");
  const dinoWrapper = document.querySelector(".dino-wrapper");
  const dinoViewer =
    document.getElementById("hero-trex") ||
    (dinoWrapper ? dinoWrapper.querySelector("model-viewer") : null);
  const heroCaption = document.querySelector(".hero-caption");
  const captionTextEl = document.querySelector(".caption-text");
  const scrollCueEl = document.querySelector(".scroll-cue");

  const burgerBtn = document.querySelector(".burger-btn");
  const mobileMenu = document.querySelector(".mobile-menu");
  const mobileNavItems = document.querySelectorAll(".mobile-nav-item");
  const mobileMenuTag = document.querySelector(".mobile-menu-tag");
  const mobileVrCta = document.querySelector(".mobile-vr-cta");
  const line1 = document.querySelector(".burger-line.line-1");
  const line2 = document.querySelector(".burger-line.line-2");
  const line3 = document.querySelector(".burger-line.line-3");

  const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&#%*";

  let isMenuOpen = false;
  let isDinoDragging = false;

  // 1. إعداد Lenis بشكل خفيف
  let lenis = null;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({
      lerp: isMobile ? 0.12 : 0.09,
      smoothWheel: !isMobile,
      syncTouch: false,
      touchMultiplier: 1
    });

    if (typeof ScrollTrigger !== "undefined") {
      lenis.on("scroll", ScrollTrigger.update);
    }

    gsap.ticker.add((time) => {
      if (lenis) lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(500, 16);
  }

  // 2. تحديث حالة Navbar
  let navTicking = false;
  function syncNavbarState() {
    if (!navbar) return;
    const isGlass = window.scrollY > 25;
    navbar.classList.toggle("is-clear-glass", isGlass);
    navTicking = false;
  }

  gsap.set(navbar, { y: 0, autoAlpha: 1, overwrite: "auto" });
  syncNavbarState();
  window.addEventListener(
    "scroll",
    () => {
      if (!navTicking) {
        navTicking = true;
        requestAnimationFrame(syncNavbarState);
      }
    },
    { passive: true }
  );

  // 3. تأثير Scramble للنصوص
  function scrambleText(element, finalText, duration = 0.3, onDone = null) {
    if (!element) return;
    if (element._scrambleTween) element._scrambleTween.kill();

    const length = finalText.length;
    const progressObj = { value: 0 };

    element._scrambleTween = gsap.to(progressObj, {
      value: 1,
      duration,
      ease: "none",
      onUpdate: () => {
        const revealedCount = Math.floor(progressObj.value * length);
        let htmlOutput = "";

        for (let i = 0; i < length; i++) {
          if (finalText[i] === " ") {
            htmlOutput += " ";
          } else if (i < revealedCount) {
            htmlOutput += finalText[i];
          } else {
            const randomChar = glyphs[(Math.random() * glyphs.length) | 0];
            htmlOutput +=
              i === revealedCount
                ? `<span class="scramble-accent">${randomChar}</span>`
                : randomChar;
          }
        }
        element.innerHTML = htmlOutput;
      },
      onComplete: () => {
        element.textContent = finalText;
        if (onDone) onDone();
      }
    });
  }

  // 4. تفاعل حروف العنوان الرئيسي
  let activeChars = [];
  let charStates = [];
  let charRects = [];
  let scatterTween = null;
  let isPlayingIntro = false;

  function cacheCharRects() {
    charRects = activeChars.map((char) => {
      const r = char.getBoundingClientRect();
      return {
        cx: r.left + r.width * 0.5,
        cy: r.top + r.height * 0.5
      };
    });
  }

  function restoreChar(char, state) {
    clearTimeout(state.resetTimer);
    state.fallen = false;
    state.playing = false;
    char.classList.remove("is-active");
    gsap.killTweensOf(char);
    gsap.to(char, {
      x: 0,
      y: 0,
      rotation: 0,
      skewX: 0,
      scale: 1,
      opacity: 1,
      duration: 0.65,
      ease: "elastic.out(1, 0.45)",
      overwrite: "auto"
    });
  }

  function bindScrollScatter() {
    if (typeof ScrollTrigger === "undefined" || !activeChars.length) return;

    if (scatterTween) {
      if (scatterTween.scrollTrigger) scatterTween.scrollTrigger.kill();
      scatterTween.kill();
      scatterTween = null;
    }

    scatterTween = gsap.to(activeChars, {
      x: () => gsap.utils.random(isMobile ? -75 : -150, isMobile ? 75 : 150),
      y: () => gsap.utils.random(isMobile ? -95 : -190, isMobile ? 75 : 120),
      rotation: () => gsap.utils.random(-45, 45),
      scale: () => gsap.utils.random(0.5, 1.2),
      opacity: 0,
      ease: "power1.in",
      stagger: { each: 0.015, from: "random" },
      scrollTrigger: {
        id: "hero-scatter",
        trigger: ".s-1",
        start: "top top",
        end: "55% top",
        scrub: smoothScrub,
        onLeaveBack: () => {
          activeChars.forEach((char, idx) => {
            if (charStates[idx]) restoreChar(char, charStates[idx]);
          });
        }
      }
    });
  }

  function initTitleInteractions(playIntro = false) {
    if (!heroTitle) return;

    charStates.forEach((s) => clearTimeout(s.resetTimer));

    const letters = heroTitle.textContent.trim().split("");
    heroTitle.innerHTML = letters
      .map(
        (char) =>
          `<span class="char" style="display:inline-block;opacity:1;will-change:transform;">${
            char === " " ? "\u00A0" : char
          }</span>`
      )
      .join("");

    activeChars = Array.from(heroTitle.querySelectorAll(".char"));
    charStates = activeChars.map(() => ({
      fallen: false,
      playing: false,
      resetTimer: null
    }));

    requestAnimationFrame(cacheCharRects);
    window.addEventListener("resize", cacheCharRects, { passive: true });

    if (playIntro) {
      isPlayingIntro = true;
      const introTl = gsap.timeline({
        onComplete: () => {
          isPlayingIntro = false;
          activeChars.forEach((char) => gsap.set(char, { opacity: 1 }));
          cacheCharRects();
          bindScrollScatter();
        }
      });

      introTl
        .from(activeChars, {
          y: isMobile ? -120 : -240,
          scale: isMobile ? 1.15 : 1.4,
          opacity: 0,
          duration: isMobile ? 0.6 : 0.75,
          ease: "bounce.out",
          stagger: { each: 0.035, from: "center" }
        })
        .to(
          heroTitle,
          {
            x: isMobile ? -2 : -5,
            duration: 0.05,
            repeat: 3,
            yoyo: true,
            ease: "power1.inOut"
          },
          "-=0.25"
        );
    } else {
      bindScrollScatter();
    }
  }

  let pointerRaf = null;
  let latestPointer = { x: 0, y: 0 };

  function processPointerChars() {
    pointerRaf = null;
    if (!activeChars.length || !charRects.length || isPlayingIntro || isMenuOpen) return;
    if (window.scrollY > 90) return;

    const { x: clientX, y: clientY } = latestPointer;
    const triggerRadius = isMobile ? 110 : 145;
    const floorY = isMobile ? 130 : 220;

    activeChars.forEach((char, index) => {
      const rectInfo = charRects[index];
      if (!rectInfo) return;

      const diffX = rectInfo.cx - clientX;
      const diffY = rectInfo.cy - clientY;
      const distance = Math.hypot(diffX, diffY);
      const state = charStates[index];

      if (distance < triggerRadius) {
        clearTimeout(state.resetTimer);
        char.classList.add("is-active");
        state.playing = true;

        const force = (triggerRadius - distance) / triggerRadius;
        const pushX = (diffX / (distance || 1)) * force * (isMobile ? 60 : 100);
        const spin = (diffX / (distance || 1)) * force * 55 + gsap.utils.random(-15, 15);
        const skew = (diffX / (distance || 1)) * force * 10;

        if (!state.fallen) {
          state.fallen = true;
          gsap.to(char, {
            y: floorY,
            x: pushX,
            rotation: spin,
            skewX: skew,
            scale: 1,
            opacity: 1,
            duration: 0.6,
            ease: "bounce.out",
            overwrite: "auto"
          });
        } else {
          const bounceUp = floorY - force * (isMobile ? 50 : 85);
          gsap.to(char, {
            x: pushX * 1.2,
            y: bounceUp,
            rotation: spin * 1.3,
            skewX: skew,
            scale: 1 + force * 0.15,
            opacity: 1,
            duration: 0.28,
            ease: "power2.out",
            overwrite: "auto"
          });
        }

        state.resetTimer = setTimeout(() => restoreChar(char, state), 1100);
      } else if (state.playing) {
        clearTimeout(state.resetTimer);
        state.resetTimer = setTimeout(() => restoreChar(char, state), 400);
      }
    });
  }

  function schedulePointerMove(clientX, clientY) {
    latestPointer.x = clientX;
    latestPointer.y = clientY;
    if (!pointerRaf) {
      pointerRaf = requestAnimationFrame(processPointerChars);
    }
  }

  if (heroTitle) {
    const initialTitle = heroTitle.textContent.trim() || "UNEARTHED";
    scrambleText(heroTitle, initialTitle, isMobile ? 0.45 : 0.65, () => {
      initTitleInteractions(true);
    });

    if (!isTouchDevice) {
      document.addEventListener("mousemove", (e) => schedulePointerMove(e.clientX, e.clientY), {
        passive: true
      });
    } else {
      document.addEventListener(
        "touchmove",
        (e) => {
          if (e.touches && e.touches[0]) {
            schedulePointerMove(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );
      document.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches && e.touches[0]) {
            schedulePointerMove(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );
      document.addEventListener(
        "touchend",
        () => {
          activeChars.forEach((char, idx) => {
            if (charStates[idx] && charStates[idx].playing) {
              clearTimeout(charStates[idx].resetTimer);
              charStates[idx].resetTimer = setTimeout(() => restoreChar(char, charStates[idx]), 450);
            }
          });
        },
        { passive: true }
      );
    }
  }

  function resolveLinkHref(el) {
    if (!el) return null;
    if (el.tagName === "A") return el.getAttribute("href");
    const nestedLink = el.querySelector("a[href]");
    if (nestedLink) return nestedLink.getAttribute("href");
    return el.getAttribute("data-href") || el.getAttribute("href");
  }

  navItems.forEach((item) => {
    const targetEl = item.querySelector(".nav-text") || item;
    const originalLabel = targetEl.textContent.trim();

    item.addEventListener("mouseenter", () => {
      scrambleText(targetEl, originalLabel, 0.3);
    });

    item.addEventListener("click", (e) => {
      const href = resolveLinkHref(item);
      if (!href || href.trim() === "" || href.trim() === "#") {
        e.preventDefault();
        return;
      }
      if (item.tagName !== "A" && !item.querySelector("a[href]")) {
        window.location.href = href;
      }
    });
  });

  if (heroCaption && captionTextEl) {
    const rawLines = captionTextEl.innerHTML
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/^[ \t]+/gm, "")
      .trim();

    captionTextEl.innerHTML = "";
    gsap.set(heroCaption, { autoAlpha: 1, y: 12 });
    if (scrollCueEl) gsap.set(scrollCueEl, { autoAlpha: 0, y: 8 });

    const captionTl = gsap.timeline({ delay: 0.4 });
    captionTl.to(heroCaption, { y: 0, duration: 0.3, ease: "power3.out" });

    const progressObj = { count: 0 };
    captionTl.to(
      progressObj,
      {
        count: rawLines.length,
        duration: isMobile ? 0.9 : 1.2,
        ease: "none",
        onUpdate: function () {
          const idx = Math.floor(progressObj.count);
          const slice = rawLines.slice(0, idx).replace(/\n/g, "<br>");
          captionTextEl.innerHTML = slice + `<span class="type-cursor">▌</span>`;
        },
        onComplete: () => {
          captionTextEl.innerHTML =
            rawLines.replace(/\n/g, "<br>") + `<span class="type-cursor">▌</span>`;
        }
      },
      "-=0.1"
    );

    if (scrollCueEl) {
      captionTl.to(
        scrollCueEl,
        { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out" },
        "-=0.15"
      );
    }
  }

  if (scrollCueEl) {
    scrollCueEl.addEventListener("click", (e) => {
      e.preventDefault();
      const href = scrollCueEl.getAttribute("href");
      const targetSection =
        (href && href !== "#" ? document.querySelector(href) : null) ||
        document.querySelector(".s-2");

      if (targetSection) {
        if (lenis) {
          lenis.scrollTo(targetSection, { duration: 1.0 });
        } else {
          targetSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    });
  }

  if (dinoViewer) {
    dinoViewer.style.touchAction = "pan-y";

    let hasUserInteracted = false;
    let isEdgeLocked = false;
    let lastValidOrbit = null;

    const edgeThreshold = () => (window.matchMedia("(max-width: 767px)").matches ? 32 : 24);
    const isNearScreenEdge = (clientX) => {
      if (typeof clientX !== "number") return false;
      const margin = edgeThreshold();
      return clientX <= margin || clientX >= window.innerWidth - margin;
    };

    const syncFrontFacingFraming = () => {
      if (hasUserInteracted) return;
      const w = window.innerWidth;
      if (w <= 767) {
        dinoViewer.setAttribute("camera-orbit", "0deg 82deg 86%");
        dinoViewer.setAttribute("field-of-view", "22deg");
      } else if (w <= 1024) {
        dinoViewer.setAttribute("camera-orbit", "0deg 82deg 82%");
        dinoViewer.setAttribute("field-of-view", "23deg");
      } else {
        dinoViewer.setAttribute("camera-orbit", "0deg 82deg 80%");
        dinoViewer.setAttribute("field-of-view", "24deg");
      }
      lastValidOrbit = dinoViewer.getAttribute("camera-orbit");
    };

    dinoViewer.addEventListener("load", syncFrontFacingFraming, { once: true });

    const lockOrbitAtEdge = () => {
      if (!lastValidOrbit) {
        lastValidOrbit = dinoViewer.getAttribute("camera-orbit") || "0deg 82deg 80%";
      }
      isEdgeLocked = true;
      dinoViewer.setAttribute("camera-orbit", lastValidOrbit);
    };

    dinoViewer.addEventListener(
      "pointerdown",
      (e) => {
        if (isMenuOpen) return;
        isDinoDragging = true;
        if (isNearScreenEdge(e.clientX)) {
          lockOrbitAtEdge();
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        isEdgeLocked = false;
        lastValidOrbit = dinoViewer.getAttribute("camera-orbit") || lastValidOrbit;
      },
      { capture: true, passive: false }
    );

    window.addEventListener(
      "pointermove",
      (e) => {
        if (!isDinoDragging || isMenuOpen) return;
        if (isNearScreenEdge(e.clientX)) {
          lockOrbitAtEdge();
        } else if (isEdgeLocked) {
          isEdgeLocked = false;
        }
      },
      { capture: true, passive: true }
    );

    dinoViewer.addEventListener(
      "camera-change",
      (e) => {
        if (!e.detail || e.detail.source !== "user-interaction") return;
        hasUserInteracted = true;
        if (isEdgeLocked && lastValidOrbit) {
          dinoViewer.setAttribute("camera-orbit", lastValidOrbit);
          return;
        }
        lastValidOrbit = dinoViewer.getAttribute("camera-orbit");
      },
      { passive: true }
    );

    const releaseDinoDrag = () => {
      isEdgeLocked = false;
      isDinoDragging = false;
    };

    window.addEventListener("pointerup", releaseDinoDrag, { passive: true });
    window.addEventListener("pointercancel", releaseDinoDrag, { passive: true });
  }

  if (dinoWrapper) {
    gsap.set(dinoWrapper, { xPercent: -50, y: 0, scale: 1, willChange: "transform" });

    gsap.fromTo(
      dinoWrapper,
      { y: isMobile ? 90 : 160, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: isMobile ? 0.8 : 1.05,
        ease: "expo.out",
        delay: 0.35,
        clearProps: "opacity"
      }
    );

    if (!isTouchDevice) {
      const dinoX = gsap.quickTo(dinoWrapper, "x", { duration: 0.5, ease: "power3.out" });
      const dinoRot = gsap.quickTo(dinoWrapper, "rotationZ", { duration: 0.5, ease: "power3.out" });

      document.addEventListener(
        "mousemove",
        (e) => {
          if (isMenuOpen || isDinoDragging) return;
          const normX = (e.clientX / window.innerWidth) * 2 - 1;
          dinoX(normX * 30);
          dinoRot(normX * 2);
        },
        { passive: true }
      );
    }

    if (typeof ScrollTrigger !== "undefined") {
      gsap.to(dinoWrapper, {
        yPercent: isMobile ? 12 : 18,
        ease: "none",
        scrollTrigger: {
          trigger: ".s-1",
          start: "top top",
          end: "bottom top",
          scrub: smoothScrub
        }
      });
    }
  }

  const badge360 = document.getElementById("badge360") || document.querySelector(".badge-360");
  const badgeRingSvg = badge360 ? badge360.querySelector(".badge-ring-svg") : null;

  if (badge360) {
    if (badgeRingSvg) {
      gsap.to(badgeRingSvg, {
        rotation: 360,
        duration: 24,
        repeat: -1,
        ease: "none"
      });
    }

    badge360.addEventListener("mouseenter", () => {
      gsap.to(badge360, { scale: 1.08, duration: 0.25, ease: "back.out(1.7)" });
    });

    badge360.addEventListener("mouseleave", () => {
      gsap.to(badge360, { scale: 1, duration: 0.25, ease: "power2.out" });
    });

    badge360.addEventListener("click", () => {
      if (dinoViewer) {
        const currentOrbit = dinoViewer.getAttribute("camera-orbit") || "0deg 82deg 80%";
        const parts = currentOrbit.trim().split(/\s+/);
        const currentAzimuth = parseFloat(parts[0]) || 0;
        parts[0] = `${currentAzimuth + 45}deg`;
        dinoViewer.setAttribute("camera-orbit", parts.join(" "));
      }
    });
  }

  if (burgerBtn && mobileMenu) {
    gsap.set(mobileMenu, {
      clipPath: "circle(0% at calc(100% - 42px) 42px)",
      autoAlpha: 0
    });

    const menuTl = gsap.timeline({
      paused: true,
      onReverseComplete: () => {
        mobileMenu.classList.remove("is-open");
        mobileMenu.setAttribute("aria-hidden", "true");
        burgerBtn.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      }
    });

    if (line1 && line2 && line3) {
      menuTl
        .to(line2, { scaleX: 0, opacity: 0, duration: 0.16, ease: "power2.in" }, 0)
        .to(line1, { y: 9, rotate: 45, duration: 0.25, ease: "power3.out" }, 0.05)
        .to(line3, { y: -9, rotate: -45, duration: 0.25, ease: "power3.out" }, 0.05);
    }

    menuTl
      .to(
        mobileMenu,
        {
          autoAlpha: 1,
          clipPath: "circle(150% at calc(100% - 42px) 42px)",
          duration: 0.45,
          ease: "power3.inOut"
        },
        0
      )
      .fromTo(
        mobileMenuTag,
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.25, ease: "power2.out" },
        "-=0.2"
      )
      .fromTo(
        mobileNavItems,
        { x: -24, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.35, stagger: 0.05, ease: "power3.out" },
        "-=0.15"
      )
      .fromTo(
        mobileVrCta,
        { y: 14, opacity: 0, scale: 0.96 },
        { y: 0, opacity: 1, scale: 1, duration: 0.3, ease: "back.out(1.5)" },
        "-=0.18"
      );

    const openMenu = () => {
      if (isMenuOpen) return;
      isMenuOpen = true;
      mobileMenu.classList.add("is-open");
      mobileMenu.setAttribute("aria-hidden", "false");
      burgerBtn.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      menuTl.play();
    };

    const closeMenu = () => {
      if (!isMenuOpen) return;
      isMenuOpen = false;
      menuTl.reverse();
    };

    burgerBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      isMenuOpen ? closeMenu() : openMenu();
    });

    mobileNavItems.forEach((item) => {
      item.addEventListener("click", (e) => {
        const href = resolveLinkHref(item);
        if (!href || href.trim() === "" || href.trim() === "#") {
          e.preventDefault();
          e.stopPropagation();
          closeMenu();
          return;
        }
        e.stopPropagation();
        closeMenu();
        if (item.tagName !== "A" && !item.querySelector("a[href]")) {
          window.location.href = href;
        }
      });
    });

    if (mobileVrCta) {
      mobileVrCta.addEventListener("click", (e) => {
        const href = resolveLinkHref(mobileVrCta);
        if (!href || href.trim() === "" || href.trim() === "#") {
          e.preventDefault();
        }
        closeMenu();
        if (href && href.trim() !== "" && href.trim() !== "#" && mobileVrCta.tagName !== "A") {
          window.location.href = href;
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isMenuOpen) closeMenu();
    });
  }

  const eraButtons = document.querySelectorAll(".evo-era-btn");
  const eraPanels = document.querySelectorAll("[data-era-panel]");
  const mammothViewer =
    document.getElementById("s2-mammoth-viewer") ||
    document.querySelector(".s2-mammoth-abs model-viewer");
  const s2MammothBox = document.querySelector(".s2-mammoth-abs");
  const s2AirImg = document.querySelector(".evo-air-img");
  const s2MarineImg = document.querySelector(".evo-marine-img");
  const s2SectionEl = document.querySelector(".s-2");

  if (mammothViewer) {
    mammothViewer.style.touchAction = "pan-y";

    const setMobileFrontOrbit = () => {
      if (!window.matchMedia("(max-width: 767px)").matches) return;
      mammothViewer.cameraOrbit = "0deg 82deg 85%";
      if (typeof mammothViewer.jumpCameraToGoal === "function") {
        mammothViewer.jumpCameraToGoal();
      }
    };

    if (mammothViewer.loaded) setMobileFrontOrbit();
    mammothViewer.addEventListener("load", setMobileFrontOrbit, { once: true });
    window.addEventListener("resize", setMobileFrontOrbit, { passive: true });
  }

  let activeEraTween = null;

  function runInteractiveEraGSAP(selectedEra, orbitValue) {
    if (activeEraTween) activeEraTween.kill();

    eraButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-era") === selectedEra);
    });

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    activeEraTween = tl;

    eraPanels.forEach((panel) => {
      const panelEra = panel.getAttribute("data-era-panel");
      panel.classList.remove("is-dimmed", "is-highlighted");

      if (selectedEra === "all") {
        tl.to(panel, { opacity: 1, scale: 1, duration: 0.3, clearProps: "transform" }, 0);
      } else if (panelEra === selectedEra) {
        panel.classList.add("is-highlighted");
        tl.to(panel, { opacity: 1, scale: 1.02, duration: 0.3 }, 0);
      } else {
        panel.classList.add("is-dimmed");
        tl.to(panel, { opacity: 0.35, scale: 0.985, duration: 0.3 }, 0);
      }
    });

    if (mammothViewer && orbitValue) {
      mammothViewer.setAttribute("camera-orbit", orbitValue);
    }

    if (s2MammothBox) {
      s2MammothBox.classList.toggle("is-focused", selectedEra === "ice");
      tl.fromTo(
        s2MammothBox,
        { opacity: 0.78 },
        { opacity: 1, duration: 0.35, clearProps: "opacity" },
        0
      );
    }
  }

  eraButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const era = btn.getAttribute("data-era") || "all";
      const orbit = btn.getAttribute("data-orbit") || "15deg 80deg 85%";
      runInteractiveEraGSAP(era, orbit);
    });
  });

  eraPanels.forEach((panel) => {
    const panelEra = panel.getAttribute("data-era-panel");
    const matchingBtn = document.querySelector(`.evo-era-btn[data-era="${panelEra}"]`);
    const matchingOrbit = matchingBtn ? matchingBtn.getAttribute("data-orbit") : null;

    panel.addEventListener("click", () => {
      runInteractiveEraGSAP(panelEra, matchingOrbit);
    });

    if (!isTouchDevice) {
      const setX = gsap.quickTo(panel, "x", { duration: 0.35, ease: "power2.out" });
      const setY = gsap.quickTo(panel, "y", { duration: 0.35, ease: "power2.out" });

      panel.addEventListener(
        "mousemove",
        (e) => {
          const rect = panel.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          const relY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          setX(relX * 7);
          setY(relY * 5);
        },
        { passive: true }
      );

      panel.addEventListener("mouseleave", () => {
        setX(0);
        setY(0);
      });
    }
  });

  if (!isTouchDevice) {
    [s2AirImg, s2MarineImg].filter(Boolean).forEach((imgEl, idx) => {
      const imgX = gsap.quickTo(imgEl, "x", { duration: 0.3, ease: "power2.out" });
      const imgY = gsap.quickTo(imgEl, "y", { duration: 0.3, ease: "power2.out" });
      const imgRot = gsap.quickTo(imgEl, "rotation", { duration: 0.3, ease: "power2.out" });

      imgEl.addEventListener(
        "mousemove",
        (e) => {
          const rect = imgEl.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          const relY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          imgX(relX * (idx === 0 ? 8 : 10));
          imgY(relY * 6);
          imgRot(relX * (idx === 0 ? 3 : -2.5));
        },
        { passive: true }
      );

      imgEl.addEventListener("mouseleave", () => {
        imgX(0);
        imgY(0);
        imgRot(0);
      });
    });
  }

  if (s2SectionEl) {
    s2SectionEl.addEventListener("dblclick", () => {
      runInteractiveEraGSAP("all", "15deg 80deg 85%");
    });
  }

  // 5. كروت الحيوانات المنقرضة مع ربط زر TYRANNOSAUR بصفحة index copy 2.html
  const extinctAnimals = [
    {
      id: "tyrannosaur",
      name: "TYRANNOSAUR",
      homeSide: "left",
      fossilsSide: "left",
      bgColor: "#50b648",
      titleColor: "#F8F4EB",
      img: "img/tyrannosaur.svg",
      era: "Late Cretaceous",
      diet: "Carnivore",
      href: "index copy 2.html"
    },
    {
      id: "mammoth",
      name: "MAMMOTH",
      homeSide: "right",
      fossilsSide: "right",
      bgColor: "#e6cfe0",
      titleColor: "#4a332d",
      img: "img/mammoth.svg",
      era: "Pleistocene",
      diet: "Herbivore",
       href: "index copy 3.html"
    },
    {
      id: "stegosaurus",
      name: "STEGOSAURUS",
      homeSide: "left",
      fossilsSide: "left",
      bgColor: "#a85a1f",
      titleColor: "#F8F4EB",
      img: "img/stegosaurus.svg",
      era: "Late Jurassic",
      diet: "Herbivore",
         href: "index copy 4.html"
    },
    {
      id: "triceratops",
      name: "TRICERATOPS",
      homeSide: "right",
      fossilsSide: "right",
      bgColor: "#265c63",
      titleColor: "#F8F4EB",
      img: "img/triceratops.svg",
      era: "Late Cretaceous",
      diet: "Herbivore"
         ,
         href: "index copy 6.html"
    },
    {
      id: "dodo",
      name: "DODO BIRD",
      homeSide: "left",
      fossilsSide: "left",
      bgColor: "#0F2C33",
      titleColor: "#F8F4EB",
      img: "img/dodo.svg",
      era: "Holocene",
      diet: "Herbivore",
      secondPageOnly: true
      ,
         href: "index copy 5.html"
    },
    {
      id: "sabertooth",
      name: "SABERTOOTH TIGER",
      homeSide: "right",
      fossilsSide: "right",
      bgColor: "#6e472b",
      titleColor: "#F8F4EB",
      img: "img/sabertooth.svg",
      era: "Pleistocene",
      diet: "Carnivore",
      secondPageOnly: true
    }
  ];

  const stampsGrid =
    document.getElementById("fossils-stamps-grid") ||
    document.getElementById("home-stamps-grid") ||
    document.getElementById("extinct-stamps-grid");

  let stampCards = [];

  if (stampsGrid) {
    const cleanPath = decodeURIComponent(window.location.pathname).toLowerCase();
    const lastSegment = cleanPath.split("/").filter(Boolean).pop() || "";
    const isFossilsPage =
      stampsGrid.id === "fossils-stamps-grid" ||
      Boolean(document.getElementById("fossils-extinct-section")) ||
      lastSegment.includes("fossil") ||
      (lastSegment !== "" && lastSegment !== "index.html");

    const visibleAnimals = extinctAnimals.filter((animal) =>
      animal.secondPageOnly ? isFossilsPage : true
    );

    stampsGrid.classList.toggle("stamps-stacked-layout", isFossilsPage);

    stampsGrid.innerHTML = visibleAnimals
      .map((animal) => {
        const currentSide = isFossilsPage ? animal.fossilsSide : animal.homeSide;
        const sideClasses = isFossilsPage
          ? `img-${currentSide} is-${currentSide}`
          : `is-${currentSide}`;

        const actionBtn = animal.href
          ? `<a href="${animal.href}" class="stamp-btn" data-animal-id="${animal.id}">VIEW MORE</a>`
          : `<button type="button" class="stamp-btn" data-animal-id="${animal.id}">VIEW MORE</button>`;

        return `
          <article
            class="stamp-card ${sideClasses}"
            data-animal-id="${animal.id}"
            style="--stamp-bg: ${animal.bgColor}; --stamp-title-color: ${animal.titleColor};"
          >
            <div class="stamp-inner">
              <div class="stamp-meta">
                <h3 class="stamp-title">${animal.name}</h3>
                ${actionBtn}
              </div>
              <img src="${animal.img}" alt="${animal.name}" class="stamp-img" loading="lazy" decoding="async">
            </div>
          </article>
        `;
      })
      .join("");

    stampCards = Array.from(stampsGrid.querySelectorAll(".stamp-card"));

    stampCards.forEach((card) => {
      const btn = card.querySelector(".stamp-btn");
      if (btn && btn.tagName === "A") {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
        });
      }

      card.addEventListener("click", () => {
        const selectedId = card.getAttribute("data-animal-id");
        const selectedAnimal = visibleAnimals.find((item) => item.id === selectedId);
        if (!selectedAnimal) return;

        gsap.fromTo(
          card,
          { scale: 0.985 },
          { scale: 1, duration: 0.25, ease: "power2.out", clearProps: "scale" }
        );
      });
    });
  }

  // 6. أنيميشنات ScrollTrigger للسكاشن
  if (typeof ScrollTrigger !== "undefined") {
    const s2Section = document.querySelector(".s-2");
    const s2Title = document.querySelector(".s-2 h2");
    const s2EraTabs = document.querySelector(".evo-era-tabs");
    const s2Cols = [
      document.querySelector(".evo-detail-left"),
      document.querySelector(".evo-detail-center"),
      document.querySelector(".evo-detail-right")
    ].filter(Boolean);
    const s2MammothAbs = document.querySelector(".s2-mammoth-abs");

    if (s2Section && s2Title) {
      gsap.fromTo(
        s2Title,
        { y: isMobile ? 20 : 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: s2Section, start: "top 84%", once: true }
        }
      );
    }

    if (s2Section && s2EraTabs) {
      gsap.fromTo(
        s2EraTabs,
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.5,
          delay: 0.08,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: s2Section, start: "top 82%", once: true }
        }
      );
    }

    if (s2Section && s2Cols.length) {
      gsap.fromTo(
        s2Cols,
        { y: isMobile ? 20 : 35, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.1,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: ".evo-detail-block", start: "top 82%", once: true }
        }
      );
    }

    if (s2Section && s2AirImg) {
      gsap.fromTo(
        s2AirImg,
        { x: -16, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.6,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: s2Section, start: "top 80%", once: true }
        }
      );

      gsap.to(s2AirImg, {
        y: isMobile ? -10 : -18,
        ease: "none",
        scrollTrigger: {
          trigger: s2Section,
          start: "top bottom",
          end: "bottom top",
          scrub: smoothScrub
        }
      });
    }

    if (s2Section && s2MarineImg) {
      gsap.fromTo(
        s2MarineImg,
        { x: 16, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.6,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: ".evo-detail-center", start: "top 80%", once: true }
        }
      );

      gsap.to(s2MarineImg, {
        y: isMobile ? -8 : -15,
        ease: "none",
        scrollTrigger: {
          trigger: s2Section,
          start: "top bottom",
          end: "bottom top",
          scrub: smoothScrub
        }
      });
    }

    if (s2Section && s2MammothAbs) {
      gsap.fromTo(
        s2MammothAbs,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.75,
          ease: "power2.out",
          clearProps: "opacity",
          scrollTrigger: { trigger: s2Section, start: "top 80%", once: true }
        }
      );
    }

    const s3Section =
      document.getElementById("fossils-extinct-section") ||
      document.getElementById("extinct-animals") ||
      document.querySelector(".s-3");
    const s3HeaderItems = s3Section
      ? s3Section.querySelectorAll(
          ".s3-header .s3-badge, .s3-header .s3-title, .s3-header .s3-subtitle, .s3-header .s3-vr-btn"
        )
      : [];
    const s3FoliageTl = s3Section ? s3Section.querySelector(".s3-foliage-tl") : null;
    const s3FoliageTr = s3Section ? s3Section.querySelector(".s3-foliage-tr") : null;
    const s3BottomFossil = s3Section ? s3Section.querySelector(".s3-bottom-fossil") : null;

    if (s3Section && s3HeaderItems.length) {
      gsap.fromTo(
        s3HeaderItems,
        { y: isMobile ? 16 : 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.07,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: s3Section, start: "top 84%", once: true }
        }
      );
    }

    if (s3Section && s3FoliageTl) {
      gsap.fromTo(
        s3FoliageTl,
        { x: -20, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.65,
          ease: "power2.out",
          clearProps: "opacity",
          scrollTrigger: { trigger: s3Section, start: "top 86%", once: true }
        }
      );

      gsap.to(s3FoliageTl, {
        y: isMobile ? 14 : 26,
        rotation: isMobile ? -1.2 : -2,
        ease: "none",
        scrollTrigger: {
          trigger: s3Section,
          start: "top bottom",
          end: "bottom top",
          scrub: smoothScrub
        }
      });
    }

    if (s3Section && s3FoliageTr) {
      gsap.fromTo(
        s3FoliageTr,
        { x: 20, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.65,
          ease: "power2.out",
          clearProps: "opacity",
          scrollTrigger: { trigger: s3Section, start: "top 86%", once: true }
        }
      );

      gsap.to(s3FoliageTr, {
        y: isMobile ? 14 : 26,
        rotation: isMobile ? 1.2 : 2,
        ease: "none",
        scrollTrigger: {
          trigger: s3Section,
          start: "top bottom",
          end: "bottom top",
          scrub: smoothScrub
        }
      });
    }

    if (s3Section && stampsGrid && stampCards.length) {
      gsap.fromTo(
        stampCards,
        { y: isMobile ? 18 : 30, opacity: 0, scale: 0.98 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.55,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: stampsGrid, start: "top 86%", once: true }
        }
      );
    }

    const s4Section = document.querySelector(".s-4");
    const aboutSkeleton = document.querySelector(".about-skeleton-img");
    const aboutTitleLines = document.querySelectorAll(".about-title span");
    const aboutPoints = document.querySelectorAll(".about-points li");
    const aboutMarineImgs = document.querySelectorAll(".about-marine-img");

    if (s4Section && aboutSkeleton) {
      gsap.set(aboutSkeleton, { scaleX: isTablet ? -1 : 1 });

      gsap.fromTo(
        aboutSkeleton,
        { y: isMobile ? 14 : 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          ease: "power3.out",
          clearProps: "opacity",
          scrollTrigger: { trigger: s4Section, start: "top 82%", once: true }
        }
      );

      gsap.to(aboutSkeleton, {
        y: isMobile ? -8 : -16,
        ease: "none",
        scrollTrigger: {
          trigger: s4Section,
          start: "top bottom",
          end: "bottom top",
          scrub: smoothScrub
        }
      });
    }

    if (s4Section && aboutTitleLines.length) {
      gsap.fromTo(
        aboutTitleLines,
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: s4Section, start: "top 80%", once: true }
        }
      );
    }

    if (s4Section && aboutPoints.length) {
      gsap.fromTo(
        aboutPoints,
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.5,
          stagger: 0.07,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: ".about-points", start: "top 84%", once: true }
        }
      );
    }

    if (s4Section && aboutMarineImgs.length) {
      gsap.fromTo(
        aboutMarineImgs,
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.12,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: ".about-marine-pair", start: "top 86%", once: true }
        }
      );

      gsap.to(aboutMarineImgs, {
        x: isMobile ? -6 : -14,
        ease: "none",
        scrollTrigger: {
          trigger: ".about-marine-pair",
          start: "top bottom",
          end: "bottom top",
          scrub: smoothScrub
        }
      });
    }

    if (s3Section && s3BottomFossil) {
      gsap.set(s3BottomFossil, { xPercent: -50, y: 0, opacity: 1 });

      gsap.fromTo(
        s3BottomFossil,
        { xPercent: -50, y: isMobile ? 14 : 24, opacity: 0 },
        {
          xPercent: -50,
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: "power2.out",
          clearProps: "opacity",
          scrollTrigger: { trigger: s3Section, start: "bottom 98%", once: true }
        }
      );

      gsap.to(s3BottomFossil, {
        xPercent: -50,
        y: isMobile ? -6 : -14,
        ease: "none",
        scrollTrigger: {
          trigger: s3Section,
          start: "top bottom",
          end: "bottom top",
          scrub: smoothScrub
        }
      });
    }

    const s5Section = document.querySelector(".s-5");
    if (s5Section) {
      const xrTitleLines = s5Section.querySelectorAll(".xr-title span");
      const xrDescItems = s5Section.querySelectorAll(".xr-desc-list li");
      const xrCtaBtn = s5Section.querySelector(".xr-cta-btn, #xrExploreBtn");

      gsap.fromTo(
        s5Section,
        { backgroundPosition: "center 58%" },
        {
          backgroundPosition: "center 42%",
          ease: "none",
          scrollTrigger: {
            trigger: s5Section,
            start: "top bottom",
            end: "bottom top",
            scrub: smoothScrub
          }
        }
      );

      if (xrTitleLines.length) {
        gsap.fromTo(
          xrTitleLines,
          { y: isMobile ? 18 : 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: s5Section, start: "top 82%", once: true }
          }
        );
      }

      if (xrDescItems.length) {
        gsap.fromTo(
          xrDescItems,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.07,
            delay: 0.1,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: s5Section, start: "top 80%", once: true }
          }
        );
      }

      if (xrCtaBtn) {
        gsap.fromTo(
          xrCtaBtn,
          { y: 12, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.5,
            delay: 0.18,
            ease: "back.out(1.5)",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: s5Section, start: "top 80%", once: true }
          }
        );
      }
    }

    const s6Section = document.querySelector(".s-6");
    if (s6Section) {
      const faqTitleLines = s6Section.querySelectorAll(".faq-title span");
      const faqItems = Array.from(s6Section.querySelectorAll(".faq-item"));

      if (faqTitleLines.length) {
        gsap.fromTo(
          faqTitleLines,
          { y: isMobile ? 16 : 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: s6Section, start: "top 84%", once: true }
          }
        );
      }

      if (faqItems.length) {
        gsap.fromTo(
          faqItems,
          { y: isMobile ? 14 : 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.07,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: ".faq-list", start: "top 86%", once: true }
          }
        );
      }
    }

    const footer = document.querySelector(".site-footer");
    if (footer) {
      const footerBgImg = footer.querySelector(".footer-bg-img");
      const footerBrandBlock = footer.querySelector(".footer-brand-block");
      const footerCols = footer.querySelectorAll(".footer-col");
      const footerBottom = footer.querySelector(".footer-bottom");

      if (footerBgImg) {
        gsap.fromTo(
          footerBgImg,
          { y: isMobile ? 10 : 20, scale: 1.02 },
          {
            y: 0,
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: footer,
              start: "top bottom",
              end: "bottom bottom",
              scrub: smoothScrub
            }
          }
        );
      }

      if (footerBrandBlock) {
        gsap.fromTo(
          footerBrandBlock,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: footer, start: "top 88%", once: true }
          }
        );
      }

      if (footerCols.length) {
        gsap.fromTo(
          footerCols,
          { y: isMobile ? 14 : 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.07,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: ".footer-grid", start: "top 88%", once: true }
          }
        );
      }

      if (footerBottom) {
        gsap.fromTo(
          footerBottom,
          { y: 10, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            delay: 0.12,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: footer, start: "top 90%", once: true }
          }
        );
      }
    }
  }

  // 7. الأسئلة الشائعة (FAQ Accordion)
  const s6Section = document.querySelector(".s-6");
  if (s6Section) {
    const faqItems = Array.from(s6Section.querySelectorAll(".faq-item"));

    function animateFaqItem(item, open, instant = false) {
      const trigger = item.querySelector(".faq-trigger");
      const arrow = item.querySelector(".faq-arrow");
      const ansLines = item.querySelector(".faq-ans-lines");
      const paragraphs = item.querySelectorAll(".faq-ans-p");
      const btnBox = item.querySelector(".faq-btn-box");
      const sideNote = item.querySelector(".faq-side-note");

      item.classList.toggle("is-open", open);
      if (trigger) trigger.setAttribute("aria-expanded", String(open));
      if (arrow) arrow.textContent = open ? "↘" : "↗";

      if (ansLines) {
        gsap.killTweensOf(ansLines);
        if (open) {
          ansLines.style.display = "flex";
          gsap.fromTo(
            ansLines,
            { opacity: 0, y: instant ? 0 : 10 },
            {
              opacity: 1,
              y: 0,
              duration: instant ? 0 : 0.32,
              ease: "power2.out",
              clearProps: "transform"
            }
          );
        } else {
          gsap.to(ansLines, {
            opacity: 0,
            y: 6,
            duration: instant ? 0 : 0.2,
            ease: "power2.in",
            onComplete: () => {
              if (!item.classList.contains("is-open")) {
                ansLines.style.display = "none";
              }
            }
          });
        }
      }

      if (paragraphs.length && open && !instant) {
        gsap.killTweensOf(paragraphs);
        gsap.fromTo(
          paragraphs,
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.3,
            stagger: 0.06,
            delay: 0.05,
            ease: "power2.out",
            clearProps: "transform"
          }
        );
      }

      if (btnBox) {
        gsap.killTweensOf(btnBox);
        if (open) {
          btnBox.style.display = "inline-flex";
          gsap.fromTo(
            btnBox,
            { opacity: 0, scale: instant ? 1 : 0.94 },
            {
              opacity: 1,
              scale: 1,
              duration: instant ? 0 : 0.28,
              delay: instant ? 0 : 0.07,
              ease: "back.out(1.6)"
            }
          );
        } else {
          gsap.to(btnBox, {
            opacity: 0,
            scale: 0.95,
            duration: instant ? 0 : 0.16,
            onComplete: () => {
              if (!item.classList.contains("is-open")) {
                btnBox.style.display = "none";
              }
            }
          });
        }
      }

      if (sideNote) {
        gsap.killTweensOf(sideNote);
        gsap.to(sideNote, {
          opacity: open ? 1 : 0,
          y: open ? 0 : 6,
          duration: instant ? 0 : 0.22,
          ease: "power2.out"
        });
      }
    }

    faqItems.forEach((item) => {
      animateFaqItem(item, item.classList.contains("is-open"), true);

      const trigger = item.querySelector(".faq-trigger");
      if (!trigger) return;

      trigger.addEventListener("click", (e) => {
        const clickedBtnBox = e.target.closest(".faq-btn-box");
        if (clickedBtnBox) {
          e.stopPropagation();
          const selector = clickedBtnBox.getAttribute("data-target");
          const targetEl = selector ? document.querySelector(selector) : null;
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
          }
          return;
        }

        const willOpen = !item.classList.contains("is-open");
        faqItems.forEach((other) => {
          if (other !== item && other.classList.contains("is-open")) {
            animateFaqItem(other, false);
          }
        });
        animateFaqItem(item, willOpen);
      });
    });
  }

  const skeleton = document.querySelector(".about-skeleton-img");
  if (skeleton) {
    const mq = window.matchMedia("(max-width: 767px)");
    const applyMobileFlip = () => {
      gsap.set(skeleton, { scaleX: mq.matches ? -1 : 1, overwrite: "auto" });
    };
    applyMobileFlip();

    if (typeof ScrollTrigger !== "undefined") {
      ScrollTrigger.addEventListener("refresh", applyMobileFlip);
    }
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", applyMobileFlip);
    } else {
      window.addEventListener("resize", applyMobileFlip, { passive: true });
    }
  }

  // 8. زر EXPLORE IN AR وبوب أب الـ QR (ديسكتوب = بوب أب، موبايل/آيباد = انتقال مباشر للرابط)
  const openArBtn = document.getElementById("openArQrBtn");
  const arModal = document.getElementById("arQrModal");
  const closeArBtn = document.getElementById("closeArQrBtn");

  function isMobileOrTablet() {
    const ua = navigator.userAgent || navigator.vendor || window.opera || "";
    const mobileRegex = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
    const isIPadOS =
      navigator.platform === "MacIntel" &&
      typeof navigator.maxTouchPoints === "number" &&
      navigator.maxTouchPoints > 1;
    const isSmallViewport = window.innerWidth <= 1024;

    return mobileRegex.test(ua) || isIPadOS || isSmallViewport;
  }

  function openArModal() {
    if (!arModal) return;
    arModal.classList.add("is-open", "active");
    arModal.style.display = "flex";
    arModal.style.opacity = "1";
    arModal.style.visibility = "visible";
    arModal.style.pointerEvents = "auto";
    arModal.setAttribute("aria-hidden", "false");
  }

  function closeArModal() {
    if (!arModal) return;
    arModal.classList.remove("is-open", "active");
    arModal.style.opacity = "0";
    arModal.style.visibility = "hidden";
    arModal.style.pointerEvents = "none";
    arModal.style.display = "none";
    arModal.setAttribute("aria-hidden", "true");
  }

  closeArModal();

  if (openArBtn) {
    openArBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();

      const arUrl = (openArBtn.getAttribute("data-ar-url") || "").trim();

      if (isMobileOrTablet()) {
        if (arUrl) {
          window.location.href = arUrl;
        }
      } else {
        openArModal();
      }
    });
  }

  if (closeArBtn) {
    closeArBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeArModal();
    });
  }

  if (arModal) {
    arModal.addEventListener("click", (e) => {
      if (e.target === arModal) {
        closeArModal();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && arModal && arModal.getAttribute("aria-hidden") === "false") {
      closeArModal();
    }
  });
});
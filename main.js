window.addEventListener("DOMContentLoaded", () => {
  if (typeof gsap === "undefined") return;

  const plugins = [];
  if (typeof ScrollTrigger !== "undefined") plugins.push(ScrollTrigger);
  if (typeof TextPlugin !== "undefined") plugins.push(TextPlugin);
  if (plugins.length) gsap.registerPlugin(...plugins);

  if (typeof ScrollTrigger !== "undefined") {
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  const isMobile = window.matchMedia("(max-width: 767px)").matches;
  const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;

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
  const desktopVrBtn = document.querySelector(".desktop-vr-btn");

  const burgerBtn = document.querySelector(".burger-btn");
  const mobileMenu = document.querySelector(".mobile-menu");
  const mobileNavItems = document.querySelectorAll(".mobile-nav-item");
  const mobileMenuTag = document.querySelector(".mobile-menu-tag");
  const mobileVrCta = document.querySelector(".mobile-vr-cta");
  const line1 = document.querySelector(".burger-line.line-1");
  const line2 = document.querySelector(".burger-line.line-2");
  const line3 = document.querySelector(".burger-line.line-3");

  const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&#%*";

  let scrollIdleTimer = null;
  let virtualScroll = 0;
  let isMenuOpen = false;
  let isDinoDragging = false;

  // ===== تشغيل Lenis لو محمل في الصفحة بدون أخطاء =====
  let lenis = null;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true
    });

    if (typeof ScrollTrigger !== "undefined") {
      lenis.on("scroll", ScrollTrigger.update);
    }

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);
  }

  // ===== النافبار مع السكرول =====
  function activateNavOnScroll() {
    if (!navbar || isMenuOpen) return;
    clearTimeout(scrollIdleTimer);
    navbar.classList.add("is-clear-glass");

    gsap.to(navbar, {
      y: 0,
      duration: 0.3,
      ease: "power3.out",
      overwrite: "auto"
    });

    scrollIdleTimer = setTimeout(() => {
      const currentY = window.scrollY || virtualScroll;
      if (!navbar.matches(":hover") && currentY > 25 && !isMenuOpen) {
        gsap.to(navbar, {
          y: -130,
          duration: 0.4,
          ease: "power2.inOut",
          overwrite: "auto"
        });
      }
    }, 1200);
  }

  function resetNavToTop() {
    if (!navbar) return;
    clearTimeout(scrollIdleTimer);
    navbar.classList.remove("is-clear-glass");
    gsap.to(navbar, {
      y: 0,
      duration: 0.3,
      ease: "power2.out",
      overwrite: "auto"
    });
  }

  window.addEventListener(
    "scroll",
    () => {
      if (window.scrollY <= 25) {
        virtualScroll = 0;
        resetNavToTop();
      } else {
        activateNavOnScroll();
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "wheel",
    (e) => {
      if (window.scrollY > 25) return;
      virtualScroll = Math.max(0, virtualScroll + e.deltaY);
      if (virtualScroll <= 25) {
        resetNavToTop();
      } else {
        activateNavOnScroll();
      }
    },
    { passive: true }
  );

  // ===== تأثير Scramble للنصوص =====
  function scrambleText(element, finalText, duration = 0.35, onDone = null) {
    if (!element) return;
    if (element._scrambleTween) element._scrambleTween.kill();

    const length = finalText.length;
    const progressObj = { value: 0 };

    element._scrambleTween = gsap.to(progressObj, {
      value: 1,
      duration: duration,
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
            const randomChar = glyphs[Math.floor(Math.random() * glyphs.length)];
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

  // ===== تفاعل حروف UNEARTHED =====
  let activeChars = [];
  let charStates = [];
  let scatterTween = null;
  let isPlayingIntro = false;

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
      duration: 0.75,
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
      x: () => gsap.utils.random(isMobile ? -85 : -170, isMobile ? 85 : 170),
      y: () => gsap.utils.random(isMobile ? -110 : -210, isMobile ? 85 : 135),
      rotation: () => gsap.utils.random(-55, 55),
      scale: () => gsap.utils.random(0.45, 1.25),
      opacity: 0,
      ease: "power1.in",
      stagger: { each: 0.02, from: "random" },
      scrollTrigger: {
        id: "hero-scatter",
        trigger: ".s-1",
        start: "top top",
        end: "55% top",
        scrub: isMobile ? 0.35 : 0.75,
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
          `<span class="char" style="display:inline-block;opacity:1;">${char === " " ? "\u00A0" : char}</span>`
      )
      .join("");

    activeChars = Array.from(heroTitle.querySelectorAll(".char"));
    charStates = activeChars.map(() => ({
      fallen: false,
      playing: false,
      resetTimer: null
    }));

    if (playIntro) {
      isPlayingIntro = true;
      const introTl = gsap.timeline({
        onComplete: () => {
          isPlayingIntro = false;
          activeChars.forEach((char) => {
            gsap.set(char, { opacity: 1 });
          });
          bindScrollScatter();
        }
      });

      introTl
        .from(activeChars, {
          y: isMobile ? -140 : -280,
          scale: isMobile ? 1.2 : 1.5,
          opacity: 0,
          duration: isMobile ? 0.65 : 0.85,
          ease: "bounce.out",
          stagger: { each: 0.04, from: "center" }
        })
        .to(
          heroTitle,
          {
            x: isMobile ? -3 : -6,
            duration: 0.05,
            repeat: 4,
            yoyo: true,
            ease: "power1.inOut"
          },
          "-=0.3"
        );
    } else {
      bindScrollScatter();
    }
  }

  function handlePointerMove(clientX, clientY) {
    if (!activeChars.length || isPlayingIntro || isMenuOpen) return;
    if (window.scrollY > 90) return;

    const triggerRadius = isMobile ? 115 : 150;
    const floorY = isMobile ? 140 : 240;

    activeChars.forEach((char, index) => {
      const rect = char.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const diffX = centerX - clientX;
      const diffY = centerY - clientY;
      const distance = Math.hypot(diffX, diffY);
      const state = charStates[index];

      if (distance < triggerRadius) {
        clearTimeout(state.resetTimer);
        char.classList.add("is-active");
        state.playing = true;

        const force = (triggerRadius - distance) / triggerRadius;
        const pushX = (diffX / (distance || 1)) * force * (isMobile ? 65 : 110);
        const spin = (diffX / (distance || 1)) * force * 60 + gsap.utils.random(-20, 20);
        const skew = (diffX / (distance || 1)) * force * 12;

        if (!state.fallen) {
          state.fallen = true;
          gsap.to(char, {
            y: floorY,
            x: pushX,
            rotation: spin,
            skewX: skew,
            scale: 1,
            opacity: 1,
            duration: 0.65,
            ease: "bounce.out",
            overwrite: "auto"
          });
        } else {
          const bounceUp = floorY - force * (isMobile ? 55 : 95);
          gsap.to(char, {
            x: pushX * 1.25,
            y: bounceUp,
            rotation: spin * 1.35,
            skewX: skew,
            scale: 1 + force * 0.18,
            opacity: 1,
            duration: 0.3,
            ease: "power2.out",
            overwrite: "auto"
          });
        }

        state.resetTimer = setTimeout(() => {
          restoreChar(char, state);
        }, 1200);
      } else if (state.playing) {
        clearTimeout(state.resetTimer);
        state.resetTimer = setTimeout(() => {
          restoreChar(char, state);
        }, 450);
      }
    });
  }

  if (heroTitle) {
    const initialTitle = heroTitle.textContent.trim() || "UNEARTHED";
    scrambleText(heroTitle, initialTitle, isMobile ? 0.55 : 0.75, () => {
      initTitleInteractions(true);
    });

    if (!isTouchDevice) {
      document.addEventListener("mousemove", (e) => {
        handlePointerMove(e.clientX, e.clientY);
      });
    } else {
      document.addEventListener(
        "touchmove",
        (e) => {
          if (e.touches && e.touches[0]) {
            handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
          }
        },
        { passive: true }
      );
      document.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches && e.touches[0]) {
            handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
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
              charStates[idx].resetTimer = setTimeout(() => {
                restoreChar(char, charStates[idx]);
              }, 500);
            }
          });
        },
        { passive: true }
      );
    }
  }

  // ===== روابط النافبار في الديسكتوب =====
  navItems.forEach((item) => {
    const targetEl = item.querySelector(".nav-text") || item;
    const originalLabel = targetEl.textContent.trim();

    item.addEventListener("mouseenter", () => {
      scrambleText(targetEl, originalLabel, 0.35);
    });

    item.addEventListener("click", (e) => {
      e.preventDefault();
      navItems.forEach((nav) => nav.classList.remove("active"));
      item.classList.add("active");

      const newHeroWord = item.getAttribute("data-title");
      if (heroTitle && newHeroWord) {
        activeChars = [];
        scrambleText(heroTitle, newHeroWord, 0.65, () => {
          initTitleInteractions(false);
        });
      }
    });
  });

  if (desktopVrBtn) {
    desktopVrBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      if (dinoViewer) {
        try {
          if (dinoViewer.canActivateAR && typeof dinoViewer.activateAR === "function") {
            await dinoViewer.activateAR();
          } else if (typeof dinoViewer.requestFullscreen === "function") {
            await dinoViewer.requestFullscreen();
          }
        } catch (_) {}
      }
    });
  }

  // ===== كتابة الكابشن + زرار SCROLL TO EXPLORE =====
  if (heroCaption && captionTextEl) {
    const rawLines = captionTextEl.innerHTML
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/^[ \t]+/gm, "")
      .trim();

    captionTextEl.innerHTML = "";
    gsap.set(heroCaption, { autoAlpha: 1, y: 12 });
    if (scrollCueEl) gsap.set(scrollCueEl, { autoAlpha: 0, y: 8 });

    const captionTl = gsap.timeline({ delay: 0.45 });

    captionTl.to(heroCaption, {
      y: 0,
      duration: 0.35,
      ease: "power3.out"
    });

    if (typeof TextPlugin !== "undefined") {
      captionTl.to(
        captionTextEl,
        {
          duration: isMobile ? 1.2 : 1.5,
          text: { value: rawLines, delimiter: "" },
          ease: "none",
          onUpdate: function () {
            const current = captionTextEl.textContent;
            if (!current) return;
            const withBreaks = current.replace(/\n/g, "<br>");
            if (this.progress() < 1) {
              const lastChar = withBreaks.slice(-1);
              if (lastChar !== ">" && lastChar !== " ") {
                const randomChar = glyphs[Math.floor(Math.random() * glyphs.length)];
                captionTextEl.innerHTML =
                  withBreaks.slice(0, -1) +
                  `<span class="scramble-accent">${randomChar}</span>` +
                  `<span class="type-cursor">▌</span>`;
                return;
              }
            }
            captionTextEl.innerHTML = withBreaks + `<span class="type-cursor">▌</span>`;
          },
          onComplete: () => {
            captionTextEl.innerHTML =
              rawLines.replace(/\n/g, "<br>") + `<span class="type-cursor">▌</span>`;
          }
        },
        "-=0.1"
      );
    } else {
      const progressObj = { count: 0 };
      captionTl.to(
        progressObj,
        {
          count: rawLines.length,
          duration: isMobile ? 1.2 : 1.5,
          ease: "none",
          onUpdate: function () {
            const idx = Math.floor(progressObj.count);
            const slice = rawLines.slice(0, idx).replace(/\n/g, "<br>");
            if (this.progress() < 1 && slice.length > 0 && slice.slice(-1) !== ">") {
              const randomChar = glyphs[Math.floor(Math.random() * glyphs.length)];
              captionTextEl.innerHTML =
                slice.slice(0, -1) +
                `<span class="scramble-accent">${randomChar}</span>` +
                `<span class="type-cursor">▌</span>`;
            } else {
              captionTextEl.innerHTML = slice + `<span class="type-cursor">▌</span>`;
            }
          },
          onComplete: () => {
            captionTextEl.innerHTML =
              rawLines.replace(/\n/g, "<br>") + `<span class="type-cursor">▌</span>`;
          }
        },
        "-=0.1"
      );
    }

    if (scrollCueEl) {
      captionTl.to(
        scrollCueEl,
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.35,
          ease: "power2.out"
        },
        "-=0.2"
      );
    }
  }

  // ===== النزول للسكشن اللي بعده عند الضغط على [ SCROLL TO EXPLORE ↓ ] =====
  if (scrollCueEl) {
    scrollCueEl.addEventListener("click", (e) => {
      e.preventDefault();
      const href = scrollCueEl.getAttribute("href");
      const targetSection =
        (href && href !== "#" ? document.querySelector(href) : null) ||
        document.querySelector(".s-2");

      if (targetSection) {
        if (lenis) {
          lenis.scrollTo(targetSection, { duration: 1.1 });
        } else {
          targetSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    });
  }

  // ===== قفل حواف الشاشة للتيريكس + التوجيه الأمامي =====
  if (dinoViewer) {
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
        if (isMenuOpen) return;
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

  // ===== حركة GSAP الخاصة بالدايناصور =====
  if (dinoWrapper) {
    gsap.set(dinoWrapper, { xPercent: -50, y: 0, scale: 1 });

    gsap.fromTo(
      dinoWrapper,
      {
        y: isMobile ? 120 : 210,
        opacity: 0
      },
      {
        y: 0,
        opacity: 1,
        duration: isMobile ? 0.9 : 1.25,
        ease: "expo.out",
        delay: 0.45,
        clearProps: "opacity",
        onComplete: () => {
          gsap.to(dinoWrapper, {
            y: isMobile ? -6 : -10,
            scale: 1.012,
            duration: 2.2,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
            paused: isDinoDragging
          });
        }
      }
    );

    if (!isTouchDevice) {
      const dinoX = gsap.quickTo(dinoWrapper, "x", { duration: 0.45, ease: "power3.out" });
      const dinoRot = gsap.quickTo(dinoWrapper, "rotationZ", { duration: 0.45, ease: "power3.out" });

      document.addEventListener("mousemove", (e) => {
        if (isMenuOpen || isDinoDragging) return;
        const normX = (e.clientX / window.innerWidth) * 2 - 1;
        dinoX(normX * 38);
        dinoRot(normX * 2.5);
      });
    }

    if (typeof ScrollTrigger !== "undefined") {
      gsap.to(dinoWrapper, {
        yPercent: isMobile ? 14 : 22,
        ease: "none",
        scrollTrigger: {
          trigger: ".s-1",
          start: "top top",
          end: "bottom top",
          scrub: isMobile ? 0.35 : true
        }
      });
    }
  }

  // ===== دايرة 360° DISCOVER =====
  const badge360 = document.getElementById("badge360") || document.querySelector(".badge-360");
  const badgeRingSvg = badge360 ? badge360.querySelector(".badge-ring-svg") : null;

  if (badge360) {
    if (badgeRingSvg) {
      gsap.to(badgeRingSvg, {
        rotation: 360,
        duration: 18,
        repeat: -1,
        ease: "none"
      });
    }

    badge360.addEventListener("mouseenter", () => {
      gsap.to(badge360, { scale: 1.08, duration: 0.3, ease: "back.out(1.8)" });
    });

    badge360.addEventListener("mouseleave", () => {
      gsap.to(badge360, { scale: 1, duration: 0.3, ease: "power2.out" });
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

  // ===== البرجر مينو =====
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
        .to(line2, { scaleX: 0, opacity: 0, duration: 0.18, ease: "power2.in" }, 0)
        .to(line1, { y: 9, rotate: 45, duration: 0.28, ease: "power3.out" }, 0.05)
        .to(line3, { y: -9, rotate: -45, duration: 0.28, ease: "power3.out" }, 0.05);
    }

    menuTl
      .to(
        mobileMenu,
        {
          autoAlpha: 1,
          clipPath: "circle(150% at calc(100% - 42px) 42px)",
          duration: 0.55,
          ease: "power3.inOut"
        },
        0
      )
      .fromTo(
        mobileMenuTag,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3, ease: "power2.out" },
        "-=0.25"
      )
      .fromTo(
        mobileNavItems,
        { x: -28, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.42, stagger: 0.065, ease: "power3.out" },
        "-=0.2"
      )
      .fromTo(
        mobileVrCta,
        { y: 18, opacity: 0, scale: 0.96 },
        { y: 0, opacity: 1, scale: 1, duration: 0.35, ease: "back.out(1.5)" },
        "-=0.22"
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
      if (isMenuOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    mobileNavItems.forEach((item) => {
      item.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        mobileNavItems.forEach((el) => el.classList.remove("active"));
        item.classList.add("active");
        closeMenu();
      });
    });

    if (mobileVrCta) {
      mobileVrCta.addEventListener("click", async (e) => {
        e.preventDefault();
        closeMenu();

        if (dinoViewer) {
          try {
            if (dinoViewer.canActivateAR && typeof dinoViewer.activateAR === "function") {
              await dinoViewer.activateAR();
            } else if (typeof dinoViewer.requestFullscreen === "function") {
              await dinoViewer.requestFullscreen();
            }
          } catch (_) {}
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isMenuOpen) {
        closeMenu();
      }
    });
  }

  // ===== حركة GSAP لسيكشن .s-2 =====
  if (typeof ScrollTrigger !== "undefined") {
    const s2Section = document.querySelector(".s-2");
    const s2Title = document.querySelector(".s-2 h2");
    const s2Left = document.querySelector(".evo-detail-left");
    const s2Center = document.querySelector(".evo-detail-center");
    const s2Right = document.querySelector(".evo-detail-right");
    const s2AirImg = document.querySelector(".evo-air-img");
    const s2MarineImg = document.querySelector(".evo-marine-img");
    const s2MammothAbs = document.querySelector(".s2-mammoth-abs");

    if (s2Section && s2Title) {
      gsap.from(s2Title, {
        y: isMobile ? 22 : 36,
        opacity: 0,
        duration: 0.65,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: s2Section,
          start: "top 82%",
          once: true
        }
      });
    }

    const s2Cols = [s2Left, s2Center, s2Right].filter(Boolean);
    if (s2Section && s2Cols.length) {
      gsap.from(s2Cols, {
        y: isMobile ? 20 : 32,
        opacity: 0,
        duration: 0.6,
        stagger: 0.12,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".evo-detail-block",
          start: "top 80%",
          once: true
        }
      });
    }

    if (s2AirImg) {
      gsap.to(s2AirImg, {
        y: -6,
        x: 4,
        duration: 2.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut"
      });
    }

    if (s2MarineImg) {
      gsap.to(s2MarineImg, {
        x: 6,
        duration: 2.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut"
      });
    }

    if (s2Section && s2MammothAbs) {
      gsap.fromTo(
        s2MammothAbs,
        {
          opacity: 0,
          x: isMobile ? 0 : 36
        },
        {
          opacity: 1,
          x: 0,
          duration: 0.8,
          ease: "power3.out",
          clearProps: "opacity",
          scrollTrigger: {
            trigger: s2Section,
            start: "top 78%",
            once: true
          }
        }
      );
    }
  }
});

const eraButtons = document.querySelectorAll(".evo-era-btn");
const eraPanels = document.querySelectorAll("[data-era-panel]");
const mammothViewer = document.getElementById("s2-mammoth-viewer");
const s2MammothBox = document.querySelector(".s2-mammoth-abs");
const s2AirImg = document.querySelector(".evo-air-img");
const s2MarineImg = document.querySelector(".evo-marine-img");
const s2SectionEl = document.querySelector(".s-2");

let activeEraTween = null;

function runInteractiveEraGSAP(selectedEra, orbitValue) {
  if (activeEraTween) {
    activeEraTween.kill();
  }

  eraButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-era") === selectedEra);
  });

  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  activeEraTween = tl;

  eraPanels.forEach((panel) => {
    const panelEra = panel.getAttribute("data-era-panel");
    panel.classList.remove("is-dimmed", "is-highlighted");

    if (selectedEra === "all") {
      tl.to(
        panel,
        {
          opacity: 1,
          scale: 1,
          duration: 0.35,
          clearProps: "transform"
        },
        0
      );
    } else if (panelEra === selectedEra) {
      panel.classList.add("is-highlighted");
      tl.to(
        panel,
        {
          opacity: 1,
          scale: 1.02,
          duration: 0.35
        },
        0
      );
    } else {
      panel.classList.add("is-dimmed");
      tl.to(
        panel,
        {
          opacity: 0.35,
          scale: 0.985,
          duration: 0.35
        },
        0
      );
    }
  });

  if (mammothViewer && orbitValue) {
    mammothViewer.setAttribute("camera-orbit", orbitValue);
  }

  if (s2MammothBox) {
    s2MammothBox.classList.toggle("is-focused", selectedEra === "ice");
    tl.fromTo(
      s2MammothBox,
      { opacity: 0.75 },
      {
        opacity: 1,
        duration: 0.45,
        clearProps: "opacity"
      },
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

    panel.addEventListener("mousemove", (e) => {
      const rect = panel.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const relY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      setX(relX * 8);
      setY(relY * 6);
    });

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

    imgEl.addEventListener("mousemove", (e) => {
      const rect = imgEl.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const relY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      imgX(relX * (idx === 0 ? 12 : 14));
      imgY(relY * 8);
      imgRot(relX * (idx === 0 ? 5 : -4));
    });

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
if (typeof ScrollTrigger !== "undefined") {
  const s2Section = document.querySelector(".s-2");
  const s2Title = document.querySelector(".s-2 h2");
  const s2Left = document.querySelector(".evo-detail-left");
  const s2Center = document.querySelector(".evo-detail-center");
  const s2Right = document.querySelector(".evo-detail-right");
  const s2AirImg = document.querySelector(".evo-air-img");
  const s2MarineImg = document.querySelector(".evo-marine-img");
  const s2MammothAbs = document.querySelector(".s2-mammoth-abs");

  // 1. كشف تحريري للعنوان من الأسفل مع clip-path
  if (s2Section && s2Title) {
    gsap.fromTo(
      s2Title,
      {
        yPercent: isMobile ? 45 : 70,
        opacity: 0,
        clipPath: "inset(0% 0% 100% 0%)"
      },
      {
        yPercent: 0,
        opacity: 1,
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 0.85,
        ease: "power4.out",
        clearProps: "transform,opacity,clipPath",
        scrollTrigger: {
          trigger: s2Section,
          start: "top 82%",
          once: true
        }
      }
    );
  }

  // 2. دخول متتابع للأعمدة الثلاثة بعمق وإمالة خفيفة
  const s2Cols = [s2Left, s2Center, s2Right].filter(Boolean);
  if (s2Cols.length) {
    gsap.fromTo(
      s2Cols,
      {
        y: isMobile ? 28 : 48,
        skewY: isMobile ? 0 : 2,
        opacity: 0
      },
      {
        y: 0,
        skewY: 0,
        opacity: 1,
        duration: 0.75,
        stagger: 0.14,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".evo-detail-block",
          start: "top 80%",
          once: true
        }
      }
    );
  }

  // 3. حركة طيران ناعمة للـ Pterosaur (الزاحف الطائر)
  if (s2AirImg) {
    gsap.to(s2AirImg, {
      y: -8,
      x: 6,
      rotation: 2,
      duration: 2.4,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });
  }

  // 4. حركة انسيابية للـ Marine Reptile (الكائن البحري)
  if (s2MarineImg) {
    gsap.to(s2MarineImg, {
      x: 8,
      y: 3,
      rotation: -1.5,
      duration: 2.8,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    });
  }

  // 5. دخول لموديل الماموث + Parallax خفيف مرتبط بالسكرول مع الحفاظ على translateY(-50%)
  if (s2Section && s2MammothAbs) {
    gsap.fromTo(
      s2MammothAbs,
      {
        opacity: 0,
        x: isMobile ? 0 : 45
      },
      {
        opacity: 1,
        x: 0,
        duration: 0.9,
        ease: "power3.out",
        clearProps: "opacity",
        scrollTrigger: {
          trigger: s2Section,
          start: "top 80%",
          once: true
        }
      }
    );

    gsap.to(s2MammothAbs, {
      y: isMobile ? -14 : -28,
      ease: "none",
      scrollTrigger: {
        trigger: s2Section,
        start: "top bottom",
        end: "bottom top",
        scrub: isMobile ? 0.45 : 0.85
      }
    });
  }
}


const s2MammothViewer =
  document.getElementById("s2-mammoth-viewer") ||
  document.querySelector(".s2-mammoth-abs model-viewer");

if (s2MammothViewer) {
  const setMobileFrontOrbit = () => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    s2MammothViewer.cameraOrbit = "0deg 82deg 85%";
    if (typeof s2MammothViewer.jumpCameraToGoal === "function") {
      s2MammothViewer.jumpCameraToGoal();
    }
  };

  if (s2MammothViewer.loaded) {
    setMobileFrontOrbit();
  }
  s2MammothViewer.addEventListener("load", setMobileFrontOrbit);
  window.addEventListener("resize", setMobileFrontOrbit, { passive: true });
}
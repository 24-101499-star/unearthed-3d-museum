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

    window.addEventListener("pointerup", () => { isEdgeLocked = false; }, { passive: true });
    window.addEventListener("pointercancel", () => { isEdgeLocked = false; }, { passive: true });
  }

  if (dinoWrapper) {
    gsap.set(dinoWrapper, { xPercent: -50 });

    gsap.from(dinoWrapper, {
      y: isMobile ? 140 : 240,
      opacity: 0,
      duration: isMobile ? 0.95 : 1.35,
      ease: "expo.out",
      delay: 0.65
    });

    if (!isTouchDevice) {
      const dinoX = gsap.quickTo(dinoWrapper, "x", { duration: 0.45, ease: "power3.out" });
      const dinoY = gsap.quickTo(dinoWrapper, "y", { duration: 0.45, ease: "power3.out" });
      const dinoRot = gsap.quickTo(dinoWrapper, "rotationZ", { duration: 0.45, ease: "power3.out" });
      const dinoScale = gsap.quickTo(dinoWrapper, "scale", { duration: 0.5, ease: "power2.out" });

      document.addEventListener("mousemove", (e) => {
        if (isMenuOpen) return;
        const normX = (e.clientX / window.innerWidth) * 2 - 1;
        const normY = (e.clientY / window.innerHeight) * 2 - 1;
        const centerProximity = 1 - Math.min(Math.hypot(normX, normY), 1);

        dinoX(normX * 55);
        dinoY(normY * 25);
        dinoRot(normX * 4);
        dinoScale(1 + centerProximity * 0.1);
      });
    }

    if (typeof ScrollTrigger !== "undefined") {
      gsap.to(dinoWrapper, {
        yPercent: isMobile ? 20 : 32,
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

    const toggleMenu = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isMenuOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    };

    burgerBtn.addEventListener("click", toggleMenu);

    mobileNavItems.forEach((item) => {
      item.addEventListener("click", (e) => {
        e.preventDefault();
        mobileNavItems.forEach((el) => el.classList.remove("active"));
        item.classList.add("active");

        const newTitle = item.getAttribute("data-title");
        if (heroTitle && newTitle) {
          heroTitle.textContent = newTitle;
          activeChars = [];
          scrambleText(heroTitle, newTitle, 0.55, () => {
            initTitleInteractions(false);
          });
        }
        closeMenu();
      });
    });

    if (mobileVrCta) {
      mobileVrCta.addEventListener("click", async (e) => {
        e.preventDefault();
        closeMenu();

        if (dinoViewer) {
          dinoViewer.scrollIntoView({ behavior: "smooth", block: "center" });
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
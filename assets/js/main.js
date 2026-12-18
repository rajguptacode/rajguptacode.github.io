(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------ */
  /* Year                                                                */
  /* ------------------------------------------------------------------ */

  $$("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  /* ------------------------------------------------------------------ */
  /* Local time — Asia/Kolkata                                           */
  /* ------------------------------------------------------------------ */

  const clockEls = $$("[data-clock]");
  if (clockEls.length) {
    const timeFormat = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    const tick = () => {
      const time = timeFormat.format(new Date());
      clockEls.forEach((el) => {
        el.textContent = time;
      });
    };

    tick();
    window.setInterval(tick, 30000);
  }

  /* ------------------------------------------------------------------ */
  /* Scroll progress + nav state                                         */
  /* ------------------------------------------------------------------ */

  const progressBar = $(".progress span");
  const nav = $("#nav");
  const hero = $("[data-hero]");
  const visuals = $$(".visual");
  const contactSection = $("#contact");
  const contactMark = $(".contact-mark");
  let scrollQueued = false;

  const navLinks = $$(".nav-link");
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? $(id) : null;
    })
    .filter(Boolean);

  const timeline = $(".timeline");

  const updateTimeline = () => {
    if (!timeline) return;

    const rect = timeline.getBoundingClientRect();
    const viewport = window.innerHeight;
    const progress = Math.min(
      1,
      Math.max(0, (viewport * 0.88 - rect.top) / (rect.height + viewport * 0.3))
    );

    timeline.style.setProperty("--fill", `${(progress * 100).toFixed(1)}%`);
  };

  const updateActiveLink = () => {
    const probe = window.innerHeight * 0.34;
    let current = null;

    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= probe && rect.bottom > probe) current = section;
    });

    navLinks.forEach((link) => {
      const isActive = Boolean(current) && link.getAttribute("href") === `#${current.id}`;
      link.classList.toggle("active", isActive);
      if (isActive) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  const mockOffset = (rect, viewport) => {
    const center = rect.top + rect.height / 2;
    return Math.min(1, Math.max(-1, (center - viewport / 2) / (viewport / 2)));
  };

  const updateScrollMotion = (y) => {
    if (reduceMotion) return;

    const viewport = window.innerHeight;

    // Read every rect before writing any custom property (no write→read recalc).
    // Measure .visual / #contact rather than the transformed children so the
    // parallax offset never feeds back into its own rect.
    const heroRect = hero ? hero.getBoundingClientRect() : null;
    const visualRects = visuals.map((visual) => visual.getBoundingClientRect());
    const contactRect = contactSection ? contactSection.getBoundingClientRect() : null;

    if (hero && heroRect) {
      const heroVisible = heroRect.bottom > 0 && heroRect.top < viewport;
      hero.classList.toggle("is-away", !heroVisible);
      if (heroVisible) {
        hero.style.setProperty("--shy", `${Math.max(-80, y * -0.12).toFixed(2)}px`);
        hero.style.setProperty("--shx", "0px");
      }
    }

    visuals.forEach((visual, index) => {
      const rect = visualRects[index];
      if (rect.bottom < 0 || rect.top > viewport) return;
      const py = mockOffset(rect, viewport) * -16;
      visual.style.setProperty("--py", `${py.toFixed(2)}px`);
    });

    if (contactMark && contactRect && contactRect.bottom > 0 && contactRect.top < viewport) {
      const py = Math.min(50, Math.max(-50, mockOffset(contactRect, viewport) * -50));
      contactMark.style.setProperty("--py", `${py.toFixed(2)}px`);
    }
  };

  const onScroll = () => {
    const y = window.scrollY;

    if (nav) nav.classList.toggle("scrolled", y > 24);

    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, (y / max) * 100) : 0;
      progressBar.style.width = `${pct}%`;
    }

    updateActiveLink();
    updateTimeline();
    updateScrollMotion(y);
    scrollQueued = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollQueued) {
        window.requestAnimationFrame(onScroll);
        scrollQueued = true;
      }
    },
    { passive: true }
  );

  window.addEventListener("resize", updateTimeline, { passive: true });

  onScroll();

  /* ------------------------------------------------------------------ */
  /* Mobile menu                                                         */
  /* ------------------------------------------------------------------ */

  const menuBtn = $(".menu-btn");
  const mobileMenu = $("#mobile-menu");

  const menuIsOpen = () => document.body.classList.contains("menu-open");

  const setMenu = (open) => {
    const wasOpen = menuIsOpen();
    document.body.classList.toggle("menu-open", open);
    document.body.style.overflow = open ? "hidden" : "";

    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    if (mobileMenu) mobileMenu.setAttribute("aria-hidden", String(!open));

    if (open) {
      const firstLink = $("a", mobileMenu);
      if (firstLink) {
        window.setTimeout(() => {
          if (menuIsOpen()) firstLink.focus();
        }, 30);
      }
    } else if (wasOpen && menuBtn) {
      menuBtn.focus();
    }
  };

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", () => {
      setMenu(!menuIsOpen());
    });

    $$("a", mobileMenu).forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("keydown", (event) => {
      if (!menuIsOpen()) return;

      if (event.key === "Escape") {
        setMenu(false);
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = [menuBtn, ...$$("a, button", mobileMenu)].filter(
        (el) => el && el.getClientRects().length
      );
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 980 && menuIsOpen()) {
        setMenu(false);
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Reveal on scroll                                                    */
  /* ------------------------------------------------------------------ */

  const reveals = $$(".reveal");
  const countFormat = new Intl.NumberFormat("en-IN");

  const countUp = (scope) => {
    const el = $("[data-count]", scope);
    if (!el || el.dataset.counted) return;
    el.dataset.counted = "1";

    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;

    const render = (value) => {
      el.textContent = `₹${countFormat.format(value)}`;
    };

    if (reduceMotion) {
      render(target);
      return;
    }

    const duration = 1600;
    const start = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      render(Math.round(target * eased));
      if (t < 1) window.requestAnimationFrame(step);
    };

    window.requestAnimationFrame(step);
  };

  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => {
      el.classList.add("is-visible");
      countUp(el);
    });
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          countUp(entry.target);
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    reveals.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------ */
  /* Pointer choreography                                                */
  /* ------------------------------------------------------------------ */

  $$(".shruti-wave i").forEach((bar, index) => {
    bar.style.setProperty("--i", String(index));
  });

  if (!reduceMotion) {
    if (hero) {
      let heroFrame;

      hero.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch" || heroFrame) return;

        heroFrame = window.requestAnimationFrame(() => {
          const rect = hero.getBoundingClientRect();
          const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
          const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));

          hero.style.setProperty("--mx", `${(x * 100).toFixed(2)}%`);
          hero.style.setProperty("--my", `${(y * 100).toFixed(2)}%`);
          hero.style.setProperty("--hx", `${((x - 0.5) * 18).toFixed(2)}px`);
          hero.style.setProperty("--hy", `${((y - 0.5) * 12).toFixed(2)}px`);

          heroFrame = null;
        });
      });

      hero.addEventListener("pointerleave", () => {
        if (heroFrame) {
          window.cancelAnimationFrame(heroFrame);
          heroFrame = null;
        }
        hero.style.setProperty("--hx", "0px");
        hero.style.setProperty("--hy", "0px");
      });
    }

    $$("[data-tilt]").forEach((el) => {
      let frame;

      el.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch" || frame) return;

        frame = window.requestAnimationFrame(() => {
          const rect = el.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width;
          const y = (event.clientY - rect.top) / rect.height;
          const strength = el.classList.contains("hero-card") ? 3.2 : 4.5;

          el.style.setProperty("--rx", `${((0.5 - y) * strength * 2).toFixed(2)}deg`);
          el.style.setProperty("--ry", `${((x - 0.5) * strength * 2).toFixed(2)}deg`);
          el.style.setProperty("--gx", `${(x * 100).toFixed(2)}%`);
          el.style.setProperty("--gy", `${(y * 100).toFixed(2)}%`);

          frame = null;
        });
      });

      el.addEventListener("pointerleave", () => {
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = null;
        }
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });

    $$("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;

        const rect = el.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width - 0.5) * 10;
        const y = ((event.clientY - rect.top) / rect.height - 0.5) * 8;

        el.style.setProperty("--mag-x", `${x.toFixed(2)}px`);
        el.style.setProperty("--mag-y", `${y.toFixed(2)}px`);
      });

      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--mag-x", "0px");
        el.style.setProperty("--mag-y", "0px");
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Copy email                                                          */
  /* ------------------------------------------------------------------ */

  const copyBtn = $("[data-copy]");
  const toast = $(".toast");

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      const field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();

      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (fallbackError) {
        copied = false;
      }

      field.remove();
      return copied;
    }
  };

  if (copyBtn && toast) {
    let timer;

    copyBtn.addEventListener("click", async () => {
      const copied = await copyText(copyBtn.dataset.copy || "");
      if (!copied) return;

      const label = $("span", copyBtn);
      const original = label ? label.textContent : "Copy email";

      copyBtn.classList.add("copied");
      copyBtn.setAttribute("aria-label", "Email copied to clipboard");
      if (label) label.textContent = "Copied";

      toast.textContent = "Email copied — talk soon.";
      toast.classList.add("show");

      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtn.removeAttribute("aria-label");
        if (label) label.textContent = original;
        toast.classList.remove("show");
      }, 2400);
    });
  }
})();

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
  let scrollQueued = false;

  const navLinks = $$(".nav-link");
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? $(id) : null;
    })
    .filter(Boolean);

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
    });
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

  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    reveals.forEach((el) => revealObserver.observe(el));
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

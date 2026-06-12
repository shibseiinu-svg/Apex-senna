/* APEX Issue 07: scroll choreography.
   GSAP + ScrollTrigger are loaded globally from vendor/. */

gsap.registerPlugin(ScrollTrigger);

const mm = gsap.matchMedia();
const EASE = "power4.out";

/* ---------- Preloader + hero intro ---------- */

function intro(reduced) {
  const preloader = document.querySelector(".preloader");
  let seen = false;
  try {
    const last = Number(localStorage.getItem("apex-intro")) || 0;
    seen = Date.now() - last < 3600000;
    localStorage.setItem("apex-intro", String(Date.now()));
  } catch {
    /* storage unavailable: play the intro every time */
  }

  if (reduced || seen) {
    preloader.remove();
    return;
  }

  const tl = gsap.timeline({
    defaults: { ease: EASE },
    onComplete: () => preloader.remove(),
  });

  tl.to(".preloader__letter", {
    y: 0,
    duration: 0.7,
    stagger: 0.07,
  })
    .to(".preloader__letter", {
      y: "-110%",
      duration: 0.55,
      stagger: 0.05,
      delay: 0.35,
      ease: "power3.in",
    })
    .to(preloader, { yPercent: -100, duration: 0.65, ease: "power3.inOut" }, "-=0.25")
    .from(".hero__img, .hero__canvas", { scale: 1.07, duration: 1.6, ease: "power2.out" }, "-=0.55")
    .from(".hero__letter", { yPercent: 105, duration: 0.9, stagger: 0.08 }, "<0.1")
    .from(".hero__cover-line .line__inner", { yPercent: 110, duration: 0.8, stagger: 0.1 }, "<0.25")
    .from(".hero__sub, .hero__cover-line .btn", { opacity: 0, y: 18, duration: 0.6, stagger: 0.1 }, "<0.3")
    .from(".nav", { y: -16, opacity: 0, duration: 0.5 }, "<");
}

/* ---------- Nav: hide on scroll down, frost when scrolled ---------- */

function navBehaviour() {
  const nav = document.getElementById("nav");
  ScrollTrigger.create({
    start: "top -80",
    onUpdate(self) {
      nav.classList.toggle("is-hidden", self.direction === 1 && self.scroll() > 300);
      nav.classList.toggle("is-scrolled", self.scroll() > 80);
    },
  });
}

/* ---------- Hero: parallax drift on scroll ---------- */

function heroParallax() {
  gsap.to(".hero__masthead", {
    yPercent: -60,
    opacity: 0.25,
    ease: "none",
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      end: "bottom top",
      scrub: true,
    },
  });
  gsap.to(".hero__cover-line", {
    yPercent: 35,
    opacity: 0,
    ease: "none",
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      end: "70% top",
      scrub: true,
    },
  });
}

/* ---------- Manifesto: word-by-word scrub reveal ---------- */

function manifesto() {
  const el = document.querySelector(".manifesto__text");
  el.innerHTML = el.textContent
    .trim()
    .split(/\s+/)
    .map((w) => `<span class="word">${w}</span>`)
    .join(" ");

  gsap.to(".manifesto__text .word", {
    opacity: 1,
    stagger: 0.06,
    ease: "none",
    scrollTrigger: {
      trigger: ".manifesto",
      start: "top 75%",
      end: "bottom 55%",
      scrub: 0.4,
    },
  });
}

/* ---------- Story: clip reveal + inner parallax ---------- */

function story() {
  gsap.to(".reveal-img", {
    clipPath: "inset(0 0 0% 0)",
    duration: 1.3,
    ease: "power4.inOut",
    scrollTrigger: {
      trigger: ".story",
      start: "top 65%",
      once: true,
    },
  });
  gsap.fromTo(
    ".story__media img",
    { scale: 1.25 },
    {
      scale: 1,
      ease: "none",
      scrollTrigger: {
        trigger: ".story__media",
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    }
  );
  gsap.from(".story__copy > *", {
    opacity: 0,
    y: 30,
    duration: 0.8,
    ease: EASE,
    stagger: 0.1,
    scrollTrigger: {
      trigger: ".story__copy",
      start: "top 70%",
      once: true,
    },
  });
}

/* ---------- Numbers: count-up on enter ---------- */

function numbers() {
  document.querySelectorAll(".stat__num").forEach((el) => {
    const target = Number(el.dataset.count);
    const comma = el.dataset.format === "comma";
    const proxy = { v: 0 };
    gsap.to(proxy, {
      v: target,
      duration: 1.8,
      ease: "power3.out",
      scrollTrigger: {
        trigger: el,
        start: "top 85%",
        once: true,
      },
      onUpdate() {
        const n = Math.round(proxy.v);
        el.textContent = comma ? n.toLocaleString("en-GB") : String(n);
      },
    });
  });

  gsap.from(".stat", {
    opacity: 0,
    y: 26,
    duration: 0.7,
    ease: EASE,
    stagger: 0.08,
    scrollTrigger: {
      trigger: ".numbers__grid",
      start: "top 80%",
      once: true,
    },
  });
}

/* ---------- Aero: pinned zoom + caption ---------- */

function aero() {
  gsap.fromTo(
    ".aero__img",
    { scale: 1.18 },
    {
      scale: 1,
      ease: "none",
      scrollTrigger: {
        trigger: ".aero",
        start: "top top",
        end: "bottom bottom",
        scrub: 0.5,
      },
    }
  );
  gsap.to(".aero__line", {
    opacity: 1,
    y: 0,
    stagger: 0.18,
    ease: "none",
    scrollTrigger: {
      trigger: ".aero",
      start: "25% bottom",
      end: "60% bottom",
      scrub: true,
    },
  });
}

/* ---------- Gallery: horizontal pan (desktop only) ---------- */

function gallery() {
  const track = document.querySelector(".gallery__track");
  const distance = () => track.scrollWidth - window.innerWidth;

  gsap.to(track, {
    x: () => -distance(),
    ease: "none",
    scrollTrigger: {
      trigger: ".gallery",
      start: "top top",
      end: () => `+=${distance()}`,
      pin: true,
      scrub: 1,
      invalidateOnRefresh: true,
    },
  });
}

/* ---------- Line reveals (quote, closing) ---------- */

function lineReveals() {
  document.querySelectorAll(".quote, .closing").forEach((section) => {
    const lines = section.querySelectorAll(".line__inner");
    if (!lines.length) return;
    gsap.from(lines, {
      yPercent: 110,
      duration: 0.9,
      ease: EASE,
      stagger: 0.1,
      scrollTrigger: {
        trigger: section,
        start: "top 70%",
        once: true,
      },
    });
    gsap.from(section.querySelectorAll(".quote__cite, .closing__sub, .closing .btn"), {
      opacity: 0,
      y: 20,
      duration: 0.7,
      ease: EASE,
      stagger: 0.1,
      delay: 0.3,
      scrollTrigger: {
        trigger: section,
        start: "top 70%",
        once: true,
      },
    });
  });
}

/* ---------- Magnetic buttons (fine pointers only) ---------- */

function magnetic() {
  document.querySelectorAll(".magnetic").forEach((btn) => {
    const xTo = gsap.quickTo(btn, "x", { duration: 0.4, ease: "power3.out" });
    const yTo = gsap.quickTo(btn, "y", { duration: 0.4, ease: "power3.out" });
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
    });
    btn.addEventListener("pointerleave", () => {
      xTo(0);
      yTo(0);
    });
  });
}

/* ---------- Wire-up ---------- */

intro(window.matchMedia("(prefers-reduced-motion: reduce)").matches);

mm.add(
  {
    desktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
    mobile: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
    reduced: "(prefers-reduced-motion: reduce)",
  },
  (ctx) => {
    const { desktop, reduced } = ctx.conditions;

    if (reduced) return;

    navBehaviour();
    heroParallax();
    manifesto();
    story();
    numbers();
    aero();
    lineReveals();
    if (desktop) {
      gallery();
      magnetic();
    }
  }
);

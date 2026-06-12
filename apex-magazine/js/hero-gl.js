/* APEX Issue 07: WebGL hero.
   Cover-fit image plane with cursor-reactive heat-haze displacement
   and velocity-driven RGB shift. Falls back to the plain <img> when
   WebGL is unavailable or reduced motion is requested. */

import * as THREE from "../vendor/three.module.min.js";

const canvas = document.querySelector(".hero__canvas");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = window.matchMedia("(pointer: coarse)").matches;

if (canvas && !reduced) init();

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    canvas.remove();
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uTex: { value: null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uImgRes: { value: new THREE.Vector2(1, 1) },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uVel: { value: 0 },
    uTime: { value: 0 },
    uScroll: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uTex;
      uniform vec2 uRes;
      uniform vec2 uImgRes;
      uniform vec2 uMouse;
      uniform float uVel;
      uniform float uTime;
      uniform float uScroll;

      /* background-size: cover */
      vec2 coverUv(vec2 uv) {
        float canvasAspect = uRes.x / uRes.y;
        float imgAspect = uImgRes.x / uImgRes.y;
        vec2 scale = (canvasAspect > imgAspect)
          ? vec2(1.0, imgAspect / canvasAspect)
          : vec2(canvasAspect / imgAspect, 1.0);
        return (uv - 0.5) * scale + 0.5;
      }

      void main() {
        vec2 uv = vUv;

        /* slight zoom-out as the page scrolls away */
        float zoom = 1.0 + uScroll * 0.12;
        uv = (uv - 0.5) / zoom + 0.5;

        /* idle heat haze */
        uv.x += sin(uv.y * 14.0 + uTime * 0.55) * 0.0016;
        uv.y += cos(uv.x * 12.0 + uTime * 0.45) * 0.0013;

        /* cursor displacement bulge */
        vec2 toMouse = uv - uMouse;
        float aspect = uRes.x / uRes.y;
        toMouse.x *= aspect;
        float d = length(toMouse);
        float influence = smoothstep(0.42, 0.0, d) * uVel;
        vec2 dir = d > 0.0001 ? normalize(toMouse) : vec2(0.0);
        dir.x /= aspect;
        uv -= dir * influence * 0.055;

        vec2 cuv = coverUv(uv);

        /* velocity-driven chromatic split around the cursor */
        vec2 shift = dir * influence * 0.012;
        float r = texture2D(uTex, cuv + shift).r;
        float g = texture2D(uTex, cuv).g;
        float b = texture2D(uTex, cuv - shift).b;

        gl_FragColor = vec4(r, g, b, 1.0);
      }
    `,
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  new THREE.TextureLoader().load("assets/img/hero.jpg", (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    uniforms.uTex.value = tex;
    uniforms.uImgRes.value.set(tex.image.naturalWidth, tex.image.naturalHeight);
    running = true;
  });

  /* sizing */
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
  }
  resize();
  window.addEventListener("resize", resize);

  /* pointer tracking with trailing + velocity decay */
  const target = new THREE.Vector2(0.5, 0.5);
  let velBoost = 0;

  if (!coarse) {
    const hero = document.querySelector(".hero");
    hero.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width;
      const ny = 1.0 - (e.clientY - r.top) / r.height;
      velBoost = Math.min(
        velBoost + Math.hypot(nx - target.x, ny - target.y) * 4.0,
        1.6
      );
      target.set(nx, ny);
    });
  }

  /* scroll progress drives the zoom uniform (GSAP is global) */
  if (window.ScrollTrigger) {
    ScrollTrigger.create({
      trigger: ".hero",
      start: "top top",
      end: "bottom top",
      scrub: true,
      onUpdate: (self) => {
        uniforms.uScroll.value = self.progress;
      },
    });
  }

  /* render only while the hero is on screen; gsap.ticker itself pauses
     in genuinely hidden tabs, so no document.hidden gate is needed */
  let running = false;
  let inView = true;

  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
    },
    { threshold: 0 }
  ).observe(canvas);

  /* GSAP's ticker keeps firing in throttled/embedded contexts where a
     bare requestAnimationFrame loop never runs. */
  gsap.ticker.add((time, deltaMs) => {
    if (!running || !inView) return;

    const dt = Math.min(deltaMs / 1000, 0.05);
    uniforms.uTime.value += dt;

    if (coarse) {
      /* gentle autonomous drift on touch devices */
      const t = uniforms.uTime.value * 0.18;
      target.set(0.5 + Math.sin(t) * 0.3, 0.5 + Math.cos(t * 1.3) * 0.22);
      velBoost = 0.35;
    }

    uniforms.uMouse.value.lerp(target, 1 - Math.pow(0.0015, dt));
    velBoost *= Math.pow(0.12, dt);
    uniforms.uVel.value += (velBoost - uniforms.uVel.value) * (1 - Math.pow(0.002, dt));

    renderer.render(scene, camera);
  });
}

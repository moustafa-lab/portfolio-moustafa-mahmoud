/**
 * Interactive 3D Background Scene (Three.js r149)
 * ---------------------------------------------------------------------------
 * - Floating glowing particle field with cursor repulsion
 * - Low-poly geometric solids (Icosahedron, Torus Knot, Octahedron) + wireframes
 * - Smooth mouse & touch parallax (gyroscope-free), scroll-linked camera & color shift
 * - Light/Dark theme synchronization, reduced-motion support, visibility pause,
 *   capped pixel ratio (<= 2), full resource disposal, and safe CSS gradient fallback
 */

(function () {
  "use strict";

  var canvas = document.getElementById("bg-canvas");
  if (!canvas) return;

  function markNoWebGL() {
    document.documentElement.classList.add("no-webgl");
  }

  function isWebGLAvailable() {
    try {
      var testCanvas = document.createElement("canvas");
      return !!(
        window.WebGLRenderingContext &&
        (testCanvas.getContext("webgl") || testCanvas.getContext("experimental-webgl"))
      );
    } catch (e) {
      return false;
    }
  }

  if (typeof window.THREE === "undefined" || !isWebGLAvailable()) {
    markNoWebGL();
    window.Background3D = {
      setTheme: function () {},
      destroy: function () {}
    };
    return;
  }

  var THREE = window.THREE;

  // Theme Palettes matching CSS Design Tokens
  var THEME_PALETTES = {
    light: {
      fog: 0xfaf7f0,
      ambient: 0xfaf7f0,
      keyLight: 0xfff5ea,
      rimLight: 0xb17457,
      icoSolid: 0xd8d2c2,
      icoWire: 0xb17457,
      torusSolid: 0xb17457,
      torusWire: 0x4a4947,
      octaSolid: 0xd8d2c2,
      octaWire: 0x8e583e,
      particleA: 0xb17457,
      particleB: 0x4a4947,
      particleC: 0xd8d2c2,
      scrollAccent: 0x8e583e
    },
    dark: {
      fog: 0x000000,
      ambient: 0x412d15,
      keyLight: 0xe1dcc9,
      rimLight: 0x412d15,
      icoSolid: 0x1f150c,
      icoWire: 0xe1dcc9,
      torusSolid: 0x412d15,
      torusWire: 0xe1dcc9,
      octaSolid: 0x1f150c,
      octaWire: 0x412d15,
      particleA: 0xe1dcc9,
      particleB: 0x412d15,
      particleC: 0xb8af96,
      scrollAccent: 0xe1dcc9
    }
  };

  var currentTheme = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  var reducedMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var prefersReducedMotion = reducedMotionQuery ? reducedMotionQuery.matches : false;
  var isMobile = window.innerWidth < 768;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: !isMobile,
      powerPreference: "high-performance"
    });
  } catch (err) {
    markNoWebGL();
    window.Background3D = {
      setTheme: function () {},
      destroy: function () {}
    };
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  var scene = new THREE.Scene();
  var palette = THEME_PALETTES[currentTheme];
  scene.fog = new THREE.FogExp2(palette.fog, 0.032);

  var camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 14);

  // Soft Lighting
  var ambientLight = new THREE.AmbientLight(palette.ambient, currentTheme === "dark" ? 1.15 : 1.35);
  scene.add(ambientLight);

  var keyLight = new THREE.DirectionalLight(palette.keyLight, currentTheme === "dark" ? 1.35 : 1.1);
  keyLight.position.set(7, 9, 10);
  scene.add(keyLight);

  var rimLight = new THREE.PointLight(palette.rimLight, currentTheme === "dark" ? 2.4 : 1.5, 45);
  rimLight.position.set(-8, -5, 6);
  scene.add(rimLight);

  // Generate soft circular particle texture (avoid external assets)
  function createParticleTexture() {
    var size = 64;
    var texCanvas = document.createElement("canvas");
    texCanvas.width = size;
    texCanvas.height = size;
    var ctx = texCanvas.getContext("2d");
    var gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
    gradient.addColorStop(0.35, "rgba(255, 255, 255, 0.72)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    var texture = new THREE.CanvasTexture(texCanvas);
    return texture;
  }

  var particleTexture = createParticleTexture();

  // Low-Poly Geometric Primitives Group
  var shapesGroup = new THREE.Group();
  scene.add(shapesGroup);

  function createLayeredMesh(geometry, solidColor, wireColor, opacity) {
    var group = new THREE.Group();
    var solidMat = new THREE.MeshStandardMaterial({
      color: solidColor,
      roughness: 0.58,
      metalness: 0.18,
      flatShading: true,
      transparent: true,
      opacity: opacity
    });
    var wireMat = new THREE.MeshBasicMaterial({
      color: wireColor,
      wireframe: true,
      transparent: true,
      opacity: currentTheme === "dark" ? 0.36 : 0.42
    });
    var solidMesh = new THREE.Mesh(geometry, solidMat);
    var wireMesh = new THREE.Mesh(geometry, wireMat);
    wireMesh.scale.setScalar(1.015);
    group.add(solidMesh);
    group.add(wireMesh);
    return {
      group: group,
      solidMat: solidMat,
      wireMat: wireMat
    };
  }

  // 1. Icosahedron
  var icoGeo = new THREE.IcosahedronGeometry(2.15, 0);
  var ico = createLayeredMesh(icoGeo, palette.icoSolid, palette.icoWire, 0.78);
  ico.group.position.set(4.8, 1.8, -2.5);
  shapesGroup.add(ico.group);

  // 2. Torus Knot
  var torusGeo = new THREE.TorusKnotGeometry(1.45, 0.38, 64, 8, 2, 3);
  var torus = createLayeredMesh(torusGeo, palette.torusSolid, palette.torusWire, 0.7);
  torus.group.position.set(-5.0, -1.7, -3.4);
  shapesGroup.add(torus.group);

  // 3. Octahedron
  var octaGeo = new THREE.OctahedronGeometry(1.55, 0);
  var octa = createLayeredMesh(octaGeo, palette.octaSolid, palette.octaWire, 0.8);
  octa.group.position.set(0.5, -3.5, -5.2);
  shapesGroup.add(octa.group);

  // Particle Field
  var particleCount = isMobile ? 280 : 800;
  var particleGeo = new THREE.BufferGeometry();
  var basePositions = new Float32Array(particleCount * 3);
  var positions = new Float32Array(particleCount * 3);
  var colors = new Float32Array(particleCount * 3);
  var phases = new Float32Array(particleCount);
  var colorSlots = new Uint8Array(particleCount);

  var tempColor = new THREE.Color();

  for (var i = 0; i < particleCount; i++) {
    var i3 = i * 3;
    var x = (Math.random() - 0.5) * 28;
    var y = (Math.random() - 0.5) * 20;
    var z = (Math.random() - 0.5) * 18 - 2;

    basePositions[i3] = x;
    basePositions[i3 + 1] = y;
    basePositions[i3 + 2] = z;

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    phases[i] = Math.random() * Math.PI * 2;
    colorSlots[i] = i % 3;
  }

  function applyParticleColors(pal) {
    var cA = new THREE.Color(pal.particleA);
    var cB = new THREE.Color(pal.particleB);
    var cC = new THREE.Color(pal.particleC);
    for (var j = 0; j < particleCount; j++) {
      var j3 = j * 3;
      var slot = colorSlots[j];
      var picked = slot === 0 ? cA : (slot === 1 ? cB : cC);
      colors[j3] = picked.r;
      colors[j3 + 1] = picked.g;
      colors[j3 + 2] = picked.b;
    }
    if (particleGeo.attributes.color) {
      particleGeo.attributes.color.needsUpdate = true;
    }
  }

  applyParticleColors(palette);

  particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  var particleMat = new THREE.PointsMaterial({
    size: isMobile ? 0.24 : 0.21,
    map: particleTexture,
    vertexColors: true,
    transparent: true,
    opacity: currentTheme === "dark" ? 0.86 : 0.72,
    depthWrite: false,
    blending: currentTheme === "dark" ? THREE.AdditiveBlending : THREE.NormalBlending
  });

  var particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // Interactive State
  var targetPointer = { x: 0, y: 0 };
  var smoothPointer = { x: 0, y: 0 };
  var worldPointer = new THREE.Vector3(0, 0, 0);
  var targetScroll = 0;
  var smoothScroll = 0;
  var rafId = null;
  var isDestroyed = false;
  var startTime = performance.now();
  var lastTime = startTime;

  function updateScrollProgress() {
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    targetScroll = docHeight > 0 ? Math.min(Math.max(window.scrollY / docHeight, 0), 1) : 0;
    if (prefersReducedMotion) {
      smoothScroll = targetScroll;
      applyFrameTransform(0);
      renderer.render(scene, camera);
    }
  }

  function onPointerMove(clientX, clientY) {
    targetPointer.x = (clientX / window.innerWidth) * 2 - 1;
    targetPointer.y = -((clientY / window.innerHeight) * 2 - 1);
  }

  function handleMouseMove(e) {
    onPointerMove(e.clientX, e.clientY);
  }

  function handleTouchMove(e) {
    if (e.touches && e.touches.length > 0) {
      onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }

  function handleResize() {
    if (isDestroyed) return;
    isMobile = window.innerWidth < 768;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (prefersReducedMotion) {
      renderer.render(scene, camera);
    }
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (!prefersReducedMotion && !isDestroyed) {
      lastTime = performance.now();
      loop(lastTime);
    }
  }

  function applyTheme(theme) {
    currentTheme = theme === "dark" ? "dark" : "light";
    var pal = THEME_PALETTES[currentTheme];

    scene.fog.color.setHex(pal.fog);
    ambientLight.color.setHex(pal.ambient);
    ambientLight.intensity = currentTheme === "dark" ? 1.15 : 1.35;
    keyLight.color.setHex(pal.keyLight);
    keyLight.intensity = currentTheme === "dark" ? 1.35 : 1.1;
    rimLight.color.setHex(pal.rimLight);
    rimLight.intensity = currentTheme === "dark" ? 2.4 : 1.5;

    ico.solidMat.color.setHex(pal.icoSolid);
    ico.wireMat.color.setHex(pal.icoWire);
    ico.wireMat.opacity = currentTheme === "dark" ? 0.36 : 0.42;

    torus.solidMat.color.setHex(pal.torusSolid);
    torus.wireMat.color.setHex(pal.torusWire);
    torus.wireMat.opacity = currentTheme === "dark" ? 0.36 : 0.42;

    octa.solidMat.color.setHex(pal.octaSolid);
    octa.wireMat.color.setHex(pal.octaWire);
    octa.wireMat.opacity = currentTheme === "dark" ? 0.36 : 0.42;

    particleMat.opacity = currentTheme === "dark" ? 0.86 : 0.72;
    particleMat.blending = currentTheme === "dark" ? THREE.AdditiveBlending : THREE.NormalBlending;
    particleMat.needsUpdate = true;

    applyParticleColors(pal);

    if (prefersReducedMotion) {
      renderer.render(scene, camera);
    }
  }

  function applyFrameTransform(elapsedSec) {
    var pal = THEME_PALETTES[currentTheme];
    var scrollAngle = smoothScroll * Math.PI * 1.4;

    // Smooth camera parallax + scroll arc
    var camX = smoothPointer.x * 1.15 + Math.sin(scrollAngle) * 1.8;
    var camY = smoothPointer.y * 0.85 - smoothScroll * 2.2;
    var camZ = 14 - Math.sin(smoothScroll * Math.PI) * 2.4;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(0, -smoothScroll * 1.4, -2.5);

    // Subtle color shift on rim light across sections
    tempColor.setHex(pal.rimLight).lerp(new THREE.Color(pal.scrollAccent), smoothScroll);
    rimLight.color.copy(tempColor);

    // Gentle shape motion & scroll rotation
    shapesGroup.rotation.y = smoothScroll * 0.85 + smoothPointer.x * 0.14;
    shapesGroup.rotation.x = smoothPointer.y * 0.1;

    ico.group.rotation.x = elapsedSec * 0.14 + smoothScroll * 1.6;
    ico.group.rotation.y = elapsedSec * 0.2 + smoothScroll * 1.2;
    ico.group.position.y = 1.8 + Math.sin(elapsedSec * 0.5) * 0.35 - smoothScroll * 1.6;

    torus.group.rotation.x = elapsedSec * 0.12 - smoothScroll * 1.4;
    torus.group.rotation.y = elapsedSec * 0.17 + smoothScroll * 1.8;
    torus.group.position.y = -1.7 + Math.cos(elapsedSec * 0.45) * 0.35 + smoothScroll * 1.2;

    octa.group.rotation.y = elapsedSec * 0.24 + smoothScroll * 2.1;
    octa.group.rotation.z = elapsedSec * 0.15;
    octa.group.position.x = 0.5 + Math.sin(smoothScroll * Math.PI) * 2.2;
  }

  function updateParticles(elapsedSec) {
    // Map smoothPointer to world space near z=0 for gentle particle repulsion
    worldPointer.set(smoothPointer.x * 9.5, smoothPointer.y * 6.5 - smoothScroll * 1.4, 0);
    var posAttr = particleGeo.attributes.position;
    var posArr = posAttr.array;
    var repelRadius = 3.8;
    var repelRadiusSq = repelRadius * repelRadius;

    for (var i = 0; i < particleCount; i++) {
      var i3 = i * 3;
      var phase = phases[i];
      var targetX = basePositions[i3] + Math.sin(elapsedSec * 0.35 + phase) * 0.32;
      var targetY = basePositions[i3 + 1] + Math.cos(elapsedSec * 0.3 + phase) * 0.28;
      var targetZ = basePositions[i3 + 2];

      var dx = targetX - worldPointer.x;
      var dy = targetY - worldPointer.y;
      var distSq = dx * dx + dy * dy;

      if (distSq < repelRadiusSq && distSq > 0.0001) {
        var dist = Math.sqrt(distSq);
        var force = (1 - dist / repelRadius) * 1.45;
        targetX += (dx / dist) * force;
        targetY += (dy / dist) * force;
      }

      // Smooth lerp toward displaced target
      posArr[i3] += (targetX - posArr[i3]) * 0.075;
      posArr[i3 + 1] += (targetY - posArr[i3 + 1]) * 0.075;
      posArr[i3 + 2] += (targetZ - posArr[i3 + 2]) * 0.075;
    }

    posAttr.needsUpdate = true;
    particles.rotation.y = smoothScroll * 0.22 + elapsedSec * 0.018;
  }

  function loop(now) {
    if (isDestroyed || document.hidden || prefersReducedMotion) return;
    rafId = requestAnimationFrame(loop);

    var dt = Math.min((now - lastTime) * 0.001, 0.05);
    lastTime = now;
    var elapsedSec = (now - startTime) * 0.001;

    var lerpFactor = 1 - Math.pow(0.02, dt);
    smoothPointer.x += (targetPointer.x - smoothPointer.x) * lerpFactor;
    smoothPointer.y += (targetPointer.y - smoothPointer.y) * lerpFactor;
    smoothScroll += (targetScroll - smoothScroll) * lerpFactor;

    applyFrameTransform(elapsedSec);
    updateParticles(elapsedSec);

    renderer.render(scene, camera);
  }

  function handleReducedMotionChange(e) {
    prefersReducedMotion = e.matches;
    if (prefersReducedMotion) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      smoothPointer.x = 0;
      smoothPointer.y = 0;
      smoothScroll = targetScroll;
      applyFrameTransform(0);
      renderer.render(scene, camera);
    } else if (!document.hidden && !isDestroyed) {
      lastTime = performance.now();
      loop(lastTime);
    }
  }

  function destroy() {
    if (isDestroyed) return;
    isDestroyed = true;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener("mousemove", handleMouseMove);
    window.removeEventListener("touchstart", handleTouchMove);
    window.removeEventListener("touchmove", handleTouchMove);
    window.removeEventListener("scroll", updateScrollProgress);
    window.removeEventListener("resize", handleResize);
    window.removeEventListener("pagehide", destroy);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    if (reducedMotionQuery && reducedMotionQuery.removeEventListener) {
      reducedMotionQuery.removeEventListener("change", handleReducedMotionChange);
    }

    icoGeo.dispose();
    ico.solidMat.dispose();
    ico.wireMat.dispose();
    torusGeo.dispose();
    torus.solidMat.dispose();
    torus.wireMat.dispose();
    octaGeo.dispose();
    octa.solidMat.dispose();
    octa.wireMat.dispose();
    particleGeo.dispose();
    particleMat.dispose();
    particleTexture.dispose();
    renderer.dispose();
  }

  // Event Listeners
  window.addEventListener("mousemove", handleMouseMove, { passive: true });
  window.addEventListener("touchstart", handleTouchMove, { passive: true });
  window.addEventListener("touchmove", handleTouchMove, { passive: true });
  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  window.addEventListener("resize", handleResize);
  window.addEventListener("pagehide", destroy);
  document.addEventListener("visibilitychange", handleVisibilityChange);
  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener("change", handleReducedMotionChange);
  }

  // Initial Draw
  updateScrollProgress();
  applyFrameTransform(0);
  renderer.render(scene, camera);

  if (!prefersReducedMotion && !document.hidden) {
    lastTime = performance.now();
    loop(lastTime);
  }

  window.Background3D = {
    setTheme: applyTheme,
    destroy: destroy
  };
})();

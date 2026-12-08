/**
 * HemoMatch — Three.js 3D Biconcave Red Blood Cell Scene
 * Uses the Evans-Fung parametric erythrocyte geometry with a custom GLSL
 * simplex-noise displacement and grainy/fuzzy crimson-to-black shader.
 * Scroll-driven via MotionRuntime + GSAP ScrollTrigger with smooth exponential damping.
 */

window.BloodCellScene = {
  renderer: null,
  scene: null,
  camera: null,
  group: null,
  mesh: null,
  points: null,
  material: null,
  pointsMaterial: null,
  geometry: null,
  pointsGeometry: null,
  rafId: null,
  isPaused: false,
  isLandingMode: true,
  lastTime: 0,
  elapsed: 0,
  initialized: false,

  // Keyframe scroll progress (0..1 on landing page)
  scrollProgress: 0,

  // Current & target transform/shader states for smooth damping
  current: {
    x: 0.15,
    y: 0.0,
    rotX: 0.92,
    rotY: -0.45,
    rotZ: 0.22,
    scale: 1.0,
    noiseAmp: 0.036,
    opacity: 1.0,
    pointerX: 0,
    pointerY: 0
  },

  target: {
    x: 0.15,
    y: 0.0,
    rotX: 0.92,
    rotY: -0.45,
    rotZ: 0.22,
    scale: 1.0,
    noiseAmp: 0.036,
    opacity: 1.0
  },

  init() {
    if (this.initialized) return;
    const canvas = document.getElementById('rbcWebglCanvas');
    if (!canvas || !window.THREE) return;

    this.initialized = true;
    const isMobile = window.innerWidth < 768;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: !isMobile,
        powerPreference: 'high-performance'
      });
    } catch (err) {
      console.warn('WebGL unavailable, skipping 3D blood cell:', err);
      return;
    }

    const maxDpr = isMobile ? 1.5 : 1.75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      36,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      50
    );
    this.camera.position.set(0, 0, 5.4);

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.buildBiconcaveMesh(isMobile);
    this.buildFuzzyPointCloud(isMobile);
    this.updateBaseScale();
    this.applyScrollPose(0);

    // Sync current immediately on first load so it doesn't fly in from zero
    Object.assign(this.current, this.target);
    this.syncGroupTransforms();

    this.bindEvents();

    if (window.MotionRuntime && MotionRuntime.reducedMotion) {
      this.renderOnce();
    } else {
      this.startLoop();
    }
  },

  /**
   * Generates a closed C-infinity biconcave disc using Evans-Fung coefficients:
   * x = R * sin(v) * cos(u)
   * z = R * sin(v) * sin(u)
   * y = 0.5 * R * cos(v) * (c0 + c1 * sin^2(v) + c2 * sin^4(v))
   */
  createBiconcaveGeometry(radialSegs, angularSegs) {
    const c0 = 0.207;
    const c1 = 2.003;
    const c2 = -1.123;
    const radius = 1.0;

    const vertCount = (radialSegs + 1) * (angularSegs + 1);
    const positions = new Float32Array(vertCount * 3);
    const radialAttr = new Float32Array(vertCount);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];

    let ptr = 0;
    let uvPtr = 0;
    let radPtr = 0;

    for (let i = 0; i <= radialSegs; i++) {
      const v = (i / radialSegs) * Math.PI;
      const sinV = Math.sin(v);
      const cosV = Math.cos(v);
      const r2 = sinV * sinV;
      const r4 = r2 * r2;
      const y = 0.5 * radius * cosV * (c0 + c1 * r2 + c2 * r4);

      for (let j = 0; j <= angularSegs; j++) {
        const u = (j / angularSegs) * Math.PI * 2;
        const x = radius * sinV * Math.cos(u);
        const z = radius * sinV * Math.sin(u);

        positions[ptr++] = x;
        positions[ptr++] = y;
        positions[ptr++] = z;

        radialAttr[radPtr++] = sinV;
        uvs[uvPtr++] = j / angularSegs;
        uvs[uvPtr++] = i / radialSegs;
      }
    }

    for (let i = 0; i < radialSegs; i++) {
      for (let j = 0; j < angularSegs; j++) {
        const a = i * (angularSegs + 1) + j;
        const b = a + angularSegs + 1;
        const c = a + 1;
        const d = b + 1;
        indices.push(a, b, c);
        indices.push(c, b, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aRadial', new THREE.BufferAttribute(radialAttr, 1));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  },

  buildBiconcaveMesh(isMobile) {
    const radialSegs = isMobile ? 38 : 68;
    const angularSegs = isMobile ? 64 : 116;
    this.geometry = this.createBiconcaveGeometry(radialSegs, angularSegs);

    const vertexShader = /* glsl */ `
      attribute float aRadial;
      uniform float uTime;
      uniform float uNoiseAmp;
      varying vec3 vNormalView;
      varying vec3 vPositionLocal;
      varying vec3 vViewDir;
      varying float vRadial;
      varying float vNoise;

      // Compact 3D hash-based value noise for smooth organic displacement
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.1, 0.1));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(
            mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
            mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x),
            f.y
          ),
          mix(
            mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
            mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x),
            f.y
          ),
          f.z
        );
      }

      void main() {
        vRadial = aRadial;
        vec3 pos = position;

        float n1 = noise3(pos * 3.8 + vec3(uTime * 0.25, uTime * 0.18, -uTime * 0.2));
        float n2 = noise3(pos * 9.5 - vec3(uTime * 0.35, 0.0, uTime * 0.3));
        float disp = (n1 * 0.65 + n2 * 0.35 - 0.5) * 2.0;

        vNoise = n1 * 0.6 + n2 * 0.4;
        pos += normal * disp * uNoiseAmp;
        vPositionLocal = pos;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `;

    const fragmentShader = /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vNormalView;
      varying vec3 vPositionLocal;
      varying vec3 vViewDir;
      varying float vRadial;
      varying float vNoise;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float hash31(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.13, 0.27, 0.41));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float grainNoise(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(
            mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
            mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x),
            f.y
          ),
          mix(
            mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
            mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x),
            f.y
          ),
          f.z
        );
      }

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewDir);

        // Multi-scale grainy cellular surface (velvety/porous, zero plastic sheen)
        float macroGrain = grainNoise(vPositionLocal * 14.0 + vec3(0.0, uTime * 0.08, 0.0));
        float fineGrain = grainNoise(vPositionLocal * 42.0);
        float screenStipple = hash21(gl_FragCoord.xy * 0.85 + fract(uTime * 0.03));

        // Biconcave depth falloff: near-black concave dimple -> deep crimson rim (#B3333F)
        float dimpleMask = smoothstep(0.18, 0.84, vRadial);

        // Soft matte wrap lighting from upper-right & rim edge
        vec3 lightDir1 = normalize(vec3(0.55, 0.65, 0.55));
        vec3 lightDir2 = normalize(vec3(-0.65, -0.35, 0.4));
        float wrap1 = clamp((dot(N, lightDir1) + 0.45) / 1.45, 0.0, 1.0);
        float wrap2 = clamp((dot(N, lightDir2) + 0.3) / 1.3, 0.0, 1.0);

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.1);

        // Core palette: near-black dimple to #B3333F rim
        vec3 blackCore = vec3(0.020, 0.004, 0.008);
        vec3 darkCrimson = vec3(0.36, 0.055, 0.085);
        vec3 rimCrimson = vec3(0.702, 0.200, 0.247); // #B3333F

        float rimIntensity = clamp(dimpleMask * (0.48 + 0.52 * wrap1) + fresnel * 0.42 + wrap2 * 0.14, 0.0, 1.0);
        vec3 baseCol = mix(blackCore, darkCrimson, smoothstep(0.08, 0.55, rimIntensity));
        baseCol = mix(baseCol, rimCrimson, smoothstep(0.45, 0.96, rimIntensity));

        // Grainy cellular modulation (point-cloud / fuzzy displaced look)
        float grainFactor = mix(0.62, 1.24, macroGrain * 0.55 + fineGrain * 0.30 + vNoise * 0.15);
        grainFactor *= mix(0.86, 1.12, screenStipple);
        vec3 finalColor = baseCol * grainFactor;

        // Soft fuzzy edge feathering via Fresnel + stipple
        float edgeFade = 1.0 - smoothstep(0.72, 1.0, fresnel) * (0.45 + 0.35 * (1.0 - fineGrain));
        float alpha = clamp(edgeFade * uOpacity, 0.0, 1.0);

        gl_FragColor = vec4(finalColor, alpha);
      }
    `;

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uNoiseAmp: { value: 0.036 },
        uOpacity: { value: 1.0 }
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: true
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.group.add(this.mesh);
  },

  /**
   * Adds a delicate fuzzy cloud of crimson micro-particles clinging to the
   * biconcave surface so the silhouette has a genuine grainy/point-cloud aura.
   */
  buildFuzzyPointCloud(isMobile) {
    const count = isMobile ? 900 : 2200;
    const c0 = 0.207;
    const c1 = 2.003;
    const c2 = -1.123;

    const positions = new Float32Array(count * 3);
    const radials = new Float32Array(count);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Bias slightly toward rim where crimson texture is richest
      const u = Math.random() * Math.PI * 2;
      const vBase = Math.acos(2 * Math.random() - 1);
      const sinV = Math.sin(vBase);
      const cosV = Math.cos(vBase);
      const r2 = sinV * sinV;
      const r4 = r2 * r2;

      const jitter = 1.0 + (Math.random() - 0.5) * 0.075;
      const x = sinV * Math.cos(u) * jitter;
      const z = sinV * Math.sin(u) * jitter;
      const y = 0.5 * cosV * (c0 + c1 * r2 + c2 * r4) * jitter;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      radials[i] = sinV;
      seeds[i] = Math.random();
    }

    this.pointsGeometry = new THREE.BufferGeometry();
    this.pointsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.pointsGeometry.setAttribute('aRadial', new THREE.BufferAttribute(radials, 1));
    this.pointsGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.pointsMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 1.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) }
      },
      vertexShader: /* glsl */ `
        attribute float aRadial;
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        varying float vRadial;

        void main() {
          vRadial = aRadial;
          vec3 pos = position;
          float drift = sin(uTime * 0.7 + aSeed * 6.2831) * 0.022;
          pos += normalize(pos + vec3(0.001)) * drift;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = (1.8 + aSeed * 1.9) * uPixelRatio * (5.2 / max(1.0, -mvPos.z));
          vAlpha = smoothstep(0.25, 0.9, aRadial) * (0.35 + aSeed * 0.45);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vAlpha;
        varying float vRadial;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float soft = 1.0 - smoothstep(0.1, 0.5, dist);
          vec3 col = mix(vec3(0.25, 0.04, 0.06), vec3(0.75, 0.22, 0.28), vRadial);
          gl_FragColor = vec4(col, soft * vAlpha * 0.75 * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false
    });

    this.points = new THREE.Points(this.pointsGeometry, this.pointsMaterial);
    this.group.add(this.points);
  },

  updateBaseScale() {
    if (!this.camera) return;
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const isMobile = window.innerWidth < 768;
    // Target ~42-45% of viewport height on desktop, ~34% on mobile
    this.baseScale = isMobile ? Math.min(1.05, aspect * 1.65) : 1.32;
  },

  setLandingMode(isLanding) {
    this.isLandingMode = isLanding;
    if (isLanding) {
      this.applyScrollPose(this.scrollProgress);
    } else {
      // Calmer low-opacity ambient corner pose for functional & Math Lab pages
      const isMobile = window.innerWidth < 768;
      this.target.x = isMobile ? 0.55 : 1.55;
      this.target.y = isMobile ? 0.65 : 0.42;
      this.target.rotX = 0.85;
      this.target.rotY = -0.35;
      this.target.rotZ = 0.15;
      this.target.scale = (this.baseScale || 1.2) * (isMobile ? 0.42 : 0.48);
      this.target.noiseAmp = 0.02;
      this.target.opacity = 0.22;
    }

    if (window.MotionRuntime && MotionRuntime.reducedMotion) {
      Object.assign(this.current, this.target);
      this.syncGroupTransforms();
      this.renderOnce();
    }
  },

  /**
   * Smoothly interpolates cell pose across landing sections:
   * 0.00 -> Hero (tilted ellipse, ~42-45% viewport height, center)
   * 0.26 -> Screen 2: BLOOD / DONATION (face-on circle showing dark dimple)
   * 0.52 -> Screen 3: Live Network Telemetry (three-quarter drift right)
   * 0.76 -> Screen 4: FAQ (receded off-axis behind dark panel)
   * 1.00 -> Screen 5: Closing CTA + Footer (fades gently)
   */
  applyScrollPose(progress) {
    this.scrollProgress = Math.max(0, Math.min(1, progress));
    if (!this.isLandingMode) return;

    const isMobile = window.innerWidth < 768;
    const base = this.baseScale || 1.3;

    const stops = [
      {
        t: 0.0,
        x: isMobile ? 0.05 : 0.18,
        y: isMobile ? 0.12 : 0.0,
        rotX: 0.92,
        rotY: -0.46,
        rotZ: 0.22,
        scale: base * 1.0,
        noiseAmp: 0.036,
        opacity: 1.0
      },
      {
        t: 0.26,
        x: 0.0,
        y: 0.0,
        rotX: 1.48,   // Face-on disc showing dark dimple inside crimson rim
        rotY: 0.04,
        rotZ: -0.14,
        scale: base * (isMobile ? 0.95 : 1.12),
        noiseAmp: 0.042,
        opacity: 0.96
      },
      {
        t: 0.54,
        x: isMobile ? 0.0 : 0.95,
        y: isMobile ? -0.12 : 0.04,
        rotX: 0.68,
        rotY: 0.74,
        rotZ: 0.36,
        scale: base * 0.82,
        noiseAmp: 0.046,
        opacity: isMobile ? 0.42 : 0.78
      },
      {
        t: 0.78,
        x: isMobile ? -0.25 : -0.82,
        y: -0.12,
        rotX: 1.18,
        rotY: -0.62,
        rotZ: -0.28,
        scale: base * 0.76,
        noiseAmp: 0.032,
        opacity: 0.48
      },
      {
        t: 1.0,
        x: isMobile ? 0.15 : 0.72,
        y: 0.18,
        rotX: 0.52,
        rotY: 0.35,
        rotZ: 0.12,
        scale: base * 0.65,
        noiseAmp: 0.028,
        opacity: 0.26
      }
    ];

    let segA = stops[0];
    let segB = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (this.scrollProgress >= stops[i].t && this.scrollProgress <= stops[i + 1].t) {
        segA = stops[i];
        segB = stops[i + 1];
        break;
      }
    }

    const span = Math.max(0.0001, segB.t - segA.t);
    const localT = (this.scrollProgress - segA.t) / span;
    // Smoothstep easing between stops
    const e = localT * localT * (3 - 2 * localT);

    const lerp = (a, b) => a + (b - a) * e;
    this.target.x = lerp(segA.x, segB.x);
    this.target.y = lerp(segA.y, segB.y);
    this.target.rotX = lerp(segA.rotX, segB.rotX);
    this.target.rotY = lerp(segA.rotY, segB.rotY);
    this.target.rotZ = lerp(segA.rotZ, segB.rotZ);
    this.target.scale = lerp(segA.scale, segB.scale);
    this.target.noiseAmp = lerp(segA.noiseAmp, segB.noiseAmp);
    this.target.opacity = lerp(segA.opacity, segB.opacity);
  },

  bindEvents() {
    window.addEventListener('resize', () => {
      if (!this.renderer || !this.camera) return;
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      const isMobile = w < 768;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
      this.renderer.setSize(w, h, false);
      this.updateBaseScale();
      this.setLandingMode(this.isLandingMode);
      if (window.MotionRuntime && MotionRuntime.reducedMotion) {
        this.renderOnce();
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pause();
      } else {
        this.resume();
      }
    });

    if (window.MotionRuntime) {
      MotionRuntime.onScroll((_e, progress) => {
        if (this.isLandingMode) {
          this.applyScrollPose(progress);
        }
      });

      MotionRuntime.onReducedMotionChange((isReduced) => {
        if (isReduced) {
          this.pause();
          Object.assign(this.current, this.target);
          this.syncGroupTransforms();
          this.renderOnce();
        } else {
          this.resume();
        }
      });
    }
  },

  syncGroupTransforms() {
    if (!this.group || !this.material) return;
    this.group.position.set(this.current.x, this.current.y, 0);
    this.group.rotation.set(
      this.current.rotX + this.current.pointerY * 0.11,
      this.current.rotY + this.current.pointerX * 0.14,
      this.current.rotZ
    );
    this.group.scale.setScalar(this.current.scale);

    this.material.uniforms.uNoiseAmp.value = this.current.noiseAmp;
    this.material.uniforms.uOpacity.value = this.current.opacity;
    if (this.pointsMaterial) {
      this.pointsMaterial.uniforms.uOpacity.value = this.current.opacity;
    }
  },

  startLoop() {
    if (this.rafId || this.isPaused) return;
    this.lastTime = performance.now();

    const tick = (now) => {
      if (this.isPaused) {
        this.rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;

      // Frame-rate independent exponential smoothing
      const damp = 1 - Math.exp(-6.5 * dt);
      const c = this.current;
      const t = this.target;

      c.x += (t.x - c.x) * damp;
      c.y += (t.y - c.y) * damp;
      c.rotX += (t.rotX - c.rotX) * damp;
      c.rotY += (t.rotY - c.rotY) * damp;
      c.rotZ += (t.rotZ - c.rotZ) * damp;
      c.scale += (t.scale - c.scale) * damp;
      c.noiseAmp += (t.noiseAmp - c.noiseAmp) * damp;
      c.opacity += (t.opacity - c.opacity) * damp;

      // Subtle desktop pointer parallax & gentle idle breathing
      const ptr = (window.MotionRuntime && MotionRuntime.pointer) || { x: 0, y: 0 };
      const pointerDamp = 1 - Math.exp(-4.5 * dt);
      c.pointerX += ((this.isLandingMode ? ptr.x : 0) - c.pointerX) * pointerDamp;
      c.pointerY += ((this.isLandingMode ? ptr.y : 0) - c.pointerY) * pointerDamp;

      const idleSpin = this.isLandingMode ? Math.sin(this.elapsed * 0.45) * 0.035 : Math.sin(this.elapsed * 0.25) * 0.015;
      this.syncGroupTransforms();
      this.group.rotation.z += idleSpin;

      if (this.material) {
        this.material.uniforms.uTime.value = this.elapsed;
      }
      if (this.pointsMaterial) {
        this.pointsMaterial.uniforms.uTime.value = this.elapsed;
      }

      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  },

  renderOnce() {
    if (!this.renderer || !this.scene || !this.camera) return;
    this.syncGroupTransforms();
    this.renderer.render(this.scene, this.camera);
  },

  pause() {
    this.isPaused = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  },

  resume() {
    if (window.MotionRuntime && MotionRuntime.reducedMotion) return;
    this.isPaused = false;
    this.startLoop();
  },

  dispose() {
    this.pause();
    if (this.geometry) this.geometry.dispose();
    if (this.pointsGeometry) this.pointsGeometry.dispose();
    if (this.material) this.material.dispose();
    if (this.pointsMaterial) this.pointsMaterial.dispose();
    if (this.renderer) this.renderer.dispose();
    this.initialized = false;
  }
};

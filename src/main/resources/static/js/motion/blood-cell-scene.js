/**
 * HemoMatch — Photorealistic Three.js 3D Biconcave Red Blood Cell
 * - Evans-Fung C-infinity parametric erythrocyte geometry (120x200 desktop)
 * - Analytical vertex normal recomputation under 3D Simplex organic displacement
 * - Linear-space PBR-inspired biological shader:
 *     * Concave cavity ambient occlusion (deep dark pit)
 *     * Multi-octave 3D Simplex + cellular membrane micro-fold normal relief
 *     * Hemoglobin subsurface scattering (SSS) & wrapped studio key/rim lighting
 *     * Velvety Oren-Nayar / Sheen grazing scattering (zero plastic specular)
 *     * ACES Filmic tone mapping + sRGB gamma
 * - Rim-coupled microscopic fuzzy halo points synchronized with surface wave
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

  scrollProgress: 0,

  current: {
    x: 0.18,
    y: 0.0,
    rotX: 0.92,
    rotY: -0.46,
    rotZ: 0.22,
    scale: 1.0,
    noiseAmp: 0.018,
    opacity: 1.0,
    softEdge: 0.14,
    pointAlpha: 1.0,
    pointerX: 0,
    pointerY: 0
  },

  target: {
    x: 0.18,
    y: 0.0,
    rotX: 0.92,
    rotY: -0.46,
    rotZ: 0.22,
    scale: 1.0,
    noiseAmp: 0.018,
    opacity: 1.0,
    softEdge: 0.14,
    pointAlpha: 1.0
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
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch (err) {
      console.warn('WebGL unavailable, skipping 3D blood cell:', err);
      return;
    }

    const maxDpr = isMobile ? 1.75 : 2.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      35,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      50
    );
    this.camera.position.set(0, 0, 5.5);

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.buildBiconcaveMesh(isMobile);
    this.buildMicroHalo(isMobile);
    this.updateBaseScale();
    this.applyScrollPose(0);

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
   * Closed C-infinity Evans-Fung biconcave disc geometry.
   */
  createBiconcaveGeometry(radialSegs, angularSegs) {
    const c0 = 0.207;
    const c1 = 2.003;
    const c2 = -1.123;
    const radius = 1.0;

    const vertCount = (radialSegs + 1) * (angularSegs + 1);
    const positions = new Float32Array(vertCount * 3);
    const radialAttr = new Float32Array(vertCount);
    const heightAttr = new Float32Array(vertCount);
    const indices = [];

    let ptr = 0;
    let radPtr = 0;
    let hPtr = 0;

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
        heightAttr[hPtr++] = Math.abs(y) / 0.36; // normalized thickness profile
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
    geo.setAttribute('aThickness', new THREE.BufferAttribute(heightAttr, 1));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  },

  getSimplexGLSL() {
    return /* glsl */ `
      vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
      vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

      float snoise(vec3 v) {
        const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
        const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

        vec3 i  = floor(v + dot(v, C.yyy));
        vec3 x0 = v - i + dot(i, C.xxx);

        vec3 g = step(x0.yzx, x0.xyz);
        vec3 l = 1.0 - g;
        vec3 i1 = min(g.xyz, l.zxy);
        vec3 i2 = max(g.xyz, l.zxy);

        vec3 x1 = x0 - i1 + C.xxx;
        vec3 x2 = x0 - i2 + C.yyy;
        vec3 x3 = x0 - D.yyy;

        i = mod289(i);
        vec4 p = permute(permute(permute(
                  i.z + vec4(0.0, i1.z, i2.z, 1.0))
                + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                + i.x + vec4(0.0, i1.x, i2.x, 1.0));

        float n_ = 0.142857142857;
        vec3 ns = n_ * D.wyz - D.xzx;

        vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
        vec4 x_ = floor(j * ns.z);
        vec4 y_ = floor(j - 7.0 * x_);

        vec4 x = x_ * ns.x + ns.yyyy;
        vec4 y = y_ * ns.x + ns.yyyy;
        vec4 h = 1.0 - abs(x) - abs(y);

        vec4 b0 = vec4(x.xy, y.xy);
        vec4 b1 = vec4(x.zw, y.zw);

        vec4 s0 = floor(b0) * 2.0 + 1.0;
        vec4 s1 = floor(b1) * 2.0 + 1.0;
        vec4 sh = -step(h, vec4(0.0));

        vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
        vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

        vec3 p0 = vec3(a0.xy, h.x);
        vec3 p1 = vec3(a0.zw, h.y);
        vec3 p2 = vec3(a1.xy, h.z);
        vec3 p3 = vec3(a1.zw, h.w);

        vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
        p0 *= norm.x;
        p1 *= norm.y;
        p2 *= norm.z;
        p3 *= norm.w;

        vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
        m = m * m;
        return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
      }
    `;
  },

  buildBiconcaveMesh(isMobile) {
    const radialSegs = isMobile ? 64 : 120;
    const angularSegs = isMobile ? 112 : 200;
    this.geometry = this.createBiconcaveGeometry(radialSegs, angularSegs);

    const simplexGLSL = this.getSimplexGLSL();

    const vertexShader = /* glsl */ `
      attribute float aRadial;
      attribute float aThickness;
      uniform float uTime;
      uniform float uNoiseAmp;
      varying vec3 vNormalView;
      varying vec3 vGeoNormalView;
      varying vec3 vPositionLocal;
      varying vec3 vViewDir;
      varying float vRadial;
      varying float vThickness;

      ${simplexGLSL}

      float evalDisplacement(vec3 p) {
        float n1 = snoise(p * 1.65 + vec3(uTime * 0.11, uTime * 0.08, -uTime * 0.09));
        float n2 = snoise(p * 3.4 - vec3(uTime * 0.14, 0.0, uTime * 0.12));
        return (n1 * 0.72 + n2 * 0.28) * uNoiseAmp;
      }

      void main() {
        vRadial = aRadial;
        vThickness = aThickness;

        vec3 n = normalize(normal);
        vec3 up = abs(n.y) < 0.98 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 tangent = normalize(cross(up, n));
        vec3 bitangent = cross(n, tangent);

        float eps = 0.02;
        float d0 = evalDisplacement(position);
        float dt = evalDisplacement(position + tangent * eps);
        float db = evalDisplacement(position + bitangent * eps);

        vec3 displaced = position + n * d0;
        vec3 displacedT = (position + tangent * eps) + n * dt;
        vec3 displacedB = (position + bitangent * eps) + n * db;

        // Physically accurate perturbed normal for macro organic folds
        vec3 perturbedNormal = normalize(cross(displacedB - displaced, displacedT - displaced));
        if (dot(perturbedNormal, n) < 0.0) perturbedNormal = -perturbedNormal;

        vPositionLocal = displaced;
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vNormalView = normalize(normalMatrix * perturbedNormal);
        vGeoNormalView = normalize(normalMatrix * n);
        vViewDir = normalize(-mvPos.xyz);

        gl_Position = projectionMatrix * mvPos;
      }
    `;

    const fragmentShader = /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uSoftEdge;
      uniform float uMicroRelief;
      varying vec3 vNormalView;
      varying vec3 vGeoNormalView;
      varying vec3 vPositionLocal;
      varying vec3 vViewDir;
      varying float vRadial;
      varying float vThickness;

      ${simplexGLSL}

      // Smooth 3D cellular membrane ridge (spectrin-network organic micro-dimples)
      float membraneFbm(vec3 p) {
        float f1 = snoise(p);
        float f2 = snoise(p * 2.15 + vec3(3.1, -1.7, 2.4));
        float f3 = snoise(p * 4.60 - vec3(1.4, 2.9, -0.8));
        // Billowed ridge accent for biological membrane softness
        float ridge = 1.0 - abs(f2);
        return f1 * 0.50 + ridge * 0.30 + f3 * 0.20;
      }

      vec3 acesFilm(vec3 x) {
        return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
      }

      void main() {
        vec3 macroN = normalize(vNormalView);
        vec3 geoN = normalize(vGeoNormalView);
        vec3 V = normalize(vViewDir);

        // Micro-membrane normal relief via finite differences on biological fBm
        vec3 p = vPositionLocal * 5.8 + vec3(0.0, uTime * 0.03, 0.0);
        float e = 0.028;
        float mc = membraneFbm(p);
        float mx = membraneFbm(p + vec3(e, 0.0, 0.0));
        float my = membraneFbm(p + vec3(0.0, e, 0.0));
        float mz = membraneFbm(p + vec3(0.0, 0.0, e));

        vec3 grad = vec3(mx - mc, my - mc, mz - mc) / e;
        vec3 N = normalize(macroN - grad * uMicroRelief);

        // Secondary ultra-fine velvety grain for organic tactile surface
        float microVelvet = 0.5 + 0.5 * snoise(vPositionLocal * 26.0);
        float finePore = 0.5 + 0.5 * snoise(vPositionLocal * 52.0);
        float organicTexture = mix(0.82, 1.16, microVelvet * 0.65 + finePore * 0.35);

        // Biconcave cavity ambient occlusion (dimple center falls naturally into deep shadow)
        float cavityAO = smoothstep(0.08, 0.85, vRadial);
        float edgeAO = mix(0.18, 1.0, cavityAO);

        // Studio 3-point biological lighting (in LINEAR color space)
        vec3 L1 = normalize(vec3(0.58, 0.66, 0.52));  // Warm key
        vec3 L2 = normalize(vec3(-0.72, -0.30, 0.38)); // Soft rim fill
        vec3 L3 = normalize(vec3(0.05, -0.55, -0.75)); // Backlit subsurface source

        // Wrapped diffuse (no harsh CG terminator)
        float diff1 = clamp((dot(N, L1) + 0.38) / 1.38, 0.0, 1.0);
        float diff2 = clamp((dot(N, L2) + 0.30) / 1.30, 0.0, 1.0);

        // Hemoglobin Subsurface Scattering (SSS) through curved rim shoulders
        vec3 H_sss = normalize(L1 + N * 0.45);
        float sss1 = pow(clamp(dot(V, -H_sss), 0.0, 1.0), 2.4) * (0.35 + 0.65 * vThickness);
        vec3 H_back = normalize(L3 + N * 0.5);
        float sssBack = pow(clamp(dot(V, -H_back), 0.0, 1.0), 2.0) * smoothstep(0.35, 0.95, vRadial);

        // Velvety biological sheen at grazing angles (NOT glossy plastic specular!)
        float ndotv = max(dot(geoN, V), 0.0);
        float ndotvMicro = max(dot(N, V), 0.0);
        float velvetRim = pow(1.0 - ndotvMicro, 2.35);
        float softSpecular = pow(max(dot(reflect(-L1, N), V), 0.0), 6.0) * 0.045 * cavityAO;

        // Linear-space arterial hemoglobin palette (calibrated to #B3333F in sRGB)
        vec3 colCavity  = vec3(0.004, 0.0005, 0.001);
        vec3 colDeep    = vec3(0.145, 0.008, 0.014);
        vec3 colCrimson = vec3(0.456, 0.029, 0.047); // Linear equivalent of #B3333F
        vec3 colSSS     = vec3(0.760, 0.058, 0.082); // Warm arterial subsurface scatter
        vec3 colRim     = vec3(0.620, 0.045, 0.072);

        vec3 surfaceAlbedo = mix(colCavity, colDeep, smoothstep(0.05, 0.48, cavityAO));
        surfaceAlbedo = mix(surfaceAlbedo, colCrimson, smoothstep(0.38, 0.92, cavityAO));

        vec3 linearColor = vec3(0.0);
        linearColor += surfaceAlbedo * (0.14 + 0.92 * diff1 + 0.34 * diff2) * edgeAO;
        linearColor += colSSS * (sss1 * 0.52 + sssBack * 0.48) * edgeAO;
        linearColor += colRim * velvetRim * (0.32 + 0.48 * diff1) * smoothstep(0.25, 0.9, vRadial);
        linearColor += vec3(0.95, 0.32, 0.36) * softSpecular;

        // Apply velvety micro-membrane texture
        linearColor *= organicTexture;

        // ACES Filmic tone mapping + sRGB gamma encoding for rich photoreal roll-off
        vec3 mapped = acesFilm(linearColor * 1.15);
        vec3 finalSrgb = pow(mapped, vec3(1.0 / 2.2));

        // Ultra-smooth anti-aliased silhouette feathering
        float rimFeather = smoothstep(0.0, uSoftEdge, ndotv);
        float alpha = clamp(rimFeather * uOpacity, 0.0, 1.0);

        gl_FragColor = vec4(finalSrgb, alpha);
      }
    `;

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uNoiseAmp: { value: 0.018 },
        uOpacity: { value: 1.0 },
        uSoftEdge: { value: 0.14 },
        uMicroRelief: { value: 0.085 }
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: true,
      side: THREE.FrontSide
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.group.add(this.mesh);
  },

  /**
   * Synchronized microscopic crimson halo clinging softly to the outer rim
   * using the exact same Simplex wave so particles move as part of the membrane.
   */
  buildMicroHalo(isMobile) {
    const count = isMobile ? 4800 : 14000;
    const c0 = 0.207;
    const c1 = 2.003;
    const c2 = -1.123;

    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    const radials = new Float32Array(count);
    const seeds = new Float32Array(count);

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i++) {
      // Bias slightly toward outer torus shoulder for velvety atmospheric rim
      const t = (i + 0.5) / count;
      const vBase = Math.acos(1 - 2 * t);
      const u = i * goldenAngle;

      const sinV = Math.sin(vBase);
      const cosV = Math.cos(vBase);
      const r2 = sinV * sinV;
      const r4 = r2 * r2;

      const x = sinV * Math.cos(u);
      const z = sinV * Math.sin(u);
      const y = 0.5 * cosV * (c0 + c1 * r2 + c2 * r4);

      const len = Math.hypot(x, y, z) || 1;
      const offset = 0.004 + Math.random() * 0.024;

      positions[i * 3] = x + (x / len) * offset;
      positions[i * 3 + 1] = y + (y / len) * offset;
      positions[i * 3 + 2] = z + (z / len) * offset;

      normals[i * 3] = x / len;
      normals[i * 3 + 1] = y / len;
      normals[i * 3 + 2] = z / len;

      radials[i] = sinV;
      seeds[i] = Math.random();
    }

    this.pointsGeometry = new THREE.BufferGeometry();
    this.pointsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.pointsGeometry.setAttribute('aNormal', new THREE.BufferAttribute(normals, 3));
    this.pointsGeometry.setAttribute('aRadial', new THREE.BufferAttribute(radials, 1));
    this.pointsGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    const simplexGLSL = this.getSimplexGLSL();

    this.pointsMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uNoiseAmp: { value: 0.018 },
        uOpacity: { value: 1.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2.0) }
      },
      vertexShader: /* glsl */ `
        attribute vec3 aNormal;
        attribute float aRadial;
        attribute float aSeed;
        uniform float uTime;
        uniform float uNoiseAmp;
        uniform float uPixelRatio;
        varying float vAlpha;
        varying float vRadial;

        ${simplexGLSL}

        void main() {
          vRadial = aRadial;
          vec3 pos = position;

          float n1 = snoise(pos * 1.65 + vec3(uTime * 0.11, uTime * 0.08, -uTime * 0.09));
          float n2 = snoise(pos * 3.4 - vec3(uTime * 0.14, 0.0, uTime * 0.12));
          float disp = (n1 * 0.72 + n2 * 0.28) * uNoiseAmp;
          pos += aNormal * disp;

          // Gentle organic micro-breath
          pos += aNormal * sin(uTime * 0.6 + aSeed * 6.2831) * 0.006;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vec3 N = normalize(normalMatrix * aNormal);
          vec3 V = normalize(-mvPos.xyz);
          float rimFocus = pow(1.0 - max(dot(N, V), 0.0), 1.35);

          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = (0.75 + aSeed * 1.05) * uPixelRatio * (5.2 / max(1.0, -mvPos.z));
          vAlpha = smoothstep(0.35, 0.95, aRadial) * (0.25 + 0.75 * rimFocus) * (0.22 + aSeed * 0.36);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vAlpha;
        varying float vRadial;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float soft = pow(smoothstep(0.5, 0.05, dist), 1.4);
          vec3 col = mix(vec3(0.42, 0.07, 0.10), vec3(0.82, 0.24, 0.29), vRadial);
          gl_FragColor = vec4(col, soft * vAlpha * 0.65 * uOpacity);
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
    this.baseScale = isMobile ? Math.min(1.05, aspect * 1.65) : 1.34;
  },

  setLandingMode(isLanding) {
    this.isLandingMode = isLanding;
    if (isLanding) {
      this.target.softEdge = 0.14;
      this.target.pointAlpha = 1.0;
      if (this.material) this.material.uniforms.uMicroRelief.value = 0.085;
      this.applyScrollPose(this.scrollProgress);
    } else {
      const isMobile = window.innerWidth < 768;
      this.target.x = isMobile ? 0.58 : 1.58;
      this.target.y = isMobile ? 0.68 : 0.42;
      this.target.rotX = 0.88;
      this.target.rotY = -0.38;
      this.target.rotZ = 0.18;
      this.target.scale = (this.baseScale || 1.2) * (isMobile ? 0.40 : 0.46);
      this.target.noiseAmp = 0.004;
      this.target.opacity = 0.46;
      this.target.softEdge = 0.18;
      this.target.pointAlpha = 0.55;
      if (this.material) this.material.uniforms.uMicroRelief.value = 0.045;
    }

    if (window.MotionRuntime && MotionRuntime.reducedMotion) {
      Object.assign(this.current, this.target);
      this.syncGroupTransforms();
      this.renderOnce();
    }
  },

  applyScrollPose(progress) {
    this.scrollProgress = Math.max(0, Math.min(1, progress));
    if (!this.isLandingMode) return;

    const isMobile = window.innerWidth < 768;
    const base = this.baseScale || 1.34;

    const stops = [
      {
        t: 0.0,
        x: isMobile ? 0.05 : 0.18,
        y: isMobile ? 0.12 : 0.0,
        rotX: 0.92,
        rotY: -0.46,
        rotZ: 0.22,
        scale: base * 1.0,
        noiseAmp: 0.018,
        opacity: 1.0
      },
      {
        t: 0.26,
        x: 0.0,
        y: 0.0,
        rotX: 1.48,
        rotY: 0.04,
        rotZ: -0.14,
        scale: base * (isMobile ? 0.95 : 1.12),
        noiseAmp: 0.022,
        opacity: 0.98
      },
      {
        t: 0.54,
        x: isMobile ? 0.0 : 0.95,
        y: isMobile ? -0.12 : 0.04,
        rotX: 0.68,
        rotY: 0.74,
        rotZ: 0.36,
        scale: base * 0.82,
        noiseAmp: 0.024,
        opacity: isMobile ? 0.48 : 0.86
      },
      {
        t: 0.78,
        x: isMobile ? -0.25 : -0.82,
        y: -0.12,
        rotX: 1.18,
        rotY: -0.62,
        rotZ: -0.28,
        scale: base * 0.76,
        noiseAmp: 0.016,
        opacity: 0.58
      },
      {
        t: 1.0,
        x: isMobile ? 0.15 : 0.72,
        y: 0.18,
        rotX: 0.52,
        rotY: 0.35,
        rotZ: 0.12,
        scale: base * 0.65,
        noiseAmp: 0.012,
        opacity: 0.38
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
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2.0));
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
    this.material.uniforms.uSoftEdge.value = this.current.softEdge;
    if (this.pointsMaterial) {
      this.pointsMaterial.uniforms.uNoiseAmp.value = this.current.noiseAmp;
      this.pointsMaterial.uniforms.uOpacity.value = this.current.opacity * this.current.pointAlpha;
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
      c.softEdge += (t.softEdge - c.softEdge) * damp;
      c.pointAlpha += (t.pointAlpha - c.pointAlpha) * damp;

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

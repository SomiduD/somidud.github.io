'use strict';
// ============================================================
// SIGIRIYA RUN — Realistic PBR 3D Sri Lankan Temple Runner
// Unity-URP-inspired WebGL graphics in Three.js:
// • Procedural PBR Albedo + Sobel Normal Maps + Roughness Maps
// • PMREM Environment Reflections (metallic gold, wet stone, sapphire)
// • Custom GLSL Atmospheric Sky Dome + Volumetric Sun Halo
// • Shimmering Sigiriya Water Gardens flanking the stone causeway
// • Additive Bloom Glow Sprites on Pahana flames, coins, & power-ups
// • Multi-segment articulated runner, speed-warp FOV, & Desktop/Mobile controls
// ============================================================
(function () {
    const LANE_X = [-2.55, 0, 2.55];
    const SEGMENT_LEN = 24;
    const NUM_SEGMENTS = 7;
    const GRAVITY = -38;
    const JUMP_VEL = 14.2;
    const BASE_SPEED = 20;
    const MAX_SPEED = 45;
    const BEST_KEY = 'sigiriyaRunBest';

    let THREE_LIB = null;
    let renderer, scene, camera;
    let sunLight, hemiLight, runnerTorch, chaserGlow;
    let skyUniforms, skyDome, sigiriyaRock, starsPoints, fireflies;
    let runnerGroup, runnerParts = {}, shieldMesh, chaserGroup;
    let waterTexNormal;

    let roadSegments = [];
    let obstacles = [];
    let coins = [];
    let powerups = [];
    let particles = [];

    let state = 'idle'; // 'idle' | 'playing' | 'paused' | 'gameover'
    let animFrameId = null;
    let lastTime = 0;

    // Gameplay state
    let lane = 1;
    let targetX = 0;
    let playerY = 0;
    let velY = 0;
    let isJumping = false;
    let isSliding = false;
    let slideTimer = 0;
    let invulnTimer = 0;
    let speed = BASE_SPEED;
    let distance = 0;
    let score = 0;
    let coinCount = 0;
    let combo = 0;
    let comboTimer = 0;
    let bestScore = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
    let hasShield = false;
    let magnetTimer = 0;
    let nextSpawnDist = 26;
    let nextCoinDist = 13;
    let worldTime = 0;
    let shakeTimer = 0;
    let dustTimer = 0;
    let chaserDist = 5.4;

    // Audio
    let audioCtx = null;
    let muted = false;

    // Shared PBR textures & materials
    let glowTexAmber, glowTexCyan, glowTexPink;
    let matRoad, matStone, matMossStone, matWood, matGold, matFlameCore, matFlameOuter, matSapphire, matMagnet, matWater;

    // ── Dynamic Three.js loader ──
    function loadThree() {
        if (window.THREE) { THREE_LIB = window.THREE; return Promise.resolve(THREE_LIB); }
        const urls = [
            'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js',
            'https://unpkg.com/three@0.160.0/build/three.min.js'
        ];
        return new Promise((resolve, reject) => {
            let idx = 0;
            function tryNext() {
                if (idx >= urls.length) { reject(new Error('Could not load Three.js')); return; }
                const s = document.createElement('script');
                s.src = urls[idx++];
                s.crossOrigin = 'anonymous';
                s.onload = () => { THREE_LIB = window.THREE; resolve(THREE_LIB); };
                s.onerror = tryNext;
                document.head.appendChild(s);
            }
            tryNext();
        });
    }

    // ── Procedural Web Audio SFX ──
    function ensureAudio() {
        if (muted) return null;
        if (!audioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        return audioCtx;
    }

    function playTone(freq, endFreq, dur, type = 'sine', gainVal = 0.12) {
        const ctx = ensureAudio();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
    }

    function sfxCoin() {
        const base = 680 + Math.min(combo, 12) * 38;
        playTone(base, base * 1.48, 0.11, 'triangle', 0.11);
    }
    function sfxSwitch() { playTone(210, 350, 0.065, 'sine', 0.065); }
    function sfxJump() { playTone(230, 580, 0.15, 'sine', 0.1); }
    function sfxSlide() { playTone(290, 105, 0.16, 'triangle', 0.085); }
    function sfxPowerup() {
        playTone(523, 784, 0.17, 'triangle', 0.13);
        setTimeout(() => playTone(784, 1046, 0.22, 'triangle', 0.12), 85);
    }
    function sfxShieldBreak() {
        playTone(440, 85, 0.28, 'sawtooth', 0.14);
        playTone(900, 240, 0.22, 'triangle', 0.11);
    }
    function sfxCrash() {
        playTone(150, 32, 0.42, 'sawtooth', 0.18);
        playTone(92, 26, 0.46, 'square', 0.1);
    }

    // ── Sobel Heightmap -> Tangent-Space Normal Map Generator ──
    function heightCanvasToNormalTexture(T, hCanvas, strength = 2.5, repeatX = 1, repeatY = 1) {
        const w = hCanvas.width, h = hCanvas.height;
        const src = hCanvas.getContext('2d').getImageData(0, 0, w, h).data;
        const out = document.createElement('canvas');
        out.width = w; out.height = h;
        const octx = out.getContext('2d');
        const img = octx.createImageData(w, h);
        const dst = img.data;

        const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;

        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const tl = at(x - 1, y - 1), t = at(x, y - 1), tr = at(x + 1, y - 1);
                const l = at(x - 1, y), r = at(x + 1, y);
                const bl = at(x - 1, y + 1), b = at(x, y + 1), br = at(x + 1, y + 1);

                const dx = (tr + 2 * r + br - tl - 2 * l - bl) * strength;
                const dy = (bl + 2 * b + br - tl - 2 * t - tr) * strength;
                const dz = 1.0;
                const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

                const idx = (y * w + x) * 4;
                dst[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
                dst[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
                dst[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
                dst[idx + 3] = 255;
            }
        }
        octx.putImageData(img, 0, 0);
        const tex = new T.CanvasTexture(out);
        tex.wrapS = T.RepeatWrapping; tex.wrapT = T.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.anisotropy = 4;
        return tex;
    }

    // ── Additive Bloom Radial Glow Sprite Texture ──
    function makeGlowTexture(T, innerColor, midColor) {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(64, 64, 2, 64, 64, 62);
        grad.addColorStop(0, innerColor);
        grad.addColorStop(0.35, midColor);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        return new T.CanvasTexture(c);
    }

    function makeGlowSprite(T, tex, scale = 1.6, opacity = 0.85) {
        const mat = new T.SpriteMaterial({
            map: tex,
            transparent: true,
            opacity,
            blending: T.AdditiveBlending,
            depthWrite: false
        });
        const sp = new T.Sprite(mat);
        sp.scale.set(scale, scale, 1);
        return sp;
    }

    // ── Procedural PBR Material Set: Sigiriya Carved Stone Causeway ──
    function createRoadPBR(T) {
        const size = 512;
        const alb = document.createElement('canvas'); alb.width = size; alb.height = size;
        const hgt = document.createElement('canvas'); hgt.width = size; hgt.height = size;
        const rgh = document.createElement('canvas'); rgh.width = size; rgh.height = size;
        const ga = alb.getContext('2d'), gh = hgt.getContext('2d'), gr = rgh.getContext('2d');

        // Mortar bed
        ga.fillStyle = '#2b2019'; ga.fillRect(0, 0, size, size);
        gh.fillStyle = '#181818'; gh.fillRect(0, 0, size, size);
        gr.fillStyle = '#e8e8e8'; gr.fillRect(0, 0, size, size);

        const rows = 8, cols = 6;
        const rh = size / rows, cw = size / cols;
        for (let r = 0; r < rows; r++) {
            const off = (r % 2) * (cw * 0.5);
            for (let k = -1; k <= cols; k++) {
                const x = k * cw + off;
                const y = r * rh;
                const seed = (r * 37 + k * 19 + 11) & 31;
                // Warm Sigiriya laterite terracotta-sandstone variation
                const R = 112 + seed;
                const G = 84 + Math.floor(seed * 0.72);
                const B = 64 + Math.floor(seed * 0.5);
                ga.fillStyle = `rgb(${R},${G},${B})`;
                ga.fillRect(x + 3, y + 3, cw - 6, rh - 6);

                // Raised beveled block in heightmap
                gh.fillStyle = `rgb(${175 + seed},${175 + seed},${175 + seed})`;
                gh.fillRect(x + 4, y + 4, cw - 8, rh - 8);

                // Slightly polished worn stone center (catches sunset specular!)
                const rVal = 120 + (seed % 50);
                gr.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
                gr.fillRect(x + 4, y + 4, cw - 8, rh - 8);

                // Fine stone grain speckles
                for (let s = 0; s < 14; s++) {
                    const sx = x + 6 + ((seed * 13 + s * 29) % Math.max(8, Math.floor(cw - 12)));
                    const sy = y + 6 + ((seed * 7 + s * 41) % Math.max(8, Math.floor(rh - 12)));
                    ga.fillStyle = s % 2 ? 'rgba(255,220,180,0.08)' : 'rgba(20,12,8,0.12)';
                    ga.fillRect(sx, sy, 5, 4);
                    gh.fillStyle = s % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.16)';
                    gh.fillRect(sx, sy, 5, 4);
                }

                // Lush tropical moss along outer causeway stones
                if (k <= 0 || k >= cols - 1) {
                    ga.fillStyle = 'rgba(34, 88, 38, 0.42)';
                    ga.fillRect(x + 4, y + 4, cw * 0.45, rh * 0.42);
                    gr.fillStyle = '#f2f2f2';
                    gr.fillRect(x + 4, y + 4, cw * 0.45, rh * 0.42);
                }
            }
        }

        // Inlaid golden brass lane strips (smooth & reflective)
        ga.fillStyle = 'rgba(235, 185, 85, 0.55)';
        ga.fillRect(169, 0, 6, size);
        ga.fillRect(337, 0, 6, size);
        gr.fillStyle = '#383838';
        gr.fillRect(169, 0, 6, size);
        gr.fillRect(337, 0, 6, size);

        // Carved Lotus Medallion in center lane
        ga.strokeStyle = 'rgba(245, 200, 105, 0.38)';
        ga.lineWidth = 4;
        gh.strokeStyle = '#ffffff'; gh.lineWidth = 4;
        for (const cy of [128, 384]) {
            ga.beginPath(); ga.arc(256, cy, 34, 0, Math.PI * 2); ga.stroke();
            gh.beginPath(); gh.arc(256, cy, 34, 0, Math.PI * 2); gh.stroke();
            for (let p = 0; p < 8; p++) {
                const a = (p / 8) * Math.PI * 2;
                ga.beginPath();
                ga.arc(256 + Math.cos(a) * 20, cy + Math.sin(a) * 20, 10, 0, Math.PI * 2);
                ga.stroke();
            }
        }

        const map = new T.CanvasTexture(alb);
        map.wrapS = T.RepeatWrapping; map.wrapT = T.RepeatWrapping; map.repeat.set(1, 3); map.anisotropy = 4;
        const roughnessMap = new T.CanvasTexture(rgh);
        roughnessMap.wrapS = T.RepeatWrapping; roughnessMap.wrapT = T.RepeatWrapping; roughnessMap.repeat.set(1, 3);
        const normalMap = heightCanvasToNormalTexture(T, hgt, 3.0, 1, 3);

        return new T.MeshStandardMaterial({
            map, normalMap, roughnessMap,
            normalScale: new T.Vector2(1.15, 1.15),
            roughness: 0.85,
            metalness: 0.14
        });
    }

    // ── Procedural PBR Material: Chiseled Ancient Temple Granite ──
    function createGranitePBR(T, mossy) {
        const size = 256;
        const alb = document.createElement('canvas'); alb.width = size; alb.height = size;
        const hgt = document.createElement('canvas'); hgt.width = size; hgt.height = size;
        const ga = alb.getContext('2d'), gh = hgt.getContext('2d');

        ga.fillStyle = mossy ? '#5c5e4e' : '#6f5c4e';
        ga.fillRect(0, 0, size, size);
        gh.fillStyle = '#909090';
        gh.fillRect(0, 0, size, size);

        for (let i = 0; i < 600; i++) {
            const x = (i * 73) % size, y = (i * 137) % size;
            const s = 5 + (i % 18);
            const v = 70 + (i % 65);
            if (mossy && i % 4 === 0) {
                ga.fillStyle = 'rgba(38, 96, 44, 0.45)';
            } else {
                ga.fillStyle = `rgba(${v + 18}, ${v + 6}, ${v - 8}, 0.42)`;
            }
            ga.fillRect(x, y, s, s * 0.75);
            gh.fillStyle = `rgba(${v + 40}, ${v + 40}, ${v + 40}, 0.5)`;
            gh.fillRect(x, y, s, s * 0.75);
        }
        // Horizontal carved temple courses
        ga.strokeStyle = 'rgba(22, 16, 12, 0.55)'; ga.lineWidth = 3;
        gh.strokeStyle = '#151515'; gh.lineWidth = 4;
        for (let y = 32; y < size; y += 64) {
            ga.beginPath(); ga.moveTo(0, y); ga.lineTo(size, y); ga.stroke();
            gh.beginPath(); gh.moveTo(0, y); gh.lineTo(size, y); gh.stroke();
        }

        const map = new T.CanvasTexture(alb); map.wrapS = map.wrapT = T.RepeatWrapping;
        const normalMap = heightCanvasToNormalTexture(T, hgt, 2.8, 1, 1);
        return new T.MeshStandardMaterial({
            map, normalMap,
            normalScale: new T.Vector2(1.2, 1.2),
            roughness: mossy ? 0.92 : 0.78,
            metalness: 0.08
        });
    }

    // ── Procedural PBR Material: Ornate Carved Temple Timber ──
    function createCarvedWoodPBR(T) {
        const alb = document.createElement('canvas'); alb.width = 256; alb.height = 128;
        const hgt = document.createElement('canvas'); hgt.width = 256; hgt.height = 128;
        const ga = alb.getContext('2d'), gh = hgt.getContext('2d');

        ga.fillStyle = '#4e2310'; ga.fillRect(0, 0, 256, 128);
        gh.fillStyle = '#707070'; gh.fillRect(0, 0, 256, 128);

        for (let y = 0; y < 128; y += 5) {
            ga.fillStyle = y % 10 === 0 ? 'rgba(130, 62, 24, 0.4)' : 'rgba(28, 10, 4, 0.35)';
            ga.fillRect(0, y, 256, 3);
            gh.fillStyle = y % 10 === 0 ? '#a8a8a8' : '#404040';
            gh.fillRect(0, y, 256, 3);
        }
        // Kandyan Gold & Crimson Decorative Fretwork
        ga.fillStyle = '#eab308'; ga.fillRect(0, 12, 256, 9); ga.fillRect(0, 107, 256, 9);
        gh.fillStyle = '#ffffff'; gh.fillRect(0, 12, 256, 9); gh.fillRect(0, 107, 256, 9);
        ga.fillStyle = '#b91c1c'; ga.fillRect(0, 21, 256, 6); ga.fillRect(0, 101, 256, 6);
        for (let x = 8; x < 256; x += 24) {
            ga.fillStyle = '#fde047';
            ga.beginPath(); ga.arc(x, 64, 6, 0, Math.PI * 2); ga.fill();
            gh.fillStyle = '#ffffff';
            gh.beginPath(); gh.arc(x, 64, 6, 0, Math.PI * 2); gh.fill();
        }

        const map = new T.CanvasTexture(alb); map.wrapS = map.wrapT = T.RepeatWrapping;
        const normalMap = heightCanvasToNormalTexture(T, hgt, 2.5, 1, 1);
        return new T.MeshStandardMaterial({ map, normalMap, roughness: 0.58, metalness: 0.22 });
    }

    // ── Animated Water Ripples Normal Map (Sigiriya Water Gardens) ──
    function createWaterNormal(T) {
        const size = 256;
        const hgt = document.createElement('canvas'); hgt.width = size; hgt.height = size;
        const g = hgt.getContext('2d');
        g.fillStyle = '#808080'; g.fillRect(0, 0, size, size);
        for (let y = 0; y < size; y += 2) {
            for (let x = 0; x < size; x += 2) {
                const v = Math.sin(x * 0.098) * Math.cos(y * 0.073) + Math.sin((x + y) * 0.049) * 0.6;
                const c = Math.max(0, Math.min(255, Math.round(128 + v * 60)));
                g.fillStyle = `rgb(${c},${c},${c})`;
                g.fillRect(x, y, 2, 2);
            }
        }
        return heightCanvasToNormalTexture(T, hgt, 1.8, 3, 6);
    }

    // ── Procedural PMREM Environment Map (gives real metallic reflections!) ──
    function buildEnvironmentMap(T) {
        if (!T.PMREMGenerator) return;
        const pmrem = new T.PMREMGenerator(renderer);
        const envScene = new T.Scene();
        const envGeo = new T.SphereGeometry(20, 16, 12);
        const envMat = new T.ShaderMaterial({
            side: T.BackSide,
            vertexShader: `varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
            fragmentShader: `varying vec3 vPos; void main(){
                float h = clamp(vPos.y * 0.5 + 0.5, 0.0, 1.0);
                vec3 ground = vec3(0.08, 0.12, 0.08);
                vec3 horizon = vec3(1.0, 0.55, 0.24);
                vec3 zenith = vec3(0.14, 0.10, 0.30);
                vec3 col = h < 0.48 ? mix(ground, horizon, h / 0.48) : mix(horizon, zenith, (h - 0.48) / 0.52);
                gl_FragColor = vec4(col, 1.0);
            }`
        });
        envScene.add(new T.Mesh(envGeo, envMat));
        const rt = pmrem.fromScene(envScene, 0.04);
        scene.environment = rt.texture;
        pmrem.dispose();
    }

    // ── Custom GLSL Atmospheric Sky Dome with Volumetric Sun Halo ──
    function buildSkyDome(T) {
        skyUniforms = {
            uTopColor: { value: new T.Color(0x160e2e) },
            uMidColor: { value: new T.Color(0x7c2d3a) },
            uHorizonColor: { value: new T.Color(0xff8c42) },
            uSunDir: { value: new T.Vector3(0.14, 0.22, -0.96).normalize() },
            uSunColor: { value: new T.Color(0xffd27d) }
        };
        const mat = new T.ShaderMaterial({
            uniforms: skyUniforms,
            side: T.BackSide,
            depthWrite: false,
            fog: false,
            vertexShader: `
                varying vec3 vDir;
                void main() {
                    vDir = normalize(position);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }`,
            fragmentShader: `
                uniform vec3 uTopColor;
                uniform vec3 uMidColor;
                uniform vec3 uHorizonColor;
                uniform vec3 uSunDir;
                uniform vec3 uSunColor;
                varying vec3 vDir;
                void main() {
                    float h = clamp(vDir.y, 0.0, 1.0);
                    vec3 col = h < 0.24
                        ? mix(uHorizonColor, uMidColor, h / 0.24)
                        : mix(uMidColor, uTopColor, (h - 0.24) / 0.76);
                    float sunDot = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
                    // Volumetric sun halo + crisp disc
                    col += uSunColor * pow(sunDot, 10.0) * 0.55;
                    col += uSunColor * pow(sunDot, 180.0) * 1.4;
                    gl_FragColor = vec4(col, 1.0);
                }`
        });
        skyDome = new T.Mesh(new T.SphereGeometry(185, 32, 20), mat);
        scene.add(skyDome);
    }

    // ── Build Scene ──
    function initScene() {
        const T = THREE_LIB;
        const canvas = document.getElementById('sr-canvas');
        const vp = document.getElementById('sr-viewport');
        const w = vp.clientWidth || 800;
        const h = vp.clientHeight || 450;

        renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.18;

        scene = new T.Scene();
        scene.fog = new T.FogExp2(0x3a1c2a, 0.0135);

        camera = new T.PerspectiveCamera(60, w / h, 0.1, 240);
        camera.position.set(0, 4.5, 8.2);
        camera.lookAt(0, 1.8, -14);

        buildEnvironmentMap(T);
        buildSkyDome(T);

        // Glow textures (Bloom illusion at 60fps!)
        glowTexAmber = makeGlowTexture(T, 'rgba(255,245,190,1)', 'rgba(255,140,30,0.55)');
        glowTexCyan = makeGlowTexture(T, 'rgba(210,255,255,1)', 'rgba(0,210,255,0.55)');
        glowTexPink = makeGlowTexture(T, 'rgba(255,210,235,1)', 'rgba(255,45,120,0.55)');

        // Shared PBR Materials
        matRoad = createRoadPBR(T);
        matStone = createGranitePBR(T, false);
        matMossStone = createGranitePBR(T, true);
        matWood = createCarvedWoodPBR(T);
        matGold = new T.MeshStandardMaterial({
            color: 0xffcf40, emissive: 0x7c4500, emissiveIntensity: 0.55,
            roughness: 0.18, metalness: 0.94
        });
        matFlameCore = new T.MeshBasicMaterial({ color: 0xfff3b0 });
        matFlameOuter = new T.MeshBasicMaterial({ color: 0xff6b1a, transparent: true, opacity: 0.85 });
        matSapphire = new T.MeshStandardMaterial({
            color: 0x00e5ff, emissive: 0x0088ff, emissiveIntensity: 0.95,
            roughness: 0.08, metalness: 0.85, transparent: true, opacity: 0.92
        });
        matMagnet = new T.MeshStandardMaterial({
            color: 0xff2d78, emissive: 0xb00048, emissiveIntensity: 0.9,
            roughness: 0.15, metalness: 0.85
        });

        waterTexNormal = createWaterNormal(T);
        matWater = new T.MeshStandardMaterial({
            color: 0x163844,
            normalMap: waterTexNormal,
            normalScale: new T.Vector2(0.55, 0.55),
            roughness: 0.14,
            metalness: 0.45
        });

        // Cinematic Three-Point + Flickering Torch Lighting
        hemiLight = new T.HemisphereLight(0xffb56b, 0x1b3322, 0.95);
        scene.add(hemiLight);

        sunLight = new T.DirectionalLight(0xffc278, 2.2);
        sunLight.position.set(18, 28, -22);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 1024;
        sunLight.shadow.mapSize.height = 1024;
        sunLight.shadow.bias = -0.0005;
        sunLight.shadow.camera.near = 2;
        sunLight.shadow.camera.far = 95;
        const d = 24;
        sunLight.shadow.camera.left = -d; sunLight.shadow.camera.right = d;
        sunLight.shadow.camera.top = d; sunLight.shadow.camera.bottom = -d;
        scene.add(sunLight);

        // Dynamic warm firelight following the player
        runnerTorch = new T.PointLight(0xff9b3d, 2.2, 22);
        runnerTorch.position.set(0, 3.2, 1.5);
        scene.add(runnerTorch);

        // Eerie crimson glow from the chasing Temple Guardian
        chaserGlow = new T.PointLight(0xff2244, 1.6, 12);
        chaserGlow.position.set(0, 2.2, 5.5);
        scene.add(chaserGlow);

        buildHorizon(T);
        buildFireflies(T);
        buildRunner(T);
        buildChaser(T);
        buildRoadSegments(T);

        // Responsive Resize
        const handleResize = () => {
            if (!renderer || !camera) return;
            const rw = vp.clientWidth || 800;
            const rh = vp.clientHeight || 450;
            camera.aspect = rw / rh;
            camera.updateProjectionMatrix();
            renderer.setSize(rw, rh, false);
        };
        window.addEventListener('resize', handleResize);
        document.addEventListener('fullscreenchange', handleResize);
        if (typeof ResizeObserver !== 'undefined') new ResizeObserver(handleResize).observe(vp);
    }

    // ── Sculpted Sigiriya Lion Rock + Summit Palace Silhouette + Layered Ridges ──
    function buildHorizon(T) {
        sigiriyaRock = new T.Group();

        const rockMat = new T.MeshStandardMaterial({ color: 0x422a24, roughness: 0.92, metalness: 0.05 });
        const ruinMat = new T.MeshStandardMaterial({ color: 0x6b4735, roughness: 0.85 });

        // Iconic steep-sided flat-topped Sigiriya monolith
        const core = new T.Mesh(new T.CylinderGeometry(16, 23, 29, 11), rockMat);
        core.position.set(0, 14, 0);
        sigiriyaRock.add(core);

        // Natural rocky shoulders & Lion's Paw plateau
        const shoulderL = new T.Mesh(new T.CylinderGeometry(10, 18, 15, 8), rockMat);
        shoulderL.position.set(-18, 7, 5);
        const shoulderR = new T.Mesh(new T.CylinderGeometry(9, 16, 13, 8), rockMat);
        shoulderR.position.set(19, 6, 4);
        sigiriyaRock.add(shoulderL, shoulderR);

        // Ancient Sky Palace terrace ruins atop Sigiriya Rock
        const palaceBase = new T.Mesh(new T.BoxGeometry(18, 2.2, 10), ruinMat);
        palaceBase.position.set(0, 29.2, 0);
        const palaceTower = new T.Mesh(new T.BoxGeometry(7, 3.2, 6), ruinMat);
        palaceTower.position.set(-2, 31.4, 0);
        sigiriyaRock.add(palaceBase, palaceTower);

        // Distant Pidurangala & Knuckles misty ridges
        const ridgeMat = new T.MeshStandardMaterial({ color: 0x1a2d22, roughness: 1 });
        for (let i = -4; i <= 4; i++) {
            if (i === 0) continue;
            const ridge = new T.Mesh(new T.ConeGeometry(28, 13 + (Math.abs(i) % 3) * 5, 7), ridgeMat);
            ridge.position.set(i * 25, 4, 16 + Math.abs(i) * 4);
            sigiriyaRock.add(ridge);
        }

        sigiriyaRock.position.set(0, -1.5, -128);
        scene.add(sigiriyaRock);

        // Starfield (appears during Perahera Night)
        const starGeo = new T.BufferGeometry();
        const starPos = new Float32Array(320 * 3);
        for (let i = 0; i < 320; i++) {
            starPos[i * 3] = (Math.random() - 0.5) * 240;
            starPos[i * 3 + 1] = 16 + Math.random() * 80;
            starPos[i * 3 + 2] = -55 - Math.random() * 110;
        }
        starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3));
        starsPoints = new T.Points(starGeo, new T.PointsMaterial({ color: 0xfff5db, size: 0.85, transparent: true, opacity: 0.12, fog: false }));
        scene.add(starsPoints);
    }

    // ── Drifting Golden Jungle Fireflies ──
    function buildFireflies(T) {
        const count = 110;
        const geo = new T.BufferGeometry();
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            pos[i * 3] = (Math.random() - 0.5) * 26;
            pos[i * 3 + 1] = 0.7 + Math.random() * 6.8;
            pos[i * 3 + 2] = -Math.random() * 95;
        }
        geo.setAttribute('position', new T.BufferAttribute(pos, 3));
        fireflies = new T.Points(geo, new T.PointsMaterial({
            map: glowTexAmber,
            color: 0xffd166,
            size: 0.55,
            transparent: true,
            opacity: 0.9,
            blending: T.AdditiveBlending,
            depthWrite: false
        }));
        scene.add(fireflies);
    }

    // ── Articulated 3D Sri Lankan Runner with Flowing Sash ──
    function buildRunner(T) {
        runnerGroup = new T.Group();

        const skinMat = new T.MeshStandardMaterial({ color: 0xb6774d, roughness: 0.52, metalness: 0.05 });
        const tunicMat = new T.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.55 });
        const sarongMat = new T.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 });
        const hairMat = new T.MeshStandardMaterial({ color: 0x151110, roughness: 0.75 });
        const bandMat = new T.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.35 });

        const body = new T.Group();
        runnerGroup.add(body);
        runnerParts.body = body;

        // Athletic sculpted torso
        const torso = new T.Mesh(new T.CylinderGeometry(0.32, 0.28, 0.84, 12), tunicMat);
        torso.position.y = 1.24; torso.castShadow = true;
        body.add(torso);

        // Kandyan Gold Waist Sash & Shoulder Trim
        const belt = new T.Mesh(new T.CylinderGeometry(0.305, 0.305, 0.17, 12), matGold);
        belt.position.y = 0.89;
        body.add(belt);

        // Multi-segment flowing golden scarf (waves realistically while running!)
        const scarfSegs = [];
        for (let s = 0; s < 3; s++) {
            const seg = new T.Mesh(new T.BoxGeometry(0.22 - s * 0.03, 0.05, 0.36), matGold);
            seg.position.set(0, 1.46 - s * 0.05, 0.36 + s * 0.32);
            body.add(seg);
            scarfSegs.push(seg);
        }
        runnerParts.scarfSegs = scarfSegs;

        // Head + Hair + Traditional Headband
        const head = new T.Mesh(new T.SphereGeometry(0.27, 16, 16), skinMat);
        head.position.y = 1.9; head.castShadow = true;
        body.add(head);
        const hair = new T.Mesh(new T.SphereGeometry(0.285, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
        hair.position.set(0, 1.94, 0.02);
        body.add(hair);
        const headband = new T.Mesh(new T.TorusGeometry(0.265, 0.03, 8, 18), bandMat);
        headband.rotation.x = Math.PI / 2; headband.position.y = 1.98;
        body.add(headband);

        // Rounded Articulated Arms & Legs
        const armGeo = new T.CylinderGeometry(0.095, 0.08, 0.66, 10);
        const armL = new T.Mesh(armGeo, skinMat); armL.position.set(-0.44, 1.22, 0); armL.castShadow = true;
        const armR = new T.Mesh(armGeo, skinMat); armR.position.set(0.44, 1.22, 0); armR.castShadow = true;
        body.add(armL, armR);
        runnerParts.armL = armL; runnerParts.armR = armR;

        const legGeo = new T.CylinderGeometry(0.12, 0.1, 0.78, 10);
        const legL = new T.Mesh(legGeo, sarongMat); legL.position.set(-0.18, 0.44, 0); legL.castShadow = true;
        const legR = new T.Mesh(legGeo, sarongMat); legR.position.set(0.18, 0.44, 0); legR.castShadow = true;
        body.add(legL, legR);
        runnerParts.legL = legL; runnerParts.legR = legR;

        // Nil Manik Sapphire Shield Sphere + Glow
        shieldMesh = new T.Group();
        const shell = new T.Mesh(
            new T.IcosahedronGeometry(1.25, 1),
            new T.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x0088ff, emissiveIntensity: 0.7, wireframe: true, transparent: true, opacity: 0.55 })
        );
        const glow = makeGlowSprite(T, glowTexCyan, 3.2, 0.35);
        shieldMesh.add(shell, glow);
        shieldMesh.position.y = 1.1;
        shieldMesh.visible = false;
        runnerGroup.add(shieldMesh);

        scene.add(runnerGroup);
    }

    // ── Chasing Sri Lankan Raksha / Temple Guardian Mask ──
    function buildChaser(T) {
        chaserGroup = new T.Group();
        const maskMat = new T.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.38, metalness: 0.42 });
        const eyeMat = new T.MeshBasicMaterial({ color: 0x00ff88 });

        const face = new T.Mesh(new T.DodecahedronGeometry(0.88, 1), maskMat);
        face.scale.set(1.0, 1.15, 0.65);
        face.position.y = 1.85;
        chaserGroup.add(face);

        // Ornate Naga Raksha Golden Crown Spires
        for (let i = -3; i <= 3; i++) {
            const spire = new T.Mesh(new T.ConeGeometry(0.18, 0.92 - Math.abs(i) * 0.1, 6), matGold);
            spire.position.set(i * 0.28, 2.75 - Math.abs(i) * 0.12, 0);
            spire.rotation.z = -i * 0.2;
            chaserGroup.add(spire);
        }

        const eyeL = new T.Mesh(new T.SphereGeometry(0.15, 10, 10), eyeMat); eyeL.position.set(-0.32, 1.98, -0.45);
        const eyeR = new T.Mesh(new T.SphereGeometry(0.15, 10, 10), eyeMat); eyeR.position.set(0.32, 1.98, -0.45);
        const aura = makeGlowSprite(T, glowTexPink, 3.6, 0.55);
        aura.position.set(0, 1.9, 0.1);
        chaserGroup.add(eyeL, eyeR, aura);

        chaserGroup.position.set(0, 0, chaserDist);
        scene.add(chaserGroup);
    }

    // ── Realistic Multi-Frond Sri Lankan Coconut Palm ──
    function makePalmTree(T, side) {
        const g = new T.Group();
        const trunkMat = new T.MeshStandardMaterial({ color: 0x61442e, roughness: 0.92 });
        const frondMat = new T.MeshStandardMaterial({ color: 0x1e6b32, roughness: 0.62, metalness: 0.05, side: T.DoubleSide });

        const lean = -side * 0.16;
        for (let i = 0; i < 5; i++) {
            const seg = new T.Mesh(new T.CylinderGeometry(0.21 - i * 0.025, 0.26 - i * 0.025, 1.65, 8), trunkMat);
            seg.position.set(lean * i * i * 0.45, i * 1.52 + 0.8, 0);
            seg.rotation.z = -lean * (i + 0.5) * 0.3;
            seg.castShadow = true;
            g.add(seg);
        }
        const topX = lean * 16 * 0.45;
        const topY = 7.6;

        // Coconuts
        const nutMat = new T.MeshStandardMaterial({ color: 0x4e351c, roughness: 0.72 });
        for (let c = 0; c < 4; c++) {
            const a = c * 1.57;
            const nut = new T.Mesh(new T.SphereGeometry(0.22, 8, 8), nutMat);
            nut.position.set(topX + Math.cos(a) * 0.28, topY - 0.25, Math.sin(a) * 0.28);
            g.add(nut);
        }

        // Crown of 9 lush arched fronds
        const crown = new T.Group();
        crown.position.set(topX, topY, 0);
        for (let f = 0; f < 9; f++) {
            const angle = (f / 9) * Math.PI * 2;
            const frond = new T.Mesh(new T.ConeGeometry(0.68, 4.1, 4), frondMat);
            frond.scale.set(1, 1, 0.14);
            frond.position.set(Math.cos(angle) * 1.75, 0.15, Math.sin(angle) * 1.75);
            frond.rotation.y = -angle + Math.PI / 2;
            frond.rotation.x = Math.PI * 0.64;
            crown.add(frond);
        }
        g.add(crown);
        g.userData.crown = crown;
        return g;
    }

    // ── Glowing Brass Pahana Oil Lamp with Additive Bloom ──
    function makePahanaLamp(T) {
        const g = new T.Group();
        const base = new T.Mesh(new T.CylinderGeometry(0.14, 0.28, 0.35, 10), matGold);
        base.position.y = 0.18;
        const stand = new T.Mesh(new T.CylinderGeometry(0.06, 0.11, 1.45, 10), matGold);
        stand.position.y = 1.05;
        const bowl = new T.Mesh(new T.CylinderGeometry(0.36, 0.14, 0.24, 10), matGold);
        bowl.position.y = 1.85;
        const flameOut = new T.Mesh(new T.ConeGeometry(0.18, 0.52, 7), matFlameOuter);
        flameOut.position.y = 2.22;
        const flameIn = new T.Mesh(new T.ConeGeometry(0.09, 0.32, 6), matFlameCore);
        flameIn.position.y = 2.16;
        const halo = makeGlowSprite(T, glowTexAmber, 2.3, 0.85);
        halo.position.y = 2.22;

        g.add(base, stand, bowl, flameOut, flameIn, halo);
        g.userData.flame = flameOut;
        g.userData.halo = halo;
        return g;
    }

    // ── Elevated Stone Causeway + Reflective Sigiriya Water Gardens ──
    function buildRoadSegments(T) {
        roadSegments = [];
        const bankMat = new T.MeshStandardMaterial({ color: 0x162d1b, roughness: 0.96 });

        for (let i = 0; i < NUM_SEGMENTS; i++) {
            const seg = new T.Group();

            // PBR Stone Causeway Deck
            const deck = new T.Mesh(new T.BoxGeometry(8.6, 0.8, SEGMENT_LEN), matRoad);
            deck.position.y = -0.4;
            deck.receiveShadow = true;
            seg.add(deck);

            // Reflective Sigiriya Water Garden Pools on both sides!
            const waterL = new T.Mesh(new T.PlaneGeometry(18, SEGMENT_LEN), matWater);
            waterL.rotation.x = -Math.PI / 2;
            waterL.position.set(-13.8, -0.82, 0);
            const waterR = waterL.clone();
            waterR.position.x = 13.8;
            seg.add(waterL, waterR);

            // Distant lush jungle banks beyond the water gardens
            const bankL = new T.Mesh(new T.PlaneGeometry(45, SEGMENT_LEN), bankMat);
            bankL.rotation.x = -Math.PI / 2;
            bankL.position.set(-44, -0.75, 0);
            const bankR = bankL.clone();
            bankR.position.x = 44;
            seg.add(bankL, bankR);

            // Stepped ancient carved stone balustrades
            const railL = new T.Mesh(new T.BoxGeometry(0.62, 0.95, SEGMENT_LEN), matMossStone);
            railL.position.set(-4.6, 0.18, 0); railL.receiveShadow = true; railL.castShadow = true;
            const railR = railL.clone(); railR.position.x = 4.6;
            seg.add(railL, railR);

            // Scenery: Palms, Stepped Polonnaruwa Pillars, & Glowing Pahana Lamps
            const flames = [];
            const crowns = [];
            for (const side of [-1, 1]) {
                const palm = makePalmTree(T, side);
                palm.position.set(side * (8.4 + (i % 2) * 1.5), -0.9, -4 + side * 3);
                seg.add(palm);
                crowns.push(palm.userData.crown);

                const palm2 = makePalmTree(T, side);
                palm2.position.set(side * (13.2 + (i % 3) * 1.2), -0.9, 6);
                palm2.scale.setScalar(1.18);
                seg.add(palm2);
                crowns.push(palm2.userData.crown);

                // Stepped Temple Column with Capital
                const colGroup = new T.Group();
                const colShaft = new T.Mesh(new T.BoxGeometry(0.88, 4.4, 0.88), matStone);
                colShaft.position.y = 2.2; colShaft.castShadow = true; colShaft.receiveShadow = true;
                const colCap = new T.Mesh(new T.BoxGeometry(1.22, 0.45, 1.22), matMossStone);
                colCap.position.y = 4.55; colCap.castShadow = true;
                colGroup.add(colShaft, colCap);
                colGroup.position.set(side * 5.25, 0, -SEGMENT_LEN * 0.25);
                seg.add(colGroup);

                // Pahana Brass Oil Lamp
                const lamp = makePahanaLamp(T);
                lamp.position.set(side * 4.6, 0.65, SEGMENT_LEN * 0.25);
                seg.add(lamp);
                flames.push(lamp.userData);
            }

            seg.userData.flames = flames;
            seg.userData.crowns = crowns;
            seg.position.z = -i * SEGMENT_LEN + SEGMENT_LEN * 0.4;
            scene.add(seg);
            roadSegments.push(seg);
        }
    }

    // ── Detailed Sri Lankan Obstacles ──
    function spawnObstacleRow(zPos) {
        const T = THREE_LIB;
        const count = (speed > 26 && Math.random() < 0.5) ? 2 : 1;
        const lanes = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, count);

        lanes.forEach(ln => {
            const r = Math.random();
            let type, mesh, halfW = 0.95, halfD = 0.72;

            if (r < 0.26) {
                // Carved Fallen Moonstone Pillar -> JUMP
                type = 'low';
                const g = new T.Group();
                const body = new T.Mesh(new T.CylinderGeometry(0.48, 0.52, 2.2, 12), matStone);
                body.rotation.z = Math.PI / 2; body.position.y = 0.52;
                body.castShadow = true; body.receiveShadow = true;
                const bandL = new T.Mesh(new T.TorusGeometry(0.5, 0.06, 8, 16), matGold);
                bandL.rotation.y = Math.PI / 2; bandL.position.set(-0.75, 0.52, 0);
                const bandR = bandL.clone(); bandR.position.x = 0.75;
                const capL = new T.Mesh(new T.BoxGeometry(0.32, 1.15, 1.1), matMossStone);
                capL.position.set(-1.05, 0.55, 0);
                const capR = capL.clone(); capR.position.x = 1.05;
                g.add(body, bandL, bandR, capL, capR);
                mesh = g;
            } else if (r < 0.52) {
                // Royal Pahana Fire Trough with Bloom -> JUMP
                type = 'low';
                const g = new T.Group();
                const trough = new T.Mesh(new T.BoxGeometry(2.15, 0.55, 0.88), matStone);
                trough.position.y = 0.28; trough.castShadow = true;
                const trim = new T.Mesh(new T.BoxGeometry(2.22, 0.1, 0.94), matGold);
                trim.position.y = 0.55;
                g.add(trough, trim);
                for (let f = -1; f <= 1; f++) {
                    const fl = new T.Mesh(new T.ConeGeometry(0.28, 0.78, 7), matFlameOuter);
                    fl.position.set(f * 0.58, 0.88, 0);
                    const core = new T.Mesh(new T.ConeGeometry(0.14, 0.48, 6), matFlameCore);
                    core.position.set(f * 0.58, 0.82, 0);
                    g.add(fl, core);
                }
                const fireGlow = makeGlowSprite(T, glowTexAmber, 3.2, 0.75);
                fireGlow.position.set(0, 0.95, 0);
                g.add(fireGlow);
                mesh = g;
            } else if (r < 0.78) {
                // Ornate Carved Makara Torana Arch -> SLIDE UNDER
                type = 'high';
                const g = new T.Group();
                const postL = new T.Mesh(new T.BoxGeometry(0.34, 3.1, 0.48), matStone);
                postL.position.set(-1.12, 1.55, 0); postL.castShadow = true;
                const postR = postL.clone(); postR.position.x = 1.12;
                const beam = new T.Mesh(new T.BoxGeometry(2.65, 1.05, 0.68), matWood);
                beam.position.y = 1.78; beam.castShadow = true;
                const crest = new T.Mesh(new T.ConeGeometry(0.45, 0.75, 6), matGold);
                crest.position.y = 2.65;
                const crestGlow = makeGlowSprite(T, glowTexAmber, 1.8, 0.55);
                crestGlow.position.y = 2.65;
                g.add(postL, postR, beam, crest, crestGlow);
                mesh = g;
            } else {
                // Mossy Ancient Guardstone Monolith -> SWITCH LANES
                type = 'full';
                const g = new T.Group();
                const rock = new T.Mesh(new T.DodecahedronGeometry(1.2, 1), matMossStone);
                rock.position.y = 1.18; rock.scale.set(0.98, 1.38, 0.92);
                rock.castShadow = true; rock.receiveShadow = true;
                const cap = new T.Mesh(new T.TorusGeometry(0.65, 0.08, 8, 14), matGold);
                cap.position.set(0, 1.45, 0.92);
                g.add(rock, cap);
                mesh = g;
                halfD = 0.95;
            }

            mesh.position.set(LANE_X[ln], 0, zPos);
            scene.add(mesh);
            obstacles.push({ mesh, lane: ln, type, halfW, halfD });
        });
    }

    // ── Golden Lotus Coins & Glowing Power-Ups ──
    function spawnCoinsAndPowerups(zPos) {
        const T = THREE_LIB;
        const ln = Math.floor(Math.random() * 3);
        const arc = Math.random() < 0.38;
        const count = 5;

        for (let i = 0; i < count; i++) {
            const g = new T.Group();
            const coin = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.11, 16), matGold);
            coin.rotation.x = Math.PI / 2;
            const halo = makeGlowSprite(T, glowTexAmber, 1.35, 0.45);
            g.add(coin, halo);
            const y = arc ? 1.1 + Math.sin((i / (count - 1)) * Math.PI) * 2.15 : 1.08;
            g.position.set(LANE_X[ln], y, zPos - i * 2.25);
            scene.add(g);
            coins.push({ mesh: g, coin });
        }

        if (Math.random() < 0.25) {
            const pLane = (ln + 1 + Math.floor(Math.random() * 2)) % 3;
            const kind = Math.random() < 0.55 ? 'shield' : 'magnet';
            const g = new T.Group();
            const core = kind === 'shield'
                ? new T.Mesh(new T.OctahedronGeometry(0.54, 0), matSapphire)
                : new T.Mesh(new T.TorusGeometry(0.42, 0.15, 12, 20), matMagnet);
            const halo = makeGlowSprite(T, kind === 'shield' ? glowTexCyan : glowTexPink, 2.2, 0.72);
            g.add(core, halo);
            g.position.set(LANE_X[pLane], 1.38, zPos - 5);
            scene.add(g);
            powerups.push({ mesh: g, core, kind });
        }
    }

    // ── Particle Bursts & Dust Puffs ──
    function spawnBurst(x, y, z, colorHex, count = 14) {
        const T = THREE_LIB;
        const mat = new T.MeshBasicMaterial({ color: colorHex });
        const geo = new T.BoxGeometry(0.15, 0.15, 0.15);
        for (let i = 0; i < count; i++) {
            const m = new T.Mesh(geo, mat);
            m.position.set(x, y, z);
            scene.add(m);
            particles.push({
                mesh: m,
                vx: (Math.random() - 0.5) * 8.5,
                vy: 2 + Math.random() * 7.5,
                vz: (Math.random() - 0.5) * 8.5,
                life: 0.5 + Math.random() * 0.35
            });
        }
    }

    // ── Reset World ──
    function resetWorld() {
        obstacles.forEach(o => scene.remove(o.mesh)); obstacles = [];
        coins.forEach(c => scene.remove(c.mesh)); coins = [];
        powerups.forEach(p => scene.remove(p.mesh)); powerups = [];
        particles.forEach(pt => scene.remove(pt.mesh)); particles = [];

        lane = 1; targetX = 0; playerY = 0; velY = 0;
        isJumping = false; isSliding = false; slideTimer = 0;
        invulnTimer = 0; speed = BASE_SPEED; distance = 0; score = 0;
        coinCount = 0; combo = 0; comboTimer = 0;
        hasShield = false; magnetTimer = 0;
        nextSpawnDist = 26; nextCoinDist = 13; shakeTimer = 0; chaserDist = 5.4;

        runnerGroup.position.set(0, 0, 0);
        runnerGroup.rotation.set(0, 0, 0);
        shieldMesh.visible = false;
        chaserGroup.position.set(0, 0, chaserDist);
        camera.fov = 60; camera.updateProjectionMatrix();

        for (let z = -24; z >= -100; z -= 24) {
            spawnObstacleRow(z);
            spawnCoinsAndPowerups(z + 11);
        }
        updateHUD();
    }

    // ── Player Controls ──
    function handleInput(action, ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        if (state !== 'playing') return;

        if (action === 'left' && lane > 0) {
            lane--; targetX = LANE_X[lane]; sfxSwitch();
        } else if (action === 'right' && lane < 2) {
            lane++; targetX = LANE_X[lane]; sfxSwitch();
        } else if (action === 'jump') {
            if (!isJumping) {
                isJumping = true;
                isSliding = false; slideTimer = 0;
                velY = JUMP_VEL;
                sfxJump();
                spawnBurst(runnerGroup.position.x, 0.2, 0, 0xd4a373, 7);
            }
        } else if (action === 'slide') {
            if (isJumping) velY = -24;
            isSliding = true;
            slideTimer = 0.68;
            sfxSlide();
        }
    }

    // ── Dynamic Sunset -> Perahera Night Atmosphere Shader ──
    function updateAtmosphere(dt) {
        worldTime += dt;
        const cycle = (Math.sin(worldTime * 0.08 - Math.PI / 2) + 1) * 0.5;
        const T = THREE_LIB;

        if (skyUniforms) {
            const topD = new T.Color(0x160e2e), topN = new T.Color(0x040714);
            const midD = new T.Color(0x7c2d3a), midN = new T.Color(0x0d1633);
            const horD = new T.Color(0xff8c42), horN = new T.Color(0x1a2848);
            skyUniforms.uTopColor.value.copy(topD).lerp(topN, cycle);
            skyUniforms.uMidColor.value.copy(midD).lerp(midN, cycle);
            skyUniforms.uHorizonColor.value.copy(horD).lerp(horN, cycle);
            skyUniforms.uSunDir.value.set(0.14, 0.24 - cycle * 0.16, -0.96).normalize();
            skyUniforms.uSunColor.value.setHex(cycle > 0.65 ? 0xcfe4ff : 0xffd27d);
            scene.fog.color.copy(skyUniforms.uHorizonColor.value).lerp(skyUniforms.uMidColor.value, 0.55);
        }

        // Scroll water garden ripples smoothly
        if (waterTexNormal) {
            waterTexNormal.offset.y -= dt * (state === 'playing' ? speed * 0.035 : 0.15);
            waterTexNormal.offset.x += Math.sin(worldTime * 0.7) * dt * 0.04;
        }

        sunLight.intensity = 2.2 - cycle * 1.35;
        hemiLight.intensity = 0.95 - cycle * 0.42;
        runnerTorch.intensity = (1.6 + cycle * 2.1) + Math.sin(worldTime * 16) * 0.22;
        if (starsPoints) starsPoints.material.opacity = 0.08 + cycle * 0.9;
    }

    // ── HUD Updates ──
    function updateHUD() {
        const elScore = document.getElementById('sr-score');
        const elDist = document.getElementById('sr-dist');
        const elCoins = document.getElementById('sr-coins');
        const elBest = document.getElementById('sr-best');
        if (elScore) elScore.textContent = Math.floor(score).toLocaleString();
        if (elDist) elDist.textContent = Math.floor(distance) + 'm';
        if (elCoins) elCoins.textContent = coinCount;
        if (elBest) elBest.textContent = Math.max(bestScore, Math.floor(score)).toLocaleString();

        const pBar = document.getElementById('sr-powerup-bar');
        const pLbl = document.getElementById('sr-powerup-label');
        const pFill = document.getElementById('sr-powerup-fill');
        if (pBar) {
            if (magnetTimer > 0) {
                pBar.hidden = false;
                if (pLbl) pLbl.textContent = hasShield ? '💎 Shield + 🧲 Magnet' : '🧲 Tusker Magnet';
                if (pFill) pFill.style.width = Math.min(100, (magnetTimer / 8) * 100) + '%';
            } else if (hasShield) {
                pBar.hidden = false;
                if (pLbl) pLbl.textContent = '💎 Nil Manik Shield Active';
                if (pFill) pFill.style.width = '100%';
            } else {
                pBar.hidden = true;
            }
        }
    }

    function triggerGameOver() {
        state = 'gameover';
        sfxCrash();
        spawnBurst(runnerGroup.position.x, 1.2, 0, 0xff5533, 28);
        const finalScore = Math.floor(score);
        const isNewBest = finalScore > bestScore;
        if (isNewBest) {
            bestScore = finalScore;
            localStorage.setItem(BEST_KEY, String(bestScore));
        }
        document.getElementById('sr-final-score').textContent = finalScore.toLocaleString();
        document.getElementById('sr-final-dist').textContent = Math.floor(distance) + 'm';
        document.getElementById('sr-final-coins').textContent = coinCount;
        document.getElementById('sr-final-best').textContent = bestScore.toLocaleString();
        document.getElementById('sr-new-best').hidden = !isNewBest;
        document.getElementById('sr-gameover-overlay').hidden = false;
        document.getElementById('sr-touch-controls').hidden = true;
    }

    // ── Main 60fps Loop ──
    function tick(now) {
        animFrameId = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
        lastTime = now;

        if (state === 'playing') {
            speed = Math.min(MAX_SPEED, BASE_SPEED + distance * 0.016);
            const moveZ = speed * dt;
            distance += moveZ * 0.65;
            score += moveZ * 1.45;

            if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) combo = 0; }
            if (invulnTimer > 0) invulnTimer -= dt;
            if (magnetTimer > 0) magnetTimer -= dt;
            if (shakeTimer > 0) shakeTimer -= dt;

            // Smooth lane interpolation + lean
            const prevX = runnerGroup.position.x;
            runnerGroup.position.x += (targetX - prevX) * Math.min(1, dt * 15);
            runnerGroup.rotation.z = (targetX - runnerGroup.position.x) * -0.12;
            runnerTorch.position.x = runnerGroup.position.x;

            // Jump physics
            if (isJumping) {
                velY += GRAVITY * dt;
                playerY += velY * dt;
                if (playerY <= 0) {
                    playerY = 0; velY = 0; isJumping = false;
                    shakeTimer = 0.08;
                    spawnBurst(runnerGroup.position.x, 0.1, 0, 0xc2956e, 5);
                }
            }
            runnerGroup.position.y = playerY;

            // Subtle running dust trail
            dustTimer -= dt;
            if (!isJumping && dustTimer <= 0) {
                dustTimer = 0.14;
                spawnBurst(runnerGroup.position.x + (Math.random() - 0.5) * 0.3, 0.08, 0.25, 0xb08968, 1);
            }

            if (isSliding) {
                slideTimer -= dt;
                if (slideTimer <= 0) isSliding = false;
            }

            // Articulated runner animation + multi-segment flowing sash
            const runPhase = distance * 1.6;
            const body = runnerParts.body;
            if (isSliding) {
                body.scale.y = 0.5;
                body.position.y = -0.16;
                body.rotation.x = -0.48;
            } else {
                body.scale.y = 1;
                body.position.y = isJumping ? 0.14 : Math.abs(Math.sin(runPhase)) * 0.14;
                body.rotation.x = isJumping ? 0.24 : 0.1;
            }
            runnerParts.legL.rotation.x = isJumping ? 0.65 : Math.sin(runPhase) * 0.9;
            runnerParts.legR.rotation.x = isJumping ? -0.55 : -Math.sin(runPhase) * 0.9;
            runnerParts.armL.rotation.x = -Math.sin(runPhase) * 0.8;
            runnerParts.armR.rotation.x = Math.sin(runPhase) * 0.8;
            if (runnerParts.scarfSegs) {
                runnerParts.scarfSegs.forEach((seg, idx) => {
                    seg.position.y = 1.46 - idx * 0.05 + Math.sin(runPhase * 1.4 - idx * 0.8) * (0.04 + idx * 0.03);
                    seg.rotation.x = Math.sin(runPhase * 1.4 - idx) * 0.2;
                });
            }

            shieldMesh.visible = hasShield;
            if (hasShield) shieldMesh.rotation.y += dt * 2.4;

            // Chasing Yakka Mask Guardian
            chaserDist += ((invulnTimer > 0 ? 2.7 : 5.5) - chaserDist) * dt * 2;
            chaserGroup.position.x += (runnerGroup.position.x - chaserGroup.position.x) * dt * 5;
            chaserGroup.position.z = chaserDist;
            chaserGroup.position.y = Math.sin(worldTime * 5.2) * 0.3;
            chaserGlow.position.set(chaserGroup.position.x, 2.2, chaserDist);

            // Scroll road segments + animate oil lamp flames & palm breeze
            for (const seg of roadSegments) {
                seg.position.z += moveZ;
                if (seg.position.z > SEGMENT_LEN * 1.1) {
                    seg.position.z -= NUM_SEGMENTS * SEGMENT_LEN;
                }
                if (seg.userData.flames) {
                    for (const f of seg.userData.flames) {
                        const flick = 0.86 + Math.sin(worldTime * 15 + seg.position.z) * 0.2;
                        f.flame.scale.y = flick;
                        f.halo.scale.setScalar(2.15 + Math.sin(worldTime * 12 + seg.position.z) * 0.28);
                    }
                }
                if (seg.userData.crowns) {
                    for (const cr of seg.userData.crowns) {
                        cr.rotation.z = Math.sin(worldTime * 1.8 + seg.position.z * 0.1) * 0.06;
                    }
                }
            }

            // Spawn new rows
            if (distance >= nextSpawnDist) {
                spawnObstacleRow(-114);
                nextSpawnDist = distance + Math.max(12.5, 22 - speed * 0.18);
            }
            if (distance >= nextCoinDist) {
                spawnCoinsAndPowerups(-108);
                nextCoinDist = distance + 15;
            }

            // Obstacles collision
            const px = runnerGroup.position.x;
            const py = playerY;
            for (let i = obstacles.length - 1; i >= 0; i--) {
                const o = obstacles[i];
                o.mesh.position.z += moveZ;
                const oz = o.mesh.position.z;

                if (invulnTimer <= 0 && Math.abs(oz) < o.halfD + 0.32 && Math.abs(px - o.mesh.position.x) < o.halfW) {
                    let hit = false;
                    if (o.type === 'low') hit = py < 1.02;
                    else if (o.type === 'high') hit = !isSliding && py < 1.9;
                    else hit = true;

                    if (hit) {
                        if (hasShield) {
                            hasShield = false;
                            invulnTimer = 1.45;
                            shakeTimer = 0.3;
                            sfxShieldBreak();
                            spawnBurst(px, 1.3, 0, 0x00e5ff, 26);
                            scene.remove(o.mesh);
                            obstacles.splice(i, 1);
                            continue;
                        } else {
                            triggerGameOver();
                            break;
                        }
                    }
                }
                if (oz > 12) {
                    scene.remove(o.mesh);
                    obstacles.splice(i, 1);
                }
            }

            // Golden Lotus Coins
            for (let i = coins.length - 1; i >= 0; i--) {
                const c = coins[i];
                c.mesh.position.z += moveZ;
                c.coin.rotation.z += dt * 4.8;

                if (magnetTimer > 0 && c.mesh.position.z > -18 && c.mesh.position.z < 2) {
                    c.mesh.position.x += (px - c.mesh.position.x) * dt * 12;
                    c.mesh.position.y += (py + 1.1 - c.mesh.position.y) * dt * 12;
                }

                if (Math.abs(px - c.mesh.position.x) < 0.95 && Math.abs((py + 1.0) - c.mesh.position.y) < 1.15 && Math.abs(c.mesh.position.z) < 1.05) {
                    coinCount++;
                    combo++; comboTimer = 2.2;
                    score += 50 + Math.min(combo, 10) * 5;
                    sfxCoin();
                    spawnBurst(c.mesh.position.x, c.mesh.position.y, 0, 0xffd166, 8);
                    scene.remove(c.mesh);
                    coins.splice(i, 1);
                    continue;
                }
                if (c.mesh.position.z > 10) {
                    scene.remove(c.mesh);
                    coins.splice(i, 1);
                }
            }

            // Power-ups
            for (let i = powerups.length - 1; i >= 0; i--) {
                const p = powerups[i];
                p.mesh.position.z += moveZ;
                p.core.rotation.y += dt * 3.2;
                p.mesh.position.y = 1.38 + Math.sin(worldTime * 4 + i) * 0.22;

                if (Math.abs(px - p.mesh.position.x) < 1.05 && Math.abs(p.mesh.position.z) < 1.15) {
                    if (p.kind === 'shield') {
                        hasShield = true;
                        spawnBurst(px, 1.3, 0, 0x00e5ff, 18);
                    } else {
                        magnetTimer = 8.0;
                        spawnBurst(px, 1.3, 0, 0xff2d78, 18);
                    }
                    sfxPowerup();
                    scene.remove(p.mesh);
                    powerups.splice(i, 1);
                    continue;
                }
                if (p.mesh.position.z > 10) {
                    scene.remove(p.mesh);
                    powerups.splice(i, 1);
                }
            }

            // Drift fireflies
            if (fireflies) {
                const pos = fireflies.geometry.attributes.position.array;
                for (let i = 0; i < pos.length; i += 3) {
                    pos[i + 2] += moveZ * 0.55;
                    pos[i + 1] += Math.sin(worldTime * 2.2 + i) * 0.008;
                    if (pos[i + 2] > 6) pos[i + 2] = -92;
                }
                fireflies.geometry.attributes.position.needsUpdate = true;
            }

            // Dynamic Speed-Warp FOV + Smooth Follow Camera + Impact Shake
            const targetFov = 60 + ((speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * 11;
            if (Math.abs(camera.fov - targetFov) > 0.05) {
                camera.fov += (targetFov - camera.fov) * dt * 2.5;
                camera.updateProjectionMatrix();
            }
            const shakeX = shakeTimer > 0 ? (Math.random() - 0.5) * 0.42 : 0;
            const shakeY = shakeTimer > 0 ? (Math.random() - 0.5) * 0.42 : 0;
            camera.position.x += (px * 0.46 - camera.position.x) * dt * 6 + shakeX;
            camera.position.y += (4.45 + py * 0.35 - camera.position.y) * dt * 6 + shakeY;
            camera.lookAt(px * 0.3, 1.65 + py * 0.25, -14);

            updateAtmosphere(dt);
            updateHUD();
        } else if (state === 'idle') {
            updateAtmosphere(dt * 0.4);
            camera.position.x = Math.sin(worldTime * 0.4) * 1.4;
            camera.lookAt(0, 1.8, -14);
        }

        // Particles always animate
        for (let i = particles.length - 1; i >= 0; i--) {
            const pt = particles[i];
            pt.life -= dt;
            pt.vy += GRAVITY * 0.45 * dt;
            pt.mesh.position.x += pt.vx * dt;
            pt.mesh.position.y += pt.vy * dt;
            pt.mesh.position.z += pt.vz * dt;
            pt.mesh.scale.setScalar(Math.max(0.01, pt.life * 1.45));
            if (pt.life <= 0) {
                scene.remove(pt.mesh);
                particles.splice(i, 1);
            }
        }

        if (renderer && scene && camera) renderer.render(scene, camera);
    }

    // ── Desktop Keyboard & Mobile Swipe Bindings ──
    let bindingsInit = false;
    function initBindings() {
        if (bindingsInit) return;
        bindingsInit = true;

        window.addEventListener('keydown', e => {
            if (/input|textarea|select/i.test(document.activeElement?.tagName || '')) return;
            if (state === 'playing') {
                if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', ' '].includes(e.key)) {
                    e.preventDefault();
                }
                if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') handleInput('left');
                else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') handleInput('right');
                else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') handleInput('jump');
                else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') handleInput('slide');
                else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') togglePause();
                else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
            } else if (state === 'paused' && (e.key === 'p' || e.key === 'P' || e.key === 'Escape')) {
                togglePause();
            }
        });

        const vp = document.getElementById('sr-viewport');
        if (vp) {
            let sx = 0, sy = 0, swiped = false;
            vp.addEventListener('touchstart', e => {
                if (state !== 'playing' || !e.touches.length) return;
                sx = e.touches[0].clientX;
                sy = e.touches[0].clientY;
                swiped = false;
            }, { passive: true });

            vp.addEventListener('touchmove', e => {
                if (state !== 'playing' || swiped || !e.touches.length) return;
                e.preventDefault();
                const dx = e.touches[0].clientX - sx;
                const dy = e.touches[0].clientY - sy;
                if (Math.abs(dx) > 26 || Math.abs(dy) > 26) {
                    swiped = true;
                    if (Math.abs(dx) > Math.abs(dy)) handleInput(dx > 0 ? 'right' : 'left');
                    else handleInput(dy < 0 ? 'jump' : 'slide');
                }
            }, { passive: false });
        }
    }

    function showTouchControlsIfMobile() {
        const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.innerWidth <= 820;
        const el = document.getElementById('sr-touch-controls');
        if (el) el.hidden = !isTouch;
    }

    async function start() {
        const btn = document.getElementById('sr-start-btn');
        const loading = document.getElementById('sr-loading-msg');
        if (btn) btn.disabled = true;
        if (loading) loading.hidden = false;

        try {
            if (!THREE_LIB) await loadThree();
            if (!renderer) initScene();
            initBindings();
            resetWorld();
            state = 'playing';
            document.getElementById('sr-start-overlay').hidden = true;
            document.getElementById('sr-gameover-overlay').hidden = true;
            document.getElementById('sr-pause-overlay').hidden = true;
            document.getElementById('sr-hud').hidden = false;
            showTouchControlsIfMobile();
            ensureAudio();
            lastTime = performance.now();
            if (!animFrameId) tick(lastTime);
        } catch (err) {
            if (loading) {
                loading.hidden = false;
                loading.textContent = '❌ WebGL / 3D engine could not load. Please check your connection.';
            }
            console.error('SigiriyaRun error:', err);
        } finally {
            if (btn) btn.disabled = false;
        }
    }

    function restart() {
        if (!renderer) { start(); return; }
        resetWorld();
        state = 'playing';
        document.getElementById('sr-gameover-overlay').hidden = true;
        document.getElementById('sr-pause-overlay').hidden = true;
        document.getElementById('sr-hud').hidden = false;
        showTouchControlsIfMobile();
        lastTime = performance.now();
    }

    function togglePause() {
        if (state === 'playing') {
            state = 'paused';
            document.getElementById('sr-pause-overlay').hidden = false;
            document.getElementById('sr-touch-controls').hidden = true;
            const pb = document.getElementById('sr-pause-btn');
            if (pb) pb.textContent = '▶ Resume';
        } else if (state === 'paused') {
            state = 'playing';
            document.getElementById('sr-pause-overlay').hidden = true;
            showTouchControlsIfMobile();
            const pb = document.getElementById('sr-pause-btn');
            if (pb) pb.textContent = '⏸ Pause';
            lastTime = performance.now();
        }
    }

    function toggleMute() {
        muted = !muted;
        const b = document.getElementById('sr-sound-btn');
        if (b) b.textContent = muted ? '🔇 Muted' : '🔊 Sound';
    }

    function toggleFullscreen() {
        const shell = document.getElementById('sigiriya-shell');
        if (!shell) return;
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
            (shell.requestFullscreen || shell.webkitRequestFullscreen)?.call(shell);
        } else {
            (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
        }
    }

    window.SigiriyaRun = {
        start,
        restart,
        togglePause,
        toggleMute,
        toggleFullscreen,
        input: handleInput
    };
})();

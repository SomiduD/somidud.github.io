'use strict';
// ============================================================
// CONSTANTS & STATE
// ============================================================
const MAX_PINNED = 6;
let ALL_PROJECTS = [];
let pinnedProjects = [];
let MASTER_CV_DATA = {};
let generatedCVHTML = null;
let currentCVRole = '';
let adminAuthenticated = sessionStorage.getItem('adminAuthenticated') === 'true';
let chatOpen = false;
let chatHistory = [];
let terminalOpen = false;
let snakeRunning = false;
let snakeTimer = null;
const CELL = 16, COLS = 24, ROWS = 18;
let snake = [], dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 }, food = {}, score = 0;

// Crisp SF-Symbols-style monochrome SVG icons for skills (no cartoon emojis)
const SF_SVG = {
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><circle cx="7" cy="7.5" r="0.8" fill="currentColor"/><circle cx="7" cy="16.5" r="0.8" fill="currentColor"/></svg>',
    db: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.7L19.6 10.6l-5.7 1.9L12 18.2l-1.9-5.7-5.7-1.9 5.7-1.9z"/></svg>',
    cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z"/></svg>',
    git: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M6 8.5v7a2.5 2.5 0 0 0 2.5 2.5H15.5M18 8.5v7"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><line x1="11" y1="18" x2="13" y2="18"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0"/><path d="M16 5.5a3 3 0 0 1 0 5.5M21.5 19.5a5 5 0 0 0-4-4.8"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/></svg>'
};
const SKILL_ICON_RULES = [
    ['react', 'layers'], ['next', 'layers'], ['vite', 'layers'], ['tailwind', 'layers'], ['html', 'globe'],
    ['flutter', 'phone'], ['dart', 'phone'],
    ['spring', 'server'], ['fastapi', 'server'], ['node', 'server'], ['express', 'server'], ['nginx', 'server'], ['rest', 'server'], ['microservice', 'server'], ['socket', 'globe'], ['openapi', 'code'], ['swagger', 'code'],
    ['jwt', 'shield'], ['security', 'shield'], ['pydantic', 'shield'], ['zod', 'shield'],
    ['postgres', 'db'], ['mongo', 'db'], ['sql', 'db'], ['firebase', 'db'], ['flyway', 'db'], ['schema', 'db'],
    ['docker', 'box'], ['github actions', 'git'], ['git', 'git'], ['linux', 'terminal'], ['agile', 'users'],
    ['junit', 'check'], ['testcontainers', 'box'], ['pytest', 'check'], ['jest', 'check'], ['playwright', 'check'], ['cdp', 'terminal'], ['validation', 'check'],
    ['gemini', 'spark'], ['ai sdk', 'spark'], ['mcp', 'spark'], ['pytorch', 'spark'], ['torchvision', 'eye'], ['opencv', 'eye'], ['machine learning', 'spark'], ['neural', 'spark'], ['ml kit', 'spark'],
    ['numpy', 'chart'], ['pandas', 'chart'], ['scikit', 'chart'], ['matplotlib', 'chart'], ['jupyter', 'terminal'],
    ['esp32', 'cpu'], ['iot', 'cpu'], ['operating', 'cpu'], ['parallel', 'cpu'], ['data structures', 'layers'], ['oop', 'code'], ['design patterns', 'layers'],
    ['leadership', 'users'], ['team', 'users'], ['communication', 'users'], ['english', 'globe'], ['sinhala', 'globe'],
    ['ui/ux', 'layers'], ['curation', 'db'], ['annotation', 'check'],
    ['java', 'code'], ['python', 'code'], ['typescript', 'code'], ['javascript', 'code'], ['c#', 'code'], ['c++', 'code'], ['php', 'code'], ['c', 'code']
];
function skillIcon(name) {
    const n = String(name).toLowerCase();
    for (const [k, key] of SKILL_ICON_RULES) { if (k.length > 1 ? n.includes(k) : n === k) return SF_SVG[key] || SF_SVG.code; }
    return SF_SVG.code;
}
function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ============================================================
// MASTER CV DATA (single source of truth: site + chatbot + CV generator)
// ============================================================
const CV_STORE_KEY = 'cvDataOverride';
function cloneData(o) { return JSON.parse(JSON.stringify(o)); }
function getDefaultCV() { return cloneData(window.CV_DEFAULT || { personal: {}, skills: {}, projects: [], education: [], experience: [] }); }
function loadCVOverride() {
    try { const s = localStorage.getItem(CV_STORE_KEY); if (s) return JSON.parse(s); } catch (e) { }
    return null;
}
function saveCVOverride() {
    localStorage.setItem(CV_STORE_KEY, JSON.stringify(MASTER_CV_DATA));
    localStorage.setItem('cvDirty', '1');
    if (typeof updatePublishBadge === 'function') updatePublishBadge();
}

function projectsFromCV() {
    return (MASTER_CV_DATA.projects || []).map((p, i) => ({
        id: p.id ?? (Date.now() + i), title: p.name || p.title || 'Untitled', category: p.category || '',
        description: p.description || '', tags: p.technologies || p.tags || [],
        youtubeUrl: p.youtubeUrl || '', orient: p.orient || 'auto', github: p.github || 'https://github.com/somidud', live: p.live || '#',
        userAdded: !!p.userAdded
    }));
}

// Writes the site's project list back into the CV data so website & CV always agree
function persistProjectsToCV() {
    MASTER_CV_DATA.projects = ALL_PROJECTS.map(p => ({
        id: p.id, name: p.title, category: p.category, description: p.description, technologies: p.tags,
        youtubeUrl: p.youtubeUrl, orient: p.orient || 'auto', github: p.github, live: p.live, userAdded: !!p.userAdded
    }));
    saveCVOverride();
}

function refreshSiteFromCV() {
    ALL_PROJECTS = projectsFromCV();
    pinnedProjects = loadPinnedProjects().filter(id => ALL_PROJECTS.some(p => p.id === id));
    if (!pinnedProjects.length) pinnedProjects = ALL_PROJECTS.slice(0, MAX_PINNED).map(p => p.id);
    renderPinnedGrid();
    renderTimeline();
    renderExperience();
    renderSkillsGrid();
    renderAboutBits();
    if (typeof initProfileSlideshow === 'function') initProfileSlideshow();
}

async function initMasterData() {
    let base;
    try {
        const res = await fetch('master_cv_data.json?v=' + Date.now());
        if (!res.ok) throw new Error('JSON not found');
        base = await res.json();
    } catch (e) {
        console.warn('master_cv_data.json unavailable — using bundled defaults');
        base = getDefaultCV();
    }
    MASTER_CV_DATA = loadCVOverride() || base;
    // Migrate old email & old LinkedIn URL automatically if browser had a cached override
    if (MASTER_CV_DATA.personal) {
        let migrated = false;
        if (MASTER_CV_DATA.personal.email === 'somidudilan2001@gmail.com') {
            MASTER_CV_DATA.personal.email = 'somidu.d.ranasinghe@gmail.com'; migrated = true;
        }
        if (MASTER_CV_DATA.personal.linkedin && MASTER_CV_DATA.personal.linkedin.includes('aaa819242')) {
            MASTER_CV_DATA.personal.linkedin = 'linkedin.com/in/somidu-dilankara'; migrated = true;
        }
        if (MASTER_CV_DATA.personal.headline === 'Full-Stack Software Engineer | AI & IoT Developer' || MASTER_CV_DATA.personal.headline === 'Computer Science Undergraduate, University of Plymouth | Full-Stack, AI & IoT Developer') {
            MASTER_CV_DATA.personal.headline = base.personal?.headline || 'Computer Science Undergraduate, University of Plymouth | Full-Stack (Java/Spring Boot, Next.js, FastAPI) & AI Engineer'; migrated = true;
        }
        if (MASTER_CV_DATA.personal.phone === '071-5480383') {
            MASTER_CV_DATA.personal.phone = '+94 71 548 0383'; migrated = true;
        }
        if (migrated) saveCVOverride();
    }
    ['softSkills', 'languages', 'activities', 'references', 'mainStack'].forEach(k => { if (MASTER_CV_DATA[k] === undefined && base[k] !== undefined) MASTER_CV_DATA[k] = base[k]; });
    // Ensure newly added default projects (e.g. CIFAR-10 & FER2013) appear & stay synced even if browser has a cached override
    if (Array.isArray(base.projects) && Array.isArray(MASTER_CV_DATA.projects)) {
        let projChanged = false;
        const haveIds = new Set(MASTER_CV_DATA.projects.map(p => p.id));
        const missingNew = base.projects.filter(p => (p.id === 10 || p.id === 11 || p.id === 12) && !haveIds.has(p.id));
        if (missingNew.length) {
            MASTER_CV_DATA.projects.unshift(...missingNew);
            MASTER_CV_DATA.pinned = [10, 11, 12, 1, 2, 8];
            localStorage.setItem('pinnedProjects', JSON.stringify(MASTER_CV_DATA.pinned));
            projChanged = true;
        }
        const missingProjs = base.projects.filter(p => (p.id === 8 || p.id === 9) && !haveIds.has(p.id));
        if (missingProjs.length) {
            MASTER_CV_DATA.projects.splice(Math.min(5, MASTER_CV_DATA.projects.length), 0, ...missingProjs);
            projChanged = true;
        }
        MASTER_CV_DATA.projects.forEach(p => {
            if ((p.id === 8 || p.id === 9) && p.period) { p.period = ''; projChanged = true; }
            if (p.description && p.description.includes('(PUSL3123 AI & Machine Learning) ')) {
                p.description = p.description.replace('(PUSL3123 AI & Machine Learning) ', '');
                projChanged = true;
            }
        });
        // Sync updated default summary, skills, mainStack, and referee typo if cached browser override is outdated
        if (MASTER_CV_DATA.summary && (MASTER_CV_DATA.summary.startsWith('Adaptable and detail-oriented') || MASTER_CV_DATA.summary.includes('end-to-end software across full-stack') || MASTER_CV_DATA.summary.includes('building full-stack web, applied AI, and mobile software'))) {
            MASTER_CV_DATA.summary = base.summary; projChanged = true;
        }
        if (base.mainStack && Array.isArray(MASTER_CV_DATA.mainStack)) {
            base.mainStack.forEach(sk => { if (!MASTER_CV_DATA.mainStack.includes(sk)) { MASTER_CV_DATA.mainStack.push(sk); projChanged = true; } });
        }
        if (base.skills && MASTER_CV_DATA.skills) {
            Object.entries(base.skills).forEach(([cat, list]) => {
                if (!MASTER_CV_DATA.skills[cat]) { MASTER_CV_DATA.skills[cat] = [...list]; projChanged = true; }
                else list.forEach(sk => { if (!MASTER_CV_DATA.skills[cat].includes(sk)) { MASTER_CV_DATA.skills[cat].push(sk); projChanged = true; } });
            });
        }
        if (Array.isArray(MASTER_CV_DATA.references)) {
            MASTER_CV_DATA.references.forEach(r => {
                if (r.position && r.position.includes('Computing Security')) { r.position = r.position.replace(/Computing Security/g, 'Computer Security'); projChanged = true; }
            });
        }
        if (projChanged) saveCVOverride();
    }
    refreshSiteFromCV();
}

function renderAboutBits() {
    const p = MASTER_CV_DATA.personal || {};
    const set = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined) el.textContent = v; };
    set('stat-projects', ALL_PROJECTS.length + '+');
    set('stat-skills', Object.values(MASTER_CV_DATA.skills || {}).flat().length + '+');
    set('about-bio', MASTER_CV_DATA.summary || '');
    set('about-location', p.location);
    set('contact-location', p.location);
    set('contact-phone', p.phone);
    set('contact-email', p.email);
    const phoneLink = document.getElementById('about-phone-link');
    if (phoneLink && p.phone) { phoneLink.textContent = p.phone; phoneLink.href = 'tel:' + p.phone.replace(/[^+\d]/g, ''); }
    const tel = document.getElementById('contact-phone-link');
    if (tel && p.phone) { tel.textContent = p.phone; tel.href = 'tel:' + p.phone.replace(/[^+\d]/g, ''); }
}

function renderExperience() {
    const wrap = document.getElementById('exp-wrapper');
    if (!wrap) return;
    const exp = MASTER_CV_DATA.experience || [];
    wrap.innerHTML = exp.length ? exp.map((e, i) => `
        <div class="exp-item reveal visible">
            <div class="exp-dot"></div>
            <div class="exp-card">
                <div class="exp-top"><h3>${esc(e.role)}</h3><span class="exp-period">${esc(e.period)}</span></div>
                <div class="exp-org">${esc(e.organization)}</div>
                <p>${esc(e.details)}</p>
            </div>
        </div>`).join('') : '<p style="color:var(--text-muted)">No experience added yet.</p>';
    const acts = MASTER_CV_DATA.activities || [];
    if (acts.length) wrap.innerHTML += '<h3 class="exp-subhead">Leadership &amp; Activities</h3>' + acts.map(e => `
        <div class="exp-item reveal visible">
            <div class="exp-dot"></div>
            <div class="exp-card">
                <div class="exp-top"><h3>${esc(e.role)}</h3>${e.period ? `<span class="exp-period">${esc(e.period)}</span>` : ''}</div>
                <div class="exp-org">${esc(e.organization)}</div>
                <p>${esc(e.details)}</p>
            </div>
        </div>`).join('');
}

// ============================================================
// PINNING STATE
// ============================================================
function loadPinnedProjects() {
    if (Array.isArray(MASTER_CV_DATA.pinned) && MASTER_CV_DATA.pinned.length) return MASTER_CV_DATA.pinned;
    try {
        const saved = localStorage.getItem('pinnedProjects');
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch (e) { }
    return ALL_PROJECTS.slice(0, 6).map(p => p.id);
}

function savePinnedProjects(arr) {
    localStorage.setItem('pinnedProjects', JSON.stringify(arr));
    MASTER_CV_DATA.pinned = [...arr];
    saveCVOverride();
}
function saveUserProjects() { localStorage.setItem('userProjects', JSON.stringify(ALL_PROJECTS.filter(p => p.userAdded))); }
function loadUserProjects() {
    try {
        const saved = localStorage.getItem('userProjects');
        if (saved) JSON.parse(saved).forEach(p => { if (!ALL_PROJECTS.find(e => e.id === p.id)) ALL_PROJECTS.push(p); });
    } catch (e) { }
}

// ============================================================
// STARTUP (Apple "hello" Style) & TYPEWRITER
// ============================================================
const STARTUP_WORDS = [
    { text: 'hello', script: true },
    { text: 'ආයුබෝවන්', script: false },
    { text: 'வணக்கம்', script: false },
    { text: 'hola', script: true },
    { text: 'bonjour', script: true },
    { text: 'こんにちは', script: false },
    { text: 'hallo', script: true },
    { text: 'नमस्ते', script: false },
    { text: '你好', script: false },
    { text: 'مرحبا', script: false }
];

(function runStartup() {
    const overlay = document.getElementById('startup-overlay');
    const textEl = document.getElementById('startup-text');
    if (!overlay || !textEl) return;
    let idx = 0, dismissed = false, timer = null;

    function finish() {
        if (dismissed) return;
        dismissed = true;
        clearTimeout(timer);
        overlay.classList.add('apple-hello-exit');
        document.body.classList.remove('loading');
        setTimeout(() => { overlay.style.display = 'none'; }, 950);
    }

    // Allow subtle click/tap to enter immediately if desired
    overlay.addEventListener('click', finish, { once: true });

    function next() {
        if (dismissed) return;
        if (idx < STARTUP_WORDS.length) {
            const item = STARTUP_WORDS[idx++];
            textEl.classList.remove('apple-hello-in');
            textEl.classList.toggle('apple-hello-script', !!item.script);
            void textEl.offsetWidth;
            textEl.textContent = item.text;
            textEl.classList.add('apple-hello-in');
            const hold = idx === 1 ? 520 : 280;
            timer = setTimeout(next, hold);
        } else {
            timer = setTimeout(finish, 260);
        }
    }
    window.addEventListener('DOMContentLoaded', next);
})();

function initTypewriter() {
    const el = document.getElementById('typewriter-text');
    if (!el) return;
    const titles = ['Full-Stack Software Engineer', 'Java 21 & Spring Boot Developer', 'Next.js & React Developer', 'Python & FastAPI Engineer', 'Applied AI & Deep Learning Builder', 'Computer Science Undergraduate'];
    let idx = 0, charIdx = 0, deleting = false;
    function tick() {
        const current = titles[idx];
        if (!deleting) {
            el.textContent = current.slice(0, ++charIdx);
            if (charIdx === current.length) { deleting = true; setTimeout(tick, 1800); return; }
            setTimeout(tick, 75);
        } else {
            el.textContent = current.slice(0, --charIdx);
            if (charIdx === 0) { deleting = false; idx = (idx + 1) % titles.length; setTimeout(tick, 400); return; }
            setTimeout(tick, 38);
        }
    }
    tick();
}

// ============================================================
// THEME TOGGLE (With Smooth Apple Morph & Ambient Ripple)
// ============================================================
(function initTheme() {
    const html = document.documentElement;
    const saved = localStorage.getItem('portfolio-theme') || 'dark';
    html.setAttribute('data-theme', saved);
    document.addEventListener('DOMContentLoaded', () => {
        const btn = document.getElementById('theme-btn');
        if (btn) btn.addEventListener('click', () => {
            const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            document.querySelectorAll('.theme-morph-btn').forEach(b => {
                b.classList.remove('theme-spin');
                void b.offsetWidth;
                b.classList.add('theme-spin');
            });
            html.setAttribute('data-theme', next);
            localStorage.setItem('portfolio-theme', next);
        });
    });
})();

// ============================================================
// MUSIC TOGGLE (Plays welcome.mp3 if present, or built-in Apple-style Ambient Synth)
// ============================================================
(function initMusic() {
    let ctx = null, masterGain = null, synthRunning = false, chordTimer = null, arpTimer = null;
    let chordIdx = 0;

    // Warm Maj9 / Add9 ambient progression (Fmaj7 -> Em7 -> Dm9 -> Cmaj9)
    const CHORDS = [
        [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj9
        [164.81, 196.00, 246.94, 293.66, 392.00], // Em7(add11)
        [146.83, 174.61, 220.00, 261.63, 329.63], // Dm9
        [130.81, 196.00, 246.94, 293.66, 329.63]  // Cmaj9
    ];
    const MELODY = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]; // C major pentatonic

    function startAmbientSynth() {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        if (!ctx) {
            ctx = new AC();
            masterGain = ctx.createGain();
            masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

            // Warm low-pass filter + subtle spacious echo delay
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1150, ctx.currentTime);
            filter.Q.setValueAtTime(0.7, ctx.currentTime);

            const delay = ctx.createDelay(1.0);
            delay.delayTime.setValueAtTime(0.42, ctx.currentTime);
            const fb = ctx.createGain();
            fb.gain.setValueAtTime(0.32, ctx.currentTime);
            const wet = ctx.createGain();
            wet.gain.setValueAtTime(0.28, ctx.currentTime);

            filter.connect(masterGain);
            filter.connect(delay);
            delay.connect(fb);
            fb.connect(delay);
            delay.connect(wet);
            wet.connect(masterGain);
            masterGain.connect(ctx.destination);
            ctx._bus = filter;
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});

        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
        masterGain.gain.exponentialRampToValueAtTime(0.18, now + 1.2);
        synthRunning = true;

        const playChord = () => {
            if (!synthRunning || !ctx) return;
            const freqs = CHORDS[chordIdx % CHORDS.length];
            chordIdx++;
            const t = ctx.currentTime;
            freqs.forEach((f, i) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = i === 0 ? 'sine' : 'triangle';
                osc.frequency.setValueAtTime(f, t);
                osc.detune.setValueAtTime((i % 2 === 0 ? 1 : -1) * 4, t);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.065, t + 1.4);
                g.gain.exponentialRampToValueAtTime(0.0008, t + 5.6);
                osc.connect(g);
                g.connect(ctx._bus);
                osc.start(t);
                osc.stop(t + 5.8);
            });
        };

        const playBell = () => {
            if (!synthRunning || !ctx) return;
            if (Math.random() < 0.32) return; // natural breathing space
            const f = MELODY[Math.floor(Math.random() * MELODY.length)];
            const t = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.055, t + 0.04);
            g.gain.exponentialRampToValueAtTime(0.0006, t + 2.2);
            osc.connect(g);
            g.connect(ctx._bus);
            osc.start(t);
            osc.stop(t + 2.3);
        };

        playChord();
        chordTimer = setInterval(playChord, 5200);
        arpTimer = setInterval(playBell, 1650);
        return true;
    }

    function stopAmbientSynth() {
        synthRunning = false;
        clearInterval(chordTimer);
        clearInterval(arpTimer);
        if (ctx && masterGain) {
            const now = ctx.currentTime;
            masterGain.gain.cancelScheduledValues(now);
            masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
            masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        const btn = document.getElementById('music-btn');
        const audio = document.getElementById('welcome-audio');
        const body = document.body;
        if (!btn) return;
        let usingFile = false;

        btn.addEventListener('click', () => {
            const isPlaying = body.getAttribute('data-audio-state') === 'playing';
            if (!isPlaying) {
                if (audio) {
                    audio.volume = 0.35;
                    audio.play().then(() => {
                        usingFile = true;
                        body.setAttribute('data-audio-state', 'playing');
                    }).catch(() => {
                        usingFile = false;
                        if (startAmbientSynth()) body.setAttribute('data-audio-state', 'playing');
                    });
                } else if (startAmbientSynth()) {
                    body.setAttribute('data-audio-state', 'playing');
                }
            } else {
                if (usingFile && audio) audio.pause();
                stopAmbientSynth();
                body.setAttribute('data-audio-state', 'paused');
            }
        });
    });
})();

// ============================================================
// HERO INTERACTIVE NERVE SYSTEM — Refined, Silky-Smooth Motion
// ============================================================
function initParticleCanvas() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const isMobile = () => window.innerWidth <= 768;
    let rawMouse = { x: null, y: null };
    let smoothMouse = { x: null, y: null, alpha: 0 };
    let neurons = [], impulses = [], animId, lastTime = 0, lastStim = 0;

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, canvas.offsetWidth * dpr);
        canvas.height = Math.max(1, canvas.offsetHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function w() { return canvas.offsetWidth || 800; }
    function h() { return canvas.offsetHeight || 600; }

    class Neuron {
        constructor(idx) {
            this.idx = idx;
            this.isHub = idx % 6 === 0;
            this.reset();
        }
        reset() {
            this.x = Math.random() * w();
            this.y = Math.random() * h();
            const spd = this.isHub ? 9 : 14; // px/sec (calm, executive drift)
            const ang = Math.random() * Math.PI * 2;
            this.vx = Math.cos(ang) * (spd * (0.6 + Math.random() * 0.5));
            this.vy = Math.sin(ang) * (spd * (0.6 + Math.random() * 0.5));
            this.baseR = this.isHub ? 2.6 : (1.2 + Math.random() * 0.95);
            this.phase = Math.random() * Math.PI * 2;
            this.phaseSpd = 0.8 + Math.random() * 0.9;
            this.excite = 0;
            this.curveSign = (this.idx % 2 === 0 ? 1 : -1) * (0.1 + (this.idx % 3) * 0.035);
        }
        update(dt) {
            this.x += this.vx * dt;
            this.y += this.vy * dt;
            this.phase += this.phaseSpd * dt;
            if (this.excite > 0) this.excite = Math.max(0, this.excite - dt * 0.95);

            const W = w(), H = h(), pad = 16;
            if (this.x < pad) { this.x = pad; this.vx = Math.abs(this.vx); }
            else if (this.x > W - pad) { this.x = W - pad; this.vx = -Math.abs(this.vx); }
            if (this.y < pad) { this.y = pad; this.vy = Math.abs(this.vy); }
            else if (this.y > H - pad) { this.y = H - pad; this.vy = -Math.abs(this.vy); }

            if (smoothMouse.x !== null && smoothMouse.alpha > 0.02) {
                const dx = smoothMouse.x - this.x, dy = smoothMouse.y - this.y;
                const d = Math.hypot(dx, dy);
                if (d < 180 && d > 12) {
                    const pull = (1 - d / 180) * smoothMouse.alpha * 14 * dt;
                    this.x += (dx / d) * pull;
                    this.y += (dy / d) * pull;
                    if (d < 120) this.excite = Math.max(this.excite, (1 - d / 120) * 0.72 * smoothMouse.alpha);
                }
            }
        }
        draw(isLight) {
            const breath = 0.5 + Math.sin(this.phase) * 0.22;
            const e = this.excite;
            const r = this.baseR + e * 1.4;

            // Soft, refined soma glow halo
            if (this.isHub || e > 0.12) {
                const haloR = r * (this.isHub ? 4.2 : 3.2);
                const g = ctx.createRadialGradient(this.x, this.y, 0.4, this.x, this.y, haloR);
                if (isLight) {
                    g.addColorStop(0, `rgba(0, 113, 227, ${Math.min(0.36, (breath * 0.22 + e * 0.28))})`);
                    g.addColorStop(1, 'rgba(0, 113, 227, 0)');
                } else {
                    g.addColorStop(0, `rgba(120, 200, 255, ${Math.min(0.48, (breath * 0.26 + e * 0.34))})`);
                    g.addColorStop(0.55, `rgba(10, 132, 255, ${Math.min(0.18, breath * 0.12)})`);
                    g.addColorStop(1, 'rgba(10, 132, 255, 0)');
                }
                ctx.beginPath();
                ctx.arc(this.x, this.y, haloR, 0, Math.PI * 2);
                ctx.fillStyle = g;
                ctx.fill();
            }

            // Subtle decaying synaptic ring on arrival
            if (e > 0.22) {
                ctx.beginPath();
                ctx.arc(this.x, this.y, r + (1 - e) * 11, 0, Math.PI * 2);
                ctx.strokeStyle = isLight
                    ? `rgba(0, 113, 227, ${e * 0.35})`
                    : `rgba(140, 215, 255, ${e * 0.45})`;
                ctx.lineWidth = 0.85;
                ctx.stroke();
            }

            // Core soma
            ctx.beginPath();
            ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
            ctx.fillStyle = isLight
                ? `rgba(0, 113, 227, ${Math.min(0.85, breath * 0.65 + e * 0.35)})`
                : `rgba(175, 225, 255, ${Math.min(0.9, breath * 0.6 + e * 0.4)})`;
            ctx.fill();
        }
    }

    function controlPoint(a, b) {
        const mx = (a.x + b.x) * 0.5, my = (a.y + b.y) * 0.5;
        const dx = b.x - a.x, dy = b.y - a.y;
        const bend = a.curveSign || 0.1;
        return { cx: mx - dy * bend, cy: my + dx * bend };
    }

    function quadPoint(a, c, b, t) {
        const u = 1 - t;
        return {
            x: u * u * a.x + 2 * u * t * c.cx + t * t * b.x,
            y: u * u * a.y + 2 * u * t * c.cy + t * t * b.y
        };
    }

    function spawnImpulse(a, b, bright = false) {
        if (impulses.length > 26) return;
        impulses.push({
            a, b, t: 0,
            speed: 0.45 + Math.random() * 0.45, // smooth units/sec
            bright
        });
    }

    function drawNerveSystem(dt) {
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        const maxDist = isMobile() ? 145 : 195;

        // 1. Hairline curved organic axons
        ctx.lineCap = 'round';
        for (let i = 0; i < neurons.length; i++) {
            const a = neurons[i];
            for (let j = i + 1; j < neurons.length; j++) {
                const b = neurons[j];
                const dist = Math.hypot(a.x - b.x, a.y - b.y);
                if (dist < maxDist) {
                    const strength = 1 - dist / maxDist;
                    const smoothStr = strength * strength;
                    const energy = Math.max(a.excite, b.excite);
                    const alpha = smoothStr * (isLight ? 0.32 : 0.38) + energy * 0.22;
                    const cp = controlPoint(a, b);

                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.quadraticCurveTo(cp.cx, cp.cy, b.x, b.y);
                    ctx.strokeStyle = isLight
                        ? `rgba(0, 113, 227, ${Math.min(0.6, alpha)})`
                        : `rgba(110, 185, 255, ${Math.min(0.65, alpha)})`;
                    ctx.lineWidth = 0.55 + smoothStr * 0.8 + energy * 0.55;
                    ctx.stroke();

                    if (Math.random() < (energy > 0.25 ? 0.009 : 0.0009)) {
                        spawnImpulse(a, b, energy > 0.25);
                    }
                }
            }

            // Smooth damped tendrils toward pointer / touch
            if (smoothMouse.x !== null && smoothMouse.alpha > 0.02) {
                const dist = Math.hypot(a.x - smoothMouse.x, a.y - smoothMouse.y);
                const mDist = isMobile() ? 165 : 215;
                if (dist < mDist) {
                    const s = Math.pow(1 - dist / mDist, 1.5) * smoothMouse.alpha;
                    const midX = (a.x + smoothMouse.x) * 0.5 - (smoothMouse.y - a.y) * 0.09;
                    const midY = (a.y + smoothMouse.y) * 0.5 + (smoothMouse.x - a.x) * 0.09;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.quadraticCurveTo(midX, midY, smoothMouse.x, smoothMouse.y);
                    ctx.strokeStyle = isLight
                        ? `rgba(79, 70, 229, ${s * 0.55})`
                        : `rgba(130, 210, 255, ${s * 0.65})`;
                    ctx.lineWidth = 0.65 + s * 1.05;
                    ctx.stroke();
                }
            }
        }

        // 2. Smoothstep-eased nerve impulses with subtle luminous tail
        for (let k = impulses.length - 1; k >= 0; k--) {
            const imp = impulses[k];
            imp.t += imp.speed * dt;
            if (imp.t >= 1) {
                imp.b.excite = Math.min(1, imp.b.excite + 0.65);
                impulses.splice(k, 1);
                continue;
            }
            const cp = controlPoint(imp.a, imp.b);
            const tEase = imp.t * imp.t * (3 - 2 * imp.t);
            const tTail = Math.max(0, tEase - 0.14);
            const head = quadPoint(imp.a, cp, imp.b, tEase);
            const tail = quadPoint(imp.a, cp, imp.b, tTail);

            const grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
            if (isLight) {
                grad.addColorStop(0, 'rgba(0, 113, 227, 0)');
                grad.addColorStop(1, 'rgba(79, 70, 229, 0.85)');
            } else {
                grad.addColorStop(0, 'rgba(10, 132, 255, 0)');
                grad.addColorStop(1, 'rgba(215, 242, 255, 0.92)');
            }
            ctx.beginPath();
            ctx.moveTo(tail.x, tail.y);
            ctx.lineTo(head.x, head.y);
            ctx.strokeStyle = grad;
            ctx.lineWidth = imp.bright ? 2.1 : 1.5;
            ctx.stroke();

            const dotR = imp.bright ? 7.5 : 5.5;
            const g = ctx.createRadialGradient(head.x, head.y, 0.2, head.x, head.y, dotR);
            if (isLight) {
                g.addColorStop(0, 'rgba(79, 70, 229, 0.85)');
                g.addColorStop(1, 'rgba(0, 113, 227, 0)');
            } else {
                g.addColorStop(0, 'rgba(235, 248, 255, 0.95)');
                g.addColorStop(0.45, 'rgba(100, 200, 255, 0.5)');
                g.addColorStop(1, 'rgba(10, 132, 255, 0)');
            }
            ctx.beginPath();
            ctx.arc(head.x, head.y, dotR, 0, Math.PI * 2);
            ctx.fillStyle = g;
            ctx.fill();
        }

        // 3. Draw Neuron Somas
        neurons.forEach(n => n.draw(isLight));
    }

    function stimulateAt(x, y) {
        rawMouse.x = x; rawMouse.y = y;
        if (smoothMouse.x === null) { smoothMouse.x = x; smoothMouse.y = y; }
        const now = performance.now();
        if (now - lastStim < 160) return;
        lastStim = now;
        const nearby = neurons.filter(n => Math.hypot(n.x - x, n.y - y) < 150).slice(0, 3);
        nearby.forEach(n => {
            n.excite = Math.max(n.excite, 0.8);
            const partner = neurons.find(m => m !== n && Math.hypot(m.x - n.x, m.y - n.y) < 190);
            if (partner) spawnImpulse(n, partner, true);
        });
    }

    function animate(now) {
        animId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
        lastTime = now;

        // Smooth damped pointer interpolation
        if (rawMouse.x !== null) {
            smoothMouse.x += (rawMouse.x - smoothMouse.x) * Math.min(1, dt * 10);
            smoothMouse.y += (rawMouse.y - smoothMouse.y) * Math.min(1, dt * 10);
            smoothMouse.alpha = Math.min(1, smoothMouse.alpha + dt * 4.5);
        } else {
            smoothMouse.alpha = Math.max(0, smoothMouse.alpha - dt * 2.5);
            if (smoothMouse.alpha === 0) { smoothMouse.x = null; smoothMouse.y = null; }
        }

        ctx.clearRect(0, 0, w(), h());
        neurons.forEach(n => n.update(dt));
        drawNerveSystem(dt);
    }

    function init() {
        resize();
        const count = isMobile() ? 38 : 68;
        neurons = Array.from({ length: count }, (_, i) => new Neuron(i));
        impulses = [];
        lastTime = performance.now();
        cancelAnimationFrame(animId);
        animId = requestAnimationFrame(animate);
    }

    window.addEventListener('resize', init);
    const hero = document.getElementById('hero');
    hero?.addEventListener('mousemove', e => {
        const r = canvas.getBoundingClientRect();
        stimulateAt(e.clientX - r.left, e.clientY - r.top);
    });
    hero?.addEventListener('mouseleave', () => { rawMouse.x = null; rawMouse.y = null; });
    hero?.addEventListener('touchstart', e => {
        if (!e.touches.length) return;
        const r = canvas.getBoundingClientRect();
        stimulateAt(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top);
    }, { passive: true });
    hero?.addEventListener('touchmove', e => {
        if (!e.touches.length) return;
        const r = canvas.getBoundingClientRect();
        stimulateAt(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top);
    }, { passive: true });
    hero?.addEventListener('touchend', () => {
        rawMouse.x = null; rawMouse.y = null;
    }, { passive: true });
    init();
}

// ============================================================
// EDUCATION TIMELINE
// ============================================================
function renderTimeline() {
    const wrapper = document.getElementById('edu-wrapper');
    if (!wrapper || !MASTER_CV_DATA.education) return;
    const colors = ['#22c55e', '#3b82f6', '#ec4899', '#f59e0b', '#a855f7', '#6b7280', '#ef4444', '#10b981'];
    wrapper.innerHTML = MASTER_CV_DATA.education.map((edu, i) => `
        <div class="edu-card ${i === 0 ? 'open' : ''}">
            <div class="edu-header" onclick="toggleAccordion(this)">
                <div class="edu-header-left">
                    <div class="edu-dot" style="background:${colors[i % colors.length]}"></div>
                    <div>
                        <div class="edu-title">${edu.institution}</div>
                        <div class="edu-subtitle">${edu.degree}</div>
                    </div>
                </div>
                <div style="display:flex;align-items:center;gap:0.75rem;flex-shrink:0">
                    <span class="edu-year">${edu.period}</span>
                    <span class="edu-chevron">▼</span>
                </div>
            </div>
            <div class="edu-body">${edu.details}</div>
        </div>`).join('');
}

function toggleAccordion(header) {
    const card = header.closest('.edu-card');
    const isOpen = card.classList.contains('open');
    document.querySelectorAll('.edu-card.open').forEach(c => c.classList.remove('open'));
    if (!isOpen) card.classList.add('open');
}

// ============================================================
// SKILLS GRID
// ============================================================
function skillGroupsForSite() {
    const g = Object.entries(MASTER_CV_DATA.skills || {});
    if ((MASTER_CV_DATA.softSkills || []).length) g.push(['Soft Skills', MASTER_CV_DATA.softSkills]);
    if ((MASTER_CV_DATA.languages || []).length) g.push(['Languages', MASTER_CV_DATA.languages.map(l => l.name + (l.level ? ' · ' + l.level : ''))]);
    return g;
}

function renderSkillsGrid() {
    const container = document.getElementById('skills-container');
    if (!container) return;
    container.innerHTML = skillGroupsForSite().map(([cat, skills]) => `
        <div class="reveal">
            <div class="stack-cat-title">${esc(cat)}</div>
            <div class="stack-grid">
                ${skills.map(s => `
                    <div class="stack-item">
                        <span class="stack-icon">${skillIcon(s)}</span>
                        <span>${esc(s)}</span>
                    </div>`).join('')}
            </div>
        </div>`).join('');
    initReveal();
}

// ============================================================
// PROJECT CARDS
// ============================================================
// ---------- VIDEO LINKS (YouTube / Google Drive / TikTok / Vimeo / MP4) ----------
function parseVideo(raw, orient) {
    const url = String(raw || '').trim();
    if (!url) return null;
    let m, kind = 'iframe', src = '', auto = 'landscape';
    if ((m = url.match(/(?:youtube\.com\/shorts\/)([\w-]{6,})/i))) { src = 'https://www.youtube.com/embed/' + m[1] + '?rel=0'; auto = 'portrait'; }
    else if ((m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|live\/|v\/)|youtube-nocookie\.com\/embed\/)([\w-]{6,})/i))) { src = 'https://www.youtube.com/embed/' + m[1] + '?rel=0'; }
    else if ((m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]+)/i))) { src = 'https://drive.google.com/file/d/' + m[1] + '/preview'; }
    else if ((m = url.match(/tiktok\.com\/(?:@[\w.\-]+\/video\/|embed\/(?:v2\/)?|v\/)(\d{8,})/i))) { src = 'https://www.tiktok.com/embed/v2/' + m[1]; auto = 'portrait'; }
    else if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i))) { src = 'https://player.vimeo.com/video/' + m[1]; }
    else if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url) && /^https?:/i.test(url)) { kind = 'video'; src = url; }
    else return { kind: 'link', src: url, orient: 'landscape' };
    const o = ['landscape', 'portrait', 'square'].includes(orient) ? orient : auto;
    return { kind, src, orient: o };
}

function projectBannerIcon(p) {
    const t = ((p.category || '') + ' ' + (p.title || '') + ' ' + (p.tags || []).join(' ')).toLowerCase();
    if (t.includes('spring') || t.includes('foodservice')) return SF_SVG.server;
    if (t.includes('ephemeris') || t.includes('astrology') || t.includes('nakath')) return SF_SVG.globe;
    if (t.includes('data structures') || t.includes('lanka-ds') || t.includes('dsa')) return SF_SVG.layers;
    if (t.includes('cifar') || t.includes('neural') || t.includes('deep learning')) return SF_SVG.spark;
    if (t.includes('facial') || t.includes('fer2013') || t.includes('opencv')) return SF_SVG.eye;
    if (t.includes('rpa') || t.includes('automation')) return SF_SVG.terminal;
    if (t.includes('flutter') || t.includes('mobile')) return SF_SVG.phone;
    if (t.includes('iot') || t.includes('robot')) return SF_SVG.cpu;
    if (t.includes('sql') || t.includes('database')) return SF_SVG.db;
    return SF_SVG.code;
}

function buildVideoMedia(p) {
    const v = parseVideo(p.youtubeUrl, p.orient);
    const ar = { landscape: ['16 / 9', 1.7778], portrait: ['9 / 16', 0.5625], square: ['1 / 1', 1] };
    if (!v || v.kind === 'link') {
        const icon = projectBannerIcon(p);
        const topTags = (p.tags || []).slice(0, 4).map(t => `<span class="banner-chip">${esc(t)}</span>`).join('');
        const link = v ? `<a href="${esc(v.src)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm" style="margin-top:.4rem">Watch video ↗</a>` : '';
        return `<div class="card-media card-media-banner">
            <div class="banner-content">
                <div class="banner-icon">${icon}</div>
                <div class="banner-cat">${esc(p.category || 'Engineering Project')}</div>
                <div class="banner-chips">${topTags}</div>
                ${link}
            </div>
        </div>`;
    }
    const [css, n] = ar[v.orient];
    const inner = v.kind === 'video'
        ? `<video src="${esc(v.src)}" controls playsinline preload="metadata" onloadedmetadata="if(this.videoWidth){var f=this.parentElement;f.style.setProperty('--ar',this.videoWidth+' / '+this.videoHeight);f.style.setProperty('--arn',this.videoWidth/this.videoHeight);}"></video>`
        : `<iframe src="${esc(v.src)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen title="${esc(p.title)} demo"></iframe>`;
    return `<div class="card-media card-media-video"><div class="vid-frame" style="--ar:${css};--arn:${n}">${inner}</div></div>`;
}

function buildProjectCard(p, ctx = '') {
    const isPinned = pinnedProjects.includes(p.id);
    const tags = p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('');
    const media = buildVideoMedia(p);
    const editBtn = adminAuthenticated
        ? `<button class="proj-edit-btn" onclick="openEditProject(${p.id})" title="Edit project">✏️</button>` : '';
    const deleteBtn = adminAuthenticated
        ? `<button class="proj-delete-btn" onclick="deleteProject(${p.id})" title="Delete">🗑</button>` : '';
    const pinBtn = adminAuthenticated
        ? `<button id="${ctx}card-pin-${p.id}" class="pin-btn ${isPinned ? 'pinned' : ''}" onclick="togglePin(${p.id})">${isPinned ? '⭐ Pinned' : '☆ Pin'}</button>` : '';
    const hasLive = p.live && p.live !== '#';
    const liveBtn = hasLive
        ? `<a href="${esc(p.live)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Live Demo ↗</a>` : '';
    const hasGithub = p.github && p.github !== '#';
    const githubBtn = hasGithub
        ? `<a href="${esc(p.github)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">GitHub ↗</a>` : '';
    return `
        <div class="project-card" id="${ctx}pcard-${p.id}">
            ${media}
            <div class="card-body">
                <span class="card-category">${esc(p.category)}</span>
                <h3>${esc(p.title)}${p.userAdded ? '<span class="custom-badge">Custom</span>' : ''}</h3>
                <p>${esc(p.description)}</p>
                <div class="card-tags">${tags}</div>
                <div class="card-actions">
                    ${githubBtn}
                    ${liveBtn}
                    ${pinBtn}
                    <div style="display:flex;gap:0.3rem;margin-left:auto">${editBtn}${deleteBtn}</div>
                </div>
            </div>
        </div>`;
}

function buildModalCard(p) {
    const isPinned = pinnedProjects.includes(p.id);
    const tags = p.tags.slice(0, 3).map(t => `<span class="tag">${t}</span>`).join('');
    const editBtn = adminAuthenticated ? `<button class="proj-edit-btn" onclick="openEditProject(${p.id})" title="Edit">✏️</button>` : '';
    const deleteBtn = adminAuthenticated ? `<button class="proj-delete-btn" onclick="deleteProject(${p.id})">🗑</button>` : '';
    return `
        <div class="modal-card ${isPinned ? 'pinned' : ''}" id="mcard-${p.id}">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:0.5rem">
                <h4>${p.title}${p.userAdded ? '<span class="custom-badge">Custom</span>' : ''}</h4>
                <div style="display:flex;gap:0.25rem;flex-shrink:0">${editBtn}${deleteBtn}</div>
            </div>
            <p>${p.description}</p>
            <div style="margin:0.5rem 0">${tags}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:0.5rem">
                <span style="font-size:0.72rem;color:var(--text-muted);font-family:var(--font-mono)">${p.category}</span>
                <button id="modal-pin-${p.id}" class="pin-btn ${isPinned ? 'pinned' : ''}" onclick="togglePin(${p.id})">
                    ${isPinned ? '⭐ Unpin' : '☆ Pin'}
                </button>
            </div>
        </div>`;
}

let activeProjectFilter = 'all';

function matchesProjectFilter(p, filter) {
    if (filter === 'all') return true;
    const hay = ((p.category || '') + ' ' + (p.title || '') + ' ' + (p.tags || []).join(' ')).toLowerCase();
    if (filter === 'java') return /\b(java|spring|postgres|fastapi|node|sql|dsa|data structures|backend|flyway)\b/.test(hay);
    if (filter === 'fullstack') return /\b(full-stack|next\.js|react|spring boot|fastapi|node\.js|php|web app)\b/.test(hay);
    if (filter === 'ai') return /\b(ai|pytorch|deep learning|computer vision|opencv|gemini|mcp|predictive|ml kit|ephemeris)\b/.test(hay);
    if (filter === 'mobile') return /\b(flutter|mobile|iot|esp32|robotics|embedded)\b/.test(hay);
    return true;
}

function filterProjects(filter) {
    activeProjectFilter = filter || 'all';
    document.querySelectorAll('.proj-filter-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.filter === activeProjectFilter);
    });
    renderPinnedGrid();
}

function renderPinnedGrid() {
    const grid = document.getElementById('pinned-projects-grid');
    if (!grid) return;
    const list = activeProjectFilter === 'all'
        ? ALL_PROJECTS.filter(p => pinnedProjects.includes(p.id)).slice(0, MAX_PINNED)
        : ALL_PROJECTS.filter(p => matchesProjectFilter(p, activeProjectFilter));
    grid.innerHTML = list.map((p, i) => buildProjectCard(p)).join('');
    grid.querySelectorAll('.project-card').forEach((card, i) => {
        card.style.animationDelay = `${Math.min(i, 6) * 65}ms`;
        card.classList.add('card-stagger-in');
    });
    if (typeof bindGlassMotionTargets === 'function') bindGlassMotionTargets();
    const sub = document.getElementById('pinned-subtitle');
    if (sub) {
        sub.textContent = activeProjectFilter === 'all'
            ? `${list.length} featured from ${ALL_PROJECTS.length} projects`
            : `Showing ${list.length} matching project${list.length === 1 ? '' : 's'}`;
    }
    renderAllProjects();
}

let allProjectsOpen = false;
function renderAllProjects() {
    const grid = document.getElementById('all-projects-grid');
    const btn = document.getElementById('all-projects-btn');
    if (btn) btn.innerHTML = allProjectsOpen ? 'Hide All Projects' : `View All Projects (${ALL_PROJECTS.length})`;
    if (!grid) return;
    grid.hidden = !allProjectsOpen;
    grid.innerHTML = allProjectsOpen ? ALL_PROJECTS.map(p => buildProjectCard(p, 'all-')).join('') : '';
    if (allProjectsOpen && typeof bindGlassMotionTargets === 'function') bindGlassMotionTargets();
}
function toggleAllProjects() {
    allProjectsOpen = !allProjectsOpen;
    renderAllProjects();
    if (allProjectsOpen) document.getElementById('all-projects-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderModalGrid() {
    const container = document.getElementById('all-projects-modal');
    if (!container) return;
    container.innerHTML = ALL_PROJECTS.map(p => buildModalCard(p)).join('');
    updatePinCounter();
    if (adminAuthenticated && !document.getElementById('change-pw-section')) {
        const sec = document.createElement('div');
        sec.id = 'change-pw-section';
        sec.style.cssText = 'grid-column:1/-1;border-top:1px solid var(--border);padding-top:1.5rem;margin-top:1rem';
        sec.innerHTML = `<h4 style="font-family:var(--font-mono);font-size:0.85rem;color:var(--text-secondary);margin-bottom:0.75rem">🔐 Change Admin Password</h4>
            <div style="display:flex;gap:0.5rem;align-items:center">
                <input type="password" id="new-pw-input" placeholder="New password (min 6 chars)" style="flex:1;background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);padding:0.6rem 0.9rem;color:var(--text-primary);font-size:0.88rem;outline:none">
                <button onclick="changeAdminPassword()" class="btn btn-outline btn-sm">Save</button>
            </div>`;
        container.parentElement.appendChild(sec);
    }
}

function updatePinCounter() {
    const c = document.getElementById('pin-counter');
    if (c) c.textContent = `${pinnedProjects.length} / ${MAX_PINNED} pinned`;
}

function togglePin(id) {
    const idx = pinnedProjects.indexOf(id);
    if (idx > -1) {
        pinnedProjects.splice(idx, 1);
    } else {
        if (pinnedProjects.length >= MAX_PINNED) {
            showToast(`⚠️ Maximum ${MAX_PINNED} deployments can be pinned!`, 'warning');
            return;
        }
        pinnedProjects.push(id);
        showToast(`⭐ "${ALL_PROJECTS.find(p => p.id === id)?.title}" pinned!`, 'success');
    }
    savePinnedProjects(pinnedProjects);
    renderModalGrid();
    renderPinnedGrid();
}

// ============================================================
// MODAL OPEN/CLOSE
// ============================================================
function openDeploymentsModal() {
    const old = document.getElementById('change-pw-section');
    if (old) old.remove();
    renderModalGrid();
    document.getElementById('modal-overlay').classList.add('open');
    document.body.classList.add('modal-open');
}

function closeDeploymentsModal() {
    document.getElementById('modal-overlay').classList.remove('open');
    document.body.classList.remove('modal-open');
    renderPinnedGrid();
}

function openAddProject() {
    document.getElementById('add-project-overlay').classList.add('open');
    document.body.classList.add('modal-open');
    setTimeout(() => document.getElementById('ap-title')?.focus(), 300);
}

function closeAddProject() {
    document.getElementById('add-project-overlay').classList.remove('open');
    document.body.classList.remove('modal-open');
}

function submitNewProject() {
    const title = document.getElementById('ap-title')?.value.trim();
    const category = document.getElementById('ap-category')?.value.trim();
    const description = document.getElementById('ap-description')?.value.trim();
    if (!title || !category || !description) { showToast('⚠️ Title, Category & Description are required!', 'warning'); return; }
    const rawTags = document.getElementById('ap-tags')?.value || '';
    const tags = rawTags ? rawTags.split(',').map(t => t.trim()).filter(Boolean) : ['Project'];
    const youtubeUrl = document.getElementById('ap-youtube')?.value.trim() || '';
    const github = document.getElementById('ap-github')?.value.trim() || 'https://github.com/somidud';
    const live = document.getElementById('ap-live')?.value.trim() || '#';
    const shouldPin = document.getElementById('ap-pin')?.checked;
    const newId = Date.now();
    const orient = document.getElementById('ap-orient')?.value || 'auto';
    const proj = { id: newId, title, category, description, tags, youtubeUrl, orient, github, live, userAdded: true };
    ALL_PROJECTS.push(proj);
    saveUserProjects(); persistProjectsToCV();
    if (shouldPin && pinnedProjects.length < MAX_PINNED) { pinnedProjects.push(newId); savePinnedProjects(pinnedProjects); }
    closeAddProject();
    renderPinnedGrid();
    showToast(`🚀 "${title}" deployed successfully!`, 'success');
}

function deleteProject(id) {
    if (!adminAuthenticated) return;
    const proj = ALL_PROJECTS.find(p => p.id === id);
    if (!proj || !confirm(`Delete "${proj.title}"?`)) return;
    ALL_PROJECTS.splice(ALL_PROJECTS.findIndex(p => p.id === id), 1);
    pinnedProjects = pinnedProjects.filter(pid => pid !== id);
    savePinnedProjects(pinnedProjects);
    saveUserProjects(); persistProjectsToCV();
    renderPinnedGrid();
    renderModalGrid();
    showToast(`🗑️ "${proj.title}" removed`, 'warning');
}

// ============================================================
// EDIT PROJECT
// ============================================================
function openEditProject(id) {
    if (!adminAuthenticated) return;
    const p = ALL_PROJECTS.find(proj => proj.id === id);
    if (!p) return;
    document.getElementById('ep-id').value = id;
    document.getElementById('ep-title').value = p.title || '';
    document.getElementById('ep-category').value = p.category || '';
    document.getElementById('ep-description').value = p.description || '';
    document.getElementById('ep-tags').value = (p.tags || []).join(', ');
    document.getElementById('ep-youtube').value = p.youtubeUrl || '';
    const eo = document.getElementById('ep-orient'); if (eo) eo.value = p.orient || 'auto';
    document.getElementById('ep-github').value = p.github || '';
    document.getElementById('ep-live').value = p.live || '';
    const overlay = document.getElementById('edit-project-overlay');
    overlay.classList.add('open');
    document.body.classList.add('modal-open');
    setTimeout(() => document.getElementById('ep-title')?.focus(), 300);
}

function closeEditProject() {
    document.getElementById('edit-project-overlay')?.classList.remove('open');
    document.body.classList.remove('modal-open');
}

function saveEditProject() {
    const id = parseInt(document.getElementById('ep-id')?.value);
    const title = document.getElementById('ep-title')?.value.trim();
    const category = document.getElementById('ep-category')?.value.trim();
    const description = document.getElementById('ep-description')?.value.trim();
    if (!title || !category || !description) {
        showToast('⚠️ Title, Category & Description are required!', 'warning'); return;
    }
    const rawTags = document.getElementById('ep-tags')?.value || '';
    const tags = rawTags ? rawTags.split(',').map(t => t.trim()).filter(Boolean) : ['Project'];
    const youtubeUrl = document.getElementById('ep-youtube')?.value.trim() || '';
    const github = document.getElementById('ep-github')?.value.trim() || 'https://github.com/somidud';
    const live = document.getElementById('ep-live')?.value.trim() || '#';
    const idx = ALL_PROJECTS.findIndex(p => p.id === id);
    if (idx === -1) { showToast('⚠️ Project not found!', 'warning'); return; }
    const wasUserAdded = ALL_PROJECTS[idx].userAdded;
    const orient = document.getElementById('ep-orient')?.value || 'auto';
    ALL_PROJECTS[idx] = { id, title, category, description, tags, youtubeUrl, orient, github, live, userAdded: wasUserAdded };
    if (wasUserAdded) saveUserProjects();
    persistProjectsToCV();
    closeEditProject();
    renderPinnedGrid();
    const modalOpen = document.getElementById('modal-overlay')?.classList.contains('open');
    if (modalOpen) renderModalGrid();
    showToast(`✅ "${title}" updated successfully!`, 'success');
}

// ============================================================
// ADMIN SECURITY
// ============================================================
const DEFAULT_ADMIN_PASS = 'Somidu@2026';

async function sha256(msg) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function initAdminSecurity() {
    if (!localStorage.getItem('adminPwHash')) {
        localStorage.setItem('adminPwHash', await sha256(DEFAULT_ADMIN_PASS));
    }
}

let secretClickCount = 0, secretClickTimer = null;
function handleSecretTrigger() {
    secretClickCount++;
    const dot = document.getElementById('nav-logo-dot');
    dot?.classList.add('triggered');
    setTimeout(() => dot?.classList.remove('triggered'), 300);
    clearTimeout(secretClickTimer);
    secretClickTimer = setTimeout(() => { secretClickCount = 0; }, 4000);
    if (secretClickCount >= 7) { secretClickCount = 0; openAdminLogin(); }
}

function setAdminMode(active) {
    adminAuthenticated = active;
    sessionStorage.setItem('adminAuthenticated', active ? 'true' : 'false');
    document.body.classList.toggle('admin-mode', active);
    document.getElementById('admin-badge')?.classList.toggle('visible', active);
    document.getElementById('admin-logout-btn')?.classList.toggle('visible', active);
}

function openAdminLogin() {
    document.getElementById('admin-login-overlay').classList.add('open');
    document.body.classList.add('modal-open');
    setTimeout(() => document.getElementById('admin-password-input')?.focus(), 350);
    document.getElementById('admin-error-msg')?.classList.remove('show');
    const inp = document.getElementById('admin-password-input');
    if (inp) inp.value = '';
}

function closeAdminLogin() {
    document.getElementById('admin-login-overlay').classList.remove('open');
    document.body.classList.remove('modal-open');
}

function toggleAdminPwVisibility() {
    const inp = document.getElementById('admin-password-input');
    if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
}

async function attemptAdminLogin() {
    const btn = document.getElementById('admin-login-btn');
    const inp = document.getElementById('admin-password-input');
    const err = document.getElementById('admin-error-msg');
    const pw = inp?.value; if (!pw) { inp?.focus(); return; }
    btn.textContent = '⏳ Verifying...'; btn.disabled = true;
    err?.classList.remove('show');
    try {
        if (await sha256(pw) === localStorage.getItem('adminPwHash')) {
            closeAdminLogin(); setAdminMode(true); spawnParticleBurst();
            showToast('🔐 Admin access granted! Welcome back, Somidu.', 'success');
            renderPinnedGrid();
        } else {
            err?.classList.add('show'); shakeElement(document.getElementById('admin-login-box'));
            if (inp) inp.value = ''; inp?.focus();
        }
    } catch (e) { err && (err.textContent = '⚠️ Verification failed.'); err?.classList.add('show'); }
    btn.textContent = '🔑 Authenticate'; btn.disabled = false;
}

function adminLogout() { setAdminMode(false); renderPinnedGrid(); showToast('👋 Logged out from admin mode', 'warning'); }

async function changeAdminPassword() {
    const val = document.getElementById('new-pw-input')?.value?.trim();
    if (!val || val.length < 6) { showToast('⚠️ Password must be at least 6 characters', 'warning'); return; }
    localStorage.setItem('adminPwHash', await sha256(val));
    const inp = document.getElementById('new-pw-input'); if (inp) inp.value = '';
    showToast('✅ Password changed successfully!', 'success');
}

// ============================================================
// TERMINAL
// ============================================================
(function initTerminalShortcut() {
    window.addEventListener('keydown', e => {
        if (e.ctrlKey && (e.key === '`' || e.key === '~')) { e.preventDefault(); toggleTerminal(); }
        if (e.key === 'Escape' && terminalOpen) closeTerminal();
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') { e.preventDefault(); openAdminLogin(); }
    });
})();

function toggleTerminal() { terminalOpen ? closeTerminal() : openTerminal(); }
function openTerminal() { terminalOpen = true; document.getElementById('terminal-panel').classList.add('open'); document.body.classList.add('terminal-open'); setTimeout(() => document.getElementById('term-input')?.focus(), 350); }
function closeTerminal() { terminalOpen = false; document.getElementById('terminal-panel').classList.remove('open'); document.body.classList.remove('terminal-open'); stopSnakeGame(); }

function termPrint(html, cls = 'term-output-color') {
    const out = document.getElementById('term-output');
    if (!out) return;
    const el = document.createElement('div'); el.className = `term-line`; el.innerHTML = `<span class="${cls}">${html}</span>`;
    out.appendChild(el); out.scrollTop = out.scrollHeight;
}

function termClear() {
    const out = document.getElementById('term-output'); if (out) out.innerHTML = '';
    stopSnakeGame();
}

const TERMINAL_COMMANDS = {
    help: () => {
        termPrint('╔═══════════════════════════════════╗', 'term-prompt-color');
        termPrint('║   Available Commands              ║', 'term-prompt-color');
        termPrint('╚═══════════════════════════════════╝', 'term-prompt-color');
        [['about', 'Display bio & info'], ['skills', 'List technical competencies'], ['projects', 'Show pinned deployments'], ['experience', 'Work history'], ['contact', 'Display contact info'], ['cv', 'Open the CV generator'], ['kavi', 'Say hi to my AI guide'], ['joke', 'Developer joke 😄'], ['coffee', '☕ fuel up'], ['matrix', 'Enter the matrix'], ['party', '🎉 confetti time'], ['whoami', 'Who are you?'], ['play', 'Launch Snake mini-game 🎮'], ['clear', 'Clear terminal'], ['help', 'Show this menu']].forEach(([cmd, desc]) => termPrint(`  <span class="term-prompt-color">${cmd.padEnd(11)}</span>— ${desc}`));
    },
    about: () => {
        const p = MASTER_CV_DATA.personal || {};
        termPrint(''); termPrint(`┌─ <span style="color:#fff">${esc(p.fullName || p.name)}</span> ────┐`, 'term-info-color');
        termPrint(`│  ${esc(p.headline || '')}`, 'term-info-color');
        termPrint(`│  📍 ${esc(p.location || '')}`, 'term-info-color');
        termPrint(`│  🎓 NSBM Green University — BSc (Hons) Computer Science`, 'term-info-color');
        termPrint(`│  💼 Open for internships & freelance`, 'term-info-color');
        termPrint(`└────────────────────────────────────────────┘`, 'term-info-color'); termPrint('');
    },
    experience: () => {
        termPrint(''); (MASTER_CV_DATA.experience || []).forEach(e => termPrint(`  💼 <span style="color:#fff">${esc(e.role)}</span> @ ${esc(e.organization)} <span class="term-info-color">(${esc(e.period)})</span>`)); termPrint('');
    },
    cv: () => { termPrint('📄 Opening CV generator...', 'term-success-color'); closeTerminal(); openCvModal(); },
    kavi: () => { termPrint("👋 MMM: \"Hey! Close this terminal and click me - I know everything about Somidu.\"", 'term-success-color'); if (typeof showSpeechBubble === 'function') { closeTerminal(); showSpeechBubble('You called? 😎', 4000); } },
    joke: () => {
        const jokes = ['Why do programmers prefer dark mode? Because light attracts bugs. 🐛', 'There are 10 types of people: those who understand binary and those who don\'t.', 'A SQL query walks into a bar, walks up to two tables and asks: "Can I join you?"', '!false — it\'s funny because it\'s true.', 'I would tell you a UDP joke, but you might not get it.', 'My code works. I have no idea why. My code doesn\'t work. I have no idea why.'];
        termPrint('😄 ' + jokes[Math.floor(Math.random() * jokes.length)], 'term-success-color');
    },
    coffee: () => { ['    ( (', '     ) )', '  .______.', '  |      |]', '  \\      /', '   `----\'', ''].forEach(l => termPrint(l.replace(/ /g, '&nbsp;'), 'term-info-color')); termPrint('☕ Caffeine level restored to 100%.', 'term-success-color'); },
    whoami: () => termPrint('visitor — a very welcome one. 🌟 Try "sudo hire somidu".', 'term-success-color'),
    sudo: (args) => termPrint(args && args.join(' ') === 'hire somidu' ? '✅ Permission granted! Email somidu.d.ranasinghe@gmail.com to proceed. 🚀' : '🔒 Nice try. You are not in the sudoers file. This incident will be reported (to a rubber duck 🦆).', 'term-success-color'),
    party: () => { termPrint('🎉 PARTY MODE!', 'term-success-color'); confettiBlast(); },
    matrix: () => {
        document.body.classList.toggle('matrix-mode');
        termPrint(document.body.classList.contains('matrix-mode') ? '🟩 Wake up, Neo... (type "matrix" again to exit)' : '🔵 Back to reality.', 'term-success-color');
    },
    contact: () => {
        const p = MASTER_CV_DATA.personal || {};
        termPrint(''); termPrint(`📧 ${esc(p.email)}`, 'term-success-color');
        termPrint(`📱 ${esc(p.phone)}`, 'term-success-color');
        termPrint(`🌐 ${esc(p.portfolio)}`, 'term-success-color');
        termPrint(`🔗 ${esc(p.linkedin)}`, 'term-success-color');
        termPrint(`🐙 ${esc(p.github)}`, 'term-success-color'); termPrint(`📍 ${esc(p.location)}`, 'term-success-color'); termPrint('');
    },
    skills: () => {
        termPrint(''); Object.entries(MASTER_CV_DATA.skills || {}).forEach(([cat, skills]) => { termPrint(`  📁 <span style="color:#fff">${esc(cat)}</span>: <span class="term-output-color">${skills.map(esc).join('  •  ')}</span>`); }); termPrint('');
    },
    projects: () => {
        termPrint(''); termPrint('🚀 Pinned Deployments:', 'term-success-color');
        ALL_PROJECTS.filter(p => pinnedProjects.includes(p.id)).forEach((p, i) => termPrint(`  [${i + 1}] <span style="color:#fff">${p.title}</span> — ${p.category}`)); termPrint('');
    },
    clear: () => termClear(),
    play: () => { termClear(); termPrint('🎮 <span style="color:#fff">SNAKE</span> — Arrow keys to play. Press <span class="term-info-color">Q</span> to quit.', ''); startSnakeGame(); }
};

function executeCommand(cmd) {
    const parts = cmd.trim().toLowerCase().split(' '); const main = parts[0];
    termPrint(`<span class="term-prompt-color">somidu@portfolio:~$</span> <span style="color:#fff">${cmd}</span>`, '');
    if (!cmd.trim()) return;
    if (TERMINAL_COMMANDS[main]) { TERMINAL_COMMANDS[main](parts.slice(1)); }
    else { termPrint(`Command not found: <span style="color:#ff2d78">${main}</span>. Type <span class="term-prompt-color">help</span>.`, 'term-error-color'); }
}

document.addEventListener('DOMContentLoaded', () => {
    const termInput = document.getElementById('term-input');
    const termHistory = []; let termHistoryIdx = -1;
    if (termInput) {
        termInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                const cmd = this.value; termHistory.unshift(cmd); termHistoryIdx = -1; this.value = ''; executeCommand(cmd);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault(); if (termHistoryIdx < termHistory.length - 1) this.value = termHistory[++termHistoryIdx] || '';
            } else if (e.key === 'ArrowDown') {
                e.preventDefault(); if (termHistoryIdx > 0) this.value = termHistory[--termHistoryIdx] || ''; else { termHistoryIdx = -1; this.value = ''; }
            } else if ((e.key === 'q' || e.key === 'Q') && snakeRunning) { e.preventDefault(); stopSnakeGame(); termPrint('Game exited.'); }
        });
    }
});

// ============================================================
// SNAKE GAME
// ============================================================
function startSnakeGame() {
    const out = document.getElementById('term-output');
    const container = document.createElement('div');
    container.id = 'snake-container';
    container.innerHTML = `<div id="snake-score" class="term-line">Score: 0</div><canvas id="snake-canvas" width="${COLS * CELL}" height="${ROWS * CELL}" aria-label="Snake game canvas"></canvas>`;
    out.appendChild(container); out.scrollTop = out.scrollHeight;
    snake = [{ x: 12, y: 9 }, { x: 11, y: 9 }, { x: 10, y: 9 }]; dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 }; score = 0;
    snakeRunning = true; placeFood(); snakeLoop();
}

function placeFood() {
    do { food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }; }
    while (snake.some(s => s.x === food.x && s.y === food.y));
}

function snakeLoop() {
    if (!snakeRunning) return;
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || snake.some(s => s.x === head.x && s.y === head.y)) { gameOver(); return; }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
        score += 10; const sc = document.getElementById('snake-score'); if (sc) sc.textContent = `Score: ${score}`; placeFood();
    } else { snake.pop(); }
    drawSnake(); snakeTimer = setTimeout(snakeLoop, 120);
}

function drawSnake() {
    const canvas = document.getElementById('snake-canvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#010108'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(0,245,255,0.05)'; ctx.lineWidth = 0.5;
    for (let x = 0; x <= COLS; x++) { ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, canvas.height); ctx.stroke(); }
    for (let y = 0; y <= ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(canvas.width, y * CELL); ctx.stroke(); }
    const fx = food.x * CELL + CELL / 2, fy = food.y * CELL + CELL / 2;
    const grad = ctx.createRadialGradient(fx, fy, 1, fx, fy, CELL / 2); grad.addColorStop(0, '#ff2d78'); grad.addColorStop(1, 'rgba(255,45,120,0)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(fx, fy, CELL / 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff2d78'; ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill();
    snake.forEach((seg, i) => {
        const a = 0.5 + (0.5 * (snake.length - i) / snake.length);
        ctx.fillStyle = i === 0 ? `rgba(0,255,180,${a})` : `rgba(0,245,255,${a * 0.8})`;
        ctx.beginPath(); ctx.roundRect(seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4, i === 0 ? 5 : 4); ctx.fill();
    });
}

function gameOver() {
    snakeRunning = false; clearTimeout(snakeTimer);
    const canvas = document.getElementById('snake-canvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,7,0.8)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ff2d78'; ctx.font = 'bold 18px Fira Code,monospace'; ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 14);
    ctx.fillStyle = '#00f5ff'; ctx.font = '13px Fira Code,monospace'; ctx.fillText(`Score: ${score}`, canvas.width / 2, canvas.height / 2 + 12);
    ctx.fillStyle = '#7878a8'; ctx.font = '11px Fira Code,monospace'; ctx.fillText('Type "play" to restart', canvas.width / 2, canvas.height / 2 + 36);
}

function stopSnakeGame() {
    snakeRunning = false; clearTimeout(snakeTimer);
    document.getElementById('snake-container')?.remove();
}

window.addEventListener('keydown', e => {
    if (!snakeRunning) return;
    const keys = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } };
    if (keys[e.key]) { e.preventDefault(); const nd = keys[e.key]; if (nd.x !== -dir.x || nd.y !== -dir.y) nextDir = nd; }
});

// ============================================================
// CONTACT FORM
// ============================================================
(function initContactForm() {
    document.addEventListener('DOMContentLoaded', () => {
        const form = document.getElementById('portfolio-form');
        const overlay = document.getElementById('success-overlay');
        const submitBtn = document.getElementById('submit-btn');
        if (!form) return;
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            const original = submitBtn.innerHTML;
            submitBtn.innerHTML = '⏳ Sending...'; submitBtn.disabled = true;
            fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
                .then(r => { if (r.ok) { overlay.classList.add('show'); form.reset(); } else { alert('There was an issue. Please try again!'); } })
                .catch(() => alert('Network error. Please check your connection.'))
                .finally(() => { submitBtn.innerHTML = original; submitBtn.disabled = false; });
        });
    });
})();

function resetForm() { document.getElementById('success-overlay')?.classList.remove('show'); }

// ============================================================
// TOASTS & UTILS
// ============================================================
function showToast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`; toast.innerHTML = msg;
    container.appendChild(toast);
    requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('show')));
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 400); }, 3200);
}

function shakeElement(el) {
    if (!el) return;
    el.style.animation = 'none'; el.offsetHeight; el.style.animation = 'shake 0.5s ease';
    el.addEventListener('animationend', () => el.style.animation = '', { once: true });
}

function spawnParticleBurst() {
    const burst = document.createElement('div'); burst.className = 'particle-burst';
    burst.style.cssText = 'left:50%;top:50%;position:fixed;z-index:99998;pointer-events:none';
    const colors = ['#00f5ff', '#7b2fff', '#ff2d78', '#00ff88', '#ffaa00'];
    for (let i = 0; i < 32; i++) {
        const p = document.createElement('div'); const angle = (i / 32) * Math.PI * 2; const dist = 80 + Math.random() * 120;
        p.className = 'burst-particle'; p.style.cssText = `background:${colors[i % colors.length]};--tx:${Math.cos(angle) * dist}px;--ty:${Math.sin(angle) * dist}px;left:0;top:0;animation-delay:${Math.random() * 0.2}s`;
        burst.appendChild(p);
    }
    document.body.appendChild(burst); setTimeout(() => burst.remove(), 1200);
}

// ============================================================
// NAV SCROLL SPY + GLIDING LIQUID GLASS PILL + SCROLL PROGRESS
// ============================================================
function moveNavGlassPill(targetLink) {
    const pill = document.getElementById('nav-glass-pill');
    const list = document.getElementById('nav-links');
    if (!pill || !list || !targetLink) return;
    const lr = list.getBoundingClientRect();
    const tr = targetLink.getBoundingClientRect();
    if (!tr.width) { pill.style.opacity = '0'; return; }
    pill.style.width = `${tr.width}px`;
    pill.style.transform = `translateX(${tr.left - lr.left}px)`;
    pill.style.opacity = '1';
}

function moveMobDockPill(targetItem) {
    const pill = document.getElementById('mob-dock-pill');
    const dock = document.getElementById('mobile-apple-dock');
    if (!pill || !dock || !targetItem) return;
    if (getComputedStyle(dock).display === 'none') return;
    const left = targetItem.offsetLeft;
    const width = targetItem.offsetWidth;
    if (!width) return;
    pill.style.width = `${width}px`;
    pill.style.transform = `translateX(${left}px)`;
    pill.style.opacity = '1';
}

function updateScrollUI() {
    const nav = document.getElementById('nav');
    if (window.scrollY > 24) nav?.classList.add('scrolled');
    else nav?.classList.remove('scrolled');

    const bar = document.getElementById('scroll-progress');
    if (bar) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
        bar.style.transform = `scaleX(${pct / 100})`;
    }

    const sections = ['hero', 'about', 'experience', 'skills', 'deployments', 'games', 'contact'];
    let current = 'hero';
    sections.forEach(id => {
        const el = document.getElementById(id);
        if (el && window.scrollY >= el.offsetTop - 160) current = id;
    });
    let activeEl = null;
    document.querySelectorAll('.nav-link').forEach(a => {
        const isAct = a.getAttribute('href') === `#${current}`;
        a.classList.toggle('active', isAct);
        if (isAct) activeEl = a;
    });
    if (activeEl && !window._navHovering) moveNavGlassPill(activeEl);

    // Sync mobile-only bottom Apple Liquid Glass bar
    const mobKey = current === 'experience' ? 'about' : current;
    let mobActive = null;
    document.querySelectorAll('.mob-dock-item[data-section]').forEach(a => {
        const isAct = a.getAttribute('data-section') === mobKey;
        a.classList.toggle('active', isAct);
        if (isAct) mobActive = a;
    });
    if (mobActive) moveMobDockPill(mobActive);
}
window.addEventListener('scroll', updateScrollUI, { passive: true });
window.addEventListener('resize', () => {
    const act = document.querySelector('#nav-links .nav-link.active');
    if (act) moveNavGlassPill(act);
    const mobAct = document.querySelector('.mob-dock-item.active');
    if (mobAct) moveMobDockPill(mobAct);
}, { passive: true });

// ============================================================
// APPLE MOTION SUITE (Glass Specular, 3D Tilt, Magnetic CTAs, Count-Up)
// ============================================================
function bindGlassMotionTargets() {
    const canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    if (!canHover) return;

    // Specular cursor light across Liquid Glass surfaces
    document.querySelectorAll('.project-card, .about-card, .exp-card, .contact-form, .edu-card, .game-shell').forEach(el => {
        if (el.dataset.glassBound) return;
        el.dataset.glassBound = '1';
        el.addEventListener('mousemove', e => {
            const r = el.getBoundingClientRect();
            const x = e.clientX - r.left, y = e.clientY - r.top;
            el.style.setProperty('--mx', `${x}px`);
            el.style.setProperty('--my', `${y}px`);
            if (el.classList.contains('project-card')) {
                const rx = ((y / r.height) - 0.5) * -5;
                const ry = ((x / r.width) - 0.5) * 5;
                el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-5px)`;
            }
        });
        el.addEventListener('mouseleave', () => {
            if (el.classList.contains('project-card')) el.style.transform = '';
        });
    });

    // Subtle 3D tilt on Hero photo ring
    const ring = document.querySelector('.hero-photo-ring');
    if (ring && !ring.dataset.tiltBound) {
        ring.dataset.tiltBound = '1';
        ring.addEventListener('mousemove', e => {
            const r = ring.getBoundingClientRect();
            const rx = ((e.clientY - r.top) / r.height - 0.5) * -10;
            const ry = ((e.clientX - r.left) / r.width - 0.5) * 10;
            ring.style.transform = `perspective(800px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1.02)`;
        });
        ring.addEventListener('mouseleave', () => { ring.style.transform = ''; });
    }

    // Magnetic primary pill buttons
    document.querySelectorAll('.btn-primary').forEach(btn => {
        if (btn.dataset.magBound) return;
        btn.dataset.magBound = '1';
        btn.addEventListener('mousemove', e => {
            const r = btn.getBoundingClientRect();
            const dx = (e.clientX - (r.left + r.width / 2)) * 0.14;
            const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
            btn.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        });
        btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });
}

function initAppleMotion() {
    // Gliding nav pill hover tracking
    const navList = document.getElementById('nav-links');
    if (navList) {
        navList.querySelectorAll('a').forEach(a => {
            a.addEventListener('mouseenter', () => { window._navHovering = true; moveNavGlassPill(a); });
        });
        navList.addEventListener('mouseleave', () => {
            window._navHovering = false;
            const act = navList.querySelector('.nav-link.active') || navList.querySelector('a');
            if (act) moveNavGlassPill(act);
        });
        setTimeout(() => {
            const act = navList.querySelector('.nav-link.active') || navList.querySelector('a');
            if (act) moveNavGlassPill(act);
        }, 120);
    }

    // Animated stat number roll-up on viewport entry
    const statsEl = document.querySelector('.about-stats');
    if (statsEl && typeof IntersectionObserver !== 'undefined') {
        const statObs = new IntersectionObserver(entries => {
            entries.forEach(en => {
                if (!en.isIntersecting) return;
                statsEl.querySelectorAll('.stat-num').forEach(el => {
                    const raw = el.textContent.trim();
                    const m = raw.match(/^(\d+)(.*)$/);
                    if (!m) return;
                    const target = parseInt(m[1], 10), suffix = m[2] || '';
                    const start = performance.now(), dur = 950;
                    const step = now => {
                        const t = Math.min(1, (now - start) / dur);
                        const ease = 1 - Math.pow(1 - t, 3);
                        el.textContent = Math.max(1, Math.round(target * ease)) + suffix;
                        if (t < 1) requestAnimationFrame(step);
                    };
                    requestAnimationFrame(step);
                });
                statObs.unobserve(statsEl);
            });
        }, { threshold: 0.4 });
        statObs.observe(statsEl);
    }

    bindGlassMotionTargets();
    updateScrollUI();
}

// ============================================================
// MOBILE NAV
// ============================================================
function initMobileNav() {
    const btn = document.getElementById('hamburger-btn');
    const drawer = document.getElementById('mobile-nav');
    btn?.addEventListener('click', () => { btn.classList.toggle('open'); drawer?.classList.toggle('open'); });
    drawer?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { btn?.classList.remove('open'); drawer?.classList.remove('open'); }));
}

// ============================================================
// SCROLL REVEAL
// ============================================================
function initReveal() {
    const obs = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });
    document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

// ============================================================
// MAIN INIT
// ============================================================
window.addEventListener('DOMContentLoaded', async () => {
    // Admin
    await initAdminSecurity();
    if (adminAuthenticated) setAdminMode(true);

    // Secret trigger on logo dot
    document.getElementById('nav-logo-dot')?.addEventListener('click', handleSecretTrigger);

    // Admin keyboard shortcut
    window.addEventListener('keydown', e => {
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') { e.preventDefault(); openAdminLogin(); }
    });

    // Admin modal overlay close on backdrop
    document.getElementById('admin-login-overlay')?.addEventListener('click', function (e) { if (e.target === this) closeAdminLogin(); });
    document.getElementById('modal-overlay')?.addEventListener('click', function (e) { if (e.target === this) closeDeploymentsModal(); });
    document.getElementById('add-project-overlay')?.addEventListener('click', function (e) { if (e.target === this) closeAddProject(); });
    document.getElementById('edit-project-overlay')?.addEventListener('click', function (e) { if (e.target === this) closeEditProject(); });
    document.getElementById('cv-modal-overlay')?.addEventListener('click', function (e) { if (e.target === this) closeCvModal(); });

    // Escape key closes any open modal
    window.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            if (document.getElementById('edit-project-overlay')?.classList.contains('open')) closeEditProject();
            else if (document.getElementById('add-project-overlay')?.classList.contains('open')) closeAddProject();
            else if (document.getElementById('cv-modal-overlay')?.classList.contains('open')) closeCvModal();
            else if (document.getElementById('modal-overlay')?.classList.contains('open')) closeDeploymentsModal();
            else if (document.getElementById('admin-login-overlay')?.classList.contains('open')) closeAdminLogin();
            else if (chatOpen) toggleChat();
        }
    });

    // Admin password input Enter key
    document.getElementById('admin-password-input')?.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); attemptAdminLogin(); }
        if (e.key === 'Escape') closeAdminLogin();
    });

    // Chat input Enter key
    document.getElementById('chat-input')?.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatMessage(); }
    });
    document.getElementById('chat-input')?.addEventListener('input', function () {
        this.style.height = 'auto'; this.style.height = Math.min(this.scrollHeight, 100) + 'px';
    });

    // CV role input Enter key
    document.getElementById('cv-role-input')?.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); generateCV(); }
    });

    // Character widget keyboard activation
    document.getElementById('chat-char-widget')?.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleChat(); }
    });

    // Speech bubble — show welcome after 2s, then rotate every 30s
    setTimeout(() => showSpeechBubble('Hey! I\'m MMM 👋 Ask me anything!', 5000), 2000);
    const bubbleMessages = [
        'Ask me about Somidu\'s projects! 🚀',
        'Psst… try the Konami code 🎮',
        'Need his contact info? 📧',
        'Want to know his tech stack? ⚡',
        'Ask me for a dev joke! 😄',
        'Need a tailored CV? I can help! 📄',
    ];
    let bubbleIdx = 0;
    setInterval(() => {
        if (!chatOpen) {
            bubbleIdx = (bubbleIdx + 1) % bubbleMessages.length;
            showSpeechBubble(bubbleMessages[bubbleIdx], 4500);
        }
    }, 30000);

    // Master data & canvas & typewriter
    await initMasterData();
    initParticleCanvas();
    initTypewriter();
    initMobileNav();
    initReveal();
    initAppleMotion();
    if (typeof initFunStuff === 'function') initFunStuff();

    // Inject extra keyframe CSS
    const style = document.createElement('style');
    style.textContent = `
        @keyframes shake { 0%,100%{transform:translateX(0)} 15%{transform:translateX(-6px)} 30%{transform:translateX(6px)} 45%{transform:translateX(-4px)} 60%{transform:translateX(4px)} 75%{transform:translateX(-2px)} 90%{transform:translateX(2px)} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        canvas#snake-canvas { border-radius:5px; }
    `;
    document.head.appendChild(style);
});

// Expose for console debugging
window.generateAdminHash = sha256;

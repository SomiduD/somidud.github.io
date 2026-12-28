'use strict';
// ============================================================
// MMM (KAVI) — Somidu's Upgraded AI Portfolio & Recruiter Guide
// • 100% synced with MASTER_CV_DATA (website + CV Studio + Admin edits)
// • Live Job Description / Role Fit Analyzer (powered by cv-engine.js)
// • Smart Site Navigation (scroll to sections, filter projects, copy email)
// • Multi-turn project context, fuzzy matching, & Web Speech voice input
// ============================================================
let kaviContext = { lastProject: null, lastTopic: null, lastJD: '', lastRole: '' };
let kaviRecognition = null;
let kaviListening = false;

function toggleChat() {
    chatOpen = !chatOpen;
    document.getElementById('chat-panel')?.classList.toggle('open', chatOpen);
    document.getElementById('chat-char-widget')?.classList.toggle('chat-open', chatOpen);
    if (chatOpen) {
        hideSpeechBubble();
        setTimeout(() => document.getElementById('chat-input')?.focus(), 300);
    } else if (kaviListening && kaviRecognition) {
        try { kaviRecognition.stop(); } catch (_) {}
    }
}

function clearChat() {
    const container = document.getElementById('chat-messages');
    if (!container) return;
    kaviContext = { lastProject: null, lastTopic: null, lastJD: '', lastRole: '' };
    chatHistory = [];
    container.innerHTML = `<div class="msg assistant"><div class="msg-bubble">Chat cleared! 🔄 I'm <strong>MMM</strong>, Somidu's AI guide. Ask me anything about his engineering work, or <strong>paste a Job Description</strong> for an instant Role Fit check!${kChips(K_DEFAULT_CHIPS)}</div></div>`;
}

function showSpeechBubble(text, duration = 4500) {
    if (chatOpen) return;
    const bubble = document.getElementById('char-speech-bubble');
    const bubbleText = document.getElementById('char-bubble-text');
    if (!bubble) return;
    if (bubbleText) bubbleText.textContent = text;
    bubble.classList.add('visible');
    clearTimeout(window._bubbleTimer);
    window._bubbleTimer = setTimeout(() => bubble.classList.remove('visible'), duration);
}

function hideSpeechBubble() {
    clearTimeout(window._bubbleTimer);
    document.getElementById('char-speech-bubble')?.classList.remove('visible');
}

function speakAvatar(talking) {
    document.querySelector('.chat-avatar-container')?.classList.toggle('speaking', talking);
}

function addChatMessage(role, content) {
    const container = document.getElementById('chat-messages');
    if (!container) return;
    const div = document.createElement('div');
    div.className = `msg ${role}`;
    div.innerHTML = `<div class="msg-bubble">${content}</div>`;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

function showTypingIndicator() {
    const container = document.getElementById('chat-messages');
    if (!container) return;
    const div = document.createElement('div');
    div.className = 'msg assistant'; div.id = 'typing-indicator';
    div.innerHTML = `<div class="msg-bubble"><div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div>`;
    container.appendChild(div); container.scrollTop = container.scrollHeight;
}
function removeTypingIndicator() { document.getElementById('typing-indicator')?.remove(); }

function askKavi(text) {
    const inp = document.getElementById('chat-input');
    if (inp) inp.value = text;
    sendChatMessage();
}

function kaviNavigate(sectionId, filter) {
    if (filter && typeof filterProjects === 'function') filterProjects(filter);
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function kaviCopyEmail() {
    const email = MASTER_CV_DATA?.personal?.email || 'somidu.d.ranasinghe@gmail.com';
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(email).then(() => {
            if (typeof showToast === 'function') showToast(`📧 Copied ${email}`, 'success');
        }).catch(() => {});
    }
    return email;
}

function kaviOpenTailoredCV() {
    if (typeof openCvModal === 'function') openCvModal();
    setTimeout(() => {
        const roleEl = document.getElementById('cv-target-role');
        const jdEl = document.getElementById('cv-jd-input');
        if (roleEl && kaviContext.lastRole) roleEl.value = kaviContext.lastRole;
        if (jdEl && kaviContext.lastJD) jdEl.value = kaviContext.lastJD;
        if (typeof renderCvStudioPreview === 'function') renderCvStudioPreview();
    }, 180);
}

// ---------- Voice input (Web Speech API, gracefully hidden if unsupported) ----------
function initKaviVoice() {
    const btn = document.getElementById('chat-voice');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!btn) return;
    if (!SR) { btn.style.display = 'none'; return; }
    kaviRecognition = new SR();
    kaviRecognition.lang = 'en-US';
    kaviRecognition.interimResults = false;
    kaviRecognition.onstart = () => { kaviListening = true; btn.classList.add('listening'); btn.title = 'Listening... click to stop'; };
    kaviRecognition.onend = () => { kaviListening = false; btn.classList.remove('listening'); btn.title = 'Voice input'; };
    kaviRecognition.onerror = () => { kaviListening = false; btn.classList.remove('listening'); };
    kaviRecognition.onresult = e => {
        const transcript = e.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) askKavi(transcript);
    };
}

function toggleKaviVoice() {
    if (!kaviRecognition) return;
    if (kaviListening) { try { kaviRecognition.stop(); } catch (_) {} }
    else { try { kaviRecognition.start(); } catch (_) {} }
}

async function sendChatMessage() {
    const inp = document.getElementById('chat-input');
    const txt = inp?.value.trim(); if (!txt) return;
    if (inp) { inp.value = ''; inp.style.height = 'auto'; }
    const displayTxt = txt.length > 260 ? esc(txt.slice(0, 260)) + '… <em style="opacity:.75">(JD pasted)</em>' : esc(txt);
    addChatMessage('user', displayTxt);
    chatHistory.push({ role: 'user', content: txt });
    showTypingIndicator(); speakAvatar(true);
    setTimeout(() => {
        removeTypingIndicator(); speakAvatar(false);
        const reply = getKaviResponse(txt);
        addChatMessage('assistant', reply);
        chatHistory.push({ role: 'assistant', content: reply });
    }, 420 + Math.random() * 320);
}

// ---------- helpers ----------
function kChips(list) {
    return `<div class="kavi-chips">${list.map(t => `<button type="button" class="kavi-chip" onclick="askKavi('${t.replace(/'/g, "\\'")}')">${esc(t)}</button>`).join('')}</div>`;
}
const K_DEFAULT_CHIPS = ['Why hire Somidu?', 'Top projects', 'Role fit check', 'Tech stack', 'Generate CV', 'Copy email'];

function kHas(q, ...words) { return words.some(w => w instanceof RegExp ? w.test(q) : q.includes(w)); }

function kProjectLine(p) { return `• <strong>${esc(p.title)}</strong> — ${esc(p.category)}`; }

function kProjectDetail(p) {
    kaviContext.lastProject = p;
    const links = [];
    if (p.github && p.github !== '#') links.push(`<a href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">🐙 GitHub ↗</a>`);
    if (p.live && p.live !== '#') links.push(`<a href="${esc(p.live)}" target="_blank" rel="noopener noreferrer">🌐 Live Demo ↗</a>`);
    if (p.youtubeUrl) links.push(`<a href="${esc(p.youtubeUrl)}" target="_blank" rel="noopener noreferrer">🎬 Video Demo ↗</a>`);
    return `<div class="kavi-mini-card">
        <div class="kavi-mini-title">🚀 ${esc(p.title)}</div>
        <div class="kavi-mini-cat">${esc(p.category)}</div>
        <div class="kavi-mini-desc">${esc(p.description)}</div>
        <div class="kavi-mini-tech">🛠️ ${p.tags.slice(0, 10).map(esc).join(' · ')}</div>
        ${links.length ? `<div class="kavi-mini-links">${links.join(' &nbsp;·&nbsp; ')}</div>` : ''}
    </div>`;
}

const K_PROJECT_ALIASES = [
    [10, /\b(serendib|foodservice|sysco|fefo|expiry|warehouse|b2b|pessimistic|testcontainers|spring boot)\b/],
    [11, /\b(nakath|kendara|astrology|ephemeris|pyswisseph|panchanga|porondam|dasha|horoscope|sinhala pdf)\b/],
    [12, /\b(lanka-ds|lanka ds|data structures|dijkstra|minheap|hashmap|bst|linkedlist|circular|from scratch)\b/],
    [1, /\b(kapruka|shopping|mcp|singlish|e-commerce|ecommerce)\b/],
    [2, /\b(collabboard|collab|kanban|socket\.?io|presence)\b/],
    [8, /\b(cifar|cifar-10|cifar10|mlp|60k params)\b/],
    [9, /\b(fer2013|facial|emotion|expression|webcam)\b/],
    [3, /\b(lottery|rpa|markov|playwright|cdp)\b/],
    [4, /\b(planngo|tourism|trip)\b/],
    [5, /\b(fire|fighting|robot|esp32|flame|ultrasonic)\b/],
    [6, /\b(greenify|waste|eco|sustainability|ml kit)\b/],
    [7, /\b(utilityone|utility|triggers|ssms)\b/]
];

function kFindProject(q) {
    for (const [id, re] of K_PROJECT_ALIASES) {
        if (re.test(q)) {
            const hit = ALL_PROJECTS.find(p => p.id === id);
            if (hit) return hit;
        }
    }
    const stop = new Set(['the', 'and', 'app', 'application', 'project', 'platform', 'system', 'real', 'time', 'web', 'engine', 'about', 'tell', 'more', 'with', 'what', 'is', 'from']);
    let best = null, bestScore = 0;
    ALL_PROJECTS.forEach(p => {
        const name = p.title.toLowerCase();
        let score = q.includes(name) ? 12 : 0;
        name.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !stop.has(w)).forEach(w => { if (new RegExp('\\b' + w + '\\b').test(q)) score += 3; });
        if (score > bestScore) { best = p; bestScore = score; }
    });
    return bestScore >= 3 ? best : null;
}

function kSkillIndex() {
    const out = [];
    Object.entries(MASTER_CV_DATA.skills || {}).forEach(([cat, list]) => list.forEach(s => out.push({ name: s, cat })));
    return out;
}

function kFindSkills(q) {
    const hits = [];
    const seen = new Set();
    kSkillIndex().forEach(({ name, cat }) => {
        const full = name.toLowerCase();
        const core = full.replace(/\(.*?\)/g, '').replace(/[0-9]+/g, '').trim();
        const aliases = new Set([full, core, ...core.split(/[\s/&,]+/).filter(w => w.length > 3)]);
        if (core.length <= 3) aliases.add(core);
        if (full.includes('postgresql')) aliases.add('postgres');
        if (full.includes('spring boot')) aliases.add('spring');
        if (full.includes('junit')) aliases.add('junit');
        if (full.includes('fastapi')) aliases.add('fast api');
        if (full.includes('typescript')) aliases.add('ts');
        if (full.includes('javascript')) aliases.add('js');
        for (const a of aliases) {
            if (!a) continue;
            const esc2 = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const re = a.length <= 3 ? new RegExp('(^|[^a-z0-9+#])' + esc2 + '($|[^a-z0-9+#])') : new RegExp('\\b' + esc2);
            if (re.test(q) && !seen.has(name)) { seen.add(name); hits.push({ name, cat }); break; }
        }
    });
    return hits;
}

function kProjectsUsing(skillName) {
    const core = skillName.toLowerCase().replace(/\(.*?\)/g, '').replace(/[0-9]+/g, '').trim();
    const firstWord = core.split(/[\s/]+/)[0];
    const needle = core.length > 3 ? firstWord : core;
    return ALL_PROJECTS.filter(p => (p.tags.concat([p.description, p.category])).join(' ').toLowerCase().includes(needle));
}

const K_SKILL_CATS = [
    [/language|programming|coding|code in/, 'Programming Languages'],
    [/front|framework|ui library|react|next|flutter|tailwind/, 'Frontend & Frameworks'],
    [/backend|back-end|api|server|spring|fastapi|node|express|socket|jwt/, 'Backend & APIs'],
    [/database|db|postgres|flyway|sql|mongo|firebase|data store/, 'Databases'],
    [/devops|docker|nginx|ci\/cd|testing|junit|pytest|testcontainers|automation|tooling|tools|git|playwright/, 'DevOps, Testing & Tooling'],
    [/\bai\b|hardware|iot|machine|ml|pytorch|opencv|esp32|embedded|gemini/, 'AI & Hardware'],
    [/cs foundation|dsa|algorithm|security|operating system|parallel|oop|design pattern/, 'CS Foundations & Security'],
    [/annotation|curation|design|data & design/, 'Data & Design'],
];

function kEduFilter(q) {
    const edu = MASTER_CV_DATA.education || [];
    const map = [
        [/a\/l|a-level|advanced level|biology/, e => /advanced level/i.test(e.degree)],
        [/o\/l|o-level|ordinary level/, e => /ordinary level/i.test(e.degree)],
        [/scholarship|grade 5|grade five/, e => /scholarship/i.test(e.degree)],
        [/diploma/, e => /diploma/i.test(e.degree)],
        [/immunology|molecular|colombo/, e => /colombo/i.test(e.institution)],
        [/english|nibm/, e => /english/i.test(e.degree)],
        [/nsbm|plymouth|bsc|degree|university|undergrad/, e => /nsbm/i.test(e.institution)],
        [/school|college|bandaranayake|anura/, e => /bandaranayake|anura/i.test(e.institution)],
        [/esoft|metro|pearson/, e => /esoft/i.test(e.institution)],
    ];
    for (const [re, fn] of map) if (re.test(q)) { const r = edu.filter(fn); if (r.length) return r; }
    return null;
}

// ---------- Recruiter Role / JD Fit Analyzer ----------
function kAnalyzeRoleFit(rawText) {
    const allSkillText = Object.values(MASTER_CV_DATA.skills || {}).flat().join(' ') + ' ' +
        ALL_PROJECTS.map(p => p.title + ' ' + p.description + ' ' + p.tags.join(' ')).join(' ');

    let matched = [], missing = [], roleLabel = '';
    if (typeof cvAnalyzeJD === 'function' && typeof cvFindTerms === 'function') {
        const jd = cvAnalyzeJD('', rawText);
        const have = cvFindTerms(allSkillText).counts;
        roleLabel = jd.role || '';
        jd.terms.forEach((w, canon) => {
            const surf = jd.surface.get(canon) || canon;
            if (have.has(canon)) matched.push(surf);
            else missing.push(surf);
        });
        kaviContext.lastRole = roleLabel;
        kaviContext.lastJD = rawText;
    } else {
        matched = kFindSkills(rawText.toLowerCase()).map(s => s.name);
        kaviContext.lastJD = rawText;
    }

    const total = matched.length + missing.length;
    if (!total) {
        return `🎯 Paste a <strong>Job Description</strong> or list required skills (e.g. <em>"Match for Java, Spring Boot, PostgreSQL, React, Docker"</em>) and I'll score Somidu's fit and highlight his most relevant projects!${kChips(['Fit for Java Spring Boot Backend', 'Fit for Full-Stack Next.js / FastAPI', 'Fit for AI / PyTorch Intern'])}`;
    }

    const pct = Math.min(98, Math.max(40, Math.round((matched.length / total) * 100)));
    const scoredProjs = ALL_PROJECTS.map(p => {
        const text = (p.title + ' ' + p.category + ' ' + p.description + ' ' + p.tags.join(' ')).toLowerCase();
        let score = 0;
        matched.forEach(m => { if (text.includes(m.toLowerCase().split(/\s+/)[0])) score += 2; });
        return { p, score };
    }).sort((a, b) => b.score - a.score).slice(0, 3);

    const barColor = pct >= 75 ? '#00ff88' : pct >= 55 ? '#00f5ff' : '#ffaa00';
    return `🎯 <strong>Role Fit Analysis${roleLabel ? ' — ' + esc(roleLabel) : ''}</strong>
        <div class="kavi-fit-bar"><div class="kavi-fit-fill" style="width:${pct}%;background:${barColor}"></div></div>
        <div style="font-size:0.78rem;color:var(--text-secondary);margin-bottom:0.55rem"><strong>${pct}% skill alignment</strong> (${matched.length}/${total} detected requirements matched)</div>
        ${matched.length ? `✅ <strong>Matched:</strong> ${matched.slice(0, 10).map(esc).join(', ')}<br>` : ''}
        ${missing.length ? `📌 <strong>To ramp up on:</strong> ${missing.slice(0, 5).map(esc).join(', ')}<br>` : ''}
        <br>🚀 <strong>Top Relevant Projects:</strong><br>${scoredProjs.map(({ p }) => kProjectLine(p)).join('<br>')}
        <div style="margin-top:0.65rem;display:flex;gap:0.4rem;flex-wrap:wrap">
            <button type="button" class="kavi-cta" onclick="kaviOpenTailoredCV()">✨ Build Tailored CV</button>
            <button type="button" class="kavi-chip" onclick="kaviNavigate('deployments')">View Projects ↓</button>
        </div>`;
}

function kRecruiterPitch() {
    const p = MASTER_CV_DATA.personal || {};
    return `💼 <strong>Why Hire Somidu Dilankara? (30-Second Pitch)</strong><br><br>
        • <strong>Production Backend Depth:</strong> Built <em>Serendib Foodservice</em> (Java 21, Spring Boot 3.4, PostgreSQL 16) with FEFO batch indexing, deadlock-safe <code>SELECT ... FOR UPDATE</code> locking, multi-threaded Testcontainers stress tests, Docker Compose &amp; GitHub Actions CI.<br>
        • <strong>Polyglot Full-Stack &amp; Algorithmic Precision:</strong> Built <em>Lanka Nakath &amp; Kendara</em> (Next.js 15 + Python FastAPI + Swiss Ephemeris C-extension) with a 1906–present timezone engine, SVG charts, and 17 <code>pytest</code> tests.<br>
        • <strong>Core CS Fundamentals:</strong> Implemented 8 Java data structures + Dijkstra from scratch in <em>Lanka-DS</em> (zero <code>java.util</code>, 21 JUnit 5 tests, 50k–100k benchmarks).<br>
        • <strong>Applied AI &amp; Real-Time Shipping:</strong> Live multilingual MCP shopping agent (<em>Kapruka AI</em>), live WebSocket Kanban (<em>CollabBoard</em>), and PyTorch CNN research (76.5% CIFAR-10 accuracy, 61× fewer params).<br><br>
        <button type="button" class="kavi-cta" onclick="openCvModal()">✨ Download Tailored CV</button>
        <button type="button" class="kavi-chip" style="margin-left:0.35rem" onclick="kaviCopyEmail()">📧 Copy ${esc(p.email)}</button>`;
}

const K_JOKES = [
    'Why do programmers prefer dark mode? Because light attracts bugs. 🐛',
    'Why did the developer go broke? He used up all his cache. 💸',
    'A SQL query walks into a bar, walks up to two tables and asks: "Can I join you?" 🍻',
    'Why was the PostgreSQL transaction so calm? It held a SELECT ... FOR UPDATE lock. 🔒',
    'There are only 10 kinds of people: those who understand binary and those who don\'t.',
    '“It works on my machine” — then we\'ll ship your Docker container. 🐳',
    'Why did Somidu write his own HashMap in Java? Because java.util was too easy. ☕',
];
const K_FACTS = [
    'In Serendib Foodservice, Somidu eliminated concurrent last-item overselling using deterministic lock ordering, PostgreSQL SELECT ... FOR UPDATE, and multi-threaded Testcontainers stress tests. 🏢',
    'In Lanka Nakath & Kendara, he engineered a rule-based Sri Lankan historical timezone resolver covering every UTC+5:30 / +6:00 / +6:30 shift from 1906 to today. 🌌',
    'In Lanka-DS, he built 8 Java data structures + Dijkstra pathfinding on a Sri Lankan road network with zero java.util collections and 21 JUnit 5 tests. 🌳',
    'Somidu built a multilingual MCP e-commerce AI agent (Kapruka AI) that understands English, Sinhala, Tamil, and Singlish queries. 🇱🇰',
    'On CIFAR-10, his lightweight 60k-param PyTorch CNN beat a 3.68M-param MLP by +18 percentage points with 61× fewer parameters. 🧠',
    'Somidu studied Biology for his A/Levels and is now a BSc (Hons) Computer Science undergraduate — a proper plot twist. 🧬➡️💻',
];
const K_pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- the brain ----------
function getKaviResponse(raw) {
    const trimmed = String(raw || '').trim();
    const q = trimmed.toLowerCase().replace(/[?!.]+$/g, '').trim();
    const p = MASTER_CV_DATA.personal || {};
    const projects = ALL_PROJECTS;
    const first = (p.name || 'Somidu').split(' ')[0];
    const chips = kChips;

    // 1. Pasted Job Description or explicit Role Fit query
    if (trimmed.length > 130 || kHas(q, 'role fit', 'job description', 'match for', 'fit for', 'suitable for', 'good fit', 'analyze jd', 'check jd', 'evaluate fit', 'compare with jd')) {
        return kAnalyzeRoleFit(trimmed);
    }

    // 2. Follow-ups on the last discussed project
    if (kaviContext.lastProject) {
        const lp = kaviContext.lastProject;
        if (/^(tell me more|more|more details|details|what tech|which tech|tech stack|how does it work)/.test(q)) {
            return `🛠️ <strong>${esc(lp.title)}</strong> uses: ${lp.tags.map(esc).join(', ')}.<br>${esc(lp.description)}`;
        }
        if (/^(github|repo|code|source)(\?| link)?$/.test(q)) {
            return lp.github && lp.github !== '#'
                ? `🐙 GitHub repo for <strong>${esc(lp.title)}</strong>: <a href="${esc(lp.github)}" target="_blank" rel="noopener noreferrer">${esc(lp.github)}</a>`
                : `🐙 Check all repos at <a href="https://${esc(p.github)}" target="_blank" rel="noopener noreferrer">${esc(p.github)}</a>.`;
        }
        if (/^(demo|live|live demo|video|preview)(\?| link)?$/.test(q)) {
            const parts = [];
            if (lp.live && lp.live !== '#') parts.push(`🌐 <a href="${esc(lp.live)}" target="_blank" rel="noopener noreferrer">Open Live Demo ↗</a>`);
            if (lp.youtubeUrl) parts.push(`🎬 <a href="${esc(lp.youtubeUrl)}" target="_blank" rel="noopener noreferrer">Watch Video Demo ↗</a>`);
            return parts.length ? `Here are the demos for <strong>${esc(lp.title)}</strong>:<br>${parts.join('<br>')}` : `<strong>${esc(lp.title)}</strong> doesn't have a live link yet — you can inspect the full code on <a href="${esc(lp.github)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>.`;
        }
        if (/^(next|next project|another|another project)$/.test(q)) {
            const idx = projects.findIndex(x => x.id === lp.id);
            const nxt = projects[(idx + 1) % projects.length];
            return kProjectDetail(nxt) + chips(['Next project', 'Why hire Somidu?', 'Generate CV']);
        }
    }

    // 3. Greetings & small talk
    if (/^(hi|hello|hey|hola|yo|sup|good (morning|afternoon|evening)|ayubowan|vanakkam|hii+)\b/.test(q)) {
        return `Hey there! 👋 I'm <strong>MMM</strong>, ${esc(first)}'s AI portfolio &amp; recruiter guide. Ask about his projects, skills, or <strong>paste a Job Description</strong> for an instant match report!${chips(K_DEFAULT_CHIPS)}`;
    }
    if (kHas(q, 'who are you', 'your name', 'what are you', 'are you a bot', 'are you real', 'are you ai')) {
        return `I'm <strong>MMM</strong> 🧥 — ${esc(first)}'s interactive AI portfolio guide. Everything I answer comes straight from his live CV data, and I can also analyze job descriptions, filter his projects, or launch his ATS CV Studio!`;
    }
    if (kHas(q, 'how are you', "what's up", 'whats up')) return `Running at 100% with zero deadlocks 😎. Want a 30-second pitch on ${esc(first)} or a look at his flagship builds?${chips(['Why hire Somidu?', 'Top projects'])}`;
    if (kHas(q, 'thank', 'cheers')) return `You're welcome! 🙌 Anything else I can pull up? You can also generate a role-tailored CV in one click.${chips(['Generate CV', 'Copy email'])}`;
    if (/^(bye|goodbye|see you|cya|good night)/.test(q)) return `Goodbye! 👋 Thanks for visiting — reach ${esc(first)} anytime at <strong>${esc(p.email)}</strong>.`;

    // 4. Recruiter Pitch ("Why hire Somidu?")
    if (kHas(q, 'why hire', 'pitch', 'sell me', 'strengths', 'stand out', 'highlights', 'impress', 'why somidu', '30 second', 'recruiter')) {
        return kRecruiterPitch();
    }

    // 5. Smart Site Actions & Navigation
    if (kHas(q, 'copy email', 'copy his email')) {
        const em = kaviCopyEmail();
        return `📋 Copied <strong>${esc(em)}</strong> to your clipboard!`;
    }
    if (kHas(q, 'tools page', 'open tools', 'pdf tool', 'video converter', 'photo converter', 'compressor', 'utility suite')) {
        return `🔧 Somidu also built a 100% client-side <strong>Tools Suite</strong> (Image ↔ PDF, Merge/Edit PDF, and a Video &amp; Photo Converter/Compressor for any format — zero server uploads).<br><br><a href="tools.html" class="kavi-cta" style="display:inline-block;text-decoration:none">🔧 Open Tools Suite ↗</a>`;
    }
    if (kHas(q, 'show java projects', 'java projects', 'backend projects')) {
        kaviNavigate('deployments', 'java');
        const list = projects.filter(x => /java|spring|postgres|fastapi|node|dsa/i.test(x.category + ' ' + x.tags.join(' ')));
        return `☕ Filtered portfolio to <strong>Java &amp; Backend</strong> projects (${list.length}):<br>${list.map(kProjectLine).join('<br>')}${chips(['Tell me about Serendib Foodservice', 'Tell me about Lanka-DS'])}`;
    }
    if (kHas(q, 'show ai projects', 'ai projects', 'ml projects', 'deep learning projects')) {
        kaviNavigate('deployments', 'ai');
        const list = projects.filter(x => /ai|pytorch|deep learning|opencv|gemini|mcp|ephemeris/i.test(x.category + ' ' + x.tags.join(' ')));
        return `🧠 Filtered portfolio to <strong>AI &amp; ML</strong> projects (${list.length}):<br>${list.map(kProjectLine).join('<br>')}${chips(['Tell me about Kapruka AI', 'Tell me about CIFAR-10'])}`;
    }
    if (kHas(q, 'go to contact', 'scroll to contact')) { kaviNavigate('contact'); return `✉️ Scrolled to the <strong>Contact</strong> section! Or email directly: <strong>${esc(p.email)}</strong>.`; }
    if (kHas(q, 'go to skills', 'scroll to skills')) { kaviNavigate('skills'); return `⚡ Scrolled to the <strong>Skills &amp; Tech Stack</strong> section!`; }
    if (kHas(q, 'go to experience', 'scroll to experience')) { kaviNavigate('experience'); return `💼 Scrolled to <strong>Work Experience</strong>!`; }
    if (kHas(q, 'go to projects', 'scroll to projects')) { kaviNavigate('deployments', 'all'); return `🚀 Scrolled to <strong>Selected Projects</strong>!`; }

    // 6. Fun & utilities
    if (kHas(q, 'joke', 'funny', 'make me laugh', 'humor')) return `😄 ${K_pick(K_JOKES)}`;
    if (kHas(q, 'fun fact', 'interesting', 'surprise me', 'something cool', 'trivia')) return `🎲 <strong>Fun fact:</strong> ${K_pick(K_FACTS)}`;
    if (kHas(q, 'konami', 'easter egg', 'secret')) return `🤫 Try the classic: ↑ ↑ ↓ ↓ ← → ← → B A on your keyboard. Or press <strong>Ctrl + \`</strong> for a hidden terminal!`;
    if (kHas(q, 'party', 'confetti', 'celebrate')) { setTimeout(confettiBlast, 100); return '🎉 Party time!'; }
    if (kHas(q, 'coffee', 'tea')) return `☕ Somidu runs on coffee and curiosity. Fuel level: <strong>100%</strong>.`;
    if (kHas(q, 'game', 'snake')) return `🎮 Open the terminal with <strong>Ctrl + \`</strong> and type <code>play</code> for Snake!`;
    if (kHas(q, 'dark mode', 'light mode', 'theme')) { document.getElementById('theme-btn')?.click(); return '🌓 Theme switched!'; }

    // 7. CV Studio
    if (kHas(q, /\b(cv|resume|résumé|curriculum)\b/)) {
        return `📄 Sure! Open <strong>CV Studio</strong> to pick a target role (including Java/Spring Boot, Full-Stack, or AI/Python), paste a JD for live ATS scoring, and download a vector PDF.<br><br><button type="button" class="kavi-cta" onclick="openCvModal()">✨ Open CV Studio</button>`;
    }

    // 8. Contact details
    if (kHas(q, 'phone', 'call him', 'mobile number', 'contact number', 'whatsapp', 'telephone')) return `📱 You can call Somidu on <strong>${esc(p.phone)}</strong>.`;
    if (kHas(q, 'email', 'e-mail', 'mail')) return `📧 <strong>${esc(p.email)}</strong> <button type="button" class="kavi-chip" style="margin-left:0.35rem" onclick="kaviCopyEmail()">Copy</button>`;
    if (kHas(q, 'linkedin')) return `🔗 LinkedIn: <a href="https://${esc(p.linkedin)}" target="_blank" rel="noopener noreferrer">${esc(p.linkedin)}</a>`;
    if (kHas(q, 'github', 'git hub', 'source code', 'repo')) return `🐙 GitHub: <a href="https://${esc(p.github)}" target="_blank" rel="noopener noreferrer">${esc(p.github)}</a>`;
    if (kHas(q, 'portfolio', 'website', 'site')) return `🌐 Portfolio: <a href="https://${esc(p.portfolio)}" target="_blank" rel="noopener noreferrer">${esc(p.portfolio)}</a>`;
    if (kHas(q, 'facebook')) return `📘 Facebook: <a href="https://${esc(p.facebook)}" target="_blank" rel="noopener noreferrer">${esc(p.facebook)}</a>`;
    if (kHas(q, 'where', 'location', 'live', 'based', 'country', 'city', 'address', 'from') && !kHas(q, 'study', 'studied', 'work', 'school', 'university', 'college', 'project')) return `📍 Somidu is based in <strong>${esc(p.location)}</strong>.`;
    if (kHas(q, 'contact', 'reach', 'get in touch', 'hire', 'available', 'availability', 'open to', 'intern', 'looking for a job', 'freelance', 'recruit', 'opportunit')) {
        return `💼 Somidu is <strong>open to Software Engineering internships, graduate roles, and freelance projects</strong>.<br>📧 ${esc(p.email)}<br>📱 ${esc(p.phone)}<br>🔗 <a href="https://${esc(p.linkedin)}" target="_blank" rel="noopener noreferrer">${esc(p.linkedin)}</a><br>🐙 <a href="https://${esc(p.github)}" target="_blank" rel="noopener noreferrer">${esc(p.github)}</a><br>📍 ${esc(p.location)}${chips(['Copy email', 'Generate CV', 'Why hire Somidu?'])}`;
    }

    // 9. Leadership, Activities & References
    if (kHas(q, 'leader', 'leadership', 'activit', 'compuvate', 'batch rep', 'club', 'extracurricular', 'society')) {
        const acts = MASTER_CV_DATA.activities || [];
        return acts.length
            ? `🧭 <strong>Leadership &amp; Activities:</strong><br>${acts.map(a => `• <strong>${esc(a.role)}</strong> — ${esc(a.organization)}<br>&nbsp;&nbsp;${esc(a.details)}`).join('<br>')}`
            : `Somidu leads student initiatives and team engineering projects at NSBM Green University.`;
    }
    if (kHas(q, 'reference', 'referee', 'recommend', 'lecturer', 'pavithra', 'rasika')) {
        const refs = MASTER_CV_DATA.references || [];
        return refs.length
            ? `📋 <strong>Academic References:</strong><br>${refs.map(r => `• <strong>${esc(r.name)}</strong> — ${esc(r.position)}, ${esc(r.organization)} (${esc(r.email)})`).join('<br>')}`
            : `References are available upon request via ${esc(p.email)}.`;
    }

    // 10. Specific project lookup
    const proj = kFindProject(q);
    if (proj && !kHas(q, 'which project', 'what project', 'projects using', 'projects with')) {
        return kProjectDetail(proj) + chips(['Next project', 'Tech stack', 'Generate CV']);
    }

    // 11. Experience
    if (kHas(q, 'experience', 'work history', 'employment', 'worked', 'career', 'innodata', 'ananda', 'fiverr', 'annotator', 'graphic', 'technician', 'where does he work', 'current job', 'working')) {
        const ex = MASTER_CV_DATA.experience || [];
        if (!ex.length) return `I don't have work experience listed yet. Ask ${esc(first)} directly at ${esc(p.email)}.`;
        return `💼 <strong>Work Experience:</strong><br>${ex.map(e => `• <strong>${esc(e.role)}</strong> — ${esc(e.organization)} <em>(${esc(e.period)})</em><br>&nbsp;&nbsp;${esc(e.details)}`).join('<br>')}${chips(['Leadership & activities', 'Top projects'])}`;
    }

    // 12. Education
    if (kHas(q, 'education', 'study', 'studying', 'university', 'degree', 'school', 'college', 'qualification', 'certificate', 'diploma', 'a/l', 'o/l', 'a-level', 'o-level', 'advanced level', 'ordinary level', 'scholarship', 'nsbm', 'plymouth', 'academic', 'graduate', 'immunology', 'esoft', 'nibm')) {
        const sel = kEduFilter(q) || MASTER_CV_DATA.education || [];
        return `🎓 <strong>Education:</strong><br>${sel.map(e => `• <strong>${esc(e.degree)}</strong> — ${esc(e.institution)} <em>(${esc(e.period)})</em>`).join('<br>')}`;
    }

    if (kHas(q, 'language') && kHas(q, 'speak', 'spoken', 'sinhala', 'tamil', 'english')) {
        const langs = (MASTER_CV_DATA.languages || []).map(l => `${esc(l.name)} (${esc(l.level)})`).join(', ');
        return `🗣️ <strong>Spoken Languages:</strong> ${langs || 'English & Sinhala'}. He holds a Diploma in English (Esoft/Pearson) and Advanced Certificate in English (NIBM, Merit), and built multilingual Sinhala/Tamil/English NLP apps.`;
    }

    // 13. Projects (lists / top / tech filters)
    const skillHits = kFindSkills(q);
    const askingProjectsUsing = kHas(q, 'which project', 'what project', 'projects using', 'projects with', 'built with', 'built using', 'made with', 'projects in');
    if (askingProjectsUsing && skillHits.length) {
        const list = kProjectsUsing(skillHits[0].name);
        return list.length ? `🚀 Projects using <strong>${esc(skillHits[0].name)}</strong>:<br>${list.map(kProjectLine).join('<br>')}` : `I couldn't find a project tagged with ${esc(skillHits[0].name)}, but it is listed under his <strong>${esc(skillHits[0].cat)}</strong> skills.`;
    }
    if (kHas(q, 'project', 'deploy', 'built', 'build', 'portfolio work', 'case study', 'case studies', 'made', 'created', 'developed', 'showcase', 'apps')) {
        if (kHas(q, 'how many', 'count')) return `🚀 There are <strong>${projects.length}</strong> projects in the portfolio:<br>${projects.map(x => `• ${esc(x.title)}`).join('<br>')}`;
        if (kHas(q, 'best', 'favourite', 'favorite', 'proud', 'top', 'main', 'biggest', 'impressive', 'flagship')) {
            const top = projects.slice(0, 3);
            return `🏆 <strong>Top Flagship Builds (by system complexity &amp; depth):</strong><br>${top.map(kProjectLine).join('<br>')}<br><br>Click any below for full architecture &amp; links:${chips(top.map(x => 'Tell me about ' + x.title.split('—')[0].trim()))}`;
        }
        return `🚀 <strong>Projects (${projects.length}):</strong><br>${projects.slice(0, 6).map(kProjectLine).join('<br>')}${projects.length > 6 ? `<br><em>…and ${projects.length - 6} more in the portfolio.</em>` : ''}${chips(['Tell me about Serendib Foodservice', 'Tell me about Lanka Nakath', 'Tell me about Lanka-DS', 'Show Java projects'])}`;
    }

    // 14. Skills
    const askKnow = kHas(q, 'know', 'use', 'uses', 'familiar', 'proficient', 'experience with', 'experience in', 'good at', 'skilled', 'can he', 'does he', 'has he', 'worked with', 'expertise', 'knowledge');
    if ((skillHits.length && (askKnow || kHas(q, 'skill', 'tech', 'stack', 'tool', 'language'))) || (skillHits.length && q.split(/\s+/).length <= 4)) {
        const names = skillHits.map(h => `<strong>${esc(h.name)}</strong> (${esc(h.cat)})`).join(', ');
        const using = kProjectsUsing(skillHits[0].name);
        return `✅ Yes — ${names} ${skillHits.length > 1 ? 'are' : 'is'} in Somidu's skill set.` + (using.length ? `<br>📦 Used in: ${using.slice(0, 4).map(x => esc(x.title)).join(', ')}.` : '');
    }
    if (kHas(q, 'skill', 'tech', 'stack', 'technolog', 'language', 'framework', 'tool', 'good at', 'expert', 'speciali', 'proficien', 'competenc', 'program')) {
        for (const [re, cat] of K_SKILL_CATS) {
            if (re.test(q) && MASTER_CV_DATA.skills?.[cat]) return `⚡ <strong>${esc(cat)}:</strong> ${MASTER_CV_DATA.skills[cat].map(esc).join(', ')}`;
        }
        return `⚡ <strong>Somidu's Tech Stack:</strong><br>${Object.entries(MASTER_CV_DATA.skills || {}).map(([c, l]) => `• <strong>${esc(c)}:</strong> ${l.map(esc).join(', ')}`).join('<br>')}${chips(['Role fit check', 'Top projects'])}`;
    }
    const askMatch = q.match(/(?:know|use|uses|familiar with|experience (?:with|in)|worked with|skilled in|good at)\s+([a-z0-9+#.\- ]{2,25})$/);
    if (askMatch) {
        return `🤔 I don't see <strong>${esc(askMatch[1].trim())}</strong> listed in Somidu's CV yet. His core stack includes: ${kSkillIndex().slice(0, 14).map(s => esc(s.name)).join(', ')}…${chips(['Tech stack', 'Role fit check'])}`;
    }
    if (kHas(q, 'ai ', ' ai', 'artificial', 'machine learning', 'gemini', 'chatbot', 'llm', 'mcp', 'pytorch')) {
        const ai = projects.filter(x => /gemini|ml kit|ai|mcp|predictive|pytorch|opencv/i.test(x.tags.join(' ') + x.description));
        return `🤖 <strong>AI &amp; ML Work:</strong><br>${ai.map(kProjectLine).join('<br>')}${chips(['Show AI projects'])}`;
    }
    if (kHas(q, 'iot', 'hardware', 'esp32', 'robot', 'embedded', 'sensor')) {
        const io = projects.filter(x => /iot|esp32|sensor|embedded|robot/i.test(x.tags.join(' ') + x.category));
        return `📡 <strong>IoT &amp; Hardware:</strong><br>${io.map(kProjectLine).join('<br>')}`;
    }

    // 15. About
    if (kHas(q, 'about', 'who is', 'summary', 'bio', 'introduce', 'tell me about somidu', 'tell me about him', 'describe', 'profile', 'overview', 'yourself', 'somidu')) {
        return `👨‍💻 <strong>${esc(p.fullName || p.name)}</strong><br><em>${esc(p.headline)}</em><br><br>${esc(MASTER_CV_DATA.summary)}${chips(['Why hire Somidu?', 'Top projects', 'Contact details'])}`;
    }
    if (kHas(q, 'age', 'old', 'salary', 'expect', 'married', 'religion', 'birthday', 'born')) {
        return `🔒 I only share what's on Somidu's professional profile. For anything else, please contact him directly: <strong>${esc(p.email)}</strong>.`;
    }

    // 16. Generic keyword search across all data
    const tokens = q.split(/[^a-z0-9+#]+/).filter(t => t.length > 3);
    const pool = [
        ...projects.map(x => ({ t: `🚀 <strong>${esc(x.title)}</strong> — ${esc(x.category)}`, s: (x.title + ' ' + x.description + ' ' + x.tags.join(' ')).toLowerCase() })),
        ...(MASTER_CV_DATA.education || []).map(e => ({ t: `🎓 <strong>${esc(e.degree)}</strong> — ${esc(e.institution)}`, s: (e.degree + ' ' + e.institution + ' ' + e.details).toLowerCase() })),
        ...(MASTER_CV_DATA.experience || []).map(e => ({ t: `💼 <strong>${esc(e.role)}</strong> — ${esc(e.organization)}`, s: (e.role + ' ' + e.organization + ' ' + e.details).toLowerCase() })),
    ];
    const found = pool.filter(x => tokens.some(t => x.s.includes(t))).slice(0, 4);
    if (found.length) return `🔎 Here's what I found in Somidu's profile:<br>${found.map(x => '• ' + x.t).join('<br>')}${chips(['Top projects', 'Role fit check'])}`;

    return `Hmm, I don't have that in Somidu's profile 🤔. You can ask about his <strong>projects, skills, experience, education</strong>, ask <em>"Why hire Somidu?"</em>, or <strong>paste a Job Description</strong> for a live fit check!<br>For anything else: <strong>${esc(p.email)}</strong>.${chips(K_DEFAULT_CHIPS)}`;
}

// ============================================================
// FUN STUFF & PROACTIVE GREETING
// ============================================================
function confettiBlast() {
    const colors = ['#00f5ff', '#7b2fff', '#ff2d78', '#00ff88', '#ffaa00', '#ffffff'];
    const layer = document.createElement('div');
    layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99999;overflow:hidden';
    for (let i = 0; i < 90; i++) {
        const c = document.createElement('i');
        const size = 6 + Math.random() * 8;
        c.style.cssText = `position:absolute;top:-20px;left:${Math.random() * 100}%;width:${size}px;height:${size * 0.5}px;background:${colors[i % colors.length]};opacity:.95;border-radius:2px;transform:rotate(${Math.random() * 360}deg);animation:confettiFall ${2.2 + Math.random() * 2}s ease-in ${Math.random() * 0.6}s forwards`;
        layer.appendChild(c);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 5200);
}

function initFunStuff() {
    initKaviVoice();

    // Subtle recruiter-friendly speech bubble once per session after scrolling
    let greeted = sessionStorage.getItem('kaviGreeted') === '1';
    if (!greeted) {
        const onScrollGreet = () => {
            if (window.scrollY > 380 && !chatOpen) {
                sessionStorage.setItem('kaviGreeted', '1');
                window.removeEventListener('scroll', onScrollGreet);
                showSpeechBubble('Recruiter? Ask for a 30s pitch or paste a JD! 🎯', 5500);
            }
        };
        window.addEventListener('scroll', onScrollGreet, { passive: true });
    }

    // Konami code
    const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let pos = 0;
    window.addEventListener('keydown', e => {
        if (/input|textarea|select/i.test(document.activeElement?.tagName || '')) return;
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        pos = (k === seq[pos]) ? pos + 1 : (k === seq[0] ? 1 : 0);
        if (pos === seq.length) {
            pos = 0; confettiBlast(); document.body.classList.toggle('party-mode');
            showToast('🎮 Konami unlocked! Party mode toggled.', 'success');
            showSpeechBubble('Whoa, you found it! 🕹️', 5000);
        }
    });
    // Profile photo: click to spin
    document.querySelector('.hero-photo-ring')?.addEventListener('click', function () {
        this.classList.remove('spin-fun'); void this.offsetWidth; this.classList.add('spin-fun');
        showToast('🌀 Wheee!', 'success');
    });
    // Clicking the name 5 times -> confetti
    let nameClicks = 0, nameTimer;
    document.querySelector('.hero-name')?.addEventListener('click', () => {
        nameClicks++; clearTimeout(nameTimer); nameTimer = setTimeout(() => nameClicks = 0, 1500);
        if (nameClicks >= 5) { nameClicks = 0; confettiBlast(); showToast('🎉 You found a secret!', 'success'); }
    });
    // Footer secret
    console.log('%c👋 Hey, fellow developer! %cLike what you see? Say hello: somidu.d.ranasinghe@gmail.com', 'font-size:16px;font-weight:bold;color:#00f5ff', 'color:#7b2fff');
}

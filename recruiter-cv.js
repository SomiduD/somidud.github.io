'use strict';
// ============================================================
// RECRUITER-READY CV OPTION
//  • 1-click focused intern presets (Full-Stack Web / AI & Python / Mobile Flutter)
//  • Fixes: 1-2 page budget, References ("Upon request" / Full / Off),
//    Expected Graduation & Availability, Focused Education, HR-safe project framing
//  • Live pre-flight checklist + 3-line LinkedIn/recruiter outreach message generator
// ============================================================

const RC_HR_SAFE_PROJECTS = {
    3: {
        name: 'Automated Web RPA & Predictive Analytics Engine',
        category: 'Data Engineering • Automation • Analytics',
        description: 'Engineered an end-to-end browser automation and data analytics pipeline using Python, Playwright, and Chrome DevTools Protocol (CDP). Built a dual-engine statistical scoring pipeline with Markov chains, frequency modeling, and gap-detection heuristics backed by SQLite3 for real-time dataset evaluation and filtering.'
    }
};

function cvsProjectView(pr) {
    if (CVS && CVS.hrSafe && RC_HR_SAFE_PROJECTS[pr.id]) return { ...pr, ...RC_HR_SAFE_PROJECTS[pr.id] };
    return pr;
}

function cvsEduPeriod(e) {
    const p = e.period || '';
    if (CVS && CVS.gradYear && /bsc|computer science/i.test(e.degree || '') && !/expected/i.test(p)) {
        return p ? `${p} (Expected ${CVS.gradYear})` : `Expected ${CVS.gradYear}`;
    }
    return p;
}

function cvsRefMode() {
    if (!CVS) return 'full';
    if (CVS.refMode) return CVS.refMode;
    return CVS.sec?.references ? 'full' : 'off';
}

const RC_PRESETS = {
    fullstack: {
        label: 'Full-Stack Web Intern',
        headline: 'Computer Science Undergraduate | Full-Stack Software Engineering Intern',
        availability: 'Available for Software Engineering Internship',
        projIds: [2, 1, 7],
        cats: ['Programming Languages', 'Frontend & Frameworks', 'Backend & APIs', 'Databases', 'DevOps, Automation & Tooling'],
        summary: 'Computer Science undergraduate at NSBM Green University with hands-on experience building full-stack web applications using React, Next.js, TypeScript, Node.js, MongoDB, SQL Server, and Docker. Experienced in real-time WebSocket systems, REST APIs, JWT authentication, and CI/CD pipelines, seeking a Full-Stack Software Engineering Internship.'
    },
    ai: {
        label: 'AI & Python Intern',
        headline: 'Computer Science Undergraduate | AI & Python Engineering Intern',
        availability: 'Available for AI / Software Engineering Internship',
        projIds: [1, 3, 6],
        cats: ['AI & Hardware', 'Programming Languages', 'Backend & APIs', 'Databases', 'DevOps, Automation & Tooling', 'Data & Design'],
        summary: 'Computer Science undergraduate at NSBM Green University focused on applied AI agents, Python automation, and predictive analytics. Built multilingual LLM shopping pipelines with Google Gemini, Vercel AI SDK, and Model Context Protocol (MCP), plus Playwright/CDP data pipelines and ML-powered mobile tools, seeking an AI or Python Engineering Internship.'
    },
    mobile: {
        label: 'Mobile (Flutter) Intern',
        headline: 'Computer Science Undergraduate | Flutter & Mobile App Intern',
        availability: 'Available for Mobile / Software Engineering Internship',
        projIds: [4, 6, 2],
        cats: ['Frontend & Frameworks', 'Programming Languages', 'Databases', 'Backend & APIs', 'Data & Design'],
        summary: 'Computer Science undergraduate at NSBM Green University with hands-on experience engineering cross-platform mobile applications in Flutter, Dart, Firebase, and Google ML Kit alongside full-stack web backends. Focused on clean UI/UX, structured metadata, and real-time sync, seeking a Mobile Application Development Internship.'
    }
};

function rcApplyPreset(key) {
    const pr = RC_PRESETS[key]; if (!pr || !CVS) return;
    const d = MASTER_CV_DATA;
    CVS.preset = key;
    CVS.template = 'ats';
    CVS.size = 'compact';
    CVS.stack = 'main';
    CVS.jd = null;
    CVS.role = pr.label;
    CVS.headline = pr.headline;
    CVS.availability = CVS.availability || pr.availability;
    CVS.gradYear = CVS.gradYear || '2027';
    CVS.hrSafe = true;
    CVS.refMode = 'request';
    CVS.sec.references = true;
    CVS.sec.photo = false;
    CVS.sec.summary = true;
    CVS.sec.skills = true;
    CVS.sec.experience = true;
    CVS.sec.projects = true;
    CVS.sec.education = true;
    CVS.sec.activities = true;
    CVS.sec.soft = false;
    CVS.sec.languages = true;

    const allIds = (d.projects || []).map(x => x.id);
    const ordered = [...pr.projIds.filter(id => allIds.includes(id)), ...allIds.filter(id => !pr.projIds.includes(id))];
    CVS.projOrder = ordered;
    CVS.proj = new Set(pr.projIds.filter(id => allIds.includes(id)));

    const allCats = Object.keys(d.skills || {});
    CVS.catOrder = [...pr.cats.filter(c => allCats.includes(c)), ...allCats.filter(c => !pr.cats.includes(c))];
    CVS.cats = new Set(pr.cats.filter(c => allCats.includes(c)));

    // Focused education: CS degree + IT Diploma only
    CVS.edu = new Set((d.education || []).map((e, i) => /bsc|computer science|diploma in it/i.test(e.degree || '') ? i : -1).filter(i => i >= 0));
    CVS.exp = new Set((d.experience || []).map((_, i) => i));
    CVS.acts = new Set((d.activities || []).map((_, i) => i));
    CVS.summary = pr.summary;

    cvsRenderControls(); cvsRenderPreview();
    showToast(`Applied Recruiter-Ready preset: ${pr.label}`, 'success');
}

function rcFocusEducation(onlyTech) {
    const d = MASTER_CV_DATA;
    if (onlyTech) {
        CVS.edu = new Set((d.education || []).map((e, i) => /bsc|computer science|diploma in it/i.test(e.degree || '') ? i : -1).filter(i => i >= 0));
    } else {
        CVS.edu = new Set((d.education || []).map((_, i) => i));
    }
    cvsRenderControls(); cvsRenderPreview();
}

function rcSetRefMode(mode) {
    CVS.refMode = mode;
    CVS.sec.references = mode !== 'off';
    cvsRenderControls(); cvsRenderPreview();
}

function rcBuildOutreach() {
    const d = MASTER_CV_DATA, p = d.personal || {};
    const role = CVS.role || 'Software Engineering Intern';
    const byId = Object.fromEntries((d.projects || []).map(x => [x.id, cvsProjectView(x)]));
    const chosen = CVS.projOrder.filter(id => CVS.proj.has(id) && byId[id]).map(id => byId[id]);
    const best = chosen.find(x => x.live && x.live !== '#') || chosen[0];
    const stack = best ? (best.technologies || []).slice(0, 4).join(', ') : 'React, Next.js, Node.js, Python';
    const demo = best && best.live && best.live !== '#' ? best.live : `https://${p.portfolio || 'somidud.github.io'}`;
    return `Hi [Name], I just applied for the ${role} role at [Company] and wanted to reach out directly.\nI'm a Computer Science undergraduate building production apps with ${stack} — including ${best ? best.name : 'my portfolio projects'} (${demo}).\nI'd love to share my CV or chat briefly if my background fits what your team is looking for. Thank you!`;
}

function rcCopyOutreach() {
    const txt = rcBuildOutreach();
    const done = () => showToast('Copied 3-line outreach message!', 'success');
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(done).catch(() => { prompt('Copy message:', txt); });
    else prompt('Copy message:', txt);
}

function rcRenderPreflight() {
    const el = document.getElementById('rc-preflight'); if (!el || !CVS) return;
    const d = MASTER_CV_DATA, p = d.personal || {};
    const pages = document.querySelectorAll('#cvs-paper > .cv-doc').length || 1;
    const items = [];
    if (pages <= 2) items.push(['ok', `${pages} page${pages > 1 ? 's' : ''} (ideal 1-2 pages)`]);
    else items.push(['warn', `${pages} pages — switch to Compact, "Upon request" refs, or trim Education`]);

    if (/seeking a job description/i.test(CVS.summary || '')) items.push(['warn', 'Summary contains placeholder text — edit it before sending']);
    if (!CVS.gradYear) items.push(['tip', 'Add Expected Graduation year (e.g. 2027) so HR knows your study year']);
    if (p.linkedin && /-\w{6,}\d{2,}$/.test(p.linkedin)) items.push(['tip', 'LinkedIn URL has random numbers at the end — customize it in LinkedIn settings']);
    if (CVS.edu.size > 3) items.push(['tip', `${CVS.edu.size} education entries selected — click "CS & IT only" to keep degree prominent`]);

    const byId = Object.fromEntries((d.projects || []).map(x => [x.id, x]));
    const selProjs = CVS.projOrder.filter(id => CVS.proj.has(id) && byId[id]).map(id => byId[id]);
    if (!CVS.hrSafe && selProjs.some(x => x.id === 3)) items.push(['tip', 'Lottery RPA selected — enable "HR-safe framing" for corporate roles']);
    const noLive = selProjs.filter(x => !x.live || x.live === '#').length;
    if (noLive === selProjs.length && selProjs.length) items.push(['tip', 'None of the selected projects have a Live Demo URL']);

    el.innerHTML = items.map(([cls, msg]) => `<div class="rc-check rc-${cls}">${cls === 'ok' ? '✓' : cls === 'warn' ? '!' : '•'} ${esc(msg)}</div>`).join('');
    const out = document.getElementById('rc-outreach-box');
    if (out) out.value = rcBuildOutreach();
}

(function wireRecruiter() {
    const _state = cvsDefaultState;
    cvsDefaultState = function () {
        const s = _state();
        s.preset = '';
        s.refMode = 'request';
        s.sec.references = true;
        s.gradYear = '';
        s.availability = '';
        s.hrSafe = false;
        return s;
    };

    const _prev = cvsRenderPreview;
    cvsRenderPreview = function () {
        _prev();
        rcRenderPreflight();
    };

    const _ctl = cvsRenderControls;
    cvsRenderControls = function () {
        _ctl();
        const el = document.getElementById('cvs-controls'); if (!el) return;
        const rcBlock = `<div class="cvs-block rc-box">
            <h4>Recruiter-Ready Option (1-2p Sharp)</h4>
            <p class="cvs-note" style="margin-bottom:.5rem">Applies ATS layout, compact spacing, focused CS education, "Upon request" references, aligned projects &amp; HR-safe framing.</p>
            <div class="cvs-chips">
                ${Object.entries(RC_PRESETS).map(([k, v]) => `<button type="button" class="cv-chip ${CVS.preset === k ? 'selected' : ''}" onclick="rcApplyPreset('${k}')">${esc(v.label)}</button>`).join('')}
            </div>
            <div class="cvs-row" style="margin-top:.4rem">
                <input class="cvs-input" style="margin-bottom:0" type="text" value="${esc(CVS.gradYear || '')}" placeholder="Expected grad (e.g. 2027)" oninput="CVS.gradYear=this.value.trim();cvsRenderPreview()">
                <input class="cvs-input" style="margin-bottom:0" type="text" value="${esc(CVS.availability || '')}" placeholder="Availability (e.g. 6-mo Intern)" oninput="CVS.availability=this.value.trim();cvsRenderPreview()">
            </div>
            <div style="margin-top:.55rem">
                <div class="cvs-note" style="margin-bottom:.25rem">References display</div>
                <div class="cvs-seg">${[['request', 'Upon request'], ['full', 'Full details'], ['off', 'Off']].map(([m, l]) => `<button type="button" class="${cvsRefMode() === m ? 'on' : ''}" onclick="rcSetRefMode('${m}')">${l}</button>`).join('')}</div>
            </div>
            <label class="cvs-check"><input type="checkbox" ${CVS.hrSafe ? 'checked' : ''} onchange="CVS.hrSafe=this.checked;cvsRenderPreview()"> <span>HR-safe framing for RPA/Analytics project</span></label>
            <div class="cvs-row" style="margin-top:.35rem">
                <button type="button" class="btn btn-ghost btn-sm" style="flex:1;justify-content:center" onclick="rcFocusEducation(true)">CS &amp; IT Edu only</button>
                <button type="button" class="btn btn-ghost btn-sm" style="flex:1;justify-content:center" onclick="rcFocusEducation(false)">All Education</button>
            </div>
            <div id="rc-preflight" class="rc-preflight"></div>
            <details class="rc-outreach">
                <summary>3-Line LinkedIn / Recruiter Message</summary>
                <textarea id="rc-outreach-box" class="cvs-input" rows="5" style="margin-top:.4rem">${esc(rcBuildOutreach())}</textarea>
                <button type="button" class="btn btn-outline btn-sm" onclick="rcCopyOutreach()">Copy 3-Line Message</button>
            </details>
        </div>`;
        el.insertAdjacentHTML('afterbegin', rcBlock);
        rcRenderPreflight();
    };
})();

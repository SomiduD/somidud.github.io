'use strict';
// ============================================================
// CV STUDIO  — role-tailored CV generator (customize + download)
// CV EDITOR  — admin-only editor for all CV data
// ============================================================

const CVS_ACCENTS = ['#1e2a44', '#1f2937', '#0f4c5c', '#5b1e2b', '#1f4d3a', '#2f2a6b', '#0a7fe0'];
let CVS_PHOTO = null;
const CVS_ROLE_CHIPS = [
    ['📱 Mobile Dev', 'Flutter Mobile Developer'], ['🌐 Full-Stack', 'Full-Stack Web Developer'], ['⚛️ Frontend', 'React / Next.js Frontend Developer'],
    ['🛠️ Backend', 'Node.js Backend Developer'], ['🤖 AI Engineer', 'AI / Machine Learning Engineer'], ['📡 IoT', 'IoT & Embedded Systems Engineer'],
    ['⚙️ DevOps / RPA', 'DevOps & Automation Engineer'], ['🏷️ Data Annotator', 'Data Annotation Specialist'], ['💼 Internship', 'Software Engineering Internship']
];
const CVS_KEYWORDS = [
    [/mobile|flutter|android|ios|app dev/, ['flutter', 'dart', 'firebase', 'mobile', 'ml kit']],
    [/front|react|next|ui|ux|web design/, ['react', 'next', 'tailwind', 'vite', 'javascript', 'typescript', 'html', 'ui/ux']],
    [/full.?stack|web|software/, ['react', 'next', 'node', 'express', 'mongo', 'socket', 'docker', 'php', 'sql', 'typescript']],
    [/back.?end|node|api|server/, ['node', 'express', 'jwt', 'mongo', 'sql', 'docker', 'socket', 'api', 'php', 'python']],
    [/iot|embedded|hardware|robot|firmware/, ['esp32', 'iot', 'c++', 'sensor', 'robot', 'embedded']],
    [/\bai\b|ml|machine|data sci|llm|gemini|intelligen/, ['gemini', 'ai', 'ml', 'machine', 'mcp', 'predictive', 'python', 'annotation']],
    [/devops|cloud|ci\/cd|docker|automation|rpa|qa|test/, ['docker', 'github actions', 'ci/cd', 'playwright', 'cdp', 'automation', 'python', 'git']],
    [/annotat|curation|data entry|labell?ing|validation/, ['annotation', 'curation', 'validation', 'data']],
    [/python/, ['python', 'sqlite', 'playwright']],
    [/php|sql|database|dba/, ['php', 'sql', 'database', 'trigger', 'mongo', 'sqlite']],
    [/design|graphic/, ['design', 'ui/ux']],
];

let CVS = null;

function cvsDefaultState() {
    const d = MASTER_CV_DATA, p = d.personal || {};
    return {
        role: '', keywords: [], template: 'sidebar', accent: CVS_ACCENTS[0], size: 'normal', photo: CVS_PHOTO,
        sec: { photo: true, summary: true, skills: true, experience: true, projects: true, education: true, activities: true, soft: true, languages: true },
        headline: p.headline || '', summary: d.summary || '',
        projOrder: (d.projects || []).map(x => x.id),
        proj: new Set((d.projects || []).map(x => x.id)),
        cats: new Set(Object.keys(d.skills || {})), catOrder: Object.keys(d.skills || {}),
        exp: new Set((d.experience || []).map((_, i) => i)),
        edu: new Set((d.education || []).map((_, i) => i)),
        acts: new Set((d.activities || []).map((_, i) => i)),
    };
}

// Loads the profile photo once: a square crop (for print layouts) and a round crop with a white ring (for the sidebar layout)
function cvsLoadPhoto() {
    return new Promise(resolve => {
        const src = (typeof getProfile === 'function' ? getProfile().images[0] : 'SomiduD.jpeg');
        const img = new Image();
        img.onload = () => {
            try {
                const S = 420, s = Math.min(img.width, img.height);
                const sx = (img.width - s) / 2, sy = img.height > img.width ? (img.height - s) * 0.12 : (img.height - s) / 2;
                const c1 = document.createElement('canvas'); c1.width = c1.height = S;
                c1.getContext('2d').drawImage(img, sx, sy, s, s, 0, 0, S, S);
                const c2 = document.createElement('canvas'); c2.width = c2.height = S;
                const x = c2.getContext('2d');
                x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.closePath(); x.save(); x.clip();
                x.drawImage(c1, 0, 0); x.restore();
                x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 7, 0, Math.PI * 2); x.lineWidth = 14; x.strokeStyle = '#ffffff'; x.stroke();
                resolve({ square: c1.toDataURL('image/jpeg', 0.92), circle: c2.toDataURL('image/png') });
            } catch (e) { resolve({ square: src, circle: src }); }
        };
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

// ---------- tailoring ----------
function cvsScore(text, kws) { const t = String(text).toLowerCase(); return kws.reduce((n, k) => n + (t.includes(k) ? 1 : 0), 0); }

function cvsTailor(role) {
    const d = MASTER_CV_DATA, r = role.toLowerCase();
    let kws = [];
    CVS_KEYWORDS.forEach(([re, list]) => { if (re.test(r)) kws.push(...list); });
    r.split(/[^a-z0-9+#.]+/).filter(w => w.length > 2 && !['and', 'the', 'developer', 'engineer', 'junior', 'senior', 'intern', 'internship', 'software'].includes(w)).forEach(w => kws.push(w));
    kws = [...new Set(kws)];
    CVS.role = role; CVS.keywords = kws;
    const projects = d.projects || [];
    const scored = projects.map((p, i) => ({ id: p.id, s: cvsScore([p.name, p.category, p.description, (p.technologies || []).join(' ')].join(' '), kws), i }));
    scored.sort((a, b) => b.s - a.s || a.i - b.i);
    CVS.projOrder = scored.map(x => x.id);
    const take = kws.length ? Math.max(3, Math.min(5, scored.filter(x => x.s > 0).length)) : projects.length;
    CVS.proj = new Set(CVS.projOrder.slice(0, take));
    const cats = Object.entries(d.skills || {}).map(([c, l], i) => ({ c, s: cvsScore(c + ' ' + l.join(' '), kws), i }));
    cats.sort((a, b) => b.s - a.s || a.i - b.i);
    CVS.catOrder = cats.map(x => x.c);
    const base = d.summary || '';
    const cr = typeof atsCleanRole === 'function' ? atsCleanRole(role) : role;
    CVS.summary = (cr ? `Targeting a ${cr} role. ` : '') + base;
}

// ---------- document builder ----------
function cvsProjLinks(pr, fs, color) {
    const generic = 'https://github.com/somidud';
    const list = [pr.github && pr.github !== generic && ['GitHub', pr.github], pr.live && pr.live !== '#' && ['Live demo', pr.live], pr.youtubeUrl && ['Video', pr.youtubeUrl]].filter(Boolean);
    if (!list.length) return '';
    return `<div style="font-size:${fs - 1}px;margin-top:1px">${list.map(([l, u]) => `<a href="${esc(u)}" style="color:${color};text-decoration:underline">${l}</a>`).join(' &nbsp;|&nbsp; ')}</div>`;
}

function cvsNameParts(p) {
    const full = (p.fullName || p.name || '').trim();
    const toks = full.split(/\s+/).filter(Boolean);
    const named = toks.filter(t => !/^[A-Z]\.?$/.test(t) && !/\.$/.test(t));
    if (named.length < 2) return { first: full, last: '' };
    return { first: named.slice(0, -1).join(' '), last: named[named.length - 1] };
}

function cvsBuildHTML() {
    const d = MASTER_CV_DATA, p = d.personal || {}, a = CVS.accent, tpl = CVS.template, compact = CVS.size === 'compact';
    const fs = compact ? 11 : 12, fam = "'Inter','Segoe UI',Arial,sans-serif", gap = compact ? 12 : 18;
    const U = s => /^(https?:|mailto:|tel:)/i.test(s) ? s : 'https://' + s;
    const A = (label, href, color, extra = '') => `<a href="${esc(href)}" style="color:${color};text-decoration:none;${extra}">${esc(label)}</a>`;
    const photo = CVS.sec.photo && CVS.photo ? CVS.photo : null;
    const side = tpl === 'sidebar';
    const links = [
        p.phone && ['Phone', p.phone, 'tel:' + p.phone.replace(/[^+\d]/g, '')], p.email && ['Email', p.email, 'mailto:' + p.email],
        p.location && ['Location', p.location, ''], p.portfolio && ['Portfolio', p.portfolio, U(p.portfolio)],
        p.linkedin && ['LinkedIn', p.linkedin, U(p.linkedin)], p.github && ['GitHub', p.github, U(p.github)]
    ].filter(Boolean);

    // heading style per template
    const H = t => tpl === 'bars'
        ? `<h2 style="background:${a};color:#fff;font-size:${fs}px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;padding:4px 10px;margin:${gap}px 0 8px">${t}</h2>`
        : `<h2 style="font-size:${fs}px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${a};border-bottom:1px solid #d5d9e0;padding-bottom:4px;margin:${gap}px 0 8px">${t}</h2>`;
    const row = (left, right, extra = '') => `<table style="width:100%;border-collapse:collapse;margin-bottom:${compact ? 6 : 9}px;page-break-inside:avoid"><tr><td style="vertical-align:top;color:#111827">${left}</td><td style="text-align:right;white-space:nowrap;vertical-align:top;color:#4b5563;font-size:${fs - 1}px;padding-left:10px">${right || ''}</td></tr>${extra ? `<tr><td colspan="2" style="color:#374151;padding-top:2px">${extra}</td></tr>` : ''}</table>`;
    const cols = items => {
        const half = Math.ceil(items.length / 2), cell = l => `<td style="vertical-align:top;width:50%">${l.map(x => `<div style="margin-bottom:2px">&#8226; ${x}</div>`).join('')}</td>`;
        return `<table style="width:100%;border-collapse:collapse;page-break-inside:avoid"><tr>${cell(items.slice(0, half))}${cell(items.slice(half))}</tr></table>`;
    };

    const soft = (d.softSkills || []).map(esc), langs = d.languages || [];
    const blocks = {};
    blocks.summary = CVS.sec.summary && CVS.summary.trim() ? [H(side ? 'Profile' : 'Professional Summary'), `<p style="margin:0;color:#374151">${esc(CVS.summary)}</p>`] : [];
    blocks.skills = CVS.sec.skills ? (() => {
        const rows = CVS.catOrder.filter(c => CVS.cats.has(c) && d.skills[c] && cvsSkillsFor(c).length).map(c => {
            const list = [...cvsSkillsFor(c)].sort((x, y) => cvsScore(y, CVS.keywords) - cvsScore(x, CVS.keywords));
            return `<div style="margin-bottom:3px;color:#374151"><b style="color:#111827">${esc(c)}:</b> ${list.map(esc).join(', ')}</div>`;
        });
        return rows.length ? [H('Technical Skills'), ...rows] : [];
    })() : [];
    blocks.experience = CVS.sec.experience ? (() => {
        const it = (d.experience || []).filter((_, i) => CVS.exp.has(i));
        return it.length ? [H('Work Experience'), ...it.map(e => row(`<b>${esc(e.role)}</b><br><span style="color:${side ? a : '#374151'}">${esc(e.organization)}</span>`, esc(e.period), esc(e.details)))] : [];
    })() : [];
    blocks.projects = CVS.sec.projects ? (() => {
        const byId = Object.fromEntries((d.projects || []).map(x => [x.id, x]));
        const it = CVS.projOrder.filter(id => CVS.proj.has(id) && byId[id]).map(id => typeof cvsProjectView === 'function' ? cvsProjectView(byId[id]) : byId[id]);
        return it.length ? [H('Key Projects'), ...it.map(pr => `<div style="margin-bottom:${compact ? 7 : 10}px;page-break-inside:avoid"><div style="color:#111827"><b>${esc(pr.name)}</b> <span style="color:#6b7280;font-size:${fs - 1}px">| ${esc(pr.category)}</span></div><div style="color:#374151">${esc(pr.description)}</div><div style="color:${a};font-size:${fs - 1}px;margin-top:1px"><b>Tech:</b> ${(pr.technologies || []).map(esc).join(', ')}</div>${cvsProjLinks(pr, fs, a)}</div>`)] : [];
    })() : [];
    blocks.education = CVS.sec.education ? (() => {
        const it = (d.education || []).filter((_, i) => CVS.edu.has(i));
        return it.length ? [H('Education'), ...it.map(e => row(`<b>${esc(e.degree)}</b><br><span style="color:#374151">${esc(e.institution)}</span>`, esc(typeof cvsEduPeriod === 'function' ? cvsEduPeriod(e) : e.period)))] : [];
    })() : [];
    blocks.activities = CVS.sec.activities ? (() => {
        const it = (d.activities || []).filter((_, i) => CVS.acts.has(i));
        return it.length ? [H('Leadership &amp; Activities'), ...it.map(e => row(`<b>${esc(e.role)}</b><br><span style="color:${side ? a : '#374151'}">${esc(e.organization)}</span>`, esc(e.period), esc(e.details)))] : [];
    })() : [];
    blocks.soft = !side && CVS.sec.soft && soft.length ? [H('Soft Skills'), cols(soft)] : [];
    blocks.languages = !side && CVS.sec.languages && langs.length ? [H('Languages'), cols(langs.map(l => `<b>${esc(l.name)}</b>${l.level ? ' &#8212; ' + esc(l.level) : ''}`))] : [];

    const _rm = typeof cvsRefMode === 'function' ? cvsRefMode() : (CVS.sec.references ? 'full' : 'off');
    blocks.references = _rm === 'request' ? [H('References'), `<p style="margin:0;color:#374151">References available upon request.</p>`] : (_rm === 'full' && (d.references || []).length ? [H('References'), ...d.references.map(r => `<div style="margin-bottom:8px;page-break-inside:avoid;color:#374151"><b style="color:#111827">${esc(r.name)}</b><br>${[r.position, r.department, r.organization].filter(Boolean).map(esc).join('<br>')}${r.phone ? '<br>' + esc(r.phone) : ''}${r.email ? '<br>Email: <a href="mailto:' + esc(r.email) + '" style="color:inherit;text-decoration:none">' + esc(r.email) + '</a>' : ''}${r.web ? '<br>Web: ' + esc(r.web) : ''}</div>`)] : []);

    // ---------- headers ----------
    const nm = cvsNameParts(p);
    const contactLine = links.map(([lab, val, href]) => href ? A(val, href, '#374151') : esc(val)).join(' &nbsp;|&nbsp; ');
    let header = '';
    if (side) {
        header = `<div style="margin-bottom:4px"><div style="font-size:${compact ? 30 : 34}px;font-weight:300;letter-spacing:.01em;color:#1f2937;line-height:1.1">${esc(nm.first)}</div><div style="font-size:${compact ? 30 : 34}px;font-weight:800;color:${a};line-height:1.15">${esc(nm.last)}</div><div style="font-size:${fs}px;letter-spacing:.1em;text-transform:uppercase;color:#4b5563;margin-top:8px">${esc([CVS.headline, CVS.availability].filter(Boolean).join(' | '))}</div></div>`;
    } else {
        const img = photo ? `<img src="${photo.square}" width="${tpl === 'bars' ? 104 : 96}" height="${tpl === 'bars' ? 104 : 96}" alt="" style="display:block;width:${tpl === 'bars' ? 104 : 96}px;height:${tpl === 'bars' ? 104 : 96}px;${tpl === 'minimal' ? 'border-radius:50%;' : ''}object-fit:cover">` : '';
        header = `<table style="width:100%;border-collapse:collapse;${tpl === 'minimal' ? `border-bottom:2px solid ${a};` : ''}margin-bottom:2px"><tr><td style="vertical-align:middle;padding-bottom:${tpl === 'minimal' ? 12 : 4}px">
            <div style="font-size:${compact ? 25 : 29}px;font-weight:800;color:#111827;letter-spacing:-.01em;line-height:1.15">${esc(p.fullName || p.name)}</div>
            <div style="font-size:${fs + 1}px;letter-spacing:.1em;text-transform:uppercase;color:${tpl === 'minimal' ? a : '#374151'};margin-top:5px">${esc([CVS.headline, CVS.availability].filter(Boolean).join(' | '))}</div>
            <div style="font-size:${fs - 1}px;margin-top:8px;line-height:1.7">${contactLine}</div></td>
            ${img ? `<td style="width:${(tpl === 'bars' ? 104 : 96) + 16}px;text-align:right;vertical-align:middle">${img}</td>` : ''}</tr></table>`;
    }

    // ---------- sidebar ----------
    let sideHTML = '';
    if (side) {
        const SH = t => `<div style="font-size:${fs}px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;border-bottom:1px solid rgba(255,255,255,.35);padding-bottom:4px;margin:20px 0 9px;color:#fff">${t}</div>`;
        const bandStyle = `position:absolute;left:0;top:0;bottom:0;width:250px;background:${a}`;
        sideHTML = `<div data-side="1" data-band="${bandStyle}" style="${bandStyle};color:#fff;padding:38px 24px;box-sizing:border-box;font-size:${fs}px;line-height:1.5">
            ${photo ? `<div style="text-align:center;margin-bottom:6px"><img src="${photo.circle}" width="150" height="150" alt="" style="width:150px;height:150px"></div>` : ''}
            ${SH('Contact')}
            ${links.map(([lab, val, href]) => `<div style="margin-bottom:7px"><div style="font-size:${fs - 3}px;letter-spacing:.12em;text-transform:uppercase;color:#c3c9d6">${lab}</div>${href ? A(val, href, '#ffffff', 'word-break:break-all') : `<span style="color:#fff">${esc(val)}</span>`}</div>`).join('')}
            ${CVS.sec.languages && langs.length ? SH('Languages') + langs.map(l => `<div style="margin-bottom:6px;color:#fff"><b>${esc(l.name)}</b>${l.level ? `<div style="color:#c3c9d6;font-size:${fs - 1}px">${esc(l.level)}</div>` : ''}</div>`).join('') : ''}
            ${CVS.sec.soft && soft.length ? SH('Soft Skills') + soft.map(s => `<div style="margin-bottom:3px;color:#fff">&#8226; ${s}</div>`).join('') : ''}
        </div>`;
    }

    const body = [...(side ? [header] : [header]), ...blocks.summary, ...blocks.skills, ...blocks.experience, ...blocks.projects, ...blocks.education, ...blocks.activities, ...blocks.soft, ...blocks.languages, ...blocks.references];
    const pad = side ? `${compact ? 36 : 44}px 40px 36px 290px` : `${compact ? 28 : 36}px 44px`;
    return `<div class="cv-doc" style="width:794px;box-sizing:border-box;${side ? 'position:relative;' : ''}padding:${pad};background:#fff;color:#1f2937;font-family:${fam};font-size:${fs}px;line-height:1.5;text-align:left">${sideHTML}${body.join('')}</div>`;
}

// ---------- modal construction ----------
function cvsEnsureDom() {
    if (document.getElementById('cvs-overlay')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
    <div id="cvs-overlay"><div id="cvs-box" role="dialog" aria-label="CV Studio">
        <div class="cvs-head"><span class="modal-title">✨ CV Studio</span>
            <div class="cvs-head-right"><span class="cvs-hint">Tip: click inside the preview to edit text directly</span><button class="modal-close" onclick="closeCvModal()" aria-label="Close">✕</button></div></div>
        <div class="cvs-body">
            <div class="cvs-controls" id="cvs-controls"></div>
            <div class="cvs-preview"><div id="cvs-paper-wrap"><div id="cvs-paper" contenteditable="true" spellcheck="false"></div></div></div>
        </div>
        <div class="cvs-foot">
            <button class="btn btn-primary btn-sm" id="cvs-dl-pdf" onclick="cvsDownloadPDF()">⬇ Download PDF</button>
            <button class="btn btn-outline btn-sm" onclick="cvsDownloadDoc()">📝 Word</button>
            <button class="btn btn-ghost btn-sm" onclick="cvsPrint()">🖨 Print</button>
            <span id="cvs-status" class="cvs-status"></span>
        </div>
    </div></div>
    <div id="cve-overlay"><div id="cve-box" role="dialog" aria-label="CV Data Editor">
        <div class="cvs-head"><span class="modal-title">🛠️ CV Data Editor <span class="admin-tag">ADMIN</span></span>
            <button class="modal-close" onclick="closeCvEditor()" aria-label="Close">✕</button></div>
        <div class="cve-body" id="cve-body"></div>
        <div class="cvs-foot">
            <button class="btn btn-primary btn-sm" onclick="cveSave()">💾 Save & Apply</button>
            <button class="btn btn-outline btn-sm" onclick="cveExport()">⬆ Export JSON</button>
            <label class="btn btn-outline btn-sm" style="cursor:pointer">⬇ Import JSON<input type="file" accept="application/json" hidden onchange="cveImport(this)"></label>
            <button class="btn btn-ghost btn-sm" onclick="cveReset()">↺ Reset to defaults</button>
            <span class="cvs-status">Saved in this browser · export to keep a backup</span>
        </div>
    </div></div>`;
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    document.getElementById('cvs-overlay').addEventListener('click', e => { if (e.target.id === 'cvs-overlay') closeCvModal(); });
    document.getElementById('cvs-paper').addEventListener('focusout', () => setTimeout(() => { if (!document.getElementById('cvs-paper').contains(document.activeElement)) cvsRenderFromHTML(cvsCurrentHTML()); }, 50));
    document.getElementById('cve-overlay').addEventListener('click', e => { if (e.target.id === 'cve-overlay') closeCvEditor(); });
    window.addEventListener('resize', cvsFit);
    window.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        if (document.getElementById('cve-overlay').classList.contains('open')) closeCvEditor();
        else if (document.getElementById('cvs-overlay').classList.contains('open')) closeCvModal();
    });
}

function openCvModal() {
    cvsEnsureDom();
    CVS = cvsDefaultState();
    if (!CVS_PHOTO) cvsLoadPhoto().then(ph => { CVS_PHOTO = ph; if (CVS) { CVS.photo = ph; cvsRenderPreview(); } });
    const pre = document.getElementById('cvs-overlay');
    pre.classList.add('open'); document.body.classList.add('modal-open');
    cvsRenderControls(); cvsRenderPreview();
    document.getElementById('cvs-status').textContent = '';
}
function closeCvModal() {
    document.getElementById('cvs-overlay')?.classList.remove('open');
    if (!document.getElementById('cve-overlay')?.classList.contains('open')) document.body.classList.remove('modal-open');
}

function cvsFit() {
    const wrap = document.getElementById('cvs-paper-wrap'); const holder = wrap?.parentElement;
    if (!wrap || !holder) return;
    wrap.style.zoom = Math.min(1, (holder.clientWidth - 24) / 794);
}
function cvsRenderFromHTML(html) {
    const paper = document.getElementById('cvs-paper'); if (!paper) return;
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-12000px;top:0;width:794px';
    document.body.appendChild(host);
    const pages = cvsPaginate(html, host);
    host.remove();
    paper.innerHTML = '';
    pages.forEach(pg => paper.appendChild(pg));
    cvsFit();
}
function cvsRenderPreview() { cvsRenderFromHTML(cvsBuildHTML()); }

function cvsSet(key, val, rerenderControls) { CVS[key] = val; if (rerenderControls) cvsRenderControls(); cvsRenderPreview(); }
function cvsToggle(setName, val, on) { on ? CVS[setName].add(val) : CVS[setName].delete(val); cvsRenderPreview(); }
function cvsSec(k, on) { CVS.sec[k] = on; if (k === 'references') CVS.refMode = on ? (CVS.refMode === 'off' ? 'request' : CVS.refMode) : 'off'; cvsRenderPreview(); }
function cvsApplyRole(role) {
    role = (role ?? document.getElementById('cvs-role')?.value ?? '').trim();
    if (!role) { showToast('⚠️ Enter or pick a target role first', 'warning'); return; }
    cvsTailor(role); cvsRenderControls(); cvsRenderPreview();
    showToast(`🎯 CV tailored for “${esc(role)}”`, 'success');
}
function cvsResetAll() { CVS = cvsDefaultState(); cvsRenderControls(); cvsRenderPreview(); }

function cvsRenderControls() {
    const d = MASTER_CV_DATA, el = document.getElementById('cvs-controls'); if (!el) return;
    const chk = (checked, onchange, label) => `<label class="cvs-check"><input type="checkbox" ${checked ? 'checked' : ''} onchange="${onchange}"> <span>${label}</span></label>`;
    const byId = Object.fromEntries((d.projects || []).map(x => [x.id, x]));
    el.innerHTML = `
    <div class="cvs-block"><h4>Target role</h4>
        <div class="cvs-chips">${CVS_ROLE_CHIPS.map(([l, r]) => `<button type="button" class="cv-chip ${CVS.role === r ? 'selected' : ''}" onclick="cvsApplyRole('${r.replace(/'/g, "\\'")}')">${l}</button>`).join('')}</div>
        <div class="cvs-row"><input id="cvs-role" class="cvs-input" type="text" value="${esc(CVS.role)}" placeholder="…or type any role, e.g. Junior Software Engineer" onkeydown="if(event.key==='Enter'){event.preventDefault();cvsApplyRole();}">
        <button class="btn btn-primary btn-sm" onclick="cvsApplyRole()">Tailor</button></div>
        <p class="cvs-note">Tailoring re-orders skills and picks the most relevant projects. You can still toggle anything below.</p></div>
    <div class="cvs-block"><h4>Layout</h4>
        <div class="cvs-seg">${[['ats', 'ATS'], ['sidebar', 'Sidebar'], ['bars', 'Executive'], ['minimal', 'Minimal']].map(([t, l]) => `<button type="button" class="${CVS.template === t ? 'on' : ''}" onclick="cvsSet('template','${t}',true)">${l}</button>`).join('')}</div>
        <div class="cvs-seg">${['normal', 'compact'].map(t => `<button type="button" class="${CVS.size === t ? 'on' : ''}" onclick="cvsSet('size','${t}',true)">${t[0].toUpperCase() + t.slice(1)} spacing</button>`).join('')}</div>
        <div class="cvs-swatches">${CVS_ACCENTS.map(c => `<button type="button" class="cvs-swatch ${CVS.accent === c ? 'on' : ''}" style="background:${c}" aria-label="Colour ${c}" onclick="cvsSet('accent','${c}',true)"></button>`).join('')}<input type="color" value="${CVS.accent}" oninput="cvsSet('accent',this.value)" title="Custom colour"></div></div>
    <div class="cvs-block"><h4>Sections</h4><div class="cvs-grid2">
        ${[['photo', 'Photo'], ['summary', 'Summary'], ['skills', 'Skills'], ['experience', 'Experience'], ['projects', 'Projects'], ['education', 'Education'], ['activities', 'Activities'], ['soft', 'Soft skills'], ['languages', 'Languages'], ['references', 'References']].map(([k, l]) => chk(CVS.sec[k], `cvsSec('${k}',this.checked)`, l)).join('')}</div></div>
    <div class="cvs-block"><h4>Headline &amp; summary</h4>
        <input class="cvs-input" type="text" value="${esc(CVS.headline)}" oninput="cvsSet('headline',this.value)">
        <textarea class="cvs-input" rows="5" oninput="cvsSet('summary',this.value)">${esc(CVS.summary)}</textarea></div>
    <div class="cvs-block"><h4>Projects</h4>${CVS.projOrder.filter(id => byId[id]).map(id => chk(CVS.proj.has(id), `cvsToggle('proj',${JSON.stringify(id)},this.checked)`, esc(byId[id].name))).join('')}</div>
    <div class="cvs-block"><h4>Skill groups</h4>${CVS.catOrder.map(c => chk(CVS.cats.has(c), `cvsToggle('cats',${esc(JSON.stringify(c))},this.checked)`, esc(c))).join('')}</div>
    <div class="cvs-block"><h4>Experience</h4>${(d.experience || []).map((e, i) => chk(CVS.exp.has(i), `cvsToggle('exp',${i},this.checked)`, `${esc(e.role)} <small>(${esc(e.organization)})</small>`)).join('') || '<p class="cvs-note">None</p>'}</div>
    <div class="cvs-block"><h4>Activities</h4>${(d.activities || []).map((e, i) => chk(CVS.acts.has(i), `cvsToggle('acts',${i},this.checked)`, `${esc(e.role)} <small>(${esc(e.organization)})</small>`)).join('') || '<p class="cvs-note">None</p>'}</div>
    <div class="cvs-block"><h4>Education</h4>${(d.education || []).map((e, i) => chk(CVS.edu.has(i), `cvsToggle('edu',${i},this.checked)`, esc(e.degree))).join('')}</div>
    <div class="cvs-block cvs-actions">
        <button class="btn btn-ghost btn-sm" onclick="cvsResetAll()">Reset customisation</button>
        ${adminAuthenticated ? `<button class="btn btn-outline btn-sm" onclick="openCvEditor()">Edit CV data (admin)</button>` : `<p class="cvs-note">Admin mode unlocks the CV data editor.</p>`}
    </div>`;
}

// ---------- export ----------
// The preview is split into A4 pages; this puts the (possibly hand-edited) pages back into a single flowing document.
function cvsCurrentHTML() {
    const pages = [...document.querySelectorAll('#cvs-paper > .cv-doc')];
    if (!pages.length) return cvsBuildHTML();
    const root = pages[0].cloneNode(false);
    root.style.height = ''; root.style.overflow = ''; root.style.marginBottom = '';
    pages.forEach((pg, i) => [...pg.children].forEach(ch => {
        if (ch.hasAttribute('data-band') && !ch.hasAttribute('data-side')) return;
        if (ch.hasAttribute('data-side') && i > 0) return;
        root.appendChild(ch.cloneNode(true));
    }));
    return root.outerHTML;
}
function cvsFileBase() {
    const p = MASTER_CV_DATA.personal || {};
    return `CV_${(p.name || 'Somidu').replace(/\s+/g, '_')}${CVS?.role ? '_' + CVS.role.replace(/[^a-z0-9]+/gi, '_') : ''}`;
}
function cvsStatus(msg) { const s = document.getElementById('cvs-status'); if (s) s.textContent = msg; }

// Splits the CV into real A4 pages (no block is ever cut in half). The sidebar colour band repeats on every page.
const CVS_PAGE_W = 794, CVS_PAGE_H = 1123;
function cvsPaginate(html, host) {
    const probe = document.createElement('div'); probe.innerHTML = html;
    const doc = probe.firstElementChild;
    const mount = document.createElement('div'); mount.style.cssText = 'position:absolute;left:0;top:0;width:' + CVS_PAGE_W + 'px;visibility:hidden';
    mount.appendChild(doc.cloneNode(true)); host.appendChild(mount);
    const measured = mount.firstElementChild;
    const cs = getComputedStyle(measured);
    const avail = CVS_PAGE_H - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 4;
    const sideEl = measured.querySelector(':scope > [data-side]');
    const sideHTML = sideEl ? sideEl.outerHTML : '';
    const bandStyle = sideEl ? sideEl.getAttribute('data-band') : '';
    const kids = [...measured.children].filter(k => !k.hasAttribute('data-side')).map(k => {
        const st = getComputedStyle(k);
        return { html: k.outerHTML, h: k.offsetHeight + parseFloat(st.marginTop) + parseFloat(st.marginBottom), isHead: k.tagName === 'H2', mt: parseFloat(st.marginTop) };
    });
    mount.remove();
    const pages = []; let cur = [], used = 0;
    kids.forEach((k, i) => {
        const next = kids[i + 1];
        const need = k.h + (k.isHead && next ? Math.min(next.h, 60) : 0); // keep a heading with its first lines
        if (cur.length && used + need > avail) { pages.push(cur); cur = []; used = 0; }
        if (!cur.length && k.isHead) used -= k.mt;
        cur.push(k); used += k.h;
    });
    if (cur.length) pages.push(cur);
    if (!pages.length) pages.push([]);
    const proto = doc.cloneNode(false);
    return pages.map((list, pi) => {
        const pg = proto.cloneNode(false);
        pg.style.height = CVS_PAGE_H + 'px'; pg.style.overflow = 'hidden'; pg.style.width = CVS_PAGE_W + 'px'; pg.style.marginBottom = '18px';
        const lead = pi === 0 ? sideHTML : (bandStyle ? `<div data-band="${bandStyle}" style="${bandStyle}"></div>` : '');
        pg.innerHTML = lead + list.map((k, i) => i === 0 && k.isHead ? k.html.replace('<h2 style="', '<h2 style="margin-top:0;') : k.html).join('');
        return pg;
    });
}

async function cvsDownloadPDF() {
    if (typeof html2canvas === 'undefined' || !window.jspdf) { showToast('PDF engine could not load (offline?). Use Print and Save as PDF.', 'warning'); return; }
    const btn = document.getElementById('cvs-dl-pdf'); const label = btn.innerHTML;
    btn.disabled = true; btn.textContent = 'Creating PDF…';
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;top:0;left:-12000px;width:' + CVS_PAGE_W + 'px;background:#fff;z-index:-1';
    document.body.appendChild(host);
    try {
        if (document.fonts?.ready) await document.fonts.ready;
        const pages = cvsPaginate(cvsCurrentHTML(), host);
        pages.forEach(p => { p.style.marginBottom = '0'; host.appendChild(p); });
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
        for (let i = 0; i < pages.length; i++) {
            let target = pages[i], capW = CVS_PAGE_W, capH = CVS_PAGE_H;
            if (target.hasAttribute('data-onepage')) {
                capW = parseInt(target.getAttribute('data-fitw'), 10) || CVS_PAGE_W;
                capH = Math.round(capW * (CVS_PAGE_H / CVS_PAGE_W));
                const inner = target.firstElementChild;
                inner.style.transform = ''; inner.style.width = capW + 'px'; inner.style.minHeight = capH + 'px';
                host.style.width = capW + 'px';
                target.style.width = capW + 'px'; target.style.height = capH + 'px';
                target = inner;
            }
            const canvas = await html2canvas(target, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false, scrollX: 0, scrollY: 0, x: 0, y: 0, width: capW, height: capH, windowWidth: capW });
            if (i) pdf.addPage('a4', 'portrait');
            pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297);
            // make links clickable in the PDF
            const pr0 = target.getBoundingClientRect(), k = 210 / capW;
            target.querySelectorAll('a[href]').forEach(a => { const r = a.getBoundingClientRect(); if (r.width) pdf.link((r.left - pr0.left) * k, (r.top - pr0.top) * k, r.width * k, r.height * k, { url: a.href }); });
        }
        pdf.save(cvsFileBase() + '.pdf');
        showToast('CV downloaded (' + pages.length + (pages.length > 1 ? ' pages)' : ' page)'), 'success'); cvsStatus('PDF saved');
    } catch (err) {
        console.error(err); showToast('PDF failed — try Print instead', 'warning');
    } finally { host.remove(); btn.disabled = false; btn.innerHTML = label; }
}

// Word: the sidebar layout becomes a real two-column table (Word ignores absolute positioning).
function cvsWordBody() {
    const tmp = document.createElement('div'); tmp.innerHTML = cvsCurrentHTML();
    const root = tmp.firstElementChild;
    const side = root.querySelector(':scope > [data-side]');
    if (!side) return root.outerHTML;
    const a = CVS.accent, fam = "Arial,'Segoe UI',sans-serif";
    const inner = side.innerHTML; side.remove();
    return `<table width="794" cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:794px;font-family:${fam}"><tr>
        <td width="250" valign="top" bgcolor="${a}" style="width:250px;background:${a};color:#ffffff;padding:34px 22px;vertical-align:top;font-family:${fam};font-size:12px">${inner}</td>
        <td valign="top" style="padding:40px 36px;vertical-align:top;font-family:${fam};font-size:12px;color:#1f2937">${root.innerHTML}</td></tr></table>`;
}
// Packs HTML + images into a single-file web archive (.doc) so Word shows the photo and keeps links clickable.
function cvsToMHT(html) {
    const imgs = [];
    html = html.replace(/src="(data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+))"/g, (m, full, type, b64) => {
        let i = imgs.findIndex(x => x.b64 === b64);
        if (i < 0) { imgs.push({ type, b64 }); i = imgs.length - 1; }
        return `src="file:///cv-img-${i}.${type === 'jpeg' ? 'jpg' : 'png'}"`;
    });
    const B = '----=_NextPart_CV' + Date.now(), wrap = s => s.replace(/.{1,76}/g, '$&\r\n');
    let out = `MIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="${B}"; type="text/html"\r\n\r\n`;
    out += `--${B}\r\nContent-Type: text/html; charset="utf-8"\r\nContent-Transfer-Encoding: base64\r\nContent-Location: file:///cv.htm\r\n\r\n${wrap(b64utf8(html))}\r\n`;
    imgs.forEach((im, i) => { out += `--${B}\r\nContent-Type: image/${im.type}\r\nContent-Transfer-Encoding: base64\r\nContent-Location: file:///cv-img-${i}.${im.type === 'jpeg' ? 'jpg' : 'png'}\r\n\r\n${wrap(im.b64)}\r\n`; });
    return out + `--${B}--`;
}
function cvsDownloadDoc() {
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>CV</title><style>@page{size:A4;margin:0}body{margin:0}</style></head><body>${cvsWordBody()}</body></html>`;
    const url = URL.createObjectURL(new Blob([cvsToMHT(html)], { type: 'application/msword' }));
    const a = document.createElement('a'); a.href = url; a.download = cvsFileBase() + '.doc'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast('Word document downloaded', 'success');
}
function cvsPrint() {
    const w = window.open('', '_blank'); if (!w) { showToast('Pop-up blocked — allow pop-ups to print', 'warning'); return; }
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-12000px;top:0;width:794px'; document.body.appendChild(host);
    const pages = cvsPaginate(cvsCurrentHTML(), host); host.remove();
    pages.forEach(p => p.style.marginBottom = '0');
    w.document.write(`<html><head><title>${esc(cvsFileBase())}</title><style>@page{size:A4;margin:0}html,body{margin:0}.cv-doc{margin:0;page-break-after:always;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${pages.map(p => p.outerHTML).join('')}</body></html>`);
    w.document.close(); w.focus(); setTimeout(() => w.print(), 600);
}

// ============================================================
// CV DATA EDITOR (admin)
// ============================================================
let CVE = null;

function openCvEditor() {
    if (!adminAuthenticated) { showToast('🔐 Admin login required', 'warning'); return; }
    cvsEnsureDom();
    const d = cloneData(MASTER_CV_DATA);
    CVE = {
        personal: Object.assign({ name: '', fullName: '', headline: '', email: '', phone: '', location: '', portfolio: '', linkedin: '', github: '', facebook: '' }, d.personal || {}),
        summary: d.summary || '',
        skills: Object.entries(d.skills || {}).map(([cat, l]) => ({ cat, items: l.join(', ') })),
        experience: (d.experience || []).map(e => ({ role: '', organization: '', period: '', details: '', ...e })),
        projects: (d.projects || []).map(p => ({ id: p.id, name: p.name || '', category: p.category || '', description: p.description || '', tech: (p.technologies || []).join(', '), github: p.github || '', live: p.live || '', youtubeUrl: p.youtubeUrl || '', orient: p.orient || 'auto', userAdded: !!p.userAdded })),
        education: (d.education || []).map(e => ({ institution: '', degree: '', period: '', details: '', ...e })),
        activities: (d.activities || []).map(e => ({ role: '', organization: '', period: '', details: '', ...e })),
        references: (d.references || []).map(e => ({ name: '', position: '', department: '', organization: '', phone: '', email: '', web: '', ...e })),
        softSkills: (d.softSkills || []).join(', '),
        mainStack: (d.mainStack || []).join(', '),
        languages: (d.languages || []).map(l => l.name + (l.level ? ' | ' + l.level : '')).join('\n'),
    };
    document.getElementById('cve-overlay').classList.add('open'); document.body.classList.add('modal-open');
    cveRender();
}
function closeCvEditor() {
    document.getElementById('cve-overlay')?.classList.remove('open');
    if (!document.getElementById('cvs-overlay')?.classList.contains('open')) document.body.classList.remove('modal-open');
}

const CVE_FIELDS = {
    experience: [['role', 'Role / Title'], ['organization', 'Organisation'], ['period', 'Period'], ['details', 'Details', true]],
    projects: [['name', 'Name'], ['category', 'Category'], ['description', 'Description', true], ['tech', 'Technologies (comma separated)'], ['github', 'GitHub URL'], ['live', 'Live demo URL'], ['youtubeUrl', 'Video link (YouTube / Google Drive / TikTok / MP4)'], ['orient', 'Video orientation: auto, landscape, portrait or square']],
    education: [['degree', 'Degree / Qualification'], ['institution', 'Institution'], ['period', 'Period'], ['details', 'Details', true]],
    references: [['name', 'Name'], ['position', 'Position'], ['department', 'Department / Faculty'], ['organization', 'Organisation / Address'], ['phone', 'Phone(s)'], ['email', 'Email'], ['web', 'Website']],
    activities: [['role', 'Role'], ['organization', 'Organisation'], ['period', 'Period (optional)'], ['details', 'Details', true]],
};
const CVE_TITLES = { experience: e => e.role || 'New experience', projects: p => p.name || 'New project', education: e => e.degree || 'New qualification', activities: e => e.role || 'New activity', references: e => e.name || 'New reference' };

function cveInput(label, value, onInput, textarea) {
    const v = esc(value);
    return `<label class="cve-field"><span>${label}</span>${textarea ? `<textarea rows="3" oninput="${onInput}">${v}</textarea>` : `<input type="text" value="${v}" oninput="${onInput}">`}</label>`;
}
function cveList(sec) {
    return `<div class="cve-section"><div class="cve-sec-head"><h3>${{ experience: '💼 Work experience', projects: '🚀 Projects', education: '🎓 Education', activities: '🌟 Leadership & activities', references: '📇 References' }[sec]} <small>(${CVE[sec].length})</small></h3>
        <button class="btn btn-outline btn-sm" onclick="cveAdd('${sec}')">+ Add</button></div>
        ${CVE[sec].map((it, i) => `<details class="cve-item"><summary><span>${esc(CVE_TITLES[sec](it))}</span>
            <span class="cve-item-actions"><button type="button" title="Move up" onclick="event.preventDefault();cveMove('${sec}',${i},-1)">↑</button><button type="button" title="Move down" onclick="event.preventDefault();cveMove('${sec}',${i},1)">↓</button><button type="button" title="Delete" onclick="event.preventDefault();cveDel('${sec}',${i})">🗑</button></span></summary>
            <div class="cve-grid">${CVE_FIELDS[sec].map(([f, l, ta]) => cveInput(l, it[f], `cveSetI('${sec}',${i},'${f}',this.value)`, ta)).join('')}</div></details>`).join('')}
    </div>`;
}
function cveRender() {
    const P = CVE.personal;
    const pf = [['name', 'Display name'], ['fullName', 'Full name (CV)'], ['headline', 'Headline / title'], ['email', 'Email'], ['phone', 'Phone'], ['location', 'Location'], ['portfolio', 'Portfolio'], ['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['facebook', 'Facebook']];
    document.getElementById('cve-body').innerHTML = `
    <div class="cve-section"><h3>👤 Personal</h3><div class="cve-grid">${pf.map(([f, l]) => cveInput(l, P[f], `CVE.personal['${f}']=this.value`)).join('')}</div></div>
    <div class="cve-section"><h3>📝 Professional summary</h3>${cveInput('Summary', CVE.summary, 'CVE.summary=this.value', true)}</div>
    <div class="cve-section"><div class="cve-sec-head"><h3>⚡ Skills <small>(group name + comma separated skills)</small></h3><button class="btn btn-outline btn-sm" onclick="cveAddSkill()">+ Add group</button></div>
        ${CVE.skills.map((s, i) => `<div class="cve-skill-row"><input type="text" value="${esc(s.cat)}" placeholder="Group name" oninput="CVE.skills[${i}].cat=this.value"><input type="text" value="${esc(s.items)}" placeholder="Skill 1, Skill 2, …" oninput="CVE.skills[${i}].items=this.value"><button type="button" onclick="cveMove('skills',${i},-1)">↑</button><button type="button" onclick="cveMove('skills',${i},1)">↓</button><button type="button" onclick="cveDel('skills',${i})">🗑</button></div>`).join('')}</div>
    <div class="cve-section"><h3>⭐ Main tech stack <small>(comma separated, names exactly as in Skills — used by the CV's "Main stack" option)</small></h3>${cveInput('Main stack', CVE.mainStack, 'CVE.mainStack=this.value', true)}</div>
    <div class="cve-section"><h3>🤝 Soft skills <small>(comma separated)</small></h3>${cveInput('Soft skills', CVE.softSkills, 'CVE.softSkills=this.value', true)}</div>
    <div class="cve-section"><h3>🗣️ Languages <small>(one per line: Language | Level)</small></h3>${cveInput('Languages', CVE.languages, 'CVE.languages=this.value', true)}</div>
    ${cveList('experience')}${cveList('activities')}${cveList('references')}${cveList('projects')}${cveList('education')}`;
}
function cveSetI(sec, i, f, v) { CVE[sec][i][f] = v; const s = document.querySelectorAll(`#cve-body details`); /* title refreshes on re-render */ }
function cveAdd(sec) {
    const blank = { experience: { role: '', organization: '', period: '', details: '' }, projects: { id: Date.now(), name: '', category: '', description: '', tech: '', github: 'https://github.com/somidud', live: '#', youtubeUrl: '', orient: 'auto', userAdded: true }, education: { institution: '', degree: '', period: '', details: '' }, activities: { role: '', organization: '', period: '', details: '' }, references: { name: '', position: '', department: '', organization: '', phone: '', email: '', web: '' } }[sec];
    CVE[sec].push(blank); cveRender();
    const items = document.querySelectorAll('#cve-body details'); items[items.length - 1]?.setAttribute('open', '');
}
function cveAddSkill() { CVE.skills.push({ cat: '', items: '' }); cveRender(); }
function cveDel(sec, i) { if (!confirm('Remove this entry?')) return; CVE[sec].splice(i, 1); cveRender(); }
function cveMove(sec, i, dir) { const a = CVE[sec], j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; cveRender(); }

function cveCollect() {
    const skills = {};
    CVE.skills.forEach(s => { const c = s.cat.trim(); const l = s.items.split(',').map(x => x.trim()).filter(Boolean); if (c && l.length) skills[c] = l; });
    return {
        pinned: MASTER_CV_DATA.pinned, profile: MASTER_CV_DATA.profile,
        personal: { ...CVE.personal },
        summary: CVE.summary.trim(),
        skills,
        experience: CVE.experience.filter(e => e.role.trim() || e.organization.trim()),
        projects: CVE.projects.filter(p => p.name.trim()).map(p => ({ id: p.id, name: p.name.trim(), category: p.category.trim(), description: p.description.trim(), technologies: p.tech.split(',').map(x => x.trim()).filter(Boolean), github: p.github.trim() || 'https://github.com/somidud', live: p.live.trim() || '#', youtubeUrl: p.youtubeUrl.trim(), orient: (p.orient || 'auto').trim().toLowerCase(), userAdded: !!p.userAdded })),
        education: CVE.education.filter(e => e.degree.trim() || e.institution.trim()),
        activities: CVE.activities.filter(e => e.role.trim() || e.organization.trim()),
        references: CVE.references.filter(e => e.name.trim()),
        softSkills: CVE.softSkills.split(',').map(x => x.trim()).filter(Boolean),
        mainStack: CVE.mainStack.split(',').map(x => x.trim()).filter(Boolean),
        languages: CVE.languages.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [name, level] = l.split('|').map(x => x.trim()); return { name, level: level || '' }; }),
    };
}
function cveSave() {
    const data = cveCollect();
    if (!data.personal.name.trim()) { showToast('⚠️ Display name is required', 'warning'); return; }
    MASTER_CV_DATA = data; saveCVOverride(); refreshSiteFromCV();
    // keep user-added projects persisted for the legacy store
    saveUserProjects();
    closeCvEditor();
    if (document.getElementById('cvs-overlay')?.classList.contains('open')) { CVS = cvsDefaultState(); cvsRenderControls(); cvsRenderPreview(); }
    showToast('✅ Saved on this device — click ☁️ Publish to show it on all devices', 'success');
}
function cveExport() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(cveCollect(), null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'master_cv_data.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function cveImport(input) {
    const f = input.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
        try {
            const d = JSON.parse(r.result);
            if (!d.personal || !d.skills) throw new Error('Not a CV data file');
            MASTER_CV_DATA = d; saveCVOverride(); refreshSiteFromCV(); openCvEditor();
            showToast('⬇ Imported & applied', 'success');
        } catch (e) { showToast('⚠️ Invalid JSON file', 'warning'); }
        input.value = '';
    };
    r.readAsText(f);
}
function cveReset() {
    if (!confirm('Discard all your edits and restore the original CV data?')) return;
    localStorage.removeItem(CV_STORE_KEY); localStorage.removeItem('userProjects'); localStorage.removeItem('pinnedProjects');
    location.reload();
}

// Admin toolbar button + "Edit CV" on the about section appear in admin mode via CSS (body.admin-mode)


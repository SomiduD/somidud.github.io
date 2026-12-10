'use strict';
// ============================================================
// ATS MODE — plain, single-column, real-text CV + job-description tailoring
//  • PDF is generated as real text (not an image) so ATS parsers can read it
//  • DOCX is generated natively (headings, bullets, real hyperlinks)
//  • Paste a job description → keywords are extracted, your CV is re-ordered/trimmed
//    using ONLY facts already in your data, and a match score is shown.
// ============================================================

const ATS_GROUPS = {
    'javascript': ['javascript', 'js', 'ecmascript', 'es6'], 'typescript': ['typescript', 'ts'], 'react': ['react', 'reactjs', 'react.js'],
    'next.js': ['next.js', 'nextjs', 'next js'], 'node.js': ['node.js', 'nodejs', 'node js'], 'express': ['express.js', 'expressjs'],
    'mongodb': ['mongodb', 'mongo', 'mongoose'], 'sql server': ['sql server', 'mssql', 'ssms', 'sqlserver', 't-sql'], 'sql': ['sql'],
    'sqlite': ['sqlite', 'sqlite3'], 'mysql': ['mysql'], 'postgresql': ['postgresql', 'postgres'], 'firebase': ['firebase', 'firestore'], 'redis': ['redis'],
    'python': ['python'], 'java': ['java'], 'c#': ['c#', 'csharp'], 'c++': ['c++', 'cpp'], 'php': ['php'], 'dart': ['dart'], 'html': ['html', 'html5'], 'css': ['css', 'css3'],
    'tailwind': ['tailwind', 'tailwindcss'], 'flutter': ['flutter'], 'docker': ['docker', 'containerization', 'containerisation', 'containers'],
    'ci/cd': ['ci/cd', 'cicd', 'continuous integration', 'continuous delivery', 'github actions'], 'git': ['git', 'github', 'gitlab', 'version control'],
    'playwright': ['playwright'], 'selenium': ['selenium'], 'jest': ['jest'], 'vitest': ['vitest'],
    'testing': ['testing', 'unit testing', 'unit tests', 'test automation', 'automated testing', 'qa'],
    'api': ['api', 'apis', 'rest', 'restful', 'rest api', 'rest apis'], 'websocket': ['websocket', 'websockets', 'socket.io', 'socketio', 'real-time', 'realtime'],
    'jwt': ['jwt', 'json web token', 'authentication'], 'machine learning': ['machine learning', 'ml'], 'predictive analytics': ['predictive analytics', 'predictive modeling'],
    'ai': ['ai', 'artificial intelligence', 'generative ai', 'genai', 'llm', 'llms', 'large language model', 'large language models'], 'gemini': ['gemini'],
    'mcp': ['mcp', 'model context protocol'], 'nlp': ['nlp', 'natural language processing'], 'esp32': ['esp32'], 'iot': ['iot', 'internet of things'],
    'embedded': ['embedded', 'firmware'], 'arduino': ['arduino'], 'raspberry pi': ['raspberry pi'], 'sensors': ['sensor', 'sensors'],
    'ui/ux': ['ui/ux', 'ui', 'ux', 'user experience', 'user interface'], 'figma': ['figma'], 'data annotation': ['data annotation', 'annotation', 'labeling', 'labelling', 'data labeling', 'data curation'],
    'web scraping': ['web scraping', 'scraping', 'crawler', 'crawling'], 'automation': ['automation', 'rpa'], 'agile': ['agile', 'scrum', 'kanban'],
    'linux': ['linux'], 'aws': ['aws', 'amazon web services'], 'azure': ['azure'], 'gcp': ['gcp', 'google cloud'], 'kubernetes': ['kubernetes', 'k8s'], 'graphql': ['graphql'],
    'angular': ['angular'], 'vue': ['vue', 'vue.js', 'vuejs'], 'django': ['django'], 'flask': ['flask'], 'spring': ['spring', 'spring boot'], 'laravel': ['laravel'], '.net': ['.net', 'dotnet', 'asp.net'],
    'power bi': ['power bi'], 'excel': ['excel'], 'tableau': ['tableau'], 'jira': ['jira'], 'photoshop': ['photoshop'], 'illustrator': ['illustrator'], 'canva': ['canva'], 'seo': ['seo'],
    'oop': ['oop', 'object-oriented', 'object oriented'], 'database design': ['database design', 'schema design', 'relational schema', 'normalization', 'normalisation', 'database'],
    'microservices': ['microservices'], 'mobile': ['mobile', 'android', 'ios'],
    'communication': ['communication', 'communicator'], 'leadership': ['leadership', 'leader', 'team lead'], 'teamwork': ['teamwork', 'team player', 'collaboration', 'collaborative'],
    'problem solving': ['problem solving', 'problem-solving'], 'time management': ['time management'], 'adaptability': ['adaptability', 'adaptable'], 'creativity': ['creativity', 'creative'],
    'attention to detail': ['attention to detail', 'detail-oriented', 'detail oriented'], 'social media': ['social media'], 'content creation': ['content creation', 'content']
};
const ATS_SOFT = new Set(['communication', 'leadership', 'teamwork', 'problem solving', 'time management', 'adaptability', 'creativity', 'attention to detail']);
const ATS_STOP = new Set(('about above after also and any are been being both but can candidate company could does each etc experience experienced for from good great have help high including into join looking must need new not nice our out over own part plus preferred required requirements responsibilities responsible role should skills strong such team that the their them then there these they this those through time use using want well what when where which while will with within work working would you your years year knowledge ability understanding opportunity position job description benefits apply based across ensure including excellent equal employer environment passion passionate join day drive provide support develop developing development build building create creating deliver delivering manage managing business customers customer product products solutions solution people technical technology technologies tools tool related relevant degree bachelor master computer science field similar like etc more most other others various multiple within without least able developer junior senior engineer stack full lead').split(/\s+/));

const escRe = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
const ATS_DICT = Object.entries(ATS_GROUPS).map(([canon, aliases]) => ({
    canon, aliases,
    re: new RegExp('(^|[^a-z0-9+#])(' + [...aliases].sort((a, b) => b.length - a.length).map(escRe).join('|') + ')(?=$|[^a-z0-9+#])', 'gi')
}));
const ATS_ALIAS_SET = new Set(Object.values(ATS_GROUPS).flat());

// text -> { counts: Map(canon -> n), surface: Map(canon -> first spelling used in the text) }
function atsFindTerms(text) {
    const counts = new Map(), surface = new Map(), t = String(text || '');
    ATS_DICT.forEach(({ canon, re }) => {
        re.lastIndex = 0; let m, n = 0;
        while ((m = re.exec(t))) { n++; if (!surface.has(canon)) surface.set(canon, m[2]); if (m.index === re.lastIndex) re.lastIndex++; }
        if (n) counts.set(canon, n);
    });
    return { counts, surface };
}

function atsAnalyzeJD(role, jd) {
    const full = (role ? role + '\n' : '') + jd;
    const f = atsFindTerms(full), r = atsFindTerms(role || '');
    const terms = new Map();
    f.counts.forEach((n, c) => terms.set(c, Math.min(3, n) + (r.counts.has(c) ? 2 : 0)));
    const freq = {};
    (full.toLowerCase().match(/[a-z][a-z+#.\-]{4,}/g) || []).forEach(w => { w = w.replace(/[.\-]+$/, ''); if (w.length > 4 && !ATS_STOP.has(w) && !ATS_ALIAS_SET.has(w)) freq[w] = (freq[w] || 0) + 1; });
    const others = Object.entries(freq).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([w]) => w);
    return { role, raw: jd, terms, surface: f.surface, others };
}

function atsScoreText(text) {
    if (!CVS.jd) return 0;
    const f = atsFindTerms(text).counts; let s = 0;
    CVS.jd.terms.forEach((w, c) => { if (f.has(c)) s += w; });
    return s;
}
const atsScoreAny = text => CVS.jd ? atsScoreText(text) : cvsScore(text, CVS.keywords || []);
const atsSentences = t => String(t || '').split(/(?<=[.!?])\s+(?=[A-Z])/).map(s => s.trim()).filter(Boolean);

function atsSkillLabel(s) {
    if (!CVS.jd) return s;
    const { counts } = atsFindTerms(s);
    for (const c of counts.keys()) {
        const surf = CVS.jd.surface.get(c);
        if (surf && !s.toLowerCase().includes(surf.toLowerCase()) && surf.length > 2) return `${s} (${surf})`;
    }
    return s;
}

// ---------- tailoring ----------
function atsTailor(role, jd) {
    const d = MASTER_CV_DATA, an = atsAnalyzeJD(role, jd);
    CVS.jd = an; CVS.jdText = jd; CVS.role = role; CVS.template = 'ats';
    CVS.keywords = [...an.terms.keys()];
    // projects: relevant first, max 4 (min 2)
    const ps = (d.projects || []).map((p, i) => ({ id: p.id, i, s: atsScoreText([p.name, p.category, p.description, (p.technologies || []).join(' ')].join(' ')) }));
    ps.sort((a, b) => b.s - a.s || a.i - b.i);
    CVS.projOrder = ps.map(x => x.id);
    let pick = ps.filter(x => x.s > 0).slice(0, 4); if (pick.length < 2) pick = ps.slice(0, 2);
    CVS.proj = new Set(pick.map(x => x.id));
    // skill groups: keep only groups that matter
    const cats = Object.entries(d.skills || {}).map(([c, l], i) => ({ c, i, s: atsScoreText(c + ' ' + l.join(' ')) }));
    cats.sort((a, b) => b.s - a.s || a.i - b.i);
    CVS.catOrder = cats.map(x => x.c);
    const keep = cats.filter(x => x.s > 0); CVS.cats = new Set((keep.length ? keep : cats).map(x => x.c));
    // soft skills: JD-mentioned first, max 6
    const soft = d.softSkills || [];
    const sc = soft.map((s, i) => ({ s, i, m: [...atsFindTerms(s).counts.keys()].some(c => an.terms.has(c)) }));
    sc.sort((a, b) => (b.m - a.m) || a.i - b.i);
    CVS.softList = sc.slice(0, 6).map(x => x.s);
    // education: drop school-level entries; activities only when relevant
    CVS.edu = new Set((d.education || []).map((e, i) => /scholarship|ordinary level/i.test(e.degree) ? -1 : i).filter(i => i >= 0));
    const wantsPeople = [...ATS_SOFT].some(c => an.terms.has(c)) || an.terms.has('social media') || an.terms.has('content creation');
    CVS.acts = new Set((d.activities || []).map((a, i) => (wantsPeople || atsScoreText([a.role, a.organization, a.details].join(' ')) > 0) ? i : -1).filter(i => i >= 0));
    CVS.exp = new Set((d.experience || []).map((_, i) => i));
    // summary built only from real data (never emit generic placeholder role titles)
    const cleanRole = atsCleanRole(role);
    CVS.role = cleanRole;
    const skillNames = Object.values(d.skills || {}).flat();
    const matchedSkills = skillNames.filter(s => atsScoreText(s) > 0).slice(0, 8);
    CVS.summary = (cleanRole ? `Targeting a ${cleanRole} role. ` : '') + (d.summary || '') + (matchedSkills.length ? ` Core strengths: ${matchedSkills.join(', ')}.` : '');
}

const ATS_BAD_ROLE = /^(job\s+description|about\s+(the\s+)?(job|role|us|company)|overview|role\s+overview|position\s+(summary|overview|description)|job\s+(summary|overview|details|posting)|summary|description|responsibilities|key\s+responsibilities|requirements|qualifications|who\s+we\s+are|what\s+you.?ll\s+do|we\s+are\s+hiring|introduction|company\s+overview|details|benefits|how\s+to\s+apply)$/i;
function atsCleanRole(r) {
    const s = String(r || '').replace(/^(job title|position|role)\s*[:\-]\s*/i, '').replace(/[|:–—-]+$/, '').trim();
    if (!s || s.length < 3 || s.length > 65 || ATS_BAD_ROLE.test(s) || /^https?:/i.test(s)) return '';
    return s;
}
function atsGuessRole(jd) {
    const lines = String(jd || '').split('\n').map(s => s.trim()).filter(Boolean);
    for (const l of lines.slice(0, 8)) {
        const m = l.match(/^(?:job title|position|role)\s*[:\-]\s*(.+)$/i);
        if (m) { const r = atsCleanRole(m[1]); if (r) return r; }
    }
    const m2 = String(jd || '').match(/(?:looking for|seeking|hiring)\s+(?:a|an)\s+([A-Z][A-Za-z0-9\/+\- ]{3,55}?(?:Engineering Intern(?:ship)?|Software Intern(?:ship)?|Intern(?:ship)?|Developer|Engineer|Architect|Analyst|Designer|Specialist|Trainee|Associate))\b/);
    if (m2) { const r = atsCleanRole(m2[1]); if (r) return r; }
    for (const l of lines.slice(0, 5)) {
        const r = atsCleanRole(l);
        if (r && /\b(intern|internship|developer|engineer|architect|analyst|designer|specialist|programmer|trainee|associate|devops|qa|scientist)\b/i.test(r)) return r;
    }
    return '';
}

// ---------- model (the single source for preview, PDF and DOCX) ----------
function atsModel() {
    const d = MASTER_CV_DATA, p = d.personal || {}, sec = CVS.sec, m = [];
    const U = s => /^(https?:|mailto:|tel:)/i.test(s) ? s : 'https://' + s;
    m.push({ t: 'name', text: p.fullName || p.name || '' });
    const headLine = [CVS.headline, CVS.availability].filter(Boolean).join(' | ');
    if (headLine) m.push({ t: 'title', text: headLine });
    const ci = [];
    if (p.phone) ci.push({ text: p.phone, url: 'tel:' + p.phone.replace(/[^+\d]/g, '') });
    if (p.email) ci.push({ text: p.email, url: 'mailto:' + p.email });
    if (p.location) ci.push({ text: p.location });
    [p.linkedin, p.github, p.portfolio].forEach(u => u && ci.push({ text: u, url: U(u) }));
    m.push({ t: 'contact', items: ci });
    if (sec.summary && CVS.summary.trim()) m.push({ t: 'h', text: 'Professional Summary' }, { t: 'p', text: CVS.summary.trim() });
    if (sec.skills) {
        const rows = CVS.catOrder.filter(c => CVS.cats.has(c) && d.skills[c] && cvsSkillsFor(c).length).map(c => ({ t: 'skill', label: c, text: [...cvsSkillsFor(c)].sort((a, b) => atsScoreAny(b) - atsScoreAny(a)).map(atsSkillLabel).join(', ') }));
        if (rows.length) m.push({ t: 'h', text: 'Technical Skills' }, ...rows);
    }
    const jobs = (list, head, role, org) => {
        if (!list.length) return;
        m.push({ t: 'h', text: head });
        list.forEach(e => {
            m.push({ t: 'job', left: [e[role], e[org]].filter(Boolean).join(' | '), right: e.period || '' });
            atsSentences(e.details).forEach(s => m.push({ t: 'b', text: s }));
        });
    };
    if (sec.experience) jobs((d.experience || []).filter((_, i) => CVS.exp.has(i)), 'Work Experience', 'role', 'organization');
    if (sec.projects) {
        const byId = Object.fromEntries((d.projects || []).map(x => [x.id, x]));
        const it = CVS.projOrder.filter(id => CVS.proj.has(id) && byId[id]).map(id => typeof cvsProjectView === 'function' ? cvsProjectView(byId[id]) : byId[id]);
        if (it.length) {
            m.push({ t: 'h', text: 'Projects' });
            it.forEach(pr => {
                m.push({ t: 'job', left: pr.name, right: '' });
                if ((pr.technologies || []).length) m.push({ t: 'sub', text: 'Technologies: ' + pr.technologies.join(', ') });
                atsSentences(pr.description).forEach(s => m.push({ t: 'b', text: s }));
                const generic = 'https://github.com/somidud';
                const ln = [pr.github && pr.github !== generic && { text: 'GitHub: ' + pr.github, url: pr.github }, pr.live && pr.live !== '#' && { text: 'Live: ' + pr.live, url: pr.live }, pr.youtubeUrl && { text: 'Video: ' + pr.youtubeUrl, url: pr.youtubeUrl }].filter(Boolean);
                if (ln.length) m.push({ t: 'links', items: ln });
            });
        }
    }
    if (sec.education) {
        const it = (d.education || []).filter((_, i) => CVS.edu.has(i));
        if (it.length) { m.push({ t: 'h', text: 'Education' }); it.forEach(e => m.push({ t: 'job', left: [e.degree, e.institution].filter(Boolean).join(' | '), right: typeof cvsEduPeriod === 'function' ? cvsEduPeriod(e) : (e.period || '') })); }
    }
    if (sec.activities) jobs((d.activities || []).filter((_, i) => CVS.acts.has(i)), 'Leadership and Activities', 'role', 'organization');
    const soft = CVS.softList || d.softSkills || [];
    if (sec.soft && soft.length) m.push({ t: 'h', text: 'Soft Skills' }, { t: 'p', text: soft.join(', ') });
    if (sec.languages && (d.languages || []).length) m.push({ t: 'h', text: 'Languages' }, { t: 'p', text: d.languages.map(l => l.name + (l.level ? ' (' + l.level + ')' : '')).join(', ') });
    const rm = typeof cvsRefMode === 'function' ? cvsRefMode() : (sec.references ? 'full' : 'off');
    if (rm === 'request') {
        m.push({ t: 'h', text: 'References' }, { t: 'p', text: 'References available upon request.' });
    } else if (rm === 'full' && (d.references || []).length) {
        m.push({ t: 'h', text: 'References' });
        d.references.forEach(r => {
            m.push({ t: 'refname', text: r.name });
            [r.position, r.department, r.organization].filter(Boolean).forEach(x => m.push({ t: 'pl', text: x }));
            if (r.phone) m.push({ t: 'pl', text: r.phone });
            if (r.email) m.push({ t: 'pl', text: 'Email: ' + r.email, url: 'mailto:' + r.email });
            if (r.web) m.push({ t: 'pl', text: 'Web: ' + r.web, url: /^https?:/i.test(r.web) ? r.web : 'https://' + r.web });
        });
    }
    return m;
}
const atsModelText = m => m.map(x => [x.text, x.label, x.left, x.right, (x.items || []).map(i => i.text).join(' ')].filter(Boolean).join(' ')).join('\n');

// ---------- HTML preview of the model ----------
function atsHTML() {
    const m = atsModel(), s = CVS.size === 'compact' ? 11 : 12;
    const lnk = (it, color = '#000') => it.url ? `<a href="${esc(it.url)}" style="color:${color};text-decoration:none">${esc(it.text)}</a>` : esc(it.text);
    const out = m.map(x => {
        switch (x.t) {
            case 'name': return `<div style="font-size:24px;font-weight:700;color:#000;line-height:1.2">${esc(x.text)}</div>`;
            case 'title': return `<div style="font-size:${s + 1}px;color:#222;margin-top:2px">${esc(x.text)}</div>`;
            case 'contact': return `<div style="font-size:${s - 1}px;color:#222;margin-top:6px;line-height:1.6">${x.items.map(i => lnk(i)).join(' &nbsp;|&nbsp; ')}</div>`;
            case 'h': return `<h2 style="font-size:${s + .5}px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#000;border-bottom:1.5px solid #000;padding-bottom:2px;margin:${CVS.size === 'compact' ? 12 : 16}px 0 6px">${esc(x.text)}</h2>`;
            case 'p': return `<p style="margin:0 0 3px;color:#111">${esc(x.text)}</p>`;
            case 'skill': return `<div style="margin-bottom:2px;color:#111"><b>${esc(x.label)}:</b> ${esc(x.text)}</div>`;
            case 'job': return `<table style="width:100%;border-collapse:collapse;margin:6px 0 1px"><tr><td style="font-weight:700;color:#000">${esc(x.left)}</td><td style="text-align:right;white-space:nowrap;color:#222;padding-left:10px">${esc(x.right)}</td></tr></table>`;
            case 'sub': return `<div style="font-style:italic;color:#222;margin-bottom:1px">${esc(x.text)}</div>`;
            case 'b': return `<div style="padding-left:16px;text-indent:-11px;color:#111;margin-bottom:1px">&#8226; ${esc(x.text)}</div>`;
            case 'links': return `<div style="font-size:${s - 1}px;color:#222;margin-top:1px">${x.items.map(i => lnk(i)).join(' &nbsp;|&nbsp; ')}</div>`;
            case 'refname': return `<div style="font-weight:700;margin-top:6px;color:#000">${esc(x.text)}</div>`;
            case 'pl': return `<div style="color:#111;font-size:${s - 1}px">${lnk(x)}</div>`;
        }
        return '';
    });
    return `<div class="cv-doc" style="width:794px;box-sizing:border-box;padding:${CVS.size === 'compact' ? 34 : 42}px 50px;background:#fff;color:#000;font-family:Arial,Helvetica,sans-serif;font-size:${s}px;line-height:1.4;text-align:left">${out.join('')}</div>`;
}

// ---------- PDF (real text) ----------
function atsClean(s) {
    return String(s ?? '')
        .replace(/[\u2018\u2019\u2032]/g, "'")
        .replace(/[\u201C\u201D\u2033]/g, '"')
        .replace(/[\u2013\u2014\u2212]/g, '-')
        .replace(/\u2022/g, '-')
        .replace(/\u2026/g, '...')
        .replace(/[\u2192\u2794]/g, '->')
        .replace(/\u00A0/g, ' ')
        .replace(/[^\x20-\x7E]/g, '');
}
async function atsDownloadPDF() {
    if (!window.jspdf) { showToast('PDF engine could not load (offline?). Use Print and Save as PDF.', 'warning'); return; }
    const m = atsModel(), { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const compact = CVS.size === 'compact';
    const M = compact ? 13 : 17, W = 210 - 2 * M, BOT = 297 - (compact ? 12 : 15), PT = 0.3528; let y = M;
    const bodySz = compact ? 9.5 : 10;
    const lh = size => size * PT * (compact ? 1.24 : 1.3);
    const ensure = h => { if (y + h > BOT) { pdf.addPage(); y = M; } };
    const font = (size, b, i) => { pdf.setFont('helvetica', b ? (i ? 'bolditalic' : 'bold') : (i ? 'italic' : 'normal')); pdf.setFontSize(size); };
    const para = (text, { size = 10, b = false, i = false, indent = 0, gap = 0 } = {}) => {
        font(size, b, i);
        pdf.splitTextToSize(atsClean(text), W - indent).forEach(l => { ensure(lh(size)); pdf.text(l, M + indent, y + lh(size) * 0.78); y += lh(size); });
        y += gap;
    };
    const inline = (items, size = 9.5) => {
        font(size, false, false); const h = lh(size), sep = '  |  '; let x = M;
        items.forEach((it, idx) => {
            const txt = atsClean(it.text), w = pdf.getTextWidth(txt), sw = pdf.getTextWidth(sep);
            if (x > M && x + w > M + W) { x = M; y += h; }
            ensure(h);
            if (it.url) { pdf.setTextColor(5, 80, 160); pdf.textWithLink(txt, x, y + h * 0.78, { url: it.url }); pdf.setTextColor(0, 0, 0); } else pdf.text(txt, x, y + h * 0.78);
            x += w;
            if (idx < items.length - 1) { pdf.text(sep, x, y + h * 0.78); x += sw; }
        });
        y += h;
    };
    pdf.setTextColor(0, 0, 0); pdf.setDrawColor(0, 0, 0);
    m.forEach((x, k) => {
        switch (x.t) {
            case 'name': para(x.text, { size: compact ? 18 : 20, b: true, gap: 0.4 }); break;
            case 'title': para(x.text, { size: compact ? 10 : 11, gap: 0.8 }); break;
            case 'contact': inline(x.items, compact ? 9 : 9.5); y += 0.8; break;
            case 'h': ensure(14); y += compact ? 2.4 : 3.5; font(bodySz + 0.5, true); pdf.text(atsClean(x.text).toUpperCase(), M, y + lh(bodySz + 0.5) * 0.78); y += lh(bodySz + 0.5) + 0.2; pdf.setLineWidth(0.35); pdf.line(M, y, M + W, y); y += compact ? 1.3 : 1.8; break;
            case 'p': para(x.text, { size: bodySz, gap: compact ? 0.5 : 0.8 }); break;
            case 'skill': { font(bodySz, true); const lab = atsClean(x.label) + ': '; const lw = pdf.getTextWidth(lab); font(bodySz, false); const lines = pdf.splitTextToSize(atsClean(x.text), W - lw); lines.forEach((l, i) => { ensure(lh(bodySz)); if (i === 0) { font(bodySz, true); pdf.text(lab, M, y + lh(bodySz) * 0.78); font(bodySz, false); } pdf.text(l, M + lw, y + lh(bodySz) * 0.78); y += lh(bodySz); }); y += compact ? 0.35 : 0.6; break; }
            case 'job': { ensure(lh(bodySz) * 3); y += compact ? 1.1 : 1.6; font(bodySz, true); const rw = x.right ? pdf.getTextWidth(atsClean(x.right)) + 4 : 0; const lines = pdf.splitTextToSize(atsClean(x.left), W - rw); lines.forEach((l, i) => { ensure(lh(bodySz)); pdf.text(l, M, y + lh(bodySz) * 0.78); if (i === 0 && x.right) { font(bodySz, false); pdf.text(atsClean(x.right), M + W, y + lh(bodySz) * 0.78, { align: 'right' }); font(bodySz, true); } y += lh(bodySz); }); break; }
            case 'sub': para(x.text, { size: bodySz - 0.5, i: true }); break;
            case 'b': { font(bodySz, false); const lines = pdf.splitTextToSize(atsClean(x.text), W - 7); lines.forEach((l, i) => { ensure(lh(bodySz)); if (i === 0) pdf.text('-', M + 2, y + lh(bodySz) * 0.78); pdf.text(l, M + 6, y + lh(bodySz) * 0.78); y += lh(bodySz); }); y += compact ? 0.2 : 0.3; break; }
            case 'links': inline(x.items, 9); break;
            case 'refname': ensure(lh(10) * 3); y += 1.5; para(x.text, { b: true }); break;
            case 'pl': if (x.url) inline([x], 9.5); else para(x.text, { size: 9.5 }); break;
        }
    });
    const p = MASTER_CV_DATA.personal || {};
    pdf.setProperties({ title: `${p.fullName || p.name} - CV${CVS.role ? ' - ' + CVS.role : ''}`, subject: CVS.role || 'Curriculum Vitae', author: p.fullName || p.name || '', keywords: (CVS.keywords || []).join(', ') });
    pdf.save(cvsFileBase() + '_ATS.pdf');
    showToast('ATS-friendly PDF downloaded (selectable text)', 'success'); cvsStatus('ATS PDF saved');
}

// ---------- DOCX (native) ----------
async function atsDownloadDocx() {
    if (!window.JSZip) { showToast('Word engine could not load (offline?).', 'warning'); return; }
    const m = atsModel(), X = s => atsClean(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const links = []; const rid = url => { let i = links.indexOf(url); if (i < 0) { links.push(url); i = links.length - 1; } return 'rId' + (10 + i); };
    const run = (t, o = {}) => `<w:r><w:rPr>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.sz ? `<w:sz w:val="${o.sz}"/>` : ''}</w:rPr><w:t xml:space="preserve">${X(t)}</w:t></w:r>`;
    const hl = (t, url, sz) => `<w:hyperlink r:id="${rid(url)}" w:history="1"><w:r><w:rPr><w:rStyle w:val="Hyperlink"/>${sz ? `<w:sz w:val="${sz}"/>` : ''}</w:rPr><w:t xml:space="preserve">${X(t)}</w:t></w:r></w:hyperlink>`;
    const P = (runs, o = {}) => `<w:p><w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ''}${o.keep ? '<w:keepNext/>' : ''}${o.bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ''}${o.tab ? '<w:tabs><w:tab w:val="right" w:pos="9906"/></w:tabs>' : ''}<w:spacing w:before="${o.before || 0}" w:after="${o.after ?? 30}"/></w:pPr>${runs}</w:p>`;
    const items = its => its.map((i, k) => (k ? run('  |  ', { sz: 19 }) : '') + (i.url ? hl(i.text, i.url, 19) : run(i.text, { sz: 19 }))).join('');
    const body = m.map(x => {
        switch (x.t) {
            case 'name': return P(run(x.text), { style: 'Title', after: 20 });
            case 'title': return P(run(x.text, { sz: 22 }), { after: 40 });
            case 'contact': return P(items(x.items), { after: 60 });
            case 'h': return P(run(x.text), { style: 'Heading1' });
            case 'p': return P(run(x.text));
            case 'skill': return P(run(x.label + ': ', { b: true }) + run(x.text));
            case 'job': return P(run(x.left, { b: true }) + (x.right ? '<w:r><w:tab/></w:r>' + run(x.right) : ''), { tab: true, keep: true, before: 80, after: 10 });
            case 'sub': return P(run(x.text, { i: true, sz: 19 }), { keep: true, after: 10 });
            case 'b': return P(run(x.text), { bullet: true, after: 10 });
            case 'links': return P(items(x.items), { after: 20 });
            case 'refname': return P(run(x.text, { b: true }), { keep: true, before: 80, after: 0 });
            case 'pl': return P(x.url ? hl(x.text, x.url, 19) : run(x.text, { sz: 19 }), { after: 0 });
        }
        return '';
    }).join('');
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const z = new JSZip();
    z.file('[Content_Types].xml', head + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>');
    z.file('_rels/.rels', head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/_rels/document.xml.rels', head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>' + links.map((u, i) => `<Relationship Id="rId${10 + i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${X(u)}" TargetMode="External"/>`).join('') + '</Relationships>');
    z.file('word/document.xml', head + `<w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>`);
    z.file('word/styles.xml', head + `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="30" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:rPr><w:b/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="8" w:space="1" w:color="000000"/></w:pBdr><w:spacing w:before="220" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:caps/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0550A0"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`);
    z.file('word/numbering.xml', head + `<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="&#8226;"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="240"/></w:pPr><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`);
    const blob = await z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = cvsFileBase() + '_ATS.docx'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast('ATS-friendly Word (.docx) downloaded', 'success');
}

// ---------- analysis panel ----------
function atsRenderAnalysis() {
    const el = document.getElementById('cvs-analysis'); if (!el) return;
    if (!CVS.jd) { el.innerHTML = '<p class="cvs-note">Paste a job description and press <b>Tailor to this job</b> to see your ATS keyword match.</p>'; return; }
    const text = atsModelText(atsModel()), have = atsFindTerms(text).counts, low = text.toLowerCase();
    let tot = 0, got = 0; const ok = [], miss = [];
    CVS.jd.terms.forEach((w, c) => { tot += w; const label = CVS.jd.surface.get(c) || c; if (have.has(c)) { got += w; ok.push(label); } else miss.push(label); });
    CVS.jd.others.forEach(w => { tot += 1; if (low.includes(w)) { got += 1; ok.push(w); } else miss.push(w); });
    const pct = tot ? Math.round(100 * got / tot) : 0;
    const col = pct >= 70 ? '#16a34a' : pct >= 45 ? '#d97706' : '#dc2626';
    const chips = (l, cls) => l.map(k => `<span class="cvs-kw ${cls}">${esc(k)}</span>`).join('') || '<span class="cvs-note">none</span>';
    el.innerHTML = `<div class="cvs-score"><div class="cvs-score-n" style="color:${col}">${pct}%</div><div><b>ATS keyword match</b><div class="cvs-note">${got}/${tot} weighted keywords from the job post appear in this CV</div></div></div>
        <div class="cvs-note" style="margin:.5rem 0 .2rem"><b>Matched</b></div><div class="cvs-kws">${chips(ok, 'ok')}</div>
        <div class="cvs-note" style="margin:.6rem 0 .2rem"><b>Not in your CV</b> — add only if it is true for you (Admin → Edit CV Data)</div><div class="cvs-kws">${chips(miss, 'miss')}</div>`;
}

// ---------- wire into CV Studio ----------
(function wire() {
    const _state = cvsDefaultState;
    cvsDefaultState = function () { const s = _state(); s.template = 'ats'; s.sec.references = true; s.jd = null; s.jdText = ''; s.softList = null; return s; };
    const _build = cvsBuildHTML;
    cvsBuildHTML = function () { return CVS.template === 'ats' ? atsHTML() : _build(); };
    const _prev = cvsRenderPreview;
    cvsRenderPreview = function () {
        const paper = document.getElementById('cvs-paper'); if (paper) paper.contentEditable = CVS.template === 'ats' ? 'false' : 'true';
        _prev(); atsRenderAnalysis();
    };
    const _ctl = cvsRenderControls;
    cvsRenderControls = function () {
        _ctl();
        const el = document.getElementById('cvs-controls'); if (!el) return;
        const first = el.querySelector('.cvs-block');
        const html = `<div class="cvs-block"><h4>Job description (ATS tailoring)</h4>
            <textarea id="cvs-jd" class="cvs-input" rows="6" placeholder="Paste the job description here…" oninput="CVS.jdText=this.value">${esc(CVS.jdText || '')}</textarea>
            <button class="btn btn-primary btn-sm" onclick="cvsApplyRole()">Tailor to this job</button>
            <div id="cvs-analysis" style="margin-top:.7rem"></div></div>
            <div class="cvs-block"><p class="cvs-note"><b>ATS layout</b> = one column, no photo, real selectable text, standard headings. The other layouts are visual designs that most ATS read poorly — use them for email or print.</p></div>`;
        first?.insertAdjacentHTML('afterend', html);
        atsRenderAnalysis();
    };
    const _apply = cvsApplyRole;
    cvsApplyRole = function (role) {
        const jd = (document.getElementById('cvs-jd')?.value ?? CVS.jdText ?? '').trim();
        role = (role ?? document.getElementById('cvs-role')?.value ?? '').trim();
        if (jd.length >= 30) {
            if (!role) role = atsGuessRole(jd);
            atsTailor(role, jd); cvsRenderControls(); cvsRenderPreview();
            showToast('CV tailored to the job description', 'success');
        } else { CVS.jd = null; _apply(role); }
    };
    const _pdf = cvsDownloadPDF; cvsDownloadPDF = function () { return CVS.template === 'ats' ? atsDownloadPDF() : _pdf(); };
    const _doc = cvsDownloadDoc; cvsDownloadDoc = function () { return CVS.template === 'ats' ? atsDownloadDocx() : _doc(); };
})();

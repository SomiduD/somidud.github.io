'use strict';
// ============================================================
// TWO-COLUMN CV TEMPLATE ("duo") — modelled on the Enhancv-style sample
// Header with name / blue subtitle / icon contact line / initials badge,
// left column: Summary, Experience, Projects, Activities
// right column: Education, Skills (boxed chips), Soft skills, Languages, References
// Each column paginates independently, so nothing is ever cut in half.
// ============================================================
const DUO_BLUE = '#0a7fe0';

function cvsSkillsFor(c) {
    const all = (MASTER_CV_DATA.skills || {})[c] || [];
    if (CVS.stack !== 'main') return all;
    const main = new Set((MASTER_CV_DATA.mainStack || []).map(s => s.toLowerCase().trim()));
    if (!main.size) return all;
    return all.filter(s => main.has(s.toLowerCase().trim()) || (CVS.jd && typeof atsScoreText === 'function' && atsScoreText(s) > 0));
}

function cvsSetTemplate(t) {
    CVS.template = t;
    if (t === 'duo' && CVS.accent === CVS_ACCENTS[0]) CVS.accent = DUO_BLUE;
    if (t !== 'duo' && CVS.accent === DUO_BLUE) CVS.accent = CVS_ACCENTS[0];
    cvsRenderControls(); cvsRenderPreview();
}
function cvsSetStack(v) { CVS.stack = v; cvsRenderControls(); cvsRenderPreview(); }

const DUO_ICONS = {
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 6L2 7"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'
};
const duoIcon = (n, color, size = 11) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:4px">${DUO_ICONS[n]}</svg>`;

function duoHTML() {
    const d = MASTER_CV_DATA, p = d.personal || {}, a = CVS.accent, compact = CVS.size === 'compact';
    const fs = compact ? 10.5 : 11.5, gap = compact ? 12 : 16;
    const U = s => /^(https?:|mailto:|tel:)/i.test(s) ? s : 'https://' + s;
    const L = (txt, href) => href ? `<a href="${esc(href)}" style="color:#111;text-decoration:none">${esc(txt)}</a>` : esc(txt);
    const H = t => `<h2 style="font-size:${fs + 1.5}px;font-weight:800;letter-spacing:.02em;text-transform:uppercase;color:#000;border-bottom:1.6px solid #000;padding-bottom:3px;margin:${gap}px 0 7px">${t}</h2>`;
    const date = s => s ? `<div style="color:#6b7280;font-size:${fs - 1}px;margin:1px 0 3px">${duoIcon('cal', '#6b7280', 10)}${esc(s)}</div>` : '';
    const bullets = t => atsSentences(t).map(x => `<div style="padding-left:12px;text-indent:-9px;color:#222;margin-bottom:1px">&#8226; ${esc(x)}</div>`).join('');
    const chip = s => `<span style="display:inline-block;border:1px solid #cfd4dc;border-radius:3px;padding:3px 9px;margin:0 6px 6px 0;font-size:${fs - 0.5}px;color:#111;background:#fff">${esc(s)}</span>`;
    const photo = CVS.sec.photo && CVS.photo ? CVS.photo : null;
    const toks = (p.fullName || p.name || '').split(/\s+/).filter(Boolean);
    const initials = ((toks[0] || '')[0] || '') + ((toks[toks.length - 1] || '')[0] || '');
    const badge = photo
        ? `<img src="${photo.circle}" width="80" height="80" alt="" style="width:80px;height:80px;display:block">`
        : `<div style="width:80px;height:80px;border-radius:50%;background:${a};color:#fff;font-size:28px;font-weight:600;line-height:80px;text-align:center">${esc(initials.toUpperCase())}</div>`;
    const contact = [
        p.phone && duoIcon('phone', a) + L(p.phone, 'tel:' + p.phone.replace(/[^+\d]/g, '')), p.email && duoIcon('mail', a) + L(p.email, 'mailto:' + p.email),
        p.portfolio && duoIcon('link', a) + L(p.portfolio, U(p.portfolio)), p.linkedin && duoIcon('link', a) + L(p.linkedin, U(p.linkedin)),
        p.github && duoIcon('link', a) + L(p.github, U(p.github)), p.location && duoIcon('pin', a) + esc(p.location)
    ].filter(Boolean);
    const header = `<table style="width:100%;border-collapse:collapse;margin-bottom:6px"><tr><td style="vertical-align:middle">
        <div style="font-size:${compact ? 24 : 27}px;font-weight:800;color:#000;text-transform:uppercase;letter-spacing:.01em;line-height:1.15">${esc(p.fullName || p.name)}</div>
        <div style="font-size:${fs + 2}px;font-weight:700;color:${a};margin-top:4px">${esc(CVS.headline)}</div>
        <div style="font-size:${fs - 1}px;margin-top:8px;line-height:1.9;color:#111">${contact.join(' &nbsp;&nbsp; ')}</div></td>
        <td style="width:96px;text-align:right;vertical-align:middle">${badge}</td></tr></table>`;

    const left = [], right = [];
    if (CVS.sec.summary && CVS.summary.trim()) left.push(H('Summary'), `<p style="margin:0;color:#222">${esc(CVS.summary)}</p>`);
    if (CVS.sec.experience) {
        const it = (d.experience || []).filter((_, i) => CVS.exp.has(i));
        if (it.length) left.push(H('Experience'), ...it.map(e => `<div style="margin-bottom:10px;page-break-inside:avoid"><div style="font-weight:700;font-size:${fs + 1}px;color:#000">${esc(e.role)}</div><div style="color:${a};font-weight:700">${esc(e.organization)}</div>${date(e.period)}${bullets(e.details)}</div>`));
    }
    if (CVS.sec.projects) {
        const byId = Object.fromEntries((d.projects || []).map(x => [x.id, x]));
        const it = CVS.projOrder.filter(id => CVS.proj.has(id) && byId[id]).map(id => byId[id]);
        if (it.length) left.push(H('Projects'), ...it.map(pr => `<div style="margin-bottom:9px;page-break-inside:avoid"><div style="font-weight:700;font-size:${fs + 1}px;color:#000">${esc(pr.name)}</div><div style="color:#333">${esc(pr.description)}</div>${cvsProjLinks(pr, fs, a)}</div>`));
    }
    if (CVS.sec.activities) {
        const it = (d.activities || []).filter((_, i) => CVS.acts.has(i));
        if (it.length) left.push(H('Leadership &amp; Activities'), ...it.map(e => `<div style="margin-bottom:9px;page-break-inside:avoid"><div style="font-weight:700;font-size:${fs + 1}px;color:#000">${esc(e.role)}</div><div style="color:${a};font-weight:700">${esc(e.organization)}</div>${date(e.period)}${bullets(e.details)}</div>`));
    }
    if (CVS.sec.education) {
        const it = (d.education || []).filter((_, i) => CVS.edu.has(i));
        if (it.length) right.push(H('Education'), ...it.map(e => `<div style="margin-bottom:9px;page-break-inside:avoid"><div style="font-weight:700;font-size:${fs + 1}px;color:#000">${esc(e.degree)}</div><div style="color:${a};font-weight:700">${esc(e.institution)}</div>${date(e.period)}</div>`));
    }
    if (CVS.sec.skills) {
        const rows = CVS.catOrder.filter(c => CVS.cats.has(c) && d.skills[c] && cvsSkillsFor(c).length).map(c => `<div style="margin-bottom:6px;page-break-inside:avoid"><div style="color:${a};font-weight:700;margin-bottom:4px">${esc(c)}</div>${[...cvsSkillsFor(c)].sort((x, y) => atsScoreAny(y) - atsScoreAny(x)).map(chip).join('')}</div>`);
        if (rows.length) right.push(H('Skills'), ...rows);
    }
    const soft = CVS.softList || d.softSkills || [];
    if (CVS.sec.soft && soft.length) right.push(H('Soft Skills'), `<div style="page-break-inside:avoid">${soft.map(chip).join('')}</div>`);
    if (CVS.sec.languages && (d.languages || []).length) right.push(H('Languages'), ...d.languages.map(l => `<div style="margin-bottom:3px;color:#222"><b style="color:#000">${esc(l.name)}</b>${l.level ? ' &#8212; ' + esc(l.level) : ''}</div>`));
    if (CVS.sec.references && (d.references || []).length) right.push(H('References'), ...d.references.map(r => `<div style="margin-bottom:8px;page-break-inside:avoid;color:#333;font-size:${fs - 0.5}px"><b style="color:#000">${esc(r.name)}</b><br>${[r.position, r.department, r.organization].filter(Boolean).map(esc).join('<br>')}${r.phone ? '<br>' + esc(r.phone) : ''}${r.email ? '<br><a href="mailto:' + esc(r.email) + '" style="color:' + a + ';text-decoration:none">' + esc(r.email) + '</a>' : ''}${r.web ? '<br>' + esc(r.web) : ''}</div>`));

    return `<div class="cv-doc" style="width:794px;box-sizing:border-box;padding:${compact ? 28 : 34}px 40px;background:#fff;color:#111;font-family:'Inter','Segoe UI',Arial,sans-serif;font-size:${fs}px;line-height:1.45;text-align:left">${header}<table data-duo-table="1" style="width:100%;table-layout:fixed;border-collapse:collapse"><tbody><tr><td data-col="L" style="width:57%;vertical-align:top;padding-right:20px">${left.join('')}</td><td data-col="R" style="width:43%;vertical-align:top;padding-left:2px">${right.join('')}</td></tr></tbody></table></div>`;
}

function duoPaginate(html, host) {
    const probe = document.createElement('div'); probe.innerHTML = html;
    const doc = probe.firstElementChild;
    const mount = document.createElement('div'); mount.style.cssText = 'position:absolute;left:0;top:0;width:' + CVS_PAGE_W + 'px;visibility:hidden';
    mount.appendChild(doc.cloneNode(true)); host.appendChild(mount);
    const m = mount.firstElementChild, cs = getComputedStyle(m);
    const avail = CVS_PAGE_H - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 4;
    const tbl = m.querySelector('[data-duo-table]');
    const hh = k => { const st = getComputedStyle(k); return k.offsetHeight + parseFloat(st.marginTop) + parseFloat(st.marginBottom); };
    const headEls = [...m.children].filter(k => k !== tbl);
    const headH = headEls.reduce((s, k) => s + hh(k), 0), headHTML = headEls.map(k => k.outerHTML).join('');
    const cols = ['L', 'R'].map(c => {
        const td = tbl.querySelector(`td[data-col="${c}"]`);
        return { style: td.getAttribute('style'), kids: [...td.children].map(k => ({ html: k.outerHTML, h: hh(k), isHead: k.tagName === 'H2', mt: parseFloat(getComputedStyle(k).marginTop) })) };
    });
    mount.remove();
    const fill = kids => {
        const pages = []; let cur = [], used = 0, limit = avail - headH - 4;
        kids.forEach((k, i) => {
            const next = kids[i + 1], need = k.h + (k.isHead && next ? Math.min(next.h, 60) : 0);
            if (cur.length && used + need > limit) { pages.push(cur); cur = []; used = 0; limit = avail; }
            if (!cur.length && k.isHead) used -= k.mt;
            cur.push(k); used += k.h;
        });
        if (cur.length) pages.push(cur);
        return pages;
    };
    const pl = fill(cols[0].kids), pr = fill(cols[1].kids), n = Math.max(pl.length, pr.length, 1);
    const proto = doc.cloneNode(false);
    const cell = (list = []) => list.map((k, i) => i === 0 && k.isHead ? k.html.replace('<h2 style="', '<h2 style="margin-top:0;') : k.html).join('');
    const pages = [];
    for (let i = 0; i < n; i++) {
        const pg = proto.cloneNode(false);
        pg.style.height = CVS_PAGE_H + 'px'; pg.style.overflow = 'hidden'; pg.style.width = CVS_PAGE_W + 'px'; pg.style.marginBottom = '18px';
        pg.innerHTML = (i === 0 ? headHTML : '') + `<table data-duo-table="1" style="width:100%;table-layout:fixed;border-collapse:collapse"><tbody><tr><td data-col="L" style="${cols[0].style}">${cell(pl[i])}</td><td data-col="R" style="${cols[1].style}">${cell(pr[i])}</td></tr></tbody></table>`;
        pages.push(pg);
    }
    return pages;
}

function duoFlatten() {
    const pages = [...document.querySelectorAll('#cvs-paper > .cv-doc')];
    const root = pages[0].cloneNode(false);
    root.style.height = ''; root.style.overflow = ''; root.style.marginBottom = '';
    [...pages[0].children].filter(k => !k.hasAttribute('data-duo-table')).forEach(k => root.appendChild(k.cloneNode(true)));
    const t = pages[0].querySelector('[data-duo-table]').cloneNode(true);
    const L = t.querySelector('td[data-col="L"]'), R = t.querySelector('td[data-col="R"]'); L.innerHTML = ''; R.innerHTML = '';
    pages.forEach(pg => {
        [...pg.querySelector('td[data-col="L"]').children].forEach(k => L.appendChild(k.cloneNode(true)));
        [...pg.querySelector('td[data-col="R"]').children].forEach(k => R.appendChild(k.cloneNode(true)));
    });
    root.appendChild(t);
    return root.outerHTML;
}

(function wireDuo() {
    const _build = cvsBuildHTML; cvsBuildHTML = function () { return CVS.template === 'duo' ? duoHTML() : _build(); };
    const _pag = cvsPaginate; cvsPaginate = function (html, host) { return html.includes('data-duo-table') ? duoPaginate(html, host) : _pag(html, host); };
    const _cur = cvsCurrentHTML;
    cvsCurrentHTML = function () {
        const first = document.querySelector('#cvs-paper > .cv-doc');
        return first && first.querySelector('[data-duo-table]') ? duoFlatten() : _cur();
    };
    const _state = cvsDefaultState; cvsDefaultState = function () { const s = _state(); s.stack = 'main'; return s; };
    const _ctl = cvsRenderControls;
    cvsRenderControls = function () {
        _ctl();
        const el = document.getElementById('cvs-controls'); if (!el) return;
        // template buttons -> route through cvsSetTemplate and add the new layout
        const seg = [...el.querySelectorAll('.cvs-seg')][0];
        if (seg) seg.innerHTML = [['ats', 'ATS'], ['duo', 'Two-column'], ['sidebar', 'Sidebar'], ['bars', 'Executive'], ['minimal', 'Minimal']].map(([t, l]) => `<button type="button" class="${CVS.template === t ? 'on' : ''}" onclick="cvsSetTemplate('${t}')">${l}</button>`).join('');
        // tech stack switch
        const blocks = [...el.querySelectorAll('.cvs-block')];
        const sk = blocks.find(b => b.querySelector('h4')?.textContent.trim() === 'Skill groups');
        const main = (MASTER_CV_DATA.mainStack || []).length;
        const html = `<div class="cvs-block"><h4>Tech stack</h4><div class="cvs-seg">
            <button type="button" class="${CVS.stack === 'main' ? 'on' : ''}" onclick="cvsSetStack('main')">Main stack${main ? ' (' + main + ')' : ''}</button>
            <button type="button" class="${CVS.stack === 'full' ? 'on' : ''}" onclick="cvsSetStack('full')">Full current stack</button></div>
            <p class="cvs-note">Main stack = your core technologies (edit the list in Admin → Edit CV Data). Full = every skill you have listed. With a job description, skills the job asks for are always included.</p></div>`;
        sk?.insertAdjacentHTML('beforebegin', html);
    };
})();


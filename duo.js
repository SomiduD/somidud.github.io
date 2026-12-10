'use strict';
// ============================================================
// TWO-COLUMN CV TEMPLATE ("duo")
// Clean typography built specifically for html2canvas PDF accuracy:
//  • Zero inline <svg> or data-URI icons (eliminates html2canvas baseline overlap)
//  • Separate divider <div> under headings (never collides with text)
//  • Clean non-wrapping contact items, generous line-height & column gutter
//  • True Single-Page Fit without CSS transform glitches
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
function cvsSetSizeMode(mode) {
    if (mode === 'onepage') {
        CVS.size = 'compact';
        CVS.onePage = true;
    } else {
        CVS.size = mode;
        CVS.onePage = false;
    }
    cvsRenderControls(); cvsRenderPreview();
}

function duoHTML() {
    const d = MASTER_CV_DATA, p = d.personal || {}, a = CVS.accent, compact = CVS.size === 'compact';
    const fs = compact ? 10.5 : 11.5, gap = compact ? 14 : 18;
    const U = s => /^(https?:|mailto:|tel:)/i.test(s) ? s : 'https://' + s;
    const L = (txt, href) => href ? `<a href="${esc(href)}" style="color:#111;text-decoration:none">${esc(txt)}</a>` : esc(txt);
    // Heading + separate rule <div> so html2canvas never draws the border through letters
    const H = t => `<div data-heading="1" style="margin:${gap}px 0 10px;page-break-after:avoid"><div style="font-size:${fs + 1.5}px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#000;line-height:1.35">${t}</div><div style="height:2px;background:#111;margin-top:4px"></div></div>`;
    const date = s => s ? `<div style="color:#555;font-size:${fs - 1}px;line-height:1.4;margin:3px 0 5px">${esc(s)}</div>` : '';
    const bullets = t => atsSentences(t).map(x => `<div style="padding-left:13px;text-indent:-9px;color:#222;line-height:1.42;margin-bottom:3px">&#8226; ${esc(x)}</div>`).join('');
    const chip = s => `<span style="display:inline-block;vertical-align:top;border:1px solid #cbd5e1;background:#f8fafc;border-radius:4px;padding:4px 8px;margin:0 5px 6px 0;font-size:${fs - 0.5}px;line-height:1.25;color:#111">${esc(s)}</span>`;
    const photo = CVS.sec.photo && CVS.photo ? CVS.photo : null;
    const toks = (p.fullName || p.name || '').split(/\s+/).filter(Boolean);
    const initials = ((toks[0] || '')[0] || '') + ((toks[toks.length - 1] || '')[0] || '');
    const badge = photo
        ? `<img src="${photo.circle}" width="76" height="76" alt="" style="width:76px;height:76px;display:block;margin-left:auto">`
        : `<div style="width:76px;height:76px;border-radius:50%;background:${a};color:#fff;font-size:26px;font-weight:700;line-height:76px;text-align:center;margin-left:auto">${esc(initials.toUpperCase())}</div>`;

    const cItem = (label, content) => `<span style="display:inline-block;white-space:nowrap;margin:0 14px 4px 0;line-height:1.4"><b style="color:${a};font-weight:700">${label}:</b> ${content}</span>`;
    const row1 = [
        p.phone && cItem('Phone', L(p.phone, 'tel:' + p.phone.replace(/[^+\d]/g, ''))),
        p.email && cItem('Email', L(p.email, 'mailto:' + p.email)),
        p.location && cItem('Location', esc(p.location))
    ].filter(Boolean);
    const row2 = [
        p.portfolio && cItem('Web', L(p.portfolio, U(p.portfolio))),
        p.github && cItem('GitHub', L(p.github, U(p.github))),
        p.linkedin && cItem('LinkedIn', L(p.linkedin, U(p.linkedin)))
    ].filter(Boolean);

    const header = `<table style="width:100%;border-collapse:collapse;margin-bottom:14px"><tr><td style="vertical-align:top;padding-right:16px">
        <div style="font-size:${compact ? 22 : 25}px;font-weight:800;color:#000;text-transform:uppercase;letter-spacing:.01em;line-height:1.2">${esc(p.fullName || p.name)}</div>
        <div style="font-size:${fs + 2}px;font-weight:700;color:${a};line-height:1.35;margin-top:4px">${esc([CVS.headline, CVS.availability].filter(Boolean).join(' | '))}</div>
        <div style="font-size:${fs - 1}px;margin-top:9px;color:#111">${row1.length ? `<div>${row1.join('')}</div>` : ''}${row2.length ? `<div style="margin-top:2px">${row2.join('')}</div>` : ''}</div></td>
        <td style="width:88px;text-align:right;vertical-align:top">${badge}</td></tr></table>`;

    const left = [], right = [];
    if (CVS.sec.summary && CVS.summary.trim()) left.push(H('Summary'), `<p style="margin:0 0 6px;color:#222;line-height:1.45">${esc(CVS.summary)}</p>`);
    if (CVS.sec.experience) {
        const it = (d.experience || []).filter((_, i) => CVS.exp.has(i));
        if (it.length) left.push(H('Experience'), ...it.map(e => `<div style="margin-bottom:12px;page-break-inside:avoid"><div style="font-weight:700;font-size:${fs + 1}px;color:#000;line-height:1.35">${esc(e.role)}</div><div style="color:${a};font-weight:700;line-height:1.35;margin-top:2px">${esc(e.organization)}</div>${date(e.period)}${bullets(e.details)}</div>`));
    }
    if (CVS.sec.projects) {
        const byId = Object.fromEntries((d.projects || []).map(x => [x.id, x]));
        const it = CVS.projOrder.filter(id => CVS.proj.has(id) && byId[id]).map(id => typeof cvsProjectView === 'function' ? cvsProjectView(byId[id]) : byId[id]);
        if (it.length) left.push(H('Projects'), ...it.map(pr => `<div style="margin-bottom:12px;page-break-inside:avoid"><div style="font-weight:700;font-size:${fs + 1}px;color:#000;line-height:1.35;margin-bottom:3px">${esc(pr.name)}</div><div style="color:#333;line-height:1.42">${esc(pr.description)}</div><div style="margin-top:4px">${cvsProjLinks(pr, fs, a)}</div></div>`));
    }
    if (CVS.sec.activities) {
        const it = (d.activities || []).filter((_, i) => CVS.acts.has(i));
        if (it.length) left.push(H('Leadership &amp; Activities'), ...it.map(e => `<div style="margin-bottom:12px;page-break-inside:avoid"><div style="font-weight:700;font-size:${fs + 1}px;color:#000;line-height:1.35">${esc(e.role)}</div><div style="color:${a};font-weight:700;line-height:1.35;margin-top:2px">${esc(e.organization)}</div>${date(e.period)}${bullets(e.details)}</div>`));
    }
    if (CVS.sec.education) {
        const it = (d.education || []).filter((_, i) => CVS.edu.has(i));
        if (it.length) right.push(H('Education'), ...it.map(e => `<div style="margin-bottom:11px;page-break-inside:avoid"><div style="font-weight:700;font-size:${fs + 1}px;color:#000;line-height:1.35">${esc(e.degree)}</div><div style="color:${a};font-weight:700;line-height:1.35;margin-top:2px">${esc(e.institution)}</div>${date(typeof cvsEduPeriod === 'function' ? cvsEduPeriod(e) : e.period)}</div>`));
    }
    if (CVS.sec.skills) {
        const rows = CVS.catOrder.filter(c => CVS.cats.has(c) && d.skills[c] && cvsSkillsFor(c).length).map(c => `<div style="margin-bottom:10px;page-break-inside:avoid"><div style="color:${a};font-weight:700;line-height:1.35;margin-bottom:6px">${esc(c)}</div><div>${[...cvsSkillsFor(c)].sort((x, y) => atsScoreAny(y) - atsScoreAny(x)).map(chip).join('')}</div></div>`);
        if (rows.length) right.push(H('Skills'), ...rows);
    }
    const soft = CVS.softList || d.softSkills || [];
    if (CVS.sec.soft && soft.length) right.push(H('Soft Skills'), `<div style="page-break-inside:avoid;margin-bottom:6px">${soft.map(chip).join('')}</div>`);
    if (CVS.sec.languages && (d.languages || []).length) right.push(H('Languages'), ...d.languages.map(l => `<div style="margin-bottom:4px;color:#222;line-height:1.42"><b style="color:#000">${esc(l.name)}</b>${l.level ? ' &#8212; ' + esc(l.level) : ''}</div>`));
    const _rm = typeof cvsRefMode === 'function' ? cvsRefMode() : (CVS.sec.references ? 'full' : 'off');
    if (_rm === 'request') right.push(H('References'), `<p style="margin:0;color:#333;line-height:1.42">References available upon request.</p>`);
    else if (_rm === 'full' && (d.references || []).length) right.push(H('References'), ...d.references.map(r => `<div style="margin-bottom:10px;page-break-inside:avoid;color:#333;font-size:${fs - 0.5}px;line-height:1.42"><b style="color:#000">${esc(r.name)}</b><br>${[r.position, r.department, r.organization].filter(Boolean).map(esc).join('<br>')}${r.phone ? '<br>' + esc(r.phone) : ''}${r.email ? '<br><a href="mailto:' + esc(r.email) + '" style="color:' + a + ';text-decoration:none">' + esc(r.email) + '</a>' : ''}${r.web ? '<br>' + esc(r.web) : ''}</div>`));

    return `<div class="cv-doc" style="width:794px;box-sizing:border-box;padding:${compact ? 28 : 34}px 38px;background:#fff;color:#111;font-family:Arial,'Segoe UI',Helvetica,sans-serif;font-size:${fs}px;line-height:1.42;text-align:left">${header}<table data-duo-table="1" style="width:100%;table-layout:fixed;border-collapse:collapse"><tbody><tr><td data-col="L" style="width:56%;vertical-align:top;padding-right:28px;overflow-wrap:break-word;word-break:break-word">${left.join('')}</td><td data-col="R" style="width:44%;vertical-align:top;padding-left:4px;overflow-wrap:break-word;word-break:break-word">${right.join('')}</td></tr></tbody></table></div>`;
}

// Fits an entire CV document neatly onto 1 A4 page (preview uses clean scale; PDF uses native width ratio with zero CSS transform)
function cvsFitSinglePage(html, host) {
    const probe = document.createElement('div'); probe.innerHTML = html;
    const doc = probe.firstElementChild;
    const mount = document.createElement('div'); mount.style.cssText = 'position:absolute;left:0;top:0;width:' + CVS_PAGE_W + 'px;visibility:hidden';
    mount.appendChild(doc.cloneNode(true)); host.appendChild(mount);
    let natH = mount.firstElementChild.scrollHeight;
    let w = CVS_PAGE_W, s = 1;
    if (natH > CVS_PAGE_H) {
        // Compute a wider A4-proportioned canvas width so text wraps cleanly and fits inside A4 aspect ratio (1 : 1.414)
        s = Math.max(0.62, Math.sqrt((CVS_PAGE_H - 12) / natH) * 0.96);
        w = Math.round(CVS_PAGE_W / s);
        mount.style.width = w + 'px';
        mount.firstElementChild.style.width = w + 'px';
        natH = mount.firstElementChild.scrollHeight;
        const targetH = Math.round(w * (CVS_PAGE_H / CVS_PAGE_W));
        if (natH > targetH) {
            w = Math.round(w * (natH / targetH) * 1.02);
            s = CVS_PAGE_W / w;
        }
    }
    mount.remove();
    const pg = document.createElement('div');
    pg.className = 'cv-doc';
    pg.setAttribute('data-onepage', '1');
    pg.setAttribute('data-fitw', String(w));
    pg.style.cssText = `width:${CVS_PAGE_W}px;height:${CVS_PAGE_H}px;overflow:hidden;background:#fff;position:relative;box-sizing:border-box;margin-bottom:18px`;
    const inner = doc.cloneNode(true);
    inner.style.width = w + 'px';
    if (w > CVS_PAGE_W) {
        const sc = CVS_PAGE_W / w;
        inner.style.transform = `scale(${sc})`;
        inner.style.transformOrigin = 'top left';
    }
    pg.appendChild(inner);
    return [pg];
}

function duoPaginate(html, host) {
    if (CVS && CVS.onePage) return cvsFitSinglePage(html, host);
    const probe = document.createElement('div'); probe.innerHTML = html;
    const doc = probe.firstElementChild;
    const mount = document.createElement('div'); mount.style.cssText = 'position:absolute;left:0;top:0;width:' + CVS_PAGE_W + 'px;visibility:hidden';
    mount.appendChild(doc.cloneNode(true)); host.appendChild(mount);
    const m = mount.firstElementChild, cs = getComputedStyle(m);
    const avail = CVS_PAGE_H - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 10;
    const tbl = m.querySelector('[data-duo-table]');
    const hh = k => { const st = getComputedStyle(k); return k.offsetHeight + parseFloat(st.marginTop) + parseFloat(st.marginBottom); };
    const headEls = [...m.children].filter(k => k !== tbl);
    const headH = headEls.reduce((s, k) => s + hh(k), 0), headHTML = headEls.map(k => k.outerHTML).join('');
    const cols = ['L', 'R'].map(c => {
        const td = tbl.querySelector(`td[data-col="${c}"]`);
        return { style: td.getAttribute('style'), kids: [...td.children].map(k => ({ html: k.outerHTML, h: hh(k), isHead: k.tagName === 'H2' || k.hasAttribute('data-heading'), mt: parseFloat(getComputedStyle(k).marginTop) })) };
    });
    mount.remove();
    const fill = kids => {
        const pages = []; let cur = [], used = 0, limit = avail - headH - 6;
        kids.forEach((k, i) => {
            const next = kids[i + 1], need = k.h + (k.isHead && next ? Math.min(next.h, 68) : 0);
            if (cur.length && used + need > limit) { pages.push(cur); cur = []; used = 0; limit = avail; }
            if (!cur.length && k.isHead) used -= k.mt;
            cur.push(k); used += k.h;
        });
        if (cur.length) pages.push(cur);
        return pages;
    };
    const pl = fill(cols[0].kids), pr = fill(cols[1].kids), n = Math.max(pl.length, pr.length, 1);
    const proto = doc.cloneNode(false);
    const cell = (list = []) => list.map((k, i) => i === 0 && k.isHead ? k.html.replace('margin:', 'margin-top:0;margin-left:0;margin-right:0;margin-bottom:10px;--m:') : k.html).join('');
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
    if (pages[0]?.hasAttribute('data-onepage')) {
        const inner = pages[0].firstElementChild.cloneNode(true);
        inner.style.transform = ''; inner.style.transformOrigin = ''; inner.style.width = '794px';
        return inner.outerHTML;
    }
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
    const _pag = cvsPaginate;
    cvsPaginate = function (html, host) {
        if (html.includes('data-duo-table')) return duoPaginate(html, host);
        if (CVS && CVS.onePage && CVS.template !== 'ats') return cvsFitSinglePage(html, host);
        return _pag(html, host);
    };
    const _cur = cvsCurrentHTML;
    cvsCurrentHTML = function () {
        const first = document.querySelector('#cvs-paper > .cv-doc');
        if (first && first.hasAttribute('data-onepage')) {
            const inner = first.firstElementChild.cloneNode(true);
            inner.style.transform = ''; inner.style.transformOrigin = ''; inner.style.width = '794px';
            return inner.outerHTML;
        }
        return first && first.querySelector('[data-duo-table]') ? duoFlatten() : _cur();
    };
    const _state = cvsDefaultState; cvsDefaultState = function () { const s = _state(); s.stack = 'main'; s.onePage = false; return s; };
    const _ctl = cvsRenderControls;
    cvsRenderControls = function () {
        _ctl();
        const el = document.getElementById('cvs-controls'); if (!el) return;
        const segs = [...el.querySelectorAll('.cvs-seg')];
        if (segs[0]) segs[0].innerHTML = [['ats', 'ATS'], ['duo', 'Two-column'], ['sidebar', 'Sidebar'], ['bars', 'Executive'], ['minimal', 'Minimal']].map(([t, l]) => `<button type="button" class="${CVS.template === t ? 'on' : ''}" onclick="cvsSetTemplate('${t}')">${l}</button>`).join('');
        if (segs[1]) segs[1].innerHTML = [['normal', 'Normal'], ['compact', 'Compact'], ['onepage', '1-Page Fit']].map(([m, l]) => {
            const on = m === 'onepage' ? !!CVS.onePage : (!CVS.onePage && CVS.size === m);
            return `<button type="button" class="${on ? 'on' : ''}" onclick="cvsSetSizeMode('${m}')">${l}</button>`;
        }).join('');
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

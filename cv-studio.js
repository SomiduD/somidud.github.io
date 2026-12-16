'use strict';
// ============================================================
// CV STUDIO UI & ADMIN CV DATA EDITOR (Rebuilt cleanly from scratch)
// Connects pure data engine (cv-engine.js) + native vector PDF (cv-pdf.js) +
// DOCX / Overleaf LaTeX / Preview / JSON exporters (cv-export.js)
// ============================================================

let CVS = null;
let CVS_MODEL = null;
let CVS_PHOTO = null;
let CVS_TAB = 'cv'; // 'cv' | 'cover' | 'ats' | 'latex' | 'json'
let CVS_MOB_PANE = 'controls'; // 'controls' | 'preview' on mobile screens <= 860px

function cvsLoadPhoto() {
    return new Promise(resolve => {
        const src = (typeof getProfile === 'function' ? getProfile().images[0] : 'SomiduD.jpeg');
        const img = new Image();
        img.onload = () => {
            try {
                const S = 380, s = Math.min(img.width, img.height);
                const sx = (img.width - s) / 2, sy = img.height > img.width ? (img.height - s) * 0.12 : (img.height - s) / 2;
                const c1 = document.createElement('canvas'); c1.width = c1.height = S;
                c1.getContext('2d').drawImage(img, sx, sy, s, s, 0, 0, S, S);
                const c2 = document.createElement('canvas'); c2.width = c2.height = S;
                const x = c2.getContext('2d');
                x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.closePath(); x.save(); x.clip();
                x.drawImage(c1, 0, 0); x.restore();
                x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2); x.lineWidth = 12; x.strokeStyle = '#ffffff'; x.stroke();
                resolve({ square: c1.toDataURL('image/jpeg', 0.92), circle: c2.toDataURL('image/png') });
            } catch (_) { resolve(null); }
        };
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

function cvsEnsureDom() {
    if (document.getElementById('cvs-overlay')) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = `
    <div id="cvs-overlay"><div id="cvs-box" class="mob-controls" role="dialog" aria-label="CV Studio">
        <div class="cvs-head">
            <div style="display:flex;align-items:center;gap:.5rem;flex-wrap:wrap">
                <span class="modal-title">CV Studio</span>
                <span id="cvs-score-pill" class="cvs-pill" style="cursor:pointer" onclick="cvsOpenAuditTab()">ATS --/100</span>
                <span id="cvs-match-pill" class="cvs-pill" style="display:none;cursor:pointer" onclick="cvsOpenAuditTab()">Match --%</span>
                <span id="cvs-page-pill" class="cvs-pill cvs-pill-muted">-- pages</span>
            </div>
            <div class="cvs-head-right">
                <div class="cvs-tabs" id="cvs-tabs">
                    <button type="button" data-tab="cv" class="on" onclick="cvsSwitchTab('cv')">CV Preview</button>
                    <button type="button" data-tab="cover" onclick="cvsSwitchTab('cover')">Cover Letter</button>
                    <button type="button" data-tab="ats" onclick="cvsSwitchTab('ats')">ATS &amp; Job Fit</button>
                    <button type="button" data-tab="latex" onclick="cvsSwitchTab('latex')">Overleaf</button>
                    <button type="button" data-tab="json" onclick="cvsSwitchTab('json')">JSON</button>
                </div>
                <button class="modal-close" onclick="closeCvModal()" aria-label="Close">✕</button>
            </div>
        </div>
        <div class="cvs-mob-bar" id="cvs-mob-bar">
            <button type="button" data-pane="controls" class="on" onclick="cvsMobPane('controls')">⚙️ Customize</button>
            <button type="button" data-pane="preview" onclick="cvsMobPane('preview')">📄 Preview</button>
            <button type="button" data-pane="ats" onclick="cvsOpenAuditTab()">🎯 ATS &amp; Score</button>
        </div>
        <div class="cvs-body">
            <div class="cvs-controls" id="cvs-controls"></div>
            <div class="cvs-preview" id="cvs-preview"></div>
        </div>
        <div class="cvs-foot">
            <button class="btn btn-primary btn-sm" id="cvs-dl-pdf" onclick="cvsDownloadPDF()">⬇ CV PDF</button>
            <button class="btn btn-outline btn-sm" id="cvs-dl-cl" onclick="cvsDownloadCoverPDF()">✉ Cover Letter PDF</button>
            <button class="btn btn-outline btn-sm" onclick="cvsDownloadDocx()">📝 Word (.docx)</button>
            <button class="btn btn-outline btn-sm" onclick="cvsOpenOverleaf()">🍃 Overleaf</button>
            <button class="btn btn-ghost btn-sm" onclick="cvsDownloadTex()">.tex</button>
            <button class="btn btn-ghost btn-sm" onclick="cvsDownloadJson()">.json</button>
            <span id="cvs-status" class="cvs-status"></span>
        </div>
    </div></div>
    <div id="cve-overlay"><div id="cve-box" role="dialog" aria-label="CV Data Editor">
        <div class="cvs-head"><span class="modal-title">CV Data Editor <span class="admin-tag">ADMIN</span></span>
            <button class="modal-close" onclick="closeCvEditor()" aria-label="Close">✕</button></div>
        <div class="cve-body" id="cve-body"></div>
        <div class="cvs-foot">
            <button class="btn btn-primary btn-sm" onclick="cveSave()">💾 Save &amp; Apply</button>
            <button class="btn btn-outline btn-sm" onclick="cveExport()">⬆ Export JSON</button>
            <label class="btn btn-outline btn-sm" style="cursor:pointer">⬇ Import JSON<input type="file" accept="application/json" hidden onchange="cveImport(this)"></label>
            <button class="btn btn-ghost btn-sm" onclick="cveReset()">↺ Reset to defaults</button>
            <span class="cvs-status">Saved in this browser · publish in Admin to sync all devices</span>
        </div>
    </div></div>`;
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    document.getElementById('cvs-overlay').addEventListener('click', e => { if (e.target.id === 'cvs-overlay') closeCvModal(); });
    document.getElementById('cve-overlay').addEventListener('click', e => { if (e.target.id === 'cve-overlay') closeCvEditor(); });
    window.addEventListener('resize', cvsFitPreview);
    window.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        if (document.getElementById('cve-overlay')?.classList.contains('open')) closeCvEditor();
        else if (document.getElementById('cvs-overlay')?.classList.contains('open')) closeCvModal();
    });
}

function openCvModal() {
    cvsEnsureDom();
    CVS = cvCreateDefaultState(MASTER_CV_DATA);
    CVS_TAB = 'cv';
    if (!CVS_PHOTO) cvsLoadPhoto().then(ph => { CVS_PHOTO = ph; if (CVS) cvsRefresh(); });
    document.getElementById('cvs-overlay').classList.add('open');
    document.body.classList.add('modal-open');
    cvsRenderControls();
    cvsRefresh();
    cvsStatus('Vector PDF ready — 100% real text & clickable links');
}

function closeCvModal() {
    document.getElementById('cvs-overlay')?.classList.remove('open');
    if (!document.getElementById('cve-overlay')?.classList.contains('open')) document.body.classList.remove('modal-open');
}

function cvsStatus(msg) { const s = document.getElementById('cvs-status'); if (s) s.textContent = msg; }

function cvsSwitchTab(tab) {
    CVS_TAB = tab;
    document.querySelectorAll('#cvs-tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    if (window.innerWidth <= 860) cvsMobPane('preview', tab === 'ats' ? 'ats' : 'preview');
    cvsRenderWorkspace();
}

function cvsOpenAuditTab() {
    CVS_TAB = 'ats';
    document.querySelectorAll('#cvs-tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === 'ats'));
    if (window.innerWidth <= 860) cvsMobPane('preview', 'ats');
    cvsRenderWorkspace();
}

function cvsMobPane(pane, activeBtn) {
    CVS_MOB_PANE = pane;
    const box = document.getElementById('cvs-box');
    if (box) {
        box.classList.toggle('mob-controls', pane === 'controls');
        box.classList.toggle('mob-preview', pane === 'preview');
    }
    const key = activeBtn || pane;
    document.querySelectorAll('#cvs-mob-bar button').forEach(b => b.classList.toggle('on', b.dataset.pane === key));
    if (pane === 'preview') setTimeout(cvsFitPreview, 30);
}

function cvsFitPreview() {
    const outer = document.getElementById('cvs-sheet-outer');
    const sheet = document.getElementById('cvs-sheet-wrap');
    const holder = document.getElementById('cvs-preview');
    if (!sheet || !holder || !outer) return;
    const avail = Math.max(260, holder.clientWidth - 20);
    const scale = Math.min(1, avail / 794);
    sheet.style.transform = scale < 1 ? `scale(${scale})` : 'none';
    sheet.style.transformOrigin = 'top left';
    outer.style.width = Math.round(794 * scale) + 'px';
    outer.style.height = Math.round(sheet.scrollHeight * scale) + 'px';
}

function cvsRefresh() {
    if (!CVS) return;
    CVS_MODEL = cvBuildModel(MASTER_CV_DATA, CVS);
    // Measure true vector PDF page count if jsPDF is loaded
    let measuredPages = CVS.pageTarget || 2;
    if (window.jspdf?.jsPDF) {
        try {
            const probe = cvGeneratePDFDoc(window.jspdf.jsPDF, CVS_MODEL, { photo: CVS_PHOTO, showPhoto: CVS.sec.photo, showIcons: CVS.showIcons, fontStyle: CVS.fontStyle });
            measuredPages = probe.pages;
            CVS_MODEL.atsAudit = cvComputeATSAudit(CVS_MODEL, CVS, measuredPages);
            CVS_MODEL.jobMatch = cvComputeJobMatch(MASTER_CV_DATA, CVS_MODEL, CVS);
        } catch (_) { }
    }
    const pill = document.getElementById('cvs-score-pill');
    if (pill) {
        const sc = CVS_MODEL.atsAudit.total;
        pill.textContent = `ATS ${sc}/100`;
        pill.className = 'cvs-pill ' + (sc >= 85 ? 'cvs-pill-ok' : sc >= 70 ? 'cvs-pill-mid' : 'cvs-pill-warn');
    }
    const mp = document.getElementById('cvs-match-pill');
    const jm = CVS_MODEL.jobMatch;
    if (mp) {
        if (jm && jm.hasJD) {
            mp.style.display = 'inline-flex';
            mp.textContent = `Job Fit ${jm.possibility}%`;
            mp.className = 'cvs-pill ' + (jm.possibility >= 75 ? 'cvs-pill-ok' : jm.possibility >= 55 ? 'cvs-pill-mid' : 'cvs-pill-warn');
        } else {
            mp.style.display = 'none';
        }
    }
    const mini = document.getElementById('cvs-jd-mini');
    if (mini) {
        if (jm && jm.hasJD) {
            mini.style.display = 'block';
            mini.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:.5rem">
                <div><b style="color:${jm.tierColor};font-size:1.05rem">${jm.possibility}%</b> <span style="font-size:.76rem;font-weight:600">${esc(jm.tier)}</span></div>
                <button type="button" class="btn btn-outline btn-sm" style="padding:.25rem .55rem;font-size:.72rem" onclick="cvsOpenAuditTab()">How to Improve →</button>
            </div>`;
        } else {
            mini.style.display = 'none';
        }
    }
    const pgPill = document.getElementById('cvs-page-pill');
    if (pgPill) {
        pgPill.textContent = `${measuredPages} page${measuredPages === 1 ? '' : 's'}`;
        pgPill.className = 'cvs-pill ' + (measuredPages <= 2 ? 'cvs-pill-muted' : 'cvs-pill-warn');
    }
    cvsRenderWorkspace();
}

function cvsRenderWorkspace() {
    const host = document.getElementById('cvs-preview');
    if (!host || !CVS_MODEL) return;
    if (CVS_TAB === 'cv') {
        host.innerHTML = `<div id="cvs-sheet-outer" class="cvs-sheet-outer"><div id="cvs-sheet-wrap" class="cvs-sheet-wrap">${cvBuildPreviewHTML(CVS_MODEL, { view: 'cv', photo: CVS_PHOTO, showPhoto: CVS.sec.photo, showIcons: CVS.showIcons, fontStyle: CVS.fontStyle })}</div></div>`;
        cvsFitPreview();
    } else if (CVS_TAB === 'cover') {
        const clText = CVS_MODEL.coverLetter.paragraphs.join('\n\n');
        host.innerHTML = `<div class="cvs-panel-pad">
            <div class="cvs-cl-editor">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.4rem;gap:.5rem;flex-wrap:wrap">
                    <b>Edit Cover Letter Body</b>
                    <button type="button" class="btn btn-ghost btn-sm" onclick="CVS.customCoverLetter=false;CVS.coverLetterText='';cvsRefresh()">↺ Regenerate from CV &amp; JD</button>
                </div>
                <textarea class="cvs-input" rows="7" oninput="CVS.customCoverLetter=true;CVS.coverLetterText=this.value;cvsRefresh()">${esc(clText)}</textarea>
            </div>
            <div id="cvs-sheet-outer" class="cvs-sheet-outer"><div id="cvs-sheet-wrap" class="cvs-sheet-wrap">${cvBuildPreviewHTML(CVS_MODEL, { view: 'cover', showIcons: CVS.showIcons, fontStyle: CVS.fontStyle })}</div></div>
        </div>`;
        cvsFitPreview();
    } else if (CVS_TAB === 'ats') {
        const au = CVS_MODEL.atsAudit;
        const g = CVS_MODEL.hallucinationGuard;
        const jm = CVS_MODEL.jobMatch;
        const jobFitCard = jm && jm.hasJD ? `
            <div class="cvs-audit-card cvs-fit-card">
                <div class="cvs-score">
                    <div class="cvs-score-n" style="color:${jm.tierColor}">${jm.possibility}%</div>
                    <div>
                        <b>Job Shortlist Possibility — <span style="color:${jm.tierColor}">${esc(jm.tier)}</span></b>
                        <div class="cvs-note">${esc(jm.seniorityNote)}</div>
                    </div>
                </div>
                <div class="cvs-checks">${jm.breakdown.map(b => `<div class="cvs-chk">
                    <div class="cvs-chk-top"><b>${esc(b.label)}</b><span>${b.score}/${b.max}</span></div>
                    <div class="cvs-bar"><div style="width:${Math.round((b.score / b.max) * 100)}%;background:${jm.tierColor}"></div></div>
                    <div class="cvs-note">${esc(b.detail)}</div>
                </div>`).join('')}</div>
                <h4 style="margin-top:1rem">What to Improve to Get Higher Marks</h4>
                ${jm.improvements.length ? `<div class="cvs-checks">${jm.improvements.map(im => `<div class="cvs-chk cvs-chk-${im.priority === 'high' ? 'warn' : 'ok'}">
                    <div class="cvs-chk-top"><b>${esc(im.title)}</b><span class="cvs-gain">${esc(im.gain)}</span></div>
                    <div class="cvs-note">${esc(im.detail)}</div>
                    ${im.action ? `<button type="button" class="btn btn-outline btn-sm" style="margin-top:.4rem" onclick="cvsApplyImprovement('${im.action.type}',${JSON.stringify(im.action.id ?? '')})">${esc(im.action.label)}</button>` : ''}
                </div>`).join('')}</div>` : '<p class="cvs-note">No major gaps detected — your CV is strongly aligned with this job description!</p>'}
            </div>` : `<div class="cvs-audit-card"><h4>Job Shortlist Possibility Score</h4><p class="cvs-note">Paste a Job Description in step 1 and press <b>Tailor CV &amp; Cover Letter</b> to calculate your exact job possibility percentage and personalized improvement plan.</p></div>`;

        const kwSection = au.kwPct !== null ? `
            <div class="cvs-audit-card">
                <h4>Job Description Keyword Coverage (${au.kwPct}%)</h4>
                <div class="cvs-note" style="margin:.35rem 0 .2rem"><b>Matched (${au.matched.length})</b></div>
                <div class="cvs-kws">${au.matched.map(k => `<span class="cvs-kw ok">${esc(k)}</span>`).join('') || '<span class="cvs-note">None</span>'}</div>
                <div class="cvs-note" style="margin:.6rem 0 .2rem"><b>Not in your CV (${au.missing.length})</b> — only add in Admin if true for you</div>
                <div class="cvs-kws">${au.missing.map(k => `<span class="cvs-kw miss">${esc(k)}</span>`).join('') || '<span class="cvs-note">All matched!</span>'}</div>
            </div>` : '';
        host.innerHTML = `<div class="cvs-panel-pad">
            ${jobFitCard}
            <div class="cvs-audit-card">
                <div class="cvs-score"><div class="cvs-score-n" style="color:${au.total >= 85 ? '#16a34a' : au.total >= 70 ? '#d97706' : '#dc2626'}">${au.total}/100</div>
                <div><b>Deterministic ATS Score</b><div class="cvs-note">Template: ${esc(CV_TEMPLATES.find(t => t.id === CVS.template)?.name || CVS.template)} · ${au.pages} page${au.pages === 1 ? '' : 's'} · Anti-Hallucination: ${g.passed ? 'PASSED' : 'CHECK WARNINGS'}</div></div></div>
                <div class="cvs-checks">${au.checks.map(c => `<div class="cvs-chk cvs-chk-${c.status}">
                    <div class="cvs-chk-top"><b>${esc(c.label)}</b><span>${c.score}/${c.max}</span></div>
                    <div class="cvs-note">${esc(c.detail)}</div>
                </div>`).join('')}</div>
            </div>
            ${kwSection}
            <div class="cvs-audit-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.4rem;gap:.5rem;flex-wrap:wrap">
                    <h4>Exact Plain Text Seen by ATS Software</h4>
                    <button type="button" class="btn btn-outline btn-sm" onclick="cvsCopyText(cvModelPlainText(CVS_MODEL),'ATS plain text copied')">Copy Text</button>
                </div>
                <pre class="cvs-code">${esc(cvModelPlainText(CVS_MODEL))}</pre>
            </div>
        </div>`;
    } else if (CVS_TAB === 'latex') {
        const tex = cvBuildLatex(CVS_MODEL);
        host.innerHTML = `<div class="cvs-panel-pad">
            <div class="cvs-audit-card">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem;margin-bottom:.6rem">
                    <div><b>Overleaf / LaTeX Source (.tex)</b><div class="cvs-note">Compiles out of the box with pdfLaTeX on Overleaf (standard packages only).</div></div>
                    <div style="display:flex;gap:.4rem;flex-wrap:wrap">
                        <button type="button" class="btn btn-primary btn-sm" onclick="cvsOpenOverleaf()">🍃 Open in Overleaf</button>
                        <button type="button" class="btn btn-outline btn-sm" onclick="cvsDownloadTex()">⬇ Download .tex</button>
                        <button type="button" class="btn btn-ghost btn-sm" onclick="cvsCopyText(cvBuildLatex(CVS_MODEL),'LaTeX copied')">Copy</button>
                    </div>
                </div>
                <pre class="cvs-code">${esc(tex)}</pre>
            </div>
        </div>`;
    } else if (CVS_TAB === 'json') {
        const json = JSON.stringify(CVS_MODEL, null, 2);
        host.innerHTML = `<div class="cvs-panel-pad">
            <div class="cvs-audit-card">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem;margin-bottom:.6rem">
                    <div><b>Structured CV JSON (Data Separated from Visuals)</b><div class="cvs-note">Includes tailored CV fields, ATS audit, Anti-Hallucination check, and Cover Letter.</div></div>
                    <div style="display:flex;gap:.4rem">
                        <button type="button" class="btn btn-outline btn-sm" onclick="cvsDownloadJson()">⬇ Download .json</button>
                        <button type="button" class="btn btn-ghost btn-sm" onclick="cvsCopyText(JSON.stringify(CVS_MODEL,null,2),'JSON copied')">Copy</button>
                    </div>
                </div>
                <pre class="cvs-code">${esc(json)}</pre>
            </div>
        </div>`;
    }
}

// ---------- Controls ----------
function cvsSet(k, v, redrawControls = false) { CVS[k] = v; if (redrawControls) cvsRenderControls(); cvsRefresh(); }
function cvsToggleSet(name, val, on) { on ? CVS[name].add(val) : CVS[name].delete(val); cvsRefresh(); }
function cvsSec(k, on) { CVS.sec[k] = on; if (k === 'references') CVS.refMode = on ? (CVS.refMode === 'off' ? 'request' : CVS.refMode) : 'off'; cvsRefresh(); }
function cvsRefMode(m) { CVS.refMode = m; CVS.sec.references = m !== 'off'; cvsRenderControls(); cvsRefresh(); }
function cvsFocusEdu(csOnly) {
    const edus = MASTER_CV_DATA.education || [];
    CVS.edu = new Set(edus.map((e, i) => (!csOnly || /bsc|computer science|diploma in it/i.test(e.degree || '')) ? i : -1).filter(i => i >= 0));
    cvsRenderControls(); cvsRefresh();
}
function cvsRunTailor(roleOverride) {
    const role = (roleOverride ?? document.getElementById('cvs-role')?.value ?? CVS.role ?? '').trim();
    const jd = (document.getElementById('cvs-jd')?.value ?? CVS.jdText ?? '').trim();
    const company = (document.getElementById('cvs-company')?.value ?? CVS.company ?? '').trim();
    if (!role && jd.length < 20) { showToast('Pick a role or paste a Job Description first', 'warning'); return; }
    CVS.customSummary = false;
    cvTailorState(MASTER_CV_DATA, CVS, role, jd, company);
    cvsRenderControls();
    cvsRefresh();
    showToast(`Tailored CV & Cover Letter${CVS.role ? ' for ' + CVS.role : ''}`, 'success');
}
function cvsApplyImprovement(type, id) {
    if (type === 'enableProject' && id !== '') {
        CVS.proj.add(id);
        cvsRenderControls(); cvsRefresh();
        showToast('Project enabled — scores updated!', 'success');
    } else if (type === 'unlockSkills') {
        CVS.stackMode = 'full';
        CVS.cats = new Set(Object.keys(MASTER_CV_DATA.skills || {}));
        cvsRenderControls(); cvsRefresh();
        showToast('Enabled Full Stack & all skill groups — scores updated!', 'success');
    }
}

function cvsResetAll() {
    CVS = cvCreateDefaultState(MASTER_CV_DATA);
    cvsRenderControls();
    cvsRefresh();
    showToast('Reset to default 2-page intern CV', 'success');
}

function cvsRenderControls() {
    const d = MASTER_CV_DATA, el = document.getElementById('cvs-controls');
    if (!el || !CVS) return;
    const chk = (checked, onchange, label) => `<label class="cvs-check"><input type="checkbox" ${checked ? 'checked' : ''} onchange="${onchange}"> <span>${label}</span></label>`;
    const byId = Object.fromEntries((d.projects || []).map(x => [x.id, x]));

    el.innerHTML = `
    <div class="cvs-block">
        <h4>1. Target Role &amp; Job Description</h4>
        <div class="cvs-chips">${CV_ROLE_CHIPS.map(([lbl, r]) => `<button type="button" class="cv-chip ${CVS.role === r ? 'selected' : ''}" onclick="cvsRunTailor('${r.replace(/'/g, "\\'")}')">${esc(lbl)}</button>`).join('')}</div>
        <input id="cvs-role" class="cvs-input" type="text" value="${esc(CVS.role)}" placeholder="Target role (e.g. Full-Stack Intern)" oninput="CVS.role=this.value">
        <div class="cvs-row">
            <input id="cvs-company" class="cvs-input" type="text" value="${esc(CVS.company)}" placeholder="Company (for Cover Letter)" oninput="CVS.company=this.value;cvsRefresh()">
            <input class="cvs-input" type="text" value="${esc(CVS.hiringManager)}" placeholder="Hiring Manager" oninput="CVS.hiringManager=this.value;cvsRefresh()">
        </div>
        <textarea id="cvs-jd" class="cvs-input" rows="5" placeholder="Paste the Job Description here to tailor keywords, projects, summary &amp; cover letter…" oninput="CVS.jdText=this.value">${esc(CVS.jdText)}</textarea>
        <button type="button" class="btn btn-primary btn-sm" style="width:100%;justify-content:center" onclick="cvsRunTailor()">🎯 Tailor CV &amp; Cover Letter to JD</button>
        <div id="cvs-jd-mini" class="cvs-jd-mini" style="display:none"></div>
    </div>

    <div class="cvs-block">
        <h4>2. Format &amp; Page Target</h4>
        <div class="cvs-grid2" style="gap:.35rem;margin-bottom:.5rem">
            ${CV_TEMPLATES.map(t => `<button type="button" class="cvs-tpl-btn ${CVS.template === t.id ? 'on' : ''}" onclick="cvsSet('template','${t.id}',true)" title="${esc(t.desc)}">${esc(t.name)}</button>`).join('')}
        </div>
        <div class="cvs-seg">
            <button type="button" class="${CVS.fontStyle !== 'sans' ? 'on' : ''}" onclick="cvsSet('fontStyle','serif',true)">Serif (ATS/OCR-Safe)</button>
            <button type="button" class="${CVS.fontStyle === 'sans' ? 'on' : ''}" onclick="cvsSet('fontStyle','sans',true)">Sans-Serif</button>
        </div>
        <div class="cvs-seg">
            ${[[2, '2 Pages (Intern)'], [1, '1 Page'], [0, 'Auto']].map(([n, l]) => `<button type="button" class="${CVS.pageTarget === n ? 'on' : ''}" onclick="cvsSet('pageTarget',${n},true)">${l}</button>`).join('')}
        </div>
        <div class="cvs-swatches">
            ${CV_ACCENTS.map(c => `<button type="button" class="cvs-swatch ${CVS.accent === c.hex ? 'on' : ''}" style="background:${c.hex}" title="${esc(c.name)}" onclick="cvsSet('accent','${c.hex}',true)"></button>`).join('')}
            <input type="color" value="${esc(CVS.accent)}" oninput="cvsSet('accent',this.value)" title="Custom colour">
        </div>
        <div class="cvs-row" style="margin-top:.55rem">
            <input class="cvs-input" style="margin-bottom:0" type="text" value="${esc(CVS.gradYear)}" placeholder="Grad year (e.g. 2027)" oninput="CVS.gradYear=this.value.trim();cvsRefresh()">
            <input class="cvs-input" style="margin-bottom:0" type="text" value="${esc(CVS.availability)}" placeholder="Status / Target" oninput="CVS.availability=this.value.trim();cvsRefresh()">
        </div>
    </div>

    <div class="cvs-block">
        <h4>3. Stack, References &amp; Options</h4>
        <div class="cvs-seg">
            <button type="button" class="${CVS.stackMode === 'main' ? 'on' : ''}" onclick="cvsSet('stackMode','main',true)">Main Stack (${(d.mainStack || []).length})</button>
            <button type="button" class="${CVS.stackMode === 'full' ? 'on' : ''}" onclick="cvsSet('stackMode','full',true)">Full Stack</button>
        </div>
        <div class="cvs-note" style="margin-bottom:.25rem">References</div>
        <div class="cvs-seg">
            ${[['request', 'Upon request'], ['full', 'Full (2)'], ['off', 'Off']].map(([m, l]) => `<button type="button" class="${CVS.refMode === m ? 'on' : ''}" onclick="cvsRefMode('${m}')">${l}</button>`).join('')}
        </div>
        ${chk(CVS.hrSafe, 'CVS.hrSafe=this.checked;cvsRefresh()', 'HR-safe RPA / Analytics project framing')}
        ${chk(CVS.showIcons, 'CVS.showIcons=this.checked;cvsRefresh()', 'Show monochrome vector icons (LinkedIn, GitHub, etc.)')}
        ${chk(CVS.sec.photo, "cvsSec('photo',this.checked)", 'Show profile photo (Editorial / Nordic Split)')}
    </div>

    <div class="cvs-block">
        <h4>4. Sections</h4>
        <div class="cvs-grid2">
            ${[['summary', 'Summary'], ['skills', 'Skills'], ['experience', 'Experience'], ['projects', 'Projects'], ['education', 'Education'], ['activities', 'Activities'], ['soft', 'Soft skills'], ['languages', 'Languages']].map(([k, l]) => chk(CVS.sec[k], `cvsSec('${k}',this.checked)`, l)).join('')}
        </div>
    </div>

    <div class="cvs-block">
        <h4>5. Headline &amp; Summary</h4>
        <input class="cvs-input" type="text" value="${esc(CVS.headline)}" oninput="CVS.headline=this.value;cvsRefresh()">
        <textarea class="cvs-input" rows="5" oninput="CVS.customSummary=true;CVS.summary=this.value;cvsRefresh()">${esc(CVS.summary)}</textarea>
    </div>

    <div class="cvs-block">
        <h4>6. Projects (tick to include)</h4>
        ${CVS.projOrder.filter(id => byId[id]).map(id => chk(CVS.proj.has(id), `cvsToggleSet('proj',${JSON.stringify(id)},this.checked)`, esc(CVS.hrSafe && CV_HR_SAFE_MAP[id] ? CV_HR_SAFE_MAP[id].name : byId[id].name))).join('')}
    </div>

    <div class="cvs-block">
        <h4>7. Skill Groups</h4>
        ${CVS.catOrder.map(c => chk(CVS.cats.has(c), `cvsToggleSet('cats',${esc(JSON.stringify(c))},this.checked)`, esc(c))).join('')}
    </div>

    <div class="cvs-block">
        <h4>8. Work Experience</h4>
        ${(d.experience || []).map((e, i) => chk(CVS.exp.has(i), `cvsToggleSet('exp',${i},this.checked)`, `${esc(e.role)} <small>(${esc(e.organization)})</small>`)).join('')}
    </div>

    <div class="cvs-block">
        <h4>9. Education</h4>
        <div class="cvs-row" style="margin-bottom:.4rem">
            <button type="button" class="btn btn-ghost btn-sm" style="flex:1;justify-content:center" onclick="cvsFocusEdu(true)">CS &amp; IT only</button>
            <button type="button" class="btn btn-ghost btn-sm" style="flex:1;justify-content:center" onclick="cvsFocusEdu(false)">Select All</button>
        </div>
        ${(d.education || []).map((e, i) => chk(CVS.edu.has(i), `cvsToggleSet('edu',${i},this.checked)`, esc(e.degree))).join('')}
    </div>

    <div class="cvs-block">
        <h4>10. Leadership &amp; Activities</h4>
        ${(d.activities || []).map((e, i) => chk(CVS.acts.has(i), `cvsToggleSet('acts',${i},this.checked)`, `${esc(e.role)} <small>(${esc(e.organization)})</small>`)).join('')}
    </div>

    <div class="cvs-block cvs-actions">
        <button type="button" class="btn btn-ghost btn-sm" onclick="cvsResetAll()">↺ Reset customisation</button>
        ${adminAuthenticated ? `<button type="button" class="btn btn-outline btn-sm" onclick="openCvEditor()">🛠️ Edit CV Data (Admin)</button>` : `<p class="cvs-note">🔐 Log in to Admin mode to edit source CV data.</p>`}
    </div>`;
}

// ---------- Downloads & Exports ----------
function cvsFileBase(suffix = '') {
    const p = MASTER_CV_DATA.personal || {};
    const name = (p.name || 'Somidu_Dilankara').replace(/\s+/g, '_');
    const role = CVS?.role ? '_' + CVS.role.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') : '';
    return `CV_${name}${role}${suffix}`;
}
function cvsSaveBlob(blob, filename) {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
}
function cvsCopyText(text, okMsg) {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => showToast(okMsg, 'success')).catch(() => prompt('Copy:', text));
    else prompt('Copy:', text);
}

function cvsDownloadPDF() {
    if (!window.jspdf?.jsPDF) { showToast('PDF library still loading — please check internet and retry', 'warning'); return; }
    CVS_MODEL = cvBuildModel(MASTER_CV_DATA, CVS);
    const res = cvGeneratePDFDoc(window.jspdf.jsPDF, CVS_MODEL, { photo: CVS_PHOTO, showPhoto: CVS.sec.photo, showIcons: CVS.showIcons, fontStyle: CVS.fontStyle });
    const filename = `${cvsFileBase()}_${CVS.template}.pdf`;
    res.pdf.save(filename);
    cvsStatus(`Saved ${filename} (${res.pages}p, ${res.links.length} clickable links)`);
    showToast(`CV PDF downloaded (${res.pages} page${res.pages === 1 ? '' : 's'}, ${res.links.length} working links)`, 'success');
}

function cvsDownloadCoverPDF() {
    if (!window.jspdf?.jsPDF) { showToast('PDF library still loading — please check internet and retry', 'warning'); return; }
    CVS_MODEL = cvBuildModel(MASTER_CV_DATA, CVS);
    const res = cvGenerateCoverLetterPDF(window.jspdf.jsPDF, CVS_MODEL, { showIcons: CVS.showIcons, fontStyle: CVS.fontStyle });
    const name = (MASTER_CV_DATA.personal?.name || 'Somidu').replace(/\s+/g, '_');
    const filename = `CoverLetter_${name}${CVS.company ? '_' + CVS.company.replace(/[^a-z0-9]+/gi, '_') : ''}.pdf`;
    res.pdf.save(filename);
    cvsStatus(`Saved ${filename}`);
    showToast(`Cover Letter PDF downloaded (${res.links.length} clickable links)`, 'success');
}

async function cvsDownloadDocx() {
    if (!window.JSZip) { showToast('Word (.docx) library still loading — please retry', 'warning'); return; }
    CVS_MODEL = cvBuildModel(MASTER_CV_DATA, CVS);
    const isCover = CVS_TAB === 'cover';
    const blob = await cvBuildDocxBlob(window.JSZip, CVS_MODEL, isCover ? 'cover' : 'cv');
    const filename = isCover ? `CoverLetter_${(MASTER_CV_DATA.personal?.name || 'Somidu').replace(/\s+/g, '_')}.docx` : `${cvsFileBase()}.docx`;
    cvsSaveBlob(blob, filename);
    cvsStatus(`Saved ${filename}`);
    showToast(`${isCover ? 'Cover Letter' : 'CV'} Word (.docx) downloaded`, 'success');
}

function cvsDownloadTex() {
    CVS_MODEL = cvBuildModel(MASTER_CV_DATA, CVS);
    const tex = cvBuildLatex(CVS_MODEL);
    cvsSaveBlob(new Blob([tex], { type: 'application/x-tex;charset=utf-8' }), `${cvsFileBase()}_Overleaf.tex`);
    showToast('Overleaf .tex file downloaded', 'success');
}

function cvsOpenOverleaf() {
    CVS_MODEL = cvBuildModel(MASTER_CV_DATA, CVS);
    const tex = cvBuildLatex(CVS_MODEL);
    // Official Overleaf POST-to-new-project endpoint using encoded_snip
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = 'https://www.overleaf.com/docs';
    form.target = '_blank';
    const add = (k, v) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; form.appendChild(i); };
    add('encoded_snip', encodeURIComponent(tex));
    add('snip_name', `${cvsFileBase()}.tex`);
    add('engine', 'pdflatex');
    document.body.appendChild(form);
    form.submit();
    form.remove();
    showToast('Opening your CV directly in Overleaf…', 'success');
}

function cvsDownloadJson() {
    CVS_MODEL = cvBuildModel(MASTER_CV_DATA, CVS);
    cvsSaveBlob(new Blob([JSON.stringify(CVS_MODEL, null, 2)], { type: 'application/json' }), `${cvsFileBase()}_structured.json`);
    showToast('Structured CV JSON downloaded', 'success');
}

// ============================================================
// ADMIN CV DATA EDITOR (Preserved & synchronized with site + chatbot + CV)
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
        projects: (d.projects || []).map(p => ({ id: p.id, name: p.name || '', category: p.category || '', period: p.period || '', description: p.description || '', tech: (p.technologies || []).join(', '), github: p.github || '', live: p.live || '', youtubeUrl: p.youtubeUrl || '', orient: p.orient || 'auto', userAdded: !!p.userAdded })),
        education: (d.education || []).map(e => ({ institution: '', degree: '', period: '', details: '', ...e })),
        activities: (d.activities || []).map(e => ({ role: '', organization: '', period: '', details: '', ...e })),
        references: (d.references || []).map(e => ({ name: '', position: '', department: '', organization: '', phone: '', email: '', web: '', ...e })),
        softSkills: (d.softSkills || []).join(', '),
        mainStack: (d.mainStack || []).join(', '),
        languages: (d.languages || []).map(l => l.name + (l.level ? ' | ' + l.level : '')).join('\n')
    };
    document.getElementById('cve-overlay').classList.add('open');
    document.body.classList.add('modal-open');
    cveRender();
}
function closeCvEditor() {
    document.getElementById('cve-overlay')?.classList.remove('open');
    if (!document.getElementById('cvs-overlay')?.classList.contains('open')) document.body.classList.remove('modal-open');
}

const CVE_FIELDS = {
    experience: [['role', 'Role / Title'], ['organization', 'Organisation'], ['period', 'Period'], ['details', 'Details', true]],
    projects: [['name', 'Name'], ['category', 'Category'], ['period', 'Role / Period (optional)'], ['description', 'Description', true], ['tech', 'Technologies (comma separated)'], ['github', 'GitHub URL'], ['live', 'Live demo URL'], ['youtubeUrl', 'Video link (YouTube / Google Drive / TikTok / MP4)'], ['orient', 'Video orientation: auto, landscape, portrait or square']],
    education: [['degree', 'Degree / Qualification'], ['institution', 'Institution'], ['period', 'Period'], ['details', 'Details', true]],
    references: [['name', 'Name'], ['position', 'Position'], ['department', 'Department / Faculty'], ['organization', 'Organisation / Address'], ['phone', 'Phone(s)'], ['email', 'Email'], ['web', 'Website']],
    activities: [['role', 'Role'], ['organization', 'Organisation'], ['period', 'Period (optional)'], ['details', 'Details', true]]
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
    <div class="cve-section"><h3>⭐ Main tech stack <small>(comma separated, matching names in Skills)</small></h3>${cveInput('Main stack', CVE.mainStack, 'CVE.mainStack=this.value', true)}</div>
    <div class="cve-section"><h3>🤝 Soft skills <small>(comma separated)</small></h3>${cveInput('Soft skills', CVE.softSkills, 'CVE.softSkills=this.value', true)}</div>
    <div class="cve-section"><h3>🗣️ Languages <small>(one per line: Language | Level)</small></h3>${cveInput('Languages', CVE.languages, 'CVE.languages=this.value', true)}</div>
    ${cveList('experience')}${cveList('activities')}${cveList('references')}${cveList('projects')}${cveList('education')}`;
}
function cveSetI(sec, i, f, v) { CVE[sec][i][f] = v; }
function cveAdd(sec) {
    const blank = { experience: { role: '', organization: '', period: '', details: '' }, projects: { id: Date.now(), name: '', category: '', period: '', description: '', tech: '', github: 'https://github.com/somidud', live: '#', youtubeUrl: '', orient: 'auto', userAdded: true }, education: { institution: '', degree: '', period: '', details: '' }, activities: { role: '', organization: '', period: '', details: '' }, references: { name: '', position: '', department: '', organization: '', phone: '', email: '', web: '' } }[sec];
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
        projects: CVE.projects.filter(p => p.name.trim()).map(p => ({ id: p.id, name: p.name.trim(), category: p.category.trim(), period: (p.period || '').trim(), description: p.description.trim(), technologies: p.tech.split(',').map(x => x.trim()).filter(Boolean), github: p.github.trim() || 'https://github.com/somidud', live: p.live.trim() || '#', youtubeUrl: p.youtubeUrl.trim(), orient: (p.orient || 'auto').trim().toLowerCase(), userAdded: !!p.userAdded })),
        education: CVE.education.filter(e => e.degree.trim() || e.institution.trim()),
        activities: CVE.activities.filter(e => e.role.trim() || e.organization.trim()),
        references: CVE.references.filter(e => e.name.trim()),
        softSkills: CVE.softSkills.split(',').map(x => x.trim()).filter(Boolean),
        mainStack: CVE.mainStack.split(',').map(x => x.trim()).filter(Boolean),
        languages: CVE.languages.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [name, level] = l.split('|').map(x => x.trim()); return { name, level: level || '' }; })
    };
}
function cveSave() {
    const data = cveCollect();
    if (!data.personal.name.trim()) { showToast('⚠️ Display name is required', 'warning'); return; }
    MASTER_CV_DATA = data; saveCVOverride(); refreshSiteFromCV(); saveUserProjects();
    closeCvEditor();
    if (document.getElementById('cvs-overlay')?.classList.contains('open')) { CVS = cvCreateDefaultState(MASTER_CV_DATA); cvsRenderControls(); cvsRefresh(); }
    showToast('✅ Saved on this device — click ☁️ Publish to show it on all devices', 'success');
}
function cveExport() { cvsSaveBlob(new Blob([JSON.stringify(cveCollect(), null, 2)], { type: 'application/json' }), 'master_cv_data.json'); }
function cveImport(input) {
    const f = input.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
        try {
            const d = JSON.parse(r.result);
            if (!d.personal || !d.skills) throw new Error('Not a CV data file');
            MASTER_CV_DATA = d; saveCVOverride(); refreshSiteFromCV(); openCvEditor();
            showToast('⬇ Imported & applied', 'success');
        } catch (_) { showToast('⚠️ Invalid JSON file', 'warning'); }
        input.value = '';
    };
    r.readAsText(f);
}
function cveReset() {
    if (!confirm('Discard all your edits and restore the original CV data?')) return;
    localStorage.removeItem(CV_STORE_KEY); localStorage.removeItem('userProjects'); localStorage.removeItem('pinnedProjects');
    location.reload();
}

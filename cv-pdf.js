'use strict';
// ============================================================
// CV VECTOR PDF RENDERER (jsPDF native — ZERO html2canvas!)
//  • 100% real selectable text in EVERY template (ATS-readable)
//  • 100% exact clickable links via pdf.textWithLink()
//  • Crisp vector geometric markers & rules — ZERO misplaced icons
//  • Renders 4 unique professional CV templates + matching Cover Letter PDF
//  • Deterministic 2-page (or 1-page) layout fitting with zero clipping
// ============================================================

function hexToRgb(hex) {
    const h = String(hex || '#1b365d').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16) || 0x1b365d;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function tintRgb(rgb, ratio = 0.94) {
    return rgb.map(c => Math.round(c + (255 - c) * ratio));
}

// Crisp monochrome vector icons drawn with pure jsPDF paths (zero text tokens -> 100% ATS-safe, zero alignment drift)
function drawMonoIcon(pdf, type, x, cy, sz, rgb) {
    const r = sz / 2;
    const top = cy - r;
    const lw = Math.max(0.22, sz * 0.085);
    pdf.setDrawColor(...rgb);
    pdf.setFillColor(...rgb);
    pdf.setLineWidth(lw);

    if (type === 'email') {
        pdf.roundedRect(x, top + sz * 0.14, sz, sz * 0.72, 0.25, 0.25, 'S');
        pdf.line(x + 0.15, top + sz * 0.2, x + r, cy + sz * 0.06);
        pdf.line(x + sz - 0.15, top + sz * 0.2, x + r, cy + sz * 0.06);
    } else if (type === 'phone') {
        // Minimal monochrome smartphone / handset silhouette
        pdf.roundedRect(x + sz * 0.18, top + sz * 0.04, sz * 0.64, sz * 0.92, 0.35, 0.35, 'S');
        pdf.line(x + sz * 0.34, top + sz * 0.22, x + sz * 0.66, top + sz * 0.22);
        pdf.circle(x + r, top + sz * 0.8, sz * 0.06, 'F');
    } else if (type === 'location') {
        pdf.circle(x + r, top + sz * 0.38, sz * 0.30, 'S');
        pdf.line(x + r - sz * 0.24, top + sz * 0.56, x + r, top + sz * 0.96);
        pdf.line(x + r + sz * 0.24, top + sz * 0.56, x + r, top + sz * 0.96);
        pdf.circle(x + r, top + sz * 0.38, sz * 0.09, 'F');
    } else if (type === 'portfolio') {
        // Monochrome globe
        pdf.circle(x + r, cy, r * 0.88, 'S');
        pdf.ellipse(x + r, cy, r * 0.42, r * 0.88, 'S');
        pdf.line(x + sz * 0.08, cy, x + sz * 0.92, cy);
    } else if (type === 'linkedin') {
        // Monochrome LinkedIn rounded badge with pure-vector "i" and "n" (no pdf.text -> zero ATS noise)
        pdf.roundedRect(x, top + sz * 0.04, sz, sz * 0.92, 0.45, 0.45, 'F');
        pdf.setDrawColor(255, 255, 255);
        pdf.setFillColor(255, 255, 255);
        pdf.setLineWidth(Math.max(0.28, sz * 0.12));
        // "i" dot & stem
        pdf.circle(x + sz * 0.27, top + sz * 0.28, sz * 0.065, 'F');
        pdf.line(x + sz * 0.27, top + sz * 0.44, x + sz * 0.27, top + sz * 0.77);
        // "n" left stem, bridge, right stem
        pdf.line(x + sz * 0.48, top + sz * 0.44, x + sz * 0.48, top + sz * 0.77);
        pdf.line(x + sz * 0.48, top + sz * 0.48, x + sz * 0.73, top + sz * 0.48);
        pdf.line(x + sz * 0.73, top + sz * 0.48, x + sz * 0.73, top + sz * 0.77);
    } else if (type === 'github') {
        // Monochrome GitHub badge: filled circle with clean white octocat head + ears
        pdf.circle(x + r, cy, r * 0.92, 'F');
        pdf.setFillColor(255, 255, 255);
        pdf.setDrawColor(255, 255, 255);
        // Head oval + two small ears + shoulders
        pdf.ellipse(x + r, cy + sz * 0.02, sz * 0.29, sz * 0.22, 'F');
        pdf.triangle(x + sz * 0.24, cy - sz * 0.08, x + sz * 0.30, cy - sz * 0.30, x + sz * 0.42, cy - sz * 0.15, 'F');
        pdf.triangle(x + sz * 0.76, cy - sz * 0.08, x + sz * 0.70, cy - sz * 0.30, x + sz * 0.58, cy - sz * 0.15, 'F');
        pdf.rect(x + sz * 0.38, cy + sz * 0.20, sz * 0.24, sz * 0.26, 'F');
    } else if (type === 'video') {
        pdf.roundedRect(x, top + sz * 0.14, sz, sz * 0.72, 0.3, 0.3, 'S');
        pdf.triangle(x + sz * 0.40, top + sz * 0.33, x + sz * 0.40, top + sz * 0.67, x + sz * 0.70, cy, 'F');
    } else {
        // External link arrow
        pdf.roundedRect(x, top + sz * 0.14, sz * 0.76, sz * 0.76, 0.2, 0.2, 'S');
        pdf.line(x + sz * 0.42, cy + sz * 0.08, x + sz * 0.92, top + sz * 0.12);
        pdf.line(x + sz * 0.62, top + sz * 0.12, x + sz * 0.92, top + sz * 0.12);
        pdf.line(x + sz * 0.92, top + sz * 0.12, x + sz * 0.92, top + sz * 0.42);
    }
}

// Measure & render engine for single-column templates (executive-ats, editorial, overleaf-jake)
function renderSingleColPDF(jsPDFCtor, model, opts) {
    const tpl = model.meta.template;
    const isLatex = tpl === 'overleaf-jake';
    const isEdit = tpl === 'editorial';
    const fam = (isLatex || opts.fontStyle !== 'sans') ? 'times' : 'helvetica';
    const accent = isLatex ? [15, 23, 42] : hexToRgb(model.meta.accent);
    const linkRgb = isLatex ? [15, 65, 140] : accent;
    const muted = [85, 95, 108];
    const dark = [18, 24, 34];
    const bodyRgb = [38, 44, 54];

    const sc = opts.scale || 1.0; // density scale for 1-page / 2-page fitting
    const M = isLatex ? 14 * Math.min(1, sc + 0.08) : 16 * Math.min(1, sc + 0.06);
    const W = 210 - 2 * M;
    const TOP = isEdit ? 16 : M;
    const BOT = 297 - 13;
    const PT = 0.3528;

    const pdf = new jsPDFCtor({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    let y = TOP;
    let pageNum = 1;
    const linksDrawn = [];

    const drawPageChrome = () => {
        if (isEdit) {
            pdf.setFillColor(...accent);
            pdf.rect(0, 0, 210, 3.2, 'F');
            pdf.setFillColor(...tintRgb(accent, 0.88));
            pdf.rect(0, 3.2, 210, 0.8, 'F');
        }
    };
    drawPageChrome();

    const newPage = () => {
        pdf.addPage('a4', 'portrait');
        pageNum++;
        drawPageChrome();
        y = TOP;
    };
    const lh = sz => sz * PT * (isLatex ? 1.24 : 1.32) * sc;
    const ensure = h => { if (y + h > BOT) newPage(); };
    const setF = (sz, b = false, i = false, rgb = bodyRgb) => {
        pdf.setFont(fam, b ? (i ? 'bolditalic' : 'bold') : (i ? 'italic' : 'normal'));
        pdf.setFontSize(sz * sc);
        pdf.setTextColor(...rgb);
    };

    const drawLink = (txt, x, baselineY, url, sz) => {
        const clean = cvCleanAscii(txt);
        const w = pdf.getTextWidth(clean);
        const h = sz * PT * sc;
        pdf.textWithLink(clean, x, baselineY, { url });
        linksDrawn.push({ page: pageNum, text: clean, url, x, y: baselineY - h, w, h });
        return w;
    };

    const useIcons = opts.showIcons === true;
    // Draw clean inline row of contact/project links with crisp monochrome vector logos & exact wrapping
    const drawLinkRow = (items, sz, centered = false, sep = '   |   ') => {
        setF(sz, false, false, muted);
        const h = lh(sz);
        const sw = pdf.getTextWidth(sep);
        const iconSz = sz * PT * sc * 0.92;
        const iconGap = 1.3 * sc;
        const lines = [[]];
        let curW = 0;
        items.forEach(it => {
            const txt = cvCleanAscii(it.label);
            const tw = pdf.getTextWidth(txt);
            const iw = (useIcons && it.type) ? (iconSz + iconGap) : 0;
            const w = iw + tw;
            const need = lines[lines.length - 1].length ? sw + w : w;
            if (lines[lines.length - 1].length && curW + need > W) {
                lines.push([{ ...it, txt, tw, iw, w }]);
                curW = w;
            } else {
                lines[lines.length - 1].push({ ...it, txt, tw, iw, w });
                curW += need;
            }
        });
        lines.forEach(line => {
            ensure(h);
            const totalW = line.reduce((acc, it, idx) => acc + it.w + (idx ? sw : 0), 0);
            let x = centered ? M + Math.max(0, (W - totalW) / 2) : M;
            const base = y + h * 0.78;
            const iconCy = base - iconSz * 0.36;
            line.forEach((it, idx) => {
                if (useIcons && it.type) {
                    drawMonoIcon(pdf, it.type, x, iconCy, iconSz, isLatex ? dark : accent);
                    x += it.iw;
                }
                if (it.url) {
                    setF(sz, false, false, linkRgb);
                    drawLink(it.txt, x, base, it.url, sz);
                } else {
                    setF(sz, false, false, muted);
                    pdf.text(it.txt, x, base);
                }
                x += it.tw;
                if (idx < line.length - 1) {
                    setF(sz, false, false, [170, 178, 190]);
                    pdf.text(sep, x, base);
                    x += sw;
                }
            });
            y += h;
        });
    };

    const drawPara = (text, sz = 10, { b = false, i = false, rgb = bodyRgb, indent = 0, gapAfter = 1.0 } = {}) => {
        setF(sz, b, i, rgb);
        const h = lh(sz);
        const lines = pdf.splitTextToSize(cvCleanAscii(text), W - indent);
        lines.forEach(l => {
            ensure(h);
            pdf.text(l, M + indent, y + h * 0.78);
            y += h;
        });
        y += gapAfter * sc;
    };

    const drawHeading = title => {
        const sz = isLatex ? 11 : 10.5;
        const h = lh(sz);
        ensure(18 * sc); // never orphan a heading at bottom of page
        y += (isLatex ? 3.2 : 4.0) * sc;
        if (isEdit) {
            // Subtle accent pill bar to the left of the heading
            pdf.setFillColor(...accent);
            pdf.rect(M, y + 0.8 * sc, 2.2, h * 0.76, 'F');
            setF(sz, true, false, accent);
            pdf.text(cvCleanAscii(title).toUpperCase(), M + 4.2, y + h * 0.78);
            y += h + 0.6 * sc;
            pdf.setDrawColor(...tintRgb(accent, 0.75));
            pdf.setLineWidth(0.3);
            pdf.line(M, y, M + W, y);
            y += 2.2 * sc;
        } else {
            setF(sz, true, false, isLatex ? dark : accent);
            pdf.text(cvCleanAscii(title).toUpperCase(), M, y + h * 0.78);
            y += h + 0.4 * sc;
            pdf.setDrawColor(...(isLatex ? dark : accent));
            pdf.setLineWidth(isLatex ? 0.35 : 0.4);
            pdf.line(M, y, M + W, y);
            y += 2.0 * sc;
        }
    };

    const drawBullet = (text, sz = 9.8, indent = 5.5) => {
        setF(sz, false, false, bodyRgb);
        const h = lh(sz);
        const lines = pdf.splitTextToSize(cvCleanAscii(text), W - indent);
        lines.forEach((l, idx) => {
            ensure(h);
            if (idx === 0) {
                // Crisp vector dot (looks human-typeset and ATS-invisible; never garbles!)
                pdf.setFillColor(...(isEdit ? accent : dark));
                pdf.circle(M + 2.2, y + h * 0.52, 0.55 * sc, 'F');
            }
            pdf.text(l, M + indent, y + h * 0.78);
            y += h;
        });
        y += 0.5 * sc;
    };

    // ==================== HEADER ====================
    const p = model.personal;
    const nameStr = cvCleanAscii(p.fullName || p.name);
    const subStr = cvCleanAscii([p.headline, p.availability].filter(Boolean).join('  |  '));
    const hasPhoto = opts.photo && opts.showPhoto && isEdit;
    const textW = hasPhoto ? W - 26 : W;

    if (isLatex) {
        setF(20, true, false, dark);
        const nh = lh(20);
        pdf.text(nameStr, 105, y + nh * 0.76, { align: 'center' });
        y += nh + 0.5;
        if (subStr) {
            setF(10.5, false, true, muted);
            const sh = lh(10.5);
            pdf.text(subStr, 105, y + sh * 0.78, { align: 'center' });
            y += sh + 0.8;
        }
        drawLinkRow(p.contactLinks, 9.2, true, '  |  ');
        y += 1.0 * sc;
    } else {
        const startY = y;
        setF(isEdit ? 21 : 19, true, false, dark);
        const nh = lh(isEdit ? 21 : 19);
        const nameLines = pdf.splitTextToSize(nameStr, textW);
        nameLines.forEach(l => { pdf.text(l, M, y + nh * 0.76); y += nh; });
        y += 0.6 * sc;
        if (subStr) {
            setF(10.5, true, false, accent);
            const sh = lh(10.5);
            pdf.splitTextToSize(subStr, textW).forEach(l => { pdf.text(l, M, y + sh * 0.78); y += sh; });
            y += 1.4 * sc;
        }
        if (hasPhoto) {
            try { pdf.addImage(opts.photo.circle, 'PNG', M + W - 22, startY, 22, 22); } catch (_) { }
            if (y < startY + 23) y = startY + 23;
        }
        drawLinkRow(p.contactLinks, 9.0, false, '   |   ');
        y += 1.2 * sc;
        if (!isEdit) {
            pdf.setDrawColor(210, 216, 226);
            pdf.setLineWidth(0.3);
            pdf.line(M, y, M + W, y);
            y += 1.2 * sc;
        }
    }

    // ==================== SUMMARY ====================
    if (model.summary) {
        drawHeading('Professional Summary');
        drawPara(model.summary, 9.8, { gapAfter: 1.2 });
    }

    // ==================== EDUCATION (Top of Page 1, inline contiguous dates — never detaches in ATS/OCR) ====================
    if (model.education.length) {
        drawHeading('Education');
        model.education.forEach(e => {
            const sz = 10.0;
            const h = lh(sz);
            ensure(h * 2.2);
            const degTxt = cvCleanAscii(e.degree);
            const subLine = cvCleanAscii([e.institution, e.period].filter(Boolean).join('  |  '));
            setF(sz, true, false, dark);
            pdf.splitTextToSize(degTxt, W).forEach(l => { ensure(h); pdf.text(l, M, y + h * 0.78); y += h; });
            setF(9.3, false, true, muted);
            const ih = lh(9.3);
            pdf.splitTextToSize(subLine, W).forEach(l => { ensure(ih); pdf.text(l, M, y + ih * 0.78); y += ih; });
            y += 1.4 * sc;
        });
    }

    // ==================== SKILLS ====================
    if (model.skills.length) {
        drawHeading('Technical Skills');
        const sz = 9.7;
        const h = lh(sz);
        model.skills.forEach(g => {
            setF(sz, true, false, dark);
            const label = cvCleanAscii(g.category) + ': ';
            const lw = pdf.getTextWidth(label);
            setF(sz, false, false, bodyRgb);
            const val = cvCleanAscii(g.items.join(', '));
            const firstW = Math.max(40, W - lw);
            const lines = pdf.splitTextToSize(val, firstW);
            ensure(h * Math.min(2, lines.length));
            lines.forEach((l, idx) => {
                ensure(h);
                if (idx === 0) {
                    setF(sz, true, false, dark);
                    pdf.text(label, M, y + h * 0.78);
                    setF(sz, false, false, bodyRgb);
                    pdf.text(l, M + lw, y + h * 0.78);
                } else {
                    pdf.text(l, M + lw, y + h * 0.78);
                }
                y += h;
            });
            y += 0.7 * sc;
        });
    }

    // ==================== PROJECTS (Above Work Experience — never splits a project across pages!) ====================
    if (model.projects.length) {
        drawHeading('Projects');
        const measureProjH = pr => {
            const sz = 10.2, h = lh(sz), th = lh(9.2), bh = lh(9.6), lkh = lh(8.8);
            const fullTitle = pr.period ? `${cvCleanAscii(pr.name)} | ${cvCleanAscii(pr.period)}` : cvCleanAscii(pr.name);
            setF(sz, true, false, dark);
            let total = pdf.splitTextToSize(fullTitle, W).length * h;
            const techTxt = cvCleanAscii(pr.technologies.join(', '));
            if (techTxt) {
                setF(9.2, false, true, isEdit ? accent : muted);
                total += pdf.splitTextToSize('Tech Stack: ' + techTxt, W).length * th + 0.4 * sc;
            }
            setF(9.6, false, false, bodyRgb);
            pr.bullets.forEach(b => { total += pdf.splitTextToSize(cvCleanAscii(b), W - 5.5).length * bh + 0.5 * sc; });
            if (pr.links.length) total += lkh;
            return total + 1.8 * sc;
        };
        model.projects.forEach(pr => {
            const blockH = measureProjH(pr);
            if (blockH < BOT - TOP) ensure(blockH);
            const sz = 10.2;
            const h = lh(sz);
            const nameTxt = cvCleanAscii(pr.name);
            const perTxt = cvCleanAscii(pr.period);
            const techTxt = cvCleanAscii(pr.technologies.join(', '));
            setF(sz, true, false, dark);
            const fullTitle = perTxt ? `${nameTxt}  |  ${perTxt}` : nameTxt;
            pdf.splitTextToSize(fullTitle, W).forEach(l => { ensure(h); pdf.text(l, M, y + h * 0.78); y += h; });
            if (techTxt) {
                setF(9.2, false, true, isEdit ? accent : muted);
                const th = lh(9.2);
                pdf.splitTextToSize('Tech Stack: ' + techTxt, W).forEach(l => {
                    ensure(th);
                    pdf.text(l, M, y + th * 0.78);
                    y += th;
                });
                y += 0.4 * sc;
            }
            pr.bullets.forEach(b => drawBullet(b, 9.6));
            if (pr.links.length) {
                const linkItems = pr.links.map(l => ({
                    type: l.label === 'GitHub' ? 'github' : (l.label === 'Video Demo' ? 'video' : 'link'),
                    label: cvShortLinkLabel(l),
                    url: l.url
                }));
                drawLinkRow(linkItems, 8.8, false, '   |   ');
            }
            y += 1.8 * sc;
        });
    }

    // ==================== WORK EXPERIENCE (Never splits a job entry across pages!) ====================
    if (model.experience.length) {
        drawHeading('Work Experience');
        model.experience.forEach(e => {
            const sz = 10.2, h = lh(sz), oh = lh(9.3), bh = lh(9.7);
            setF(sz, true, false, dark);
            let blockH = pdf.splitTextToSize(cvCleanAscii(e.role), W).length * h;
            const orgDate = cvCleanAscii([e.organization, e.period].filter(Boolean).join('  |  '));
            setF(9.3, false, true, isEdit ? accent : muted);
            blockH += pdf.splitTextToSize(orgDate, W).length * oh + 0.5 * sc;
            setF(9.7, false, false, bodyRgb);
            e.bullets.forEach(b => { blockH += pdf.splitTextToSize(cvCleanAscii(b), W - 5.5).length * bh + 0.5 * sc; });
            if (blockH < BOT - TOP) ensure(blockH);

            setF(sz, true, false, dark);
            pdf.splitTextToSize(cvCleanAscii(e.role), W).forEach(l => { ensure(h); pdf.text(l, M, y + h * 0.78); y += h; });
            setF(9.3, false, true, isEdit ? accent : muted);
            pdf.splitTextToSize(orgDate, W).forEach(l => { ensure(oh); pdf.text(l, M, y + oh * 0.78); y += oh; });
            y += 0.5 * sc;
            e.bullets.forEach(b => drawBullet(b, 9.7));
            y += 1.4 * sc;
        });
    }

    // ==================== LEADERSHIP & ACTIVITIES ====================
    if (model.activities.length) {
        drawHeading('Leadership and Activities');
        model.activities.forEach(a => {
            const sz = 10.0;
            const h = lh(sz);
            ensure(h * 2.6);
            setF(sz, true, false, dark);
            pdf.splitTextToSize(cvCleanAscii(a.role), W).forEach(l => { ensure(h); pdf.text(l, M, y + h * 0.78); y += h; });
            const orgPer = cvCleanAscii([a.organization, a.period].filter(Boolean).join('  |  '));
            if (orgPer) {
                setF(9.2, false, true, muted);
                const oh = lh(9.2);
                pdf.splitTextToSize(orgPer, W).forEach(l => { ensure(oh); pdf.text(l, M, y + oh * 0.78); y += oh; });
            }
            a.bullets.forEach(b => drawBullet(b, 9.6));
            y += 1.2 * sc;
        });
    }

    // ==================== SOFT SKILLS & LANGUAGES ====================
    if (model.softSkills.length) {
        drawHeading('Soft Skills');
        drawPara(model.softSkills.join('  |  '), 9.6, { gapAfter: 1.0 });
    }
    if (model.languages.length) {
        drawHeading('Languages');
        drawPara(model.languages.map(l => `${l.name}${l.level ? ' (' + l.level + ')' : ''}`).join('   |   '), 9.6, { gapAfter: 1.0 });
    }

    // ==================== REFERENCES ====================
    if (model.meta.refMode === 'request') {
        drawHeading('References');
        drawPara('References available upon request.', 9.6, { i: true, rgb: muted, gapAfter: 0.5 });
    } else if (model.meta.refMode === 'full' && model.references.length) {
        drawHeading('References');
        // Render 2 referees side-by-side cleanly if 2 exist
        const refs = model.references;
        if (refs.length === 2) {
            const colW = (W - 8) / 2;
            const startY = y;
            const drawRefCol = (r, x0) => {
                let cy = startY;
                const rh = lh(9.0);
                setF(9.8, true, false, dark);
                pdf.text(cvCleanAscii(r.name), x0, cy + rh * 0.78); cy += lh(9.8);
                [r.position, r.department, r.organization, r.phone].filter(Boolean).forEach(line => {
                    setF(8.8, false, false, bodyRgb);
                    pdf.splitTextToSize(cvCleanAscii(line), colW).forEach(l => { pdf.text(l, x0, cy + rh * 0.78); cy += rh; });
                });
                if (r.email) {
                    setF(8.8, false, false, linkRgb);
                    drawLink('Email: ' + r.email, x0, cy + rh * 0.78, 'mailto:' + r.email, 8.8);
                    cy += rh;
                }
                if (r.web) {
                    setF(8.8, false, false, linkRgb);
                    drawLink('Web: ' + r.web, x0, cy + rh * 0.78, cvNormUrl(r.web), 8.8);
                    cy += rh;
                }
                return cy;
            };
            ensure(36 * sc);
            const yL = drawRefCol(refs[0], M);
            const yR = drawRefCol(refs[1], M + colW + 8);
            y = Math.max(yL, yR) + 1;
        } else {
            refs.forEach(r => {
                ensure(28 * sc);
                drawPara(r.name, 9.8, { b: true, rgb: dark, gapAfter: 0.3 });
                [r.position, r.department, r.organization, r.phone].filter(Boolean).forEach(line => drawPara(line, 9.0, { gapAfter: 0.2 }));
                if (r.email) drawLinkRow([{ label: 'Email: ' + r.email, url: 'mailto:' + r.email }], 9.0);
                if (r.web) drawLinkRow([{ label: 'Web: ' + r.web, url: cvNormUrl(r.web) }], 9.0);
                y += 1.5 * sc;
            });
        }
    }

    return { pdf, pages: pageNum, finalY: y, links: linksDrawn };
}

// ============================================================
// NORDIC SPLIT (Two-Column Vector PDF — Zero Overlap, Real Text, Real Links)
// ============================================================
function renderNordicSplitPDF(jsPDFCtor, model, opts) {
    const accent = hexToRgb(model.meta.accent);
    const sideBg = tintRgb(accent, 0.93);
    const muted = [85, 95, 108];
    const dark = [18, 24, 34];
    const bodyRgb = [38, 44, 54];
    const sc = opts.scale || 1.0;
    const PT = 0.3528;

    const L_X = 13, L_W = 117; // Left main column (mm)
    const R_X = 136, R_W = 63; // Right tinted sidebar (mm)
    const SIDE_BG_X = 132;
    const TOP = 14, BOT = 297 - 12;

    const pdf = new jsPDFCtor({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    let maxPage = 1;
    const linksDrawn = [];

    const paintBg = pg => {
        pdf.setPage(pg);
        pdf.setFillColor(...sideBg);
        pdf.rect(SIDE_BG_X, 0, 210 - SIDE_BG_X, 297, 'F');
        pdf.setFillColor(...accent);
        pdf.rect(0, 0, 210, 2.8, 'F');
    };
    paintBg(1);

    const ensurePage = pg => {
        while (maxPage < pg) {
            pdf.addPage('a4', 'portrait');
            maxPage++;
            paintBg(maxPage);
        }
        pdf.setPage(pg);
    };

    const lh = sz => sz * PT * 1.3 * sc;
    const setF = (sz, b = false, i = false, rgb = bodyRgb) => {
        pdf.setFont(opts.fontStyle === 'sans' ? 'helvetica' : 'times', b ? (i ? 'bolditalic' : 'bold') : (i ? 'italic' : 'normal'));
        pdf.setFontSize(sz * sc);
        pdf.setTextColor(...rgb);
    };

    const drawLink = (pg, txt, x, baseY, url, sz) => {
        const clean = cvCleanAscii(txt);
        const w = pdf.getTextWidth(clean);
        pdf.textWithLink(clean, x, baseY, { url });
        linksDrawn.push({ page: pg, text: clean, url, x, y: baseY - sz * PT * sc, w, h: sz * PT * sc });
        return w;
    };

    const useIcons = opts.showIcons === true;
    // Column cursor helper
    const makeCol = (x0, w) => {
        const c = { pg: 1, y: TOP };
        c.ensure = h => { if (c.y + h > BOT) { c.pg++; c.y = TOP; } ensurePage(c.pg); };
        c.heading = title => {
            const sz = 10;
            const h = lh(sz);
            c.ensure(16 * sc);
            c.y += 3.4 * sc;
            setF(sz, true, false, accent);
            pdf.text(cvCleanAscii(title).toUpperCase(), x0, c.y + h * 0.78);
            c.y += h + 0.5 * sc;
            pdf.setDrawColor(...accent);
            pdf.setLineWidth(0.35);
            pdf.line(x0, c.y, x0 + w, c.y);
            c.y += 2.0 * sc;
        };
        c.para = (txt, sz = 9.4, { b = false, i = false, rgb = bodyRgb, gap = 0.8 } = {}) => {
            setF(sz, b, i, rgb);
            const h = lh(sz);
            pdf.splitTextToSize(cvCleanAscii(txt), w).forEach(l => {
                c.ensure(h);
                pdf.text(l, x0, c.y + h * 0.78);
                c.y += h;
            });
            c.y += gap * sc;
        };
        c.bullet = (txt, sz = 9.3) => {
            setF(sz, false, false, bodyRgb);
            const h = lh(sz);
            const ind = 4.5;
            pdf.splitTextToSize(cvCleanAscii(txt), w - ind).forEach((l, idx) => {
                c.ensure(h);
                if (idx === 0) {
                    pdf.setFillColor(...accent);
                    pdf.circle(x0 + 1.6, c.y + h * 0.52, 0.5 * sc, 'F');
                }
                pdf.text(l, x0 + ind, c.y + h * 0.78);
                c.y += h;
            });
            c.y += 0.4 * sc;
        };
        c.linkLine = (label, url, sz = 8.6, iconType = '') => {
            setF(sz, false, false, accent);
            const h = lh(sz);
            const iconSz = sz * PT * sc * 0.92;
            const ind = (useIcons && iconType) ? (iconSz + 1.5 * sc) : 0;
            const lines = pdf.splitTextToSize(cvCleanAscii(label), w - ind);
            lines.forEach((l, idx) => {
                c.ensure(h);
                const base = c.y + h * 0.78;
                if (idx === 0 && useIcons && iconType) drawMonoIcon(pdf, iconType, x0, base - iconSz * 0.36, iconSz, accent);
                drawLink(c.pg, l, x0 + ind, base, url, sz);
                c.y += h;
            });
            c.y += 0.5 * sc;
        };
        return c;
    };

    const L = makeCol(L_X, L_W);
    const R = makeCol(R_X, R_W);

    // ==================== LEFT COLUMN ====================
    const p = model.personal;
    ensurePage(1);
    setF(18.5, true, false, dark);
    const nh = lh(18.5);
    pdf.splitTextToSize(cvCleanAscii(p.fullName || p.name), L_W).forEach(l => { pdf.text(l, L_X, L.y + nh * 0.76); L.y += nh; });
    L.y += 0.8 * sc;
    const sub = cvCleanAscii([p.headline, p.availability].filter(Boolean).join(' | '));
    if (sub) L.para(sub, 9.8, { b: true, rgb: accent, gap: 1.5 });

    if (model.summary) { L.heading('Professional Summary'); L.para(model.summary, 9.4, { gap: 1.0 }); }

    if (model.projects.length) {
        L.heading('Projects');
        model.projects.forEach(pr => {
            const estH = 12 * sc + pr.bullets.reduce((s, b) => s + Math.ceil(b.length / 68) * lh(9.2) + 0.5 * sc, 0) + pr.links.length * lh(8.4);
            if (estH < BOT - TOP) L.ensure(estH);
            L.para(pr.name, 9.9, { b: true, rgb: dark, gap: 0.2 });
            if (pr.period) L.para(pr.period, 8.6, { i: true, rgb: muted, gap: 0.2 });
            if (pr.technologies.length) L.para('Tech: ' + pr.technologies.join(', '), 8.8, { i: true, rgb: accent, gap: 0.6 });
            pr.bullets.forEach(b => L.bullet(b, 9.2));
            pr.links.forEach(l => L.linkLine(cvShortLinkLabel(l), l.url, 8.4, l.label === 'GitHub' ? 'github' : (l.label === 'Video Demo' ? 'video' : 'link')));
            L.y += 1.6 * sc;
        });
    }

    if (model.experience.length) {
        L.heading('Work Experience');
        model.experience.forEach(e => {
            L.ensure(15 * sc);
            L.para(e.role, 9.9, { b: true, rgb: dark, gap: 0.2 });
            L.para(`${e.organization}${e.period ? '  |  ' + e.period : ''}`, 8.9, { i: true, rgb: accent, gap: 0.7 });
            e.bullets.forEach(b => L.bullet(b, 9.2));
            L.y += 1.4 * sc;
        });
    }

    if (model.activities.length) {
        L.heading('Leadership and Activities');
        model.activities.forEach(a => {
            L.ensure(14 * sc);
            L.para(a.role, 9.7, { b: true, rgb: dark, gap: 0.2 });
            L.para([a.organization, a.period].filter(Boolean).join(' | '), 8.8, { i: true, rgb: muted, gap: 0.5 });
            a.bullets.forEach(b => L.bullet(b, 9.1));
            L.y += 1.2 * sc;
        });
    }

    // ==================== RIGHT SIDEBAR ====================
    ensurePage(1);
    if (opts.photo && opts.showPhoto) {
        try {
            pdf.addImage(opts.photo.circle, 'PNG', R_X + (R_W - 28) / 2, R.y, 28, 28);
            R.y += 31;
        } catch (_) { }
    } else {
        // Crisp vector monogram badge
        const toks = (p.fullName || p.name || 'SR').split(/\s+/).filter(Boolean);
        const init = ((toks[0] || '')[0] || '') + ((toks[toks.length - 1] || '')[0] || '');
        const cx = R_X + R_W / 2, cy = R.y + 11;
        pdf.setFillColor(...accent);
        pdf.circle(cx, cy, 10.5, 'F');
        setF(13, true, false, [255, 255, 255]);
        pdf.text(init.toUpperCase(), cx, cy + 1.6, { align: 'center' });
        R.y += 24;
    }

    R.heading('Contact');
    p.contactLinks.forEach(c => {
        if (c.url) {
            R.linkLine(c.label, c.url, 8.5, c.type);
            R.y += 0.4 * sc;
        } else {
            const h = lh(8.5), iconSz = 8.5 * PT * sc * 0.92, ind = useIcons ? (iconSz + 1.5 * sc) : 0;
            R.ensure(h);
            const base = R.y + h * 0.78;
            if (useIcons) drawMonoIcon(pdf, c.type, R_X, base - iconSz * 0.36, iconSz, accent);
            setF(8.5, false, false, dark);
            pdf.text(cvCleanAscii(c.label), R_X + ind, base);
            R.y += h + 0.9 * sc;
        }
    });

    if (model.education.length) {
        R.heading('Education');
        model.education.forEach(e => {
            R.ensure(14 * sc);
            R.para(e.degree, 9.2, { b: true, rgb: dark, gap: 0.2 });
            R.para(e.institution, 8.6, { rgb: accent, gap: 0.2 });
            if (e.period) R.para(e.period, 8.2, { i: true, rgb: muted, gap: 1.2 });
        });
    }

    if (model.skills.length) {
        R.heading('Technical Skills');
        model.skills.forEach(g => {
            R.ensure(10 * sc);
            R.para(g.category, 8.9, { b: true, rgb: dark, gap: 0.2 });
            R.para(g.items.join(', '), 8.4, { rgb: bodyRgb, gap: 1.2 });
        });
    }

    if (model.softSkills.length) {
        R.heading('Soft Skills');
        R.para(model.softSkills.join(', '), 8.5, { rgb: bodyRgb, gap: 1.0 });
    }

    if (model.languages.length) {
        R.heading('Languages');
        model.languages.forEach(l => R.para(`${l.name}${l.level ? ' - ' + l.level : ''}`, 8.6, { rgb: bodyRgb, gap: 0.4 }));
    }

    if (model.meta.refMode === 'request') {
        R.heading('References');
        R.para('Available upon request.', 8.5, { i: true, rgb: muted, gap: 0.5 });
    } else if (model.meta.refMode === 'full' && model.references.length) {
        R.heading('References');
        model.references.forEach(r => {
            R.ensure(22 * sc);
            R.para(r.name, 9.0, { b: true, rgb: dark, gap: 0.2 });
            [r.position, r.organization, r.phone].filter(Boolean).forEach(line => R.para(line, 8.1, { rgb: bodyRgb, gap: 0.2 }));
            if (r.email) R.linkLine(r.email, 'mailto:' + r.email, 8.1);
            R.y += 1.0 * sc;
        });
    }

    return { pdf, pages: maxPage, finalY: Math.max(L.y, R.y), links: linksDrawn };
}

// ============================================================
// PUBLIC PDF ENTRYPOINT — Auto-fits to requested Page Target (1 or 2 pages)
// ============================================================
function cvGeneratePDFDoc(jsPDFCtor, model, opts = {}) {
    const renderer = model.meta.template === 'nordic-split' ? renderNordicSplitPDF : renderSingleColPDF;
    const target = model.meta.pageTarget; // 1 | 2 | 0 (auto)
    let res = renderer(jsPDFCtor, model, { ...opts, scale: 1.0 });

    if (target && res.pages > target) {
        // Step down gently until content fits cleanly within the target page count (floor 0.78 for crisp readability)
        for (const sc of [0.95, 0.90, 0.86, 0.82, 0.78]) {
            res = renderer(jsPDFCtor, model, { ...opts, scale: sc });
            if (res.pages <= target) break;
        }
    }

    const p = model.personal;
    res.pdf.setProperties({
        title: `${cvCleanAscii(p.fullName || p.name)} - CV${model.meta.targetRole ? ' - ' + cvCleanAscii(model.meta.targetRole) : ''}`,
        subject: cvCleanAscii(model.meta.targetRole || 'Curriculum Vitae'),
        author: cvCleanAscii(p.fullName || p.name),
        keywords: model.skills.flatMap(g => g.items).slice(0, 20).map(cvCleanAscii).join(', ')
    });
    return res;
}

// ============================================================
// COVER LETTER VECTOR PDF (Matches CV Accent & Typography, 1 Page)
// ============================================================
function cvGenerateCoverLetterPDF(jsPDFCtor, model, opts = {}) {
    const tpl = model.meta.template;
    const isLatex = tpl === 'overleaf-jake';
    const fam = (isLatex || opts.fontStyle !== 'sans') ? 'times' : 'helvetica';
    const useIcons = opts.showIcons === true;
    const accent = isLatex ? [15, 23, 42] : hexToRgb(model.meta.accent);
    const dark = [18, 24, 34];
    const body = [38, 44, 54];
    const muted = [90, 100, 112];
    const M = 20, W = 210 - 2 * M, PT = 0.3528;

    const pdf = new jsPDFCtor({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
    let y = 18;
    const linksDrawn = [];

    if (!isLatex) {
        pdf.setFillColor(...accent);
        pdf.rect(0, 0, 210, 3.2, 'F');
    }

    const lh = sz => sz * PT * 1.45;
    const setF = (sz, b = false, i = false, rgb = body) => {
        pdf.setFont(fam, b ? (i ? 'bolditalic' : 'bold') : (i ? 'italic' : 'normal'));
        pdf.setFontSize(sz);
        pdf.setTextColor(...rgb);
    };

    // Header
    const p = model.personal;
    setF(19, true, false, dark);
    pdf.text(cvCleanAscii(p.fullName || p.name), M, y + lh(19) * 0.7);
    y += lh(19);
    setF(10.5, true, false, accent);
    pdf.text(cvCleanAscii(p.headline || ''), M, y + lh(10.5) * 0.7);
    y += lh(10.5) + 1.5;

    // Clickable contact line with monochrome vector icons
    const sep = '   |   ';
    setF(9.0, false, false, muted);
    const sw = pdf.getTextWidth(sep);
    const ch = lh(9.0);
    const iconSz = 9.0 * PT * 0.92, iconGap = 1.3;
    let x = M;
    p.contactLinks.forEach((c, idx) => {
        const txt = cvCleanAscii(c.label);
        const tw = pdf.getTextWidth(txt);
        const iw = useIcons ? (iconSz + iconGap) : 0;
        const w = iw + tw;
        if (x > M && x + w > M + W) { x = M; y += ch; }
        const base = y + ch * 0.72;
        if (useIcons) {
            drawMonoIcon(pdf, c.type, x, base - iconSz * 0.36, iconSz, isLatex ? dark : accent);
            x += iw;
        }
        if (c.url) {
            setF(9.0, false, false, accent);
            pdf.textWithLink(txt, x, base, { url: c.url });
            linksDrawn.push({ page: 1, text: txt, url: c.url, x, y, w: tw, h: ch });
        } else {
            setF(9.0, false, false, muted);
            pdf.text(txt, x, base);
        }
        x += tw;
        if (idx < p.contactLinks.length - 1) {
            setF(9.0, false, false, [160, 168, 180]);
            pdf.text(sep, x, base);
            x += sw;
        }
    });
    y += ch + 3;
    pdf.setDrawColor(...accent);
    pdf.setLineWidth(0.45);
    pdf.line(M, y, M + W, y);
    y += 9;

    // Date & Recipient
    const cl = model.coverLetter;
    setF(10, false, false, muted);
    pdf.text(cvCleanAscii(cl.date), M, y); y += 7;
    setF(10.5, true, false, dark);
    pdf.text(cvCleanAscii(cl.recipient), M, y); y += 5;
    if (cl.company) {
        setF(10, false, false, body);
        pdf.text(cvCleanAscii(cl.company), M, y); y += 5;
    }
    y += 4;
    if (cl.subject) {
        setF(10.5, true, false, accent);
        pdf.text(cvCleanAscii('Re: ' + cl.subject), M, y); y += 8;
    }
    setF(10.5, false, false, dark);
    pdf.text(cvCleanAscii(cl.salutation), M, y); y += 7;

    // Paragraphs with auto-linked URLs
    const ph = lh(10.3);
    cl.paragraphs.forEach(para => {
        setF(10.3, false, false, body);
        const clean = cvCleanAscii(para);
        const lines = pdf.splitTextToSize(clean, W);
        lines.forEach(l => {
            // If line contains a URL, link it cleanly
            const m = l.match(/(https?:\/\/[^\s),]+|(?:somidud\.github\.io|github\.com\/somidud))/);
            if (m) {
                const idx = l.indexOf(m[0]);
                const pre = l.slice(0, idx), urlTxt = m[0], post = l.slice(idx + urlTxt.length);
                let cx = M;
                setF(10.3, false, false, body);
                if (pre) { pdf.text(pre, cx, y); cx += pdf.getTextWidth(pre); }
                const href = cvNormUrl(urlTxt);
                setF(10.3, false, false, accent);
                const uw = pdf.getTextWidth(urlTxt);
                pdf.textWithLink(urlTxt, cx, y, { url: href });
                linksDrawn.push({ page: 1, text: urlTxt, url: href, x: cx, y: y - ph * 0.7, w: uw, h: ph });
                cx += uw;
                setF(10.3, false, false, body);
                if (post) pdf.text(post, cx, y);
            } else {
                pdf.text(l, M, y);
            }
            y += ph;
        });
        y += 3.8;
    });

    y += 4;
    setF(10.3, false, false, dark);
    pdf.text(cvCleanAscii(cl.closing), M, y); y += 8;
    setF(11.5, true, false, dark);
    pdf.text(cvCleanAscii(cl.signature), M, y);

    pdf.setProperties({
        title: `${cvCleanAscii(p.fullName || p.name)} - Cover Letter`,
        author: cvCleanAscii(p.fullName || p.name)
    });
    return { pdf, pages: 1, links: linksDrawn };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { cvGeneratePDFDoc, cvGenerateCoverLetterPDF };
}

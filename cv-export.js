'use strict';
// ============================================================
// CV EXPORTERS — All built strictly from the pure Structured JSON Model
//  • Native OpenXML Word (.docx) for BOTH CV and Cover Letter (real hyperlinks!)
//  • Overleaf-ready LaTeX (.tex) + 1-click "Open in Overleaf"
//  • Live HTML Preview matching all 4 vector templates + Cover Letter
//  • Structured JSON download/copy
// ============================================================

function cvXmlEsc(s) {
    return cvCleanAscii(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function cvTexEsc(s) {
    return cvCleanAscii(s)
        .replace(/\\/g, '\\textbackslash{}')
        .replace(/([&%$#_{}])/g, '\\$1')
        .replace(/~/g, '\\textasciitilde{}')
        .replace(/\^/g, '\\textasciicircum{}');
}

// ============================================================
// 1. NATIVE WORD (.docx) — CV + Cover Letter
// ============================================================
async function cvBuildDocxBlob(JSZipCtor, model, mode = 'cv') {
    const links = [];
    const rid = url => {
        let i = links.indexOf(url);
        if (i < 0) { links.push(url); i = links.length - 1; }
        return 'rId' + (10 + i);
    };
    const accentHex = String(model.meta.accent || '#1b365d').replace('#', '').toUpperCase();
    const isSerif = model.meta.template === 'overleaf-jake';
    const fontName = isSerif ? 'Georgia' : 'Calibri';

    const run = (t, o = {}) => `<w:r><w:rPr>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}</w:rPr><w:t xml:space="preserve">${cvXmlEsc(t)}</w:t></w:r>`;
    const hl = (t, url, sz = 19) => `<w:hyperlink r:id="${rid(url)}" w:history="1"><w:r><w:rPr><w:rStyle w:val="Hyperlink"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${cvXmlEsc(t)}</w:t></w:r></w:hyperlink>`;
    const P = (runs, o = {}) => `<w:p><w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ''}${o.keep ? '<w:keepNext/>' : ''}${o.bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ''}${o.tab ? '<w:tabs><w:tab w:val="right" w:pos="9906"/></w:tabs>' : ''}${o.align ? `<w:jc w:val="${o.align}"/>` : ''}<w:spacing w:before="${o.before || 0}" w:after="${o.after ?? 40}"/></w:pPr>${runs}</w:p>`;

    const inlineLinks = (items, sz = 19) => items.map((it, k) => (k ? run('  |  ', { sz, color: '888888' }) : '') + (it.url ? hl(it.label, it.url, sz) : run(it.label, { sz }))).join('');

    let body = '';
    const p = model.personal;

    if (mode === 'cover') {
        const cl = model.coverLetter;
        body += P(run(p.fullName || p.name), { style: 'Title', after: 20 });
        if (p.headline) body += P(run(p.headline, { b: true, sz: 22, color: accentHex }), { after: 40 });
        body += P(inlineLinks(p.contactLinks, 19), { after: 180 });
        body += P(run(cl.date, { sz: 20, color: '555555' }), { after: 120 });
        body += P(run(cl.recipient, { b: true, sz: 21 }), { after: 20 });
        if (cl.company) body += P(run(cl.company, { sz: 20 }), { after: 80 });
        if (cl.subject) body += P(run('Re: ' + cl.subject, { b: true, sz: 21, color: accentHex }), { before: 60, after: 120 });
        body += P(run(cl.salutation, { sz: 21 }), { after: 100 });
        cl.paragraphs.forEach(para => {
            const parts = para.split(/(https?:\/\/[^\s),]+|somidud\.github\.io|github\.com\/somidud)/);
            const runs = parts.filter(Boolean).map(seg => /^(https?:\/\/|somidud\.github\.io|github\.com\/somidud)/.test(seg) ? hl(seg, cvNormUrl(seg), 21) : run(seg, { sz: 21 })).join('');
            body += P(runs, { after: 120 });
        });
        body += P(run(cl.closing, { sz: 21 }), { before: 120, after: 160 });
        body += P(run(cl.signature, { b: true, sz: 22 }), { after: 40 });
    } else {
        const align = isSerif ? 'center' : undefined;
        const primaryContact = ['location', 'phone', 'email'].map(t => p.contactLinks.find(c => c.type === t)).filter(Boolean);
        const profileLinks = ['linkedin', 'github', 'portfolio'].map(t => p.contactLinks.find(c => c.type === t)).filter(Boolean);
        body += P(run(p.fullName || p.name), { style: 'Title', align, after: 20 });
        if (primaryContact.length) body += P(inlineLinks(primaryContact, 19), { align, after: 20 });
        if (profileLinks.length) body += P(inlineLinks(profileLinks, 18), { align, after: 40 });
        const sub = [p.headline, p.availability].filter(Boolean).join(' | ');
        if (sub) body += P(run(sub, { b: !isSerif, i: isSerif, sz: 20, color: isSerif ? '333333' : accentHex }), { align, after: 80 });

        if (model.summary) {
            body += P(run('Professional Summary'), { style: 'Heading1' });
            body += P(run(model.summary), { after: 60 });
        }
        if (model.education.length) {
            body += P(run('Education'), { style: 'Heading1' });
            model.education.forEach(e => {
                body += P(run(e.degree, { b: true }) + (e.period ? '<w:r><w:tab/></w:r>' + run(e.period, { i: true, color: '555555' }) : ''), { tab: true, keep: true, before: 60, after: 10 });
                body += P(run(e.institution, { color: '444444', sz: 19 }), { after: 30 });
            });
        }
        if (model.skills.length) {
            body += P(run('Technical Skills'), { style: 'Heading1' });
            model.skills.forEach(g => {
                body += P(run(g.category + ': ', { b: true }) + run(g.items.join(', ')), { after: 30 });
            });
        }
        if (model.experience.length) {
            body += P(run('Work Experience'), { style: 'Heading1' });
            model.experience.forEach(e => {
                body += P(run(e.role, { b: true }) + (e.period ? '<w:r><w:tab/></w:r>' + run(e.period, { i: true, color: '555555' }) : ''), { tab: true, keep: true, before: 80, after: 10 });
                if (e.organization) body += P(run(e.organization, { i: true, color: '444444', sz: 19 }), { keep: true, after: 20 });
                e.bullets.forEach(b => { body += P(run(b), { bullet: true, after: 20 }); });
            });
        }
        if (model.projects.length) {
            body += P(run('Projects'), { style: 'Heading1' });
            model.projects.forEach(pr => {
                body += P(run(pr.name, { b: true }) + (pr.period ? '<w:r><w:tab/></w:r>' + run(pr.period, { i: true, sz: 18, color: '555555' }) : ''), { tab: true, keep: true, before: 80, after: 15 });
                if (pr.technologies.length) body += P(run('Tech Stack: ' + pr.technologies.join(', '), { i: true, sz: 19, color: '444444' }), { keep: true, after: 20 });
                pr.bullets.forEach(b => { body += P(run(b), { bullet: true, after: 15 }); });
                if (pr.links.length) body += P(inlineLinks(pr.links.map(l => ({ label: cvShortLinkLabel(l), url: l.url })), 18), { after: 40 });
            });
        }
        if (model.activities.length) {
            body += P(run('Leadership and Activities'), { style: 'Heading1' });
            model.activities.forEach(a => {
                body += P(run(`${a.role} - ${a.organization}`, { b: true }) + (a.period ? '<w:r><w:tab/></w:r>' + run(a.period, { i: true, color: '555555' }) : ''), { tab: true, keep: true, before: 60, after: 15 });
                a.bullets.forEach(b => { body += P(run(b), { bullet: true, after: 15 }); });
            });
        }
        if (model.softSkills.length) {
            body += P(run('Soft Skills'), { style: 'Heading1' });
            body += P(run(model.softSkills.join('  |  ')), { after: 40 });
        }
        if (model.languages.length) {
            body += P(run('Languages'), { style: 'Heading1' });
            body += P(run(model.languages.map(l => `${l.name}${l.level ? ' (' + l.level + ')' : ''}`).join('  |  ')), { after: 40 });
        }
        if (model.meta.refMode === 'request') {
            body += P(run('References'), { style: 'Heading1' });
            body += P(run('References available upon request.', { i: true, color: '555555' }), { after: 40 });
        } else if (model.meta.refMode === 'full' && model.references.length) {
            body += P(run('References'), { style: 'Heading1' });
            model.references.forEach(r => {
                body += P(run(r.name, { b: true }), { keep: true, before: 70, after: 10 });
                const titleOrg = [r.position, r.department, r.organization].filter(Boolean).join(', ');
                if (titleOrg) body += P(run(titleOrg, { sz: 19 }), { after: 10 });
                const cBits = [r.phone, r.email].filter(Boolean).join('  |  ');
                if (cBits) body += P(run(cBits, { sz: 18, color: '555555' }), { after: 25 });
            });
        }
    }

    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const z = new JSZipCtor();
    z.file('[Content_Types].xml', head + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>');
    z.file('_rels/.rels', head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/_rels/document.xml.rels', head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>' + links.map((u, i) => `<Relationship Id="rId${10 + i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${cvXmlEsc(u)}" TargetMode="External"/>`).join('') + '</Relationships>');
    z.file('word/document.xml', head + `<w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="900" w:right="950" w:bottom="900" w:left="950" w:header="450" w:footer="450" w:gutter="0"/></w:sectPr></w:body></w:document>`);
    z.file('word/styles.xml', head + `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${fontName}" w:hAnsi="${fontName}" w:cs="${fontName}" w:eastAsia="${fontName}"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="40" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:rPr><w:b/><w:sz w:val="38"/><w:szCs w:val="38"/><w:color w:val="121822"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="8" w:space="2" w:color="${isSerif ? '121822' : accentHex}"/></w:pBdr><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:caps/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="${isSerif ? '121822' : accentHex}"/></w:rPr></w:style>
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="${accentHex}"/><w:u w:val="single"/></w:rPr></w:style></w:styles>`);
    z.file('word/numbering.xml', head + `<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="&#8226;"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="220"/></w:pPr><w:rPr><w:rFonts w:ascii="${fontName}" w:hAnsi="${fontName}" w:cs="${fontName}"/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`);
    return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

// ============================================================
// 2. OVERLEAF / LATEX (.tex) GENERATOR (Compiles out of the box on Overleaf!)
// ============================================================
function cvBuildLatex(model) {
    const p = model.personal;
    const accentHex = String(model.meta.accent || '#1b365d').replace('#', '').toUpperCase();
    const isColor = model.meta.template !== 'overleaf-jake';
    const texHref = (url, label) => `\\href{${url.replace(/([#%])/g, '\\$1')}}{${cvTexEsc(label)}}`;

    const contactTex = p.contactLinks.map(c => c.url ? texHref(c.url, c.label) : cvTexEsc(c.label)).join(' \\,$|$\\, ');
    const lines = [
        '% ============================================================',
        '% Overleaf-Ready ATS Resume — Compiles with pdfLaTeX (default on Overleaf)',
        '% ============================================================',
        '\\documentclass[10.5pt,a4paper]{article}',
        '\\usepackage[margin=0.6in]{geometry}',
        '\\usepackage[T1]{fontenc}',
        '\\usepackage[utf8]{inputenc}',
        '\\usepackage{lmodern}',
        '\\usepackage{titlesec}',
        '\\usepackage{enumitem}',
        '\\usepackage{xcolor}',
        '\\usepackage[hidelinks]{hyperref}',
        '\\usepackage{tabularx}',
        '',
        `\\definecolor{accent}{HTML}{${isColor ? accentHex : '111827'}}`,
        '\\pagestyle{empty}',
        '\\setlength{\\parindent}{0pt}',
        '\\setlength{\\parskip}{2pt}',
        '\\titleformat{\\section}{\\large\\bfseries\\scshape\\color{accent}}{}{0em}{}[\\color{accent}\\titlerule]',
        '\\titlespacing*{\\section}{0pt}{10pt}{5pt}',
        '\\setlist[itemize]{leftmargin=1.4em, itemsep=2pt, topsep=2pt, parsep=0pt}',
        '',
        '\\begin{document}',
        '',
        '\\begin{center}',
        `  {\\LARGE\\bfseries ${cvTexEsc(p.fullName || p.name)}} \\\\[3pt]`,
        `  {\\normalsize\\color{accent}\\textit{${cvTexEsc([p.headline, p.availability].filter(Boolean).join(' | '))}}} \\\\[5pt]`,
        `  {\\small ${contactTex}}`,
        '\\end{center}',
        ''
    ];

    if (model.summary) {
        lines.push('\\section{Professional Summary}', cvTexEsc(model.summary), '');
    }
    if (model.education.length) {
        lines.push('\\section{Education}');
        model.education.forEach(e => {
            lines.push(`\\textbf{${cvTexEsc(e.degree)}} \\hfill \\textit{${cvTexEsc(e.period)}} \\\\`);
            lines.push(`${cvTexEsc(e.institution)} \\\\[4pt]`);
        });
        lines.push('');
    }
    if (model.skills.length) {
        lines.push('\\section{Technical Skills}', '\\begin{itemize}[leftmargin=0pt, label={}]');
        model.skills.forEach(g => lines.push(`  \\item \\textbf{${cvTexEsc(g.category)}:} ${cvTexEsc(g.items.join(', '))}`));
        lines.push('\\end{itemize}', '');
    }
    if (model.experience.length) {
        lines.push('\\section{Work Experience}');
        model.experience.forEach(e => {
            lines.push(`\\textbf{${cvTexEsc(e.role)}} \\hfill \\textit{${cvTexEsc(e.period)}} \\\\`);
            lines.push(`\\textit{${cvTexEsc(e.organization)}}`);
            if (e.bullets.length) {
                lines.push('\\begin{itemize}');
                e.bullets.forEach(b => lines.push(`  \\item ${cvTexEsc(b)}`));
                lines.push('\\end{itemize}');
            }
            lines.push('\\vspace{3pt}');
        });
        lines.push('');
    }
    if (model.projects.length) {
        lines.push('\\section{Projects}');
        model.projects.forEach(pr => {
            const rightMeta = [pr.period && `\\textit{${cvTexEsc(pr.period)}}`, pr.links.length && pr.links.map(l => texHref(l.url, l.label)).join(' $|$ ')].filter(Boolean).join(' \\,$|$\\, ');
            lines.push(`\\textbf{${cvTexEsc(pr.name)}} \\textit{(${cvTexEsc(pr.technologies.join(', '))})}${rightMeta ? ' \\hfill ' + rightMeta : ''}`);
            if (pr.bullets.length) {
                lines.push('\\begin{itemize}');
                pr.bullets.forEach(b => lines.push(`  \\item ${cvTexEsc(b)}`));
                lines.push('\\end{itemize}');
            }
            lines.push('\\vspace{3pt}');
        });
        lines.push('');
    }
    if (model.activities.length) {
        lines.push('\\section{Leadership and Activities}');
        model.activities.forEach(a => {
            lines.push(`\\textbf{${cvTexEsc(a.role)}} --- ${cvTexEsc(a.organization)} \\hfill \\textit{${cvTexEsc(a.period)}}`);
            if (a.bullets.length) {
                lines.push('\\begin{itemize}');
                a.bullets.forEach(b => lines.push(`  \\item ${cvTexEsc(b)}`));
                lines.push('\\end{itemize}');
            }
            lines.push('\\vspace{3pt}');
        });
        lines.push('');
    }
    if (model.softSkills.length) {
        lines.push('\\section{Soft Skills}', cvTexEsc(model.softSkills.join(' | ')), '');
    }
    if (model.languages.length) {
        lines.push('\\section{Languages}', cvTexEsc(model.languages.map(l => `${l.name}${l.level ? ' (' + l.level + ')' : ''}`).join(' | ')), '');
    }
    if (model.meta.refMode === 'request') {
        lines.push('\\section{References}', '\\textit{References available upon request.}', '');
    } else if (model.meta.refMode === 'full' && model.references.length) {
        lines.push('\\section{References}');
        model.references.forEach(r => {
            lines.push(`\\textbf{${cvTexEsc(r.name)}} \\\\`);
            [r.position, r.department, r.organization, r.phone].filter(Boolean).forEach(l => lines.push(`${cvTexEsc(l)} \\\\`));
            if (r.email) lines.push(`Email: ${texHref('mailto:' + r.email, r.email)} \\\\`);
            if (r.web) lines.push(`Web: ${texHref(cvNormUrl(r.web), r.web)} \\\\`);
            lines.push('\\vspace{4pt}');
        });
    }
    lines.push('\\end{document}');
    return lines.join('\n');
}

// ============================================================
// 3. LIVE HTML PREVIEW (Visually matches all 4 vector PDF templates + Cover Letter)
// ============================================================
function cvBuildPreviewHTML(model, opts = {}) {
    const p = model.personal;
    const tpl = model.meta.template;
    const a = tpl === 'overleaf-jake' ? '#111827' : model.meta.accent;
    const isLatex = tpl === 'overleaf-jake';
    const isEdit = tpl === 'editorial';
    const isSplit = tpl === 'nordic-split';
    const font = (isLatex || opts.fontStyle !== 'sans') ? "Georgia,'Times New Roman',serif" : "'Inter','Segoe UI',Arial,sans-serif";
    const escH = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const aTag = (url, label, color = a) => `<a href="${escH(url)}" target="_blank" rel="noopener" style="color:${color};text-decoration:none;border-bottom:1px solid ${color}40">${escH(label)}</a>`;
    const monoSvg = (type, color = a, sz = 12) => {
        const paths = {
            phone: '<rect x="5" y="2" width="14" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><line x1="9" y1="6" x2="15" y2="6" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="18" r="1" fill="currentColor"/>',
            email: '<rect x="2" y="4" width="20" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M22 6l-10 7L2 6" fill="none" stroke="currentColor" stroke-width="2"/>',
            location: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="3" fill="currentColor"/>',
            portfolio: '<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="12" cy="12" rx="4.5" ry="9.5" fill="none" stroke="currentColor" stroke-width="1.8"/><line x1="2.5" y1="12" x2="21.5" y2="12" stroke="currentColor" stroke-width="1.8"/>',
            linkedin: '<path fill="currentColor" d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M8.3 17.5V10.1H5.9V17.5H8.3M7.1 9.1C7.9 9.1 8.5 8.5 8.5 7.7C8.5 6.9 7.9 6.3 7.1 6.3C6.3 6.3 5.7 6.9 5.7 7.7C5.7 8.5 6.3 9.1 7.1 9.1M18.1 17.5V13.4C18.1 11.2 16.9 9.9 15 9.9C13.7 9.9 12.9 10.6 12.6 11.2V10.1H10.2V17.5H12.6V13.6C12.6 12.6 13.1 12 14 12C14.9 12 15.7 12.6 15.7 13.6V17.5H18.1Z"/>',
            github: '<path fill="currentColor" d="M12 2C6.48 2 2 6.58 2 12.26C2 16.8 4.87 20.65 8.84 22.01C9.34 22.1 9.52 21.79 9.52 21.52C9.52 21.28 9.51 20.47 9.51 19.61C6.73 20.22 6.14 18.24 6.14 18.24C5.69 17.07 5.03 16.76 5.03 16.76C4.12 16.12 5.1 16.14 5.1 16.14C6.1 16.21 6.63 17.19 6.63 17.19C7.52 18.76 8.97 18.31 9.54 18.04C9.63 17.38 9.89 16.93 10.17 16.68C7.95 16.42 5.62 15.54 5.62 11.61C5.62 10.49 6.01 9.58 6.65 8.86C6.55 8.6 6.2 7.56 6.75 6.15C6.75 6.15 7.59 5.87 9.5 7.2C10.3 6.97 11.15 6.86 12 6.86C12.85 6.86 13.7 6.97 14.5 7.2C16.41 5.87 17.25 6.15 17.25 6.15C17.8 7.56 17.45 8.6 17.35 8.86C17.99 9.58 18.38 10.49 18.38 11.61C18.38 15.55 16.04 16.42 13.82 16.67C14.18 16.99 14.5 17.61 14.5 18.57C14.5 19.95 14.49 21.06 14.49 21.52C14.49 21.8 14.67 22.11 15.18 22.01C19.14 20.65 22 16.8 22 12.26C22 6.58 17.52 2 12 2Z"/>',
            video: '<rect x="2" y="5" width="20" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><polygon points="10,9 16,12 10,15" fill="currentColor"/>',
            link: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
        };
        return `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" aria-hidden="true" style="color:${color};flex-shrink:0;vertical-align:middle">${paths[type] || paths.link}</svg>`;
    };
    const useIcons = opts.showIcons === true;
    const cBadge = (c, color = a) => `<span style="display:inline-flex;align-items:center;gap:4px;white-space:nowrap">${useIcons ? monoSvg(c.type, color, 12) : ''}${c.url ? aTag(c.url, c.label, color) : escH(c.label)}</span>`;
    const pBadge = (l, color = a) => `<span style="display:inline-flex;align-items:center;gap:4px;white-space:nowrap">${useIcons ? monoSvg(l.label === 'GitHub' ? 'github' : (l.label === 'Video Demo' ? 'video' : 'link'), color, 11) : ''}${aTag(l.url, cvShortLinkLabel(l), color)}</span>`;

    if (opts.view === 'cover') {
        const cl = model.coverLetter;
        const cRow = p.contactLinks.map(c => cBadge(c, a)).join(' <span style="color:#cbd5e1">|</span> ');
        const paras = cl.paragraphs.map(para => {
            const linked = escH(para).replace(/(https?:\/\/[^\s),]+|somidud\.github\.io|github\.com\/somidud)/g, m => aTag(cvNormUrl(m), m, a));
            return `<p style="margin:0 0 12px;line-height:1.65;color:#262c36">${linked}</p>`;
        }).join('');
        return `<div class="cvp-sheet" style="font-family:${font};${!isLatex ? `border-top:10px solid ${a};` : ''}padding:46px 54px;background:#fff;color:#121822">
            <div style="font-size:24px;font-weight:800;color:#121822">${escH(p.fullName)}</div>
            <div style="font-size:13px;font-weight:700;color:${a};margin-top:3px">${escH(p.headline)}</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px 14px;font-size:11.5px;margin-top:8px;color:#555;line-height:1.5">${p.contactLinks.map(c => cBadge(c, a)).join('')}</div>
            <div style="height:2px;background:${a};margin:14px 0 24px"></div>
            <div style="font-size:12px;color:#555;margin-bottom:18px">${escH(cl.date)}</div>
            <div style="font-size:13px;font-weight:700">${escH(cl.recipient)}</div>
            ${cl.company ? `<div style="font-size:12.5px;color:#333;margin-bottom:12px">${escH(cl.company)}</div>` : '<div style="height:10px"></div>'}
            <div style="font-size:13px;font-weight:700;color:${a};margin:8px 0 16px">Re: ${escH(cl.subject)}</div>
            <div style="font-size:13px;margin-bottom:14px">${escH(cl.salutation)}</div>
            <div style="font-size:12.5px">${paras}</div>
            <div style="margin-top:22px;font-size:13px">${escH(cl.closing)}</div>
            <div style="margin-top:26px;font-size:14px;font-weight:700">${escH(cl.signature)}</div>
        </div>`;
    }

    const H = title => isEdit
        ? `<div style="margin:18px 0 9px"><div style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:${a}"><span style="width:6px;height:14px;background:${a};display:inline-block;border-radius:1px"></span>${escH(title)}</div><div style="height:1px;background:${a}35;margin-top:4px"></div></div>`
        : `<div style="margin:16px 0 8px"><div style="font-size:12.5px;font-weight:800;letter-spacing:${isLatex ? '.06em' : '.08em'};text-transform:uppercase;color:${a}">${escH(title)}</div><div style="height:1.5px;background:${a};margin-top:3px"></div></div>`;

    const bullets = list => `<ul style="margin:3px 0 0;padding-left:18px;color:#262c36;line-height:1.48">${list.map(b => `<li style="margin-bottom:2px">${escH(b)}</li>`).join('')}</ul>`;

    if (isSplit) {
        const bgTint = a + '12';
        const toks = (p.fullName || 'SR').split(/\s+/).filter(Boolean);
        const init = ((toks[0] || '')[0] || '') + ((toks[toks.length - 1] || '')[0] || '');
        const avatar = opts.photo && opts.showPhoto
            ? `<img src="${opts.photo.circle}" alt="" style="width:94px;height:94px;border-radius:50%;display:block;margin:0 auto 14px">`
            : `<div style="width:74px;height:74px;border-radius:50%;background:${a};color:#fff;font-size:26px;font-weight:700;line-height:74px;text-align:center;margin:0 auto 14px">${escH(init.toUpperCase())}</div>`;

        const left = `
            <div style="font-size:24px;font-weight:800;color:#121822;line-height:1.2">${escH(p.fullName)}</div>
            <div style="font-size:12.5px;font-weight:700;color:${a};margin:4px 0 12px">${escH([p.headline, p.availability].filter(Boolean).join(' | '))}</div>
            ${model.summary ? H('Professional Summary') + `<p style="margin:0;line-height:1.5;color:#262c36">${escH(model.summary)}</p>` : ''}
            ${model.experience.length ? H('Work Experience') + model.experience.map(e => `<div style="margin-bottom:12px"><div style="font-weight:700;color:#121822">${escH(e.role)}</div><div style="font-size:11.5px;color:${a};font-style:italic">${escH(e.organization)}</div>${e.period ? `<div style="font-size:10.8px;color:#64748b">${escH(e.period)}</div>` : ''}${bullets(e.bullets)}</div>`).join('') : ''}
            ${model.projects.length ? H('Projects') + model.projects.map(pr => `<div style="margin-bottom:12px"><div style="font-weight:700;color:#121822">${escH(pr.name)}</div>${pr.period ? `<div style="font-size:10.8px;color:#64748b;font-style:italic">${escH(pr.period)}</div>` : ''}<div style="font-size:11px;color:${a};font-style:italic">Tech: ${escH(pr.technologies.join(', '))}</div>${bullets(pr.bullets)}${pr.links.length ? `<div style="font-size:11px;margin-top:4px;display:flex;flex-wrap:wrap;gap:4px 12px">${pr.links.map(l => pBadge(l, a)).join('')}</div>` : ''}</div>`).join('') : ''}
            ${model.activities.length ? H('Leadership and Activities') + model.activities.map(x => `<div style="margin-bottom:10px"><div style="font-weight:700;color:#121822">${escH(x.role)}</div><div style="font-size:11.5px;color:#555;font-style:italic">${escH([x.organization, x.period].filter(Boolean).join(' | '))}</div>${bullets(x.bullets)}</div>`).join('') : ''}`;

        const right = `
            ${avatar}
            ${H('Contact')}${p.contactLinks.map(c => `<div style="margin-bottom:7px;display:flex;align-items:flex-start;gap:6px;font-size:11px;word-break:break-word">${useIcons ? monoSvg(c.type, a, 12) : ''}<span>${c.url ? aTag(c.url, c.label, a) : escH(c.label)}</span></div>`).join('')}
            ${model.education.length ? H('Education') + model.education.map(e => `<div style="margin-bottom:10px"><div style="font-weight:700;font-size:11.5px;color:#121822">${escH(e.degree)}</div><div style="font-size:11px;color:${a}">${escH(e.institution)}</div><div style="font-size:10.5px;color:#64748b;font-style:italic">${escH(e.period)}</div></div>`).join('') : ''}
            ${model.skills.length ? H('Technical Skills') + model.skills.map(g => `<div style="margin-bottom:8px"><div style="font-weight:700;font-size:11px;color:#121822">${escH(g.category)}</div><div style="font-size:10.8px;color:#334155;line-height:1.45">${escH(g.items.join(', '))}</div></div>`).join('') : ''}
            ${model.softSkills.length ? H('Soft Skills') + `<div style="font-size:11px;color:#334155;line-height:1.5">${escH(model.softSkills.join(', '))}</div>` : ''}
            ${model.languages.length ? H('Languages') + model.languages.map(l => `<div style="font-size:11px;margin-bottom:3px"><b>${escH(l.name)}</b>${l.level ? ' - ' + escH(l.level) : ''}</div>`).join('') : ''}
            ${model.meta.refMode === 'request' ? H('References') + `<div style="font-size:11px;font-style:italic;color:#64748b">Available upon request.</div>` : ''}
            ${model.meta.refMode === 'full' && model.references.length ? H('References') + model.references.map(r => `<div style="margin-bottom:10px;font-size:10.5px;line-height:1.4"><b style="color:#121822">${escH(r.name)}</b><br>${[r.position, r.organization, r.phone].filter(Boolean).map(escH).join('<br>')}${r.email ? '<br>' + aTag('mailto:' + r.email, r.email, a) : ''}</div>`).join('') : ''}`;

        return `<div class="cvp-sheet" style="font-family:${font};border-top:8px solid ${a};background:#fff;color:#121822;display:grid;grid-template-columns:63% 37%;min-height:1123px;font-size:12px">
            <div style="padding:32px 26px 32px 34px">${left}</div>
            <div style="padding:32px 24px;background:${bgTint}">${right}</div>
        </div>`;
    }

    // Single-column preview (Classic ATS / Editorial Modern / Overleaf LaTeX — matches 2-line ATS header & Work Experience order)
    const primaryContact = ['location', 'phone', 'email'].map(t => p.contactLinks.find(c => c.type === t)).filter(Boolean);
    const profileLinks = ['linkedin', 'github', 'portfolio'].map(t => p.contactLinks.find(c => c.type === t)).filter(Boolean);
    const linkCol = isLatex ? '#111827' : a;
    const cRow1 = `<div style="display:flex;flex-wrap:wrap;${isLatex ? 'justify-content:center;' : ''}gap:4px 12px;font-size:11.5px;margin-top:6px;line-height:1.45;color:#444">${primaryContact.map(c => cBadge(c, linkCol)).join('<span style="color:#cbd5e1">|</span>')}</div>`;
    const cRow2 = profileLinks.length ? `<div style="display:flex;flex-wrap:wrap;${isLatex ? 'justify-content:center;' : ''}gap:4px 12px;font-size:11.2px;margin-top:3px;line-height:1.45;color:#444">${profileLinks.map(c => cBadge(c, linkCol)).join('<span style="color:#cbd5e1">|</span>')}</div>` : '';
    const photoHtml = isEdit && opts.photo && opts.showPhoto ? `<img src="${opts.photo.circle}" alt="" style="width:76px;height:76px;border-radius:50%;flex-shrink:0">` : '';
    const header = isLatex
        ? `<div style="text-align:center;margin-bottom:10px"><div style="font-size:25px;font-weight:700;color:#111">${escH(p.fullName)}</div>${cRow1}${cRow2}<div style="font-size:12px;font-style:italic;color:#444;margin:5px 0 4px">${escH([p.headline, p.availability].filter(Boolean).join(' | '))}</div></div>`
        : `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:12px;${!isEdit ? 'border-bottom:1px solid #d2d8e2;' : ''}"><div><div style="font-size:${isEdit ? 26 : 24}px;font-weight:800;color:#121822;line-height:1.15">${escH(p.fullName)}</div>${cRow1}${cRow2}<div style="font-size:12.5px;font-weight:700;color:${a};margin-top:6px">${escH([p.headline, p.availability].filter(Boolean).join('  |  '))}</div></div>${photoHtml}</div>`;

    const refsHtml = model.meta.refMode === 'request'
        ? H('References') + `<p style="margin:0;font-style:italic;color:#555">References available upon request.</p>`
        : (model.meta.refMode === 'full' && model.references.length
            ? H('References') + model.references.map(r => `<div style="margin-bottom:10px;font-size:11.2px;line-height:1.45"><b style="font-size:12px;color:#121822">${escH(r.name)}</b><br>${escH([r.position, r.department, r.organization].filter(Boolean).join(', '))}<br><span style="color:#555">${escH([r.phone, r.email].filter(Boolean).join('  |  '))}</span></div>`).join('')
            : '');

    return `<div class="cvp-sheet" style="font-family:${font};${isEdit ? `border-top:10px solid ${a};` : ''}padding:38px 46px;background:#fff;color:#121822;font-size:12px;line-height:1.48;min-height:1123px">
        ${header}
        ${model.summary ? H('Professional Summary') + `<p style="margin:0;color:#262c36">${escH(model.summary)}</p>` : ''}
        ${model.education.length ? H('Education') + model.education.map(e => `<div style="margin-bottom:9px"><div style="display:flex;justify-content:space-between;gap:12px"><b style="color:#121822">${escH(e.degree)}</b><span style="font-style:italic;color:#555;white-space:nowrap;font-size:11.5px">${escH(e.period)}</span></div><div style="color:#555;font-size:11.5px;font-style:italic">${escH(e.institution)}</div></div>`).join('') : ''}
        ${model.skills.length ? H('Technical Skills') + model.skills.map(g => `<div style="margin-bottom:4px"><b style="color:#121822">${escH(g.category)}:</b> <span style="color:#262c36">${escH(g.items.join(', '))}</span></div>`).join('') : ''}
        ${model.experience.length ? H('Work Experience') + model.experience.map(e => `<div style="margin-bottom:11px"><div style="display:flex;justify-content:space-between;gap:12px"><b style="color:#121822">${escH(e.role)}</b><span style="font-style:italic;color:#555;white-space:nowrap;font-size:11.5px">${escH(e.period)}</span></div><div style="font-style:italic;color:${isEdit ? a : '#555'};font-size:11.5px">${escH(e.organization)}</div>${bullets(e.bullets)}</div>`).join('') : ''}
        ${model.projects.length ? H('Projects') + model.projects.map(pr => `<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;gap:12px"><b style="color:#121822">${escH(pr.name)}</b>${pr.period ? `<span style="font-style:italic;color:#555;white-space:nowrap;font-size:11.5px">${escH(pr.period)}</span>` : ''}</div><div style="font-size:11.3px;font-style:italic;color:${isEdit ? a : '#555'}">Tech Stack: ${escH(pr.technologies.join(', '))}</div>${bullets(pr.bullets)}${pr.links.length ? `<div style="font-size:11px;margin-top:4px;display:flex;flex-wrap:wrap;gap:4px 12px">${pr.links.map(l => pBadge(l, isLatex ? '#111827' : a)).join('')}</div>` : ''}</div>`).join('') : ''}
        ${model.activities.length ? H('Leadership and Activities') + model.activities.map(x => `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:12px"><b style="color:#121822">${escH(x.role)} &mdash; ${escH(x.organization)}</b><span style="font-style:italic;color:#555;white-space:nowrap;font-size:11.5px">${escH(x.period)}</span></div>${bullets(x.bullets)}</div>`).join('') : ''}
        ${model.softSkills.length ? H('Soft Skills') + `<p style="margin:0;color:#262c36">${escH(model.softSkills.join('  |  '))}</p>` : ''}
        ${model.languages.length ? H('Languages') + `<p style="margin:0;color:#262c36">${escH(model.languages.map(l => `${l.name}${l.level ? ' (' + l.level + ')' : ''}`).join('  |  '))}</p>` : ''}
        ${refsHtml}
    </div>`;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { cvBuildDocxBlob, cvBuildLatex, cvBuildPreviewHTML, cvTexEsc };
}

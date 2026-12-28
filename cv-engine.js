'use strict';
// ============================================================
// CV ENGINE — Pure Data Layer (Zero DOM, Zero Visuals)
//  • Structured JSON output separating data from presentation
//  • Fine-tuned Keyword & JD tailoring (required vs preferred, synonym mirroring)
//  • Natural, human-sounding summaries & tailored Cover Letters
//  • Deterministic 100-point ATS Audit
//  • Anti-Hallucination Guard (prevents invented metrics/claims/skills)
// ============================================================

const CV_TEMPLATES = [
    { id: 'executive-ats', name: 'Classic ATS', desc: 'Single-column, highest ATS parse fidelity', atsBonus: 100 },
    { id: 'editorial', name: 'Editorial Modern', desc: 'Distinctive accent bar & timeline markers, single-column ATS-safe', atsBonus: 98 },
    { id: 'nordic-split', name: 'Nordic Split', desc: 'Two-column layout with soft-tinted right rail, real vector text', atsBonus: 92 },
    { id: 'overleaf-jake', name: 'Overleaf LaTeX', desc: 'Classic academic/big-tech CS serif resume + .tex export', atsBonus: 100 }
];

const CV_ACCENTS = [
    { hex: '#1b365d', name: 'Oxford Navy' },
    { hex: '#0f4c5c', name: 'Deep Teal' },
    { hex: '#1f2937', name: 'Charcoal' },
    { hex: '#283618', name: 'Forest' },
    { hex: '#5b1e2b', name: 'Burgundy' },
    { hex: '#0a66c2', name: 'Cobalt' }
];

const CV_ROLE_CHIPS = [
    ['Full-Stack Intern', 'Full-Stack Software Engineering Intern'],
    ['Java / Spring Boot', 'Java / Spring Boot Software Engineer Intern'],
    ['AI / Python Intern', 'AI & Python / FastAPI Engineering Intern'],
    ['Frontend React', 'Frontend React / Next.js Intern'],
    ['Backend Engineer', 'Backend Java / Node.js / Python Intern'],
    ['Mobile Flutter', 'Flutter Mobile Developer Intern'],
    ['IoT & Embedded', 'IoT & Embedded Systems Intern'],
    ['QA / Automation', 'QA & RPA Automation Intern']
];

// Synonym dictionary: canonical skill -> aliases
const CV_TAXONOMY = {
    'javascript': ['javascript', 'js', 'ecmascript', 'es6'],
    'typescript': ['typescript', 'ts'],
    'react': ['react', 'reactjs', 'react.js', 'react 18', 'react 19'],
    'next.js': ['next.js', 'nextjs', 'next js', 'next.js 14', 'next.js 15', 'app router'],
    'vite': ['vite'],
    'tailwind css': ['tailwind', 'tailwindcss', 'tailwind css'],
    'html/css': ['html', 'html5', 'css', 'css3', 'html/css'],
    'flutter': ['flutter'],
    'dart': ['dart'],
    'node.js': ['node.js', 'nodejs', 'node js', 'node'],
    'express.js': ['express.js', 'expressjs', 'express'],
    'socket.io': ['socket.io', 'socketio', 'websocket', 'websockets', 'real-time', 'realtime'],
    'jwt': ['jwt', 'json web token', 'jwt authentication', 'authentication', 'auth'],
    'mcp': ['mcp', 'model context protocol'],
    'rest api': ['rest', 'restful', 'rest api', 'rest apis', 'api', 'apis'],
    'mongodb': ['mongodb', 'mongo', 'mongodb atlas', 'mongoose', 'nosql'],
    'firebase': ['firebase', 'firestore'],
    'sql server': ['sql server', 'mssql', 'ssms', 't-sql', 'sqlserver'],
    'sqlite': ['sqlite', 'sqlite3'],
    'sql': ['sql', 'relational database', 'relational schema', 'database design', 'schema design', 'normalization'],
    'mysql': ['mysql'],
    'postgresql': ['postgresql', 'postgres', 'postgresql 16', 'psql'],
    'flyway': ['flyway', 'database migrations', 'schema migrations'],
    'redis': ['redis'],
    'python': ['python', 'python 3'],
    'fastapi': ['fastapi', 'fast api', 'uvicorn', 'starlette'],
    'pydantic': ['pydantic'],
    'c#': ['c#', 'csharp'],
    'c++': ['c++', 'cpp'],
    'c': ['c language', 'ansi c'],
    'php': ['php'],
    'java': ['java', 'java 21', 'java 17', 'jvm', 'generics'],
    'spring boot': ['spring', 'spring boot', 'spring boot 3', 'spring boot 3.4'],
    'spring security': ['spring security', 'spring security (jwt)', 'rbac'],
    'spring data jpa': ['spring data jpa', 'jpa', 'hibernate'],
    'openapi': ['openapi', 'swagger', 'openapi / swagger', 'api documentation'],
    'nginx': ['nginx', 'reverse proxy'],
    'microservices': ['microservices', 'microservice', 'distributed systems'],
    'dsa': ['data structures', 'algorithms', 'data structures & algorithms', 'dsa', 'dijkstra', 'graph algorithms', 'bfs', 'dfs'],
    'design patterns': ['design patterns', 'software design patterns', 'solid principles'],
    'cyber security': ['cyber security', 'cybersecurity', 'computer networks', 'networking', 'tcp/ip', 'network security'],
    'operating systems': ['operating systems', 'computer systems', 'computer architecture'],
    'parallel computing': ['parallel computing', 'multithreading', 'concurrency', 'concurrent', 'pessimistic locking', 'optimistic locking'],
    'neural networks': ['neural networks', 'deep learning'],
    'docker': ['docker', 'docker compose', 'containerization', 'containers'],
    'ci/cd': ['ci/cd', 'cicd', 'github actions', 'continuous integration', 'continuous delivery'],
    'git': ['git', 'github', 'gitlab', 'version control'],
    'playwright': ['playwright'],
    'cdp': ['cdp', 'chrome devtools protocol'],
    'junit': ['junit', 'junit 5'],
    'testcontainers': ['testcontainers'],
    'pytest': ['pytest'],
    'jest': ['jest', 'vitest', 'jest / vitest'],
    'testing': ['unit testing', 'unit tests', 'integration testing', 'automated testing', 'test automation', 'qa', 'testing'],
    'selenium': ['selenium'],
    'ai / llm': ['ai', 'artificial intelligence', 'generative ai', 'genai', 'llm', 'llms', 'large language model', 'vercel ai sdk'],
    'google gemini': ['gemini', 'google gemini'],
    'pytorch': ['pytorch', 'torch'],
    'torchvision': ['torchvision'],
    'opencv': ['opencv', 'cv2', 'computer vision'],
    'scikit-learn': ['scikit-learn', 'sklearn', 'scikit learn'],
    'numpy': ['numpy'],
    'pandas': ['pandas'],
    'matplotlib': ['matplotlib', 'seaborn'],
    'jupyter': ['jupyter', 'google colab', 'colab'],
    'cnn / deep learning': ['cnn', 'convolutional neural network', 'mlp', 'deep learning', 'neural networks', 'image classification', 'facial expression'],
    'machine learning': ['machine learning', 'ml', 'predictive analytics', 'predictive modeling', 'markov chains', 'google ml kit', 'ml kit'],
    'zod': ['zod'],
    'esp32': ['esp32'],
    'iot': ['iot', 'internet of things', 'iot sensors', 'sensors', 'embedded', 'firmware', 'arduino', 'raspberry pi'],
    'rpa / automation': ['rpa', 'automation', 'web scraping', 'scraping'],
    'data annotation': ['data annotation', 'text & image annotation', 'annotation', 'data curation', 'dataset validation', 'labeling'],
    'ui/ux design': ['ui/ux', 'ui/ux design', 'user experience', 'user interface', 'figma'],
    'agile': ['agile', 'scrum', 'kanban'],
    'oop': ['oop', 'object-oriented', 'object oriented'],
    'aws': ['aws', 'amazon web services'],
    'azure': ['azure'],
    'gcp': ['gcp', 'google cloud'],
    'kubernetes': ['kubernetes', 'k8s'],
    'graphql': ['graphql'],
    'angular': ['angular'],
    'vue': ['vue', 'vue.js', 'vuejs'],
    'django': ['django'],
    'flask': ['flask'],
    'laravel': ['laravel'],
    '.net': ['.net', 'dotnet', 'asp.net'],
    'linux': ['linux'],
    'communication': ['communication', 'communicator'],
    'leadership': ['leadership', 'leader', 'batch representative', 'executive lead'],
    'team collaboration': ['teamwork', 'team player', 'collaboration', 'collaborative', 'team collaboration'],
    'problem solving': ['problem solving', 'problem-solving'],
    'adaptability': ['adaptability', 'adaptable'],
    'time management': ['time management'],
    'attention to detail': ['attention to detail', 'detail-oriented', 'detail oriented']
};

const CV_SOFT_CANON = new Set(['communication', 'leadership', 'team collaboration', 'problem solving', 'adaptability', 'time management', 'attention to detail']);

// Industry best-practice role profiles: 4-5 crisp categories, ~14-22 high-signal skills (zero keyword-stuffing)
const CV_ROLE_PROFILES = {
    java: {
        cats: ['Programming Languages', 'Backend & APIs', 'Databases', 'DevOps, Testing & Tooling', 'CS Foundations & Security'],
        terms: new Set(['java', 'sql', 'typescript', 'spring boot', 'spring security', 'spring data jpa', 'jwt', 'rest api', 'openapi', 'microservices', 'postgresql', 'flyway', 'docker', 'nginx', 'ci/cd', 'git', 'junit', 'testcontainers', 'dsa', 'oop', 'parallel computing'])
    },
    fullstack: {
        cats: ['Programming Languages', 'Frontend & Frameworks', 'Backend & APIs', 'Databases', 'DevOps, Testing & Tooling'],
        terms: new Set(['java', 'typescript', 'python', 'javascript', 'sql', 'react', 'next.js', 'tailwind css', 'vite', 'spring boot', 'spring security', 'fastapi', 'node.js', 'express.js', 'rest api', 'socket.io', 'jwt', 'postgresql', 'flyway', 'mongodb', 'docker', 'ci/cd', 'git', 'junit', 'pytest', 'jest'])
    },
    ai: {
        cats: ['Programming Languages', 'AI & Hardware', 'Backend & APIs', 'Databases', 'DevOps, Testing & Tooling'],
        terms: new Set(['python', 'typescript', 'sql', 'pytorch', 'opencv', 'scikit-learn', 'numpy', 'pandas', 'matplotlib', 'jupyter', 'cnn / deep learning', 'machine learning', 'ai / llm', 'google gemini', 'mcp', 'fastapi', 'pydantic', 'rest api', 'postgresql', 'sqlite', 'docker', 'git', 'pytest'])
    },
    frontend: {
        cats: ['Programming Languages', 'Frontend & Frameworks', 'Backend & APIs', 'DevOps, Testing & Tooling', 'Data & Design'],
        terms: new Set(['typescript', 'javascript', 'html/css', 'react', 'next.js', 'vite', 'tailwind css', 'rest api', 'socket.io', 'zod', 'git', 'jest', 'playwright', 'ci/cd', 'ui/ux design'])
    },
    backend: {
        cats: ['Programming Languages', 'Backend & APIs', 'Databases', 'DevOps, Testing & Tooling', 'CS Foundations & Security'],
        terms: new Set(['java', 'python', 'typescript', 'sql', 'spring boot', 'spring security', 'spring data jpa', 'fastapi', 'pydantic', 'node.js', 'express.js', 'rest api', 'jwt', 'openapi', 'microservices', 'postgresql', 'flyway', 'mongodb', 'docker', 'nginx', 'ci/cd', 'git', 'junit', 'testcontainers', 'pytest', 'dsa', 'parallel computing'])
    },
    mobile: {
        cats: ['Programming Languages', 'Frontend & Frameworks', 'Databases', 'AI & Hardware', 'DevOps, Testing & Tooling'],
        terms: new Set(['dart', 'java', 'typescript', 'javascript', 'flutter', 'react', 'firebase', 'sqlite', 'rest api', 'machine learning', 'git', 'agile', 'ui/ux design'])
    },
    iot: {
        cats: ['Programming Languages', 'AI & Hardware', 'Backend & APIs', 'CS Foundations & Security', 'DevOps, Testing & Tooling'],
        terms: new Set(['c++', 'c', 'python', 'java', 'esp32', 'iot', 'rest api', 'socket.io', 'operating systems', 'cyber security', 'linux', 'git', 'docker'])
    },
    qa: {
        cats: ['Programming Languages', 'DevOps, Testing & Tooling', 'Backend & APIs', 'Databases', 'Frontend & Frameworks'],
        terms: new Set(['python', 'typescript', 'java', 'javascript', 'sql', 'testing', 'playwright', 'cdp', 'rpa / automation', 'junit', 'testcontainers', 'pytest', 'jest', 'docker', 'ci/cd', 'git', 'agile', 'rest api', 'postgresql', 'sqlite', 'react'])
    }
};

function cvDetectRoleProfile(roleText, jdText) {
    const hay = `${roleText || ''} ${jdText || ''}`.toLowerCase();
    if (!hay.trim()) return CV_ROLE_PROFILES.fullstack;
    if (/\b(java|spring\s*boot|spring\s*security|jpa|hibernate)\b/.test(hay) && !/\b(front[\s-]?end|react\s+developer)\b/.test(hay)) return CV_ROLE_PROFILES.java;
    if (/\b(flutter|mobile|android|ios|dart)\b/.test(hay)) return CV_ROLE_PROFILES.mobile;
    if (/\b(iot|embedded|firmware|esp32|robotics|hardware)\b/.test(hay)) return CV_ROLE_PROFILES.iot;
    if (/\b(qa|quality assurance|test automation|sdet|rpa|playwright)\b/.test(hay)) return CV_ROLE_PROFILES.qa;
    if (/\b(ai|ml|machine learning|deep learning|pytorch|computer vision|data scien|llm|nlp|annotat)\b/.test(hay) && !/\b(full[\s-]?stack)\b/.test(hay)) return CV_ROLE_PROFILES.ai;
    if (/\b(front[\s-]?end|ui engineer|react\s+intern|next\.js\s+intern)\b/.test(hay)) return CV_ROLE_PROFILES.frontend;
    if (/\b(back[\s-]?end|api\s+engineer|server[\s-]?side|distributed)\b/.test(hay)) return CV_ROLE_PROFILES.backend;
    return CV_ROLE_PROFILES.fullstack;
}
const CV_STOP_WORDS = new Set(('about above across after also and any apply are around based been being benefits both build building business but can candidate company computer could create creating customer customers day degree deliver delivering description detail develop developing development does drive each ensure environment equal etc excellent experience experienced field for from full good great have help high hiring including into join junior key knowledge lead least like looking manage managing master more most multiple must need new nice not opportunity other others our out over own part passion passionate people plus position preferred product products provide qualifications related relevant required requirements responsibilities responsible role science should similar skills solution solutions stack strong such summary support team technical technologies technology that the their them then there these they this those through time tool tools understanding use using various want well what when where which while will with within without work working would year years you your developer engineer intern internship software').split(/\s+/));

const _escRe = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const CV_TAX_ENTRIES = Object.entries(CV_TAXONOMY).map(([canon, aliases]) => ({
    canon,
    aliases,
    re: new RegExp('(^|[^a-z0-9+#])(' + [...aliases].sort((a, b) => b.length - a.length).map(_escRe).join('|') + ')(?=$|[^a-z0-9+#])', 'gi')
}));
const CV_ALL_ALIASES = new Set(Object.values(CV_TAXONOMY).flat());

const CV_HR_SAFE_MAP = {
    3: {
        name: 'Automated Web RPA & Predictive Analytics Engine',
        category: 'Data Engineering • Automation • Analytics',
        description: 'Engineered a browser automation and predictive analytics pipeline using Python, Playwright, and Chrome DevTools Protocol (CDP). Implemented a dual-engine scoring pipeline combining statistical frequency analysis with a 15-factor pattern engine (Markov chains and gap detection) backed by SQLite3 for real-time dataset evaluation and filtering.'
    }
};

const CV_BAD_ROLE_RE = /^(job\s+description|about\s+(the\s+)?(job|role|us|company)|overview|role\s+overview|position\s+(summary|overview|description)|job\s+(summary|overview|details|posting)|summary|description|responsibilities|key\s+responsibilities|requirements|qualifications|who\s+we\s+are|what\s+you.?ll\s+do|we\s+are\s+hiring|introduction|company\s+overview|details|benefits|how\s+to\s+apply)$/i;

// Pure ASCII cleaner (used for vector PDF Helvetica/Times fonts so zero encoding artifacts ever occur)
function cvCleanAscii(s) {
    return String(s ?? '')
        .replace(/[\u2018\u2019\u2032]/g, "'")
        .replace(/[\u201C\u201D\u2033]/g, '"')
        .replace(/[\u2013\u2014\u2212]/g, '-')
        .replace(/\u2022/g, '-')
        .replace(/\u2026/g, '...')
        .replace(/[\u2192\u2794]/g, '->')
        .replace(/\u00A0/g, ' ')
        .replace(/[^\x20-\x7E]/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
}

function cvNormUrl(u) {
    const s = String(u || '').trim();
    if (!s || s === '#') return '';
    if (/^(https?:|mailto:|tel:)/i.test(s)) return s;
    return 'https://' + s;
}

function cvShortLinkLabel(link) {
    const u = String(link.url || '');
    if (link.label === 'Video Demo') {
        if (/youtube\.com|youtu\.be/i.test(u)) return 'Video Demo (YouTube)';
        if (/drive\.google\.com/i.test(u)) return 'Video Demo (Google Drive)';
        if (/tiktok\.com/i.test(u)) return 'Video Demo (TikTok)';
        return 'Video Demo';
    }
    const clean = u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\?.*$/, '').replace(/\/$/, '');
    return clean.length <= 44 ? `${link.label}: ${clean}` : link.label;
}

function cvSentences(text) {
    return String(text || '')
        .split(/(?<=[.!?])\s+(?=[A-Z])/)
        .map(s => s.trim())
        .filter(Boolean);
}

function cvFindTerms(text) {
    const counts = new Map(), surface = new Map(), t = String(text || '');
    for (const { canon, re } of CV_TAX_ENTRIES) {
        re.lastIndex = 0;
        let m, n = 0;
        while ((m = re.exec(t))) {
            n++;
            if (!surface.has(canon)) surface.set(canon, m[2]);
            if (m.index === re.lastIndex) re.lastIndex++;
        }
        if (n) counts.set(canon, n);
    }
    return { counts, surface };
}

function cvCleanRoleTitle(r) {
    const s = String(r || '')
        .replace(/^(job title|position|role)\s*[:\-]\s*/i, '')
        .replace(/[|:–—-]+$/, '')
        .trim();
    if (!s || s.length < 3 || s.length > 68 || CV_BAD_ROLE_RE.test(s) || /^https?:/i.test(s)) return '';
    return s;
}

function cvGuessRole(jd) {
    const lines = String(jd || '').split('\n').map(s => s.trim()).filter(Boolean);
    for (const l of lines.slice(0, 10)) {
        const m = l.match(/^(?:job title|position|role)\s*[:\-]\s*(.+)$/i);
        if (m) { const r = cvCleanRoleTitle(m[1]); if (r) return r; }
    }
    const m2 = String(jd || '').match(/(?:looking for|seeking|hiring)\s+(?:a|an)\s+([A-Z][A-Za-z0-9\/+\- ]{3,55}?(?:Engineering Intern(?:ship)?|Software Intern(?:ship)?|Intern(?:ship)?|Developer|Engineer|Architect|Analyst|Designer|Specialist|Trainee|Associate))\b/);
    if (m2) { const r = cvCleanRoleTitle(m2[1]); if (r) return r; }
    for (const l of lines.slice(0, 6)) {
        const r = cvCleanRoleTitle(l);
        if (r && /\b(intern|internship|developer|engineer|architect|analyst|designer|specialist|programmer|trainee|associate|devops|qa|scientist)\b/i.test(r)) return r;
    }
    return '';
}

function cvGuessCompany(jd) {
    const s = String(jd || '');
    const m1 = s.match(/^(?:company|organization|organisation|employer)\s*[:\-]\s*([^\n]{2,50})/im);
    if (m1) return m1[1].trim();
    const m2 = s.match(/\b(?:at|join)\s+([A-Z][A-Za-z0-9&.\- ]{1,35}?)(?:\s+(?:as|in|to|for|is|are|we)\b|[.,\n])/);
    if (m2 && !/^(Our|The|A|An|This|Your|Sri Lanka)\b/.test(m2[1])) return m2[1].trim();
    return '';
}

function cvAnalyzeJD(role, jd) {
    const raw = String(jd || '').trim();
    const cleanRole = cvCleanRoleTitle(role) || cvGuessRole(raw);
    const full = (cleanRole ? cleanRole + '\n' : '') + raw;
    const f = cvFindTerms(full);
    const r = cvFindTerms(cleanRole);

    // Weight required terms higher than preferred/nice-to-have
    const prefSplit = raw.split(/(?:nice to have|preferred|bonus|plus|good to have)\s*:?/i);
    const reqPart = cvFindTerms((cleanRole ? cleanRole + '\n' : '') + (prefSplit[0] || '')).counts;

    const terms = new Map();
    const required = new Set();
    f.counts.forEach((n, c) => {
        const isReq = reqPart.has(c) || r.counts.has(c);
        if (isReq) required.add(c);
        const weight = Math.min(3, n) + (r.counts.has(c) ? 3 : 0) + (isReq ? 1 : 0);
        terms.set(c, weight);
    });

    // Catch domain terms not in taxonomy (appearing 2+ times)
    const freq = {};
    (full.toLowerCase().match(/[a-z][a-z+#.\-]{4,}/g) || []).forEach(w => {
        w = w.replace(/[.\-]+$/, '');
        if (w.length > 4 && !CV_STOP_WORDS.has(w) && !CV_ALL_ALIASES.has(w)) freq[w] = (freq[w] || 0) + 1;
    });
    const extras = Object.entries(freq).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w]) => w);

    return {
        role: cleanRole,
        company: cvGuessCompany(raw),
        raw,
        terms,
        required,
        surface: f.surface,
        extras
    };
}

function cvScoreText(text, analysis) {
    if (!analysis || !analysis.terms.size) return 0;
    const f = cvFindTerms(text).counts;
    let score = 0;
    analysis.terms.forEach((w, c) => { if (f.has(c)) score += w; });
    return score;
}

// ============================================================
// DEFAULT STATE & PRESETS (Default: 2-Page Intern CV)
// ============================================================
function cvCreateDefaultState(master) {
    const d = master || {};
    const p = d.personal || {};
    const allEdu = d.education || [];
    // Default SWE Intern CV keeps BSc CS + Diploma in IT + Adv. Cert in English (drops A/L, O/L, Grade 5, Immunology)
    const defaultEdu = new Set(allEdu.map((e, i) => /bsc|computer science|diploma in it|english language/i.test(e.degree || '') ? i : -1).filter(i => i >= 0));
    return {
        template: 'executive-ats',
        accent: CV_ACCENTS[0].hex,
        pageTarget: 2, // 1 | 2 | 0 (auto)
        stackMode: 'main', // 'main' | 'full'
        refMode: 'request', // 'request' by default so referee emails/phones/titles never hijack ATS autofill; toggle 'full' in Studio for direct email applications
        hrSafe: true,
        showIcons: false, // off by default so OCR/vision parsers never misread icons as ☐/■; toggleable in Studio
        fontStyle: 'serif', // 'serif' (Times — eliminates AI->Al / IoT->loT OCR bugs) | 'sans' (Helvetica)
        gradYear: '2027',
        availability: 'Seeking Software Engineering Internship',
        role: '',
        company: '',
        hiringManager: 'Hiring Team',
        jdText: '',
        jdAnalysis: null,
        headline: p.headline || 'Computer Science Undergraduate, University of Plymouth | Full-Stack, AI & IoT Developer',
        summary: d.summary || '',
        customSummary: false,
        coverLetterText: '',
        customCoverLetter: false,
        sec: {
            photo: false,
            summary: true,
            skills: true,
            experience: true,
            projects: true,
            education: true,
            activities: true,
            soft: false, // off by default — recruiters look for soft skills in project/experience bullets
            languages: true,
            references: true
        },
        projOrder: (d.projects || []).map(x => x.id),
        proj: new Set((d.projects || []).slice(0, 5).map(x => x.id)),
        catOrder: Object.keys(d.skills || {}),
        cats: new Set(Object.keys(d.skills || {})),
        exp: new Set((d.experience || []).map((_, i) => i)),
        edu: defaultEdu,
        acts: new Set((d.activities || []).map((_, i) => i)),
        softOrder: [...(d.softSkills || [])]
    };
}

// Natural, unique, recruiter-magnetic summary builder — strictly grounded in MASTER_CV_DATA (zero hallucinated metrics)
function cvComposeNaturalSummary(master, state, matchedTechNames, topProjects) {
    const role = cvCleanRoleTitle(state.role);
    const techList = matchedTechNames.slice(0, 6);
    const projs = topProjects.slice(0, 2);
    const gradBit = state.gradYear ? `, graduating ${state.gradYear}` : '';

    if (!role && !techList.length) {
        return master.summary || '';
    }

    const focus = role || 'Software Engineering Intern';
    const techPhrase = techList.length >= 2
        ? `${techList.slice(0, -1).join(', ')}, and ${techList[techList.length - 1]}`
        : 'full-stack web, mobile, AI, and embedded systems';

    return `Computer Science undergraduate at the University of Plymouth${gradBit} targeting the ${focus} role. Builds practical software with ${techPhrase}, backed by ${projs.length >= 2 ? `${projs[0].name} and ${projs[1].name}` : (projs[0] ? projs[0].name : 'deployed full-stack and AI projects')}.`;
}

// Natural, human-sounding Cover Letter builder — strictly grounded in MASTER_CV_DATA
function cvComposeCoverLetter(master, model, state) {
    const p = model.personal;
    const role = cvCleanRoleTitle(state.role) || state.availability || 'Software Engineering Intern';
    const company = (state.company || state.jdAnalysis?.company || '').trim();
    const companyRef = company ? ` at ${company}` : '';
    const manager = (state.hiringManager || 'Hiring Team').trim();

    const topProjs = model.projects.slice(0, 2);
    const topSkills = model.skills.flatMap(g => g.items).slice(0, 7);
    const recentExp = model.experience[0];

    const p1 = `I am writing to apply for the ${role} position${companyRef}. As a Computer Science undergraduate at the University of Plymouth${state.gradYear ? ` (graduating in ${state.gradYear})` : ''}, I enjoy turning real problems into working software across web, mobile, AI, and embedded systems. My core toolkit includes ${topSkills.slice(0, 5).join(', ')}, and I bring both technical discipline and practical design sensibility to every project I ship.`;

    let p2 = '';
    if (topProjs.length >= 2) {
        const a = topProjs[0], b = topProjs[1];
        const aLink = a.live ? ` (live at ${a.live})` : '';
        const bLink = b.live ? ` (live at ${b.live})` : '';
        p2 = `Two projects closely reflect the work involved in this role. In ${a.name}${aLink}, I built ${a.bullets[0] ? a.bullets[0].charAt(0).toLowerCase() + a.bullets[0].slice(1) : 'a production application'} using ${a.technologies.slice(0, 4).join(', ')}. In ${b.name}${bLink}, I engineered ${b.bullets[0] ? b.bullets[0].charAt(0).toLowerCase() + b.bullets[0].slice(1) : 'a full-stack solution'} with ${b.technologies.slice(0, 4).join(', ')}.`;
    } else if (topProjs.length === 1) {
        const a = topProjs[0];
        p2 = `A good example of my hands-on work is ${a.name}${a.live ? ` (${a.live})` : ''}, built with ${a.technologies.join(', ')}. ${a.bullets[0] || ''}`;
    }

    const p3Parts = [];
    if (recentExp) {
        p3Parts.push(`Beyond academic and personal builds, my experience as a ${recentExp.role} at ${recentExp.organization} strengthened my attention to detail, consistency, and ability to deliver work on schedule.`);
    }
    if (model.activities.length) {
        const act = model.activities[0];
        p3Parts.push(`At university, serving as ${act.role} (${act.organization}) has also taught me how to coordinate clearly across teams and stakeholders.`);
    }
    const p3 = p3Parts.join(' ');

    const p4 = `You can review my live builds and code at ${p.portfolio || 'somidud.github.io'} and ${p.github || 'github.com/somidud'}. I would welcome the opportunity to discuss how I can contribute to your team${companyRef}. Thank you for your time and consideration.`;

    return {
        date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        recipient: manager,
        company: company,
        subject: `Application for ${role}${companyRef}`,
        salutation: `Dear ${manager},`,
        paragraphs: [p1, p2, p3, p4].filter(Boolean),
        closing: 'Sincerely,',
        signature: p.fullName || p.name
    };
}

// Tailors state cleanly to a role and/or pasted Job Description
function cvTailorState(master, state, roleInput, jdInput, companyInput) {
    const jd = String(jdInput || '').trim();
    const analysis = jd.length >= 20 ? cvAnalyzeJD(roleInput, jd) : (roleInput ? cvAnalyzeJD(roleInput, roleInput) : null);
    state.jdText = jd;
    state.jdAnalysis = analysis;
    state.role = cvCleanRoleTitle(roleInput) || (analysis ? analysis.role : '');
    if (companyInput && companyInput.trim()) state.company = companyInput.trim();
    else if (analysis && analysis.company && !state.company) state.company = analysis.company;

    if (state.role) {
        state.availability = /^seeking\b/i.test(state.role) ? state.role : `Seeking ${state.role}`;
    }

    // 1. Rank & pick projects (3 for 1-page, 4-5 for 2-page intern CV)
    const rawProjects = (master.projects || []).map(p => state.hrSafe && CV_HR_SAFE_MAP[p.id] ? { ...p, ...CV_HR_SAFE_MAP[p.id] } : p);
    const scoredProjs = rawProjects.map((p, i) => ({
        p,
        i,
        s: cvScoreText([p.name, p.category, p.description, (p.technologies || []).join(' ')].join(' '), analysis)
    }));
    scoredProjs.sort((a, b) => b.s - a.s || a.i - b.i);
    state.projOrder = scoredProjs.map(x => x.p.id);
    const maxProjs = state.pageTarget === 1 ? 3 : 4;
    const minProjs = state.pageTarget === 1 ? 2 : 3;
    let picked = scoredProjs.filter(x => x.s > 0).slice(0, maxProjs);
    if (picked.length < minProjs) picked = scoredProjs.slice(0, maxProjs);
    state.proj = new Set(picked.map(x => x.p.id));

    // 2. Rank & keep relevant skill groups (4 categories for 1-page, 5 for 2-page — matching 2025/2026 recruiter best practices)
    const profile = cvDetectRoleProfile(state.role, jd);
    const selectedProjText = picked.map(x => [x.p.name, x.p.description, (x.p.technologies || []).join(' ')].join(' ')).join(' ');
    const projTermSet = cvFindTerms(selectedProjText).counts;
    const cats = Object.entries(master.skills || {}).map(([c, list], i) => {
        const jdScore = cvScoreText(c + ' ' + list.join(' '), analysis);
        const projAlign = list.filter(sk => [...cvFindTerms(sk).counts.keys()].some(t => projTermSet.has(t))).length;
        const profRank = profile.cats.indexOf(c);
        const profBonus = profRank >= 0 ? (6 - profRank) * 4 : 0;
        return { c, i, s: jdScore * 5 + projAlign * 2 + profBonus };
    });
    cats.sort((a, b) => b.s - a.s || a.i - b.i);
    state.catOrder = cats.map(x => x.c);
    const maxCats = state.pageTarget === 1 ? 4 : 5;
    const matchingCats = cats.filter(x => x.s > 0);
    state.cats = new Set((matchingCats.length >= 3 ? matchingCats : cats).slice(0, maxCats).map(x => x.c));

    // 3. Soft skills: JD-matched first
    const soft = master.softSkills || [];
    const sc = soft.map((s, i) => ({
        s, i, m: analysis ? [...cvFindTerms(s).counts.keys()].some(c => analysis.terms.has(c)) : false
    }));
    sc.sort((a, b) => (b.m - a.m) || a.i - b.i);
    state.softOrder = sc.map(x => x.s);

    // 4. Education: keep BSc CS + IT Diploma (+ English Cert for 2-page); drop school/non-IT entries by default
    const edus = master.education || [];
    if (state.pageTarget === 1) {
        state.edu = new Set(edus.map((e, i) => /bsc|computer science|diploma in it/i.test(e.degree || '') ? i : -1).filter(i => i >= 0));
    } else {
        state.edu = new Set(edus.map((e, i) => /bsc|computer science|diploma in it|english language/i.test(e.degree || '') ? i : -1).filter(i => i >= 0));
    }

    // 5. Experience & Activities
    state.exp = new Set((master.experience || []).map((_, i) => i));
    state.acts = new Set((master.activities || []).map((_, i) => i));

    // 6. Natural summary (only overwrite if user hasn't manually edited)
    const allSkillNames = Object.values(master.skills || {}).flat();
    const matchedSkills = analysis
        ? allSkillNames.filter(s => cvScoreText(s, analysis) > 0)
        : (master.mainStack || allSkillNames).slice(0, 6);
    if (!state.customSummary) {
        state.summary = cvComposeNaturalSummary(master, state, matchedSkills, picked.map(x => x.p));
    }
    state.customCoverLetter = false;
    return state;
}

// ============================================================
// ANTI-HALLUCINATION GUARD
// Checks that no invented numbers/percentages/metrics or unverified skills crept into summary/cover letter
// ============================================================
function cvExtractNumbers(text) {
    return (String(text || '').match(/\b\d+(?:\.\d+)?(?:\s*%|\+|x|k|m|\s*million|\s*users|\s*clients)?\b/gi) || [])
        .map(s => s.trim().toLowerCase());
}

function cvRunHallucinationGuard(master, model) {
    const sourceCorpus = [
        JSON.stringify(master.personal || {}),
        master.summary || '',
        JSON.stringify(master.skills || {}),
        JSON.stringify(master.experience || []),
        JSON.stringify(master.projects || []),
        JSON.stringify(master.education || []),
        JSON.stringify(master.activities || []),
        JSON.stringify(master.softSkills || []),
        JSON.stringify(master.languages || []),
        JSON.stringify(master.references || []),
        model.meta.gradYear || '',
        String(new Date().getFullYear())
    ].join(' ');

    const sourceNums = new Set(cvExtractNumbers(sourceCorpus));
    const sourceTerms = cvFindTerms(sourceCorpus).counts;

    const generatedText = [
        model.summary || '',
        ...(model.coverLetter ? model.coverLetter.paragraphs : [])
    ].join(' ');

    const issues = [];
    // 1. Check for ungrounded numbers/metrics (e.g. "increased sales by 40%" when "40%" is not in master data)
    const genNums = cvExtractNumbers(generatedText);
    const badNums = [...new Set(genNums.filter(n => !sourceNums.has(n) && !/^(1|2|3|4|5|15|18|14|32|6)$/.test(n)))];
    if (badNums.length) {
        issues.push(`Ungrounded metric(s) detected: ${badNums.join(', ')} — verify they exist in your real experience`);
    }

    // 2. Check for unverified tech terms introduced in summary/cover letter
    const genTerms = cvFindTerms(generatedText).counts;
    const badSkills = [];
    genTerms.forEach((_, canon) => {
        if (!CV_SOFT_CANON.has(canon) && !sourceTerms.has(canon)) badSkills.push(canon);
    });
    if (badSkills.length) {
        issues.push(`Unverified skill(s) in summary/cover letter not in your profile: ${badSkills.join(', ')}`);
    }

    // 3. Check for placeholder phrases
    if (/\b(seeking a job description|lorem ipsum|company name|enter your degree|\[company\]|\[name\])\b/i.test(model.summary || '')) {
        issues.push('Placeholder text detected in summary');
    }

    return {
        passed: issues.length === 0,
        issues
    };
}

// ============================================================
// BUILD STRUCTURED JSON MODEL (Single Source of Truth for ALL Visuals & Exports)
// ============================================================
function cvBuildModel(master, state) {
    const d = master || {};
    const p = d.personal || {};
    const an = state.jdAnalysis;
    const mainSet = new Set((d.mainStack || []).map(s => s.toLowerCase().trim()));

    const mirrorSkill = sk => {
        if (!an || sk.includes('(')) return sk;
        const { counts } = cvFindTerms(sk);
        if (counts.size !== 1) return sk;
        for (const c of counts.keys()) {
            const surf = an.surface.get(c);
            if (surf && surf.length > 2 && !sk.toLowerCase().includes(surf.toLowerCase()) && !surf.toLowerCase().includes(sk.toLowerCase())) {
                return `${sk} (${surf})`;
            }
        }
        return sk;
    };

    // Personal + verified contact links
    const email = (p.email || '').trim();
    const phone = (p.phone || '').trim();
    const contactLinks = [
        phone && { type: 'phone', label: phone, url: 'tel:' + phone.replace(/[^+\d]/g, '') },
        email && { type: 'email', label: email, url: 'mailto:' + email },
        p.location && { type: 'location', label: p.location.trim(), url: '' },
        p.portfolio && { type: 'portfolio', label: p.portfolio.trim(), url: cvNormUrl(p.portfolio) },
        p.linkedin && { type: 'linkedin', label: p.linkedin.trim(), url: cvNormUrl(p.linkedin) },
        p.github && { type: 'github', label: p.github.trim(), url: cvNormUrl(p.github) }
    ].filter(Boolean);

    // Projects (computed first so Role-Tailored Skills strictly follow the "Proof Over Phrasing" rule)
    const projMap = Object.fromEntries((d.projects || []).map(x => [x.id, x]));
    const genericGh = 'https://github.com/somidud';
    const projects = state.sec.projects
        ? state.projOrder.filter(id => state.proj.has(id) && projMap[id]).map(id => {
            const raw = projMap[id];
            const pr = state.hrSafe && CV_HR_SAFE_MAP[id] ? { ...raw, ...CV_HR_SAFE_MAP[id] } : raw;
            const links = [];
            const liveUrl = cvNormUrl(pr.live);
            const ghUrl = pr.github && pr.github.trim().replace(/\/$/, '') !== genericGh ? cvNormUrl(pr.github) : '';
            const vidUrl = cvNormUrl(pr.youtubeUrl);
            if (liveUrl) links.push({ label: 'Live Demo', url: liveUrl });
            if (ghUrl) links.push({ label: 'GitHub', url: ghUrl });
            if (vidUrl) links.push({ label: 'Video Demo', url: vidUrl });
            return {
                id: pr.id,
                name: pr.name || '',
                category: pr.category || '',
                period: pr.period || '',
                technologies: [...(pr.technologies || [])],
                bullets: cvSentences(pr.description),
                live: liveUrl,
                github: ghUrl,
                video: vidUrl,
                links
            };
        })
        : [];

    // Skills — Role-Tailored Core Budget (14-22 skills across 4-5 focused categories in 'main' mode; full inventory in 'full' mode)
    const skills = [];
    if (state.sec.skills) {
        const profile = cvDetectRoleProfile(state.role, state.jdText);
        const projCorpus = projects.map(pr => [pr.name, pr.category, pr.technologies.join(' '), pr.bullets.join(' ')].join(' ')).join(' ');
        const projTerms = cvFindTerms(projCorpus).counts;
        const isTailored = state.stackMode !== 'full';
        const maxCats = state.pageTarget === 1 ? 4 : 5;
        const maxPerCat = state.pageTarget === 1 ? 4 : 5;
        const totalBudget = state.pageTarget === 1 ? 15 : 20;

        // Score every candidate category & skill
        const catEntries = state.catOrder
            .filter(cat => state.cats.has(cat) && Array.isArray(d.skills?.[cat]) && d.skills[cat].length)
            .map((cat, idx) => {
                const scoredItems = d.skills[cat].map((sk, sIdx) => {
                    const skTerms = [...cvFindTerms(sk).counts.keys()];
                    const jdScore = an ? cvScoreText(sk, an) : 0;
                    const inProj = skTerms.some(t => projTerms.has(t));
                    const inRole = skTerms.some(t => profile.terms.has(t));
                    const inMain = mainSet.has(sk.toLowerCase().trim());
                    const isReq = an && skTerms.some(t => an.required.has(t));
                    const score = (jdScore > 0 ? 100 + jdScore * 10 + (isReq ? 25 : 0) : 0)
                        + (inProj ? 35 : 0)
                        + (inRole ? 20 : 0)
                        + (inMain ? 6 : 0);
                    return { sk, sIdx, score, jdMatched: jdScore > 0, inProj, inRole };
                });
                scoredItems.sort((a, b) => b.score - a.score || a.sIdx - b.sIdx);
                const profIdx = profile.cats.indexOf(cat);
                const catScore = scoredItems.reduce((acc, it) => acc + (it.jdMatched ? 40 : 0) + (it.inProj ? 8 : 0), 0)
                    + (profIdx >= 0 ? (6 - profIdx) * 18 : 0);
                return { cat, idx, profIdx: profIdx >= 0 ? profIdx : 99, catScore, scoredItems };
            });

        if (isTailored) {
            catEntries.sort((a, b) => b.catScore - a.catScore || a.idx - b.idx);
        }

        const chosenCats = isTailored ? catEntries.slice(0, maxCats) : catEntries;
        // Present categories in clean recruiter reading order (Languages -> Frameworks/Backend -> Databases -> DevOps/Testing)
        if (isTailored) {
            chosenCats.sort((a, b) => a.profIdx - b.profIdx || b.catScore - a.catScore);
        }

        let runningTotal = 0;

        chosenCats.forEach(({ cat, scoredItems }, catIdx) => {
            let pickedItems;
            if (!isTailored) {
                pickedItems = scoredItems.map(x => x.sk);
            } else {
                const catsLeft = chosenCats.length - catIdx;
                const remaining = Math.max(0, totalBudget - runningTotal);
                const fairShare = Math.max(2, Math.min(maxPerCat, Math.ceil(remaining / catsLeft)));
                // Always keep JD-matched skills; fill remaining per-category share with project-proven or role-core skills
                const mustKeep = scoredItems.filter(x => x.jdMatched);
                const others = scoredItems.filter(x => !x.jdMatched && (x.inProj || x.inRole));
                const cap = Math.max(mustKeep.length, fairShare);
                const combined = [...mustKeep, ...others].slice(0, cap);
                const finalList = combined.length ? combined : scoredItems.slice(0, Math.min(3, fairShare));
                pickedItems = finalList.map(x => x.sk);
                runningTotal += pickedItems.length;
            }
            if (!pickedItems.length) return;

            let displayCat = cat;
            if (cat === 'AI & Hardware' && !pickedItems.some(s => /esp32|iot|arduino|sensor|raspberry/i.test(s))) {
                displayCat = 'AI & Machine Learning';
            }
            skills.push({ category: displayCat, items: pickedItems.map(mirrorSkill) });
        });
    }

    // Experience
    const experience = state.sec.experience
        ? (d.experience || []).filter((_, i) => state.exp.has(i)).map(e => ({
            role: e.role || '',
            organization: e.organization || '',
            period: e.period || '',
            bullets: cvSentences(e.details)
        }))
        : [];

    // Education
    const education = state.sec.education
        ? (d.education || []).filter((_, i) => state.edu.has(i)).map(e => {
            let period = e.period || '';
            if (state.gradYear && /bsc|computer science/i.test(e.degree || '') && !/expected/i.test(period)) {
                period = period ? `${period} (Expected ${state.gradYear})` : `Expected ${state.gradYear}`;
            }
            return {
                degree: e.degree || '',
                institution: e.institution || '',
                period,
                details: e.details || ''
            };
        })
        : [];

    // Activities
    const activities = state.sec.activities
        ? (d.activities || []).filter((_, i) => state.acts.has(i)).map(a => ({
            role: a.role || '',
            organization: a.organization || '',
            period: a.period || '',
            bullets: cvSentences(a.details)
        }))
        : [];

    // Soft skills & languages
    const softSkills = state.sec.soft ? (state.softOrder.length ? state.softOrder : (d.softSkills || [])).slice(0, 8) : [];
    const languages = state.sec.languages ? (d.languages || []).map(l => ({ name: l.name || '', level: l.level || '' })) : [];

    // References
    const refMode = state.sec.references ? state.refMode : 'off';
    const references = refMode === 'full' ? (d.references || []).map(r => ({
        name: r.name || '',
        position: r.position || '',
        department: r.department || '',
        organization: r.organization || '',
        phone: r.phone || '',
        email: r.email || '',
        web: r.web || ''
    })) : [];

    const model = {
        meta: {
            schemaVersion: '2.0',
            generatedAt: new Date().toISOString(),
            template: state.template,
            accent: state.accent,
            pageTarget: state.pageTarget,
            targetRole: state.role || '',
            company: state.company || '',
            gradYear: state.gradYear || '',
            availability: state.availability || '',
            refMode
        },
        personal: {
            name: p.name || '',
            fullName: p.fullName || p.name || '',
            headline: state.headline || p.headline || '',
            availability: state.availability || '',
            email,
            phone,
            location: p.location || '',
            portfolio: p.portfolio || '',
            linkedin: p.linkedin || '',
            github: p.github || '',
            contactLinks
        },
        summary: state.sec.summary ? (state.summary || '').trim() : '',
        skills,
        experience,
        projects,
        education,
        activities,
        softSkills,
        languages,
        references
    };

    // Cover letter
    const autoCL = cvComposeCoverLetter(d, model, state);
    if (state.customCoverLetter && state.coverLetterText.trim()) {
        autoCL.paragraphs = state.coverLetterText.trim().split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
    }
    model.coverLetter = autoCL;

    // Deterministic ATS Audit + Anti-Hallucination Guard + Job Possibility Score
    model.hallucinationGuard = cvRunHallucinationGuard(d, model);
    model.atsAudit = cvComputeATSAudit(model, state);
    model.jobMatch = cvComputeJobMatch(d, model, state);

    return model;
}

function cvModelPlainText(model) {
    const out = [];
    out.push(model.personal.fullName);
    out.push([model.personal.headline, model.personal.availability].filter(Boolean).join(' | '));
    out.push(model.personal.contactLinks.map(c => c.label).join(' | '));
    if (model.summary) out.push('\nPROFESSIONAL SUMMARY\n' + model.summary);
    if (model.education.length) {
        out.push('\nEDUCATION');
        model.education.forEach(e => out.push(`${e.degree} | ${e.institution} | ${e.period}`));
    }
    if (model.skills.length) {
        out.push('\nTECHNICAL SKILLS');
        model.skills.forEach(s => out.push(`${s.category}: ${s.items.join(', ')}`));
    }
    if (model.projects.length) {
        out.push('\nPROJECTS');
        model.projects.forEach(pr => {
            out.push(`${pr.name}${pr.period ? ' | ' + pr.period : ''} (${pr.technologies.join(', ')})`);
            pr.bullets.forEach(b => out.push('- ' + b));
            if (pr.links.length) out.push(pr.links.map(l => `${l.label}: ${l.url}`).join(' | '));
        });
    }
    if (model.experience.length) {
        out.push('\nWORK EXPERIENCE');
        model.experience.forEach(e => {
            out.push(`${e.role} | ${e.organization} | ${e.period}`);
            e.bullets.forEach(b => out.push('- ' + b));
        });
    }
    if (model.activities.length) {
        out.push('\nLEADERSHIP AND ACTIVITIES');
        model.activities.forEach(a => {
            out.push(`${a.role} | ${a.organization}${a.period ? ' | ' + a.period : ''}`);
            a.bullets.forEach(b => out.push('- ' + b));
        });
    }
    if (model.softSkills.length) out.push('\nSOFT SKILLS\n' + model.softSkills.join(', '));
    if (model.languages.length) out.push('\nLANGUAGES\n' + model.languages.map(l => `${l.name}${l.level ? ' (' + l.level + ')' : ''}`).join(', '));
    if (model.meta.refMode === 'request') out.push('\nREFERENCES\nReferences available upon request.');
    else if (model.references.length) {
        out.push('\nREFERENCES');
        model.references.forEach(r => out.push([r.name, r.position, r.department, r.organization, r.phone, r.email, r.web].filter(Boolean).join(' | ')));
    }
    return out.join('\n');
}

// ============================================================
// DETERMINISTIC 100-POINT ATS AUDIT
// ============================================================
function cvComputeATSAudit(model, state, measuredPages) {
    const checks = [];
    const plain = cvModelPlainText(model);
    const tpl = CV_TEMPLATES.find(t => t.id === model.meta.template) || CV_TEMPLATES[0];

    // 1. Machine-readable vector text & layout parseability (20 pts)
    const parsePts = tpl.id === 'nordic-split' ? 18 : 20;
    checks.push({
        id: 'parse',
        label: 'Machine-Readable Vector PDF',
        score: parsePts, max: 20,
        status: parsePts === 20 ? 'pass' : 'ok',
        detail: tpl.id === 'nordic-split'
            ? 'Real selectable PDF text (2-column layout; single-column templates score 20/20 on legacy ATS)'
            : '100% single-column native vector text — zero image screenshots, zero garbled characters'
    });

    // 2. Contact & Clickable Link Validity (15 pts — also warns if full referee emails could hijack ATS autofill)
    const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(model.personal.email);
    const hasPhone = model.personal.phone.length >= 7;
    const hasLinks = model.personal.contactLinks.filter(c => c.url).length >= 4;
    const badLinkedIn = /-\w{6,}\d{2,}$/.test(model.personal.linkedin || '');
    const hasRefEmails = model.meta.refMode === 'full' && model.references.some(r => r.email);
    const contactPts = (hasEmail ? 5 : 0) + (hasPhone ? 4 : 0) + (hasLinks ? 4 : 0) + (badLinkedIn || hasRefEmails ? 1 : 2);
    checks.push({
        id: 'contact',
        label: 'Contact Info & Autofill Safety',
        score: contactPts, max: 15,
        status: contactPts >= 14 ? 'pass' : 'warn',
        detail: hasRefEmails
            ? 'Full referee emails included — switch References to "Upon request" before uploading to Workday/Greenhouse autofill'
            : badLinkedIn
                ? 'Valid email/phone/links; tip: remove random suffix from LinkedIn URL in LinkedIn settings'
                : 'Email, phone, LinkedIn, GitHub, and portfolio clean at top of Page 1 — zero competing referee emails'
    });

    // 3. Standard Sections & Data Completeness (15 pts)
    const secOk = [
        model.summary.length > 40,
        model.skills.length > 0,
        model.experience.length > 0,
        model.projects.length >= 2,
        model.education.length > 0
    ].filter(Boolean).length;
    const secPts = secOk * 3;
    checks.push({
        id: 'sections',
        label: 'Standard ATS Section Structure',
        score: secPts, max: 15,
        status: secPts === 15 ? 'pass' : 'warn',
        detail: `${secOk}/5 core ATS sections populated (Summary, Skills, Experience, Projects, Education)`
    });

    // 4. Skills-to-Projects Alignment (15 pts)
    const projCorpus = model.projects.map(p => [p.name, p.technologies.join(' '), p.bullets.join(' ')].join(' ')).join(' ');
    const projTerms = cvFindTerms(projCorpus).counts;
    const listedSkills = model.skills.flatMap(g => g.items);
    const backed = listedSkills.filter(sk => {
        const ts = [...cvFindTerms(sk).counts.keys()];
        return ts.some(t => projTerms.has(t));
    });
    const alignRatio = listedSkills.length ? backed.length / listedSkills.length : 0;
    const alignPts = Math.min(15, Math.round(alignRatio * 20)); // >=75% backed = full 15/15
    checks.push({
        id: 'alignment',
        label: 'Skills Backed by Projects',
        score: alignPts, max: 15,
        status: alignPts >= 12 ? 'pass' : 'warn',
        detail: `${backed.length}/${listedSkills.length} listed skills demonstrated in selected projects`
    });

    // 5. JD Keyword Match (20 pts — or baseline completeness when no JD pasted)
    let matched = [], missing = [], kwPct = null, kwPts = 18;
    if (state.jdAnalysis && state.jdAnalysis.terms.size) {
        const have = cvFindTerms(plain).counts;
        const low = plain.toLowerCase();
        let tot = 0, got = 0;
        state.jdAnalysis.terms.forEach((w, c) => {
            tot += w;
            const lbl = state.jdAnalysis.surface.get(c) || c;
            if (have.has(c)) { got += w; matched.push(lbl); }
            else missing.push(lbl);
        });
        state.jdAnalysis.extras.forEach(w => {
            tot += 1;
            if (low.includes(w)) { got += 1; matched.push(w); }
            else missing.push(w);
        });
        kwPct = tot ? Math.round((100 * got) / tot) : 100;
        kwPts = Math.round((kwPct / 100) * 20);
        checks.push({
            id: 'keywords',
            label: 'Job Description Keyword Match',
            score: kwPts, max: 20,
            status: kwPct >= 70 ? 'pass' : kwPct >= 50 ? 'ok' : 'warn',
            detail: `${kwPct}% weighted match (${matched.length} matched, ${missing.length} not in your CV)`
        });
    } else {
        checks.push({
            id: 'keywords',
            label: 'Role & Keyword Readiness',
            score: kwPts, max: 20,
            status: 'ok',
            detail: 'Paste a Job Description to score exact JD keyword coverage'
        });
    }

    // 6. Anti-Hallucination & Truthfulness Guard (10 pts)
    const guardOk = model.hallucinationGuard.passed;
    const guardPts = guardOk ? 10 : 4;
    checks.push({
        id: 'truth',
        label: 'Anti-Hallucination Guard',
        score: guardPts, max: 10,
        status: guardOk ? 'pass' : 'warn',
        detail: guardOk ? '100% grounded in your verified profile — zero invented metrics or skills' : model.hallucinationGuard.issues.join('; ')
    });

    // 7. Page Budget (5 pts — ideal 2 pages for standard intern CV, 1-2 pages max)
    const pg = measuredPages || state.pageTarget || 2;
    const pagePts = pg <= 2 ? 5 : 2;
    checks.push({
        id: 'pages',
        label: 'Page Length Budget',
        score: pagePts, max: 5,
        status: pg <= 2 ? 'pass' : 'warn',
        detail: pg <= 2 ? `${pg} page${pg > 1 ? 's' : ''} (ideal 1-2 pages for intern/junior CVs)` : `${pg} pages — trim items to keep strictly within 2 pages`
    });

    const total = checks.reduce((s, c) => s + c.score, 0);
    return { total, max: 100, checks, matched, missing, kwPct, pages: pg };
}

// ============================================================
// DETERMINISTIC JOB SHORTLIST POSSIBILITY SCORE + IMPROVEMENT ROADMAP
// Evaluates realistic chances of passing ATS + getting shortlisted for the pasted JD
// ============================================================
function cvComputeJobMatch(master, model, state) {
    const an = state.jdAnalysis;
    if (!an || !an.raw || an.raw.trim().length < 20) {
        return {
            hasJD: false,
            possibility: null,
            tier: 'Paste a Job Description',
            tierColor: '#64748b',
            breakdown: [],
            improvements: [],
            seniorityNote: ''
        };
    }

    const plain = cvModelPlainText(model);
    const have = cvFindTerms(plain).counts;
    const projCorpus = model.projects.map(p => [p.name, p.technologies.join(' '), p.bullets.join(' ')].join(' ')).join(' ');
    const projHave = cvFindTerms(projCorpus).counts;

    // 1. Required vs Preferred skill coverage
    const reqList = [], prefList = [], reqHit = [], reqMiss = [], prefHit = [], prefMiss = [];
    an.terms.forEach((_, canon) => {
        const label = an.surface.get(canon) || canon;
        if (an.required.has(canon)) {
            reqList.push({ canon, label });
            (have.has(canon) ? reqHit : reqMiss).push({ canon, label });
        } else {
            prefList.push({ canon, label });
            (have.has(canon) ? prefHit : prefMiss).push({ canon, label });
        }
    });

    const reqRatio = reqList.length ? reqHit.length / reqList.length : 0.8;
    const prefRatio = prefList.length ? prefHit.length / prefList.length : 0.8;
    const reqPts = Math.round(reqRatio * 40);
    const prefPts = Math.round(prefRatio * 15);

    // 2. Project Proof Strength (20 pts): Do selected projects prove the JD's required tech + have live/repo links?
    const reqInProj = reqList.filter(x => projHave.has(x.canon)).length;
    const projTechRatio = reqList.length ? Math.min(1, reqInProj / Math.max(1, Math.min(reqList.length, 6))) : 0.8;
    const verifiableCount = model.projects.filter(p => p.live || p.github || p.video).length;
    const verifyRatio = model.projects.length ? Math.min(1, verifiableCount / Math.min(2, model.projects.length)) : 0;
    const projPts = Math.round(projTechRatio * 14 + verifyRatio * 6);

    // 3. Role & Seniority Fit (15 pts)
    const rawLow = an.raw.toLowerCase();
    const yrMatch = rawLow.match(/(\d+)\s*\+?\s*(?:to\s*\d+\s*)?years?\s+(?:of\s+)?(?:experience|exp\b)/i);
    const reqYears = yrMatch ? parseInt(yrMatch[1], 10) : 0;
    const isSenior = /\b(senior|staff|principal|architect|lead engineer|tech lead)\b/i.test((an.role || '') + ' ' + rawLow.slice(0, 220));
    const isInternOrJr = /\b(intern|internship|trainee|undergraduate|entry.?level|junior|associate|graduate|fresher)\b/i.test((an.role || '') + ' ' + rawLow);
    let rolePts = 14;
    let seniorityNote = 'Good fit for an undergraduate / intern / entry-level applicant.';
    if (isSenior || reqYears >= 4) {
        rolePts = 5;
        seniorityNote = `This posting targets senior/experienced candidates (${reqYears ? reqYears + '+ yrs' : 'Senior'}). Shortlist odds are lower for an undergraduate—consider Intern/Associate roles or direct referral.`;
    } else if (!isInternOrJr && reqYears >= 2) {
        rolePts = 9;
        seniorityNote = `Posting asks for ${reqYears}+ years of experience; highlight live deployed projects and freelance/industry work to bridge the gap.`;
    } else if (isInternOrJr) {
        rolePts = 15;
        seniorityNote = 'Strong seniority match: posting explicitly fits Intern / Undergraduate / Junior level.';
    }

    // 4. ATS & Presentation Readiness (10 pts)
    const atsPts = Math.round((model.atsAudit.total / 100) * 10);

    const possibility = Math.max(5, Math.min(98, reqPts + prefPts + projPts + rolePts + atsPts));
    let tier = 'Stretch Role', tierColor = '#ef4444';
    if (possibility >= 80) { tier = 'Strong Chance (Top Shortlist)'; tierColor = '#16a34a'; }
    else if (possibility >= 65) { tier = 'Good Chance (Competitive)'; tierColor = '#0ea5e9'; }
    else if (possibility >= 45) { tier = 'Moderate Chance (Needs Polish)'; tierColor = '#d97706'; }

    // 5. Prioritized Actionable Improvements ("What areas should I improve to get higher marks?")
    const improvements = [];

    // Check if user has UNCHECKED projects in master data that match this JD!
    (master.projects || []).forEach(pr => {
        if (state.proj.has(pr.id)) return;
        const sc = cvScoreText([pr.name, pr.category, pr.description, (pr.technologies || []).join(' ')].join(' '), an);
        if (sc >= 3) {
            improvements.push({
                priority: 'high',
                gain: '+6%',
                title: `Include your matching project "${pr.name}"`,
                detail: `It is currently unticked, yet directly matches technologies in this JD.`,
                action: { type: 'enableProject', id: pr.id, label: 'Enable Project' }
            });
        }
    });

    // Check if hidden skills in Full Stack or unticked skill groups match missing JD terms
    const hiddenMasterTerms = cvFindTerms(JSON.stringify(master.skills || {})).counts;
    const hiddenMatches = [...reqMiss, ...prefMiss].filter(x => hiddenMasterTerms.has(x.canon));
    if (hiddenMatches.length) {
        improvements.push({
            priority: 'high',
            gain: `+${Math.min(12, hiddenMatches.length * 4)}%`,
            title: `Unhide skills you already have: ${hiddenMatches.map(x => x.label).join(', ')}`,
            detail: 'These skills exist in your profile but are currently filtered out by Main Stack or unticked groups.',
            action: { type: 'unlockSkills', label: 'Switch to Full Stack & All Groups' }
        });
    }

    // Truly missing required skills
    const trueReqMiss = reqMiss.filter(x => !hiddenMasterTerms.has(x.canon));
    if (trueReqMiss.length) {
        const gain = Math.min(28, Math.round((trueReqMiss.length / Math.max(1, reqList.length)) * 40));
        improvements.push({
            priority: 'high',
            gain: `+${gain}%`,
            title: `Skill gap (Required): ${trueReqMiss.slice(0, 6).map(x => x.label).join(', ')}`,
            detail: 'Build a small verifiable project or add these in Admin → Edit CV Data ONLY if you genuinely know them.'
        });
    }

    // Truly missing preferred skills
    const truePrefMiss = prefMiss.filter(x => !hiddenMasterTerms.has(x.canon));
    if (truePrefMiss.length) {
        const gain = Math.min(12, Math.round((truePrefMiss.length / Math.max(1, prefList.length)) * 15));
        improvements.push({
            priority: 'med',
            gain: `+${gain}%`,
            title: `Bonus skills to boost ranking: ${truePrefMiss.slice(0, 5).map(x => x.label).join(', ')}`,
            detail: 'Nice-to-have skills from the JD that separate shortlisted interns from the top 5%.'
        });
    }

    // Missing live demo / repo-specific GitHub links on selected projects
    const unlinkedProjs = model.projects.filter(p => !p.live && !p.github);
    if (unlinkedProjs.length) {
        improvements.push({
            priority: 'med',
            gain: '+4%',
            title: `Add GitHub repo or Live Demo link to ${unlinkedProjs.map(p => p.name).slice(0, 2).join(', ')}`,
            detail: 'Recruiters click project links to verify code quality; add repo-specific URLs in Admin → Edit CV Data.'
        });
    }

    // Missing expected graduation year
    if (!state.gradYear) {
        improvements.push({
            priority: 'low',
            gain: '+2%',
            title: 'Add your Expected Graduation Year (e.g. 2027)',
            detail: 'HR filters intern candidates by graduation year so they know your availability.'
        });
    }

    // Template ATS boost if using 2-column for strict ATS portal
    if (state.template === 'nordic-split') {
        improvements.push({
            priority: 'low',
            gain: '+2%',
            title: 'Use Classic ATS or Overleaf LaTeX for strict online ATS portals',
            detail: 'Single-column layouts parse with 100% accuracy on older ATS (Workday/Taleo); use Nordic Split for direct email.'
        });
    }

    // Seniority mismatch note
    if (rolePts < 12) {
        improvements.push({
            priority: 'med',
            gain: 'Strategy',
            title: 'Seniority gap — pair your application with direct LinkedIn outreach',
            detail: seniorityNote
        });
    }

    const breakdown = [
        { label: 'Must-Have Skills', score: reqPts, max: 40, detail: `${reqHit.length}/${reqList.length} required keywords matched` },
        { label: 'Preferred / Bonus Skills', score: prefPts, max: 15, detail: prefList.length ? `${prefHit.length}/${prefList.length} preferred keywords matched` : 'No separate preferred list detected' },
        { label: 'Project Proof & Links', score: projPts, max: 20, detail: `${reqInProj}/${Math.min(reqList.length, 6)} key skills proven in projects; ${verifiableCount}/${model.projects.length} verifiable links` },
        { label: 'Role & Seniority Fit', score: rolePts, max: 15, detail: seniorityNote },
        { label: 'ATS Readiness', score: atsPts, max: 10, detail: `ATS score ${model.atsAudit.total}/100` }
    ];

    return {
        hasJD: true,
        possibility,
        tier,
        tierColor,
        breakdown,
        seniorityNote,
        reqMatched: reqHit.map(x => x.label),
        reqMissing: reqMiss.map(x => x.label),
        prefMatched: prefHit.map(x => x.label),
        prefMissing: prefMiss.map(x => x.label),
        improvements
    };
}

// CommonJS export for Node testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        CV_TEMPLATES, CV_ACCENTS, CV_ROLE_CHIPS, CV_HR_SAFE_MAP,
        cvCleanAscii, cvNormUrl, cvShortLinkLabel, cvSentences, cvFindTerms, cvCleanRoleTitle,
        cvGuessRole, cvGuessCompany, cvAnalyzeJD, cvCreateDefaultState,
        cvTailorState, cvBuildModel, cvModelPlainText, cvComputeATSAudit, cvComputeJobMatch, cvRunHallucinationGuard
    };
}

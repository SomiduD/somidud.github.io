window.CV_DEFAULT = {
  "personal": {
    "name": "Somidu Dilankara",
    "fullName": "R. D. Somidu Dilankara Ranasinghe",
    "headline": "Computer Science Undergraduate, University of Plymouth | Full-Stack (Java/Spring Boot, Next.js, FastAPI) & AI Engineer",
    "email": "somidu.d.ranasinghe@gmail.com",
    "phone": "+94 71 548 0383",
    "location": "Yakkala, Sri Lanka",
    "portfolio": "somidud.github.io",
    "linkedin": "linkedin.com/in/somidu-dilankara",
    "github": "github.com/somidud",
    "facebook": "facebook.com/share/1LGZ6LKfCR/"
  },
  "summary": "Computer Science undergraduate at the University of Plymouth (NSBM Green University) engineering production-grade full-stack web, backend, and applied AI software. Experienced across Java 21 / Spring Boot, React / Next.js, TypeScript, Python / FastAPI, PostgreSQL, Docker, and PyTorch — delivering concurrency-safe systems, multilingual LLM agents, custom data structures, and deep learning pipelines.",
  "skills": {
    "Programming Languages": [
      "Java (Java 21)",
      "Python",
      "TypeScript",
      "JavaScript",
      "C#",
      "Dart",
      "PHP",
      "C++",
      "C",
      "SQL",
      "HTML/CSS"
    ],
    "Frontend & Frameworks": [
      "React 19",
      "Next.js 15 (App Router)",
      "Vite",
      "Tailwind CSS",
      "Flutter"
    ],
    "Backend & APIs": [
      "Spring Boot 3",
      "Spring Security (JWT)",
      "Spring Data JPA",
      "FastAPI",
      "Pydantic",
      "Node.js",
      "Express.js",
      "RESTful APIs",
      "OpenAPI / Swagger",
      "Socket.io (WebSockets)",
      "JWT Authentication",
      "Model Context Protocol (MCP)",
      "Microservices",
      "Zod"
    ],
    "Databases": [
      "PostgreSQL",
      "Flyway",
      "MongoDB Atlas (Mongoose)",
      "SQL Server (SSMS)",
      "Firebase",
      "SQLite3",
      "Relational Schema Design"
    ],
    "DevOps, Testing & Tooling": [
      "Docker",
      "Docker Compose",
      "Nginx",
      "GitHub Actions (CI/CD)",
      "Git/GitHub",
      "JUnit 5",
      "Testcontainers",
      "pytest",
      "Jest / Vitest",
      "Playwright",
      "Chrome DevTools Protocol (CDP)",
      "Linux",
      "Agile / Scrum"
    ],
    "AI & Hardware": [
      "Google Gemini",
      "Vercel AI SDK",
      "Machine Learning / Predictive Analytics",
      "Neural Networks",
      "Google ML Kit",
      "ESP32",
      "IoT Sensors",
      "PyTorch",
      "torchvision",
      "OpenCV",
      "scikit-learn",
      "NumPy",
      "pandas",
      "Matplotlib / Seaborn",
      "Jupyter / Google Colab"
    ],
    "CS Foundations & Security": [
      "Data Structures & Algorithms",
      "Object-Oriented Programming (OOP)",
      "Design Patterns",
      "Computer Networks & Cyber Security",
      "Operating Systems",
      "Parallel Computing"
    ],
    "Data & Design": [
      "Data Curation",
      "Text & Image Annotation",
      "Dataset Validation",
      "UI/UX Design"
    ]
  },
  "experience": [
    {
      "role": "Data Annotator",
      "organization": "Innodata Inc. (Freelance)",
      "period": "Jul 2026 – Oct 2026",
      "details": "Annotated and curated structured text and image datasets to support supervised AI model training pipelines. Performed multi-pass dataset validation and quality assurance checks to enforce strict labeling guidelines and data consistency."
    },
    {
      "role": "Graphic Designer / IT Technician",
      "organization": "Ananda Printers and Publisher",
      "period": "Feb 2024 – Aug 2025",
      "details": "Designed print-ready layouts and digital visual assets for commercial publishing projects under tight turnaround schedules. Provided hands-on IT support, hardware and software troubleshooting, and workstation maintenance to maintain reliable daily operations."
    },
    {
      "role": "Freelance Graphic Designer",
      "organization": "Fiverr",
      "period": "Feb 2024 – Aug 2025",
      "details": "Delivered custom branding and digital graphic design solutions for international clients with a focus on clean visual hierarchy. Managed end-to-end client communication, requirement gathering, and iterative revisions across concurrent design orders."
    }
  ],
  "projects": [
    {
      "id": 10,
      "name": "Serendib Foodservice — B2B Food Ordering & Expiry-Aware Inventory Platform",
      "category": "Java • Spring Boot • Full-Stack • DevOps",
      "description": "Engineered a full-stack B2B foodservice distribution platform modeled on Sysco's regional hub workflow for Sri Lankan hospitality kitchens, supporting multi-warehouse catalogs, batch-level stock tracking, and end-to-end order fulfillment (PLACED -> CONFIRMED -> PACKED -> DELIVERED). Built an expiry-aware FEFO (First-Expired, First-Out) allocation engine backed by PostgreSQL partial composite indexing, automatically excluding expired batches and splitting multi-batch shipments with recall traceability. Eliminated overselling under concurrent last-item checkouts using deterministic productId lock ordering, PostgreSQL SELECT ... FOR UPDATE pessimistic locking, and @Version optimistic checks — verified with multi-threaded JUnit 5 + Testcontainers concurrency stress tests. Implemented stateless JWT (HS256) RBAC across RESTAURANT, WAREHOUSE_STAFF, and ADMIN roles with RFC 7807 ProblemDetail error handling, OpenAPI/Swagger docs, a React 19 + TypeScript portal, multi-stage Docker Compose deployment, and GitHub Actions CI.",
      "technologies": [
        "Java 21",
        "Spring Boot 3.4",
        "Spring Security (JWT)",
        "Spring Data JPA",
        "PostgreSQL 16",
        "Flyway",
        "React 19",
        "TypeScript",
        "Vite",
        "JUnit 5",
        "Testcontainers",
        "Docker",
        "Nginx",
        "GitHub Actions"
      ],
      "youtubeUrl": "https://www.youtube.com/embed/nrkHFEeqspw?si=2JIAF72cDie1iZUO",
      "orient": "landscape",
      "github": "https://github.com/SomiduD/serendib-foodservice",
      "live": "#",
      "userAdded": false
    },
    {
      "id": 11,
      "name": "Lanka Nakath & Kendara — Full-Stack Vedic Astrology & Ephemeris Platform",
      "category": "Next.js • Python FastAPI • Computational Astronomy",
      "description": "Architected and built a full-stack Sri Lankan Sinhala astrology, auspicious time (Nakath), and horoscope platform using Next.js 15 (TypeScript), Tailwind CSS v4, and a Python FastAPI backend powered by the Swiss Ephemeris (pyswisseph) C-extension library. Engineered a high-precision Sidereal Zodiac (Lahiri Ayanamsa) engine with a rule-based historical Sri Lankan timezone resolver (1906–present) handling all 1940–2006 UTC+5:30 / UTC+6:00 / UTC+6:30 transitions, bisection root-finding to <2s precision for Daily Panchanga, 120-year Vimshottari Dasha, 20 Porondam matching, Gochara Apala/remedy predictions, and optional grounded Gemini API summarization. Designed responsive Sinhala Unicode UI with interactive vector SVG 12-house Kendara charts and A4 print-engineered Sinhala PDF reports; verified with 17 automated pytest unit/API tests.",
      "technologies": [
        "Next.js 15",
        "React 19",
        "TypeScript",
        "Tailwind CSS",
        "Python",
        "FastAPI",
        "Pydantic",
        "Swiss Ephemeris",
        "pytest",
        "SVG",
        "Google Gemini"
      ],
      "youtubeUrl": "",
      "orient": "auto",
      "github": "https://github.com/SomiduD/Nakath",
      "live": "#",
      "userAdded": false
    },
    {
      "id": 12,
      "name": "Lanka-DS — Java Data Structures Library (Built From Scratch)",
      "category": "Java • DSA • Core CS • Benchmarking",
      "description": "Built 8 core data structures from scratch in Java without using java.util collections: dynamic ArrayList, doubly LinkedList, separate-chaining HashMap (0.75 load-factor rehashing), Stack, circular-array Queue, BinarySearchTree (3-case deletion & traversals), binary MinHeap, and WeightedGraph. Implemented BFS, DFS, and Dijkstra's shortest-path algorithm using only custom structures and modeled a Sri Lankan intercity road network for pathfinding. Verified with 21 JUnit 5 unit tests covering edge cases (dynamic resizing, null keys, hash collisions, BST deletion, disconnected vertices) and benchmarked against java.util equivalents over 50k–100k operations.",
      "technologies": [
        "Java",
        "OOP",
        "Generics",
        "Data Structures & Algorithms",
        "JUnit 5",
        "Git"
      ],
      "youtubeUrl": "",
      "orient": "auto",
      "github": "https://github.com/SomiduD/lanka-ds",
      "live": "#",
      "userAdded": false
    },
    {
      "id": 1,
      "name": "Kapruka AI Shopping Assistant",
      "category": "AI Agent • Next.js • MCP",
      "description": "Intelligent multilingual e-commerce conversational shopping agent for Sri Lanka's Kapruka platform. Integrates the Model Context Protocol (MCP) to dynamically interface with product catalogs, with resilient intent-parsing pipelines (Zod schema generation + regex heuristics) that extract pricing constraints, sorting keys and product queries from English, Sinhala, Tamil and Singlish input.",
      "technologies": [
        "Next.js",
        "TypeScript",
        "Google Gemini",
        "Vercel AI SDK",
        "MCP",
        "Zod"
      ],
      "youtubeUrl": "https://www.youtube.com/embed/Ev-ln0LM5_c?si=6z4qeTu8q6v4p1h6",
      "orient": "landscape",
      "github": "https://github.com/somidud",
      "live": "https://kapruka-agent-black.vercel.app/",
      "userAdded": false
    },
    {
      "id": 2,
      "name": "CollabBoard — Real-Time Kanban Platform",
      "category": "Full-Stack • Real-Time • DevOps",
      "description": "Full-stack real-time agile task management system with Socket.io live bidirectional updates and user presence, secure JWT authentication, MongoDB Atlas schema modeling with offline resilience, Jest/Vitest test suites, Docker Compose containerization and GitHub Actions CI/CD pipelines.",
      "technologies": [
        "React",
        "Node.js",
        "MongoDB",
        "Socket.io",
        "Docker",
        "GitHub Actions"
      ],
      "youtubeUrl": "https://drive.google.com/file/d/17vVW-0vQ64r1esTufP_mrD_rFVVZ_-2h/view?usp=drive_link",
      "orient": "landscape",
      "github": "https://github.com/somidud",
      "live": "https://full-stack-dev-with-react-health-we.vercel.app/",
      "userAdded": false
    },
    {
      "id": 8,
      "name": "CIFAR-10 Image Classification — Neural Network Comparison Study",
      "category": "Deep Learning • PyTorch • Computer Vision",
      "period": "",
      "description": "Led a 4-member team to implement and benchmark MLP and CNN architectures on CIFAR-10 (60,000 RGB images, 10 classes) with a leakage-free 45k/5k/10k split and shared training contract. Built a 3-layer MLP (3.68M params, 52.6% accuracy) and a lightweight CNN (60k params, 71.0% accuracy), delivering an 18 pp gain with 61x fewer parameters; applied dropout and data augmentation (rotation, translation) to reach 76.5% accuracy. Conducted width and depth scaling across 9 CNN variants with fixed-seed, three-seed mean/std reporting and automated result serialisation across Colab notebooks.",
      "technologies": [
        "Python",
        "PyTorch",
        "torchvision",
        "NumPy",
        "pandas",
        "scikit-learn",
        "Matplotlib",
        "Seaborn",
        "Google Colab (T4 GPU)",
        "Google Drive API",
        "Git/GitHub"
      ],
      "youtubeUrl": "",
      "orient": "auto",
      "github": "https://github.com/SomiduD/AI-ML-Module-Cifar10-classification",
      "live": "#",
      "userAdded": false
    },
    {
      "id": 9,
      "name": "Real-Time Facial Expression Recognition (FER2013)",
      "category": "Computer Vision • PyTorch • OpenCV",
      "period": "",
      "description": "Leading a 4-member team building a PyTorch CNN that classifies seven facial expressions from the FER2013 dataset. Responsible for the data pipeline, baseline CNN architecture, training engine, and team code integration. Designing controlled ablation experiments across data augmentation, batch normalisation, dropout, weight decay, and class weighting, and integrating the model into an OpenCV webcam app displaying live predictions with confidence scores.",
      "technologies": [
        "Python",
        "PyTorch",
        "torchvision",
        "OpenCV",
        "NumPy",
        "scikit-learn",
        "Matplotlib",
        "Jupyter",
        "Google Colab",
        "Git/GitHub"
      ],
      "youtubeUrl": "",
      "orient": "auto",
      "github": "https://github.com/SomiduD/PUSL3123-Assignment-2-FER2013-Emotion-Recognition-Using-Deep-Learning",
      "live": "#",
      "userAdded": false
    },
    {
      "id": 3,
      "name": "Lottery Intelligence & Web RPA Engine",
      "category": "Automation • Predictive Analytics",
      "description": "Automated prediction and purchasing platform combining headless web scraping, real-time Chromium RPA (Chrome DevTools Protocol) and dual-engine predictive analytics. Scoring pipeline uses statistical frequency models and a 15-factor pattern engine (Markov chains, gap detection) to evaluate and prune ticket pools in real time.",
      "technologies": [
        "Python",
        "Playwright",
        "SQLite3",
        "CDP",
        "Markov Chains"
      ],
      "youtubeUrl": "",
      "orient": "auto",
      "github": "https://github.com/somidud",
      "live": "#",
      "userAdded": false
    },
    {
      "id": 4,
      "name": "PlannGo",
      "category": "Mobile App • Tourism • Flutter",
      "description": "Intuitive tourism mobile app focused on clean UX, user profile architectures and navigation flows. Structures text, category and location metadata so search results stay relevant and custom trip planning in Sri Lanka is seamless.",
      "technologies": [
        "Flutter",
        "Dart",
        "Firebase"
      ],
      "youtubeUrl": "",
      "orient": "auto",
      "github": "https://github.com/somidud",
      "live": "#",
      "userAdded": false
    },
    {
      "id": 5,
      "name": "IoT Fire Fighting Robot",
      "category": "Embedded Firmware • Robotics",
      "description": "Integrated hardware modules streaming data logs from infrared flame sensors and ultrasonic tracking sensors. Backend validation thresholds parse raw physical parameters into clean execution logic for autonomous navigation and response.",
      "technologies": [
        "ESP32",
        "C++",
        "IoT Sensors"
      ],
      "youtubeUrl": "https://youtube.com/shorts/0dKcyFqrr4Y?si=XfxDNbM0vdmw1Ls5",
      "orient": "auto",
      "github": "https://github.com/somidud",
      "live": "#",
      "userAdded": false
    },
    {
      "id": 6,
      "name": "Greenify",
      "category": "Sustainability • AI Mobile App",
      "description": "Eco-centric mobile application featuring an AI waste vision scanner (Google ML Kit). Tracks environmental impact metrics with highly visual data representation and accurate metadata tagging that keeps a real-time admin dashboard structurally consistent.",
      "technologies": [
        "Flutter",
        "Google ML Kit",
        "Firebase",
        "Full-Stack"
      ],
      "youtubeUrl": "",
      "orient": "auto",
      "github": "https://github.com/somidud",
      "live": "#",
      "userAdded": false
    },
    {
      "id": 7,
      "name": "UtilityOne",
      "category": "Web App • Relational Databases",
      "description": "Normalized relational database schemas for centralized utility management with rigid field constraints and automated triggers. Data cleaning and validation scripts enforce metadata integrity across multi-user structures.",
      "technologies": [
        "PHP",
        "SQL Server",
        "Database Triggers",
        "SSMS"
      ],
      "youtubeUrl": "",
      "orient": "auto",
      "github": "https://github.com/somidud",
      "live": "#",
      "userAdded": false
    }
  ],
  "education": [
    {
      "institution": "NSBM Green University (Affiliated with Plymouth University, UK)",
      "degree": "BSc (Hons) Computer Science",
      "period": "2024 – Present",
      "details": "Coursework through Year 3 Semester 1: Software Engineering (1 & 2), Data Structures & Algorithms, Full-Stack Development, Artificial Intelligence, Information Management & Retrieval, Computer Systems, Parallel Computing, and Cyber Security & Networks."
    },
    {
      "institution": "University of Colombo",
      "degree": "Advanced Certificate in Immunology & Molecular Biology (Honours)",
      "period": "May 2024",
      "details": "Scientific research methodologies and molecular biology fundamentals."
    },
    {
      "institution": "Bandaranayake College, Gampaha",
      "degree": "G.C.E. Advanced Level (Biology Stream)",
      "period": "2023",
      "details": "Advanced Level studies in the Biology stream."
    },
    {
      "institution": "National Institute of Business Management (NIBM)",
      "degree": "Advanced Certificate in English Language (Merit)",
      "period": "Nov 2022",
      "details": "Technical writing, presentations and professional communication."
    },
    {
      "institution": "Esoft Metro Campus (Pearson)",
      "degree": "Diploma in IT (International)",
      "period": "Aug 2018",
      "details": "IT fundamentals, networking essentials and hardware concepts."
    },
    {
      "institution": "Esoft Metro Campus (Pearson)",
      "degree": "Diploma in English (International)",
      "period": "Aug 2018",
      "details": "Professional English communication."
    },
    {
      "institution": "Bandaranayake College, Gampaha",
      "degree": "G.C.E. Ordinary Level (A7, B2)",
      "period": "2017",
      "details": "Ordinary Level results: 7 A passes and 2 B passes."
    },
    {
      "institution": "Anura Junior Model School",
      "degree": "Grade 5 Scholarship (Score: 165)",
      "period": "Primary",
      "details": "Passed the Grade 5 Scholarship examination with a score of 165."
    }
  ],
  "profile": {
    "images": [
      "SomiduD.jpeg"
    ],
    "interval": 8
  },
  "softSkills": [
    "Leadership",
    "Team Collaboration",
    "Communication",
    "Problem Solving",
    "Time Management",
    "Adaptability",
    "Creativity",
    "Attention to Detail"
  ],
  "languages": [
    {
      "name": "English",
      "level": "Professional proficiency"
    },
    {
      "name": "Sinhala",
      "level": "Native"
    }
  ],
  "activities": [
    {
      "role": "Executive Lead — Social Media & Content Creation",
      "organization": "CompuVate Association",
      "period": "",
      "details": "Leads the association's social media presence and content creation."
    },
    {
      "role": "Computer Science Batch Representative",
      "organization": "NSBM Green University",
      "period": "",
      "details": "Represents the Computer Science batch and acts as the link between students and the faculty."
    }
  ],
  "references": [
    {
      "name": "Pavithra Subashini",
      "position": "Head - Industry Collaboration Unit; Senior Lecturer",
      "department": "Department of Software Engineering and Computer Security, Faculty of Computing",
      "organization": "NSBM Green University",
      "phone": "Mobile: +94 (77) 618 1390",
      "email": "pavithras@nsbm.ac.lk",
      "web": ""
    },
    {
      "name": "Rasika Ranaweera (PhD)",
      "position": "Head, Department of Software Engineering and Computer Security",
      "department": "Faculty of Computing",
      "organization": "NSBM Green University, Mahenwaththa, Pitipana, Homagama, Sri Lanka",
      "phone": "Direct: +94 (11) 544 5000 | Mobile: +94 (76) 668 4965 | General: +94 (11) 544 6026",
      "email": "ranaweera.r@nsbm.ac.lk",
      "web": "www.nsbm.ac.lk"
    }
  ],
  "mainStack": [
    "Java (Java 21)",
    "Spring Boot 3",
    "Spring Security (JWT)",
    "Spring Data JPA",
    "PostgreSQL",
    "Flyway",
    "Python",
    "FastAPI",
    "Pydantic",
    "TypeScript",
    "JavaScript",
    "C#",
    "Dart",
    "PHP",
    "SQL",
    "React 19",
    "Next.js 15 (App Router)",
    "Tailwind CSS",
    "Flutter",
    "Node.js",
    "Express.js",
    "RESTful APIs",
    "OpenAPI / Swagger",
    "Socket.io (WebSockets)",
    "JWT Authentication",
    "Model Context Protocol (MCP)",
    "MongoDB Atlas (Mongoose)",
    "SQL Server (SSMS)",
    "Firebase",
    "Docker",
    "Docker Compose",
    "Nginx",
    "GitHub Actions (CI/CD)",
    "Git/GitHub",
    "JUnit 5",
    "Testcontainers",
    "pytest",
    "Jest / Vitest",
    "Playwright",
    "Agile / Scrum",
    "Google Gemini",
    "Vercel AI SDK",
    "Machine Learning / Predictive Analytics",
    "Google ML Kit",
    "ESP32",
    "Data Structures & Algorithms",
    "Object-Oriented Programming (OOP)",
    "C++",
    "HTML/CSS",
    "SQLite3",
    "Zod",
    "PyTorch",
    "torchvision",
    "OpenCV",
    "scikit-learn",
    "NumPy",
    "pandas"
  ]
};
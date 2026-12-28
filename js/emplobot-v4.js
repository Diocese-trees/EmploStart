/*
 * EmploStart Alpha v4.3 Shell Sync, Splash Role Picker, Dashboard Charts, Tool Memory & Emplobot
 * - Zero floating Helping Hand toggle/drawer: Helping Hand sits directly next to Profile in nav
 * - Splash screen with delayed rolling questions, two choice buttons, and role dropdown for Test it out
 * - Main Profile Dashboard with rolling two-choice prompts, user photo/name/role card, and flat SVG pie/donut charts
 * - Persistent localStorage memory for all 6 career tool windows (inputs, runs, interview drafts)
 * - Unifies 11-topic coach-knowledge.json + dry-humour fallback + hardened Vercel AI proxy (/api/ai)
 * - Pure DOM node creation with textContent / createElementNS only (zero unsafe markup sinks)
 */
(function (root) {
  'use strict';

  var PREF_LIVE_KEY = 'emplostart:v4_live_gemini';
  var PREF_TONE_KEY = 'emplostart:v4_bot_tone';
  var PREF_LINES_KEY = 'emplostart:v4_bot_lines';
  var PREF_REDACT_KEY = 'emplostart:v4_redact_pii';
  var SURVEY_DONE_KEY = 'emplostart:survey_done:v1';
  var TOOL_RUNS_KEY = 'emplostart:v4_tool_runs';
  var TOOL_MEMORY_KEY = 'emplostart:v4_tool_memory_v1';
  var AVATAR_KEY = 'emplostart:v4_avatar_dataurl';
  var CHAT_COUNT_KEY = 'emplostart:v4_chat_count';
  var QUICK_ROLE_KEY = 'emplostart:v4_quick_role';
  var SOCIALS_KEY = 'emplostart:v4_socials_v1';
  var SWIPE_KEY = 'emplostart:v4_swipe_answers_v1';
  var ATTACH_META_KEY = 'emplostart:v4_attachments_v1';

  var KNOWLEDGE = null;
  var HISTORY = [];
  var SERVER_HEALTH = { checked: false, geminiAvailable: false, model: null };
  var ACTIVE_ROUTE = 'profile';
  var ACTIVE_TOOL = '';
  var splashRollerTimer = null;
  var dashRollerTimer = null;
  var splashRollerIdx = 0;
  var dashRollerIdx = 0;
  var RESTORING_TOOL = false;

  var SVG_NS = 'http://www.w3.org/2000/svg';

  var ROLE_TO_PERSONA = {
    'Student / Fresh Graduate': 'student',
    'Software Engineer / Developer': 'stuck_employee',
    'HR / People Operations': 'stuck_employee',
    'Marketing / Growth Specialist': 'stuck_employee',
    'Operations / Logistics Coordinator': 'stuck_employee',
    'Product / Project Manager': 'stuck_employee',
    'Data Analyst / Finance': 'stuck_employee',
    'Sales / Business Development': 'stuck_employee',
    'Designer / Creative': 'beginner_ai_brand',
    'Founder / Builder': 'founder',
    'Returning After Career Break': 'women_career',
    'Career Switcher': 'stuck_employee',
    'Educator / Researcher': 'beginner_ai_brand',
    'New to AI / Non-Technical': 'beginner_ai_brand'
  };

  var SPLASH_QUESTIONS = [
    'Ready for your next career move without sending files away?',
    'Sent thirty applications and still hearing silence?',
    'Not sure which skills prove your real value to recruiters?',
    'Considering a career switch without starting from zero?',
    'Want clear interview answers instead of rehearsed jargon?',
    'Curious which AI workflows genuinely fit your role?'
  ];

  var DASH_PROMPTS = [
    {
      q: 'What feels most urgent in your job search today?',
      a: { label: 'Check my CV', target: 'tool:ats' },
      b: { label: 'Ask Helping Hand', target: 'chat' }
    },
    {
      q: 'Want to explore a new direction or sharpen your current lane?',
      a: { label: 'Plan a pivot', target: 'tool:pivot' },
      b: { label: 'Upgrade headline', target: 'tool:profile' }
    },
    {
      q: 'Checking a job offer or preparing for the next interview?',
      a: { label: 'Market & Pay Check', target: 'tool:market' },
      b: { label: 'Interview Prep', target: 'tool:interview' }
    },
    {
      q: 'Prefer step-by-step reading or hands-on practice?',
      a: { label: 'Read Tool Guides', target: 'resources' },
      b: { label: 'Explore 6 Tools', target: 'tools' }
    },
    {
      q: 'Want to map adjacent roles or refine your profile details?',
      a: { label: 'Reimagination Lab', target: 'tool:reimagine' },
      b: { label: 'Full Setup', target: 'survey' }
    }
  ];

  var HOOK_HEADERS = [
    'The job market is the problem, you are not.',
    'Stop rewriting your CV at 2am for a silent portal.',
    'Your real experience is stronger than your LinkedIn headline.',
    'Six sharp tools. Zero logins. Zero tracking.',
    'Turn vague job posts into a clear checklist in minutes.',
    'Good candidates lose to bad formatting every single day.',
    'You do not need ten certificates. You need proof.',
    'One calm plan beats forty panicked applications.',
    'Prep the tough interview questions before the room goes quiet.',
    'Switch careers without pretending your past never happened.',
    'Know what a fair offer looks like before you say yes.',
    'Build your story once. Let every tool carry it forward.'
  ];

  var PERSONA_LABELS = {
    stuck_employee: 'Stuck Employee',
    student: 'Student / Fresh Grad',
    founder: 'Founder / Builder',
    women_career: 'Returning / Advancing',
    beginner_ai_brand: 'New to AI'
  };

  var SWIPE_CARDS = [
    {
      id: 'stage',
      tag: '01 · RIGHT NOW',
      icon: 'compass',
      q: 'What sounds most like your week?',
      left: { label: 'Applying nonstop', value: 'applying', persona: 'stuck_employee' },
      right: { label: 'Starting fresh', value: 'starting', persona: 'student' }
    },
    {
      id: 'blocker',
      tag: '02 · FRICTION',
      icon: 'shield',
      q: 'Where do you get stuck first?',
      left: { label: 'CV gets ghosted', value: 'ats', persona: 'stuck_employee' },
      right: { label: 'Unsure my lane', value: 'pivot', persona: 'women_career' }
    },
    {
      id: 'proof',
      tag: '03 · STRENGTH',
      icon: 'spark',
      q: 'How do you like to show proof?',
      left: { label: 'Shipped projects', value: 'portfolio', persona: 'founder' },
      right: { label: 'Clear numbers', value: 'metrics', persona: 'stuck_employee' }
    },
    {
      id: 'ai',
      tag: '04 · AI COMFORT',
      icon: 'bot',
      q: 'How comfy are you with AI tools?',
      left: { label: 'Brand new', value: 'beginner', persona: 'beginner_ai_brand' },
      right: { label: 'Use it daily', value: 'fluent', persona: 'founder' }
    },
    {
      id: 'next',
      tag: '05 · NEXT MOVE',
      icon: 'target',
      q: 'Pick the win you want this week.',
      left: { label: 'Fix LinkedIn', value: 'linkedin', persona: 'beginner_ai_brand' },
      right: { label: 'Nail interviews', value: 'interview', persona: 'student' }
    },
    {
      id: 'pace',
      tag: '06 · PACE',
      icon: 'bolt',
      q: 'What pace fits your real life?',
      left: { label: 'Steady steps', value: 'steady', persona: 'women_career' },
      right: { label: 'Fast sprint', value: 'sprint', persona: 'founder' }
    }
  ];

  var TOOL_DEFS = [
    {
      id: 'pivot',
      num: '01',
      title: 'Pivot',
      subtitle: 'New Career',
      icon: 'pivot',
      desc: 'New Career',
      sample: {
        current: 'Operations Coordinator',
        target: 'Product Operations Manager',
        skills: 'process design, spreadsheet modeling, stakeholder updates, QA checklists',
        strengths: 'clear documentation, calm prioritization, cross-team follow-through',
        hoursPerWeek: '6',
        runway: 'transition',
        risk: 'medium',
        network: 'some'
      }
    },
    {
      id: 'market',
      num: '02',
      title: 'Worth',
      subtitle: 'Find your Value',
      icon: 'worth',
      desc: 'Find your Value',
      sample: {
        role: 'Product Operations Specialist',
        region: 'Karachi / Remote',
        years: '3 years',
        transparency: 'partial'
      }
    },
    {
      id: 'ats',
      num: '03',
      title: 'Hey! DOC',
      subtitle: 'Check your ATS',
      icon: 'doc',
      desc: 'Check your ATS',
      sample: {
        resume: 'Operations Coordinator with 4 years organizing weekly delivery schedules, building Excel KPI trackers, training 6 new hires, and cutting manual reporting time from 2 days to 4 hours. Skills: SQL basics, Excel, process mapping, Jira, stakeholder reporting.',
        jd: 'Seeking a Product Operations Analyst with experience in process mapping, Excel or SQL reporting, Jira workflow coordination, cross-functional documentation, and KPI tracking. Strong written communication and onboarding experience preferred.'
      }
    },
    {
      id: 'reimagine',
      num: '04',
      title: 'Hero',
      subtitle: 'Career Roadmap Planner',
      icon: 'hero',
      desc: 'Career Roadmap Planner',
      sample: {
        current: 'Operations Coordinator',
        workStyle: 'operator',
        strengths: 'turning messy routines into clear checklists, training teammates',
        interests: 'workflow automation, HR systems, product operations',
        constraints: 'remote or hybrid preferred, realistic weekly hours'
      }
    },
    {
      id: 'interview',
      num: '05',
      title: 'Phone a HR',
      subtitle: 'Interview Prep',
      icon: 'phone',
      desc: 'Interview Prep',
      sample: {
        role: 'Product Operations Analyst',
        level: '1 to 3 years'
      }
    },
    {
      id: 'profile',
      num: '06',
      title: 'LinkedIn Lunatic',
      subtitle: 'Optimizer for LinkedIn',
      icon: 'linkedin',
      desc: 'Optimizer for LinkedIn',
      sample: {
        headline: 'Operations Coordinator turning scattered workflows into reliable weekly systems',
        summary: 'Four years coordinating logistics, reporting, and onboarding across busy operational teams. Focused on measurable process clarity and practical team playbooks.',
        bullets: 'Rebuilt weekly stock tracker in Excel and reduced reporting delay from 2 days to 4 hours\nOnboarded and trained 6 new coordinators using a written playbook\nStandardized QA handoff checklist across 3 teams',
        targetRole: 'Product Operations Analyst'
      }
    }
  ];

  var VIDEO_SERIES = [
    { id: 'mindset', title: 'Mindset', icon: 'mindset' },
    { id: 'ai_jobs', title: 'AI for JOBS', icon: 'ai' },
    { id: 'reset', title: 'Reset', icon: 'reset' },
    { id: 'plan', title: 'Plan', icon: 'plan' },
    { id: 'career', title: 'Career', icon: 'career' },
    { id: 'upskill', title: 'Upskill', icon: 'upskill' },
    { id: 'loop', title: 'Loop', icon: 'loop' },
    { id: 'drift', title: '180 Drift', icon: 'drift' }
  ];

  var RESOURCE_DOCS = [
    {
      id: 'res-manual',
      cat: 'guides',
      kind: 'PDF',
      title: 'EmploStart Manual',
      subtitle: 'Full guide',
      icon: 'book',
      pdfUrl: 'docs/EmploStart-User-Manual.pdf',
      filename: 'EmploStart-User-Manual.pdf',
      tldr: 'Complete walkthrough of EmploStart: local-only privacy, profile setup, all 6 career tools, prompt packs, and the 30-day sprint.',
      sections: []
    },
    {
      id: 'res-resume-tpl',
      cat: 'templates',
      kind: 'Template',
      title: 'Resume Templates',
      subtitle: 'Single-column ATS',
      icon: 'doc',
      filename: 'EmploStart-Resume-Template.md',
      tldr: 'Clean single-column resume format with zero tables, zero skill bars, and action-plus-outcome bullets parsers can read accurately.',
      sections: [
        { h: 'Header', b: 'Full Name | City, Country | Email | LinkedIn URL | Portfolio URL' },
        { h: 'Summary (2 lines)', b: 'Role focus + years of experience + one concrete outcome you delivered recently.' },
        { h: 'Experience Bullet Formula', b: 'Action verb + what you built or fixed + tool used + measurable result (time saved, accuracy, scale).' },
        { h: 'Formatting Rules', b: 'Plain headings (Experience, Skills, Education), standard font, no columns, no icons, export .docx or text-based .pdf.' }
      ]
    },
    {
      id: 'res-cv-tpl',
      cat: 'templates',
      kind: 'Template',
      title: 'CV Templates',
      subtitle: 'Master CV pack',
      icon: 'layers',
      filename: 'EmploStart-Master-CV-Template.md',
      tldr: 'Full master CV blueprint that stores every role, metric, and project so you can trim fast for any target job post.',
      sections: [
        { h: 'Core Sections', b: 'Profile, Core Competencies, Full Work History, Selected Projects, Education, Certifications, Languages.' },
        { h: 'Master Storage Habit', b: 'Never delete old achievements here. Duplicate this document and trim down to 1 to 2 pages per application.' },
        { h: 'Proof Checklist', b: 'Verify every date, team size, and percentage before submitting to any hiring team.' }
      ]
    },
    {
      id: 'res-portfolio-tpl',
      cat: 'templates',
      kind: 'Template',
      title: 'Portfolio Templates',
      subtitle: 'Web, PDF & DOCX',
      icon: 'grid',
      filename: 'EmploStart-Portfolio-Template.md',
      tldr: 'Three-project case study structure that proves real thinking in under 90 seconds per reviewer.',
      sections: [
        { h: 'Project Card Structure', b: 'Title, Role, Timeline, Problem (2 lines), What You Changed (3 bullets), Outcome & Proof Link.' },
        { h: 'Works Anywhere', b: 'Host on Notion, GitHub, Carrd, or attach directly as a crisp 3-page PDF in Finish Profile.' },
        { h: 'Zero Fluff Rule', b: 'Lead with screenshots, deliverables, or before-and-after metrics instead of long introductions.' }
      ]
    },
    {
      id: 'res-prompt-lib',
      cat: 'prompts',
      kind: '14 Prompts',
      title: 'Prompt Library',
      subtitle: 'Open workbench',
      icon: 'spark',
      route: 'library',
      tldr: 'Fourteen local prompt templates mapped to your profile for CV edits, LinkedIn headlines, outreach, and interview prep.',
      sections: []
    },
    {
      id: 'res-guide-pivot',
      cat: 'guides',
      kind: 'Guide',
      title: 'Pivot Guide',
      subtitle: 'New Career',
      icon: 'pivot',
      filename: 'EmploStart-Pivot-Guide.md',
      tldr: 'Use Pivot to match skills you already have with your next role, then plan realistic weekly hours across 3 phases.',
      sections: [
        { h: 'Before You Start', b: 'Pick one specific target title instead of searching broadly.' },
        { h: 'Three Phases', b: 'Stabilise (week 1 to 2), Build Bridge Proof (week 3 to 6), Apply & Network (week 7+).' },
        { h: 'Next Step', b: 'Open Pivot inside Tools and press Sample to test a full transition roadmap.' }
      ]
    },
    {
      id: 'res-guide-worth',
      cat: 'guides',
      kind: 'Guide',
      title: 'Worth Guide',
      subtitle: 'Find your Value',
      icon: 'worth',
      filename: 'EmploStart-Worth-Guide.md',
      tldr: 'Verify fair pay using transparent local benchmarks and spot vague job posts before investing hours.',
      sections: [
        { h: 'No Guesswork', b: 'EmploStart never invents pay figures. Worth builds your local market verification checklist.' },
        { h: 'Screening Questions', b: 'Ask for the approved salary band, role scope, and review cadence in the very first call.' },
        { h: 'Red Flags', b: 'Hidden ranges combined with urgent deadlines and 10 unrelated responsibilities.' }
      ]
    },
    {
      id: 'res-guide-ats',
      cat: 'guides',
      kind: 'Guide',
      title: 'Hey! DOC Guide',
      subtitle: 'Check your ATS',
      icon: 'doc',
      filename: 'EmploStart-ATS-Guide.md',
      tldr: 'Compare your CV text against one real job post to uncover missing terms and parser traps locally.',
      sections: [
        { h: 'Paste Honest Text', b: 'Add your CV and the full target job description side by side.' },
        { h: 'Fix Only Real Gaps', b: 'Add missing keywords only where you genuinely have matching proof or deliverables.' },
        { h: 'Layout Check', b: 'Remove multi-column tables, graphics, and text boxes that blind automated parsers.' }
      ]
    },
    {
      id: 'res-guide-hero',
      cat: 'guides',
      kind: 'Guide',
      title: 'Hero Guide',
      subtitle: 'Roadmap planner',
      icon: 'hero',
      filename: 'EmploStart-Hero-Guide.md',
      tldr: 'Pick your work style and real constraints to map adjacent careers without quitting overnight.',
      sections: [
        { h: 'Start With Energy', b: 'Choose the work style that drains you least (Builder, Analyst, People, Operator, Communicator, Advisor).' },
        { h: 'Respect Constraints', b: 'Enter remote preference, evening hours, or location limits honestly.' },
        { h: 'Prototype Small', b: 'Test one adjacent role direction for 7 days before committing.' }
      ]
    },
    {
      id: 'res-guide-phone',
      cat: 'guides',
      kind: 'Guide',
      title: 'Phone a HR Guide',
      subtitle: 'Interview prep',
      icon: 'phone',
      filename: 'EmploStart-Interview-Guide.md',
      tldr: 'Structure answers in 3 short beats: Situation, Your Action, and Real Result. Rehearse until it survives one follow-up why.',
      sections: [
        { h: 'Three-Beat Rule', b: 'Context in 1 sentence, your personal decision/action in 2 sentences, measurable result in 1 sentence.' },
        { h: 'Draft Before Speaking', b: 'Type rough answers inside Phone a HR so you catch vague phrases before the call.' },
        { h: 'Smart Closing Question', b: 'Ask what measurable success looks like in the first 90 days.' }
      ]
    },
    {
      id: 'res-guide-linkedin',
      cat: 'guides',
      kind: 'Guide',
      title: 'LinkedIn Guide',
      subtitle: 'Profile optimizer',
      icon: 'linkedin',
      filename: 'EmploStart-LinkedIn-Guide.md',
      tldr: 'Rewrite your headline, About opening, and bullets so recruiters understand your value in under 10 seconds.',
      sections: [
        { h: 'Headline Formula', b: 'Target Role | Core Skill or Domain | Concrete Proof or Outcome.' },
        { h: 'First Two Lines', b: 'Lead your About section with what problems you solve and two real deliverables.' },
        { h: 'Zero Filler', b: 'Cut buzzwords and replace them with verifiable projects, tools, and numbers.' }
      ]
    },
    {
      id: 'res-blog-tools',
      cat: 'reads',
      kind: 'Blog',
      title: 'Blogs on Tools',
      subtitle: 'Why flat tools work',
      icon: 'compass',
      filename: 'EmploStart-Blogs-on-Tools.md',
      tldr: 'Most job seekers consume advice for hours without fixing one line of their CV. One 20-minute tool run beats twelve open tabs.',
      sections: [
        { h: 'Delete Every Adjective', b: 'Remove empty self-labels and replace them with deliverables anyone can verify.' },
        { h: 'Beat the Table Glitch', b: 'Great candidates lose to fancy two-column templates. Clean text wins parser checks every time.' },
        { h: 'Close Tabs Before Dinner', b: 'Pick one focused window per day instead of bouncing between endless threads.' }
      ]
    },
    {
      id: 'res-best-practices',
      cat: 'reads',
      kind: 'Playbook',
      title: 'Best Practices',
      subtitle: 'Three-link proof kit',
      icon: 'shield',
      filename: 'EmploStart-Best-Practices.md',
      tldr: 'Align three assets so your story stays identical everywhere: CV, LinkedIn, and one live portfolio link.',
      sections: [
        { h: 'Outreach Under 90 Words', b: 'Mention one real problem, share one proof link, follow up once after 5 business days.' },
        { h: 'Two Active Job Boards', b: 'Focus on LinkedIn Jobs plus one niche board for your field instead of spray-applying.' },
        { h: 'Own Your Drafts', b: 'Keep everything local, review every line, and never let automation invent fake metrics.' }
      ]
    },
    {
      id: 'res-interview-prep',
      cat: 'reads',
      kind: 'Playbook',
      title: 'Interview Prep',
      subtitle: 'Calm rehearsal',
      icon: 'target',
      filename: 'EmploStart-Interview-Playbook.md',
      tldr: 'Prepare 5 core stories covering a win, a mistake, a conflict, a tight deadline, and a learning sprint.',
      sections: [
        { h: 'Five-Story Bank', b: 'Five honest stories cover 80 percent of behavioural interviews across any industry.' },
        { h: 'Pause Before Answering', b: 'Taking 3 calm seconds to pick the right example sounds composed, not hesitant.' },
        { h: 'Ask Reverse Questions', b: 'Ask about team bottlenecks, feedback style, and decision ownership.' }
      ]
    }
  ];

  var TOOL_MAP = {};
  TOOL_DEFS.forEach(function (t) { TOOL_MAP[t.id] = t; });

  var hookTimer = null;
  var hookIndex = 0;
  var swipeIndex = 0;
  var swipeAnswers = {};
  var swipePersona = 'stuck_employee';
  var activeResTab = 'all';
  var activeDoc = null;

  var ROUTE_META = {
    profile:   { group: 'Menu',  title: 'Profile',          view: 'profile',   mobileTab: 'profile' },
    chat:      { group: 'Menu',  title: 'Helping Hand',     view: 'chat',      mobileTab: 'chat' },
    videos:    { group: 'Menu',  title: 'Videos',           view: 'videos',    mobileTab: 'videos' },
    resources: { group: 'Menu',  title: 'Resources',        view: 'resources', mobileTab: 'resources', sub: 'resources' },
    tools:     { group: 'Menu',  title: 'Tools',            view: 'tools',     mobileTab: 'tools',     sub: 'hub' },
    survey:    { group: 'More',  title: 'Get to Know Me',   view: 'survey',    mobileTab: 'profile' },
    library:   { group: 'More',  title: 'Prompts',          view: 'tools',     mobileTab: 'tools',     sub: 'library' },
    challenge: { group: 'More',  title: '30-Day Plan',      view: 'resources', mobileTab: 'resources', sub: 'challenge' },
    settings:  { group: 'More',  title: 'Settings',         view: 'settings',  mobileTab: 'settings' },
    signup:    { group: 'More',  title: 'Sign Up · TBD',    view: 'signup',    mobileTab: 'settings' },
    contact:   { group: 'About', title: 'Contact & Links',  view: 'contact',   mobileTab: 'settings' },
    help:      { group: 'About', title: 'How to Help',      view: 'help',      mobileTab: 'settings' },
    beta:      { group: 'About', title: 'Platform Roadmap', view: 'beta',      mobileTab: 'settings' }
  };

  TOOL_DEFS.forEach(function (t) {
    ROUTE_META['tool:' + t.id] = {
      group: 'Tools',
      title: t.title,
      view: 'tools',
      mobileTab: 'tools',
      toolId: t.id
    };
  });

  var QUIRKY_FALLBACKS = [
    'I am calibrated for CVs, interviews, and fair pay, not solving the mysteries of the universe. Still, if work feels oddly chaotic today, try asking about job history, ATS filters, or outreach.',
    'That topic wandered outside my hiring desk. I can help you untangle a CV, tighten a LinkedIn headline, or map a career pivot whenever you are ready.',
    'My office tea is cold and my notes only cover career moves. Give me a keyword such as CV, LinkedIn, interview, pay, or career break and I will keep it useful.'
  ];
  var quirkIndex = 0;

  // ---------------------------------------------------------------- Helpers

  function reducedMotion() {
    return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function createEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, String(attrs[k]));
      });
    }
    return node;
  }

  function readStorage(key, fallback) {
    try {
      var val = root.localStorage ? root.localStorage.getItem(key) : null;
      return val === null ? fallback : val;
    } catch (_e) {
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try {
      if (root.localStorage) root.localStorage.setItem(key, String(val));
    } catch (_e) {}
  }

  function removeStorage(key) {
    try {
      if (root.localStorage) root.localStorage.removeItem(key);
    } catch (_e) {}
  }

  function readJson(key, fallback) {
    try {
      var parsed = JSON.parse(readStorage(key, 'null'));
      return (parsed && typeof parsed === 'object') ? parsed : fallback;
    } catch (_e) {
      return fallback;
    }
  }

  function writeJson(key, obj) {
    try {
      writeStorage(key, JSON.stringify(obj || {}));
    } catch (_e) {}
  }

  function readToolRuns() { return readJson(TOOL_RUNS_KEY, {}); }
  function writeToolRuns(map) { writeJson(TOOL_RUNS_KEY, map); }

  function readToolMemory() {
    var mem = readJson(TOOL_MEMORY_KEY, {});
    if (!mem.tools || typeof mem.tools !== 'object') mem.tools = {};
    if (!mem.interviewDrafts || typeof mem.interviewDrafts !== 'object') mem.interviewDrafts = {};
    return mem;
  }

  function writeToolMemory(mem) { writeJson(TOOL_MEMORY_KEY, mem); }

  function getToolInputCount(toolId) {
    var mem = readToolMemory();
    var entry = mem.tools[toolId];
    if (!entry || !entry.inputs) return 0;
    return Object.keys(entry.inputs).filter(function (k) {
      return String(entry.inputs[k] || '').trim().length > 0;
    }).length;
  }

  function hasToolMemory(toolId) {
    var runs = readToolRuns();
    return Boolean(runs[toolId]) || getToolInputCount(toolId) > 0;
  }

  function saveToolInputs(toolId, markRun) {
    if (RESTORING_TOOL || !toolId) return;
    var form = document.querySelector('form[data-module="' + toolId + '"]');
    if (!form) return;
    var mem = readToolMemory();
    var prev = mem.tools[toolId] || { inputs: {}, hasRun: false, updatedAt: '' };
    var inputs = {};
    Array.prototype.forEach.call(form.elements, function (field) {
      if (!field.name) return;
      inputs[field.name] = field.value;
    });
    prev.inputs = inputs;
    if (markRun === true) prev.hasRun = true;
    prev.updatedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    mem.tools[toolId] = prev;
    writeToolMemory(mem);
    if (ACTIVE_TOOL === toolId) refreshToolWindowBar(toolId);
  }

  function restoreToolWindow(toolId) {
    var form = document.querySelector('form[data-module="' + toolId + '"]');
    if (!form) return;
    var mem = readToolMemory();
    var entry = mem.tools[toolId];
    if (!entry || !entry.inputs) return;

    RESTORING_TOOL = true;
    try {
      Object.keys(entry.inputs).forEach(function (name) {
        var field = form.elements[name];
        if (!field) return;
        field.value = String(entry.inputs[name]);
      });
    } finally {
      RESTORING_TOOL = false;
    }

    if (entry.hasRun) {
      document.dispatchEvent(new CustomEvent('emplostart:replay-tool', { detail: { module: toolId } }));
    }
  }

  function clearToolWindow(toolId) {
    if (!toolId) return;
    var mem = readToolMemory();
    delete mem.tools[toolId];
    if (toolId === 'interview') mem.interviewDrafts = {};
    writeToolMemory(mem);

    var runs = readToolRuns();
    delete runs[toolId];
    writeToolRuns(runs);

    var form = document.querySelector('form[data-module="' + toolId + '"]');
    if (form) form.reset();
    var resultEl = document.getElementById('result-' + toolId);
    if (resultEl) resultEl.textContent = '';

    refreshToolWindowBar(toolId);
    renderDashboard();
  }

  function getInterviewDraft(question) {
    var mem = readToolMemory();
    return mem.interviewDrafts[String(question || '')] || '';
  }

  function saveInterviewDraft(question, text) {
    var key = String(question || '');
    if (!key) return;
    var mem = readToolMemory();
    if (String(text || '').trim()) mem.interviewDrafts[key] = String(text);
    else delete mem.interviewDrafts[key];
    writeToolMemory(mem);
  }

  // ---------------------------------------------------------------- Profile & Auth Gate

  function isProfileReady() {
    return readStorage(SURVEY_DONE_KEY, '0') === '1';
  }

  function unlockProfile() {
    writeStorage(SURVEY_DONE_KEY, '1');
    syncToolLockUI();
  }

  function loadSampleProfileAndUnlock() {
    try {
      if (root.EmploStartVault && typeof root.EmploStartVault.sample === 'function') {
        var sampleDb = root.EmploStartVault.sample();
        root.EmploStartVault.write(sampleDb);
        document.dispatchEvent(new CustomEvent('emplostart:vault-changed'));
      }
    } catch (_e) {}
    unlockProfile();
    renderDashboard();
    if (root.EmploStartBridge && typeof root.EmploStartBridge.refresh === 'function') {
      root.EmploStartBridge.refresh();
    }
  }

  function saveQuickRoleAndEnter(roleLabel, firstName) {
    var role = String(roleLabel || 'Career Switcher').trim();
    var persona = ROLE_TO_PERSONA[role] || 'stuck_employee';
    var name = String(firstName || '').trim();
    writeStorage(QUICK_ROLE_KEY, role);

    try {
      if (root.EmploStartVault && typeof root.EmploStartVault.read === 'function') {
        var db = root.EmploStartVault.read();
        db = root.EmploStartVault.setPersona(db, persona);
        if (name) db = root.EmploStartVault.setField(db, 'full_name', name, 'manual');
        db = root.EmploStartVault.setField(db, 'roles_parsed', [role], 'manual');
        db = root.EmploStartVault.setField(db, 'career_stage', role, 'manual');
        if (!db.target_contexts || !db.target_contexts.length) {
          db.target_contexts = [{
            id: 'ctx-main',
            label: role,
            target_role: role,
            target_jd: '',
            target_industry: '',
            notes: ''
          }];
          db.active_context_id = 'ctx-main';
        }
        root.EmploStartVault.computeBands(db);
        root.EmploStartVault.write(db);
        document.dispatchEvent(new CustomEvent('emplostart:vault-changed'));
      }
    } catch (_e) {}

    unlockProfile();
    dismissSplashDelayed();
    go('profile');
    if (root.EmploStartBridge && typeof root.EmploStartBridge.refresh === 'function') {
      root.EmploStartBridge.refresh();
    }
  }

  function dismissSplashDelayed() {
    var splash = document.getElementById('splash-screen');
    if (!splash || splash.hidden) return;
    splash.classList.add('is-leaving');
    root.setTimeout(function () {
      splash.hidden = true;
    }, reducedMotion() ? 10 : 420);
  }

  // ---------------------------------------------------------------- Rolling Questions (Splash & Dashboard)

  function renderDots(host, count, activeIndex, onPick) {
    if (!host) return;
    host.textContent = '';
    for (var i = 0; i < count; i++) {
      (function (idx) {
        var b = createEl('button', 'v4-roller-dot' + (idx === activeIndex ? ' is-active' : ''));
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', idx === activeIndex ? 'true' : 'false');
        b.setAttribute('aria-label', 'Show question ' + (idx + 1));
        b.addEventListener('click', function () { onPick(idx); });
        host.appendChild(b);
      })(i);
    }
  }

  function paintSplashQuestion(idx) {
    splashRollerIdx = ((idx % SPLASH_QUESTIONS.length) + SPLASH_QUESTIONS.length) % SPLASH_QUESTIONS.length;
    var qEl = document.getElementById('v4-splash-question');
    var dots = document.getElementById('v4-splash-dots');
    if (qEl) {
      qEl.classList.add('is-swapping');
      root.setTimeout(function () {
        qEl.textContent = SPLASH_QUESTIONS[splashRollerIdx];
        qEl.classList.remove('is-swapping');
      }, reducedMotion() ? 0 : 260);
    }
    renderDots(dots, SPLASH_QUESTIONS.length, splashRollerIdx, function (pick) {
      paintSplashQuestion(pick);
      restartSplashRoller();
    });
  }

  function restartSplashRoller() {
    if (splashRollerTimer) root.clearInterval(splashRollerTimer);
    if (reducedMotion()) return;
    splashRollerTimer = root.setInterval(function () {
      var splash = document.getElementById('splash-screen');
      if (!splash || splash.hidden) return;
      paintSplashQuestion(splashRollerIdx + 1);
    }, 4800);
  }

  function paintDashPrompt(idx) {
    dashRollerIdx = ((idx % DASH_PROMPTS.length) + DASH_PROMPTS.length) % DASH_PROMPTS.length;
    var item = DASH_PROMPTS[dashRollerIdx];
    var qEl = document.getElementById('v4-roller-question');
    var btnA = document.getElementById('v4-roller-opt-a');
    var btnB = document.getElementById('v4-roller-opt-b');
    var dots = document.getElementById('v4-roller-dots');

    if (qEl) {
      qEl.classList.add('is-swapping');
      root.setTimeout(function () {
        qEl.textContent = item.q;
        if (btnA) {
          btnA.textContent = item.a.label;
          btnA.setAttribute('data-roller-target', item.a.target);
        }
        if (btnB) {
          btnB.textContent = item.b.label;
          btnB.setAttribute('data-roller-target', item.b.target);
        }
        qEl.classList.remove('is-swapping');
      }, reducedMotion() ? 0 : 260);
    }
    renderDots(dots, DASH_PROMPTS.length, dashRollerIdx, function (pick) {
      paintDashPrompt(pick);
      restartDashRoller();
    });
  }

  function restartDashRoller() {
    if (dashRollerTimer) root.clearInterval(dashRollerTimer);
    if (reducedMotion()) return;
    dashRollerTimer = root.setInterval(function () {
      var view = document.getElementById('view-profile');
      if (!view || view.hidden) return;
      paintDashPrompt(dashRollerIdx + 1);
    }, 6200);
  }

  // ---------------------------------------------------------------- Brand Kit Flat SVG Charts

  function themePalette() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var amoled = dark && document.documentElement.getAttribute('data-amoled') === '1';
    if (amoled) {
      return {
        accent: '#34D399',
        accentSoft: '#0E4E3A',
        ink: '#FFFFFF',
        muted: '#7E968C',
        slate: '#3B544A',
        track: '#111A16',
        sep: '#040806'
      };
    }
    if (dark) {
      return {
        accent: '#34D399',
        accentSoft: '#125943',
        ink: '#F1F5F3',
        muted: '#8FA39B',
        slate: '#425E53',
        track: '#1A2621',
        sep: '#101714'
      };
    }
    return {
      accent: '#065F46',
      accentSoft: '#10B981',
      ink: '#0F1916',
      muted: '#64746E',
      slate: '#94A8A0',
      track: '#E6ECE9',
      sep: '#FFFFFF'
    };
  }

  function polarPoint(cx, cy, r, deg) {
    var rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad)
    };
  }

  function describeArcSlice(cx, cy, r, startDeg, endDeg) {
    var sweep = endDeg - startDeg;
    if (sweep >= 359.99) {
      return 'M ' + cx + ' ' + (cy - r) +
        ' A ' + r + ' ' + r + ' 0 1 1 ' + (cx - 0.01) + ' ' + (cy - r) + ' Z';
    }
    var start = polarPoint(cx, cy, r, startDeg);
    var end = polarPoint(cx, cy, r, endDeg);
    var largeArc = sweep > 180 ? 1 : 0;
    return 'M ' + cx + ' ' + cy +
      ' L ' + start.x.toFixed(2) + ' ' + start.y.toFixed(2) +
      ' A ' + r + ' ' + r + ' 0 ' + largeArc + ' 1 ' + end.x.toFixed(2) + ' ' + end.y.toFixed(2) + ' Z';
  }

  function renderDonutMetric(host, pct, centerTop, centerSub, legendRows) {
    if (!host) return;
    host.textContent = '';
    var p = themePalette();
    var size = 128;
    var r = 48;
    var c = 2 * Math.PI * r;
    var clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    var offset = c - (c * clamped) / 100;

    var wrap = createEl('div', 'v4-chart-flex');
    var svg = svgEl('svg', {
      viewBox: '0 0 ' + size + ' ' + size,
      class: 'v4-svg-chart v4-svg-donut',
      role: 'img',
      'aria-label': centerTop + ' ' + centerSub
    });
    svg.appendChild(svgEl('circle', {
      cx: 64, cy: 64, r: r,
      fill: 'none', stroke: p.track, 'stroke-width': 14
    }));
    var arc = svgEl('circle', {
      cx: 64, cy: 64, r: r,
      fill: 'none',
      stroke: p.accent,
      'stroke-width': 14,
      'stroke-linecap': 'butt',
      'stroke-dasharray': c.toFixed(2),
      'stroke-dashoffset': offset.toFixed(2),
      transform: 'rotate(-90 64 64)',
      class: 'v4-donut-arc'
    });
    svg.appendChild(arc);

    var txt1 = svgEl('text', {
      x: 64, y: 61, 'text-anchor': 'middle',
      class: 'v4-chart-center-val', fill: p.ink
    });
    txt1.textContent = centerTop;
    var txt2 = svgEl('text', {
      x: 64, y: 78, 'text-anchor': 'middle',
      class: 'v4-chart-center-sub', fill: p.muted
    });
    txt2.textContent = centerSub;
    svg.appendChild(txt1);
    svg.appendChild(txt2);
    wrap.appendChild(svg);

    var leg = createEl('ul', 'v4-chart-legend');
    (legendRows || []).forEach(function (row) {
      var li = createEl('li', 'v4-legend-row');
      var sw = createEl('span', 'v4-legend-key ' + (row.cls || ''));
      var txt = createEl('span', 'v4-legend-label', row.label);
      var val = createEl('span', 'v4-legend-val', row.value);
      if (row.onClick) {
        var btn = createEl('button', 'v4-legend-btn');
        btn.type = 'button';
        btn.appendChild(sw);
        btn.appendChild(txt);
        btn.appendChild(val);
        btn.addEventListener('click', row.onClick);
        li.appendChild(btn);
      } else {
        li.appendChild(sw);
        li.appendChild(txt);
        li.appendChild(val);
      }
      leg.appendChild(li);
    });
    wrap.appendChild(leg);
    host.appendChild(wrap);
  }

  function renderSegmentedDonut(host, segments, centerTop, centerSub, onSegClick) {
    if (!host) return;
    host.textContent = '';
    var p = themePalette();
    var r = 48;
    var c = 2 * Math.PI * r;
    var count = segments.length || 1;
    var gap = 4;
    var segLen = (c / count) - gap;

    var wrap = createEl('div', 'v4-chart-flex');
    var svg = svgEl('svg', {
      viewBox: '0 0 128 128',
      class: 'v4-svg-chart v4-svg-donut',
      role: 'img',
      'aria-label': centerTop + ' ' + centerSub
    });

    segments.forEach(function (seg, i) {
      var rot = -90 + (360 / count) * i;
      var circle = svgEl('circle', {
        cx: 64, cy: 64, r: r,
        fill: 'none',
        stroke: seg.active ? (seg.color || p.accent) : p.track,
        'stroke-width': 14,
        'stroke-dasharray': segLen.toFixed(2) + ' ' + c.toFixed(2),
        transform: 'rotate(' + rot.toFixed(2) + ' 64 64)',
        class: 'v4-seg-arc'
      });
      svg.appendChild(circle);
    });

    var txt1 = svgEl('text', { x: 64, y: 61, 'text-anchor': 'middle', class: 'v4-chart-center-val', fill: p.ink });
    txt1.textContent = centerTop;
    var txt2 = svgEl('text', { x: 64, y: 78, 'text-anchor': 'middle', class: 'v4-chart-center-sub', fill: p.muted });
    txt2.textContent = centerSub;
    svg.appendChild(txt1);
    svg.appendChild(txt2);
    wrap.appendChild(svg);

    var leg = createEl('ul', 'v4-chart-legend');
    segments.forEach(function (seg) {
      var li = createEl('li', 'v4-legend-row');
      var sw = createEl('span', 'v4-legend-key ' + (seg.cls || (seg.active ? 'is-accent' : 'is-track')));
      if (onSegClick && seg.id) {
        var btn = createEl('button', 'v4-legend-btn');
        btn.type = 'button';
        btn.appendChild(sw);
        btn.appendChild(createEl('span', 'v4-legend-label', seg.label));
        btn.appendChild(createEl('span', 'v4-legend-val', seg.value));
        btn.addEventListener('click', function () { onSegClick(seg.id); });
        li.appendChild(btn);
      } else {
        li.appendChild(sw);
        li.appendChild(createEl('span', 'v4-legend-label', seg.label));
        li.appendChild(createEl('span', 'v4-legend-val', seg.value));
      }
      leg.appendChild(li);
    });
    wrap.appendChild(leg);
    host.appendChild(wrap);
  }

  function renderPieChart(host, slices) {
    if (!host) return;
    host.textContent = '';
    var p = themePalette();
    var total = slices.reduce(function (acc, s) { return acc + Math.max(0, Number(s.value) || 0); }, 0);

    var wrap = createEl('div', 'v4-chart-flex');
    var svg = svgEl('svg', {
      viewBox: '0 0 128 128',
      class: 'v4-svg-chart v4-svg-pie',
      role: 'img',
      'aria-label': 'Workspace activity pie chart'
    });

    if (total <= 0) {
      svg.appendChild(svgEl('circle', {
        cx: 64, cy: 64, r: 48,
        fill: 'none', stroke: p.track, 'stroke-width': 14
      }));
      var z1 = svgEl('text', { x: 64, y: 61, 'text-anchor': 'middle', class: 'v4-chart-center-val', fill: p.ink });
      z1.textContent = '0';
      var z2 = svgEl('text', { x: 64, y: 78, 'text-anchor': 'middle', class: 'v4-chart-center-sub', fill: p.muted });
      z2.textContent = 'activity';
      svg.appendChild(z1);
      svg.appendChild(z2);
    } else {
      var cursor = 0;
      slices.forEach(function (s) {
        var val = Math.max(0, Number(s.value) || 0);
        if (!val) return;
        var angle = (val / total) * 360;
        var path = svgEl('path', {
          d: describeArcSlice(64, 64, 54, cursor, cursor + angle),
          fill: s.color,
          stroke: p.sep,
          'stroke-width': 1.5,
          class: 'v4-pie-slice'
        });
        svg.appendChild(path);
        cursor += angle;
      });
    }
    wrap.appendChild(svg);

    var leg = createEl('ul', 'v4-chart-legend');
    slices.forEach(function (s) {
      var li = createEl('li', 'v4-legend-row');
      li.appendChild(createEl('span', 'v4-legend-key ' + s.cls));
      li.appendChild(createEl('span', 'v4-legend-label', s.label));
      var pct = total > 0 ? Math.round((Math.max(0, s.value) / total) * 100) + '%' : '0';
      li.appendChild(createEl('span', 'v4-legend-val', String(s.value) + ' (' + pct + ')'));
      leg.appendChild(li);
    });
    wrap.appendChild(leg);
    host.appendChild(wrap);
  }

  function renderAvatar() {
    var img = document.getElementById('v4-avatar-img');
    var initEl = document.getElementById('v4-avatar-initials');
    var clearBtn = document.getElementById('v4-avatar-clear');
    var saved = readStorage(AVATAR_KEY, '');

    if (saved && saved.indexOf('data:image/') === 0 && img && initEl) {
      img.src = saved;
      img.hidden = false;
      initEl.hidden = true;
      if (clearBtn) clearBtn.hidden = false;
      return;
    }

    if (img) img.hidden = true;
    if (clearBtn) clearBtn.hidden = true;
    if (initEl) {
      initEl.hidden = false;
      var db = (root.EmploStartVault && root.EmploStartVault.read) ? root.EmploStartVault.read() : null;
      var name = (db && db.core_profile && db.core_profile.full_name) ? db.core_profile.full_name.trim() : '';
      if (name) {
        var parts = name.split(/\s+/).filter(Boolean);
        initEl.textContent = (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
      } else {
        initEl.textContent = 'ES';
      }
    }
  }

  function handleAvatarUpload(file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) return;
    if (file.size > 4 * 1024 * 1024) return;
    var reader = new FileReader();
    reader.onload = function () {
      var temp = new Image();
      temp.onload = function () {
        var canvas = document.createElement('canvas');
        var maxSide = 220;
        var scale = Math.min(1, maxSide / Math.max(temp.width, temp.height));
        canvas.width = Math.max(1, Math.round(temp.width * scale));
        canvas.height = Math.max(1, Math.round(temp.height * scale));
        var ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(temp, 0, 0, canvas.width, canvas.height);
          try {
            var dataUrl = canvas.toDataURL('image/jpeg', 0.82);
            writeStorage(AVATAR_KEY, dataUrl);
            renderAvatar();
          } catch (_e) {}
        }
      };
      temp.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  function renderDashboard() {
    var db = (root.EmploStartVault && typeof root.EmploStartVault.read === 'function')
      ? root.EmploStartVault.read()
      : null;
    var cp = (db && db.core_profile) || {};
    var pObj = (db && db.persona && root.EmploStartPersonas) ? root.EmploStartPersonas.get(db.persona) : null;
    var quickRole = readStorage(QUICK_ROLE_KEY, '');
    var roleText = (cp.roles_parsed && cp.roles_parsed[0]) || cp.career_stage || quickRole || 'Role not selected yet';
    var targetRole = (db && db.target_contexts && db.target_contexts[0] && db.target_contexts[0].target_role) || '';

    var nameEl = document.getElementById('v4-dash-name');
    var roleEl = document.getElementById('v4-dash-role');
    var metaEl = document.getElementById('v4-dash-meta');
    var skillsEl = document.getElementById('v4-dash-skills');

    var fieldLabels = [
      { key: 'full_name', label: 'Full name' },
      { key: 'location', label: 'Location' },
      { key: 'career_stage', label: 'Career role' },
      { key: 'education', label: 'Education' },
      { key: 'experience_raw', label: 'CV / experience' },
      { key: 'skills', label: 'Skills' },
      { key: 'tools', label: 'Tools' },
      { key: 'linkedin_url', label: 'LinkedIn' }
    ];
    var hasUserProfile = Boolean(
      String(cp.full_name || '').trim() ||
      String(cp.career_stage || '').trim() ||
      String(cp.education || '').trim() ||
      String(cp.experience_raw || '').trim() ||
      String(cp.linkedin_url || '').trim() ||
      (Array.isArray(cp.skills) && cp.skills.length > 0) ||
      (Array.isArray(cp.tools) && cp.tools.length > 0)
    );
    var isFieldFilled = function (key) {
      if (key === 'location' && !hasUserProfile && String(cp.location || '').trim() === 'Karachi, Pakistan') {
        return false;
      }
      var v = cp[key];
      return Array.isArray(v) ? v.length > 0 : Boolean(String(v || '').trim());
    };
    var filledFields = fieldLabels.filter(function (f) { return isFieldFilled(f.key); }).length;
    var pct = filledFields === 0
      ? 0
      : ((db && root.EmploStartVault && root.EmploStartVault.completeness)
        ? root.EmploStartVault.completeness(db)
        : Math.round((filledFields / fieldLabels.length) * 100));

    if (nameEl) nameEl.textContent = cp.full_name || 'Your Career Space';
    if (roleEl) roleEl.textContent = roleText + (targetRole && targetRole !== roleText ? ('  ->  ' + targetRole) : '');
    if (metaEl) {
      var bits = [];
      if (pObj) bits.push(pObj.short);
      if (isFieldFilled('location')) bits.push(cp.location);
      bits.push(filledFields + ' / ' + fieldLabels.length + ' fields');
      bits.push(isProfileReady() ? '6 tools unlocked' : 'Tools locked');
      metaEl.textContent = bits.join(' · ');
    }
    if (skillsEl) {
      skillsEl.textContent = '';
      var items = (cp.skills || []).concat(cp.tools || []).slice(0, 6);
      if (items.length) {
        skillsEl.textContent = items.join(' · ');
      } else {
        skillsEl.textContent = 'Tap avatar for photo · Tap card to flip';
      }
    }

    // Populate Back of 3D Profile Business Card
    var socials = readJson(SOCIALS_KEY, {});
    var attachMeta = readJson(ATTACH_META_KEY, {});
    var backLinks = document.getElementById('v4-card-back-links');
    if (backLinks) {
      backLinks.textContent = '';
      [
        { label: 'LinkedIn', val: cp.linkedin_url || socials.linkedin || '' },
        { label: 'Portfolio', val: cp.portfolio_url || socials.portfolio || '' },
        { label: 'Instagram', val: socials.instagram || '' },
        { label: 'Other', val: socials.other || cp.github_url || '' }
      ].forEach(function (entry) {
        var row = createEl('div', 'v4-back-row');
        row.appendChild(createEl('span', 'v4-back-key', entry.label));
        if (entry.val && /^https?:\/\//i.test(entry.val)) {
          var a = createEl('a', 'v4-back-link', entry.val.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 32));
          a.href = entry.val;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          row.appendChild(a);
        } else {
          row.appendChild(createEl('span', 'v4-back-val', entry.val ? entry.val.slice(0, 32) : 'Not added'));
        }
        backLinks.appendChild(row);
      });
    }

    var savedToolCount = TOOL_DEFS.filter(function (t) { return hasToolMemory(t.id); }).length;
    var backFiles = document.getElementById('v4-card-back-files');
    if (backFiles) {
      backFiles.textContent = '';
      [
        { label: 'CV / Resume', val: attachMeta.cvName || (cp.experience_raw ? 'Saved locally' : 'Not attached') },
        { label: 'Portfolio file', val: attachMeta.portfolioName || (cp.portfolio_url ? 'Web link' : 'Not attached') },
        { label: 'Active lane', val: pObj ? pObj.short : 'Not selected' },
        { label: 'Target role', val: targetRole || 'Not set' }
      ].forEach(function (entry) {
        var row = createEl('div', 'v4-back-row');
        row.appendChild(createEl('span', 'v4-back-key', entry.label));
        row.appendChild(createEl('span', 'v4-back-val', entry.val));
        backFiles.appendChild(row);
      });
    }

    var backSummary = document.getElementById('v4-card-back-summary');
    if (backSummary) {
      backSummary.textContent = pct + '% profile · ' + savedToolCount + ' / 6 tools saved · Local only';
    }

    renderAvatar();
    refreshOverviewStats();

    // Chart 1: Profile Completion Donut (defaults to 0%)
    renderDonutMetric(
      document.getElementById('v4-chart-profile'),
      pct,
      pct + '%',
      'fields filled',
      [
        { label: 'Core fields filled', value: filledFields + ' / ' + fieldLabels.length, cls: 'is-accent' },
        { label: 'Remaining', value: String(Math.max(0, fieldLabels.length - filledFields)), cls: 'is-track' }
      ]
    );

    // Chart 1 Expandable Detail: per-field checklist
    var detailProfile = document.getElementById('v4-detail-profile');
    if (detailProfile) {
      detailProfile.textContent = '';
      var ul1 = createEl('ul', 'v4-detail-list');
      fieldLabels.forEach(function (f) {
        var ok = isFieldFilled(f.key);
        var li = createEl('li', 'v4-detail-row');
        li.appendChild(createEl('span', 'v4-detail-label', f.label));
        li.appendChild(createEl('span', 'v4-detail-val' + (ok ? ' is-done' : ''), ok ? 'Filled' : '0'));
        ul1.appendChild(li);
      });
      detailProfile.appendChild(ul1);
    }

    // Chart 2: Tool Memory Coverage Donut (defaults to 0 / 6)
    var pal = themePalette();
    renderSegmentedDonut(
      document.getElementById('v4-chart-tools'),
      TOOL_DEFS.map(function (t) {
        var on = hasToolMemory(t.id);
        return {
          id: t.id,
          label: t.num + ' ' + t.title,
          value: on ? 'Saved' : '0',
          active: on,
          color: pal.accent,
          cls: on ? 'is-accent' : 'is-track'
        };
      }),
      savedToolCount + ' / 6',
      'saved tools',
      function (toolId) { go('tool:' + toolId); }
    );

    // Chart 2 Expandable Detail: clickable 6-tool breakdown
    var runs = readToolRuns();
    var detailTools = document.getElementById('v4-detail-tools');
    if (detailTools) {
      detailTools.textContent = '';
      var ul2 = createEl('ul', 'v4-detail-list');
      TOOL_DEFS.forEach(function (tool) {
        var r = runs[tool.id];
        var count = getToolInputCount(tool.id);
        var li = createEl('li', 'v4-detail-row');
        var btn = createEl('button', 'v4-detail-btn');
        btn.type = 'button';
        btn.appendChild(createEl('span', 'v4-detail-label', tool.title + ' · ' + tool.subtitle));
        btn.appendChild(createEl('span', 'v4-detail-val' + (r || count ? ' is-done' : ''), r ? r.at : (count ? (count + ' inputs') : '0')));
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          go('tool:' + tool.id);
        });
        li.appendChild(btn);
        ul2.appendChild(li);
      });
      detailTools.appendChild(ul2);
    }

    // Chart 3: Workspace Activity Pie Chart (defaults to 0)
    var runCount = Object.keys(runs).length;
    var daysDone = (db && db.challenge_progress && Array.isArray(db.challenge_progress.completed_days))
      ? db.challenge_progress.completed_days.length
      : 0;
    var chatCount = Number(readStorage(CHAT_COUNT_KEY, '0')) || 0;
    var activitySlices = [
      { label: 'Profile fields', value: filledFields, max: fieldLabels.length, color: pal.accent, cls: 'is-accent' },
      { label: 'Tool runs', value: runCount, max: 6, color: pal.accentSoft, cls: 'is-accent-soft' },
      { label: '30-day tasks', value: daysDone, max: 30, color: pal.ink, cls: 'is-ink' },
      { label: 'Helping Hand chats', value: chatCount, max: 10, color: pal.slate, cls: 'is-slate' }
    ];
    renderPieChart(document.getElementById('v4-chart-activity'), activitySlices);

    // Chart 3 Expandable Detail: 4 live horizontal meters
    var detailActivity = document.getElementById('v4-detail-activity');
    if (detailActivity) {
      detailActivity.textContent = '';
      var ul3 = createEl('ul', 'v4-detail-list');
      activitySlices.forEach(function (s) {
        var li = createEl('li', 'v4-meter-row');
        var top = createEl('div', 'v4-detail-row');
        top.appendChild(createEl('span', 'v4-detail-label', s.label));
        top.appendChild(createEl('span', 'v4-detail-val' + (s.value > 0 ? ' is-done' : ''), String(s.value)));
        li.appendChild(top);
        var track = createEl('div', 'v4-meter-track');
        var fill = createEl('div', 'v4-meter-fill ' + s.cls);
        var ratio = s.value > 0 ? Math.min(100, Math.round((s.value / s.max) * 100)) : 0;
        fill.style.width = ratio + '%';
        track.appendChild(fill);
        li.appendChild(track);
        ul3.appendChild(li);
      });
      detailActivity.appendChild(ul3);
    }

    // Chart 4: Readiness Bands Donut (strictly 0 across all tiers when empty)
    var hasAnyActivity = filledFields > 0 || runCount > 0 || daysDone > 0;
    var bands = (hasAnyActivity && db && root.EmploStartVault && root.EmploStartVault.computeBands)
      ? root.EmploStartVault.computeBands(db)
      : {};
    var tierCounts = { 'Evidence-Backed': 0, 'Competitive': 0, 'Developing': 0, 'Foundation': 0 };
    Object.keys(bands).forEach(function (k) {
      var lbl = bands[k] && bands[k].label;
      if (tierCounts[lbl] != null) tierCounts[lbl] += 1;
    });
    var strongCount = tierCounts['Evidence-Backed'] + tierCounts['Competitive'];
    renderSegmentedDonut(
      document.getElementById('v4-chart-readiness'),
      [
        { label: 'Evidence-Backed', value: String(tierCounts['Evidence-Backed']), active: tierCounts['Evidence-Backed'] > 0, color: pal.accent, cls: 'is-accent' },
        { label: 'Competitive', value: String(tierCounts['Competitive']), active: tierCounts['Competitive'] > 0, color: pal.accentSoft, cls: 'is-accent-soft' },
        { label: 'Developing', value: String(tierCounts['Developing']), active: tierCounts['Developing'] > 0, color: pal.slate, cls: 'is-slate' },
        { label: 'Foundation', value: String(tierCounts['Foundation']), active: tierCounts['Foundation'] > 0, color: pal.track, cls: 'is-track' }
      ],
      strongCount + ' / 7',
      'strong bands',
      null
    );

    // Chart 4 Expandable Detail: 7 career readiness dimensions
    var detailReadiness = document.getElementById('v4-detail-readiness');
    if (detailReadiness) {
      detailReadiness.textContent = '';
      var dimLabels = [
        { key: 'ats', label: 'CV & ATS structure' },
        { key: 'profile', label: 'LinkedIn visibility' },
        { key: 'skills', label: 'Skills & tools evidence' },
        { key: 'portfolio', label: 'Portfolio proof' },
        { key: 'interview', label: 'Interview readiness' },
        { key: 'market', label: 'Fair pay & market' },
        { key: 'roadmap', label: '30-day roadmap' }
      ];
      var ul4 = createEl('ul', 'v4-detail-list');
      var bandKeys = Object.keys(bands);
      dimLabels.forEach(function (dim, idx) {
        var bObj = bands[dim.key] || (bandKeys[idx] ? bands[bandKeys[idx]] : null);
        var stage = (hasAnyActivity && bObj && bObj.label) ? bObj.label : '0';
        var li = createEl('li', 'v4-detail-row');
        li.appendChild(createEl('span', 'v4-detail-label', dim.label));
        li.appendChild(createEl('span', 'v4-detail-val' + (stage !== '0' ? ' is-done' : ''), stage));
        ul4.appendChild(li);
      });
      detailReadiness.appendChild(ul4);
    }

    // Legacy results snapshot (hidden container)
    var resHost = document.getElementById('v4-dash-results');
    if (resHost) {
      resHost.textContent = '';
    }
  }

  function refreshOverviewStats() {
    var db = (root.EmploStartVault && typeof root.EmploStartVault.read === 'function')
      ? root.EmploStartVault.read()
      : null;

    var personaEl = document.getElementById('v4-stat-persona');
    var vaultEl = document.getElementById('v4-stat-vault');
    var chEl = document.getElementById('v4-stat-challenge');
    var roleEl = document.getElementById('v4-stat-role');

    if (personaEl) {
      var pObj = (db && db.persona && root.EmploStartPersonas) ? root.EmploStartPersonas.get(db.persona) : null;
      personaEl.textContent = pObj ? pObj.short : 'Not selected';
    }
    if (vaultEl && db && root.EmploStartVault && typeof root.EmploStartVault.completeness === 'function') {
      vaultEl.textContent = root.EmploStartVault.completeness(db) + '% filled';
    }
    if (chEl && db) {
      var done = (db.challenge_progress && Array.isArray(db.challenge_progress.completed_days))
        ? db.challenge_progress.completed_days.length
        : 0;
      chEl.textContent = done + ' / 30 days';
    }
    if (roleEl) {
      var target = (db && db.target_contexts && db.target_contexts[0] && db.target_contexts[0].target_role)
        ? db.target_contexts[0].target_role
        : (readStorage(QUICK_ROLE_KEY, '') || 'Not set');
      roleEl.textContent = target;
    }
  }

  // ---------------------------------------------------------------- Preferences & Emplobot Core

  function getPrefs() {
    var tone = readStorage(PREF_TONE_KEY, 'direct');
    if (['direct', 'mentor', 'checklist', 'quirky'].indexOf(tone) === -1) tone = 'direct';
    var lines = Math.max(2, Math.min(4, Number(readStorage(PREF_LINES_KEY, '3')) || 3));
    var liveOn = readStorage(PREF_LIVE_KEY, '0') === '1';
    var redact = readStorage(PREF_REDACT_KEY, '1') !== '0';
    return { tone: tone, lines: lines, liveOn: liveOn, redactPii: redact };
  }

  function redactPii(text) {
    return String(text || '')
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED_EMAIL]')
      .replace(/\b\d{5}-\d{7}-\d\b/g, '[REDACTED_ID]')
      .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_ID]')
      .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '[REDACTED_PHONE]');
  }

  function sanitiseLine(text) {
    return String(text || '').replace(/\u2014/g, ', ').replace(/\u2013/g, '-').replace(/!/g, '.').trim();
  }

  function capLines(text, maxLines) {
    var clean = sanitiseLine(text);
    var limit = Math.max(2, Math.min(4, Number(maxLines) || 3));
    var lines = clean.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (lines.length > limit) return lines.slice(0, limit).join('\n');
    if (lines.length === 1) {
      var sentences = clean.split(/(?<=\.)\s+(?=[A-Z])/).filter(Boolean);
      if (sentences.length > limit) return sentences.slice(0, limit).join(' ');
    }
    return clean;
  }

  function formatOfflineReply(rawReply, tone, maxLines) {
    var base = sanitiseLine(rawReply);
    if (tone === 'checklist') {
      var sentences = base.split(/(?<=\.)\s+/).filter(Boolean);
      return sentences.slice(0, maxLines).map(function (s) { return '- ' + s; }).join('\n');
    }
    if (tone === 'mentor' && base.indexOf('Step calmly:') !== 0) {
      base = 'Take it one clear step at a time. ' + base;
    }
    return capLines(base, maxLines);
  }

  function getActivePersona() {
    try {
      if (root.EmploStartVault && typeof root.EmploStartVault.read === 'function') {
        var db = root.EmploStartVault.read();
        return (db && db.persona) ? String(db.persona) : '';
      }
    } catch (_e) {}
    return '';
  }

  function getVaultContextText() {
    try {
      if (root.EmploStartContext && typeof root.EmploStartContext.getCombinedContextText === 'function') {
        var ctx = root.EmploStartContext.getCombinedContextText();
        if (ctx && ctx.trim()) return ctx.trim().slice(0, 4000);
      }
      if (root.EmploStartVault && typeof root.EmploStartVault.read === 'function') {
        var db = root.EmploStartVault.read();
        if (!db) return '';
        var parts = [];
        if (db.persona) parts.push('Persona: ' + db.persona);
        if (db.core_profile && db.core_profile.full_name) parts.push('Name: ' + db.core_profile.full_name);
        if (db.core_profile && Array.isArray(db.core_profile.skills) && db.core_profile.skills.length) {
          parts.push('Skills: ' + db.core_profile.skills.slice(0, 12).join(', '));
        }
        if (db.target_contexts && db.target_contexts[0] && db.target_contexts[0].target_role) {
          parts.push('Target role: ' + db.target_contexts[0].target_role);
        }
        return parts.join('\n');
      }
    } catch (_e) {}
    return '';
  }

  function matchLocalTopic(message) {
    if (!KNOWLEDGE || !Array.isArray(KNOWLEDGE.topics)) return null;
    if (root.EmploStartCoach && typeof root.EmploStartCoach.answer === 'function') {
      return root.EmploStartCoach.answer(message, { persona: getActivePersona() }, KNOWLEDGE);
    }
    return null;
  }

  function localAnswer(message, prefs) {
    var matched = matchLocalTopic(message);
    if (matched && matched.id && matched.id !== 'fallback' && matched.id !== 'offline') {
      return {
        title: matched.title || 'Career topic',
        reply: formatOfflineReply(matched.reply, prefs.tone, prefs.lines),
        actions: Array.isArray(matched.actions) ? matched.actions.slice(0, 3) : []
      };
    }

    var q = String(message || '').toLowerCase();
    var extra = null;
    if (/outreach|cold|dm|referral|follow[- ]?up/.test(q)) {
      extra = {
        title: 'Outreach tactics',
        reply: 'Keep cold outreach under 90 words: mention one specific problem, link one real proof piece, and follow up once after five business days. Which role are you targeting for outreach?',
        actions: [{ label: 'Open Resources', target: 'resources' }, { label: 'Prompt P08', target: 'prompt:P08' }]
      };
    } else if (/job board|platform|indeed|wellfound|rozee|remote/.test(q)) {
      extra = {
        title: 'Job boards & targeting',
        reply: 'Stick to two active boards: LinkedIn Jobs plus one focused niche board for your domain. Match exact skill phrases from the role post rather than sending broad copies. Which city or remote zone are you aiming for?',
        actions: [{ label: 'Market & Pay', target: 'tool:market' }, { label: '30-Day Plan', target: 'challenge' }]
      };
    } else if (/job history|career gap|work experience|timeline/.test(q)) {
      extra = {
        title: 'Framing job history',
        reply: 'Focus each past role on what problem you handled, what action you took, and what changed. Update your profile with your CV to extract draft bullets locally. Which past role felt most undervalued?',
        actions: [{ label: 'Get to Know Me', target: 'survey' }, { label: 'ATS Resume Check', target: 'tool:ats' }]
      };
    }
    if (extra) {
      return { title: extra.title, reply: formatOfflineReply(extra.reply, prefs.tone, prefs.lines), actions: extra.actions };
    }

    var fallbackText = (prefs.tone === 'quirky')
      ? QUIRKY_FALLBACKS[quirkIndex++ % QUIRKY_FALLBACKS.length]
      : ((KNOWLEDGE && KNOWLEDGE.fallback && KNOWLEDGE.fallback.reply)
          ? sanitiseLine(KNOWLEDGE.fallback.reply).replace(/Live AI and mentor chat is currently under construction \(TBD\)\./i, 'Toggle Live Gemini above for open-ended questions.')
          : 'Try a keyword such as CV, LinkedIn, interview, outreach, job boards, or pay. Toggle Live Gemini above for open-ended questions.');

    return {
      title: 'Offline guide',
      reply: capLines(fallbackText, prefs.lines),
      actions: [
        { label: 'Profile', target: 'profile' },
        { label: 'ATS Resume Check', target: 'tool:ats' },
        { label: 'Resources', target: 'resources' }
      ]
    };
  }

  function checkServerHealth() {
    if (typeof fetch !== 'function') return Promise.resolve(SERVER_HEALTH);
    return fetch('/api/health', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        SERVER_HEALTH = (data && data.ok)
          ? { checked: true, geminiAvailable: Boolean(data.geminiAvailable), model: data.model || null }
          : { checked: true, geminiAvailable: false, model: null };
        syncModeUI();
        return SERVER_HEALTH;
      })
      .catch(function () {
        SERVER_HEALTH = { checked: true, geminiAvailable: false, model: null };
        syncModeUI();
        return SERVER_HEALTH;
      });
  }

  function syncModeUI() {
    var prefs = getPrefs();
    var liveActive = prefs.liveOn && SERVER_HEALTH.geminiAvailable;
    var labelShort = liveActive ? 'AI · Gemini' : 'Local · Offline';
    var modeAttr = liveActive ? 'gemini' : 'local';

    var topBtn = document.getElementById('mode-badge');
    if (topBtn) {
      topBtn.setAttribute('data-mode', modeAttr);
      topBtn.textContent = '';
      topBtn.appendChild(createEl('span', 'v4-status-dot'));
      topBtn.appendChild(document.createTextNode(labelShort));
    }

    var sideStatus = document.getElementById('v4-sidebar-mode');
    if (sideStatus) sideStatus.textContent = labelShort;

    var liveToggle = document.getElementById('emplobot-live-toggle');
    if (liveToggle) {
      liveToggle.setAttribute('aria-pressed', prefs.liveOn ? 'true' : 'false');
      liveToggle.textContent = prefs.liveOn ? 'Live Gemini: On' : 'Live Gemini: Off';
    }

    var settingsPower = document.getElementById('settings-ai-power-btn');
    if (settingsPower) {
      settingsPower.setAttribute('aria-pressed', prefs.liveOn ? 'true' : 'false');
      settingsPower.classList.toggle('btn--teal', prefs.liveOn);
      settingsPower.classList.toggle('btn--ghost', !prefs.liveOn);
      settingsPower.textContent = prefs.liveOn ? 'Live Gemini: On (Server)' : 'Live Gemini: Off (Local Only)';
    }

    var chatLiveStatus = document.getElementById('v4-chat-live-status');
    if (chatLiveStatus) {
      chatLiveStatus.textContent = liveActive ? 'Live Chat · Gemini Connected' : 'Live Chat · Local Offline';
    }

    var botStateTitle = document.getElementById('v4-bot-state-title');
    var botStateSub = document.getElementById('v4-bot-state-sub');
    if (botStateTitle && botStateSub) {
      if (liveActive) {
        botStateTitle.textContent = 'Live Gemini ready';
        botStateSub.textContent = 'Powered automatically by the server. Offline replies stay active as fallback.';
      } else if (prefs.liveOn && SERVER_HEALTH.checked && !SERVER_HEALTH.geminiAvailable) {
        botStateTitle.textContent = 'Local Offline mode';
        botStateSub.textContent = 'Live Gemini is not configured on this server yet. Replies use your local 11-topic guide.';
      } else {
        botStateTitle.textContent = 'Local Offline mode';
        botStateSub.textContent = 'Zero data leaves your browser. Toggle Live Gemini anytime for server-backed replies.';
      }
    }
  }

  function syncThemeUI(mode) {
    var cur = mode;
    if (!cur) {
      if (document.documentElement.getAttribute('data-theme') !== 'dark') cur = 'light';
      else cur = document.documentElement.getAttribute('data-amoled') === '1' ? 'amoled' : 'dark';
    }
    var select = document.getElementById('settings-theme-select');
    if (select && select.value !== cur) select.value = cur;

    document.querySelectorAll('[data-theme-choice]').forEach(function (btn) {
      var on = btn.getAttribute('data-theme-choice') === cur;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setTheme(choice) {
    if (root.EmploStartShell && typeof root.EmploStartShell.applyThemeSelection === 'function') {
      root.EmploStartShell.applyThemeSelection(choice);
    } else if (root.Emplowise && root.Emplowise.theme && typeof root.Emplowise.theme.set === 'function') {
      root.Emplowise.theme.set(choice);
    }
    syncThemeUI(choice);
    renderDashboard();
  }

  // ---------------------------------------------------------------- Tool Gate & Persistent Windows

  function syncToolLockUI() {
    var unlocked = isProfileReady();
    var meta = document.getElementById('v4-tools-lock-meta');
    if (meta) meta.textContent = unlocked ? '6 Open' : 'Locked';

    document.querySelectorAll('.v4-tool-nav').forEach(function (btn) {
      btn.classList.toggle('is-locked-nav', !unlocked);
      btn.setAttribute('aria-disabled', unlocked ? 'false' : 'true');
    });
  }

  function makeFlatIcon(kind, size) {
    var s = size || 28;
    var svg = svgEl('svg', {
      viewBox: '0 0 24 24',
      width: s,
      height: s,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.75,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    });
    function add(tag, attrs) { svg.appendChild(svgEl(tag, attrs)); }

    switch (kind) {
      case 'pivot':
        add('path', { d: 'M4 17h6l4-10h6' });
        add('polyline', { points: '17 4 20 7 17 10' });
        add('circle', { cx: 4, cy: 17, r: 1.5 });
        break;
      case 'worth':
        add('path', { d: 'M12 2L4 7v10l8 5 8-5V7z' });
        add('path', { d: 'M12 22V12' });
        add('path', { d: 'M20 7l-8 5-8-5' });
        break;
      case 'doc':
        add('path', { d: 'M6 3h9l4 4v14H6z' });
        add('path', { d: 'M14 3v5h5' });
        add('polyline', { points: '9 14 11 16 15 12' });
        break;
      case 'hero':
        add('polygon', { points: '12 3 15 9 21 10 16.5 14 18 20 12 17 6 20 7.5 14 3 10 9 9' });
        break;
      case 'phone':
        add('path', { d: 'M6 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z' });
        break;
      case 'linkedin':
        add('rect', { x: 3, y: 3, width: 18, height: 18, rx: 3 });
        add('line', { x1: 8, y1: 11, x2: 8, y2: 16 });
        add('circle', { cx: 8, cy: 8, r: 0.7 });
        add('path', { d: 'M12 16v-5m0 2c0-1.5 1-2 2-2s2 .5 2 2v3' });
        break;
      case 'mindset':
        add('circle', { cx: 12, cy: 12, r: 8 });
        add('path', { d: 'M9 12a3 3 0 0 1 6 0' });
        add('circle', { cx: 12, cy: 9, r: 1 });
        break;
      case 'ai':
        add('rect', { x: 5, y: 7, width: 14, height: 10, rx: 2 });
        add('circle', { cx: 9.5, cy: 12, r: 1 });
        add('circle', { cx: 14.5, cy: 12, r: 1 });
        add('line', { x1: 12, y1: 4, x2: 12, y2: 7 });
        break;
      case 'reset':
        add('path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' });
        add('polyline', { points: '3 3 3 8 8 8' });
        break;
      case 'plan':
        add('rect', { x: 4, y: 5, width: 16, height: 15, rx: 2 });
        add('line', { x1: 8, y1: 3, x2: 8, y2: 7 });
        add('line', { x1: 16, y1: 3, x2: 16, y2: 7 });
        add('line', { x1: 4, y1: 10, x2: 20, y2: 10 });
        break;
      case 'career':
        add('polyline', { points: '4 17 9 12 13 15 20 7' });
        add('polyline', { points: '15 7 20 7 20 12' });
        break;
      case 'upskill':
        add('polygon', { points: '12 3 21 8 12 13 3 8' });
        add('polyline', { points: '6 10.5 6 16 12 19 18 16 18 10.5' });
        break;
      case 'loop':
        add('path', { d: 'M17 4l3 3-3 3' });
        add('path', { d: 'M4 11V9a2 2 0 0 1 2-2h14' });
        add('path', { d: 'M7 20l-3-3 3-3' });
        add('path', { d: 'M20 13v2a2 2 0 0 1-2 2H4' });
        break;
      case 'drift':
        add('path', { d: 'M5 17a7 7 0 0 1 14 0' });
        add('polyline', { points: '16 14 19 17 22 14' });
        add('line', { x1: 5, y1: 17, x2: 5, y2: 20 });
        break;
      case 'compass':
        add('circle', { cx: 12, cy: 12, r: 9 });
        add('polygon', { points: '10 10 15 9 14 14 9 15' });
        break;
      case 'shield':
        add('path', { d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z' });
        add('polyline', { points: '9 12 11 14 15 10' });
        break;
      case 'spark':
        add('path', { d: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z' });
        break;
      case 'bot':
        add('path', { d: 'M4 6h16v11H8l-4 3z' });
        add('line', { x1: 8.5, y1: 11.5, x2: 15.5, y2: 11.5 });
        break;
      case 'target':
        add('circle', { cx: 12, cy: 12, r: 9 });
        add('circle', { cx: 12, cy: 12, r: 5 });
        add('circle', { cx: 12, cy: 12, r: 1.5 });
        break;
      case 'bolt':
        add('polygon', { points: '13 2 4 14 11 14 10 22 20 10 13 10' });
        break;
      case 'layers':
        add('polygon', { points: '12 3 21 8 12 13 3 8' });
        add('polyline', { points: '3 13 12 18 21 13' });
        break;
      case 'grid':
        add('rect', { x: 4, y: 4, width: 7, height: 7, rx: 1 });
        add('rect', { x: 13, y: 4, width: 7, height: 7, rx: 1 });
        add('rect', { x: 4, y: 13, width: 7, height: 7, rx: 1 });
        add('rect', { x: 13, y: 13, width: 7, height: 7, rx: 1 });
        break;
      default:
        add('path', { d: 'M4 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4z' });
        add('path', { d: 'M20 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z' });
        break;
    }
    return svg;
  }

  function paintHookHeader(idx) {
    hookIndex = ((idx % HOOK_HEADERS.length) + HOOK_HEADERS.length) % HOOK_HEADERS.length;
    var h1 = document.getElementById('v4-hook-h1');
    var ctr = document.getElementById('v4-hook-counter');
    var dots = document.getElementById('v4-hook-dots');
    if (h1) {
      h1.classList.add('is-swapping');
      root.setTimeout(function () {
        h1.textContent = HOOK_HEADERS[hookIndex];
        h1.classList.remove('is-swapping');
      }, reducedMotion() ? 0 : 220);
    }
    if (ctr) {
      ctr.textContent = String(hookIndex + 1).padStart(2, '0') + ' / ' + String(HOOK_HEADERS.length).padStart(2, '0');
    }
    renderDots(dots, HOOK_HEADERS.length, hookIndex, function (pick) {
      paintHookHeader(pick);
      restartHookRoller();
    });
  }

  function restartHookRoller() {
    if (hookTimer) root.clearInterval(hookTimer);
    if (reducedMotion()) return;
    hookTimer = root.setInterval(function () {
      var view = document.getElementById('view-survey');
      if (!view || view.hidden) return;
      paintHookHeader(hookIndex + 1);
    }, 4600);
  }

  function showOnboardStage(stage) {
    var tracks = document.getElementById('v4-onboard-tracks');
    var swipe = document.getElementById('v4-swipe-wrap');
    var fin = document.getElementById('v4-finish-profile');
    if (tracks) tracks.hidden = stage !== 'tracks';
    if (swipe) swipe.hidden = stage !== 'swipe';
    if (fin) fin.hidden = stage !== 'finish';
    if (stage === 'finish') hydrateFinishProfile();
  }

  function renderSwipePips() {
    var host = document.getElementById('v4-swipe-pips');
    if (!host) return;
    host.textContent = '';
    SWIPE_CARDS.forEach(function (_c, i) {
      var pip = createEl('span', 'v4-swipe-pip' + (i < swipeIndex ? ' is-done' : (i === swipeIndex ? ' is-active' : '')));
      host.appendChild(pip);
    });
  }

  function computeSwipePersona() {
    var tallies = {};
    Object.keys(swipeAnswers).forEach(function (k) {
      var p = swipeAnswers[k] && swipeAnswers[k].persona;
      if (p) tallies[p] = (tallies[p] || 0) + 1;
    });
    var best = swipePersona || 'stuck_employee';
    var max = 0;
    Object.keys(tallies).forEach(function (p) {
      if (tallies[p] > max) { max = tallies[p]; best = p; }
    });
    return best;
  }

  function paintSwipeCard() {
    var card = SWIPE_CARDS[swipeIndex];
    if (!card) {
      swipePersona = computeSwipePersona();
      writeJson(SWIPE_KEY, swipeAnswers);
      showOnboardStage('finish');
      return;
    }
    var cardEl = document.getElementById('v4-swipe-card');
    var prog = document.getElementById('v4-swipe-progress');
    var tag = document.getElementById('v4-swipe-tag');
    var q = document.getElementById('v4-swipe-q');
    var iconHost = document.getElementById('v4-swipe-icon');
    var lBtn = document.getElementById('v4-swipe-left-btn');
    var rBtn = document.getElementById('v4-swipe-right-btn');
    var sL = document.getElementById('v4-stamp-left');
    var sR = document.getElementById('v4-stamp-right');

    if (prog) prog.textContent = (swipeIndex + 1) + ' / ' + SWIPE_CARDS.length;
    if (tag) tag.textContent = card.tag;
    if (q) q.textContent = card.q;
    if (iconHost) { iconHost.textContent = ''; iconHost.appendChild(makeFlatIcon(card.icon, 34)); }
    if (lBtn) lBtn.textContent = card.left.label;
    if (rBtn) rBtn.textContent = card.right.label;
    if (sL) sL.textContent = card.left.label;
    if (sR) sR.textContent = card.right.label;
    if (cardEl) {
      cardEl.classList.remove('is-exit-left', 'is-exit-right', 'is-tilt-left', 'is-tilt-right');
      cardEl.style.transform = '';
    }
    renderSwipePips();
  }

  function commitSwipe(side) {
    var card = SWIPE_CARDS[swipeIndex];
    if (!card) return;
    var pick = side === 'left' ? card.left : card.right;
    swipeAnswers[card.id] = { value: pick.value, label: pick.label, persona: pick.persona };
    var cardEl = document.getElementById('v4-swipe-card');
    if (cardEl && !reducedMotion()) {
      cardEl.classList.add(side === 'left' ? 'is-exit-left' : 'is-exit-right');
    }
    root.setTimeout(function () {
      swipeIndex += 1;
      paintSwipeCard();
    }, reducedMotion() ? 0 : 280);
  }

  function hydrateFinishProfile() {
    var sel = document.getElementById('v4-fin-persona');
    var lbl = document.getElementById('v4-finish-persona-label');
    if (sel) sel.value = swipePersona || 'stuck_employee';
    if (lbl) lbl.textContent = 'Lane: ' + (PERSONA_LABELS[swipePersona] || 'Stuck Employee') + ' · Ready to unlock 6 tools.';

    var db = (root.EmploStartVault && root.EmploStartVault.read) ? root.EmploStartVault.read() : null;
    var cp = (db && db.core_profile) || {};
    var socials = readJson(SOCIALS_KEY, {});
    var attach = readJson(ATTACH_META_KEY, {});

    var n = document.getElementById('v4-fin-name');
    if (n && !n.value && cp.full_name) n.value = cp.full_name;
    var li = document.getElementById('v4-fin-linkedin');
    if (li && !li.value) li.value = socials.linkedin || cp.linkedin_url || '';
    var ig = document.getElementById('v4-fin-instagram');
    if (ig && !ig.value) ig.value = socials.instagram || '';
    var ot = document.getElementById('v4-fin-other');
    if (ot && !ot.value) ot.value = socials.other || '';
    var pf = document.getElementById('v4-fin-pf-url');
    if (pf && !pf.value) pf.value = socials.portfolioUrl || '';
    var cvSt = document.getElementById('v4-fin-cv-status');
    if (cvSt && attach.cvName) cvSt.textContent = 'Attached: ' + attach.cvName;
    var pfSt = document.getElementById('v4-fin-pf-status');
    if (pfSt && attach.portfolioName) pfSt.textContent = 'Attached: ' + attach.portfolioName;

    syncFinishAvatar();
  }

  function syncFinishAvatar() {
    var img = document.getElementById('v4-fin-avatar-img');
    var init = document.getElementById('v4-fin-avatar-init');
    var saved = readStorage(AVATAR_KEY, '');
    if (saved && saved.indexOf('data:image/') === 0 && img && init) {
      img.src = saved;
      img.hidden = false;
      init.hidden = true;
    } else if (img && init) {
      img.hidden = true;
      init.hidden = false;
      var nameIn = document.getElementById('v4-fin-name');
      var nm = nameIn ? nameIn.value.trim() : '';
      init.textContent = nm ? nm.slice(0, 2).toUpperCase() : 'ES';
    }
  }

  function extractTextFromFile(file) {
    if (!file) return Promise.resolve('');
    if (root.EmploStartIngestor && typeof root.EmploStartIngestor.extractFile === 'function') {
      return root.EmploStartIngestor.extractFile(file)
        .then(function (r) { return String((r && r.text) || ''); })
        .catch(function () { return ''; });
    }
    if (typeof file.text === 'function' && /\.(txt|md|csv)$/i.test(file.name || '')) {
      return file.text().catch(function () { return ''; });
    }
    return Promise.resolve('');
  }

  function lockInProfile() {
    var nameVal = ((document.getElementById('v4-fin-name') || {}).value || '').trim();
    var personaSel = document.getElementById('v4-fin-persona');
    var personaVal = (personaSel && personaSel.value) || swipePersona || 'stuck_employee';
    var pfUrl = ((document.getElementById('v4-fin-pf-url') || {}).value || '').trim();
    var liUrl = ((document.getElementById('v4-fin-linkedin') || {}).value || '').trim();
    var igUrl = ((document.getElementById('v4-fin-instagram') || {}).value || '').trim();
    var otUrl = ((document.getElementById('v4-fin-other') || {}).value || '').trim();

    writeJson(SOCIALS_KEY, {
      portfolioUrl: pfUrl,
      linkedin: liUrl,
      instagram: igUrl,
      other: otUrl
    });

    try {
      if (root.EmploStartVault && typeof root.EmploStartVault.read === 'function') {
        var db = root.EmploStartVault.read();
        db = root.EmploStartVault.setPersona(db, personaVal);
        if (nameVal) db = root.EmploStartVault.setField(db, 'full_name', nameVal, 'manual');
        if (liUrl) db = root.EmploStartVault.setField(db, 'linkedin_url', liUrl, 'manual');
        var links = [pfUrl, igUrl, otUrl].filter(Boolean);
        if (links.length) db = root.EmploStartVault.setField(db, 'portfolio_links', links, 'manual');
        if (!db.core_profile.career_stage) {
          db = root.EmploStartVault.setField(db, 'career_stage', PERSONA_LABELS[personaVal] || 'Career Builder', 'manual');
        }
        root.EmploStartVault.computeBands(db);
        root.EmploStartVault.write(db);
        document.dispatchEvent(new CustomEvent('emplostart:vault-changed'));
      }
    } catch (_e) {}

    writeStorage(QUICK_ROLE_KEY, PERSONA_LABELS[personaVal] || 'Career Builder');
    unlockProfile();
    go('profile');
  }

  function renderToolsHub() {
    var hub = document.getElementById('v4-tools-hub');
    if (!hub) return;
    var runs = readToolRuns();
    hub.textContent = '';

    TOOL_DEFS.forEach(function (tool, idx) {
      var card = createEl('button', 'card v4-biz-card v4-anim-stage');
      card.type = 'button';
      card.setAttribute('aria-label', tool.title + ' - ' + tool.subtitle);
      card.classList.add('v4-delay-' + Math.min(4, (idx % 4) + 1));

      var top = createEl('div', 'v4-biz-top');
      var badge = createEl('span', 'v4-biz-icon');
      badge.appendChild(makeFlatIcon(tool.icon, 24));
      top.appendChild(badge);
      var last = runs[tool.id];
      var inputCount = getToolInputCount(tool.id);
      var state = last ? 'Saved' : (inputCount ? 'Draft' : tool.num);
      top.appendChild(createEl('span', 'v4-biz-num', state));
      card.appendChild(top);

      var body = createEl('div', 'v4-biz-body');
      body.appendChild(createEl('strong', 'v4-biz-title', tool.title));
      body.appendChild(createEl('span', 'v4-biz-sub', tool.subtitle));
      card.appendChild(body);

      var foot = createEl('div', 'v4-biz-foot');
      foot.appendChild(createEl('span', null, last ? last.at : 'Open'));
      foot.appendChild(createEl('span', 'v4-biz-arrow', '→'));
      card.appendChild(foot);

      card.addEventListener('click', function () { go('tool:' + tool.id); });
      hub.appendChild(card);
    });
  }

  function renderResourcesGrid(cat) {
    activeResTab = cat || 'all';
    var host = document.getElementById('v4-res-thumb-grid');
    if (!host) return;
    host.textContent = '';

    var list = RESOURCE_DOCS.filter(function (doc) {
      return activeResTab === 'all' || doc.cat === activeResTab;
    });

    list.forEach(function (doc) {
      var card = createEl('button', 'v4-thumb-card v4-res-card');
      card.type = 'button';
      card.setAttribute('aria-label', doc.title);

      var thumb = createEl('div', 'v4-thumb-art v4-thumb-art--res');
      thumb.appendChild(makeFlatIcon(doc.icon, 36));
      thumb.appendChild(createEl('span', 'v4-thumb-kind', doc.kind));
      card.appendChild(thumb);

      var meta = createEl('div', 'v4-thumb-meta');
      meta.appendChild(createEl('strong', 'v4-thumb-title', doc.title));
      meta.appendChild(createEl('span', 'v4-thumb-sub', doc.subtitle));
      card.appendChild(meta);

      card.addEventListener('click', function () {
        if (doc.route) {
          go(doc.route);
        } else {
          openFullScreenDoc(doc);
        }
      });
      host.appendChild(card);
    });
  }

  function openFullScreenDoc(doc) {
    activeDoc = doc;
    var dlg = document.getElementById('v4-doc-fullscreen');
    var kicker = document.getElementById('v4-doc-kicker');
    var title = document.getElementById('v4-doc-title');
    var tldrBox = document.getElementById('v4-doc-tldr-box');
    var tldrBtn = document.getElementById('v4-doc-tldr-btn');
    var tldrTxt = document.getElementById('v4-doc-tldr-text');
    var frame = document.getElementById('v4-doc-frame');
    var sheet = document.getElementById('v4-doc-sheet');
    if (!dlg) return;

    if (kicker) kicker.textContent = doc.kind;
    if (title) title.textContent = doc.title;
    if (tldrTxt) tldrTxt.textContent = doc.tldr;
    if (tldrBox) tldrBox.hidden = true;
    if (tldrBtn) tldrBtn.setAttribute('aria-expanded', 'false');

    if (doc.pdfUrl && frame && sheet) {
      frame.src = doc.pdfUrl;
      frame.hidden = false;
      sheet.hidden = true;
    } else if (frame && sheet) {
      frame.hidden = true;
      frame.removeAttribute('src');
      sheet.hidden = false;
      sheet.textContent = '';
      sheet.appendChild(createEl('h3', 'v4-sheet-title', doc.title));
      sheet.appendChild(createEl('p', 'v4-sheet-lead', doc.subtitle));
      (doc.sections || []).forEach(function (sec) {
        var blk = createEl('section', 'v4-sheet-sec');
        blk.appendChild(createEl('h4', null, sec.h));
        blk.appendChild(createEl('p', null, sec.b));
        sheet.appendChild(blk);
      });
    }

    if (dlg.showModal) dlg.showModal();
  }

  function downloadActiveDoc() {
    if (!activeDoc) return;
    if (activeDoc.pdfUrl) {
      var a = document.createElement('a');
      a.href = activeDoc.pdfUrl;
      a.download = activeDoc.filename || 'EmploStart-Document.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    var lines = ['# ' + activeDoc.title, '', activeDoc.tldr, ''];
    (activeDoc.sections || []).forEach(function (s) {
      lines.push('## ' + s.h);
      lines.push(s.b);
      lines.push('');
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = activeDoc.filename || 'EmploStart-Resource.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    root.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function renderVideosGrid() {
    var host = document.getElementById('videos-grid');
    if (!host) return;
    host.textContent = '';

    VIDEO_SERIES.forEach(function (item) {
      var card = createEl('article', 'v4-thumb-card v4-video-card');
      var art = createEl('div', 'v4-thumb-art v4-thumb-art--vid');
      art.appendChild(makeFlatIcon(item.icon, 40));
      card.appendChild(art);
      var meta = createEl('div', 'v4-thumb-meta v4-thumb-meta--vid');
      meta.appendChild(createEl('strong', 'v4-thumb-title', item.title));
      card.appendChild(meta);
      host.appendChild(card);
    });
  }

  function getToolInputStatus() {
    try {
      if (root.EmploStartVault && typeof root.EmploStartVault.read === 'function') {
        var db = root.EmploStartVault.read();
        var pct = root.EmploStartVault.completeness ? root.EmploStartVault.completeness(db) : 0;
        return pct > 0 ? ('Pre-filled (' + pct + '% fields)') : 'Ready for input';
      }
    } catch (_e) {}
    return 'Ready for input';
  }

  function refreshToolWindowBar(toolId) {
    var tool = TOOL_MAP[toolId];
    var bar = document.getElementById('v4-tool-window-bar');
    if (!tool || !bar) return;

    var runs = readToolRuns();
    var last = runs[tool.id];
    var count = getToolInputCount(tool.id);

    var kicker = document.getElementById('v4-tw-kicker');
    var title = document.getElementById('v4-tw-title');
    var inputEl = document.getElementById('v4-tw-input');
    var lastEl = document.getElementById('v4-tw-lastrun');
    var memEl = document.getElementById('v4-tw-memory');
    var modeEl = document.getElementById('v4-tw-mode');

    if (kicker) kicker.textContent = 'Tool Window · ' + tool.num;
    if (title) title.textContent = tool.title;
    if (inputEl) inputEl.textContent = getToolInputStatus();
    if (lastEl) lastEl.textContent = last ? last.summary : 'Not run yet';
    if (memEl) memEl.textContent = count > 0 ? (count + ' fields saved') : (last ? 'Run saved locally' : 'Auto-saves locally');
    if (modeEl) modeEl.textContent = 'Local · Deterministic';
  }

  function fillSampleForTool(toolId) {
    var tool = TOOL_MAP[toolId];
    if (!tool || !tool.sample) return;
    var form = document.querySelector('form[data-module="' + toolId + '"]');
    if (!form) return;

    Object.keys(tool.sample).forEach(function (fieldName) {
      var el = form.elements[fieldName];
      if (el) {
        el.value = String(tool.sample[fieldName]);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    saveToolInputs(toolId, false);
  }

  function syncToolsPaneVisibility(routeKey) {
    var enginesPane = document.getElementById('tools-engines-pane');
    var libraryPane = document.getElementById('library');
    var gate = document.getElementById('v4-tools-gate-card');
    var hub = document.getElementById('v4-tools-hub');
    var winBar = document.getElementById('v4-tool-window-bar');
    var snap = document.getElementById('v4-tools-snapshot-drawer');
    var ctxCard = document.getElementById('context-manager-card');
    var ctxBar = document.getElementById('context-bar');
    var allPanels = TOOL_DEFS.map(function (t) { return document.getElementById('panel-' + t.id); });

    if (routeKey === 'library') {
      if (enginesPane) enginesPane.hidden = true;
      if (libraryPane) libraryPane.hidden = false;
      return;
    }

    if (enginesPane) enginesPane.hidden = false;
    if (libraryPane) libraryPane.hidden = true;

    if (!isProfileReady()) {
      ACTIVE_TOOL = '';
      if (gate) gate.hidden = false;
      if (hub) hub.hidden = true;
      if (winBar) winBar.hidden = true;
      if (snap) snap.hidden = true;
      if (ctxCard) ctxCard.hidden = true;
      if (ctxBar) ctxBar.hidden = true;
      allPanels.forEach(function (p) { if (p) p.hidden = true; });
      return;
    }

    if (gate) gate.hidden = true;

    var meta = ROUTE_META[routeKey];
    if (meta && meta.toolId && TOOL_MAP[meta.toolId]) {
      ACTIVE_TOOL = meta.toolId;
      if (hub) hub.hidden = true;
      if (winBar) winBar.hidden = false;
      if (snap) snap.hidden = true;
      if (ctxCard) ctxCard.hidden = true;
      if (ctxBar) ctxBar.hidden = true;

      TOOL_DEFS.forEach(function (t) {
        var tBtn = document.getElementById('tab-' + t.id);
        var pEl = document.getElementById('panel-' + t.id);
        var on = t.id === ACTIVE_TOOL;
        if (tBtn) {
          tBtn.classList.toggle('is-active', on);
          tBtn.setAttribute('aria-selected', on ? 'true' : 'false');
          tBtn.tabIndex = on ? 0 : -1;
        }
        if (pEl) pEl.hidden = !on;
      });
      restoreToolWindow(ACTIVE_TOOL);
      refreshToolWindowBar(ACTIVE_TOOL);
    } else {
      ACTIVE_TOOL = '';
      if (hub) { hub.hidden = false; renderToolsHub(); }
      if (winBar) winBar.hidden = true;
      if (snap) snap.hidden = true;
      if (ctxCard) ctxCard.hidden = true;
      if (ctxBar) ctxBar.hidden = true;
      allPanels.forEach(function (p) { if (p) p.hidden = true; });
    }
  }

  // ---------------------------------------------------------------- Route & Chrome Sync

  function updateRouteChrome(routeKey) {
    var key = ROUTE_META[routeKey] ? routeKey : 'profile';
    ACTIVE_ROUTE = key;
    var meta = ROUTE_META[key];

    var crumb = document.getElementById('topbar-breadcrumb');
    if (crumb) {
      crumb.textContent = '';
      crumb.appendChild(document.createTextNode('EmploStart'));
      crumb.appendChild(createEl('span', 'v4-breadcrumb-sep', '/'));
      crumb.appendChild(document.createTextNode(meta.group));
      crumb.appendChild(createEl('span', 'v4-breadcrumb-sep', '/'));
      crumb.appendChild(createEl('strong', null, meta.title));
    }

    document.querySelectorAll('.desktop-sidebar [data-v4-route]').forEach(function (btn) {
      var on = btn.getAttribute('data-v4-route') === key;
      btn.classList.toggle('is-active', on);
      if (on) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    document.querySelectorAll('.bottom-nav .bottom-tab').forEach(function (tab) {
      var on = tab.getAttribute('data-step') === meta.mobileTab;
      tab.classList.toggle('is-active', on);
      if (on) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
    });

    var toolsView = document.getElementById('view-tools');
    if (toolsView) {
      toolsView.classList.add('v4-hide-acronym');
      var modeLib = document.getElementById('tools-mode-library');
      var modeEng = document.getElementById('tools-mode-engines');
      if (key === 'library') {
        if (modeLib) { modeLib.classList.add('is-active'); modeLib.setAttribute('aria-selected', 'true'); modeLib.setAttribute('tabindex', '0'); }
        if (modeEng) { modeEng.classList.remove('is-active'); modeEng.setAttribute('aria-selected', 'false'); modeEng.setAttribute('tabindex', '-1'); }
      } else if (key === 'tools' || meta.toolId) {
        if (modeEng) { modeEng.classList.add('is-active'); modeEng.setAttribute('aria-selected', 'true'); modeEng.setAttribute('tabindex', '0'); }
        if (modeLib) { modeLib.classList.remove('is-active'); modeLib.setAttribute('aria-selected', 'false'); modeLib.setAttribute('tabindex', '-1'); }
      }
      if (meta.view === 'tools') syncToolsPaneVisibility(key);
    }

    var resView = document.getElementById('view-resources');
    if (resView) {
      resView.classList.toggle('v4-challenge-only', key === 'challenge');
      if (key === 'challenge') {
        var chBtn = resView.querySelector('[data-res-filter="challenge"]');
        if (chBtn) chBtn.click();
      } else if (key === 'resources') {
        var gdBtn = resView.querySelector('[data-res-filter="guides"]');
        if (gdBtn) gdBtn.click();
      }
    }

    syncToolLockUI();
  }

  function go(routeKey) {
    var key = ROUTE_META[routeKey] ? routeKey : 'profile';
    var meta = ROUTE_META[key];

    if (root.EmploStartShell && typeof root.EmploStartShell.switchToView === 'function') {
      root.EmploStartShell.switchToView(meta.view);
    }
    updateRouteChrome(key);
    if (key === 'profile') renderDashboard();
    if (key === 'videos') renderVideosGrid();
    if (key === 'resources') renderResourcesGrid(activeResTab);
    if (key === 'survey') showOnboardStage('tracks');
  }

  // ---------------------------------------------------------------- Full Chat UI Rendering

  function bumpChatCount() {
    var next = (Number(readStorage(CHAT_COUNT_KEY, '0')) || 0) + 1;
    writeStorage(CHAT_COUNT_KEY, String(next));
  }

  function appendChatMessage(kind, sourceLabel, text) {
    var feed = document.getElementById('chat-tbd-feed');
    if (!feed) return null;

    var sender = kind === 'user'
      ? 'You'
      : (kind === 'gemini' ? 'Emplobot · Live' : (kind === 'notice' ? 'Room Notice' : 'Emplobot'));
    var stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    var wrap = createEl('div', 'v4-msg v4-msg--' + kind);
    var meta = createEl('div', 'v4-msg-meta');
    meta.appendChild(createEl('span', 'v4-msg-sender', sender));
    meta.appendChild(createEl('span', 'v4-msg-time', stamp));
    wrap.appendChild(meta);
    wrap.appendChild(createEl('p', null, text));

    feed.appendChild(wrap);
    feed.scrollTop = feed.scrollHeight;
    return wrap;
  }

  function appendPendingBubble() {
    var feed = document.getElementById('chat-tbd-feed');
    if (!feed) return null;
    var wrap = createEl('div', 'v4-msg v4-msg--gemini');
    wrap.setAttribute('aria-busy', 'true');
    wrap.appendChild(createEl('span', 'v4-msg-source', 'AI · GEMINI · THINKING'));
    wrap.appendChild(createEl('div', 'v4-skeleton-line'));
    wrap.appendChild(createEl('div', 'v4-skeleton-line is-short'));
    feed.appendChild(wrap);
    feed.scrollTop = feed.scrollHeight;
    return wrap;
  }

  function sendChat(rawText) {
    var msg = String(rawText || '').trim();
    if (!msg) return;
    bumpChatCount();

    var prefs = getPrefs();
    appendChatMessage('user', 'YOU', msg);

    var offline = localAnswer(msg, prefs);
    if (!prefs.liveOn) {
      appendChatMessage('bot', 'LOCAL · OFFLINE · ' + offline.title.toUpperCase(), offline.reply, offline.actions);
      HISTORY.push({ role: 'user', text: msg });
      HISTORY.push({ role: 'assistant', text: offline.reply });
      return;
    }

    var safeMsg = prefs.redactPii ? redactPii(msg) : msg;
    var safeCtx = prefs.redactPii ? redactPii(getVaultContextText()) : getVaultContextText();
    var pending = appendPendingBubble();

    fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'chat',
        message: safeMsg,
        tone: prefs.tone,
        replyLines: prefs.lines,
        persona: getActivePersona(),
        contextText: safeCtx,
        history: HISTORY.slice(-6),
        redactPii: prefs.redactPii
      })
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, status: r.status, data: d }; }); })
      .then(function (res) {
        if (pending && pending.parentNode) pending.parentNode.removeChild(pending);
        if (res.ok && res.data && res.data.ok && res.data.reply) {
          var liveReply = sanitiseLine(res.data.reply);
          appendChatMessage('gemini', 'AI · GEMINI', liveReply, offline.actions.slice(0, 2));
          HISTORY.push({ role: 'user', text: safeMsg });
          HISTORY.push({ role: 'assistant', text: liveReply });
          SERVER_HEALTH.geminiAvailable = true;
          syncModeUI();
        } else {
          var errMsg = (res.data && res.data.error) || 'Live Gemini could not reply right now. Showing Local Offline guidance below.';
          appendChatMessage('notice', 'NOTICE', errMsg);
          appendChatMessage('bot', 'LOCAL · OFFLINE · ' + offline.title.toUpperCase(), offline.reply, offline.actions);
          if (res.status === 503) {
            SERVER_HEALTH.geminiAvailable = false;
            syncModeUI();
          }
        }
      })
      .catch(function () {
        if (pending && pending.parentNode) pending.parentNode.removeChild(pending);
        appendChatMessage('notice', 'NOTICE', 'Network unavailable. Showing Local Offline guidance below.');
        appendChatMessage('bot', 'LOCAL · OFFLINE · ' + offline.title.toUpperCase(), offline.reply, offline.actions);
      });
  }

  function runPrompt(promptText) {
    var prefs = getPrefs();
    var noteEl = document.getElementById('wb-note');
    var outBox = document.getElementById('wb-ai-output');
    if (noteEl) noteEl.textContent = 'Sending prompt to server-backed Gemini...';
    if (outBox) {
      outBox.hidden = false;
      outBox.textContent = 'Waiting for Live Gemini reply...';
    }

    var safePrompt = prefs.redactPii ? redactPii(promptText) : String(promptText || '');
    return fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'prompt',
        message: safePrompt,
        tone: prefs.tone,
        persona: getActivePersona(),
        redactPii: prefs.redactPii
      })
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (res.ok && res.data && res.data.ok && res.data.reply) {
          var clean = sanitiseLine(res.data.reply);
          if (noteEl) noteEl.textContent = 'AI · Gemini reply ready below.';
          if (outBox) { outBox.hidden = false; outBox.textContent = clean; }
          return { ok: true, reply: clean };
        }
        var errText = (res.data && res.data.error) || 'Live Gemini could not run this prompt right now. Use Copy or .txt above.';
        if (noteEl) noteEl.textContent = errText;
        if (outBox) { outBox.hidden = false; outBox.textContent = errText; }
        return { ok: false, error: errText };
      })
      .catch(function () {
        var msg = 'Could not reach the server proxy right now. Use Copy or .txt above.';
        if (noteEl) noteEl.textContent = msg;
        if (outBox) outBox.hidden = true;
        return { ok: false, error: msg };
      });
  }

  function resetAllData() {
    try {
      if (root.EmploStartVault && typeof root.EmploStartVault.wipe === 'function') {
        root.EmploStartVault.wipe();
      }
      [
        SURVEY_DONE_KEY, 'emplostart:tour_done:v1', 'emplostart:custom_tune:v1',
        TOOL_RUNS_KEY, TOOL_MEMORY_KEY, AVATAR_KEY, CHAT_COUNT_KEY, QUICK_ROLE_KEY,
        SOCIALS_KEY, SWIPE_KEY, ATTACH_META_KEY,
        PREF_LIVE_KEY, PREF_TONE_KEY, PREF_LINES_KEY, PREF_REDACT_KEY
      ].forEach(removeStorage);

      HISTORY = [];
      ACTIVE_TOOL = '';
      swipeAnswers = {};
      swipeIndex = 0;
      TOOL_DEFS.forEach(function (t) {
        var form = document.querySelector('form[data-module="' + t.id + '"]');
        if (form) form.reset();
        var r = document.getElementById('result-' + t.id);
        if (r) r.textContent = '';
      });
      syncToolLockUI();
      renderDashboard();
      syncModeUI();
      var st = document.getElementById('settings-tune-status');
      if (st) st.textContent = 'All local data removed. Build a profile anytime to unlock tools again.';
      go('survey');
    } catch (_e) {}
  }

  // ---------------------------------------------------------------- Initialization

  function init() {
    if (typeof fetch === 'function') {
      fetch('data/coach-knowledge.json', { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) { if (data) KNOWLEDGE = data; })
        .catch(function () {});
    }

    // Splash: rolling questions + Test it out role picker
    paintSplashQuestion(0);
    restartSplashRoller();

    var choiceStep = document.getElementById('v4-splash-choice-step');
    var roleStep = document.getElementById('v4-splash-role-step');
    var testOutBtn = document.getElementById('splash-test-out');
    var roleBack = document.getElementById('v4-role-back');
    var roleContinue = document.getElementById('v4-role-continue');
    var roleSelect = document.getElementById('v4-role-select');
    var quickName = document.getElementById('v4-quick-name');

    if (testOutBtn && choiceStep && roleStep) {
      testOutBtn.addEventListener('click', function () {
        choiceStep.hidden = true;
        roleStep.hidden = false;
        if (roleSelect) roleSelect.focus();
      });
    }
    if (roleBack && choiceStep && roleStep) {
      roleBack.addEventListener('click', function () {
        roleStep.hidden = true;
        choiceStep.hidden = false;
      });
    }
    if (roleContinue) {
      roleContinue.addEventListener('click', function () {
        saveQuickRoleAndEnter(roleSelect ? roleSelect.value : 'Career Switcher', quickName ? quickName.value : '');
      });
    }

    // Dashboard rolling two-choice prompts
    paintDashPrompt(0);
    restartDashRoller();
    ['v4-roller-opt-a', 'v4-roller-opt-b'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', function () {
          var target = btn.getAttribute('data-roller-target') || 'tools';
          go(target);
        });
      }
    });

    // Avatar upload & clear
    var avatarInput = document.getElementById('v4-avatar-input');
    var avatarClear = document.getElementById('v4-avatar-clear');
    if (avatarInput) {
      avatarInput.addEventListener('change', function () {
        var f = avatarInput.files && avatarInput.files[0];
        if (f) handleAvatarUpload(f);
        avatarInput.value = '';
      });
    }
    if (avatarClear) {
      avatarClear.addEventListener('click', function () {
        removeStorage(AVATAR_KEY);
        renderAvatar();
      });
    }

    // Quick Edit Profile modal
    var qeBtn = document.getElementById('v4-quick-edit-btn');
    var qeDlg = document.getElementById('v4-quick-edit-dialog');
    var qeCancel = document.getElementById('v4-qe-cancel');
    var qeForm = document.getElementById('v4-qe-form');
    if (qeBtn && qeDlg) {
      qeBtn.addEventListener('click', function () {
        var db = (root.EmploStartVault && root.EmploStartVault.read) ? root.EmploStartVault.read() : null;
        var cp = (db && db.core_profile) || {};
        var nameIn = document.getElementById('v4-qe-name');
        var roleIn = document.getElementById('v4-qe-role');
        var locIn = document.getElementById('v4-qe-location');
        var tgtIn = document.getElementById('v4-qe-target');
        if (nameIn) nameIn.value = cp.full_name || '';
        if (roleIn) roleIn.value = (cp.roles_parsed && cp.roles_parsed[0]) || cp.career_stage || readStorage(QUICK_ROLE_KEY, '');
        if (locIn) locIn.value = cp.location || 'Karachi, Pakistan';
        if (tgtIn) tgtIn.value = (db && db.target_contexts && db.target_contexts[0] && db.target_contexts[0].target_role) || '';
        if (qeDlg.showModal) qeDlg.showModal();
      });
    }
    if (qeCancel && qeDlg) qeCancel.addEventListener('click', function () { qeDlg.close(); });
    if (qeDlg) {
      qeDlg.addEventListener('click', function (ev) { if (ev.target === qeDlg) qeDlg.close(); });
    }
    if (qeForm && qeDlg) {
      qeForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var nameVal = (document.getElementById('v4-qe-name') || {}).value || '';
        var roleVal = (document.getElementById('v4-qe-role') || {}).value || '';
        var locVal = (document.getElementById('v4-qe-location') || {}).value || '';
        var tgtVal = (document.getElementById('v4-qe-target') || {}).value || '';
        try {
          if (root.EmploStartVault && typeof root.EmploStartVault.read === 'function') {
            var db = root.EmploStartVault.read();
            if (nameVal.trim()) db = root.EmploStartVault.setField(db, 'full_name', nameVal.trim(), 'manual');
            if (roleVal.trim()) {
              db = root.EmploStartVault.setField(db, 'roles_parsed', [roleVal.trim()], 'manual');
              db = root.EmploStartVault.setField(db, 'career_stage', roleVal.trim(), 'manual');
              writeStorage(QUICK_ROLE_KEY, roleVal.trim());
            }
            if (locVal.trim()) db = root.EmploStartVault.setField(db, 'location', locVal.trim(), 'manual');
            if (tgtVal.trim()) {
              if (!db.target_contexts || !db.target_contexts.length) {
                db.target_contexts = [{ id: 'ctx-main', label: tgtVal.trim(), target_role: tgtVal.trim(), target_jd: '', target_industry: '', notes: '' }];
              } else {
                db.target_contexts[0].target_role = tgtVal.trim();
                db.target_contexts[0].label = tgtVal.trim();
              }
              db.active_context_id = db.target_contexts[0].id;
            }
            root.EmploStartVault.computeBands(db);
            root.EmploStartVault.write(db);
            document.dispatchEvent(new CustomEvent('emplostart:vault-changed'));
          }
        } catch (_e) {}
        unlockProfile();
        renderDashboard();
        qeDlg.close();
      });
    }

    // Logo About dialog
    var aboutDlg = document.getElementById('v4-about-dialog');
    var aboutClose = document.getElementById('v4-about-close');
    function openAbout() { if (aboutDlg && aboutDlg.showModal) aboutDlg.showModal(); }
    ['v4-logo-about-btn', 'v4-mobile-logo-about-btn'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', openAbout);
    });
    if (aboutClose && aboutDlg) aboutClose.addEventListener('click', function () { aboutDlg.close(); });
    if (aboutDlg) {
      aboutDlg.addEventListener('click', function (ev) { if (ev.target === aboutDlg) aboutDlg.close(); });
    }
    document.querySelectorAll('[data-about-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (aboutDlg) aboutDlg.close();
        go(btn.getAttribute('data-about-nav'));
      });
    });

    // Gate & Tools Window controls
    var gateBuild = document.getElementById('v4-gate-build-btn');
    if (gateBuild) gateBuild.addEventListener('click', function () { go('survey'); });

    var gateSample = document.getElementById('v4-gate-sample-btn');
    if (gateSample) {
      gateSample.addEventListener('click', function () {
        loadSampleProfileAndUnlock();
        go('tools');
      });
    }

    var surveySample = document.getElementById('persona-skip');
    if (surveySample) {
      surveySample.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        loadSampleProfileAndUnlock();
        go('profile');
      }, true);
    }

    var surveySave = document.getElementById('survey-complete-btn');
    if (surveySave) {
      surveySave.addEventListener('click', function () {
        setTimeout(function () {
          unlockProfile();
          renderDashboard();
          updateRouteChrome('profile');
        }, 0);
      });
    }

    var twBack = document.getElementById('v4-tw-back-btn');
    if (twBack) twBack.addEventListener('click', function () { go('tools'); });

    var twSample = document.getElementById('v4-tw-sample-btn');
    if (twSample) twSample.addEventListener('click', function () { if (ACTIVE_TOOL) fillSampleForTool(ACTIVE_TOOL); });

    var twClear = document.getElementById('v4-tw-clear-btn');
    if (twClear) twClear.addEventListener('click', function () { if (ACTIVE_TOOL) clearToolWindow(ACTIVE_TOOL); });

    var twGuide = document.getElementById('v4-tw-guide-btn');
    if (twGuide) {
      twGuide.addEventListener('click', function () {
        if (ACTIVE_TOOL) {
          document.dispatchEvent(new CustomEvent('emplostart:navigate', { detail: { target: 'guide:' + ACTIVE_TOOL } }));
        }
      });
    }

    // Helping Hand button inside Tool Window opens Helping Hand directly (no floating toggle!)
    var twBot = document.getElementById('v4-tw-bot-btn');
    if (twBot) twBot.addEventListener('click', function () { go('chat'); });

    // Auto-save every keystroke/change inside all 6 tool forms
    document.querySelectorAll('form[data-module]').forEach(function (form) {
      var mod = form.getAttribute('data-module');
      form.addEventListener('input', function () { saveToolInputs(mod, false); });
      form.addEventListener('change', function () { saveToolInputs(mod, false); });
    });

    // Track tool runs for persistent memory, window bar, hub cards, and dashboard charts
    document.addEventListener('emplostart:tool-run', function (ev) {
      var detail = ev.detail || {};
      if (!detail.module) return;
      var runs = readToolRuns();
      runs[detail.module] = {
        summary: detail.summary || 'Completed',
        at: detail.at || 'just now'
      };
      writeToolRuns(runs);
      saveToolInputs(detail.module, true);
      if (ACTIVE_TOOL === detail.module) refreshToolWindowBar(detail.module);
      if (ACTIVE_ROUTE === 'tools') renderToolsHub();
      renderDashboard();
    });

    // Global capture routing for sidebar, theme cards, and chat probes
    document.addEventListener('click', function (ev) {
      var sideBtn = ev.target && ev.target.closest ? ev.target.closest('[data-v4-route]') : null;
      if (sideBtn) {
        ev.preventDefault();
        go(sideBtn.getAttribute('data-v4-route'));
        return;
      }

      var themeChoice = ev.target && ev.target.closest ? ev.target.closest('[data-theme-choice]') : null;
      if (themeChoice) {
        ev.preventDefault();
        setTheme(themeChoice.getAttribute('data-theme-choice'));
        return;
      }

      var probe = ev.target && ev.target.closest ? ev.target.closest('[data-chat-probe]') : null;
      if (probe) {
        ev.preventDefault();
        ev.stopPropagation();
        sendChat(probe.getAttribute('data-chat-probe'));
        return;
      }
    }, true);

    // Sync chrome when bottom tabs or internal data-nav links switch views
    document.addEventListener('click', function (ev) {
      var bTab = ev.target && ev.target.closest ? ev.target.closest('.bottom-nav .bottom-tab') : null;
      if (bTab) {
        var step = bTab.getAttribute('data-step');
        if (step && ROUTE_META[step]) {
          setTimeout(function () {
            updateRouteChrome(step);
            if (step === 'profile') renderDashboard();
          }, 0);
        }
        return;
      }
      var navEl = ev.target && ev.target.closest ? ev.target.closest('[data-nav]') : null;
      if (navEl) {
        var raw = navEl.getAttribute('data-nav');
        if (!raw) return;
        var clean = raw.indexOf('page:') === 0 ? raw.slice(5) : raw;
        if (clean.indexOf('prompt:') === 0) clean = 'library';
        if (clean.indexOf('challenge:') === 0 || clean === 'resources:challenge') clean = 'challenge';
        if (clean.indexOf('guide:') === 0) clean = 'resources';
        if (ROUTE_META[clean]) {
          setTimeout(function () {
            updateRouteChrome(clean);
            if (clean === 'profile') renderDashboard();
          }, 0);
        }
      }
    });

    // Tools inner switcher sync
    document.addEventListener('click', function (ev) {
      var ts = ev.target && ev.target.closest ? ev.target.closest('[data-tools-sub]') : null;
      if (ts) updateRouteChrome(ts.getAttribute('data-tools-sub') === 'library' ? 'library' : 'tools');
      var rf = ev.target && ev.target.closest ? ev.target.closest('[data-res-filter]') : null;
      if (rf) updateRouteChrome(rf.getAttribute('data-res-filter') === 'challenge' ? 'challenge' : 'resources');
    });

    // Sync Live Gemini toggles
    function toggleLiveGemini() {
      var prefs = getPrefs();
      var next = !prefs.liveOn;
      writeStorage(PREF_LIVE_KEY, next ? '1' : '0');
      writeStorage('emplostart:ai_opt_in:v1', next ? '1' : '0');
      if (next) checkServerHealth();
      syncModeUI();
      var st = document.getElementById('settings-tune-status');
      if (st) {
        st.textContent = next
          ? 'Live Gemini enabled. Emplobot uses the server automatically with offline fallback.'
          : 'Live Gemini turned off. Emplobot runs 100% locally.';
      }
    }

    var liveToggle = document.getElementById('emplobot-live-toggle');
    if (liveToggle) liveToggle.addEventListener('click', toggleLiveGemini);

    var settingsPower = document.getElementById('settings-ai-power-btn');
    if (settingsPower) {
      settingsPower.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        toggleLiveGemini();
      }, true);
    }

    var modeBadge = document.getElementById('mode-badge');
    if (modeBadge) modeBadge.addEventListener('click', function () { go('chat'); });

    var chatForm = document.getElementById('chat-tbd-form');
    var chatInput = document.getElementById('chat-tbd-input');
    if (chatForm && chatInput) {
      chatForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        var value = chatInput.value;
        chatInput.value = '';
        sendChat(value);
      }, true);
    }

    var clearBtn = document.getElementById('emplobot-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        var feed = document.getElementById('chat-tbd-feed');
        if (feed) {
          feed.textContent = '';
          HISTORY = [];
          appendChatMessage(
            'bot',
            'LOCAL · OFFLINE',
            'Fresh conversation ready. Ask about your CV, LinkedIn, outreach, interviews, fair pay, or toggle Live Gemini above.'
          );
        }
      });
    }

    var prefs = getPrefs();
    var botTone = document.getElementById('bot-tone-select');
    var setTone = document.getElementById('settings-tone');
    var botLines = document.getElementById('bot-lines-select');
    var setLines = document.getElementById('settings-reply-lines');
    var botRedact = document.getElementById('bot-redact-pii');
    var setRedact = document.getElementById('ai-redact-pii');

    function applyTone(val) {
      writeStorage(PREF_TONE_KEY, val);
      if (botTone) botTone.value = val;
      if (setTone) setTone.value = val;
    }
    function applyLines(val) {
      writeStorage(PREF_LINES_KEY, val);
      if (botLines) botLines.value = val;
      if (setLines) setLines.value = val;
    }
    function applyRedact(on) {
      writeStorage(PREF_REDACT_KEY, on ? '1' : '0');
      if (botRedact) botRedact.checked = on;
      if (setRedact) setRedact.checked = on;
    }

    applyTone(prefs.tone);
    applyLines(String(prefs.lines));
    applyRedact(prefs.redactPii);

    if (botTone) botTone.addEventListener('change', function () { applyTone(botTone.value); });
    if (setTone) setTone.addEventListener('change', function () { applyTone(setTone.value); });
    if (botLines) botLines.addEventListener('change', function () { applyLines(botLines.value); });
    if (setLines) setLines.addEventListener('change', function () { applyLines(setLines.value); });
    if (botRedact) botRedact.addEventListener('change', function () { applyRedact(botRedact.checked); });
    if (setRedact) setRedact.addEventListener('change', function () { applyRedact(setRedact.checked); });

    // Accessible Remove All My Data dialog
    var resetOpen = document.getElementById('v4-reset-data-btn');
    var resetDlg = document.getElementById('reset-confirm-dialog');
    var resetCancel = document.getElementById('reset-confirm-cancel');
    var resetConfirm = document.getElementById('reset-confirm-yes');
    if (resetOpen && resetDlg) resetOpen.addEventListener('click', function () { if (resetDlg.showModal) resetDlg.showModal(); });
    if (resetCancel && resetDlg) resetCancel.addEventListener('click', function () { resetDlg.close(); });
    if (resetConfirm && resetDlg) {
      resetConfirm.addEventListener('click', function () {
        resetAllData();
        resetDlg.close();
      });
    }

    document.addEventListener('emplostart:vault-changed', function () {
      renderDashboard();
      if (ACTIVE_TOOL) refreshToolWindowBar(ACTIVE_TOOL);
    });
    document.addEventListener('emplostart:navigate', function (ev) {
      var t = ev.detail && ev.detail.target;
      if (t && ROUTE_META[t]) {
        setTimeout(function () { updateRouteChrome(t); if (t === 'profile') renderDashboard(); }, 0);
      } else if (t && t.indexOf('guide:') === 0) {
        setTimeout(function () { updateRouteChrome('resources'); }, 0);
      }
    });

    // v4.4: 12-hook hero, track art, swipeable deck, Finish Profile, Resources thumbnails, 8 Videos
    paintHookHeader(0);
    restartHookRoller();
    var artQuiz = document.getElementById('v4-track-art-quiz');
    if (artQuiz) { artQuiz.textContent = ''; artQuiz.appendChild(makeFlatIcon('spark', 30)); }
    var artQuick = document.getElementById('v4-track-art-quick');
    if (artQuick) { artQuick.textContent = ''; artQuick.appendChild(makeFlatIcon('bolt', 30)); }

    var startSwipeBtn = document.getElementById('v4-start-swipe-btn');
    if (startSwipeBtn) {
      startSwipeBtn.addEventListener('click', function () {
        swipeIndex = 0;
        showOnboardStage('swipe');
        paintSwipeCard();
      });
    }
    var quickSkipBtn = document.getElementById('v4-quick-skip-btn');
    var whoDrop = document.getElementById('v4-who-dropdown');
    if (quickSkipBtn) {
      quickSkipBtn.addEventListener('click', function () {
        swipePersona = (whoDrop && whoDrop.value) || 'stuck_employee';
        showOnboardStage('finish');
      });
    }
    var swipeBack = document.getElementById('v4-swipe-back-btn');
    if (swipeBack) swipeBack.addEventListener('click', function () { showOnboardStage('tracks'); });
    var swipeSkip = document.getElementById('v4-swipe-skip-btn');
    if (swipeSkip) {
      swipeSkip.addEventListener('click', function () {
        swipePersona = (whoDrop && whoDrop.value) || computeSwipePersona();
        showOnboardStage('finish');
      });
    }
    var swipeLeftBtn = document.getElementById('v4-swipe-left-btn');
    var swipeRightBtn = document.getElementById('v4-swipe-right-btn');
    if (swipeLeftBtn) swipeLeftBtn.addEventListener('click', function () { commitSwipe('left'); });
    if (swipeRightBtn) swipeRightBtn.addEventListener('click', function () { commitSwipe('right'); });

    // Pointer swipe gestures on the questionnaire card
    var swipeCard = document.getElementById('v4-swipe-card');
    if (swipeCard) {
      var dragStartX = null;
      var dragDX = 0;
      swipeCard.addEventListener('pointerdown', function (ev) {
        dragStartX = ev.clientX;
        dragDX = 0;
        swipeCard.setPointerCapture(ev.pointerId);
      });
      swipeCard.addEventListener('pointermove', function (ev) {
        if (dragStartX === null) return;
        dragDX = ev.clientX - dragStartX;
        var deg = Math.max(-14, Math.min(14, dragDX / 14));
        swipeCard.style.transform = 'translateX(' + dragDX + 'px) rotate(' + deg.toFixed(1) + 'deg)';
        swipeCard.classList.toggle('is-tilt-left', dragDX < -36);
        swipeCard.classList.toggle('is-tilt-right', dragDX > 36);
      });
      function endDrag() {
        if (dragStartX === null) return;
        var dx = dragDX;
        dragStartX = null;
        dragDX = 0;
        if (dx <= -75) commitSwipe('left');
        else if (dx >= 75) commitSwipe('right');
        else {
          swipeCard.style.transform = '';
          swipeCard.classList.remove('is-tilt-left', 'is-tilt-right');
        }
      }
      swipeCard.addEventListener('pointerup', endDrag);
      swipeCard.addEventListener('pointercancel', endDrag);
      swipeCard.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowLeft') commitSwipe('left');
        if (ev.key === 'ArrowRight') commitSwipe('right');
      });
    }

    // Finish Profile attachments + Lock In
    var finPhoto = document.getElementById('v4-fin-photo');
    if (finPhoto) {
      finPhoto.addEventListener('change', function () {
        var f = finPhoto.files && finPhoto.files[0];
        if (f) {
          handleAvatarUpload(f);
          root.setTimeout(syncFinishAvatar, 220);
        }
        finPhoto.value = '';
      });
    }
    var finName = document.getElementById('v4-fin-name');
    if (finName) finName.addEventListener('input', syncFinishAvatar);
    var finPersona = document.getElementById('v4-fin-persona');
    if (finPersona) {
      finPersona.addEventListener('change', function () {
        swipePersona = finPersona.value;
        var lbl = document.getElementById('v4-finish-persona-label');
        if (lbl) lbl.textContent = 'Lane: ' + (PERSONA_LABELS[swipePersona] || 'Stuck Employee') + ' · Ready to unlock 6 tools.';
      });
    }
    var finCv = document.getElementById('v4-fin-cv-file');
    if (finCv) {
      finCv.addEventListener('change', function () {
        var file = finCv.files && finCv.files[0];
        if (!file) return;
        var st = document.getElementById('v4-fin-cv-status');
        if (st) st.textContent = 'Reading ' + file.name + '...';
        extractTextFromFile(file).then(function (txt) {
          var meta = readJson(ATTACH_META_KEY, {});
          meta.cvName = file.name;
          writeJson(ATTACH_META_KEY, meta);
          if (txt && root.EmploStartVault && root.EmploStartVault.read) {
            var db = root.EmploStartVault.read();
            db = root.EmploStartVault.setField(db, 'experience_raw', txt.slice(0, 8000), 'cv');
            root.EmploStartVault.write(db);
          }
          if (st) st.textContent = 'Attached: ' + file.name;
        });
      });
    }
    var finPf = document.getElementById('v4-fin-pf-file');
    if (finPf) {
      finPf.addEventListener('change', function () {
        var file = finPf.files && finPf.files[0];
        if (!file) return;
        var meta = readJson(ATTACH_META_KEY, {});
        meta.portfolioName = file.name;
        writeJson(ATTACH_META_KEY, meta);
        var st = document.getElementById('v4-fin-pf-status');
        if (st) st.textContent = 'Attached: ' + file.name;
      });
    }
    var finBack = document.getElementById('v4-fin-back-btn');
    if (finBack) finBack.addEventListener('click', function () { showOnboardStage('tracks'); });
    var lockInBtn = document.getElementById('v4-lock-in-btn');
    if (lockInBtn) lockInBtn.addEventListener('click', lockInProfile);

    // Resources thumbnail tabs & Full-screen PDF/TL;DR dialog
    document.querySelectorAll('[data-v4-res-tab]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var cat = tab.getAttribute('data-v4-res-tab') || 'all';
        document.querySelectorAll('[data-v4-res-tab]').forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        renderResourcesGrid(cat);
      });
    });

    var docDlg = document.getElementById('v4-doc-fullscreen');
    var docClose = document.getElementById('v4-doc-close');
    var docDl = document.getElementById('v4-doc-download');
    var docTldrBtn = document.getElementById('v4-doc-tldr-btn');
    var docTldrBox = document.getElementById('v4-doc-tldr-box');
    if (docClose && docDlg) docClose.addEventListener('click', function () { docDlg.close(); });
    if (docDl) docDl.addEventListener('click', downloadActiveDoc);
    if (docTldrBtn && docTldrBox) {
      docTldrBtn.addEventListener('click', function () {
        var open = docTldrBox.hidden;
        docTldrBox.hidden = !open;
        docTldrBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    // v4.5: 3D Flip Business Card (tap/click, horizontal swipe, Enter/Space)
    var card3d = document.getElementById('v4-profile-card-3d');
    if (card3d) {
      var cardStartX = null;
      var cardSwiped = false;
      function toggleCardFlip(forceVal) {
        var next = typeof forceVal === 'boolean' ? forceVal : !card3d.classList.contains('is-flipped');
        card3d.classList.toggle('is-flipped', next);
        card3d.setAttribute('aria-pressed', next ? 'true' : 'false');
      }
      card3d.addEventListener('pointerdown', function (ev) {
        if (ev.target && ev.target.closest('a, button, label, input')) return;
        cardStartX = ev.clientX;
        cardSwiped = false;
      });
      card3d.addEventListener('pointerup', function (ev) {
        if (cardStartX === null) return;
        var dx = ev.clientX - cardStartX;
        cardStartX = null;
        if (Math.abs(dx) >= 45) {
          cardSwiped = true;
          toggleCardFlip();
        }
      });
      card3d.addEventListener('pointercancel', function () { cardStartX = null; });
      card3d.addEventListener('click', function (ev) {
        if (cardSwiped) { cardSwiped = false; return; }
        if (ev.target && ev.target.closest('a, button, label, input')) return;
        toggleCardFlip();
      });
      card3d.addEventListener('keydown', function (ev) {
        if (ev.target && ev.target.closest('a, button, label, input')) return;
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          toggleCardFlip();
        }
      });
    }

    // v4.5: Scroll / Swipe-Up / Click to Expand Default-0 Graphs Details
    var graphsSec = document.getElementById('v4-graphs-section');
    var graphsCue = document.getElementById('v4-graphs-cue');
    if (graphsSec) {
      var manualGraphLock = false;
      function setGraphsExpanded(open) {
        graphsSec.classList.toggle('is-expanded', Boolean(open));
        graphsSec.querySelectorAll('.v4-chart-details').forEach(function (el) {
          el.setAttribute('aria-hidden', open ? 'false' : 'true');
        });
        if (graphsCue) {
          graphsCue.textContent = open
            ? 'Full graph details open · Scroll up or swipe down to compact'
            : 'Scroll or swipe up to expand all graph details';
        }
      }
      setGraphsExpanded(false);

      var graphStartY = null;
      graphsSec.addEventListener('pointerdown', function (ev) {
        if (ev.target && ev.target.closest('button, a')) return;
        graphStartY = ev.clientY;
      });
      graphsSec.addEventListener('pointerup', function (ev) {
        if (graphStartY === null) return;
        var dy = ev.clientY - graphStartY;
        graphStartY = null;
        if (dy <= -40) {
          manualGraphLock = true;
          setGraphsExpanded(true);
        } else if (dy >= 48) {
          manualGraphLock = false;
          setGraphsExpanded(false);
        }
      });
      graphsSec.addEventListener('pointercancel', function () { graphStartY = null; });

      graphsSec.querySelectorAll('.v4-chart-card').forEach(function (card) {
        card.addEventListener('click', function (ev) {
          if (ev.target && ev.target.closest('button, a')) return;
          var next = !graphsSec.classList.contains('is-expanded');
          manualGraphLock = next;
          setGraphsExpanded(next);
        });
        card.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            var next = !graphsSec.classList.contains('is-expanded');
            manualGraphLock = next;
            setGraphsExpanded(next);
          }
        });
      });

      root.addEventListener('scroll', function () {
        var profView = document.getElementById('view-profile');
        if (!profView || profView.hidden) return;
        var y = root.scrollY || document.documentElement.scrollTop || 0;
        if (y >= 72) {
          setGraphsExpanded(true);
        } else if (y <= 12 && !manualGraphLock) {
          setGraphsExpanded(false);
        }
      }, { passive: true });
    }

    syncThemeUI();
    syncModeUI();
    syncToolLockUI();
    checkServerHealth();
    renderDashboard();
    renderResourcesGrid('all');
    renderVideosGrid();

    var initial = isProfileReady() ? 'profile' : 'survey';
    if (root.EmploStartShell && typeof root.EmploStartShell.switchToView === 'function') {
      root.EmploStartShell.switchToView(initial);
    }
    updateRouteChrome(initial);

    var themeSelect = document.getElementById('settings-theme-select');
    if (themeSelect) {
      themeSelect.addEventListener('change', function () { syncThemeUI(themeSelect.value); renderDashboard(); });
    }
  }

  root.EmploStartBotV4 = {
    init: init,
    go: go,
    sendChat: sendChat,
    runPrompt: runPrompt,
    localAnswer: localAnswer,
    redactPii: redactPii,
    checkServerHealth: checkServerHealth,
    updateRouteChrome: updateRouteChrome,
    refreshOverviewStats: refreshOverviewStats,
    renderDashboard: renderDashboard,
    setTheme: setTheme,
    getInterviewDraft: getInterviewDraft,
    saveInterviewDraft: saveInterviewDraft
  };

  function bindSidebarCollapse() {
    var btn = document.getElementById('v4-sidebar-collapse-btn');
    if (!btn) return;
    function apply(collapsed) {
      document.body.classList.toggle('v4-sidebar-collapsed', collapsed);
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      btn.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
      btn.textContent = collapsed ? '»' : '«';
    }
    var saved = false;
    try { saved = localStorage.getItem('emplostart:v4_sidebar_collapsed') === '1'; } catch (_e) {}
    apply(saved);
    btn.addEventListener('click', function () {
      var next = !document.body.classList.contains('v4-sidebar-collapsed');
      apply(next);
      try { localStorage.setItem('emplostart:v4_sidebar_collapsed', next ? '1' : '0'); } catch (_e) {}
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(); bindSidebarCollapse(); });
    } else {
      init();
      bindSidebarCollapse();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

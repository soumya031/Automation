// ═══════════════════════════════════════════════════════════════════
//  WELLFOUND AUTO APPLY BOT — CONFIG
//  Edit this file only. No other file needs to be changed.
// ═══════════════════════════════════════════════════════════════════

export const PROFILE = {
  // ── Personal info ────────────────────────────────────────────────
  fullName:          'Your Full Name',
  email:             'you@example.com',
  phone:             '+91-9000000000',
  linkedIn:          'https://linkedin.com/in/soumyadip-saha-/',  // leave '' to skip
  github:            'https://github.com/Soumya031',
  portfolio:         'https://yourportfolio.dev',   // leave '' to skip

  // ── Experience ───────────────────────────────────────────────────
  yearsOfExperience: '1',
  currentRole:       'Software Engineer',
  skills:            'Python, TypeScript, React, Node.js, FastAPI, LLMs, Docker',
  expectedSalary:    '7-18 LPA',
  noticePeriod:      'Immediate',                   // 'Immediate' | '2 weeks' | '1 month'

  // ── Cover note — {company} is replaced with the actual company name
  coverNote: `I'm excited to apply to {company}. I'm a full-stack engineer with a strong focus on AI/ML systems, experienced in building LLM-powered products end-to-end. I would love to contribute to your team.`,
};

export const FILTERS = {
  // Bot applies if the job title contains ANY of these (case-insensitive)
  roles: [
    'sde i', 'sde-i', 'sde 1',
    'ai full stack', 'ai fullstack', 'full stack ai',
    'ai engineer', 'artificial intelligence engineer',
    'ml engineer', 'machine learning engineer',
    'software engineer',
  ],

  // Bot applies if location matches ANY of these (or is blank/remote)
  locations: [
    'remote', 'india', 'bengaluru', 'bangalore', 'mumbai',
    'delhi', 'hyderabad', 'pune', 'gurugram', 'noida', 'anywhere',
  ],

  // Bot applies if job type contains ANY of these
  jobTypes: [
    'full-time', 'full time', 'internship', 'ppo',
  ],
};

export const SETTINGS = {
  // How many jobs to apply to per run (safety cap)
  maxApplications: 50,

  // Milliseconds to wait between actions (increase if bot moves too fast)
  actionDelay:  1500,

  // Milliseconds to wait between each job card
  jobDelay:     3000,

  // Show a real browser window while running (false = headless/invisible)
  headless: false,

  // Where session cookies are saved (keeps you logged in between runs)
  sessionFile: './session.json',

  // Where the applied-jobs log is saved
  logFile: './applied-jobs.json',

  // Wellfound search URL — bot starts here
  startURL: 'https://wellfound.com/jobs',
};

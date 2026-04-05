// ─────────────────────────────────────────────────────────────────
//  bot.js  —  Main auto-apply bot
//  Run with:  npm start
// ─────────────────────────────────────────────────────────────────
import { chromium } from 'playwright';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { PROFILE, FILTERS, SETTINGS } from '../config.js';

// ── Colour helpers (no chalk dependency needed for basic output) ──
const c = {
  reset:  '\x1b[0m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  blue:   '\x1b[34m',
  cyan:   '\x1b[36m',
  dim:    '\x1b[2m',
  bold:   '\x1b[1m',
};
const log = (symbol, color, msg) =>
  console.log(`${color}${symbol}${c.reset}  ${msg}`);

// ── Load applied-jobs log ─────────────────────────────────────────
let appliedLog = [];
if (existsSync(SETTINGS.logFile)) {
  try { appliedLog = JSON.parse(readFileSync(SETTINGS.logFile, 'utf8')); } catch {}
}
const appliedKeys = new Set(appliedLog.map(j => j.key));

function saveLog() {
  writeFileSync(SETTINGS.logFile, JSON.stringify(appliedLog, null, 2));
}

// ── Matching helpers ──────────────────────────────────────────────
const matchesRole = title =>
  FILTERS.roles.some(r => title.toLowerCase().includes(r.toLowerCase()));

const matchesLocation = loc => {
  if (!loc) return true;
  return FILTERS.locations.some(l => loc.toLowerCase().includes(l.toLowerCase()));
};

// ── Fill a text input reactively ──────────────────────────────────
async function fillField(page, selector, value) {
  if (!value) return;
  try {
    const el = await page.$(selector);
    if (!el) return;
    await el.scrollIntoViewIfNeeded();
    await el.click({ clickCount: 3 });
    await el.type(value, { delay: 40 });
  } catch {}
}

// ── Auto-fill application modal ───────────────────────────────────
async function fillModal(page, companyName) {
  const note = PROFILE.coverNote.replace(/{company}/gi, companyName || 'your company');

  const fieldMap = [
    ['input[name="name"], input[placeholder*="name" i]',         PROFILE.fullName],
    ['input[type="email"], input[name="email"]',                  PROFILE.email],
    ['input[type="tel"], input[placeholder*="phone" i]',          PROFILE.phone],
    ['input[placeholder*="linkedin" i], input[name*="linkedin"]', PROFILE.linkedIn],
    ['input[placeholder*="github" i], input[name*="github"]',     PROFILE.github],
    ['input[placeholder*="portfolio" i]',                         PROFILE.portfolio],
    ['input[placeholder*="salary" i]',                            PROFILE.expectedSalary],
    ['input[placeholder*="year" i][placeholder*="exp" i]',        PROFILE.yearsOfExperience],
    ['textarea[placeholder*="cover" i], textarea[placeholder*="why" i], textarea[placeholder*="message" i]', note],
    ['textarea[placeholder*="skill" i]',                          PROFILE.skills],
  ];

  for (const [sel, val] of fieldMap) {
    if (!val) continue;
    for (const s of sel.split(', ')) {
      await fillField(page, s.trim(), val);
    }
    await page.waitForTimeout(150);
  }
}

// ── Apply to one job card ─────────────────────────────────────────
async function applyToJob(page, card) {
  try {
    const title   = await card.$eval('[class*="title"], h2, a[href*="/jobs/"]',   el => el.textContent.trim()).catch(() => '');
    const company = await card.$eval('[class*="company"], [class*="startup"], h3', el => el.textContent.trim()).catch(() => '');
    const location= await card.$eval('[class*="location"]',                        el => el.textContent.trim()).catch(() => '');

    const jobKey = `${title}||${company}`;

    if (appliedKeys.has(jobKey)) {
      log('⏭', c.dim, `Already applied: ${title} @ ${company}`);
      return 'skipped';
    }
    if (!matchesRole(title)) {
      log('⏭', c.dim, `Role mismatch: ${title}`);
      return 'skipped';
    }
    if (!matchesLocation(location)) {
      log('⏭', c.dim, `Location mismatch: ${title} — ${location}`);
      return 'skipped';
    }

    const applyBtn = await card.$('button[class*="apply" i], a[class*="apply" i], [aria-label*="apply" i]');
    if (!applyBtn) {
      log('⚠', c.yellow, `No apply button: ${title}`);
      return 'error';
    }

    log('🚀', c.blue, `Applying: ${c.bold}${title}${c.reset} @ ${company} | ${location}`);
    await applyBtn.scrollIntoViewIfNeeded();
    await applyBtn.click();
    await page.waitForTimeout(SETTINGS.actionDelay);

    // Auto-fill modal if one appeared
    const modal = await page.$('[role="dialog"], [class*="modal"]');
    if (modal) {
      await fillModal(page, company);
      await page.waitForTimeout(500);

      // Try to submit
      const submitBtn = await page.$('[role="dialog"] button[type="submit"], [role="dialog"] button[class*="primary"]');
      if (submitBtn) {
        await submitBtn.click();
        await page.waitForTimeout(SETTINGS.actionDelay);
      }

      // Close any remaining overlay
      const closeBtn = await page.$('[aria-label="Close"], button[class*="close" i]');
      if (closeBtn) await closeBtn.click().catch(() => {});
    }

    // Record success
    appliedLog.push({
      key: jobKey, title, company, location,
      appliedAt: new Date().toISOString(),
    });
    appliedKeys.add(jobKey);
    saveLog();

    log('✅', c.green, `Applied: ${title} @ ${company}`);
    return 'applied';

  } catch (err) {
    log('❌', c.red, `Error: ${err.message}`);
    return 'error';
  }
}

// ── Main ──────────────────────────────────────────────────────────
async function main() {
  console.log(`\n${c.bold}${c.cyan}⚡  WELLFOUND AUTO APPLY BOT${c.reset}\n`);

  if (!existsSync(SETTINGS.sessionFile)) {
    console.log(`${c.red}❌  No session found. Run this first:${c.reset}\n`);
    console.log(`    npm run login\n`);
    process.exit(1);
  }

  // Load saved session
  const { cookies, storage } = JSON.parse(readFileSync(SETTINGS.sessionFile, 'utf8'));

  const browser = await chromium.launch({ headless: SETTINGS.headless });
  const context = await browser.newContext();
  await context.addCookies(cookies);
  const page = await context.newPage();

  // Restore localStorage
  await page.goto('https://wellfound.com');
  await page.evaluate(s => {
    const data = JSON.parse(s);
    for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
  }, storage).catch(() => {});

  log('🌐', c.cyan, `Navigating to ${SETTINGS.startURL}`);
  await page.goto(SETTINGS.startURL, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  let applied = 0, skipped = 0, errors = 0;

  // Scroll and collect all job cards
  log('📋', c.cyan, 'Scanning job listings...');
  await autoScroll(page);

  const cards = await page.$$('[data-test="JobListing"], [class*="JobCard"], [class*="job-card"], [class*="jobCard"]');
  log('📋', c.cyan, `Found ${cards.length} job listings`);

  if (!cards.length) {
    log('⚠', c.yellow, 'No job cards found. Make sure you are on the Jobs page and logged in.');
    await browser.close();
    return;
  }

  for (const card of cards) {
    if (applied >= SETTINGS.maxApplications) {
      log('🎯', c.yellow, `Reached max applications limit (${SETTINGS.maxApplications})`);
      break;
    }
    const result = await applyToJob(page, card);
    if (result === 'applied') applied++;
    else if (result === 'skipped') skipped++;
    else errors++;
    await page.waitForTimeout(SETTINGS.jobDelay);
  }

  console.log(`\n${'─'.repeat(50)}`);
  console.log(`${c.bold}Run complete${c.reset}`);
  console.log(`  ${c.green}✅ Applied : ${applied}${c.reset}`);
  console.log(`  ${c.yellow}⏭  Skipped : ${skipped}${c.reset}`);
  console.log(`  ${c.red}❌ Errors  : ${errors}${c.reset}`);
  console.log(`  📄 Log saved to: ${SETTINGS.logFile}`);
  console.log(`${'─'.repeat(50)}\n`);

  await browser.close();
}

async function autoScroll(page) {
  await page.evaluate(async () => {
    await new Promise(resolve => {
      let total = 0;
      const dist = 600;
      const timer = setInterval(() => {
        window.scrollBy(0, dist);
        total += dist;
        if (total >= document.body.scrollHeight - window.innerHeight) {
          clearInterval(timer);
          resolve();
        }
      }, 400);
    });
  });
  await page.waitForTimeout(1500);
}

main().catch(err => {
  log('❌', c.red, `Fatal error: ${err.message}`);
  process.exit(1);
});

// ─────────────────────────────────────────────────────────────────
//  login.js  —  Run once: npm run login
//  Opens a browser, lets you log in manually, then saves the session
//  so the bot stays logged in on future runs.
// ─────────────────────────────────────────────────────────────────
import { chromium } from 'playwright';
import { writeFileSync, existsSync } from 'fs';
import { SETTINGS } from '../config.js';

console.log('\n🔐  WELLFOUND LOGIN\n');
console.log('A browser window will open. Log in to your Wellfound account.');
console.log('Once you see your dashboard, come back here and press Enter.\n');

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext();
const page    = await context.newPage();

await page.goto('https://wellfound.com/login');

// Wait for user to log in manually
process.stdout.write('Waiting... (press Enter after you are logged in): ');
await new Promise(resolve => process.stdin.once('data', resolve));

// Save session cookies
const cookies = await context.cookies();
const storage = await page.evaluate(() => JSON.stringify(localStorage));

writeFileSync(SETTINGS.sessionFile, JSON.stringify({ cookies, storage }, null, 2));
console.log(`\n✅  Session saved to ${SETTINGS.sessionFile}`);
console.log('You can now run the bot with:  npm start\n');

await browser.close();
process.exit(0);

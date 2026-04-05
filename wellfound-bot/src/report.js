// ─────────────────────────────────────────────────────────────────
//  report.js  —  Shows a summary of all jobs applied to
//  Run with:  npm run report
// ─────────────────────────────────────────────────────────────────
import { existsSync, readFileSync } from 'fs';
import { SETTINGS } from '../config.js';

const c = { reset:'\x1b[0m', green:'\x1b[32m', cyan:'\x1b[36m', bold:'\x1b[1m', dim:'\x1b[2m' };

if (!existsSync(SETTINGS.logFile)) {
  console.log('\nNo applications logged yet. Run  npm start  first.\n');
  process.exit(0);
}

const log = JSON.parse(readFileSync(SETTINGS.logFile, 'utf8'));

console.log(`\n${c.bold}${c.cyan}📄  APPLICATION REPORT${c.reset}`);
console.log(`${'─'.repeat(70)}`);
console.log(`${'#'.padEnd(4)} ${'Role'.padEnd(35)} ${'Company'.padEnd(20)} ${'Applied At'}`);
console.log(`${'─'.repeat(70)}`);

log.forEach((j, i) => {
  const date = new Date(j.appliedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
  console.log(
    `${c.dim}${String(i + 1).padEnd(4)}${c.reset}` +
    `${c.green}${j.title.slice(0, 34).padEnd(35)}${c.reset}` +
    `${j.company.slice(0, 19).padEnd(20)}` +
    `${c.dim}${date}${c.reset}`
  );
});

console.log(`${'─'.repeat(70)}`);
console.log(`${c.bold}Total: ${log.length} applications${c.reset}\n`);

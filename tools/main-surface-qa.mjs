import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { runMainInteractionQa } from './main-interaction-qa.mjs';

const sourceChecks = [
  ['command/index.html', fs.existsSync('command/index.html')],
  ['command/admin/index.html', fs.existsSync('command/admin/index.html')],
  ['command/admin/admin.js', fs.existsSync('command/admin/admin.js')],
  ['api/admin.js', fs.existsSync('api/admin.js')],
  ['Suno/index.html', fs.existsSync('Suno/index.html')],
  ['suno/index.html model hub', fs.existsSync('suno/index.html')],
  ['suno/v6/index.html', fs.existsSync('suno/v6/index.html')],
  ['suno/v6.1/index.html', fs.existsSync('suno/v6.1/index.html')],
  ['suno/v6.1/prompt lab', fs.existsSync('suno/v6.1/create/prompt-lab.html')],
  ['QA server does not redirect lowercase Suno hub to legacy route', !fs.readFileSync('tools/qa-server.mjs', 'utf8').includes("['/suno', '/Suno/home/']")],
  ['Suno build targets versioned V6 folder', fs.existsSync('suno-build.mjs') && fs.readFileSync('suno-build.mjs', 'utf8').includes("path.join(ROOT,'suno','v6')")],
  ['vercel.json', fs.existsSync('vercel.json')],
  ['vercel.json /Suno redirect contract', fs.existsSync('vercel.json') && fs.readFileSync('vercel.json', 'utf8').includes('"/Suno"')],
  ['vercel.json /Suno/Suno_Guide redirect contract', fs.existsSync('vercel.json') && fs.readFileSync('vercel.json', 'utf8').includes('/Suno/Suno_Guide')],
  ['vercel.json lowercase Suno catch-all removed', fs.existsSync('vercel.json') && !fs.readFileSync('vercel.json', 'utf8').includes('"/suno/:path*"')],
  ['vercel.json /command/admin rewrite contract', fs.existsSync('vercel.json') && fs.readFileSync('vercel.json', 'utf8').includes('/command/admin')]
];
for (const [name, pass] of sourceChecks) console.log(`${pass ? 'PASS' : 'FAIL'} | SOURCE | ${name}`);
let adminApiSyntax = true;
try { execFileSync(process.execPath, ['--check', 'api/admin.js'], { stdio: 'pipe' }); }
catch (error) { adminApiSyntax = false; console.error(`FAIL | SOURCE | api/admin.js syntax | ${String(error.stderr || error.message)}`); }
console.log(`${adminApiSyntax ? 'PASS' : 'FAIL'} | SOURCE | api/admin.js syntax`);
if (sourceChecks.some(([, pass]) => !pass) || !adminApiSyntax) process.exit(1);

const baseUrl = (process.env.QA_BASE_URL || 'http://127.0.0.1:4173').replace(/\/$/, '');
const baseOrigin = new URL(baseUrl).origin;
const routes = [
  { name: 'MAIN', path: '/' },
  { name: 'COMMAND', path: '/command/' },
  { name: 'ADMIN', path: '/command/admin/' },
  { name: 'SUNO', path: '/Suno/' },
  { name: 'SUNO CREATE', path: '/Suno/create/' },
  { name: 'SUNO CONTROL', path: '/Suno/control/' },
  { name: 'SUNO PRODUCE', path: '/Suno/produce/' },
  { name: 'SUNO FIX/TEST', path: '/Suno/fix-test/' },
  { name: 'SUNO RESEARCH', path: '/Suno/research/' },
  { name: 'SUNO MASTER', path: '/Suno/master/' },
  { name: 'SUNO AUDIO FIX', path: '/Suno/audio_fix_v6/' },
  { name: 'SUNO HUB', path: '/suno/' },
  { name: 'SUNO V6', path: '/suno/v6/' },
  { name: 'SUNO V6 CREATE', path: '/suno/v6/create/' },
  { name: 'SUNO V6.1', path: '/suno/v6.1/' },
  { name: 'SUNO V6.1 CREATE', path: '/suno/v6.1/create/' },
  { name: 'SUNO V6.1 PROMPT LAB', path: '/suno/v6.1/create/prompt-lab.html' },
  { name: 'SUNO V6.1 VOCALS', path: '/suno/v6.1/create/vocal-engineering.html' },
  { name: 'SUNO V6.1 CONTROL', path: '/suno/v6.1/control/' },
  { name: 'SUNO V6.1 PRODUCE', path: '/suno/v6.1/produce/' },
  { name: 'SUNO V6.1 FIX TEST', path: '/suno/v6.1/fix-test/' },
  { name: 'SUNO V6.1 RESEARCH', path: '/suno/v6.1/research/' },
  { name: 'SUNO V6.1 EXPERIMENTS', path: '/suno/v6.1/research/controlled-experimentation.html' },
  { name: 'SUNO V6.1 MASTER', path: '/suno/v6.1/master/' },
];

const ignoredLocalRequests = new Set(['/favicon.ico']);
const browser = await chromium.launch({ headless: true });
const results = [];
let mainInteraction = { pass: false, results: [] };
try {
  for (const route of routes) {
    const page = await browser.newPage();
    const errors = [];
    const failures = [];
    const httpErrors = [];
    const backendSurface = route.name === 'COMMAND' || route.name === 'ADMIN';
    page.on('console', msg => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      if (backendSurface && /Failed to load resource: the server responded with a status of 404 \(Not Found\)/i.test(text)) return;
      if (!/Failed to load resource:.*404/i.test(text)) errors.push(`console: ${text}`);
    });
    page.on('response', response => {
      const url = new URL(response.url());
      if (url.origin === baseOrigin && response.status() >= 400 && !ignoredLocalRequests.has(url.pathname)) httpErrors.push(`${url.pathname} -> HTTP ${response.status()}`);
    });
    page.on('pageerror', err => errors.push(`pageerror: ${err.message}`));
    page.on('requestfailed', req => {
      const url = new URL(req.url());
      if (url.origin === baseOrigin && !ignoredLocalRequests.has(url.pathname) && !((route.name === 'COMMAND' || route.name === 'ADMIN') && url.pathname === '/api/admin')) {
        failures.push(`${req.url()} -> ${req.failure()?.errorText || 'failed'}`);
      }
    });

    let status = 0;
    let bodyLength = 0;
    let failure = null;
    try {
      const response = await page.goto(`${baseUrl}${route.path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      status = response?.status() ?? 0;
      await page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(350);
      bodyLength = (await page.locator('body').innerText()).replace(/\s+/g, ' ').trim().length;
      if (status >= 400 || status === 0) failure = `HTTP ${status}`;
      else if (bodyLength < 30) failure = `body too small (${bodyLength} chars)`;
      else if (errors.length) failure = errors[0];
      else if (failures.length) failure = failures[0];
      else if (httpErrors.length) failure = httpErrors[0];
    } catch (error) {
      failure = error.message;
    }

    results.push({ ...route, pass: !failure, status, bodyLength, errors, failures, httpErrors, failure });
    await page.close();
  }
  // Main-site interactions (drawer above header, single background video, catalog flows) at 1440 and 390.
  mainInteraction = await runMainInteractionQa(browser, baseUrl);
} finally {
  await browser.close();
}

for (const result of results) {
  console.log(`${result.pass ? 'PASS' : 'FAIL'} | ${result.name} | ${result.path} | HTTP ${result.status} | body ${result.bodyLength}`);
  if (result.failure) console.log(`  ${result.failure}`);
}

const grouped = {
  MAIN: (results.find(r => r.name === 'MAIN')?.pass ?? false) && mainInteraction.pass,
  COMMAND: results.find(r => r.name === 'COMMAND')?.pass ?? false,
  ADMIN: results.find(r => r.name === 'ADMIN')?.pass ?? false,
  SUNO: results.filter(r => r.name.startsWith('SUNO')).every(r => r.pass)
};

console.log(`QA_MAIN_INTERACTION=${mainInteraction.pass ? 'PASS' : 'FAIL'}`);
console.log(`QA_MAIN=${grouped.MAIN ? 'PASS' : 'FAIL'}`);
console.log(`QA_COMMAND=${grouped.COMMAND ? 'PASS' : 'FAIL'}`);
console.log(`QA_ADMIN=${grouped.ADMIN ? 'PASS' : 'FAIL'}`);
console.log(`QA_SUNO=${grouped.SUNO ? 'PASS' : 'FAIL'}`);
console.log(`QA_OVERALL=${Object.values(grouped).every(Boolean) ? 'PASS' : 'FAIL'}`);

process.exit(Object.values(grouped).every(Boolean) ? 0 : 1);

const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
exports.launch = async (opts = {}) => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 412, height: 860 }, deviceScaleFactor: opts.dpr || 2, isMobile: opts.mobile !== false, hasTouch: opts.mobile !== false, locale: opts.locale || 'en-US', timezoneId: 'Asia/Kolkata', colorScheme: opts.scheme || 'dark' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  const url = 'file://' + path.join(__dirname, '..', 'out', opts.file || 'debug.html');
  return { browser, ctx, page, errors, url, shot: (n) => page.screenshot({ path: path.join(__dirname, '..', 'shots', n + '.png') }) };
};

const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2 });
  await p.setContent('<h1 id=x>ok</h1><script>document.title=String(window.isSecureContext)+"|"+(typeof crypto.subtle)</script>');
  console.log('title(secure|subtle)=', await p.title(), 'text=', await p.textContent('#x'));
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });

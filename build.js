// Assembles src/ into out/index.html and a Node-testable bundle of the pure parts.
const fs = require('fs'), path = require('path');
const S = f => path.join(__dirname, 'src', f);
const read = f => fs.existsSync(S(f)) ? fs.readFileSync(S(f), 'utf8') : '';
const jsParts = fs.readdirSync(S('js')).filter(f => f.endsWith('.js')).sort();
const pure = jsParts.filter(f => /^0[0-4][a-z]?-/.test(f));
const mode = process.argv[2] || 'all';
if (mode === 'test' || mode === 'all') {
  const code = pure.map(f => `/* --- ${f} --- */\n` + read('js/' + f)).join('\n');
  const names = ['Calc','Safe','SayIt','Care','Lab','Quest','Together','MOODS','LumiData','LumiGuides','Body','MEAS','MEAS_K','cleanMeas','cleanWPlan','rng','cleanSettings','fmtDH','circMedian','hmMin','Rd','SLOT_ID','SLOT_L','slotOf','PLAN_LEN','DEF_TIMES','BP_CTX','cleanPlan','hm12','STAGE_MODES','Health','Preg','Meds','STAGES','MODES','CONDS','FREQ','FQ','COND','STAGE','EVTYPES','cleanMed','cleanVit','cleanLab','cleanAppt','APP','DAY','isoOf','dnOf','validISO','localToday','wdOf','monthStart','addMonths','daysInMonth','clamp','mean','median','sdev','esc','ALC','CAF','TOB','alcG','XKEYS','VITS','VITK','cleanDay','cleanProfile','cleanSettings','Crypt','Engine','GOALS','trackFor','SYMPTOMS','cToF','fToC','fmt','fShort','plural','rel','Lumi','LUMI_KB','LUMI_SRC','LUMI_GATE','LUMI_REV','dLab','MON3','Scan','M3D','SCN','FIG','LANG_INFO','I18N','COUNTRY_INFO','LOCAL_HELP','Locale','PACK_FORMAT','PACKS','GUIDES','GUIDE_SRC','GUIDE_CATS','srcOf','searchGuides','todaysGuide','guideById','guideText']
    .concat(fs.existsSync(S('js/03-io.js')) ? ['IO'] : []).concat(fs.existsSync(S('js/04-store.js')) ? ['Store','uid','deep','validISO','okId'] : []);
  fs.writeFileSync(path.join(__dirname, 'test', 'bundle.js'), `module.exports=(function(){\n'use strict';\n${code}\nreturn {${names.join(',')}};\n})();\n`);
  console.log('test bundle:', pure.join(', '));
}
if (mode === 'all' || mode === 'html') {
  if (!fs.existsSync(S('head.html'))) { console.log('no head.html yet'); process.exit(0); }
  const cssDir = path.join(__dirname, 'src', 'css');
  const css = fs.existsSync(cssDir) ? fs.readdirSync(cssDir).filter(f => f.endsWith('.css')).sort().map(f => fs.readFileSync(path.join(cssDir, f), 'utf8')).join('\n') : read('style.css');
  const js = jsParts.map(f => `/* ===== ${f} ===== */\n` + read('js/' + f)).join('\n');
  const dbg = process.env.LC_DEBUG ? '\nwindow.__LC={Store,Engine,IO,Crypt,Sheet,UI,A,C,INP,Views,STEP,render,scheduleRender,openDay,toast,dialog,OB,RG,Lock,APP,M3V,M3D,SCN,I18N,Locale,LANG_INFO,COUNTRY_INFO,Care,Lab,Quest,Together,Health,Lumi,LAB,VISIT,clRun,carePlan,careCtx};' : '';
  let html = read('head.html').replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => `(function(){\n'use strict';\n${js}${dbg}\n})();`);
  fs.writeFileSync(path.join(__dirname, 'out', process.env.LC_DEBUG ? 'debug.html' : 'index.html'), html);
  console.log('index.html:', (html.length / 1024).toFixed(0) + ' KB,', html.split('\n').length, 'lines');
  if (!process.env.LC_DEBUG && fs.existsSync(S('sw.js'))) fs.copyFileSync(S('sw.js'), path.join(__dirname, 'out', 'sw.js'));
}

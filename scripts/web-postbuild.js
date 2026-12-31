// Some hosts (e.g. Cloudflare Pages) skip any folder named "node_modules" when uploading.
// Expo puts web assets such as the SQLite .wasm file under assets/node_modules, so move them and fix the links.
const fs = require('fs');
const path = require('path');

const out = process.argv[2] || 'dist';
const from = path.join(out, 'assets', 'node_modules');
const to = path.join(out, 'assets', 'nm');
if (fs.existsSync(from)) {
  fs.renameSync(from, to);
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
  let n = 0;
  for (const f of walk(out)) {
    if (!/\.(js|html|json|css)$/.test(f)) continue;
    const s = fs.readFileSync(f, 'utf8');
    if (s.includes('assets/node_modules/')) { fs.writeFileSync(f, s.split('assets/node_modules/').join('assets/nm/')); n++; }
  }
  console.log(`web-postbuild: moved assets/node_modules -> assets/nm, updated ${n} files`);
}

// After an update, a phone can be left with a wrong copy of a page file (the host answers a missing file with
// index.html), which shows as a blank page. This fetches fresh copies and reloads, at most once a minute.
const recover = `(function(){var busy=false;function fix(){if(busy)return;var k='fc-page-reload',t=0;try{t=+sessionStorage.getItem(k)||0;if(Date.now()-t<60000)return;sessionStorage.setItem(k,String(Date.now()));}catch(e){return;}busy=true;var s=[].map.call(document.scripts,function(x){return x.src;}).filter(function(u){return u.indexOf('/_expo/static/')>0;});Promise.all(s.map(function(u){return fetch(u,{cache:'reload'}).catch(function(){});})).then(function(){location.reload();});}window.addEventListener('error',function(e){var el=e.target;if(el&&el.tagName==='SCRIPT'&&String(el.src).indexOf('/_expo/static/')>0)return fix();if(/token '?<|got '<'|Requiring unknown module/.test(String(e.message)))fix();},true);})();`;
// The website isn't numbered like the Android app, so it shows the day and commit it was built from.
let build = '';
try { build = require('child_process').execSync('git log -1 --abbrev=7 --format="%cs %h"', { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* built without git: the page just says "website" */ }
if (!/^[\d-]+ [\da-f]+$/.test(build)) build = '';
// A fingerprint of the app's own files, so an open page can tell when a newer version is out. Automatic gift-code
// updates, tests and notes are left out: they are no reason to ask anyone to reload.
let app = '';
try {
  const files = require('child_process').execSync("git ls-files -s -- app src assets public app.json package-lock.json ':!src/data/seed/autoCodes.json' ':!src/data/seed/autoCodesMeta.json'", { cwd: path.join(__dirname, '..'), stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
  if (files.length) app = require('crypto').createHash('sha256').update(files).digest('hex').slice(0, 12);
} catch { /* built without git: the page never asks for a reload */ }
const page = path.join(out, 'index.html');
const html = fs.readFileSync(page, 'utf8');
if (!html.includes('<head>')) throw new Error('web-postbuild: no <head> in index.html');
fs.writeFileSync(page, html.replace('<head>', () => `<head>\n    <script>window.__fcBuild=${JSON.stringify(build)};window.__fcApp=${JSON.stringify(app)};${recover}</script>`));
console.log('web-postbuild: added page recovery script');

// Static security checks for the app files. Run: npm run security
// Fails if the app could load code from outside, run strings as code, or lost its security policy.
const fs = require('fs'), path = require('path');
const WWW = path.join(__dirname, '..', 'www');
const problems = [];
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(p); } })(WWW);

for (const f of files.filter(f => /\.(js|html)$/.test(f))) {
  const s = fs.readFileSync(f, 'utf8'), rel = path.relative(WWW, f);
  const bad = [
    [/\beval\s*\(/, 'eval()'], [/new\s+Function\s*\(/, 'new Function()'], [/document\.write\s*\(/, 'document.write()'],
    [/setTimeout\s*\(\s*['"`]/, 'setTimeout with a string'], [/setInterval\s*\(\s*['"`]/, 'setInterval with a string'],
    [/\bon[a-z]+\s*=\s*["']/i, 'inline event handler'], [/javascript:/i, 'javascript: URL'],
    [/(src|href)\s*=\s*["']?https?:\/\//i, 'a file loaded from the internet'], [/@import\s+url\(\s*['"]?https?:/i, 'a stylesheet from the internet'],
    [/fetch\s*\(\s*['"`]https?:/, 'a network request to another site'], [/localStorage\.setItem\([^)]*pin['"]?\s*,\s*(?!JSON)/i, 'a PIN stored in plain text'],
  ];
  for (const [re, what] of bad) if (re.test(s)) problems.push(`${rel}: ${what}`);
  if (f.endsWith('.html')) {
    if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(s)) problems.push(`${rel}: inline <script> (code must live in .js files so the policy can forbid inline code)`);
    if (rel === 'index.html') {
      const csp = (s.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/) || [])[1] || '';
      if (!csp) problems.push('index.html: Content-Security-Policy is missing');
      for (const need of ["default-src 'self'", "script-src 'self'", "object-src 'none'", "base-uri 'none'"]) if (!csp.includes(need)) problems.push(`index.html: policy lacks ${need}`);
      if (/script-src[^;]*'unsafe-(inline|eval)'/.test(csp)) problems.push('index.html: policy allows unsafe scripts');
    }
  }
}
// curriculum text must be escaped before it is shown
const app = fs.readFileSync(path.join(WWW, 'app.js'), 'utf8');
if (!/function cleanCurr\(/.test(app)) problems.push('app.js: curriculum validation (cleanCurr) is missing');
if (!/t:T\(cs\.title\)/.test(app)) problems.push('app.js: institution skill titles are not escaped');

if (problems.length) { console.error('Security check failed:\n - ' + problems.join('\n - ')); process.exit(1); }
console.log(`Security check passed (${files.length} files).`);

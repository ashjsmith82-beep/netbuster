import fs from 'fs';
const p = fs.readFileSync('../privacy.html', 'utf8').trim().replace(/\n\s*/g, ' ').replace(/`|\$\{/g, m => '\\' + m);
fs.writeFileSync('league.js', fs.readFileSync('worker.js', 'utf8').replace('__PRIVACY__', () => p));

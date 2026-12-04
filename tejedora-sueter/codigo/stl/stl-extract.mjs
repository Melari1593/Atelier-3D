import {createRequire} from 'node:module';
import fs from 'node:fs';
// TEARDOWN: carpeta donde clonaste teardown e instalaste sus dependencias (npm install)
const require = createRequire(`${process.env.TEARDOWN || '../teardown'}/node_modules/x.js`);
const {chromium} = require('playwright');
const [html, dir] = process.argv.slice(2);
fs.mkdirSync(dir, {recursive: true});
const b = await chromium.launch({executablePath: process.env.CHROMIUM, args: ['--use-angle=swiftshader']});
const p = await b.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto('file://' + html);
await p.waitForFunction(() => window.STL, null, {timeout: 60000}).catch(() => {});
const data = await p.evaluate(() => window.STL || null);
if (!data) { console.log('sin datos', errs); process.exit(1); }
const rows = [];
for (const [k, v] of Object.entries(data)) {
  fs.writeFileSync(`${dir}/${k}.stl`, Buffer.from(v.data, 'base64'));
  rows.push([k, v.count, v.tris, v.size.join(' × ')]);
}
fs.writeFileSync(`${dir}/piezas.json`, JSON.stringify(rows));
console.log(rows.map((r) => r.join(' | ')).join('\n'), errs.length ? errs : '');
await b.close();

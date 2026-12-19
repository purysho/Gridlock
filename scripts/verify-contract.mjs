import fs from 'node:fs';
const must=['Gridlock-Windows-x64-Setup.exe','Gridlock-macOS-arm64.dmg','Gridlock-macOS-x64.dmg','Gridlock-Linux-x64.AppImage','Gridlock-Linux-x64.deb','SHA256SUMS.txt'];
const files=['README.md','electron-builder.yml','src/main.tsx','.github/workflows/desktop-release.yml','tests/domain.test.ts'];
let ok=true;for(const f of files){const txt=fs.readFileSync(f,'utf8');for(const a of must){if(a==='SHA256SUMS.txt'&&f!=='tests/domain.test.ts')continue;if(f==='electron-builder.yml'&&(a.startsWith('Gridlock-macOS')||a.startsWith('Gridlock-Linux')))continue;if(f==='src/main.tsx'&&!txt.includes(a)&&!txt.includes('ARTIFACTS')){console.log(`MISSING ${a} in ${f}`);ok=false}if(f!=='src/main.tsx'&&f!=='electron-builder.yml'&&!txt.includes(a)){console.log(`MISSING ${a} in ${f}`);ok=false}}}
if(!fs.existsSync('tsconfig.json')){console.log('missing tsconfig');ok=false}
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));if(pkg.version!=='1.0.0'){console.log('version mismatch');ok=false}
console.log(ok?'CONTRACT OK':'CONTRACT FAILED');process.exit(ok?0:1);

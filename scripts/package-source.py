import os,zipfile,hashlib,csv,io
ALLOW_DIRS=['.github','docs','electron','marketing','public','scripts','tests','src']
ALLOW_FILES=['index.html','package.json','package-lock.json','vite.config.ts','vitest.config.ts','playwright.config.ts','tsconfig.json','electron-builder.yml','README.md','LICENSE','SECURITY.md','CONTRIBUTING.md','CHANGELOG.md','HANDOFF.md','.gitignore']
EXCLUDE_PARTS=['node_modules','dist','release','test-results','playwright-report','coverage','.git']
out='Gridlock-source.zip'
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
 for d in ALLOW_DIRS:
  for root,dirs,files in os.walk(d):
   dirs[:]=[x for x in dirs if x not in EXCLUDE_PARTS]
   for f in files:
    p=os.path.join(root,f)
    if p.endswith('.zip') or 'wrangler' in p or 'freecode' in p: continue
    z.write(p,p)
 for f in ALLOW_FILES:
  if os.path.exists(f): z.write(f,f)
z=zipfile.ZipFile(out);names=z.namelist()
print('integrity',z.testzip())
def is_forbidden(n):
 parts=n.split('/')
 return any(p in EXCLUDE_PARTS or 'wrangler' in p or 'freecode' in p for p in parts) or n.endswith('.zip')
forbidden=[n for n in names if is_forbidden(n)]
must=['tests/domain.test.ts','tests/e2e.spec.ts','playwright.config.ts','scripts/serve-dist.mjs','scripts/capture-screenshots.mjs','.github/workflows/ci.yml','.github/workflows/pages.yml','.github/workflows/desktop-release.yml','tsconfig.json','package.json','package-lock.json','electron/main.cjs','electron-builder.yml','docs/SHIPPING-PLAYBOOK.md','docs/release.md','README.md','HANDOFF.md','LICENSE','src/main.tsx','public/icons/social-preview.svg']
missing=[m for m in must if m not in names]
print(f'files={len(names)} bytes={os.path.getsize(out)} sha256={hashlib.sha256(open(out,"rb").read()).hexdigest()}')
print('forbidden',forbidden);print('missing',missing)
# README images exist in zip (hard assert — Playbook §7/§9)
readme=z.read('README.md').decode()
import re
readme_missing=[]
for img in re.findall(r'!\[[^\]]*\]\(([^)]+)\)',readme):
 if img.startswith('http'): continue
 if img not in names: readme_missing.append(img);print('README image missing in zip:',img)
print('readme_missing',readme_missing)
assert z.testzip() is None and not forbidden and not missing and not readme_missing
print('ZIP ASSERTIONS PASS')

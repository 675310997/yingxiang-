"""Build a public source snapshot; intentionally exclude credentials and runtime files."""
from pathlib import Path
import subprocess,zipfile,json,re
root=Path(__file__).resolve().parents[1]
tracked=subprocess.check_output(['git','ls-files'],cwd=root,text=True).splitlines()
extra=['LICENSE','README.md','DEVELOPMENT.md','scripts/package-source.py','public/source.html','public/downloads/LICENSE.txt']
paths=sorted(set(tracked+extra))
out=root/'public/downloads/face-aura-source.zip'
count=0
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
 for name in paths:
  p=Path(name)
  if p.parts[0] in ('dist','node_modules','.git','.sites-runtime','.wrangler','.next'):continue
  if name=='docs/face-aura-preview.png':continue
  if name.startswith('public/downloads/') and name!='public/downloads/LICENSE.txt':continue
  if p.name.startswith(('.env','.dev.vars')) and p.name!='.env.example':continue
  full=root/p
  if not full.is_file():continue
  data=full.read_bytes()
  if name=='README.md':data=data.replace(b'./docs/face-aura-preview.png',b'https://raw.githubusercontent.com/675310997/yingxiang-/main/docs/face-aura-preview.png')
  if name=='.openai/hosting.json':data=(json.dumps({'d1':'DB','r2':None},indent=2)+'\n').encode()
  if re.search(rb'\bsk-[A-Za-z0-9]{20,}',data):raise RuntimeError('Possible secret in '+name)
  z.writestr('face-aura/'+name,data);count+=1
print('Public source files:',count)
with zipfile.ZipFile(out) as z:
 assert 'face-aura/LICENSE' in z.namelist()
 assert 'face-aura/app/api/analyze/route.ts' in z.namelist()
 assert 'project_id' not in z.read('face-aura/.openai/hosting.json').decode()
print('Source archive verified; secret pattern check passed.')

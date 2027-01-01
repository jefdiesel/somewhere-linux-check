# mklist.py <folder> <base url> <lgx...>: our public list with these packages put in as the newest (for a test copy only)
import json,sys,tarfile,hashlib,os,shutil
d,base=sys.argv[1:3]; i=json.load(open(d+'/index.json')); r=json.load(open(d+'/logos-repo.json'))
for f in sys.argv[3:]:
    t=tarfile.open(f); m=json.load(t.extractfile('manifest.json')); s=json.load(t.extractfile('manifest.sig')); n=os.path.basename(f)
    p=[x for x in i['packages'] if x['name']==m['name']][0]; v=json.loads(json.dumps(p['versions'][0]))
    assert set(v['manifest'])<=set(m)|{'icon'}, set(v['manifest'])-set(m)
    b=open(f,'rb').read(); v.update(url=f'{base}/{n}',urls=[f'{base}/{n}'],size=len(b),sha256=hashlib.sha256(b).hexdigest(),rootHash=m['hashes']['root'],publisherRef='test',signature=s)
    v['manifest']={k:m.get(k,v['manifest'][k]) for k in v['manifest']}; p['versions'].insert(0,v)
    print(m['name'],[x['manifest']['version'] for x in p['versions']],v['manifest']['dependencies'])
r['indexUrl']=base+'/index-test.json'
json.dump(i,open(d+'/index-test.json','w')); json.dump(r,open(d+'/logos-repo-test.json','w'))

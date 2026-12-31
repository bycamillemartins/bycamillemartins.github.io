from pathlib import Path
import numpy as np,json
s=Path('lirios.py').read_text()
s=s.replace('parts=[]','parts=[]; ids=[]; surfaces=[]; petal_id=0').replace('  parts.append','  ids.extend([petal_id]*len(p))\n  parts.append')
block=s[s.index('    d = u'):s.index('    edge =')]
mesh='''    petal_id=len(surfaces)+1
    def surface(u,v):
'''+''.join('  '+line+'\n' for line in block.splitlines())+'''      return np.moveaxis(P,0,-1).round(2).tolist()
    surfaces.append(surface(np.repeat(np.linspace(0,1,15),7),np.tile(np.linspace(-1,1,7),15)))
'''
s=s.replace('    add(*P, col,',mesh+'    add(*P, col,').replace('*(k%2))\n  for k in range(7):','*(k%2))\n    petal_id=0\n  for k in range(7):')
s=s.replace('p=p[p[:,2].argsort()]','order=p[:,2].argsort(); p=p[order]')
exec(s.split('def frame(i):')[0])
data=np.empty((len(p),11),np.uint8)
data[:,:6]=np.rint((p[:,:3]-[0,620,0])*24).astype('<i2').view(np.uint8)
data[:,6:9]=np.clip(p[:,3:],0,255).astype(np.uint8)
data[:,9]=np.rint(phase*255/6.28).astype(np.uint8)
data[:,10]=np.array(ids)[order]
rng.shuffle(data)
assert data[:,:10].tobytes()==Path('petalas.bin').read_bytes()
assert np.count_nonzero(data[:,10])==42*2900
data[:,10].tofile('groups.bin')
Path('mesh.json').write_text(json.dumps(surfaces,separators=(',',':')))

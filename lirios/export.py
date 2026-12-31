"""Export the procedural bouquet for WebGL. Run from this directory with Python, NumPy and Pillow."""
from pathlib import Path
import numpy as np
s=Path("lirios.py").read_text()
exec(s.split("def frame(i):")[0])
# Interleave fixed-point XYZ, RGB and a phase for the shader.
data=np.empty((len(p),10),np.uint8)
data[:,:6]=np.rint((p[:,:3]-[0,620,0])*24).astype('<i2').view(np.uint8)
data[:,6:9]=np.clip(p[:,3:],0,255).astype(np.uint8)
data[:,9]=np.rint(phase*255/6.28).astype(np.uint8)
rng.shuffle(data)
data.tofile('petalas.bin')
print(p.min(0),p.max(0))

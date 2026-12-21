"""Extend the existing licensed font outline cache, keeping existing glyphs intact."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
import json
# Decode with the standard Node Brotli implementation when Python's optional
# extension is absent. The font and its licensed outlines remain unchanged.
try:
 import brotli
except ImportError:
 import sys, types, subprocess
 adapter=types.ModuleType('brotli')
 adapter.decompress=lambda data: subprocess.check_output(['node','-e',"process.stdout.write(require('node:zlib').brotliDecompressSync(require('node:fs').readFileSync(0)))"],input=data)
 sys.modules['brotli']=adapter
root=Path(__file__).resolve().parents[1];p=root/'shared/assets/permanent-marker-outlines.json';data=json.loads(p.read_text());font=TTFont(root/'shared/assets/PermanentMarker-Regular.woff2');glyphs=font.getGlyphSet();cmap=font.getBestCmap();scale=font['head'].unitsPerEm
class Pen(BasePen):
 def __init__(self):super().__init__(glyphs);self.ops=[]
 def add(self,op,*points):self.ops.append([op,*[round(v/scale,4)for point in points for v in point]])
 def _moveTo(self,p):self.add('M',p)
 def _lineTo(self,p):self.add('L',p)
 def _qCurveToOne(self,a,b):self.add('Q',a,b)
 def _curveToOne(self,a,b,c):self.add('C',a,b,c)
 def _closePath(self):self.add('Z')
 def _endPath(self):pass
for char in 'ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÜÑ ':
 if char in data['glyphs']:continue
 name=cmap[ord(char)];pen=Pen();glyphs[name].draw(pen);data['glyphs'][char]={'advance':round(font['hmtx'][name][0]/scale,4),'ops':pen.ops};print('Added',char)
p.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False)+'\n')

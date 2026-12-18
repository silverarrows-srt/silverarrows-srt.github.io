import json, numpy as np
d=json.load(open('/tmp/trace.json'))
m,b=-0.0575,178.69
def near_edge(l): 
    a=np.array(l); return np.all((a[:,0]>262)&(a[:,0]<530)&(np.abs(a[:,1]-(m*a[:,0]+b))<5))
def inbox(l,x0,y0,x1,y1):
    a=np.array(l); return np.all((a[:,0]>=x0)&(a[:,0]<=x1)&(a[:,1]>=y0)&(a[:,1]<=y1))
JUNK=[(662,58,702,100),(640,40,712,70)]
lines=[l for l in d['lines'] if not near_edge(l) and not any(inbox(l,*bx) for bx in JUNK)]
lines.append([[274,m*274+b],[518,m*518+b]])
def f(v): s='%.1f'%v; return s[:-2] if s.endswith('.0') else s
def cr(P,close=False):
    if len(P)==2: return 'M%s %sL%s %s'%(f(P[0][0]),f(P[0][1]),f(P[1][0]),f(P[1][1]))
    s='M'+f(P[0][0])+' '+f(P[0][1])
    for i in range(len(P)-1):
        p0=P[i-1] if i>0 else P[i]; p1=P[i]; p2=P[i+1]; p3=P[i+2] if i+2<len(P) else P[i+1]
        c1=(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6); c2=(p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6)
        s+='C'+' '.join(f(v) for v in (c1[0],c1[1],c2[0],c2[1],p2[0],p2[1]))
    return s+('Z' if close else '')
# draw order: nose (left) first
lines.sort(key=lambda l: min(p[0] for p in l))
up,lo=d['sil']
closed=up+lo[::-1][1:]
inner='\n'.join('<path d="%s"/>'%cr(l) for l in lines)
svg='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 739 274">
<!-- SA-X line drawing, traced from images/sa-x-side.png (livery left out). Drawn in by js/main.js. -->
<path class="cad-fill" d="%s"/>
<g class="cad-in">
%s
</g>
<g class="cad-sil">
<path d="%s"/>
<path d="%s"/>
</g>
</svg>
'''%(cr(closed,True),inner,cr(up),cr(lo))
open('images/sa-x-lines.svg','w').write(svg)
# preview copy with strokes
pv=svg.replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 739 274">','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 739 274" width="739"><style>.cad-fill{fill:#f2f2f2}.cad-in,.cad-sil{fill:none;stroke:#0b0b0c;stroke-linecap:round;stroke-linejoin:round}.cad-in{stroke-width:.7}.cad-sil{stroke-width:1.1}</style>')
open('/tmp/car-lines-preview.svg','w').write(pv)
print(len(lines),'lines', len(svg),'bytes')

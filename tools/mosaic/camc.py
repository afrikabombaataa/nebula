import json,math
src=open('/home/claude/w/run.py').read()
a=src.index('def bezier'); b=src.index('# ---------- end card'); exec(src[a:b])
spec=json.load(open('/home/claude/w/job.json'))['short']; W,H=1080,1920; AS=28406/45680; sc=spec['scenes'][0]; T0=0
def view(p,w=None):
    w=w or p['w']; return {'cx':p['cx'],'cy':p['cy']+p.get('lift',.25)*w*H/W/AS,'w':w}
shots=[]; st=sc['stops']; wh=view(st[0]); start={**wh,'w':wh['w']/1.1}; HT=spec['intro_hold']
shots+=[{'type':'drift','dur':HT,'to':start},{'dur':5.2,'ease':[.35,0,.08,1],'to':wh}]
for i,s in enumerate(st):
    if i: shots.append({'dur':s.get('fly',2.7),'ease':[.45,0,.15,1],'to':view(s)})
    shots.append({'type':'drift','dur':s.get('hold',3.0),'to':view(s,s['w']*s.get('drift',.93))})
OUT=sum(x['dur'] for x in shots); shots.append({'type':'drift','dur':.8,'to':shots[-1]['to']})
at_,_=camera(shots,start,AS); x0,y0,x1,y1=sc['safe']
def cam(t):
    cx,cy,w=at_(t); w=min(w,x1-x0,(y1-y0)*AS*W/H); hf=w*H/W/AS; return min(max(cx,x0+w/2),x1-w/2),min(max(cy,y0+hf/2),y1-hf/2),w

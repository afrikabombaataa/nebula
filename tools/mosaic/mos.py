import sys; sys.path.insert(0,'/home/claude/w/e')
from cam import *
import cv2,numpy as np,subprocess
print('out',OUT,cam(81.2))
# full canvas 3000 px per width unit; a finer plate round the Running Man
CV=[dict(S=3000.,x=0.0,y=0.0,w=3000,h=3137),dict(S=6000.,x=.545,y=.045*AS,w=1740,h=2760)]
for c in CV: c['A']=np.zeros((c['h'],c['w'],3),np.float32); c['Wt']=np.zeros((c['h'],c['w']),np.float32)
cap=json.load(open('/home/claude/w/timeline.json'))['scenes'][1]['stops']
p=subprocess.Popen(['ffmpeg','-v','error','-ss','48.6','-i','/home/claude/w/v10.mp4','-t','32.75','-vf','scale=in_color_matrix=bt709:out_color_matrix=bt709','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
i=0
while True:
    r=p.stdout.read(W*H*3)
    if len(r)<W*H*3: break
    t=round(48.6*30)/30+i/30; i+=1
    cx,cy,w=cam(t); moving=abs(cam(t+1/30)[2]-w)/w>.002 or abs(cam(t+1/30)[0]-cx)/w>.002
    if t>81.33: break
    if i%(2 if moving else 8): continue
    im=np.frombuffer(r,np.uint8).reshape(H,W,3); M=np.ones((H,W),np.float32); M[:84]=0; M[1378:1528]=0; M[1080:1390,820:]=0
    if any(s['text'] and s['type']-.1<t<s['clear']+.15 for s in cap): M[1110:1390,:840]=0
    M=cv2.erode(M,np.ones((9,9))); M=cv2.blur(M,(25,25)); M[M<.98]*=.0; M[:4]=M[-4:]=0; M[:,:4]=M[:,-4:]=0; f=im.astype(np.float32)
    px=W/w  # frame px per unit; frame x -> unit: cx+(X-540)/px ; unit y = cy*AS+(Y-960)/px
    for c in CV:
        k=c['S']/px
        if k>6: continue
        g,m=f,M
        if k<1: s=(max(8,round(W*k)),max(8,round(H*k))); g=cv2.resize(f,s,interpolation=cv2.INTER_AREA); m=cv2.resize(M,s,interpolation=cv2.INTER_AREA)
        kx,ky=W/g.shape[1],H/g.shape[0]; ax,ay=k*kx,k*ky
        ox=(cx-c['x']-W/2/px)*c['S']; oy=(cy*AS-c['y']-H/2/px)*c['S']
        # integer window
        X0,Y0=int(max(0,np.floor(ox))),int(max(0,np.floor(oy))); X1,Y1=int(min(c['w'],np.ceil(ox+W*k))),int(min(c['h'],np.ceil(oy+H*k)))
        if X1-X0<4 or Y1-Y0<4: continue
        Mx=np.float32([[ax,0,ox-X0+.5*ax-.5],[0,ay,oy-Y0+.5*ay-.5]]); sz=(X1-X0,Y1-Y0)
        gg=cv2.warpAffine(g,Mx,sz,flags=cv2.INTER_CUBIC); mm=cv2.warpAffine(m,Mx,sz,flags=cv2.INTER_LINEAR); mm[mm<.97]=0
        wt=mm*min(1,1/k)**7; c['A'][Y0:Y1,X0:X1]+=gg*wt[...,None]; c['Wt'][Y0:Y1,X0:X1]+=wt
for n,c in enumerate(CV):
    o=c['Wt']; a=c['A']/np.maximum(o,1e-9)[...,None]; cv2.imwrite(f'/home/claude/w/e/m{n}.png',np.clip(a,0,255).astype(np.uint8)); cv2.imwrite(f'/home/claude/w/e/w{n}.png',(np.minimum(1,o*1e3)*255).astype(np.uint8)); np.save(f'/home/claude/w/e/o{n}.npy',o); print(n,'covered',(o>1e-6).mean())

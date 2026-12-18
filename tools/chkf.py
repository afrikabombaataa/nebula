import cv2,numpy as np
c=cv2.VideoCapture("Nebula Short v11.mp4"); J={'open':411,'cross in':411+1013,'cross out':411+1013+299,'end in':411+1013+299+932}; print(J)
J={"open":411,"cross in":1424,"cross out":1713,"end in":2654}; want={j+k:(n,k) for n,j in J.items() for k in range(-4,14)}; p=None; R={}; i=0; keep=[]
while True:
    ok,f=c.read()
    if not ok: break
    if i in want:
        g=cv2.resize(cv2.cvtColor(f,6),(540,960),interpolation=3)
        if p is not None and i-1 in want:
            a,b=p[100:520],g[100:520]; (dx,dy),_=cv2.phaseCorrelate(a.astype(np.float32),b.astype(np.float32),cv2.createHanningWindow((540,420),5)); R.setdefault(want[i][0],[]).append((want[i][1],round(float(cv2.absdiff(a,b).mean()),2),round(dx*2,2),round(dy*2,2)))
        p=g
    if i in (2989,)or i%149==0: keep.append(cv2.resize(f,(270,480),interpolation=3))
    i+=1
for n in R: print(n,' '.join(f'{k}:{d}/{x},{y}' for k,d,x,y in R[n]))
while len(keep)%11: keep.append(np.zeros_like(keep[0]))
cv2.imwrite('v11.jpg',np.vstack([np.hstack(keep[a:a+11]) for a in range(0,len(keep),11)]),[1,88])

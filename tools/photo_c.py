import cv2,numpy as np
f=cv2.imread('../e/cm0.png'); c=(np.load('../e/co0.npy')>1e-6).astype(np.uint8)
hole=cv2.morphologyEx(c,cv2.MORPH_CLOSE,np.ones((121,121)))-c; hole[:,:560]=0
pl=cv2.imread('carina.jpg'); W0=.33354*3400; P=cv2.resize(pl,(round(W0),round(W0*16/9)),interpolation=cv2.INTER_AREA); x0=round(.5*3400-W0/2); y0=round(.3109*3400-W0*8/9); ph=np.zeros_like(f); pm=np.zeros(c.shape,np.uint8); ya=max(0,y0); ph[ya:y0+P.shape[0],x0:x0+P.shape[1]]=P[ya-y0:]; pm[ya:y0+P.shape[0],x0:x0+P.shape[1]]=1; dd=cv2.distanceTransform(c,cv2.DIST_L2,5); ww=np.where(pm>0,np.clip(1-dd/40,0,1),0)[...,None]; print('plate diff',np.abs(f.astype(int)-ph)[(dd>100)&(pm>0)].mean()); f=(f*(1-ww)+ph*ww).astype(np.uint8); c=c|pm
hole=cv2.morphologyEx(c,cv2.MORPH_CLOSE,np.ones((121,121)))-c; hole[:,:560]=0
f=cv2.inpaint(f,cv2.dilate(hole,np.ones((7,7))),9,cv2.INPAINT_TELEA); m=(c|hole).astype(bool); ys=np.where(m.any(1))[0]; print('rows',ys[0]/3400,ys[-1]/3400)
# a mirrored sliver outside the film's frames
y1=ys[-1]
for y in range(y1-1,f.shape[0]):
    r=2*(y1-2)-y; n=~m[y]; f[y,n]=f[r,n]; 
d,l=cv2.distanceTransformWithLabels((~m).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); yy,xx=np.where(m); lut=np.zeros((l.max()+1,2),np.int32); lut[l[yy,xx]]=np.c_[yy,xx]; p=lut[l]; b=cv2.GaussianBlur(f[p[...,0],p[...,1]],(0,0),14); q=~m; q[y1-1:]=False; f[q]=b[q]
cv2.imwrite('ca.jpg',f,[1,95])
h=cv2.imread('../e/cm1.png').astype(np.float32); o=(np.load('../e/co1.npy')>1e-6).astype(np.uint8); r=3400/9000; M=np.float32([[r,0,.725*3400+r/2-.5],[0,r,.425*3400+r/2-.5]])
b=cv2.warpAffine(f,M,(1350,1755),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REFLECT).astype(np.float32); d=cv2.distanceTransform(cv2.copyMakeBorder(cv2.erode(o,np.ones((9,9))),1,1,1,1,cv2.BORDER_REPLICATE),cv2.DIST_L2,5)[1:-1,1:-1]; w=np.clip(d/30,0,1)[...,None]
cv2.imwrite('cb.jpg',np.clip(b*(1-w)+h*w,0,255).astype(np.uint8),[1,95])

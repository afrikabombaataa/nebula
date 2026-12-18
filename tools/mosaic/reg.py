import cv2,numpy as np
m=cv2.imread('m0.png'); o=cv2.imread('/home/claude/w/orion.jpg'); cov=(np.load('o0.npy')>1e-6).astype(np.uint8)*255
s=.5; a=cv2.resize(m,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); cm=cv2.erode(cv2.resize(cov,(a.shape[1],a.shape[0]),interpolation=0),np.ones((21,21)))
D=cv2.SIFT_create(12000,contrastThreshold=.02); k1,d1=D.detectAndCompute(cv2.cvtColor(o,6),None); k2,d2=D.detectAndCompute(cv2.cvtColor(a,6),cm)
g=[x for x,y in cv2.BFMatcher().knnMatch(d1,d2,k=2) if x.distance<.7*y.distance]; P=np.float32([k1[x.queryIdx].pt for x in g]); Q=np.float32([k2[x.trainIdx].pt for x in g])
M,i=cv2.estimateAffinePartial2D(P,Q,ransacReprojThreshold=1.0); print(len(g),i.sum(),M)
k=M[0,0]/s; tx=(M[0,2]+.5)/s; ty=(M[1,2]+.5)/s; print('crop width in units',k*1600/3000,'x0',tx/3000,'y0',ty/3000,'y in frac',ty/3000/1.0456, 'h',k*1521/3000)
# fill what the film never showed from the smaller picture, matched in colour, with a soft join
A=np.float32([[k,0,tx+.5*k-.5-k*.0],[0,k,ty+.5*k-.5]]); A[0,2]=M[0,2]/s+.5*(1/s-1)*0+ (1/s-1)/2; A[1,2]=M[1,2]/s+(1/s-1)/2; A[0,0]=A[1,1]=k
big=cv2.warpAffine(o,A,(3000,3137),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).astype(np.float32)
c=cv2.erode(cov,np.ones((9,9))); d=cv2.distanceTransform(c,cv2.DIST_L2,5); w=np.clip(d/70,0,1); w=w*w*(3-2*w); e=cv2.erode(cov,np.ones((41,41)))>0
df=(m.astype(np.float32)-big)[e]; print('mean diff',df.mean(0),'abs',np.abs(df).mean())
full=big*(1-w[...,None])+m*w[...,None]; cv2.imwrite('full.png',np.clip(full,0,255).astype(np.uint8)); cv2.imwrite('p2.jpg',cv2.resize(full,None,fx=.45,fy=.45,interpolation=3))

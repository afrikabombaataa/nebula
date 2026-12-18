import asyncio,base64,cv2,numpy as np,subprocess,sys
sys.path.insert(0,'/home/claude/w/e'); import cam,camc
from playwright.async_api import async_playwright
def v(t): 
    r=subprocess.run(['ffmpeg','-v','error','-ss',f'{t-.001:.4f}','-i','../v10.mp4','-frames:v','1','-vf','scale=in_color_matrix=bt709','-f','rawvideo','-pix_fmt','bgr24','-'],capture_output=True).stdout; return np.frombuffer(r,np.uint8).reshape(1920,1080,3)
print('cams',camc.cam(45.9),cam.cam(49.9),cam.cam(2429/30))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--no-sandbox']); g=await b.new_page(); await g.goto('http://localhost:8124/dev.html'); await g.wait_for_function('window.ok||window.err',timeout=120000); print(await g.evaluate('window.err')); await g.evaluate("C.ending()"); await g.evaluate("C.size(1080,1920)")
        O=[]
        for n,js,t in (('carina','C.cross(0)',45.9),('orion','C.cross(C.XD)',49.9),('end','C.end(0)',2429/30)):
            u=await g.evaluate(js+";c.toDataURL('image/jpeg',.97)"); a=cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]),np.uint8),1); f=v(t); O.append(np.hstack([a,f]))
            A=cv2.cvtColor(a[200:1050],6).astype(np.float32); B=cv2.cvtColor(f[200:1050],6).astype(np.float32); M=np.eye(2,3,dtype=np.float32)
            try: cc,M=cv2.findTransformECC(cv2.GaussianBlur(B,(0,0),3),cv2.GaussianBlur(A,(0,0),3),M,cv2.MOTION_AFFINE,(3,200,1e-7))
            except Exception as e: cc=str(e)[:60]
            print(n,cc,np.round(M,4).tolist(),'colour',(a[200:1050].astype(float)-f[200:1050]).mean((0,1)).round(2),'abs',np.abs(a[200:1050].astype(float)-f[200:1050]).mean().round(2))
        cv2.imwrite('j.jpg',cv2.resize(np.hstack(O),None,fx=.33,fy=.33,interpolation=3)); await b.close()
asyncio.run(main())

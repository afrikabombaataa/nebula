# look.py W out.jpg cols '{"param":..}' t1 t2 ...
import asyncio,sys,json,base64,numpy as np,cv2,time
from playwright.async_api import async_playwright
import os;ENDING=int(os.environ.get('E','0'));W=int(sys.argv[1]);out=sys.argv[2];cols=int(sys.argv[3]);P=json.loads(sys.argv[4]);T=[float(x) for x in sys.argv[5:]]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--no-sandbox','--allow-file-access-from-files']); g=await b.new_page(viewport={'width':800,'height':600})
        g.on('console',lambda m:print('C',m.text[:600])); g.on('pageerror',lambda e:print('PE',str(e)[:600])); await g.goto('http://localhost:8124/dev.html'); await g.wait_for_function('window.ok||window.err',timeout=120000); await g.evaluate('''async(q)=>{if(q){await C.ending();window.ENDING=q}}''',ENDING); e=await g.evaluate('window.err'); 
        if e: print(e[:1500]); return
        I=[]; t0=time.time()
        for t in T:
            u=await g.evaluate('''([W,t,P])=>{Object.assign(C.P,P);C.size(W,Math.round(W*16/9));(window.ENDING?(window.ENDING>1?C.cross(t):C.end(t)):C.draw(t));const x=document.createElement('canvas');x.width=C.W;x.height=C.H;const k=x.getContext('2d');k.drawImage(c,0,0);k.drawImage(o,0,0);return x.toDataURL('image/jpeg',.93)}''',[W,t,P]); I.append(cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]),np.uint8),1))
        print('s/frame',round((time.time()-t0)/len(T),2)); I+=[np.zeros_like(I[0])]*(-len(I)%cols); cv2.imwrite(out,np.vstack([np.hstack(I[i:i+cols]) for i in range(0,len(I),cols)]),[1,91]); await b.close()
asyncio.run(main())

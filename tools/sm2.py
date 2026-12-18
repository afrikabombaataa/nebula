import asyncio,numpy as np
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--no-sandbox']); g=await b.new_page(); await g.goto('http://localhost:8124/dev.html'); await g.wait_for_function('window.ok||window.err',timeout=120000)
        for x,E in ((1,'XD'),(0,'EQ')):
            A=np.array(await g.evaluate('''([x,E])=>{const o=[];for(let q=0;q<=3;q+=1/60){C.out={q,x};const c=C.camera(8.8,1080,1920);C.out=null;o.push([q,Math.log(c.d),c.el*57.3,c.yaw*57.3,c.T[0],c.T[2],c.d])}return o}''',[x,E])); t=A[:,0]; v=np.gradient(A[:,1],t); a=np.gradient(v,t); px=np.hypot(np.gradient(A[:,4],t),np.gradient(A[:,5],t))*1900/A[:,6]
            print('cross' if x else 'end'); print(' q  zoom accel tilt yaw pan(px/s)')
            for k in range(0,len(t),9): print(f'{t[k]:4.1f} {v[k]:6.2f} {a[k]:6.2f} {np.gradient(A[:,2],t)[k]:6.1f} {np.gradient(A[:,3],t)[k]:6.1f} {px[k]:7.0f}')
        await b.close()
asyncio.run(main())

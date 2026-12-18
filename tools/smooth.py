import asyncio,sys,json,numpy as np
from playwright.async_api import async_playwright
P=sys.argv[1] if len(sys.argv)>1 else '{}'; V=sys.argv[2] if len(sys.argv)>2 else 'engine.js'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--no-sandbox']); g=await b.new_page()
        await g.route('**/engine.js',lambda r: r.fulfill(path=V)); await g.goto('http://localhost:8124/dev.html'); await g.wait_for_function('window.ok||window.err',timeout=120000)
        r=await g.evaluate('''(P)=>{Object.assign(C.P,P);C.size(1080,1920);const K=C.SLOW||1,o=[];C.raised=0;const pr=(c,x,y,z)=>{const q=[x-c.o[0],y-c.o[1],z-c.o[2]],w=q[0]*c.f[0]+q[1]*c.f[1]+q[2]*c.f[2];return [c.cx+c.F*(q[0]*c.r[0]+q[2]*c.r[2])/w,c.cy-c.F*(q[0]*c.u[0]+q[1]*c.u[1]+q[2]*c.u[2])/w]};
          const aO=29.3*Math.PI/180,aC=108*Math.PI/180;for(let i=0;i<=60*12.3*K;i++){const t=i/60/K,c=C.camera(t,1080,1920);o.push([i/60,c.d,c.el*57.2958,c.yaw*57.2958,...pr(c,0,0,0),...pr(c,40*Math.cos(aO),0,40*Math.sin(aO)),...pr(c,200*Math.cos(aC),0,200*Math.sin(aC))])}return {o,r:C.raised}}''',json.loads(P)); await b.close()
        A=np.array(r['o']); t=A[:,0]; print('camera lifted over the cloth, frames:',r['r']); ld=np.log(A[:,1]); v=np.gradient(ld,t); a=np.gradient(v,t)
        # how the picture moves: a point a third of the screen out, px per second from zoom, turn and tilt
        print('  t    zoom/s  accel   yaw/s  tilt/s   Earth x,y      Orion x,y      Carina x,y')
        for k in range(0,len(t),36): print(f'{t[k]:5.1f} {v[k]:7.2f} {a[k]:7.2f} {np.gradient(A[:,3],t)[k]:7.1f} {np.gradient(A[:,2],t)[k]:7.1f}  '+'  '.join(f'{A[k,j]:7.0f},{A[k,j+1]:6.0f}' for j in (4,6,8)))
        j=np.gradient(a,t); print('largest zoom acceleration',abs(a).max().round(2),'at',t[abs(a).argmax()].round(2),' largest jerk',abs(j[3:-3]).max().round(1),'at',t[abs(j[3:-3]).argmax()+3].round(2))
asyncio.run(main())

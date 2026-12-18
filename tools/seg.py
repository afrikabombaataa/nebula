# seg.py open|cross|end out.mp4 [first last step]: one new part of the Short, with the site's interface laid over where it belongs
import asyncio,base64,subprocess,sys,json,threading,functools,http.server,time
sys.path.insert(0,'/home/claude/w/e'); import cam,camc
from playwright.async_api import async_playwright
K,out=sys.argv[1],sys.argv[2]; N={'open':422,'cross':299,'end':366}[K]; A,Z,ST=(list(map(int,sys.argv[3:6])) if len(sys.argv)>3 else (0,N,1))
ss=lambda a,b,x:(lambda q:q*q*(3-2*q))(min(1,max(0,(x-a)/(b-a))))
def ui(q): # -> film clock of the interface, its strength
    if K=='cross':
        if q<1.65: return 45.9+q,1-ss(.85,1.6,q)
        if q>7.2: return 49.9-(9.95-q),ss(7.3,8.3,q)
    if K=='end' and q<.8: return 2429/30+min(q,.45),1-ss(.05,.75,q)
    return None
F={}
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith('/frame/'):
            d=F[0]; self.send_response(200); self.send_header('Content-Type','image/jpeg'); self.send_header('Content-Length',str(len(d))); self.send_header('Cache-Control','no-store'); self.end_headers(); self.wfile.write(d); return
        super().do_GET()
    def log_message(self,*a): pass
import os;os.environ.setdefault("X","1");srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude/w/c/st')); threading.Thread(target=srv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--no-sandbox','--force-color-profile=srgb','--font-render-hinting=none'])
        g=await b.new_page(); g.on('pageerror',lambda e:print('PE',e)); await g.goto('http://localhost:8124/dev.html?d='+('1' if K=='open' else '1.6')); await g.wait_for_function('window.ok||window.err',timeout=120000); assert not await g.evaluate('window.err')
        if K!='open': await g.evaluate('C.ending()')
        await g.evaluate("C.size(1080,1920);window.X=document.createElement('canvas');X.width=1080;X.height=1920;window.K=X.getContext('2d')")
        cx=await b.new_context(viewport={'width':432,'height':768},device_scale_factor=2.5); u=await cx.new_page(); u.on('pageerror',lambda e:print('stage',e))
        await u.goto(f'http://127.0.0.1:{srv.server_address[1]}/studio/stage.html'); await u.evaluate('tl=>setup(tl)',json.load(open('/home/claude/w/timeline.json')))
        e=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709','-c:v','libx264','-preset','veryfast','-crf','9','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out],stdin=subprocess.PIPE); t0=time.time()
        fn={'open':'C.draw(t)','cross':'C.cross(t)','end':'C.end(t)'}[K]
        for n,i in enumerate(range(A,Z,ST)):
            q=i/30; d=base64.b64decode((await g.evaluate("(t)=>{"+fn+";K.drawImage(c,0,0);K.drawImage(o,0,0);return X.toDataURL('image/jpeg',.98)}",q)).split(',')[1]); w=ui(q)
            if w and w[1]>.003:
                F[0]=d; m=camc if (K=='cross' and q<3) else cam; home=m.view(m.sc['stops'][0])['w']
                await u.evaluate('''async([t,c,f,k])=>{await renderAt(t,c,f);document.getElementById('bg').style.opacity=1;document.getElementById('veil').style.opacity=0;document.querySelectorAll('.ui').forEach(e=>e.style.opacity=(+(e.style.opacity||0)>.0?k:0));document.getElementById('lead').style.opacity=k;document.getElementById('intro').style.display='none'}''',[w[0],{'w':m.cam(w[0])[2],'home':home},i,w[1]])
                d=await u.screenshot(type='jpeg',quality=98)
            e.stdin.write(d)
            if n%20==0: print(K,i,round(time.time()-t0),flush=True)
        e.stdin.close(); e.wait(); await b.close(); print('done',flush=True)
asyncio.run(main()); srv.shutdown()

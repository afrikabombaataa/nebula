import asyncio,base64,subprocess,sys
from playwright.async_api import async_playwright
A,Z,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--no-sandbox']); g=await b.new_page(); await g.goto('http://localhost:8124/dev.html'); await g.wait_for_function('window.ok||window.err',timeout=120000)
        e=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-c:v','libx264','-preset','ultrafast','-crf','8','-pix_fmt','yuv444p',out],stdin=subprocess.PIPE)
        await g.evaluate("C.size(1080,1920);window.X=document.createElement('canvas');X.width=1080;X.height=1920;window.K=X.getContext('2d')")
        for i in range(A,Z):
            u=await g.evaluate("(t)=>{C.draw(t);K.drawImage(c,0,0);K.drawImage(o,0,0);return X.toDataURL('image/jpeg',.97)}",i/30); e.stdin.write(base64.b64decode(u.split(',')[1]))
            if i%20==0: print(i,flush=True)
        e.stdin.close(); e.wait(); await b.close(); print('done',flush=True)
asyncio.run(main())

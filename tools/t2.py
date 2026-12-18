import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--no-sandbox'])
        c=await b.new_context(viewport={'width':390,'height':780},device_scale_factor=2,has_touch=True,is_mobile=True); g=await c.new_page(); er=[]
        g.on('console',lambda m: er.append(m.text[:300]) if m.type=='error' else None); g.on('pageerror',lambda e: er.append('PE '+str(e)[:500]))
        await g.goto('http://localhost:8125/index.html'); await g.wait_for_function('window.__lab',timeout=90000); await g.wait_for_timeout(2500); await g.evaluate('__lab.go(9.4)'); await g.wait_for_timeout(2500); await g.tap('#rmb'); await g.wait_for_timeout(800)
        await g.screenshot(path='s0.png'); await g.click('#r4 button:nth-child(2)'); await g.wait_for_timeout(6000); await g.screenshot(path='s1.png'); await g.click('#r4 button:nth-child(3)'); await g.wait_for_timeout(5000); await g.screenshot(path='s2.png')
        await g.click('#rmp'); await g.wait_for_timeout(9000); await g.click('#rmc'); await g.wait_for_timeout(500); await g.screenshot(path='s3.png'); print(await g.evaluate('__lab.st()')); print('errors',[e for e in er if '404' not in e]); await b.close()
asyncio.run(main())

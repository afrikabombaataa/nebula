import asyncio,math
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--no-sandbox'])
        c=await b.new_context(viewport={'width':390,'height':780},device_scale_factor=2,has_touch=True,is_mobile=True); g=await c.new_page(); er=[]
        g.on('console',lambda m: er.append(m.text[:300]) if m.type=='error' else None); g.on('pageerror',lambda e: er.append('PE '+str(e)[:500]))
        await g.goto('http://localhost:8124/index.html'); await g.wait_for_function('window.__lab',timeout=90000); await g.wait_for_timeout(6000); print(await g.evaluate('__lab.st()'))
        await g.evaluate('__lab.go(9.4)'); await g.wait_for_timeout(5000); await g.screenshot(path='s0.png'); await g.tap('#rmb'); await g.wait_for_timeout(800); await g.click('#r1 button:nth-child(4)'); await g.wait_for_timeout(2500); await g.screenshot(path='s1.png')
        await g.click('#r2 button:nth-child(2)'); await g.wait_for_timeout(4000); await g.screenshot(path='s2.png'); await g.click('#rmu'); await g.wait_for_timeout(300); await g.click('#rmc'); await g.tap('#dls'); await g.wait_for_timeout(1500)
        async def turn(r,a0,a1,shot):
            await g.mouse.move(390+r*math.cos(math.radians(a0)),780+r*math.sin(math.radians(a0))); await g.mouse.down()
            for k in range(1,9): a=math.radians(a0+(a1-a0)*k/8); await g.mouse.move(390+r*math.cos(a),780+r*math.sin(a)); await g.wait_for_timeout(60)
            await g.wait_for_timeout(700); await g.screenshot(path=shot); await g.mouse.up(); await g.wait_for_timeout(1500)
        await turn(135,-120,-145,'s3.png'); print(await g.evaluate('JSON.stringify(__lab.S())')); print('errors',[e for e in er if '404' not in e]); await b.close()
asyncio.run(main())

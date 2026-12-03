import sys, asyncio
from playwright.async_api import async_playwright
B='http://127.0.0.1:8788'
async def main(jobs):
    async with async_playwright() as p:
        b=await p.chromium.launch()
        errs=[]
        for name,url,w,h,full in jobs:
            pg=await b.new_page(viewport={'width':w,'height':h})
            pg.on('console', lambda m: errs.append((name,m.text)) if m.type=='error' else None)
            pg.on('pageerror', lambda e: errs.append((name,str(e))))
            await pg.goto(B+url, wait_until='networkidle')
            await pg.evaluate("(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,90))}window.scrollTo(0,0)})()")
            await pg.wait_for_timeout(700)
            broken=await pg.evaluate("[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)")
            if broken: print('깨진 그림',broken)
            ov=await pg.evaluate("document.documentElement.scrollWidth>document.documentElement.clientWidth")
            await pg.screenshot(path=f'/tmp/shots/{name}.png', full_page=full)
            print(name,'넘침' if ov else 'ok'); await pg.close()
        for e in errs: print('ERR',e)
        await b.close()
jobs=[('home','/',1360,900,True),('home-m','/',390,800,True)]
if len(sys.argv)>1:
    jobs=[tuple(j.split(',')[:2])+(int(j.split(',')[2]),int(j.split(',')[3]),j.split(',')[4]=='1') for j in sys.argv[1:]]
asyncio.run(main(jobs))

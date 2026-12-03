import asyncio
from playwright.async_api import async_playwright
async def run(base, login, tag):
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':900})
        errs=[]
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(base, wait_until='networkidle')
        if login:
            await pg.fill('input[name=pw]', login); await pg.click('button.btn-p'); await pg.wait_for_selector('.tabs')
        for t in ['dashboard','inquiries','projects','posts','kpi','settings']:
            await pg.click(f'[data-tab={t}]'); await pg.wait_for_timeout(700)
            await pg.screenshot(path=f'/tmp/shots/adm-{tag}-{t}.png', full_page=False)
        # 대화상자
        await pg.click('[data-tab=inquiries]'); await pg.wait_for_timeout(500); await pg.click('#tb tr.click'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'/tmp/shots/adm-{tag}-inqdlg.png')
        await pg.select_option('dialog select[name=status]','review'); await pg.click('#sav'); await pg.wait_for_timeout(500)
        await pg.click('[data-tab=posts]'); await pg.wait_for_timeout(500); await pg.click('#tb tr.click'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'/tmp/shots/adm-{tag}-postdlg.png')
        await pg.click('#cls')
        await pg.click('[data-tab=projects]'); await pg.wait_for_timeout(500); await pg.click('#add'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'/tmp/shots/adm-{tag}-projdlg.png')
        print(tag,'errors:',errs[:5]); await b.close()
asyncio.run(run('http://127.0.0.1:8788/admin/','new-password-4567','live'))
asyncio.run(run('http://127.0.0.1:8790/admin/index.html',None,'pv'))

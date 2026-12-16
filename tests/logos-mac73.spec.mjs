import { test, expect, devices } from '@playwright/test';
const {defaultBrowserType: _desktopBrowser,...desktopSafari}=devices['Desktop Safari'];
const {defaultBrowserType: _tabletBrowser,...ipadPro}=devices['iPad Pro 11'];
test.use({browserName:'webkit'});
const url='http://127.0.0.1:8765/index.html';
test.describe('Mac 7.3 regression',()=>{
  test.use({...desktopSafari,viewport:{width:1440,height:900}});
  test('editing zoom never moves header, toolbar or footer; overflow stays in workspace',async({page})=>{
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    await expect(page.locator('html')).toHaveClass(/logos-mac73/);
    await expect(page.locator('#logos714-credit')).toContainText('7.3 Mac');
    const measure=()=>page.evaluate(()=>{
      const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
      const w=document.querySelector('main.workspace');
      return {header:box('header'),fontbar:box('#fontbar'),writing:box('#writing686'),footer:box('footer'),workspace:box('main.workspace'),paper:box('#paper'),client:w.clientWidth,scroll:w.scrollWidth,root:document.documentElement.scrollWidth,viewport:innerWidth};
    });
    await page.locator('#mac73-zoom-reset').click();
    const base=await measure();
    for(const value of [50,100,150,200]){
      await page.locator('#zoom').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
      await expect(page.locator('#z')).toHaveText(value+'%');
      const current=await measure();
      for(const key of ['header','fontbar','writing','footer','workspace']) expect(current[key]).toEqual(base[key]);
      expect(current.root).toBeLessThanOrEqual(current.viewport+1);
      expect(Math.abs(current.paper[2]-base.paper[2]*value/100)).toBeLessThan(4);
      if(value===200)expect(current.scroll).toBeGreaterThan(current.client);
    }
    await page.locator('#mac73-zoom-reset').click();
    await expect(page.locator('#z')).toHaveText('100%');
    await page.locator('#paper').fill('Texto de teste do Logos Mac 7.3');
    await page.reload();
    await expect(page.locator('#paper')).toContainText('Texto de teste do Logos Mac 7.3');
    expect(errors).toEqual([]);
  });
  test('compact window maintains document workspace and fixed footer',async({page})=>{
    await page.setViewportSize({width:1100,height:700});
    await page.goto(url);
    const result=await page.evaluate(()=>{
      const w=document.querySelector('main.workspace').getBoundingClientRect(),f=document.querySelector('footer').getBoundingClientRect();
      return {width:document.documentElement.scrollWidth,viewport:innerWidth,height:w.height,footer:f.bottom,viewportHeight:innerHeight};
    });
    expect(result.width).toBeLessThanOrEqual(result.viewport+1);
    expect(result.height).toBeGreaterThan(250);
    expect(Math.abs(result.footer-result.viewportHeight)).toBeLessThanOrEqual(2);
  });
});
test.describe('iPad isolation',()=>{
  test.use({...ipadPro});
  test('Mac preview cannot activate on touch iPad',async({page})=>{
    await page.goto(url+'?edition=mac');
    await expect(page.locator('html')).not.toHaveClass(/logos-mac73/);
    await expect(page.locator('#logos714-credit')).toContainText('7.2.34');
    await expect(page.locator('#mac73-zoom-reset')).toHaveCount(0);
  });
});

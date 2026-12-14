import { test, expect, devices } from '@playwright/test';
test.use({ ...devices['iPad Pro 11'], browserName:'webkit' });
test('startup, academic defaults, page preview, notes, thumbnails, persistence',async ({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/index.html');
 await expect(page.locator('#proof691-open')).toBeVisible();
 await expect(page.locator('#logos-note683')).toBeVisible();
 await expect(page.locator('#fontFamily')).toHaveValue('Times New Roman');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<h1>Introdução</h1><p>Texto de teste <sup>[1]</sup></p><div data-page-break="1"></div><h1>Conclusão</h1><p>Outro texto</p><p data-note="1">[1] Nota de teste</p>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#proof691-open').click();
 await expect(page.locator('#proof691-pages .proof691-sheet')).toHaveCount(2);
 await expect(page.locator('#proof691-pages .proof691-sheet').first().locator('.proof691-notes')).toContainText('Nota de teste');
 await expect(page.locator('#proof691-list .proof691-thumb')).toHaveCount(2);
 await page.locator('#proof691-close').click();
 await page.reload();
 await expect(page.locator('#paper')).toContainText('Outro texto');
 expect(errors).toEqual([]);
});
test('fixed workspace and page layout',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 const m=await page.locator('.workspace').evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth,overflow:getComputedStyle(el).overflowX}));
 expect(m.overflow).toBe('hidden');
 expect(m.scroll).toBeLessThanOrEqual(m.client+2);
});

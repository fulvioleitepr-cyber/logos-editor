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
    await expect(page.locator('#logos714-credit')).toContainText('7.3.2 Mac');
    const measure=()=>page.evaluate(()=>{
      const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
      const w=document.querySelector('main.workspace');
      const p=document.querySelector('#paper'),raw=p.getBoundingClientRect(),scale=Number(getComputedStyle(p).zoom)||1;
      const factor=Math.abs(scale-1)>0.005&&Math.abs(raw.width-p.offsetWidth)<1.5?scale:1;
      const visual=[raw.x*factor,raw.y*factor,raw.width*factor,raw.height*factor].map(Math.round);
      const area=w.getBoundingClientRect(),x=Math.max(area.left+6,visual[0]+8),y=Math.max(area.top+6,visual[1]+8);
      const hit=document.elementFromPoint(x,y);
      return {paperHit:!!hit&&(hit===p||p.contains(hit)),styleZoom:p.style.zoom,computedZoom:getComputedStyle(p).getPropertyValue('zoom'),offset:p.offsetWidth,ruler:box('#ruler'),header:box('header'),fontbar:box('#fontbar'),writing:box('#writing686'),footer:box('footer'),workspace:box('main.workspace'),paper:visual,client:w.clientWidth,scroll:w.scrollWidth,root:document.documentElement.scrollWidth,viewport:innerWidth};
    });
    await page.locator('#mac73-zoom-reset').click();
    const base=await measure();console.log('zoom baseline: '+JSON.stringify(base)); const samples=[];
    for(const value of [50,100,150,200]){
      await page.locator('#zoom').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
      await expect(page.locator('#z')).toHaveText(value+'%');
      const current=await measure();console.log('zoom '+value+': '+JSON.stringify(current));samples.push({value,current});
    }
    for(const {value,current} of samples){
      for(const key of ['header','fontbar','writing','footer','workspace']) expect(current[key]).toEqual(base[key]);
      expect(current.root).toBeLessThanOrEqual(current.viewport+1);
      expect(Number(current.computedZoom)).toBeCloseTo(value/100,2);
      expect(Math.abs(current.paper[2]-base.paper[2]*value/100)).toBeLessThan(4);
      expect(Math.abs(current.ruler[2]-current.paper[2])).toBeLessThan(4);
      expect(Math.abs(current.ruler[0]-current.paper[0])).toBeLessThan(4);
      expect(current.paperHit).toBe(true);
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
      const credit=document.getElementById('logos714-credit').getBoundingClientRect();return {width:document.documentElement.scrollWidth,viewport:innerWidth,height:w.height,footer:f.bottom,viewportHeight:innerHeight,creditRight:credit.right,creditBottom:credit.bottom};
    });
    expect(result.width).toBeLessThanOrEqual(result.viewport+1);
    expect(result.height).toBeGreaterThan(250);
    expect(Math.abs(result.footer-result.viewportHeight)).toBeLessThanOrEqual(2);
    expect(result.creditRight).toBeLessThanOrEqual(result.viewport+2);
    expect(result.creditBottom).toBeLessThanOrEqual(result.viewportHeight+2);
  });

test('print media excludes UI and preserves complete document flow',async({page})=>{
 await page.goto(url);
 await page.locator('#premium700-toggle').click();
 await page.locator('#paper').evaluate(el=>{el.innerHTML=Array.from({length:100},(_,i)=>'<p>Parágrafo de impressão '+i+'</p>').join('');el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.emulateMedia({media:'print'});
 await expect(page.locator('#premium700')).toBeHidden();
 await expect(page.locator('#logos-nav683')).toBeHidden();
 await expect(page.locator('#writing686')).toBeHidden();
 await expect(page.locator('#paper')).toBeVisible();
 await expect(page.locator('#paper p')).toHaveCount(100);
 await expect(page.locator('.workspace')).toHaveCSS('overflow-y','visible');
 await expect(page.locator('.workspace')).toHaveCSS('margin-left','0px');
 await expect(page.locator('#paper')).toHaveCSS('padding-top','0px');
 await expect(page.locator('#paper')).toHaveCSS('zoom','1');
});
test('Word export generates a genuine DOCX archive',async({page},testInfo)=>{
 test.setTimeout(90000);
 await page.goto(url);
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<h1>Teste de exportação</h1><p>Documento editável <strong>em negrito</strong>.</p><div data-page-break="1"></div><p>Segunda página.</p>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 const downloadPromise=page.waitForEvent('download',{timeout:60000});
 await page.getByRole('button',{name:'Exportar Word DOCX',exact:true}).click();
 const download=await downloadPromise;
 expect(download.suggestedFilename()).toMatch(/\.docx$/);
 const path=testInfo.outputPath('export.docx');await download.saveAs(path);
 const {execFileSync}=await import('node:child_process');
 const xml=execFileSync('python3',['-c','import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(z.read("word/document.xml").decode())',path],{encoding:'utf8'});
 expect(xml).toContain('Teste de exportação');
 expect(xml).toContain('Segunda página.');
 expect(xml).toContain('w:type="page"');
});
test('page orientation and size are visible, editable and persisted from writing toolbar',async({page})=>{
 await page.goto(url);
 await expect(page.locator('#logos725-orientation')).toHaveValue('Retrato');
 await page.locator('#logos725-orientation').selectOption('Paisagem');
 await expect(page.locator('#orientation')).toHaveValue('Paisagem');
 expect(await page.locator('#paper').evaluate(e=>parseFloat(e.style.width))).toBeCloseTo(29.7);
 await page.locator('#logos725-size').selectOption('A5');
 await expect(page.locator('#paperSize')).toHaveValue('A5');
 await page.reload();
 await expect(page.locator('#logos725-orientation')).toHaveValue('Paisagem');
 await expect(page.locator('#logos725-size')).toHaveValue('A5');
});
test('paragraph controls preserve other paragraphs and save chosen formatting',async({page})=>{
 await page.goto(url);
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<p>Primeiro parágrafo.</p><p>Segundo parágrafo.</p>';el.focus();const r=document.createRange();r.selectNodeContents(el.firstElementChild);r.collapse(true);getSelection().removeAllRanges();getSelection().addRange(r);el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#logos7210-open').click();
 await expect(page.locator('#logos7210-dialog')).toBeVisible();
 await page.locator('#logos7210-dialog select[name="textIndent"]').selectOption('1.25cm');
 await page.locator('#logos7210-dialog select[name="marginBottom"]').selectOption('6pt');
 await page.locator('#logos7210-dialog select[name="lineHeight"]').selectOption('2');
 await page.locator('#logos7210-dialog').getByRole('button',{name:'Aplicar',exact:true}).click();
 expect(await page.locator('#paper p').first().evaluate(e=>e.style.textIndent)).toBe('1.25cm');
 expect(await page.locator('#paper p').nth(1).evaluate(e=>e.style.textIndent)).toBe('');
 await page.reload();
 expect(await page.locator('#paper p').first().evaluate(e=>e.style.textIndent)).toBe('1.25cm');
 await expect(page.locator('#logos7210-pageinfo')).toHaveText('A4 · Retrato');
 });
test('clipboard toolbar inserts text at saved cursor via permission fallback',async({page})=>{await page.goto(url);await page.locator('#paper').fill('Logos ');await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{readText:()=>Promise.reject(new Error('denied'))}});const p=document.querySelector('#paper');p.focus();const r=document.createRange();r.selectNodeContents(p);r.collapse(false);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))});await expect(page.locator('#logos7222-copy')).toBeVisible();await page.locator('#logos7222-paste').click();await page.locator('#logos7222-paste-dialog textarea').fill('Edition');await page.locator('#logos7222-insert').click();await expect(page.locator('#paper')).toContainText('Logos Edition')});
test('six page number positions persist and configure print and preview',async({page})=>{await page.goto(url);await page.locator('#logos7223-numbering').click();await page.locator('#l66n').check();await expect(page.locator('#l66pos')).toHaveValue('bottom');await page.locator('#l66pos').selectOption('bottom');await page.locator('#l66align').selectOption('center');await page.locator('#l66apply').click();await expect.poll(()=>page.locator('#printPage').textContent()).toContain('@bottom-center');await page.reload();await page.locator('#logos7223-numbering').click();await expect(page.locator('#l66align')).toHaveValue('center');await page.locator('#l66pos').selectOption('top');await page.locator('#l66align').selectOption('left');await page.locator('#l66apply').click();await expect.poll(()=>page.locator('#printPage').textContent()).toContain('@top-left')});

  test('academic footnote references preserve selected text and export native Word footnotes',async({page},testInfo)=>{
    test.setTimeout(90000);
    await page.goto(url);
    await page.locator('#paper').evaluate(el=>{el.innerHTML='<p>Introdução ao tema.</p><p>Segundo parágrafo.</p>';el.focus();const node=el.firstElementChild.firstChild;const r=document.createRange();r.setStart(node,0);r.setEnd(node,'Introdução'.length);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);document.dispatchEvent(new Event('selectionchange'));el.dispatchEvent(new Event('input',{bubbles:true}))});
    page.once('dialog',d=>d.accept('Primeira referência acadêmica.'));
    await page.locator('#logos-note683').click();
    await expect(page.locator('#paper > p').first()).toHaveText('Introdução[1] ao tema.');
    await expect(page.locator('#paper sup[data-note-ref="1"]')).toHaveText('[1]');
    await expect(page.locator('#paper [data-note="1"]')).toHaveText('[1] Primeira referência acadêmica.');
    await page.locator('#paper').evaluate(el=>{el.focus();const r=document.createRange();r.selectNodeContents(el.children[1]);r.collapse(false);const sel=getSelection();sel.removeAllRanges();sel.addRange(r);document.dispatchEvent(new Event('selectionchange'))});
    page.once('dialog',d=>d.accept('Segunda referência acadêmica.'));
    await page.locator('#logos-note683').click();
    await expect(page.locator('#paper > p').nth(1)).toHaveText('Segundo parágrafo.[2]');
    await expect(page.locator('#paper [data-note]')).toHaveCount(2);
    const before=await page.locator('#paper').innerHTML();
    page.once('dialog',d=>d.dismiss());
    await page.locator('#logos-note683').click();
    expect(await page.locator('#paper').innerHTML()).toBe(before);
    await page.reload();
    await expect(page.locator('#paper sup[data-note-ref]')).toHaveCount(2);
    await expect(page.locator('#paper [data-note]')).toHaveCount(2);
    await page.locator('#proof691-open').click();
    await expect(page.locator('#proof691-pages .proof691-notes')).toContainText('Primeira referência acadêmica.');
    await expect(page.locator('#proof691-pages .proof691-notes')).toContainText('Segunda referência acadêmica.');
    await page.locator('#proof691-close').click();
    const downloadPromise=page.waitForEvent('download',{timeout:60000});
    await page.getByRole('button',{name:'Exportar Word DOCX',exact:true}).click();
    const download=await downloadPromise;
    const path=testInfo.outputPath('notas.docx');await download.saveAs(path);
    const {execFileSync}=await import('node:child_process');
    const xml=execFileSync('python3',['-c','import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(z.read("word/document.xml").decode()); print(z.read("word/footnotes.xml").decode())',path],{encoding:'utf8'});
    expect(xml).toContain('Primeira referência acadêmica.');
    expect(xml).toContain('Segunda referência acadêmica.');
    expect((xml.match(/<w:footnoteReference\b/g)||[]).length).toBe(2);
  });
});
test.describe('iPad isolation',()=>{
  test.use({...ipadPro});
  test('Mac preview cannot activate on touch iPad',async({page})=>{
    await page.goto(url+'?edition=mac');
    await expect(page.locator('html')).not.toHaveClass(/logos-mac73/);
    await expect(page.locator('#logos714-credit')).toContainText('7.2.36');
    await expect(page.locator('#mac73-zoom-reset')).toHaveCount(0);
  });
});

test.describe('iPad 7.2.36 qualification',()=>{
 test.use({...ipadPro});
 test('document zoom keeps chrome and workspace fixed in both orientations',async({page})=>{
  await page.goto(url);
  await expect(page.locator('html')).toHaveClass(/logos-ipad/);
  await expect(page.locator('#logos714-credit')).toContainText('7.2.36');
  const measure=()=>page.evaluate(()=>{const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};const w=document.querySelector('main.workspace');return {chrome:['header','#fontbar','#writing686','footer','main.workspace'].map(box),root:document.documentElement.scrollWidth,viewport:innerWidth,scroll:w.scrollWidth,client:w.clientWidth,ruler:box('#ruler')[2],paper:document.querySelector('#paper').offsetWidth}});
  for(const viewport of [{width:1194,height:834},{width:834,height:1194}]){
   await page.setViewportSize(viewport);
   const setZoom=async value=>{await page.locator('#zoom').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},value);await expect(page.locator('#z')).toHaveText(value+'%')};
   await setZoom(100);const base=await measure();
   for(const value of [50,100,150,200]){await setZoom(value);const m=await measure();expect(m.chrome).toEqual(base.chrome);expect(m.root).toBeLessThanOrEqual(m.viewport+1);expect(Math.abs(m.ruler-m.paper*value/100)).toBeLessThan(4);if(value===200)expect(m.scroll).toBeGreaterThan(m.client)}
  }
  await page.locator('#fitPage').evaluate(e=>e.click());
  await expect(page.locator('main.workspace')).not.toHaveClass(/logos712-zoomed/);
 });
});

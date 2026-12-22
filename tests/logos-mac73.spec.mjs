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
    await expect(page.locator('#logos714-credit')).toContainText('7.3.20 Mac');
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
    await expect(page.locator('#logos714-credit')).toContainText('7.2.66');
    await expect(page.locator('#mac73-zoom-reset')).toHaveCount(0);
  });
});

test.describe('iPad 7.2.66 qualification',()=>{
 test.use({...ipadPro});
 test('document zoom keeps chrome and workspace fixed in both orientations',async({page})=>{
  await page.goto(url);
  await expect(page.locator('html')).toHaveClass(/logos-ipad/);
  await expect(page.locator('#logos714-credit')).toContainText('7.2.66');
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

test.describe('Biblioteca de pesquisa — Academic',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 const source=(author,call,title,year='2024')=>({kind:'Livro',author,call,title,year,place:'Recife',publisher:'Editora de teste'});
 const open=async page=>{await page.getByRole('button',{name:'Logos Academic',exact:true}).click();await page.getByRole('button',{name:'Biblioteca de pesquisa',exact:true}).click()};
 const backup=sources=>({format:'logos-research-library',version:1,sources});
 const importFile=async(page,data)=>page.locator('#logos733-import-file').setInputFiles({name:'fontes.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 const register=async(page,v)=>{await page.getByRole('button',{name:'Cadastrar fonte ABNT',exact:true}).click();for(const [k,val] of Object.entries(v)){const field=page.locator('#a702-form [name='+k+']');if(k==='kind')await field.selectOption(val);else await field.fill(val);}await page.locator('#a702-apply').click()};
 test('reuses registered sources in a genuinely new document, without modifying archived originals',async({page})=>{
  await page.goto(url);
  await page.locator('#paper').fill('Texto original preservado.');
  await page.getByRole('button',{name:'Logos Academic',exact:true}).click();
  await register(page,source('SILVA, João','Silva','Filosofia da educação'));
  await register(page,source('ALMEIDA, Ana','Almeida','Metodologia'));
  await page.getByRole('button',{name:'Biblioteca de pesquisa',exact:true}).click();
  const before=await page.locator('#paper').innerHTML();
  await page.getByRole('button',{name:'Guardar fontes do documento',exact:true}).click();
  await expect(page.locator('#logos733-message')).toContainText('2 fonte(s) guardada(s)');
  await page.getByRole('button',{name:'Guardar fontes do documento',exact:true}).click();
  await expect(page.locator('#logos733-message')).toContainText('2 já existente(s)');
  expect(await page.locator('#paper').innerHTML()).toBe(before);
  await page.getByRole('button',{name:'Fechar',exact:true}).click();
  await page.getByRole('button',{name:'Assistente acadêmico',exact:true}).click();
  await page.locator('#logos735-assistant button').filter({hasText:'Novo trabalho completo'}).click();
  await page.locator('#a702-form [name=title]').fill('Nova pesquisa');
  page.once('dialog',d=>d.accept());
  await page.locator('#a702-apply').click();
  await expect(page.locator('#paper')).toContainText('Nova pesquisa');
  await expect(page.locator('#paper [data-logos-source715]')).toHaveCount(0);
  await page.reload();await open(page);
  await page.getByRole('searchbox',{name:'Buscar fontes da biblioteca'}).fill('filosofia da educacao');
  await expect(page.locator('#logos733-sources .logos733-source')).toHaveCount(1);
  await page.getByRole('button',{name:'Adicionar ao documento',exact:true}).click();
  await expect(page.locator('#logos733-message')).toContainText('adicionada e salva');
  await expect(page.getByRole('button',{name:'Já no documento',exact:true})).toBeDisabled();
  await page.getByRole('searchbox',{name:'Buscar fontes da biblioteca'}).fill('');
  await page.getByRole('button',{name:'Adicionar ao documento',exact:true}).click();
  await expect(page.locator('#paper [data-logos-source715]').first()).toContainText('ALMEIDA');
  await expect(page.locator('#paper [data-logos-source715]')).toHaveCount(2);
  await page.getByRole('button',{name:'Fechar',exact:true}).click();
  await page.locator('#paper').evaluate(p=>{const x=[...p.querySelectorAll('p')].find(e=>e.textContent.includes('Contextualize o tema'));const r=document.createRange();r.selectNodeContents(x);r.collapse(false);p.focus();getSelection().removeAllRanges();getSelection().addRange(r)});
  await page.getByRole('button',{name:'Inserir citação autor-data',exact:true}).click();
  await page.locator('#a702-form [name=text]').fill('Paráfrase de teste');
  await page.locator('#a702-apply').click();
  await expect(page.locator('#paper [data-logos-citation715]')).toHaveCount(1);
  const linked=await page.locator('#paper').evaluate(p=>Array.from(p.querySelectorAll('[data-logos-source715]')).some(e=>JSON.parse(e.dataset.logosSource715).id===p.querySelector('[data-logos-citation715]').dataset.logosCitation715));
  expect(linked).toBe(true);
  await page.reload();
  await expect(page.locator('#paper [data-logos-source715]')).toHaveCount(2);
  await expect(page.locator('#paper [data-logos-citation715]')).toHaveCount(1);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('logos-library-v2')).docs.some(d=>d.html.includes('Texto original preservado.')))).toBe(true);
 });
 test('backup round trip, validation, collision protection and removal leave existing documents intact',async({page},testInfo)=>{
  await page.goto(url);
  await page.locator('#paper').fill('Texto de teste.');
  const a=source('SILVA, João','Silva','Primeira obra'),b=source('SILVA, João','Silva','Segunda obra');
  await open(page);await importFile(page,backup([a,b]));await expect(page.locator('#logos733-message')).toContainText('2 fonte(s) importada(s)');
  await importFile(page,backup([a]));await expect(page.locator('#logos733-message')).toContainText('1 já existente(s)');
  const old=await page.evaluate(()=>localStorage.getItem('logos-research-library-v1'));
  await importFile(page,backup([source('SOUZA, Ana','Souza','Obra válida'),{title:'incompleta'}]));
  await expect(page.locator('#logos733-message')).toContainText('Não foi possível concluir');
  expect(await page.evaluate(()=>localStorage.getItem('logos-research-library-v1'))).toBe(old);
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Exportar backup',exact:true}).click();const dl=await pending;
  expect(dl.suggestedFilename()).toBe('Logos-Biblioteca-de-Pesquisa.json');
  const file=testInfo.outputPath('fontes.json');await dl.saveAs(file);
  const {readFileSync}=await import('node:fs');expect(JSON.parse(readFileSync(file,'utf8'))).toEqual(backup(JSON.parse(old)));
  await page.getByRole('searchbox',{name:'Buscar fontes da biblioteca'}).fill('Primeira');
  await page.getByRole('button',{name:'Adicionar ao documento',exact:true}).click();
  await expect(page.locator('#paper [data-logos-source715]')).toHaveCount(1);
  await page.getByRole('searchbox',{name:'Buscar fontes da biblioteca'}).fill('Segunda');
  await page.getByRole('button',{name:'Adicionar ao documento',exact:true}).click();
  await expect(page.locator('#logos733-message')).toContainText('Conflito de chamada autor-data');
  await expect(page.locator('#paper [data-logos-source715]')).toHaveCount(1);
  const before=await page.locator('#paper').innerHTML();
  await page.getByRole('searchbox',{name:'Buscar fontes da biblioteca'}).fill('Primeira');
  page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Remover do acervo',exact:true}).click();
  await expect(page.locator('#logos733-message')).toContainText('apenas da biblioteca');
  expect(await page.locator('#paper').innerHTML()).toBe(before);
  await page.reload();await open(page);
  await expect(page.locator('#logos733-sources .logos733-source')).toHaveCount(1);
  await page.locator('#logos733-import-file').setInputFiles(file);
  await expect(page.locator('#logos733-message')).toContainText('1 fonte(s) importada(s)');
  await expect(page.locator('#logos733-sources .logos733-source')).toHaveCount(2);
  expect(await page.locator('#paper').innerHTML()).toBe(before);
 });
 test('existing reference section is reused, not a link in the table of contents',async({page})=>{
  await page.goto(url);
  await page.locator('#paper').evaluate(p=>{p.innerHTML='<div data-logos-toc="1"><p>SUMÁRIO</p><p><a href="#refs">REFERÊNCIAS</a></p></div><h1>INTRODUÇÃO</h1><p>Texto original.</p><p id="refs"><strong>REFERÊNCIAS</strong></p><p>ZEBRA, Z. Obra manual.</p><h1>APÊNDICE A</h1><p>Material preservado.</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});
  await open(page);await importFile(page,backup([source('ALMEIDA, Ana','Almeida','Obra nova')]));
  await page.getByRole('button',{name:'Adicionar ao documento',exact:true}).click();
  await expect(page.locator('#paper #refs + [data-logos-refs715] [data-logos-source715]')).toHaveCount(1);
  await expect(page.locator('#paper [data-logos-toc] a')).toHaveText('REFERÊNCIAS');
  await expect(page.locator('#paper > h1')).toHaveCount(2);
  await expect(page.locator('#paper > p').last()).toHaveText('Material preservado.');
 });
});
test.describe('Biblioteca de pesquisa — iPad',()=>{
 test.use({...ipadPro});
 test('library opens, searches and adds a source in portrait without viewport overflow',async({page})=>{
  await page.setViewportSize({width:834,height:1194});await page.goto(url);
  await page.getByRole('button',{name:'Logos Academic',exact:true}).click();
  await page.getByRole('button',{name:'Biblioteca de pesquisa',exact:true}).click();
  await page.locator('#logos733-import-file').setInputFiles({name:'fontes.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'logos-research-library',version:1,sources:[{kind:'Livro',author:'LIMA, Ana',call:'Lima',title:'Pesquisa qualitativa',year:'2024'}]}))});
  await expect(page.locator('#logos733-sources .logos733-source')).toHaveCount(1);
  await page.getByRole('searchbox',{name:'Buscar fontes da biblioteca'}).fill('qualitativa');
  await page.getByRole('button',{name:'Adicionar ao documento',exact:true}).click();
  await expect(page.locator('#paper [data-logos-source715]')).toContainText('Pesquisa qualitativa');
  const bounds=await page.locator('#academic702-dialog').boundingBox();expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(835);
  await page.getByRole('button',{name:'Fechar',exact:true}).click();
  await page.reload();await expect(page.locator('#paper [data-logos-source715]')).toHaveCount(1);
 });
});

test.describe('Mac 7.3.20 compact chrome',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 test('header stays at 22 px and footer at 26 px in desktop and compact window sizes',async({page})=>{
  await page.goto(url);
  for(const width of [1440,1100,900]){
   await page.setViewportSize({width,height:800});
   const result=await page.evaluate(()=>{const get=id=>document.getElementById(id);const b=e=>e.getBoundingClientRect();const header=document.querySelector('body > header'),footer=document.querySelector('body > footer'),w=document.querySelector('main.workspace');const f=b(footer),h=b(header);const controls=['count','status','zoom','z','zoomMinus','zoomPlus','mac73-zoom-reset','logos726-density','logos7211-view','focusMode','logos722-open','logos7219-backup','logos7210-pageinfo','update703','logos714-credit'].map(id=>({id,rect:b(get(id)).toJSON()}));return {header:h.height,footer:f.height,footerTop:f.top,footerBottom:f.bottom,workspace:b(w).height,root:document.documentElement.scrollWidth,viewport:innerWidth,controls}});
   expect(result.header).toBe(22);expect(result.footer).toBe(26);expect(result.footerBottom).toBe(800);expect(result.root).toBeLessThanOrEqual(width+1);expect(result.workspace).toBeGreaterThan(300);
   for(const item of result.controls){if(item.rect.width===0)continue;expect(item.rect.top).toBeGreaterThanOrEqual(result.footerTop-1);expect(item.rect.bottom).toBeLessThanOrEqual(result.footerBottom+1)}
   if(width>=1100)expect(result.controls.find(x=>x.id==='logos714-credit').rect.right).toBeLessThanOrEqual(width+1)
  }
  await page.locator('#logos726-density').click();await expect(page.locator('#fontbar')).toBeHidden();
  await page.locator('#logos726-density').click();await expect(page.locator('#fontbar')).toBeVisible();
 });
 test('one header/footer command edits both fields, preserves page numbers and leaves academic notes separate',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);const button=page.getByRole('button',{name:'Cabeçalho e rodapé',exact:true});
  await expect(button).toHaveCount(1);await expect(button).toBeVisible();await expect(button.locator('svg')).toHaveCount(1);
  await expect(page.locator('#logos-header694,#logos-footer694,#p700-header,#p700-footer')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Nota de rodapé acadêmica',exact:true})).toBeVisible();
  await page.locator('#premium700-toggle').click();await expect(page.locator('#premium700')).toBeVisible();
  await expect(page.locator('#premium700 #p700-preview')).toBeVisible();
  await button.click();await expect(page.locator('#layout66-dialog')).toBeVisible();
  await page.locator('#l66h').fill('Cabeçalho de teste Mac');await page.locator('#l66f').fill('Rodapé de teste Mac');
  await page.locator('#l66n').check();await page.locator('#l66pos').selectOption('bottom');await page.locator('#l66align').selectOption('right');
  await page.locator('#l66apply').click();await page.reload();await button.click();
  await expect(page.locator('#l66h')).toHaveValue('Cabeçalho de teste Mac');await expect(page.locator('#l66f')).toHaveValue('Rodapé de teste Mac');
  await expect(page.locator('#l66n')).toBeChecked();await expect(page.locator('#l66pos')).toHaveValue('bottom');await expect(page.locator('#l66align')).toHaveValue('right');
  await page.locator('#l66h').fill('Alteração cancelada');await page.locator('#l66cancel').click();
  await button.click();await expect(page.locator('#l66h')).toHaveValue('Cabeçalho de teste Mac');await page.locator('#l66cancel').click();
  expect(errors).toEqual([]);
 });
});

test.describe('Academic 7.3.20 regression',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 const open=async page=>page.getByRole('button',{name:'Logos Academic',exact:true}).click();
 const cite=async page=>page.getByRole('button',{name:'Inserir citação autor-data',exact:true}).click();
 const selectText=async(page,selector,start,end)=>page.locator(selector).evaluate((e,[a,b])=>{const r=document.createRange();r.setStart(e.firstChild,a);r.setEnd(e.firstChild,b);const p=document.querySelector('#paper');p.focus();getSelection().removeAllRanges();getSelection().addRange(r)},[start,end]);
 const register=async page=>{for(const [k,v] of Object.entries({author:'SILVA, João; SOUZA, Ana',call:'Silva; Souza',title:'Obra de teste',year:'2024',place:'Recife',publisher:'Editora de teste'}))await page.locator('#a702-form [name='+k+']').fill(v);await page.locator('#a702-apply').click()};
 test('author-date citation prompts for a source, preserves the selected text and links the registered work',async({page})=>{
  await page.goto(url);await page.locator('#paper').evaluate(p=>{p.innerHTML='<p id="test-phrase"><b>Texto original</b> permanece.</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});await open(page);
  await selectText(page,'#test-phrase b',0,14);
  await cite(page);await expect(page.locator('#academic702-dialog')).toContainText('Cadastre primeiro');
  await page.locator('#academic702-dialog').getByRole('button',{name:'Cadastrar fonte ABNT',exact:true}).click();await register(page);
  await expect(page.locator('#logos735-cite-preview')).toContainText('(Silva; Souza, 2024)');
  await expect(page.locator('#a702-form [name=placement]')).toHaveValue('Preservar texto e inserir depois');
  await page.locator('#a702-apply').click();
  await expect(page.locator('#test-phrase b')).toContainText('Texto original');
  await expect(page.locator('#test-phrase')).toContainText('Texto original (Silva; Souza, 2024)');
  await expect(page.locator('#test-phrase')).toContainText('permanece.');
  const linked=await page.locator('#paper').evaluate(p=>JSON.parse(p.querySelector('[data-logos-source715]').dataset.logosSource715).id===p.querySelector('[data-logos-citation715]').dataset.logosCitation715);
  expect(linked).toBe(true);await page.reload();await expect(page.locator('#paper [data-logos-citation715]')).toContainText('(Silva; Souza, 2024)');
 });
 test('direct citation validates before closing and long citation preserves surrounding paragraph text',async({page})=>{
  await page.goto(url);await page.locator('#paper').evaluate(p=>{p.innerHTML='<p id="test-split">ANTES TRECHO DE TESTE DEPOIS</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});await open(page);
  await page.getByRole('button',{name:'Cadastrar fonte ABNT',exact:true}).click();await register(page);
  await selectText(page,'#test-split',6,21);await cite(page);
  await page.locator('#a702-form [name=kind]').selectOption('Direta longa (mais de 3 linhas)');
  await page.locator('#a702-form [name=page]').fill('42');
  page.once('dialog',d=>d.accept());await page.locator('#a702-apply').click();
  await expect(page.locator('#a702-form')).toBeVisible();await expect(page.locator('#a702-form [name=page]')).toHaveValue('42');
  await page.locator('#a702-form [name=placement]').selectOption('Substituir seleção explicitamente');
  await expect(page.locator('#logos735-cite-preview')).toContainText('TRECHO DE TESTE');
  await page.locator('#a702-apply').click();
  await expect(page.locator('#paper > blockquote[data-logos-citation715]')).toContainText('TRECHO DE TESTE (Silva; Souza, 2024, p. 42)');
  await expect(page.locator('#test-split')).toHaveText('ANTES ');
  await expect(page.locator('#paper > blockquote + p')).toContainText('DEPOIS');
  await expect(page.locator('#paper > blockquote + p')).not.toHaveAttribute('id','test-split');
  await page.reload();await expect(page.locator('#paper > blockquote[data-logos-citation715]')).toHaveCount(1);
 });
 test('table of contents computes estimated sheets, updates titles and preserves a single navigable index',async({page})=>{
  await page.goto(url);await page.locator('#paper').evaluate(p=>{p.innerHTML='<div data-logos-toc="1"><p>SUMÁRIO</p></div><div data-page-break="1"></div><h1>1 INTRODUÇÃO</h1><p>Texto da introdução.</p><div data-page-break="1"></div><h1>2 METODOLOGIA</h1><p>Texto da metodologia.</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});await open(page);
  await page.getByRole('button',{name:'Sumário por títulos',exact:true}).click();const toc=page.locator('#paper [data-logos-toc]');
  await expect(toc.locator('[data-logos-toc-page]')).toHaveText(['2','3']);
  const links=toc.locator('a');await expect(links).toHaveText(['1 INTRODUÇÃO','2 METODOLOGIA']);
  await page.locator('#paper h1').last().evaluate(e=>{e.textContent='2 MÉTODO';e.dispatchEvent(new Event('input',{bubbles:true}))});
  await page.getByRole('button',{name:'Sumário por títulos',exact:true}).click();await expect(toc).toHaveCount(1);await expect(links.last()).toHaveText('2 MÉTODO');await expect(toc.locator('[data-logos-toc-page]')).toHaveText(['2','3']);
  await links.last().click();
  const nav=await page.evaluate(()=>{const link=document.querySelector('[data-logos-toc] a:last-of-type');const links=[...document.querySelectorAll('[data-logos-toc] a')];return links.every(a=>document.getElementById(a.getAttribute('href').slice(1)))});
  expect(nav).toBe(true);
  await page.reload();await expect(page.locator('#paper [data-logos-toc-page]')).toHaveText(['2','3']);
 });
 test('one academic assistant exposes full project and individual elements without duplicate toolbar commands',async({page})=>{
  await page.goto(url);await page.locator('#paper').fill('Documento que permanece.');await open(page);
  await expect(page.getByRole('button',{name:'Assistente acadêmico',exact:true})).toHaveCount(1);
  await expect(page.getByRole('button',{name:'Elementos acadêmicos',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Estrutura acadêmica',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Assistente acadêmico',exact:true}).click();await expect(page.locator('#logos735-assistant button')).toHaveCount(5);
  await page.locator('#logos735-assistant button').filter({hasText:'Inserir elemento acadêmico'}).click();
  await page.locator('#a702-form [name=part]').selectOption('Resumo');await page.locator('#a702-form [name=summary]').fill('Resumo informado pelo pesquisador.');await page.locator('#a702-apply').click();
  await expect(page.locator('#paper')).toContainText('Documento que permanece.');await expect(page.locator('#paper')).toContainText('Resumo informado pelo pesquisador.');
 });
});

test.describe('Montador inteligente Academic 7.3.20',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 async function openBuilder(page){
  await page.getByRole('button',{name:'Logos Academic',exact:true}).click();
  await page.getByRole('button',{name:'Assistente acadêmico',exact:true}).click();
  await page.locator('#logos735-assistant button').filter({hasText:'Montador inteligente'}).click()
 }
 async function create(page){
  await openBuilder(page);
  for(const [k,v] of Object.entries({institution:'Universidade de teste',author:'Pesquisador Teste',title:'Educação e pesquisa',city:'Recife',year:'2026'}))await page.locator('#a702-form [name='+k+']').fill(v);
  await page.locator('#a702-apply').click();await expect(page.locator('#logos736-builder')).toBeVisible()
 }
 const nav=(page,txt)=>page.locator('#logos736-nav button').filter({hasText:txt});
 test('live project creates repeated academic fields, chapters, nested sections and a single updated contents',async({page})=>{
  await page.goto(url);await page.locator('#paper').fill('Documento anterior preservado.');
  await create(page);
  await expect(page.locator('#paper [data-logos-builder-field="author"]')).toHaveCount(3);
  await page.locator('#logos736-field-author').fill('Autora Atualizada');
  await expect(page.locator('#paper [data-logos-builder-field="author"]')).toHaveText(['Autora Atualizada','Autora Atualizada','Autora Atualizada']);
  await page.locator('#logos736-field-title').fill('Pesquisa revisada');
  await expect(page.locator('#name')).toHaveValue('Pesquisa revisada');
  await expect(page.locator('#paper [data-logos-builder-field="title"]')).toHaveText(['Pesquisa revisada','Pesquisa revisada','Pesquisa revisada']);
  await nav(page,'Resumo e abstract').click();
  await page.locator('#logos736-field-summary').fill('Resumo produzido pelo pesquisador.');
  await page.locator('#logos736-field-keywords').fill('educação; filosofia');
  await expect(page.locator('#paper [data-logos-builder-field="summary"]')).toHaveText('Resumo produzido pelo pesquisador.');
  await nav(page,'1 INTRODUÇÃO').click();
  await page.locator('#logos736-section-body').fill('Contextualização do trabalho.');
  await page.locator('#logos736-add-chapter').click();
  await page.locator('#logos736-section-title').fill('REFERENCIAL TEÓRICO');
  await page.locator('#logos736-section-body').fill('Primeiro parágrafo.\nSegundo parágrafo.');
  await page.locator('#logos736-add-sub').click();
  await page.locator('#logos736-section-title').fill('Fundamentos');
  await page.locator('#logos736-section-body').fill('Texto do subtítulo.');
  await page.locator('#logos736-add-sub').click();
  await page.locator('#logos736-section-title').fill('Definições');
  await page.locator('#logos736-section-body').fill('Definição elaborada.');
  await expect(page.locator('#paper h2[data-logos-builder-kind="sub"]')).toHaveText('2.1 Fundamentos');
  await expect(page.locator('#paper h3[data-logos-builder-kind="sub"]')).toHaveText('2.1.1 Definições');
  await page.locator('#logos736-manual-page').fill('17');
  await expect(page.locator('#paper [data-logos-toc] a')).toHaveText(['1 INTRODUÇÃO','2 REFERENCIAL TEÓRICO','2.1 Fundamentos','2.1.1 Definições','3 METODOLOGIA','4 CONCLUSÃO','REFERÊNCIAS']);
  const manual=page.locator('#paper [data-logos-toc-row]').filter({hasText:'2.1.1 Definições'}).locator('[data-logos-toc-page]');
  await expect(manual).toHaveText('17');await expect(page.locator('#logos736-toc-preview')).toContainText('Definições');
  await page.locator('#logos736-add-appendix').click();await page.locator('#logos736-section-title').fill('ENTREVISTA');
  await page.locator('#logos736-add-annex').click();await page.locator('#logos736-section-title').fill('DOCUMENTO');
  await expect(page.locator('#paper [data-logos-toc] a').last()).toHaveText('ANEXO A — DOCUMENTO');
  await expect(page.locator('#paper [data-logos-toc]')).toHaveCount(1);
  await page.locator('#logos736-close').click();await page.reload();await openBuilder(page);
  await expect(page.locator('#logos736-field-author')).toHaveValue('Autora Atualizada');
  await nav(page,'2 REFERENCIAL TEÓRICO').click();await expect(page.locator('#logos736-section-body')).toHaveValue('Primeiro parágrafo.\nSegundo parágrafo.');
  await expect(page.locator('#paper [data-logos-toc]')).toHaveCount(1);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('logos-library-v2')).docs.some(d=>d.html.includes('Documento anterior preservado.')))).toBe(true);
 });
 test('citation and footnote routes preserve rich content; automatic pages resume when manual override is cleared',async({page})=>{
  await page.goto(url);await create(page);
  await nav(page,'1 INTRODUÇÃO').click();await page.locator('#logos736-section-body').fill('Texto da introdução.');
  await page.locator('#logos736-manual-page').fill('55');
  const introPage=page.locator('#paper [data-logos-toc-row]').filter({hasText:'1 INTRODUÇÃO'}).locator('[data-logos-toc-page]');
  await expect(introPage).toHaveText('55');await page.locator('#logos736-manual-page').fill('');
  await expect(introPage).toHaveText(/^\d+$/);await expect(introPage).not.toHaveText('55');
  await page.locator('#logos736-builder').getByRole('button',{name:'Citação autor-data',exact:true}).click();
  await page.locator('#academic702-dialog').getByRole('button',{name:'Cadastrar fonte ABNT',exact:true}).click();
  for(const [k,v] of Object.entries({author:'SILVA, João',call:'Silva',title:'Obra de teste',year:'2024'}))await page.locator('#a702-form [name='+k+']').fill(v);
  await page.locator('#a702-apply').click();await page.locator('#a702-apply').click();
  await expect(page.locator('#paper [data-logos-citation715]')).toContainText('(Silva, 2024)');
  await openBuilder(page);await nav(page,'1 INTRODUÇÃO').click();
  await expect(page.locator('#logos736-section-body')).toHaveAttribute('readonly','');
  page.once('dialog',d=>d.accept('Nota de pesquisa.'));
  await page.locator('#logos736-builder').getByRole('button',{name:'Nota de rodapé',exact:true}).click();
  await expect(page.locator('#paper [data-note]')).toContainText('Nota de pesquisa.');
  await expect(page.locator('#paper [data-logos-citation715]')).toHaveCount(1);
  await page.reload();await expect(page.locator('#paper [data-note]')).toHaveCount(1);await expect(page.locator('#paper [data-logos-source715]')).toHaveCount(1)
 });
});
test.describe('Montador Academic iPad',()=>{
 test.use({...ipadPro});
 test('portrait builder remains usable and saves live structure',async({page})=>{
  await page.setViewportSize({width:834,height:1194});await page.goto(url);
  await page.getByRole('button',{name:'Logos Academic',exact:true}).click();
  await page.getByRole('button',{name:'Assistente acadêmico',exact:true}).click();
  await page.locator('#logos735-assistant button').filter({hasText:'Montador inteligente'}).click();
  await page.locator('#a702-form [name=title]').fill('Trabalho no iPad');await page.locator('#a702-apply').click();
  await expect(page.locator('#logos736-builder')).toBeVisible();await page.locator('#logos736-add-chapter').click();await page.locator('#logos736-section-title').fill('CAPÍTULO DE TESTE');
  await expect(page.locator('#paper [data-logos-toc]')).toContainText('CAPÍTULO DE TESTE');
  const b=await page.locator('#academic702-dialog').boundingBox();expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(835);
  await page.locator('#logos736-close').click();await page.reload();await expect(page.locator('#paper')).toContainText('CAPÍTULO DE TESTE')
 });
});

test.describe('Sumário direto 7.3.20',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 test('opens directly without registration, creates chapter and subtitle, and persists',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));let prompts=0;page.on('dialog',d=>{prompts++;d.dismiss()});
  await page.goto(url);
  await page.getByRole('button',{name:'Logos Academic',exact:true}).click();
  await page.getByRole('button',{name:'Montar sumário',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Montar sumário — capítulos e subtítulos'})).toBeVisible();
  await expect(page.locator('#a702-form')).toHaveCount(0);
  await expect(page.locator('#logos736-nav')).not.toContainText('Dados do trabalho');
  await page.locator('#logos736-add-chapter').click();
  await page.locator('#logos736-section-title').fill('FUNDAMENTAÇÃO TEÓRICA');
  await page.locator('#logos736-add-sub').click();
  await page.locator('#logos736-section-title').fill('Contexto histórico');
  await page.locator('#logos736-manual-page').fill('12');
  await expect(page.locator('#paper [data-logos-toc] a')).toHaveText(['1 INTRODUÇÃO','2 FUNDAMENTAÇÃO TEÓRICA','2.1 Contexto histórico','3 CONCLUSÃO','REFERÊNCIAS']);
  await expect(page.locator('#paper [data-logos-toc-row]').filter({hasText:'Contexto histórico'}).locator('[data-logos-toc-page]')).toHaveText('12');
  await page.locator('#logos736-close').click();await page.reload();
  await page.getByRole('button',{name:'Logos Academic',exact:true}).click();await page.getByRole('button',{name:'Montar sumário',exact:true}).click();
  await expect(page.locator('#logos736-nav')).toContainText('2.1 Contexto histórico');
  expect(prompts).toBe(0);expect(errors).toEqual([]);
 });
 test('preserves nonempty documents; cancellation is non-destructive',async({page})=>{
  await page.goto(url);await page.locator('#paper').fill('Documento anterior que deve ser preservado.');
  await page.getByRole('button',{name:'Logos Academic',exact:true}).click();await page.getByRole('button',{name:'Montar sumário',exact:true}).click();
  await expect(page.locator('#logos737-start')).toBeVisible();await page.getByRole('button',{name:'Cancelar',exact:true}).click();
  await expect(page.locator('#paper')).toContainText('Documento anterior que deve ser preservado.');
  await page.getByRole('button',{name:'Montar sumário',exact:true}).click();await page.locator('#logos737-start').click();
  await expect(page.locator('#logos736-builder')).toBeVisible();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('logos-library-v2')).docs.some(d=>d.html.includes('Documento anterior que deve ser preservado.')))).toBe(true);
 });
});

test.describe('Logos 7.3.20 file center',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 const dialog=page=>page.locator('#logos738-files');
 const row=(page,name)=>page.locator('#entries .logos738-row').filter({has:page.getByRole('button',{name,exact:true})});
 const quick=(page,key)=>page.locator('#logos738-quick-'+key).click();
 test('save destination, folder browsing, rename, move, duplicate and trash restoration persist',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
  await page.locator('#paper').fill('Texto original preservado.');
  await quick(page,'save');await dialog(page).locator('#logos738-save-name').fill('Pesquisa Inicial');
  await dialog(page).locator('#logos738-save-folder').selectOption('f1');
  await dialog(page).getByRole('button',{name:'Salvar',exact:true}).click();
  await expect(page.locator('#status')).toContainText('Trabalhos acadêmicos');
  await quick(page,'library');await expect(row(page,'Pesquisa Inicial')).toBeVisible();
  await page.getByRole('button',{name:'Nova pasta',exact:true}).click();await dialog(page).locator('#logos738-folder-name').fill('Dissertação');await dialog(page).getByRole('button',{name:'Criar pasta',exact:true}).click();
  await row(page,'📁 Dissertação').getByRole('button',{name:'Abrir pasta',exact:true}).click();
  await expect(page.locator('#pathLabel')).toContainText('Dissertação');
  await expect(page.locator('#logos738-location')).toContainText('Trabalhos acadêmicos');
  await page.getByRole('button',{name:'Todos os documentos',exact:true}).click();
  await row(page,'Pesquisa Inicial').getByRole('button',{name:'Mover',exact:true}).click();
  await dialog(page).locator('#logos738-move-folder').selectOption({label:'Meus documentos › Trabalhos acadêmicos › Dissertação'});
  await dialog(page).getByRole('button',{name:'Mover',exact:true}).click();
  await row(page,'Pesquisa Inicial').getByRole('button',{name:'Renomear',exact:true}).click();
  await dialog(page).locator('#logos738-doc-name').fill('Pesquisa Revisada');await dialog(page).getByRole('button',{name:'Salvar nome',exact:true}).click();
  await row(page,'Pesquisa Revisada').getByRole('button',{name:'Duplicar',exact:true}).click();
  await row(page,'Pesquisa Revisada — cópia').getByRole('button',{name:'Lixeira',exact:true}).click();
  await dialog(page).getByRole('button',{name:'Mover para lixeira',exact:true}).click();
  await page.getByRole('button',{name:'Lixeira (1)',exact:true}).click();
  await expect(page.locator('#entries')).toContainText('Pesquisa Revisada — cópia');await page.getByRole('button',{name:'Restaurar',exact:true}).click();
  await page.getByRole('button',{name:'Todos os documentos',exact:true}).click();await row(page,'Pesquisa Revisada — cópia').getByRole('button',{name:'Abrir',exact:true}).click();
  await expect(page.locator('#paper')).toHaveText('Texto original preservado.');await page.reload();await expect(page.locator('#name')).toHaveValue('Pesquisa Revisada — cópia');
  const docs=await page.evaluate(()=>JSON.parse(localStorage.getItem('logos-library-v2')).docs);expect(docs.filter(d=>d.name.startsWith('Pesquisa Revisada'))).toHaveLength(2);expect(docs[0].folder).not.toBe('root');expect(errors).toEqual([]);
 });
 test('native editable export/import preserves hierarchy, page settings and book content',async({page},testInfo)=>{
  await page.goto(url);await page.locator('#name').fill('Pesquisa: teste');
  await page.evaluate(()=>{const p=document.querySelector('#paper');p.innerHTML='<h1 id="cap1">1 INTRODUÇÃO</h1><p><strong>Texto em negrito</strong></p><h2 id="sub1" data-logos-builder-kind="sub">1.1 Contexto</h2><div data-page-break="1"></div><p>Outra folha</p>';p.style.setProperty('--orientation','Paisagem');p.style.width='29.7cm';p.style.minHeight='21cm';p.style.setProperty('--logos-header','Meu%20cabe%C3%A7alho');syncPage();save()});
  await quick(page,'export');await expect(dialog(page)).toContainText('Documento Logos (.logos.json)');
  const pending=page.waitForEvent('download');await dialog(page).locator('#logos738-export-native').click();const download=await pending;
  expect(download.suggestedFilename()).toBe('Pesquisa_ teste.logos.json');const path=testInfo.outputPath('roundtrip.logos.json');await download.saveAs(path);
  const {readFileSync}=await import('node:fs');const data=JSON.parse(readFileSync(path,'utf8'));expect(data.format).toBe('logos-document');expect(data.html).toContain('data-logos-builder-kind');
  await quick(page,'open');await expect(dialog(page).locator('#logos738-pick-file')).toBeVisible();
  const choose=page.waitForEvent('filechooser');await dialog(page).locator('#logos738-pick-file').click();const picker=await choose;await picker.setFiles(path);
  await expect(page.locator('#paper h2')).toHaveText('1.1 Contexto');await expect(page.locator('#paper strong')).toHaveText('Texto em negrito');await expect(page.locator('#paper [data-page-break]')).toHaveCount(1);
  await expect(page.locator('#orientation')).toHaveValue('Paisagem');
  expect(await page.evaluate(()=>layoutMeta().header)).toBe('Meu cabeçalho');
  await page.reload();await expect(page.locator('#paper h2')).toHaveText('1.1 Contexto');
 });
 test('import TXT and formatted HTML; invalid native file leaves active document intact',async({page})=>{
  await page.goto(url);await page.locator('#paper').fill('Primeiro documento');
  await page.locator('#file').setInputFiles({name:'texto.txt',mimeType:'text/plain',buffer:Buffer.from('Primeira linha\nSegunda linha')});
  await expect(page.locator('#paper p')).toHaveText(['Primeira linha','Segunda linha']);
  await page.locator('#file').setInputFiles({name:'falso.logos.json',mimeType:'application/json',buffer:Buffer.from('{"format":"invalid"}')});
  await expect(dialog(page)).toContainText('Arquivo Logos inválido');await dialog(page).getByRole('button',{name:'Fechar',exact:true}).click();
  await expect(page.locator('#paper')).toContainText('Segunda linha');
  await page.locator('#file').setInputFiles({name:'formatado.html',mimeType:'text/html',buffer:Buffer.from('<html><body><h1>Texto importado</h1><p><b>Negrito</b></p><script>alert("bad")</script></body></html>')});
  await expect(page.locator('#paper h1')).toHaveText('Texto importado');await expect(page.locator('#paper b')).toHaveText('Negrito');await expect(page.locator('#paper script')).toHaveCount(0);
 });
 test('HTML/TXT downloads have expected content and PDF opens the print action',async({page},testInfo)=>{
  await page.goto(url);await page.locator('#paper').evaluate(el=>{el.innerHTML='<h1>Título exportado</h1><p><strong>Conteúdo</strong></p>';el.dispatchEvent(new Event('input',{bubbles:true}))});
  const {readFileSync}=await import('node:fs');
  for(const [format,extension,expected] of [['html','html','<strong>Conteúdo</strong>'],['txt','txt','Conteúdo']]){
   await quick(page,'export');const pending=page.waitForEvent('download');await dialog(page).locator('#logos738-export-'+format).click();const download=await pending;expect(download.suggestedFilename()).toMatch(new RegExp('\\.'+extension+'$'));const path=testInfo.outputPath('export.'+extension);await download.saveAs(path);expect(readFileSync(path,'utf8')).toContain(expected)
  }
  await page.evaluate(()=>{window.__printInvoked=false;window.print=()=>{window.__printInvoked=true}});await quick(page,'export');await dialog(page).locator('#logos738-export-pdf').click();expect(await page.evaluate(()=>window.__printInvoked)).toBe(true);
 });
 test('backup includes unsaved draft; imported backup makes copies instead of overwriting',async({page},testInfo)=>{
  await page.goto(url);await page.locator('#name').fill('Rascunho sem arquivo');await page.locator('#paper').fill('Rascunho incluído no backup');
  await quick(page,'export');const pending=page.waitForEvent('download');await dialog(page).locator('#logos738-export-backup').click();const download=await pending;expect(download.suggestedFilename()).toMatch(/^Logos-Backup-.*\.json$/);const path=testInfo.outputPath('backup.json');await download.saveAs(path);
  const {readFileSync}=await import('node:fs');const data=JSON.parse(readFileSync(path,'utf8'));expect(data.draft.html).toContain('Rascunho incluído no backup');
  await page.locator('#paper').fill('Documento atual não deve ser alterado');
  await page.locator('#backupFile').setInputFiles(path);await expect(page.locator('#pathLabel')).toContainText('Backup importado');
  await expect(page.locator('#entries')).toContainText('Rascunho sem arquivo');
  await page.getByRole('button',{name:'Voltar ao editor',exact:true}).click();await expect(page.locator('#paper')).toHaveText('Documento atual não deve ser alterado');
 });
 test('failed folder creation rolls back and preserves open document',async({page})=>{
  await page.goto(url);await page.locator('#paper').fill('Conteúdo protegido.');await quick(page,'library');await page.getByRole('button',{name:'Nova pasta',exact:true}).click();await dialog(page).locator('#logos738-folder-name').fill('Pasta impossível');
  await page.evaluate(()=>{window.__origSet=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('quota simulated')}});
  await dialog(page).getByRole('button',{name:'Criar pasta',exact:true}).click();await expect(dialog(page).locator('.logos738-feedback')).toContainText('Não foi possível salvar');
  await page.evaluate(()=>{Storage.prototype.setItem=window.__origSet});await dialog(page).getByRole('button',{name:'Cancelar',exact:true}).click();await expect(page.locator('#logos738-folders')).not.toContainText('Pasta impossível');await page.getByRole('button',{name:'Voltar ao editor',exact:true}).click();await expect(page.locator('#paper')).toHaveText('Conteúdo protegido.');
 });
});
test.describe('Logos 7.2.66 library iPad',()=>{
 test.use({...ipadPro,viewport:{width:834,height:1194}});
 test('library and export dialog fit the viewport',async({page})=>{
  await page.goto(url);await page.locator('#logos738-quick-library').click();await expect(page.getByRole('heading',{name:'Minhas pastas',exact:true})).toBeVisible();
  const fits=await page.locator('#library').evaluate(el=>el.scrollWidth<=el.clientWidth+1);expect(fits).toBe(true);
  await page.getByRole('button',{name:'Voltar ao editor',exact:true}).click();await page.locator('#logos738-quick-export').click();const b=await page.locator('#logos738-files').boundingBox();expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(835)
 });
});

test.describe('Logos 7.3.20 save center and receipt',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 const menu=page=>page.locator('#logos738-files'),saveButton=page=>page.locator('#logos738-quick-save'),toast=page=>page.locator('#logos739-save-toast');
 async function firstSave(page){await page.locator('#paper').fill('Primeiro texto');await saveButton(page).click();await expect(menu(page).locator('#logos739-save-receipt')).toHaveAttribute('data-state','neutral');await expect(menu(page).getByRole('button',{name:'Salvar como',exact:true})).toBeVisible();await expect(menu(page).getByRole('button',{name:'Exportar',exact:true})).toBeVisible();await menu(page).locator('#logos738-save-name').fill('Documento original');await menu(page).locator('#logos738-save-folder').selectOption('f1');await menu(page).getByRole('button',{name:'Salvar',exact:true}).click();await expect(toast(page)).toBeVisible();await expect(toast(page)).toContainText('Documento salvo');await expect(saveButton(page)).toHaveAttribute('data-save-state','success')}
 test('first save confirms only after choosing destination; saved click opens three options and confirms again',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await firstSave(page);
  await page.locator('#paper').fill('Conteúdo revisado');await expect(saveButton(page)).not.toHaveAttribute('data-save-state','success');
  await saveButton(page).click();await expect(menu(page).getByRole('heading',{name:'Salvar e exportar'})).toBeVisible();
  await expect(menu(page).locator('#logos739-save-receipt')).toHaveAttribute('data-state','success');
  await expect(menu(page).locator('#logos739-save-receipt')).toContainText('Trabalhos acadêmicos');
  for(const label of ['Salvar','Salvar como','Exportar'])await expect(menu(page).getByRole('button',{name:label,exact:true})).toBeVisible();
  await menu(page).getByRole('button',{name:'Salvar',exact:true}).click();await expect(menu(page)).toBeHidden();await expect(toast(page)).toContainText('Documento salvo');
  await page.reload();await expect(page.locator('#paper')).toHaveText('Conteúdo revisado');expect(errors).toEqual([])
 });
 test('save as preserves original; export choice opens formats; shortcut saves without dialog',async({page})=>{
  await page.goto(url);await firstSave(page);
  await saveButton(page).click();await menu(page).getByRole('button',{name:'Salvar como',exact:true}).click();
  await menu(page).locator('#logos738-save-name').fill('Cópia acadêmica');await menu(page).locator('#logos738-save-folder').selectOption('f2');await menu(page).getByRole('button',{name:'Salvar cópia',exact:true}).click();
  await expect(toast(page)).toContainText('Cópia salva');await expect(page.locator('#name')).toHaveValue('Cópia acadêmica');
  const docs=await page.evaluate(()=>JSON.parse(localStorage.getItem('logos-library-v2')).docs);expect(docs.some(d=>d.name==='Documento original'&&d.folder==='f1')).toBe(true);expect(docs.some(d=>d.name==='Cópia acadêmica'&&d.folder==='f2')).toBe(true);
  await saveButton(page).click();await menu(page).getByRole('button',{name:'Exportar',exact:true}).click();await expect(menu(page).getByRole('heading',{name:'Exportar documento'})).toBeVisible();await expect(menu(page).locator('#logos738-export-native')).toBeVisible();await menu(page).getByRole('button',{name:'Fechar',exact:true}).click();
  await page.locator('#paper').fill('Alteração via atalho');await page.keyboard.press('Meta+s');await expect(menu(page)).toBeHidden();await expect(toast(page)).toContainText('Documento salvo');
  await page.reload();await expect(page.locator('#paper')).toHaveText('Alteração via atalho');
 });
 test('storage failure never displays a false check mark',async({page})=>{
  await page.goto(url);await firstSave(page);await page.locator('#paper').fill('Texto protegido');
  await page.evaluate(()=>{window.__storageSet739=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('quota simulated')}});
  try{await saveButton(page).click();await expect(menu(page).locator('#logos739-save-receipt')).toHaveAttribute('data-state','error');await expect(menu(page).locator('#logos739-save-receipt')).toContainText('Não foi possível salvar');await expect(saveButton(page)).toHaveAttribute('data-save-state','error');await expect(menu(page).getByRole('button',{name:'Exportar',exact:true})).toBeVisible();await menu(page).getByRole('button',{name:'Fechar',exact:true}).click();await expect(page.locator('#paper')).toHaveText('Texto protegido')}finally{await page.evaluate(()=>{Storage.prototype.setItem=window.__storageSet739})}
  await saveButton(page).click();await expect(menu(page).locator('#logos739-save-receipt')).toHaveAttribute('data-state','success');
 });
});
test.describe('iPad save center',()=>{
 test.use({...ipadPro,viewport:{width:834,height:1194}});
 test('first-save actions stay in viewport and confirmation is visible',async({page})=>{
  await page.goto(url);await page.locator('#paper').fill('Texto iPad');await page.locator('#logos738-quick-save').click();const m=page.locator('#logos738-files');
  for(const label of ['Salvar','Salvar como','Exportar'])await expect(m.getByRole('button',{name:label,exact:true})).toBeVisible();
  const b=await m.boundingBox();expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(835);
  await m.locator('#logos738-save-name').fill('Trabalho iPad');await m.getByRole('button',{name:'Salvar',exact:true}).click();await expect(page.locator('#logos739-save-toast')).toContainText('Documento salvo');
 });
});

test.describe('Logos 7.3.20 text previews and split font color',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 test('page thumbnails include plain text and continuations of long paragraphs, and refresh after changes',async({page})=>{
  await page.goto(url);
  await page.locator('#paper').evaluate(p=>{p.replaceChildren(document.createTextNode('Texto direto sem parágrafo.'));const para=document.createElement('p');para.textContent=Array.from({length:500},(_,i)=>'Palavra'+i+' conteúdo de pesquisa.').join(' ');p.append(para);p.dispatchEvent(new Event('input',{bubbles:true}))});
  const previews=page.locator('#logos-nav683 .logos740-thumb-text');
  await expect(previews.first()).toContainText('Texto direto sem parágrafo');
  await expect(previews.nth(1)).toContainText('Palavra');
  expect(await previews.nth(1).textContent()).not.toEqual(await previews.first().textContent());
  await page.locator('#paper').fill('Texto atualizado imediatamente');await expect(previews.first()).toContainText('Texto atualizado imediatamente');
 });
 test('outline shows actual heading text with hierarchy and switches back to pages',async({page})=>{
  await page.goto(url);await page.locator('#paper').evaluate(p=>{p.innerHTML='<h1>1 INTRODUÇÃO</h1><p>Texto</p><h2>1.1 Contexto</h2><p>Segundo texto</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});
  await page.getByRole('button',{name:/Ver sumário/}).click();
  const heads=page.locator('#logos-nav683 .logos740-outline-item');await expect(heads).toHaveText(['1 INTRODUÇÃO · 1','1.1 Contexto · 1']);
  expect(await heads.nth(1).evaluate(e=>parseFloat(getComputedStyle(e).paddingLeft))).toBeGreaterThan(await heads.first().evaluate(e=>parseFloat(getComputedStyle(e).paddingLeft)));
  await page.locator('#paper').evaluate(p=>{p.innerHTML='<p>Texto sem títulos</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});await expect(page.locator('.logos740-outline-empty')).toBeVisible();
  await page.getByRole('button',{name:/Ver páginas/}).click();await expect(page.locator('.logos740-thumb-text').first()).toContainText('Texto sem títulos');
 });
 test('palette chooses red; main button reapplies red directly; color persists after reload',async({page})=>{
  await page.goto(url);
  await page.locator('#paper').evaluate(p=>{p.innerHTML='<p>Primeiro texto</p><p>Segundo texto</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});
  const select=async(index)=>page.locator('#paper').evaluate((p,i)=>{p.focus();const r=document.createRange();r.selectNodeContents(p.children[i]);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))},index);
  const quick=page.locator('#logos740-font-apply'),palette=page.locator('#logos7216-palette');
  await select(0);await page.locator('#logos7216-font').click();await palette.locator('[data-color="#C00000"]').click();
  await expect(quick).toHaveAttribute('data-color','#C00000');await expect(palette).toBeHidden();
  await select(1);await quick.click();await expect(palette).toBeHidden();
  expect(await page.locator('#paper p').evaluateAll(ps=>ps.map(p=>[p,...p.querySelectorAll('*')].some(e=>getComputedStyle(e).color==='rgb(192, 0, 0)')))).toEqual([true,true]);
  await page.reload();await expect(quick).toHaveAttribute('data-color','#C00000');await expect(quick.locator('rect')).toHaveAttribute('fill','#C00000')
 });
});
test.describe('iPad 7.2.66 split font color',()=>{
 test.use({...ipadPro,viewport:{width:834,height:1194}});
 test('palette arrow and apply button both work with touch-sized targets',async({page})=>{
  await page.goto(url);await page.locator('#paper').fill('Texto iPad');
  await page.locator('#paper').evaluate(p=>{p.focus();const r=document.createRange();r.selectNodeContents(p);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))});
  const quick=page.locator('#logos740-font-apply'),arrow=page.locator('#logos7216-font'),palette=page.locator('#logos7216-palette');
  await arrow.click();await expect(palette).toBeVisible();await palette.locator('[data-color="#C00000"]').click();await expect(quick).toHaveAttribute('data-color','#C00000');
  await quick.click();await expect(palette).toBeHidden();expect((await quick.boundingBox()).width).toBeGreaterThanOrEqual(28);
  expect(await page.locator('#paper').evaluate(p=>[...p.querySelectorAll('*')].some(e=>getComputedStyle(e).color==='rgb(192, 0, 0)'))).toBe(true)
 });
});

test.describe('Logos 7.3.20 color controls and typography',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 async function select(p,i){await p.evaluate((p,i)=>{p.focus();const r=document.createRange();r.selectNodeContents(p.children[i]);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))},i)}
 test('three split color controls are adjacent and retain independent colors; highlight repeats without opening palette',async({page})=>{
  await page.goto(url);
  const p=page.locator('#paper');await p.evaluate(p=>{p.innerHTML='<p>Primeiro texto</p><p>Segundo texto</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});
  const font=page.locator('#logos740-font-apply'),highlight=page.locator('#logos741-highlight-apply'),shade=page.locator('#logos741-shading-apply'),palette=page.locator('#logos7216-palette');
  expect(await font.evaluate(b=>{const group=b.parentElement;return [group.nextElementSibling?.querySelector('button')?.id,group.nextElementSibling?.nextElementSibling?.querySelector('button')?.id]})).toEqual(['logos741-highlight-apply','logos741-shading-apply']);
  await select(p,0);await page.locator('#logos7216-font').click();await palette.locator('[data-color="#C00000"]').click();
  await select(p,0);await page.locator('#logos7216-highlight').click();await palette.locator('[data-color="#00FF00"]').click();await expect(highlight).toHaveAttribute('data-color','#00FF00');await expect(font).toHaveAttribute('data-color','#C00000');await expect(shade).toHaveAttribute('data-color','#FFF2CC');
  await select(p,1);await highlight.click();await expect(palette).toBeHidden();
  expect(await p.locator('p').evaluateAll(ps=>ps.map(p=>[p,...p.querySelectorAll('*')].some(e=>getComputedStyle(e).backgroundColor==='rgb(0, 255, 0)')))).toEqual([true,true]);
  await page.reload();await expect(font).toHaveAttribute('data-color','#C00000');await expect(highlight).toHaveAttribute('data-color','#00FF00')
 });
 test('shading palette and repeated shading affect the current paragraph, remember color and clear independently',async({page})=>{
  await page.goto(url);const p=page.locator('#paper');await p.evaluate(p=>{p.innerHTML='<p>Primeiro</p><p>Segundo</p><p>Terceiro</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});
  const shade=page.locator('#logos741-shading-apply'),dialog=page.locator('#logos7221-dialog');
  await select(p,0);await page.locator('#logos7221-shading').click();await dialog.getByRole('button',{name:'#DDEBF7',exact:true}).click();await expect(shade).toHaveAttribute('data-color','#DDEBF7');
  await select(p,1);await shade.click();await expect(dialog).toBeHidden();
  expect(await p.locator('p').evaluateAll(ps=>ps.map(e=>e.style.backgroundColor))).toEqual(['rgb(221, 235, 247)','rgb(221, 235, 247)','']);
  await page.reload();await expect(shade).toHaveAttribute('data-color','#DDEBF7');await select(p,0);await page.locator('#logos7221-shading').click();await dialog.getByRole('button',{name:'Sem cor',exact:true}).click();await expect(shade).toHaveAttribute('data-color','transparent');
  await select(p,1);await shade.click();expect(await p.locator('p').evaluateAll(ps=>ps.map(e=>e.style.backgroundColor))).toEqual(['','','']);
  await expect(page.locator('#logos741-highlight-apply')).toHaveAttribute('data-color','#FFFF00')
 });
 test('typing double hyphens inserts an em dash, pasting double hyphens does not rewrite the document',async({page})=>{
  await page.goto(url);const p=page.locator('#paper');await p.fill('Texto');await p.press('End');await page.keyboard.type(' -- exemplo');
  await expect(p).toHaveText('Texto — exemplo');
  await page.keyboard.insertText(' -- literal');await expect(p).toHaveText('Texto — exemplo -- literal');
  await page.reload();await expect(p).toHaveText('Texto — exemplo -- literal');
 });
});
test.describe('iPad 7.2.66 split color controls',()=>{
 test.use({...ipadPro,viewport:{width:834,height:1194}});
 test('realce and shading arrow open palettes; controls stay within horizontal formatting toolbar',async({page})=>{
  await page.goto(url);const p=page.locator('#paper');await p.evaluate(p=>{p.innerHTML='<p>Texto iPad</p>';p.focus();const r=document.createRange();r.selectNodeContents(p.firstElementChild);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))});
  const h=page.locator('#logos741-highlight-apply'),s=page.locator('#logos741-shading-apply');
  await page.locator('#logos7216-highlight').click();await page.locator('#logos7216-palette [data-color="#00FF00"]').click();await expect(h).toHaveAttribute('data-color','#00FF00');await h.click();await expect(page.locator('#logos7216-palette')).toBeHidden();
  await p.evaluate(p=>{p.focus();const r=document.createRange();r.selectNodeContents(p.firstElementChild);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))});
  await page.locator('#logos7221-shading').click();await page.locator('#logos7221-dialog').getByRole('button',{name:'#DDEBF7',exact:true}).click();await expect(s).toHaveAttribute('data-color','#DDEBF7');await s.click();
  expect(await p.locator('p').first().evaluate(e=>e.style.backgroundColor)).toBe('rgb(221, 235, 247)');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
});

test.describe('Logos 7.3.20 vivid font palette and exact paragraph spacing',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 const line=page=>page.locator('#writing686 select[aria-label="Entrelinhas"]');
 async function selectBlock(p,index,inner=false){await p.evaluate((p,o)=>{p.focus();const block=p.children[o.index],e=o.inner?block.querySelector('span'):block;const r=document.createRange();r.selectNodeContents(e);r.collapse(true);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))},{index,inner})}
 test('vivid palette expands the basic colors while preserving existing theme and standard swatches',async({page})=>{
  await page.goto(url);const p=page.locator('#paper');await p.fill('Texto com cor');
  await p.evaluate(p=>{p.focus();const r=document.createRange();r.selectNodeContents(p);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))});
  await page.locator('#logos7216-font').click();const palette=page.locator('#logos7216-palette');await expect(palette.getByText('Cores vivas',{exact:true})).toBeVisible();
  for(const c of ['#D50000','#00C853','#0066FF','#004CFF','#008F28','#C00000','#4472C4'])await expect(palette.locator('[data-color="'+c+'"]')).toHaveCount(1);
  await palette.locator('[data-color="#0066FF"]').click();await expect(page.locator('#logos740-font-apply')).toHaveAttribute('data-color','#0066FF');expect(await p.evaluate(p=>[...p.querySelectorAll('*')].some(e=>getComputedStyle(e).color==='rgb(0, 102, 255)'))).toBe(true)
 });
 test('1.15 fixes inherited inline overrides, measures the actual baselines and preserves unrelated paragraph formatting',async({page})=>{
  await page.goto(url);const p=page.locator('#paper');
  await p.evaluate(p=>{p.innerHTML='<p style="font-size:16px;line-height:1.15;margin:0"><span style="line-height:1.5;color:rgb(0,102,255);font-weight:bold">Linha um<br>Linha dois<br>Linha três</span></p><p style="line-height:2">Parágrafo preservado</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});
  await selectBlock(p,0,true);await expect(line(page)).toHaveValue('custom');await expect(line(page).locator('option[value=custom]')).toHaveText('Misto');
  const measurements=()=>p.locator('p').first().evaluate(el=>{const span=el.querySelector('span'),ts=[...span.childNodes].filter(n=>n.nodeType===3&&n.length),tops=ts.map(n=>{const r=document.createRange();r.setStart(n,0);r.setEnd(n,1);return r.getBoundingClientRect().top});const cs=getComputedStyle(el);return {ratio:parseFloat(cs.lineHeight)/parseFloat(cs.fontSize),deltas:tops.slice(1).map((x,i)=>x-tops[i]),inline:span.style.lineHeight,color:getComputedStyle(span).color,weight:getComputedStyle(span).fontWeight}})
  const before=await measurements();expect(before.deltas[0]).toBeGreaterThan(20);
  for(const value of ['1.15','1','1.5','2','2.5','3','1.15']){
   await line(page).selectOption(value);await expect(line(page)).toHaveValue(value);await expect(page.locator('#p700-line')).toHaveValue(value);
   const r=await measurements();expect(r.ratio).toBeCloseTo(Number(value),2);expect(r.inline).toBe('');expect(r.color).toBe('rgb(0, 102, 255)');expect(Number(r.weight)).toBeGreaterThanOrEqual(700);
   for(const delta of r.deltas)expect(Math.abs(delta-16*Number(value))).toBeLessThan(1.2)
  }
  expect(await p.locator('p').nth(1).evaluate(e=>e.style.lineHeight)).toBe('2');
  await page.reload();expect(await p.locator('p').first().evaluate(el=>el.style.lineHeight)).toBe('1.15')
 });
 test('inspector and paragraph dialog use the same spacing and sync selected paragraphs',async({page})=>{
  await page.goto(url);const p=page.locator('#paper');await p.evaluate(p=>{p.innerHTML='<p style="line-height:1.5"><span style="line-height:2">Primeiro</span></p><p style="line-height:2">Segundo</p>';p.dispatchEvent(new Event('input',{bubbles:true}))});
  await selectBlock(p,0,true);await page.locator('#premium700-toggle').click();await page.locator('#p700-line').selectOption('1.15');await expect(line(page)).toHaveValue('1.15');expect(await p.locator('p span').evaluate(e=>e.style.lineHeight)).toBe('');
  await page.locator('#p700-close').click();await selectBlock(p,1);await expect(line(page)).toHaveValue('2');await page.locator('#logos7210-open').click();await page.locator('#logos7210-dialog select[name="lineHeight"]').selectOption('1.15');await page.locator('#logos7210-dialog').getByRole('button',{name:'Aplicar',exact:true}).click();
  await expect(line(page)).toHaveValue('1.15');await expect(page.locator('#p700-line')).toHaveValue('1.15');
  expect(await p.locator('p').evaluateAll(ps=>ps.map(e=>e.style.lineHeight))).toEqual(['1.15','1.15'])
 });
});
test.describe('iPad 7.2.66 spacing',()=>{
 test.use({...ipadPro,viewport:{width:834,height:1194}});
 test('1.15 via compact toolbar applies to paragraph and nested styled text, saves and survives reload',async({page})=>{
  await page.goto(url);const p=page.locator('#paper');await p.evaluate(p=>{p.innerHTML='<p style="line-height:1.5"><span style="line-height:2">Primeiro parágrafo</span></p><p style="line-height:2">Segundo parágrafo</p>';p.focus();const r=document.createRange();r.selectNodeContents(p.querySelector('span'));r.collapse(true);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'));p.dispatchEvent(new Event('input',{bubbles:true}))});
  const line=page.locator('#writing686 select[aria-label="Entrelinhas"]');await line.selectOption('1.15');await expect(line).toHaveValue('1.15');const result=await p.locator('p').first().evaluate(e=>{const cs=getComputedStyle(e);return [e.style.lineHeight,e.querySelector('span').style.lineHeight,parseFloat(cs.lineHeight)/parseFloat(cs.fontSize)]});expect(result.slice(0,2)).toEqual(['1.15','']);expect(result[2]).toBeCloseTo(1.15,2);
  await page.reload();expect(await p.locator('p').first().evaluate(e=>e.style.lineHeight)).toBe('1.15');expect(await p.locator('p').nth(1).evaluate(e=>e.style.lineHeight)).toBe('2')
 });
});

test.describe('iPad 7.2.66 centered header, visible update and device parity',()=>{
 test.use({...ipadPro,viewport:{width:834,height:1194},serviceWorkers:'block'});
 async function inspectHeader(page){
  const h=await page.evaluate(()=>{
   const header=document.querySelector('body > header'),name=document.querySelector('#name'),update=document.querySelector('#update703');
   const a=header.getBoundingClientRect(),b=name.getBoundingClientRect(),c=update.getBoundingClientRect(),f=document.querySelector('body > footer').getBoundingClientRect(),hit=document.elementFromPoint(c.x+c.width/2,c.y+c.height/2);
   return {delta:Math.abs((b.left+b.right)/2-(a.left+a.right)/2),inside:c.left>=f.left&&c.right<=f.right&&c.top>=f.top&&c.bottom<=f.bottom,header:a.height,footer:f.height,hit:hit===update||update.contains(hit),visibleText:update.clientWidth>=update.scrollWidth-1,root:document.documentElement.scrollWidth,width:innerWidth};
  });expect(h.delta).toBeLessThan(2);expect(h.inside).toBe(true);expect(h.hit).toBe(true);expect(h.visibleText).toBe(true);expect(h.header).toBeLessThanOrEqual(h.width>1000?30:h.width>700?58:84);expect(h.footer).toBeLessThanOrEqual(h.width>700?28:54);expect(h.root).toBeLessThanOrEqual(h.width+1)
 }
 test('update and centered editable filename stay visible in portrait, landscape and split view',async({page})=>{
  await page.goto(url+'?edition=ipad');await expect(page.locator('html')).toHaveClass(/logos-ipad/);
  await expect(page.locator('body > header #update703')).toHaveCount(0);await expect(page.locator('body > footer > #update703')).toHaveCount(1);await expect(page.locator('#update703')).toContainText('Atualizar');
  for(const viewport of [{width:834,height:1194},{width:1194,height:834},{width:600,height:950}]){
   await page.setViewportSize(viewport);await inspectHeader(page);
   await page.locator('#name').fill('Projeto de pesquisa do iPad');
   await page.locator('#zoom').evaluate(e=>{e.value=200;e.dispatchEvent(new Event('input',{bubbles:true}))});await inspectHeader(page);
   await page.locator('#ipad7246-zoom-reset').tap();await expect(page.locator('#z')).toHaveText('100%');
  }
  await page.locator('#focusMode').tap();await expect(page.locator('body > header')).toBeHidden();await expect(page.locator('#ipad7257-bars')).toBeVisible();await page.locator('#ipad7257-bars').tap();await inspectHeader(page);
  await page.reload();await expect(page.locator('#name')).toHaveValue('Projeto de pesquisa do iPad')
 });
 test('tapping update saves the document and stays in the iPad edition',async({page})=>{
  await page.route('**/release.json*',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({version:'7.2.67',macVersion:'7.3.20'})}));
  await page.goto(url+'?edition=ipad');const p=page.locator('#paper'),b=page.locator('#update703');
  await expect(b).toContainText('7.2.67');await inspectHeader(page);
  await page.locator('#name').fill('Projeto preservado');await p.fill('Texto preservado durante a atualização.');
  await Promise.all([page.waitForURL(/edition=ipad&refresh=/),b.tap()]);
  await expect(page.locator('html')).toHaveClass(/logos-ipad/);await expect(page.locator('#name')).toHaveValue('Projeto preservado');await expect(p).toHaveText('Texto preservado durante a atualização.')
 });
 test('combined page details, visible spacing, and touch save receipt are available',async({page})=>{
  await page.goto(url);const p=page.locator('#paper'),b=page.locator('#logos-ipad-page-details');
  await expect(b).toHaveCount(1);await expect(page.locator('#logos-header694,#logos-footer694,#p700-header,#p700-footer')).toHaveCount(0);
  await b.tap();await expect(page.locator('#l66h')).toBeVisible();await expect(page.locator('#l66f')).toBeVisible();await page.locator('#l66h').fill('Cabeçalho iPad');await page.locator('#l66f').fill('Rodapé iPad');await page.locator('#l66apply').tap();
  const line=page.locator('#writing686 select[aria-label="Entrelinhas"]');expect(await line.evaluate(e=>+getComputedStyle(e).opacity)).toBe(1);
  await p.fill('Texto editado no iPad');await page.locator('#logos738-quick-save').tap();const menu=page.locator('#logos738-files');
  for(const label of ['Salvar','Salvar como','Exportar'])await expect(menu.getByRole('button',{name:label,exact:true})).toBeVisible();
  await menu.locator('#logos738-save-name').fill('Documento iPad');await menu.getByRole('button',{name:'Salvar',exact:true}).tap();
  await expect(page.locator('#logos739-save-toast')).toContainText('Documento salvo');await expect(page.locator('#logos738-quick-save')).toHaveAttribute('data-save-state','success');
 });
 test('Academic builder creates chapters and subheadings using the shared editor',async({page})=>{
  await page.goto(url);await page.getByRole('button',{name:'Logos Academic',exact:true}).tap();
  await page.getByRole('button',{name:'Assistente acadêmico',exact:true}).tap();
  await page.locator('#logos735-assistant button').filter({hasText:'Montador inteligente'}).tap();
  for(const [k,v] of Object.entries({institution:'Universidade de teste',author:'Pesquisador Teste',title:'Educação iPad',city:'Recife',year:'2026'}))await page.locator('#a702-form [name='+k+']').fill(v);
  await page.locator('#a702-apply').tap();await expect(page.locator('#logos736-builder')).toBeVisible();
  await page.locator('#logos736-nav button').filter({hasText:'1 INTRODUÇÃO'}).tap();
  await page.locator('#logos736-add-chapter').tap();await page.locator('#logos736-section-title').fill('REFERENCIAL TEÓRICO');
  await page.locator('#logos736-add-sub').tap();await page.locator('#logos736-section-title').fill('Fundamentos');
  await expect(page.locator('#paper h2[data-logos-builder-kind="sub"]')).toHaveText('2.1 Fundamentos');
  await expect(page.locator('#paper [data-logos-toc]')).toContainText('Fundamentos');
  const box=await page.locator('#academic702-dialog').boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(835);
 });
});

test.describe('iPad 7.2.66 fixed zoom track and compact footer',()=>{
 test.use({...ipadPro,viewport:{width:834,height:1194}});
 const geometry=page=>page.evaluate(()=>{
  const box=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100)};
  const f=document.querySelector('body > footer'),b=document.querySelector('#logos714-credit'),r=b.getBoundingClientRect(),fr=f.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2),w=document.querySelector('main.workspace');
  const word=b.querySelector('.logos7247-brand'),meta=b.querySelector('.logos7247-meta');
  return {fixed:['body > header','#fontbar','#writing686','body > footer','main.workspace','#zoom','#logos714-credit'].map(box),footer:fr.height,brand:b.textContent,brandFull:r.right<=fr.right+1&&r.left>=fr.left-1&&r.top>=fr.top-1&&r.bottom<=fr.bottom+1&&word.scrollWidth<=word.clientWidth+1&&meta.scrollWidth<=meta.clientWidth+1&&b.scrollWidth<=b.clientWidth+1&&(hit===b||b.contains(hit)),footerFits:f.scrollWidth<=f.clientWidth+1,root:document.documentElement.scrollWidth,viewport:innerWidth,slider:box('#zoom'),ruler:box('#ruler'),zoom:Number(document.querySelector('#zoom').value),paperZoom:Number(getComputedStyle(document.querySelector('#paper')).zoom),left:w.scrollLeft,top:w.scrollTop,scroll:w.scrollWidth,client:w.clientWidth};
 });
 test('footer logo, version and author never clip in portrait landscape or split view',async({page})=>{
  await page.goto(url);
  for(const viewport of [{width:834,height:1194},{width:1194,height:834},{width:600,height:950},{width:420,height:900}]){
   await page.setViewportSize(viewport);const m=await geometry(page);
   expect(m.brandFull).toBe(true);expect(m.footerFits).toBe(true);expect(m.root).toBeLessThanOrEqual(m.viewport+1);expect(m.footer).toBeLessThanOrEqual(viewport.width>700?28:54);
   expect(m.brand).toContain('7.2.66 iPad');expect(m.brand).toContain('Fúlvio Leite');
   await expect(page.locator('#logos714-credit')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
   const type=await page.locator('#logos714-credit').evaluate(e=>{const word=e.querySelector('.logos7247-brand'),meta=e.querySelector('.logos7247-meta'),style=x=>{const s=getComputedStyle(x);return [s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight,s.color,s.letterSpacing]},a=word.getBoundingClientRect(),b=meta.getBoundingClientRect(),c=e.getBoundingClientRect();return {word:style(word),meta:style(meta),aligned:Math.abs((a.left+a.right)/2-(b.left+b.right)/2)<1&&Math.abs((a.left+a.right)/2-(c.left+c.right)/2)<1,vertical:Math.abs(a.bottom-b.top)<1&&Math.abs((a.top+b.bottom)/2-(c.top+c.bottom)/2)<1}});
   expect(type.word).toEqual(type.meta);expect(type.word[1]).toBe('11px');expect(type.word[2]).toBe('600');expect(type.word[3]).toBe('12px');expect(type.aligned).toBe(true);expect(type.vertical).toBe(true);
  }
 });
 test('continuous adjustment through 127–130 and up to 200 keeps the slider, footer, ruler and workspace steady',async({page})=>{
  await page.goto(url);
  const slider=page.locator('#zoom');const p=page.locator('#paper');
  await p.fill('Documento preservado durante o zoom.\n'+Array.from({length:80},(_,i)=>'Linha '+i+' de texto acadêmico.').join('\n'));
  for(const viewport of [{width:834,height:1194},{width:1194,height:834}]){
   await page.setViewportSize(viewport);
   await slider.evaluate(e=>{e.value=100;e.dispatchEvent(new Event('input',{bubbles:true}))});
   await page.evaluate(()=>{const w=document.querySelector('main.workspace');w.scrollLeft=0;w.scrollTop=0});
   const base=await geometry(page);
   await slider.evaluate(e=>e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'})));
   for(const v of [120,125,126,127,128,129,130,131,135,150,175,200]){
    await slider.evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const m=await geometry(page);expect(m.fixed).toEqual(base.fixed);expect(m.zoom).toBe(v);expect(m.paperZoom).toBeCloseTo(v/100,2);expect(m.brandFull).toBe(true);expect(m.footerFits).toBe(true);expect(m.root).toBeLessThanOrEqual(m.viewport+1);
    expect(m.left).toBe(0);expect(m.top).toBe(0);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const after=await geometry(page);expect(after.ruler).toEqual(m.ruler);expect(after.fixed).toEqual(m.fixed);
   }
   await slider.evaluate(e=>e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'touch'})));
   await expect(page.locator('#z')).toHaveText('200%');
   const m=await geometry(page);expect(m.scroll).toBeGreaterThan(m.client);
   await page.evaluate(()=>{const w=document.querySelector('main.workspace');w.scrollLeft=150;w.scrollTop=120});
   const scrolled=await geometry(page);expect(scrolled.left).toBeGreaterThan(100);expect(scrolled.top).toBeGreaterThan(100);expect(scrolled.fixed).toEqual(base.fixed);
  }
  await page.reload();await expect(page.locator('#z')).toHaveText('200%');await expect(p).toContainText('Documento preservado durante o zoom.');
  await page.locator('#ipad7246-zoom-reset').tap();await expect(page.locator('#z')).toHaveText('100%');
 });
 test('native touch range and plus/minus remain accessible without moving the track',async({page})=>{
  await page.goto(url);const slider=page.locator('#zoom');await page.locator('#ipad7246-zoom-reset').tap();const before=await geometry(page);const r=await slider.boundingBox();
  await slider.tap({position:{x:r.width-3,y:r.height/2}});
  const m=await geometry(page);expect(m.zoom).toBeGreaterThan(130);expect(m.slider).toEqual(before.slider);
  await page.locator('#zoomPlus').tap();await expect(page.locator('#z')).toHaveText('200%');await page.locator('#zoomMinus').tap();await expect(page.locator('#z')).toHaveText('190%');
  expect((await geometry(page)).slider).toEqual(before.slider);
 });
});
test.describe('Mac 7.3.20 integrated footer identity',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 test('credit remains fully visible and zoom is fixed even in the compact Mac window',async({page})=>{
  await page.goto(url);
  for(const width of [1440,1100,900]){
   await page.setViewportSize({width,height:800});
   const result=await page.evaluate(()=>{const f=document.querySelector('body > footer'),b=document.querySelector('#logos714-credit'),r=b.getBoundingClientRect(),a=f.getBoundingClientRect(),w=b.querySelector('.logos7247-brand'),m=b.querySelector('.logos7247-meta'),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {height:a.height,full:r.right<=a.right+1&&r.left>=a.left&&r.top>=a.top-1&&r.bottom<=a.bottom+1&&f.scrollWidth<=f.clientWidth+1&&w.scrollWidth<=w.clientWidth+1&&m.scrollWidth<=m.clientWidth+1&&(b.contains(hit)||hit===b)}});
   expect(result.height).toBe(26);expect(result.full).toBe(true);
   await expect(page.locator('#logos714-credit')).toContainText('7.3.20 Mac');await expect(page.locator('#logos714-credit')).toContainText('Fúlvio Leite');
   await expect(page.locator('#logos714-credit')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
   await expect(page.locator('#logos714-credit')).toHaveCSS('border-top-width','0px');
   await expect(page.locator('#logos714-credit')).toHaveCSS('box-shadow','none');
   await expect(page.locator('#logos714-credit .logos7247-brand')).toHaveCSS('color','rgb(248, 251, 255)');
  }
 });
});

test.describe('iPad 7.2.66 isolated viewport',()=>{
 test.use({...ipadPro,viewport:{width:834,height:1194}});
 const frame=page=>page.evaluate(()=>{
  const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
  const w=document.querySelector('body > main.workspace'),body=document.body;
  return {chrome:['body>header','#fontbar','#writing686','body>footer','body>main.workspace','#zoom'].map(rect),root:[scrollX,scrollY,document.documentElement.scrollLeft,document.documentElement.scrollTop],rootWidth:document.documentElement.scrollWidth,screenWidth:innerWidth,viewportScale:visualViewport?.scale||1,bodyPosition:getComputedStyle(body).position,contain:getComputedStyle(w).contain,scroll:[w.scrollLeft,w.scrollTop,w.scrollWidth,w.clientWidth],zoom:Number(document.querySelector('#zoom').value),paperScale:Number(getComputedStyle(document.querySelector('#paper')).zoom)};
 });
 test('only the document can scroll while the App shell stays locked at 128–200%',async({page})=>{
  await page.goto(url);const p=page.locator('#paper'),slider=page.locator('#zoom');
  await p.fill(Array.from({length:100},(_,i)=>'Linha do documento '+i).join('\n'));
  for(const size of [{width:834,height:1194},{width:1194,height:834}]){
   await page.setViewportSize(size);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await slider.evaluate(e=>{e.value=127;e.dispatchEvent(new Event('input',{bubbles:true}))});
   const base=await frame(page);expect(base.bodyPosition).toBe('fixed');expect(base.contain).toContain('strict');
   for(const v of [127,128,129,130,135,150,175,200]){
    await slider.evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);
    await page.evaluate(()=>{window.scrollTo(400,400);document.documentElement.scrollLeft=400;document.documentElement.scrollTop=400;document.body.scrollLeft=400;document.body.scrollTop=400});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const m=await frame(page);expect(m.chrome).toEqual(base.chrome);expect(m.root).toEqual([0,0,0,0]);expect(m.rootWidth).toBeLessThanOrEqual(m.screenWidth+1);expect(m.paperScale).toBeCloseTo(v/100,2);
   }
   await page.evaluate(()=>{const w=document.querySelector('main.workspace');w.scrollLeft=200;w.scrollTop=200});
   const moved=await frame(page);expect(moved.root).toEqual([0,0,0,0]);expect(moved.chrome).toEqual(base.chrome);expect(moved.scroll[0]).toBeGreaterThanOrEqual(100);expect(moved.scroll[1]).toBeGreaterThanOrEqual(100);
  }
  await page.reload();await expect(page.locator('#z')).toHaveText('200%');await expect(p).toContainText('Linha do documento 99');
 });
 test('two finger gesture changes only document zoom, not browser viewport or toolbars',async({page})=>{
  await page.goto(url);await page.locator('#ipad7246-zoom-reset').tap();
  const before=await frame(page);
  const dispatch=(type,span)=>page.evaluate(({type,span})=>{
   const work=document.querySelector('main.workspace'),r=work.getBoundingClientRect();
   const event=new Event(type,{bubbles:true,cancelable:true});
   Object.defineProperty(event,'touches',{value:type==='touchend'?[]:[{clientX:r.left+20,clientY:r.top+50},{clientX:r.left+20+span,clientY:r.top+50}]});
   work.dispatchEvent(event);return event.defaultPrevented;
  },{type,span});
  expect(await dispatch('touchstart',100)).toBe(true);
  for(const v of [127,130,150,200,240]){
   expect(await dispatch('touchmove',v)).toBe(true);await expect(page.locator('#z')).toHaveText(Math.min(200,v)+'%');
   const m=await frame(page);expect(m.root).toEqual([0,0,0,0]);expect(m.chrome).toEqual(before.chrome);expect(m.viewportScale).toBeCloseTo(before.viewportScale,2);
  }
  await dispatch('touchend',0);
  await page.reload();await expect(page.locator('#z')).toHaveText('200%');
  await page.locator('#ipad7246-zoom-reset').tap();await expect(page.locator('#z')).toHaveText('100%');
 });
});

test.describe('Mac 7.3.20 slim blue title bar',()=>{
 test.use({...desktopSafari,viewport:{width:1440,height:900}});
 test('22 px header retains centered editable title and accessible file icons at Mac window sizes',async({page})=>{
  await page.goto(url);
  for(const width of [1440,1280,1100,900,800]){
   await page.setViewportSize({width,height:800});
   const m=await page.evaluate(()=>{
    const header=document.querySelector('body>header'),name=document.querySelector('#name'),quick=document.querySelector('#quick'),h=header.getBoundingClientRect(),n=name.getBoundingClientRect(),q=quick.getBoundingClientRect();
    const buttons=[...quick.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {inside:r.top>=h.top&&r.bottom<=h.bottom,hit:hit===b||b.contains(hit),label:b.getAttribute('aria-label')||b.title||b.textContent}});
    return {height:h.height,titleDelta:Math.abs(n.x+n.width/2-(h.x+h.width/2)),titleFits:n.top>=h.top&&n.bottom<=h.bottom,quickFits:q.top>=h.top&&q.bottom<=h.bottom,root:document.documentElement.scrollWidth,viewport:innerWidth,buttons};
   });
   expect(m.height).toBe(22);expect(m.titleFits).toBe(true);expect(m.quickFits).toBe(true);expect(m.titleDelta).toBeLessThan(3);expect(m.root).toBeLessThanOrEqual(m.viewport+1);
   expect(m.buttons.length).toBeGreaterThanOrEqual(5);for(const b of m.buttons){expect(b.inside).toBe(true);expect(b.hit).toBe(true);expect(b.label.trim()).not.toBe('')}
  }
  await page.locator('#name').fill('Documento Mac M2');await page.reload();await expect(page.locator('#name')).toHaveValue('Documento Mac M2');
  await page.locator('#logos738-quick-save').click();await expect(page.locator('#logos738-files')).toBeVisible();
 });
});


test.describe('Centrais especializadas Mac',()=>{test.use({...desktopSafari,viewport:{width:1440,height:900}});
const startSpecialized=async page=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8765/index.html');
 const paper=page.locator('#paper'),dialog=page.locator('#logos-workspaces763'),central=page.locator('#logos722-open');
 const mode=async name=>{await page.locator('#logos717-modes [data-mode="'+name+'"]').click();await expect(central).toBeVisible()};
 await paper.evaluate(el=>{el.innerHTML='<h1>Documento original</h1><p>Texto preservado.</p>';el.dispatchEvent(new Event('input',{bubbles:true}))});
 const verifyInsert=async()=>{const state=await dialog.evaluate(d=>({open:d.open,status:d.querySelector('[role=status]')?.textContent,invalid:[...d.querySelectorAll(':invalid')].map(x=>({tag:x.tagName,label:x.getAttribute('aria-label'),value:x.value,reason:x.validationMessage}))}));expect(errors).toEqual([]);expect(state.open,JSON.stringify(state)).toBe(false)};
 const verifyWord=async (value,testInfo)=>{const pending=page.waitForEvent('download',{timeout:60000});await page.getByRole('button',{name:'Exportar Word DOCX',exact:true}).click();const download=await pending;const path=testInfo.outputPath('workspaces.docx');await download.saveAs(path);const {execFileSync}=await import('node:child_process');const xml=execFileSync('python3',['-c','import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); print(z.read("word/document.xml").decode())',path],{encoding:'utf8'});expect(xml).toContain(value)};
 return {paper,dialog,central,mode,errors,verifyInsert,verifyWord}
};
test('Professional - painel de ações insere tabela, preserva documento e exporta DOCX',async({page},testInfo)=>{
 test.setTimeout(60000);const {paper,dialog,central,mode,verifyInsert,verifyWord,errors}=await startSpecialized(page);
 await mode('Professional');await central.click();await page.locator('#logos722-dialog').getByRole('button',{name:/Painel de ações/}).click();
 await dialog.getByLabel('Ação / entrega',{exact:true}).fill('Preparar ata');await dialog.getByLabel('Responsável',{exact:true}).fill('Fúlvio');await dialog.getByLabel('Prazo',{exact:true}).fill('2026-12-22');await dialog.getByLabel('Situação',{exact:true}).selectOption('Concluída');
 await dialog.getByRole('button',{name:'Adicionar outra ação'}).click();await dialog.getByLabel('Ação / entrega',{exact:true}).last().fill('Enviar relatório');await dialog.getByLabel('Responsável',{exact:true}).last().fill('Coordenação');
 await dialog.getByRole('button',{name:'Adicionar tabela ao documento'}).click();await verifyInsert();
 await expect(paper).toContainText('Texto preservado');await expect(paper.locator('table tr')).toHaveCount(3);await expect(paper).toContainText('Preparar ata');await page.reload();await expect(paper).toContainText('Preparar ata');await verifyWord('Preparar ata',testInfo);expect(errors).toEqual([])
});
test('Academic - matriz de evidências preserva documento e exporta DOCX',async({page},testInfo)=>{
 test.setTimeout(60000);const {paper,dialog,central,mode,verifyInsert,verifyWord,errors}=await startSpecialized(page);
 await mode('Academic');await central.click();await page.locator('#academic702-dialog').getByRole('button',{name:/Matriz de evidências/}).click();
 for(const [label,value] of [['Questão de pesquisa ou afirmação','Questão de pesquisa'],['Fonte (autor, ano, título)','Silva, 2020, Pesquisa'],['Página / localização da evidência','p. 5'],['Evidência (trecho ou paráfrase)','Evidência confirmada'],['Interpretação crítica / limites','Limites do estudo']])await dialog.getByLabel(label,{exact:true}).fill(value);
 await dialog.getByRole('button',{name:'Adicionar registro ao documento'}).click();await verifyInsert();await expect(paper).toContainText('Evidência confirmada');await expect(paper).toContainText('Texto preservado');await page.reload();await expect(paper).toContainText('Evidência confirmada');await verifyWord('Evidência confirmada',testInfo);expect(errors).toEqual([])
});
test('Study - cartões de recuperação ativa e agendamento persistem',async({page})=>{
 const {paper,dialog,central,mode,errors}=await startSpecialized(page);
 await mode('Study');await central.click();await dialog.getByRole('button',{name:'Criar cartão'}).click();await dialog.getByLabel('Pergunta',{exact:true}).fill('Que é revisão ativa?');await dialog.getByLabel('Resposta',{exact:true}).fill('Recordar sem consultar.');
 await dialog.getByRole('button',{name:'Salvar cartão'}).click();await dialog.getByRole('button',{name:'Iniciar revisão'}).click();await expect(dialog).toContainText('Que é revisão ativa?');await expect(dialog).not.toContainText('Recordar sem consultar.');
 await dialog.getByRole('button',{name:'Revelar resposta'}).click();await expect(dialog).toContainText('Recordar sem consultar.');await dialog.getByRole('button',{name:'Fácil',exact:true}).click();await expect(dialog).toContainText('0 para revisar hoje');
 await dialog.getByRole('button',{name:'Fechar',exact:true}).click();await page.reload();await mode('Study');await central.click();await expect(dialog).toContainText('1 no acervo');await expect(dialog).toContainText('0 para revisar hoje');await dialog.getByRole('button',{name:'Fechar',exact:true}).click();await expect(paper).toContainText('Texto preservado');expect(errors).toEqual([])
});
test('Intelligence - análise de clareza local seleciona parágrafo sem modificar texto',async({page})=>{
 const {paper,dialog,central,mode,errors}=await startSpecialized(page);
 await paper.evaluate(el=>{const paragraph=document.createElement('p');paragraph.textContent='palavra '.repeat(130)+'.';el.append(paragraph);el.dispatchEvent(new Event('input',{bubbles:true}))});const previous=await paper.textContent();
 await mode('Intelligence');await central.click();await expect(dialog).toContainText('Parágrafos extensos');await dialog.getByLabel('Mostrar',{exact:true}).selectOption('Parágrafos extensos');await dialog.getByRole('button',{name:'Ir ao trecho'}).first().click();
 expect(await page.evaluate(()=>getSelection().toString().length)).toBeGreaterThan(500);expect(await paper.textContent()).toBe(previous);expect(errors).toEqual([])
});
});

test.describe('Intelligence - perfis Mac',()=>{test.use({...desktopSafari,viewport:{width:1440,height:900}});
test('Intelligence - perfis de escrita oferecem propostas contextualizadas e protegem citações formatadas',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const paper=page.locator('#paper');
 await paper.evaluate(el=>{el.innerHTML='<p><strong>Vimos por meio deste informar</strong> que o relatório foi concluído.</p><p>A análise ocorreu por intermédio de entrevistas.</p><p>Nos dias de hoje aprendemos.</p><p>“<em>Voce</em> conhece a excessão”.</p><p>“<b>Vimos por meio deste informar</b> que a obra está pronta”.</p><p>Referência (VOCE, 2020).</p>';el.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();
 await page.getByRole('button',{name:'Ortografia e gramática',exact:true}).click();
 const results=page.locator('#logos718-results'),profile=page.locator('#logos764-profile');
 await expect(results.locator(':scope > section')).toHaveCount(0);
 await profile.selectOption('academic');await expect(results.locator(':scope > section')).toHaveCount(1);await expect(results).toContainText('Estilo acadêmico');
 await profile.selectOption('pastoral');await expect(results.locator(':scope > section')).toHaveCount(1);await expect(results).toContainText('Estilo pastoral');
 await profile.selectOption('professional');const suggestion=results.locator(':scope > section');await expect(suggestion).toHaveCount(1);await expect(suggestion).toContainText('Estilo profissional');
 await suggestion.getByText('Comparar no contexto',{exact:true}).click();await expect(suggestion.locator('details')).toHaveAttribute('open','');await expect(suggestion.locator('details')).toContainText('Informamos que o relatório foi concluído.');
 await suggestion.getByRole('button',{name:'Aplicar',exact:true}).click();await expect(paper.locator('strong')).toHaveText('Informamos');await expect(paper.locator('b')).toHaveText('Vimos por meio deste informar');await expect(paper.locator('em')).toHaveText('Voce');
 await page.getByRole('button',{name:'Desfazer última',exact:true}).click();await expect(paper.locator('strong')).toHaveText('Vimos por meio deste informar');
 await results.locator(':scope > section').getByRole('button',{name:'Aplicar',exact:true}).click();
 await page.getByRole('button',{name:'Concluir',exact:true}).click();await page.reload();
 await expect(paper.locator('strong')).toHaveText('Informamos');await expect(paper.locator('em')).toHaveText('Voce');expect(errors).toEqual([])
});
test('Intelligence - revisão limitada à seleção preserva texto externo e formatação',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 const paper=page.locator('#paper');await paper.evaluate(el=>{el.innerHTML='<p>Voce conhece a excessão. <strong>Voce</strong> escreve.</p><p>Voce pesquisa.</p>';el.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();
 await paper.evaluate(el=>{el.focus();const r=document.createRange();r.selectNodeContents(el.querySelector('strong'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r)});
 await page.waitForFunction(()=>getSelection().toString()==='Voce');
 await page.getByRole('button',{name:'Ortografia e gramática',exact:true}).click();
 const results=page.locator('#logos718-results');await page.locator('#logos764-scope').selectOption('selection');await expect(results.locator(':scope > section')).toHaveCount(1);
 await results.locator(':scope > section').getByRole('button',{name:'Aplicar',exact:true}).click();await expect(paper.locator('strong')).toHaveText('Você');
 await expect(paper.locator('p').first()).toContainText('Voce conhece a excessão');await expect(paper.locator('p').last()).toHaveText('Voce pesquisa.');
 await expect(results.locator(':scope > section')).toHaveCount(0);
 await page.getByRole('button',{name:'Desfazer última',exact:true}).click();await expect(paper.locator('strong')).toHaveText('Voce');await expect(results.locator(':scope > section')).toHaveCount(1);
 await results.locator(':scope > section').getByRole('button',{name:'Ignorar',exact:true}).click();await expect(results.locator(':scope > section')).toHaveCount(0);await expect(paper.locator('strong')).toHaveText('Voce');
 await page.getByRole('button',{name:'Concluir',exact:true}).click();
});
});

test.describe('Intelligence - glossário Mac',()=>{test.use({...desktopSafari,viewport:{width:1440,height:900}});
test('Intelligence - glossário protege termos e sugere regras pessoais por perfil sem alterar citações',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const paper=page.locator('#paper');await paper.evaluate(el=>{el.innerHTML='<p><strong>Voce</strong> conhece a excessão e usa <em>C++</em> e Cxx.</p><p>“C++ e excessão”.</p>';el.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();await page.getByRole('button',{name:'Glossário pessoal',exact:true}).click();
 await page.locator('#logos765-term').fill('Voce');await page.getByRole('button',{name:'Cadastrar',exact:true}).click();await expect(page.locator('#logos765-list .logos765-entry')).toHaveCount(1);
 await page.locator('#logos765-kind').selectOption('rule');await page.locator('#logos765-term').fill('C++');await page.locator('#logos765-preferred').fill('C plus plus');await page.locator('#logos765-profile').selectOption('professional');await page.getByRole('button',{name:'Cadastrar',exact:true}).click();await expect(page.locator('#logos765-list .logos765-entry')).toHaveCount(2);
 await page.getByRole('button',{name:'Concluir',exact:true}).click();await page.getByRole('button',{name:'Ortografia e gramática',exact:true}).click();
 const hits=page.locator('#logos718-results > section');await expect(hits).toHaveCount(1);await expect(hits).toContainText('excessão');
 await hits.getByRole('button',{name:'Proteger no glossário',exact:true}).click();await expect(hits).toHaveCount(0);
 await page.locator('#logos764-profile').selectOption('professional');await expect(hits).toHaveCount(1);await expect(hits).toContainText('Regras pessoais');
 await page.locator('#logos765-personal').selectOption('off');await expect(hits).toHaveCount(0);
 await page.locator('#logos765-personal').selectOption('on');await expect(hits).toHaveCount(1);
 await hits.getByRole('button',{name:'Aplicar',exact:true}).click();await expect(paper.locator('em')).toHaveText('C plus plus');await expect(paper.locator('strong')).toHaveText('Voce');await expect(paper.locator('p').last()).toHaveText('“C++ e excessão”.');await expect(paper).toContainText('Cxx');
 await page.getByRole('button',{name:'Desfazer última',exact:true}).click();await expect(paper.locator('em')).toHaveText('C++');await hits.getByRole('button',{name:'Aplicar',exact:true}).click();
 await page.getByRole('button',{name:'Concluir',exact:true}).click();await page.reload();
 await expect(paper.locator('em')).toHaveText('C plus plus');
 await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();await page.getByRole('button',{name:'Glossário pessoal',exact:true}).click();await expect(page.locator('#logos765-list .logos765-entry')).toHaveCount(3);await expect(page.locator('#logos765-list')).toContainText('excessão');expect(errors).toEqual([])
});
test('Intelligence - backup do glossário é validado, mesclado sem substituir e editável',async({page},testInfo)=>{
 await page.goto('http://127.0.0.1:8765/index.html');const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();await page.getByRole('button',{name:'Glossário pessoal',exact:true}).click();
 const entries=page.locator('#logos765-list .logos765-entry'),status=page.locator('#logos765-message'),file=page.locator('#logos765-import');
 await page.locator('#logos765-term').fill('Sola Scriptura');await page.getByRole('button',{name:'Cadastrar',exact:true}).click();await expect(entries).toHaveCount(1);
 await page.locator('#logos765-term').fill('sola scriptura');await page.getByRole('button',{name:'Cadastrar',exact:true}).click();await expect(status).toContainText('já está cadastrado');await expect(entries).toHaveCount(1);
 const incoming={format:'logos-glossary',version:1,entries:[{kind:'rule',term:'Sola Scriptura',preferred:'Outra expressão',profile:'all'},{kind:'rule',term:'exegese contextual',preferred:'exegese do contexto',profile:'academic'}]};
 await file.setInputFiles({name:'glossario.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(incoming))});await expect(entries).toHaveCount(2);await expect(status).toContainText('1 já existente(s) preservado(s)');await expect(entries.filter({hasText:'Sola Scriptura'})).toContainText('Protegido');
 await file.setInputFiles({name:'malformado.json',mimeType:'application/json',buffer:Buffer.from('{"format":"invalid"}')});await expect(status).toContainText('Não foi possível concluir');await expect(entries).toHaveCount(2);
 await entries.filter({hasText:'exegese contextual'}).getByRole('button',{name:'Editar',exact:true}).click();await page.locator('#logos765-preferred').fill('análise exegética contextual');await page.getByRole('button',{name:'Salvar alteração',exact:true}).click();await expect(entries).toHaveCount(2);await expect(entries).toContainText(['análise exegética contextual','Protegido']);
 const pending=page.waitForEvent('download',{timeout:60000});await page.getByRole('button',{name:'Exportar glossário',exact:true}).click();const download=await pending;expect(download.suggestedFilename()).toBe('Logos-Glossario.json');const path=testInfo.outputPath('glossario.json');await download.saveAs(path);const {readFileSync}=await import('node:fs');const backup=JSON.parse(readFileSync(path,'utf8'));expect(backup.format).toBe('logos-glossary');expect(backup.entries).toHaveLength(2);expect(backup.entries.find(x=>x.term==='exegese contextual').preferred).toBe('análise exegética contextual');
 page.once('dialog',d=>d.accept());await entries.filter({hasText:'Sola Scriptura'}).getByRole('button',{name:'Excluir',exact:true}).click();await expect(entries).toHaveCount(1);
 await page.getByRole('button',{name:'Concluir',exact:true}).click();await page.reload();await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();await page.getByRole('button',{name:'Glossário pessoal',exact:true}).click();await expect(page.locator('#logos765-list .logos765-entry')).toHaveCount(1);await expect(page.locator('#logos765-list')).toContainText('análise exegética contextual');expect(errors).toEqual([])
});
});

test.describe('Mac 7.3.20 audit and workspaces',()=>{test.use({...desktopSafari,viewport:{width:1440,height:900}});
test('Mac uses stable separated sheets for imported documents, remembers the mode and keeps page marks anchored',async({page})=>{
 await page.goto(url);const paper=page.locator('#paper'),toggle=page.locator('#engine710-toggle'),marks=page.locator('#logos-marks684');
 const content='<article style="background-color:white"><section>'+Array.from({length:105},(_,i)=>'<p>Parágrafo '+i+' <strong>da pesquisa</strong>.</p>').join('')+'</section></article>';
 await paper.evaluate((p,html)=>{p.innerHTML=html;p.dispatchEvent(new Event('input',{bubbles:true}))},content);
 await expect(toggle).toHaveAttribute('aria-pressed','false');await toggle.click();await expect(toggle).toHaveAttribute('aria-pressed','true');
 await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBeGreaterThanOrEqual(3);
 const count=await page.evaluate(()=>window.logosPageLayout7259().length);await expect(marks.locator('span')).toHaveCount(count);
 expect(await marks.evaluate(e=>e.parentElement.matches('main.workspace'))).toBe(true);await expect(marks).toHaveCSS('position','absolute');
 const layout=await page.evaluate(()=>({pages:window.logosPageLayout7259(),height:dimensions()[1]*cm,overlay:getComputedStyle(p,'::after').backgroundImage}));
 expect(layout.overlay).toContain('rgb(217, 226, 236)');expect(layout.pages[1].start-layout.pages[0].height).toBeCloseTo(20,0);
 await page.locator('#zoom').evaluate(e=>{e.value=150;e.dispatchEvent(new Event('input',{bubbles:true}))});
 await expect(paper).toHaveCSS('zoom','1.5');await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBe(count);
 await page.evaluate(()=>{window.macMarks7320=[...document.querySelector('#logos-marks684').children];document.querySelector('main.workspace').scrollTop=500});
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 expect(await page.evaluate(()=>window.macMarks7320.every((m,i)=>m===document.querySelector('#logos-marks684').children[i]))).toBe(true);
 expect(await paper.innerHTML()).toBe(content);await page.reload();await expect(toggle).toHaveAttribute('aria-pressed','true');await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBe(count);expect(await paper.innerHTML()).toBe(content);
 await toggle.click();await expect(page.locator('body')).not.toHaveClass(/engine710-active/);await page.reload();await expect(toggle).toHaveAttribute('aria-pressed','false');expect(await paper.innerHTML()).toBe(content)
});
test('Diagnostic verifies local draft, research and cards without touching the active document',async({page})=>{
 await page.goto(url);const paper=page.locator('#paper');await paper.fill('Texto para conferir no diagnóstico');
 await page.evaluate(()=>window.logosOpenDiagnostic());const diag=page.locator('#logos7320-diagnostic');await expect(diag).toBeVisible();
 await expect(diag).toContainText('Mac 7.3.20 Beta');await expect(diag).toContainText('Leitura e gravação disponíveis');await expect(diag).toContainText('Conteúdo e nome conferidos');await expect(diag).toContainText('IA contextual externa e sincronização não estão habilitadas');
 const old=await paper.innerHTML();await diag.getByRole('button',{name:'Verificar novamente'}).click();await diag.getByRole('button',{name:'Fechar',exact:true}).click();expect(await paper.innerHTML()).toBe(old);
 await page.evaluate(()=>localStorage.setItem('logos-study-cards-v1','{"bad":true}'));await page.evaluate(()=>window.logosOpenDiagnostic());await expect(diag).toContainText('Acervo inconsistente');expect(await page.evaluate(()=>localStorage.getItem('logos-study-cards-v1'))).toBe('{"bad":true}');
 await diag.getByRole('button',{name:'Fechar',exact:true}).click();expect(await paper.innerHTML()).toBe(old)
});
test('Professional live dashboard counts overdue and blocked tasks without changing document before confirmation',async({page})=>{
 await page.goto(url);const paper=page.locator('#paper');await paper.fill('Original');const original=await paper.innerHTML();
 await page.evaluate(()=>window.logosActionBoard763());const d=page.locator('#logos-workspaces763');
 await d.getByLabel('Prazo',{exact:true}).fill('2000-01-01');await d.getByLabel('Situação',{exact:true}).selectOption('Bloqueada');
 await expect(d.locator('.lw-summary')).toHaveText('0/1 concluída(s) · 1 em atraso · 1 bloqueada(s)');
 await d.getByLabel('Situação',{exact:true}).selectOption('Concluída');await expect(d.locator('.lw-summary')).toHaveText('1/1 concluída(s) · 0 em atraso · 0 bloqueada(s)');
 await d.getByRole('button',{name:'Cancelar',exact:true}).click();expect(await paper.innerHTML()).toBe(original)
});
test('Academic evidence selects an existing library source without retyping or altering the library',async({page})=>{
 await page.goto(url);const paper=page.locator('#paper');await paper.fill('Texto original');
 const source={kind:'Livro',author:'SILVA, Ana',call:'Silva',title:'Pesquisa e método',year:'2022'};
 await page.evaluate(v=>localStorage.setItem('logos-research-library-v1',JSON.stringify([v])),source);
 await page.evaluate(()=>window.logosEvidence763());const d=page.locator('#logos-workspaces763');
 await d.getByLabel('Fonte cadastrada',{exact:true}).selectOption({label:'Silva — 2022 — Pesquisa e método'});
 await expect(d.getByLabel('Fonte (autor, ano, título)',{exact:true})).toHaveValue('Silva — 2022 — Pesquisa e método');
 await d.getByRole('button',{name:'Cancelar',exact:true}).click();await expect(paper).toHaveText('Texto original');expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('logos-research-library-v1')))).toEqual([source])
});
test('Study topic edits preserve scheduled review and answer edits restart learning',async({page})=>{
 await page.goto(url);const initial={id:'audit-card',topic:'Tema inicial',question:'Pergunta?',answer:'Resposta',due:Date.now()+86400000*7,streak:3};
 await page.evaluate(c=>localStorage.setItem('logos-study-cards-v1',JSON.stringify([c])),initial);
 await page.locator('#logos717-modes [data-mode="Study"]').click();await page.locator('#logos722-open').click();const d=page.locator('#logos-workspaces763');
 await d.getByRole('button',{name:'Editar',exact:true}).click();await d.getByLabel('Tema',{exact:true}).fill('Novo tema');await d.getByRole('button',{name:'Salvar cartão',exact:true}).click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('logos-study-cards-v1'))[0])).toEqual({...initial,topic:'Novo tema'});
 await d.getByRole('button',{name:'Editar',exact:true}).click();await d.getByLabel('Resposta',{exact:true}).fill('Resposta corrigida');await d.getByRole('button',{name:'Salvar cartão',exact:true}).click();
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('logos-study-cards-v1'))[0]);expect(after.streak).toBe(0);expect(after.due).toBeLessThan(initial.due);await expect(d).toContainText('1 para revisar hoje')
});
test('Intelligence reviews unwrapped text and excludes inline quotations from clarity counts',async({page})=>{
 await page.goto(url);const paper=page.locator('#paper');
 const content='palavra '.repeat(130).trim()+'.<p>Breve <q>'+('citação '.repeat(150))+'</q></p>';
 await paper.evaluate((p,v)=>{p.innerHTML=v;p.dispatchEvent(new Event('input',{bubbles:true}))},content);
 await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();await page.locator('#logos722-open').click();const d=page.locator('#logos-workspaces763');
 await expect(d).toContainText('131 palavras analisadas');await d.getByLabel('Mostrar',{exact:true}).selectOption('Parágrafos extensos');await expect(d.getByRole('button',{name:'Ir ao trecho'})).toHaveCount(1);await d.getByRole('button',{name:'Ir ao trecho'}).click();
 expect((await page.evaluate(()=>getSelection().toString())).length).toBeGreaterThan(500);expect(await paper.innerHTML()).toBe(content)
});
});

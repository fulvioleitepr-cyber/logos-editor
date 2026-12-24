import { test, expect, devices } from '@playwright/test';
import {readFileSync} from 'node:fs';
const release=JSON.parse(readFileSync(new URL('../release.json',import.meta.url),'utf8'));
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
 expect(m.overflow).toBe('hidden'); // fit mode must not expose horizontal scrolling
 expect(m.scroll).toBeLessThanOrEqual(m.client+2);
 await page.locator('#zoom').evaluate(e=>{e.value=200;e.dispatchEvent(new Event('input',{bubbles:true}))});
 await expect(page.locator('#z')).toHaveText('200%');
 await expect(page.locator('.workspace')).toHaveCSS('overflow-x','auto');
 const high=await page.locator('.workspace').evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth,root:document.documentElement.scrollWidth,viewport:innerWidth}));
 expect(high.scroll).toBeGreaterThan(high.client);expect(high.root).toBeLessThanOrEqual(high.viewport+1);
});

test('insert image, resize, align, border and persist',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/index.html');
 await expect(page.locator('#image693-insert')).toBeVisible();
 const bytes=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=40;c.height=20;const x=c.getContext('2d');x.fillStyle='red';x.fillRect(0,0,40,20);return Array.from(atob(c.toDataURL('image/png').split(',')[1]),v=>v.charCodeAt(0))});
 await page.locator('#paper').click();
 await page.locator('#pic').setInputFiles({name:'teste.png',mimeType:'image/png',buffer:Buffer.from(bytes)});
 await expect(page.locator('#paper img')).toHaveCount(1);
 await expect(page.locator('#image693-panel')).toBeVisible();
 await page.locator('#image693-width').fill('50');await page.locator('#image693-width').press('Tab');
 await expect(page.locator('#paper img')).toHaveAttribute('data-image-width','50');
 await page.locator('#image693-align').selectOption('right');
 await expect(page.locator('#paper figure')).toHaveAttribute('data-image-align','right');
 await page.locator('#image693-border').selectOption('2');
 await expect(page.locator('#paper img')).toHaveAttribute('data-image-border','2');
 await page.locator('#image693-rotate').click();
 await expect.poll(()=>page.locator('#paper img').evaluate(el=>el.naturalWidth)).toBe(20);
 await page.reload();
 await expect(page.locator('#paper img')).toHaveAttribute('data-image-width','50');
 await expect(page.locator('#paper figure')).toHaveAttribute('data-image-align','right');
 expect(errors).toEqual([]);
});

test('combined header and footer control preserves both page metadata fields',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 const details=page.locator('#logos-ipad-page-details');
 await expect(details).toBeVisible();
 await expect(page.locator('#logos-header694,#logos-footer694')).toHaveCount(0);
 await details.click();
 await expect(page.locator('#l66h')).toBeFocused();
 await page.locator('#l66h').fill('Cabeçalho acadêmico');
 await page.locator('#l66f').fill('Rodapé acadêmico');
 await page.locator('#l66apply').click();
 await page.reload();
 await details.click();
 await expect(page.locator('#l66h')).toHaveValue('Cabeçalho acadêmico');
 await expect(page.locator('#l66f')).toHaveValue('Rodapé acadêmico');
});
test('premium inspector opens, formats a paragraph and closes',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<p>Parágrafo premium</p>';const r=document.createRange();r.selectNodeContents(el.firstElementChild);const s=getSelection();s.removeAllRanges();s.addRange(r);el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#premium700-toggle').click();
 await expect(page.locator('#premium700')).toBeVisible();
 await expect(page.locator('#p700-font')).toHaveValue('Times New Roman');
 await page.locator('#p700-line').selectOption('2');
 await expect(page.locator('#paper p')).toHaveCSS('line-height','32px');
 await page.locator('#p700-close').click();
 await expect(page.locator('#premium700')).toBeHidden();
 expect(errors).toEqual([]);
});

test('compact workspace panels and distraction-free focus',async({page})=>{
 await page.setViewportSize({width:1180,height:820});
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#premium700-toggle').click();
 await expect(page.locator('#logos-nav683')).toHaveCSS('width','96px');
 await expect(page.locator('#premium700')).toHaveCSS('width','146px');
 const before=await page.locator('.workspace').evaluate(e=>e.clientWidth);
 await page.locator('#focusMode').click();
 await expect(page.locator('#logos-nav683')).toBeHidden();
 await expect(page.locator('#premium700')).toBeHidden();
 await expect.poll(()=>page.locator('.workspace').evaluate(e=>e.clientWidth)).toBeGreaterThan(before);
 await page.locator('#ipad7257-bars').click();
 await expect(page.locator('#premium700')).toBeVisible();
 await page.locator('#p700-close').click();
 await expect(page.locator('#premium700')).toBeHidden();
});

test('academic tools generate editable structure and reference',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').click();
 await page.locator('#logos717-modes [data-mode="Academic"]').click();
 await page.getByRole('button',{name:'Assistente acadêmico',exact:true}).click();
 await page.locator('#logos735-assistant button').filter({hasText:'Inserir estrutura de pesquisa'}).click();
 await page.locator('#a702-form [name=title]').fill('Pesquisa acadêmica');
 await page.locator('#a702-form [name=general]').fill('Investigar o tema');
 await page.locator('#a702-apply').click();
 await expect(page.locator('#paper')).toContainText('Investigar o tema');
 await expect(page.locator('#paper')).toContainText('Justificativa');
 await page.getByRole('button',{name:'Gerar referência',exact:true}).click();
 await page.locator('#a702-form [name=author]').fill('SILVA, João');
 await page.locator('#a702-form [name=title]').fill('Livro de teste');
 await page.locator('#a702-form [name=year]').fill('2026');
 await page.locator('#a702-apply').click();
 await expect(page.locator('#paper')).toContainText('Livro de teste');
 await page.reload();
 await expect(page.locator('#paper')).toContainText('Investigar o tema');
 await expect(page.locator('#paper')).toContainText('Livro de teste');
 expect(errors).toEqual([]);
});
test('essential toolbar icons remain accessible',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 for(const id of ['logos-ipad-page-details','logos-note683','image693-insert','proof691-open']){
 const b=page.locator('#'+id);await expect(b).toBeVisible();await expect(b.locator('svg')).toHaveCount(1);await expect(b).toHaveAttribute('aria-label',/.+/);
 }
});

test('print media excludes UI and preserves complete document flow',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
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
 await page.goto('http://127.0.0.1:8765/index.html');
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

test('failed archive preserves active document and prevents replacement',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').fill('Texto que não pode ser perdido');
 const result=await page.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new Error('quota simulated')};try{return {ok:archiveCurrent(),text:document.querySelector('#paper').innerText,status:document.querySelector('#status').textContent}}finally{Storage.prototype.setItem=original}});
 expect(result.ok).toBe(false);expect(result.text).toContain('Texto que não pode ser perdido');expect(result.status).toContain('Falha ao arquivar');
});
test('local IndexedDB recovery stores current draft',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').fill('Rascunho de recuperação');
 await expect.poll(()=>page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('logos-recovery-v1',2);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result;const q=db.transaction('snapshots','readonly').objectStore('snapshots').getAll();q.onsuccess=()=>{db.close();resolve(q.result.some(x=>x.draft.html.includes('Rascunho de recuperação')))};q.onerror=()=>reject(q.error)}}))).toBe(true);
});

test('automatic iPad pagination creates multiple sheets without changing saved HTML',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML=Array.from({length:90},(_,i)=>'<p>Parágrafo '+i+' de teste da paginação.</p>').join('');el.dispatchEvent(new Event('input',{bubbles:true}));});
 const before=await page.locator('#paper').innerHTML();
 await expect(page.locator('#engine710-toggle')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#engine710-info')).toHaveText(/^[2-9][0-9]* folha/);
 expect(await page.locator('#paper').innerHTML()).toBe(before);
 await page.locator('#engine710-toggle').click();
 await expect(page.locator('body')).not.toHaveClass(/engine710-active/);
 expect(await page.locator('#paper').innerHTML()).toBe(before);
 await page.reload();
 expect(await page.locator('#paper').innerHTML()).toBe(before);
 await expect(page.locator('#engine710-toggle')).toHaveAttribute('aria-pressed','false');
 await page.locator('#engine710-toggle').click();await expect(page.locator('body')).toHaveClass(/engine710-active/);
});

test('Automatic pagination spacing is suspended for export and restored afterward',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML=Array.from({length:90},(_,i)=>'<p>Parágrafo '+i+' de homologação.</p>').join('');el.dispatchEvent(new Event('input',{bubbles:true}));});
 await expect(page.locator('#engine710-toggle')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#engine710-info')).toHaveText(/^[2-9][0-9]* folha/);
 await page.evaluate(()=>{window.testResume=window.logosSuspendPagination()});
 await expect(page.locator('body')).not.toHaveClass(/engine710-active/);
 await page.evaluate(()=>window.testResume());
 await expect(page.locator('body')).toHaveClass(/engine710-active/);
});

test('Logos compact writing controls and zoom beyond fit',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await expect(page.locator('header>b').first()).toHaveText('Logos Edition');
 for(const name of ['Tachado','Sobrescrito','Subscrito'])await expect(page.locator('#fontbar').getByRole('button',{name,exact:true})).toBeVisible();
 await expect(page.locator('#logos712-size')).toBeVisible();
 await expect(page.locator('#writing686 select[aria-label="Estilo"]')).toBeHidden();
 await page.locator('#zoom').evaluate(el=>{el.value='200';el.dispatchEvent(new Event('input',{bubbles:true}))});
 await expect(page.locator('#z')).toHaveText('200%');
 await expect(page.locator('.workspace')).toHaveCSS('overflow-x','auto');
 await expect(page.locator('#paper')).toHaveCSS('zoom','2');
});

test('compact font selectors and line spacing icon',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await expect(page.locator('#fontFamily')).toHaveCSS('width','112px');
 await expect(page.locator('#logos712-size')).toHaveCSS('width','48px');
 await page.locator('#premium700-toggle').click();
 await expect(page.locator('select#p700-size')).toBeVisible();
 await expect(page.locator('#p700-size option[value="24"]')).toHaveCount(1);
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<p>Texto para teste</p>';const r=document.createRange();r.selectNodeContents(el.firstElementChild);getSelection().removeAllRanges();getSelection().addRange(r);el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#p700-size').selectOption('24');
 await expect(page.locator('#paper p font, #paper p span').first()).toHaveCSS('font-size','32px');
 await expect(page.locator('#writing686 .logos713-line svg')).toBeVisible();
 await expect(page.locator('#engine710-info')).toBeHidden();
});

test('academic wizard creates editable thesis and preserves previous document',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').fill('Documento anterior preservado');
 await page.locator('#logos717-modes [data-mode="Academic"]').click();
 await page.getByRole('button',{name:'Assistente acadêmico',exact:true}).click();
 await page.locator('#logos735-assistant button').filter({hasText:'Novo trabalho completo'}).click();
 await page.locator('#a702-form [name=type]').selectOption('Dissertação de mestrado');
 await page.locator('#a702-form [name=author]').fill('Maria da Silva');
 await page.locator('#a702-form [name=title]').fill('Educação e pesquisa');
 await page.locator('#a702-form [name=institution]').fill('Universidade de teste');
 await page.locator('#a702-form [name=general]').fill('Investigar o problema');
 page.once('dialog',d=>d.accept());
 await page.locator('#a702-apply').click();
 await expect(page.locator('#paper')).toContainText('Educação e pesquisa');
 await expect(page.locator('#paper')).toContainText('ABSTRACT');
 await expect(page.locator('#paper')).toContainText('Investigar o problema');
 await expect(page.locator('#paper [data-logos-toc] a').first()).toHaveText('1 INTRODUÇÃO');
 expect(await page.locator('#paper [data-page-break]').count()).toBeGreaterThan(5);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('logos-library-v2')).docs.some(d=>d.html.includes('Documento anterior preservado')))).toBe(true);
 await page.reload();
 await expect(page.locator('#paper')).toContainText('Educação e pesquisa');
 await expect(page.locator('#logos714-credit')).toContainText('Fúlvio Leite');
 await expect(page.locator('#fontbar [data-original-label="Mais"]')).toHaveCount(0);
});

test('academic source registry links author-date citations and sorted references',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<h1>INTRODUÇÃO</h1><p>Texto de pesquisa.</p><h1>REFERÊNCIAS</h1>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#logos717-modes [data-mode="Academic"]').click();
 async function add(author,call,title){await page.getByRole('button',{name:'Cadastrar fonte ABNT',exact:true}).click();for(const [k,v] of Object.entries({author,call,title,year:'2024',place:'Recife',publisher:'Editora de teste'}))await page.locator('#a702-form [name='+k+']').fill(v);await page.locator('#a702-apply').click();}
 await add('SOUZA, Ana','Souza','Obra B');await add('SILVA, João','Silva','Obra A');
 await expect(page.locator('#paper [data-logos-source715]').first()).toContainText('SILVA, João');
 await page.locator('#paper > p').first().click();
 await page.getByRole('button',{name:'Inserir citação autor-data',exact:true}).click();
 await page.locator('#a702-form [name=kind]').selectOption('Direta curta (até 3 linhas)');
 await page.locator('#a702-form [name=page]').fill('25');
 await page.locator('#a702-form [name=text]').fill('Trecho de teste');
 await page.locator('#a702-apply').click();
 await expect(page.locator('#paper [data-logos-citation715]')).toContainText('p. 25');
 await page.reload();
 await expect(page.locator('#paper [data-logos-source715]')).toHaveCount(2);
 await expect(page.locator('#paper [data-logos-citation715]')).toHaveCount(1);
});

test('four workspaces preserve the active document and provide study and diagnostic tools',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').fill('Documento preservado entre ambientes');
 const original=await page.locator('#paper').innerHTML();
 const mode=page.locator('#logos717-modes');
 await expect(mode.getByRole('button')).toHaveCount(4);
 await mode.getByRole('button',{name:'Logos Academic',exact:true}).click();
 await expect(page.getByRole('button',{name:'Assistente acadêmico',exact:true})).toBeVisible();
 await mode.getByRole('button',{name:'Logos Study',exact:true}).click();
 await expect(page.getByRole('button',{name:'Fichamento',exact:true})).toBeVisible();
 await mode.getByRole('button',{name:'Logos Intelligence',exact:true}).click();
 await page.getByRole('button',{name:'Diagnóstico de escrita',exact:true}).click();
 await expect(page.locator('#logos717-dialog')).toContainText('Palavras: 4');
 await page.locator('#logos717-dialog').getByRole('button',{name:'Fechar',exact:true}).click();
 await mode.getByRole('button',{name:'Logos Professional',exact:true}).click();
 expect(await page.locator('#paper').innerHTML()).toBe(original);
});

test('Portuguese proofreading opens and applies selected corrections only',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<p><strong>Voce</strong> conhece a excessão. Eles tem documentos.</p><blockquote>Voce tem uma citação.</blockquote>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();
 await page.getByRole('button',{name:'Ortografia e gramática',exact:true}).click();
 await expect(page.locator('#logos717-dialog')).toBeVisible();
 const result=page.locator('#logos718-results section').filter({hasText:'Acentuação'}).first();
 await result.getByRole('button',{name:'Aplicar',exact:true}).click();
 await expect(page.locator('#paper strong')).toHaveText('Você');
 await expect(page.locator('#paper blockquote')).toContainText('Voce');
 await expect(page.locator('#paper')).toContainText('excessão');
 await page.getByRole('button',{name:'Concluir',exact:true}).click();
 await page.reload();
 await expect(page.locator('#paper strong')).toHaveText('Você');
});

test('proofreading protects literal quotations and supports undo',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<p><strong>Voce</strong> foi à partir de casa. O agente vai trabalhar. Quero mais não menos. “Voce é citado”.</p><p data-logos-reference="1">Voce, referência.</p><p data-note="1">Voce, nota.</p>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();
 await page.getByRole('button',{name:'Ortografia e gramática',exact:true}).click();
 const results=page.locator('#logos718-results');
 await expect(results.locator('section')).toHaveCount(2);
 await results.locator('section').filter({hasText:'Crase'}).getByRole('button',{name:'Aplicar',exact:true}).click();
 await expect(page.locator('#paper')).toContainText('a partir de casa');
 await page.getByRole('button',{name:'Desfazer última',exact:true}).click();
 await expect(page.locator('#paper')).toContainText('à partir de casa');
 await results.locator('section').filter({hasText:'Acentuação'}).getByRole('button',{name:'Aplicar',exact:true}).click();
 await expect(page.locator('#paper strong')).toHaveText('Você');
 await expect(page.locator('#paper')).toContainText('“Voce é citado”');
 await expect(page.locator('#paper [data-logos-reference]')).toContainText('Voce');
 await expect(page.locator('#paper [data-note]')).toContainText('Voce');
 await page.getByRole('button',{name:'Concluir',exact:true}).click();
 await page.reload();
 await expect(page.locator('#paper strong')).toHaveText('Você');
});

test('automatic checklist reviews only selected criteria and reports academic checks',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<h1>INTRODUÇÃO</h1><p>Voce conhece a excessão. Eles tem documentos.</p>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();
 await page.getByRole('button',{name:'Checklist de revisão',exact:true}).click();
 await expect(page.locator('#logos7110-run')).toBeDisabled();
 await page.locator('#logos7110-checklist input[value="Acentuação"]').check();
 await page.locator('#logos7110-checklist input[value="estrutura"]').check();
 await page.locator('#logos7110-checklist input[value="fontes"]').check();
 await page.locator('#logos7110-checklist input[value="abnt"]').check();
 await page.locator('#logos7110-run').click();
 await expect(page.locator('#logos718-results > section')).toHaveCount(1);
 await expect(page.locator('#logos718-results > section')).toContainText('Acentuação');
 await expect(page.locator('#logos7110-report')).toContainText('Estrutura e legibilidade');
 await expect(page.locator('#logos7110-report')).toContainText('Citações e referências');
 await expect(page.locator('#logos7110-report')).toContainText('Configuração básica ABNT');
 await expect(page.locator('#paper')).toContainText('Voce');
 await page.locator('#logos718-results > section').getByRole('button',{name:'Aplicar',exact:true}).click();
 await expect(page.locator('#paper')).toContainText('Você');
 await expect(page.locator('#paper')).toContainText('excessão');
 await page.getByRole('button',{name:'Alterar critérios',exact:true}).click();
 await expect(page.locator('#logos7110-checklist')).toBeVisible();
});

test('academic center opens all nine modules and methodology inserts a guided research plan',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').fill('Pesquisa acadêmica');
 await page.getByRole('button',{name:'Logos Academic',exact:true}).click();
 await page.getByRole('button',{name:'Central acadêmica',exact:true}).click();
 await expect(page.locator('#logos720-center button')).toHaveCount(9);
 await page.locator('#logos720-center button').filter({hasText:'Metodologia'}).click();
 await page.locator('#a702-form [name=theme]').fill('Filosofia da educação');
 await page.locator('#a702-form [name=problem]').fill('Como se desenvolve a autonomia?');
 await page.locator('#a702-form [name=approach]').selectOption('Qualitativa');
 await page.locator('#a702-apply').click();
 await expect(page.locator('#paper')).toContainText('PLANEJAMENTO DA PESQUISA');
 await expect(page.locator('#paper')).toContainText('Filosofia da educação');
 await expect(page.locator('#paper')).toContainText('Qualitativa');
 await page.reload();
 await expect(page.locator('#paper')).toContainText('Como se desenvolve a autonomia?');
});
test('academic review analyzes selected criteria without modifying document',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<h1>INTRODUÇÃO</h1><p>[Desenvolva o tema]</p>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 const before=await page.locator('#paper').innerHTML();
 await page.getByRole('button',{name:'Logos Academic',exact:true}).click();
 await page.getByRole('button',{name:'Revisão ABNT',exact:true}).click();
 await page.locator('#logos720-review input[value=format]').uncheck();
 await page.getByRole('button',{name:'Analisar trabalho',exact:true}).click();
 await expect(page.locator('#logos720-review-result')).toContainText('METODOLOGIA');
 await expect(page.locator('#logos720-review-result')).toContainText('Campos pendentes');
 await expect(page.locator('#logos720-review-result')).not.toContainText('Configuração básica');
 expect(await page.locator('#paper').innerHTML()).toBe(before);
 await page.getByRole('button',{name:'Concluir',exact:true}).click();
 await page.getByRole('button',{name:'Minhas fontes',exact:true}).click();
 await expect(page.locator('#logos720-library')).toContainText('Nenhuma fonte encontrada');
});

test('manual references are sorted without losing formatting or moving appendices',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<h1>INTRODUÇÃO</h1><p>Texto original.</p><p><strong>REFERÊNCIAS</strong></p><p>SOUZA, Maria. <i>Obra B.</i></p><p>ALMEIDA, João. <b>Obra A.</b></p><h1>APÊNDICE A</h1><p>Material complementar.</p>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.getByRole('button',{name:'Logos Academic',exact:true}).click();
 await page.getByRole('button',{name:'Ordenar referências',exact:true}).click();
 await expect(page.locator('#paper > p').nth(2)).toContainText('ALMEIDA');
 await expect(page.locator('#paper > p').nth(3)).toContainText('SOUZA');
 await expect(page.locator('#paper b')).toHaveText('Obra A.');
 await expect(page.locator('#paper i')).toHaveText('Obra B.');
 await expect(page.locator('#paper > p').last()).toHaveText('Material complementar.');
});
test('academic table of contents recognizes imported plain titles and updates without duplication',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<p>RESUMO</p><p>Texto do resumo.</p><p>SUMÁRIO</p><p><b>1 INTRODUÇÃO</b></p><p>Texto original.</p><p>1.1 Objetivos</p><p>2 METODOLOGIA</p><p>REFERÊNCIAS</p>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.getByRole('button',{name:'Logos Academic',exact:true}).click();
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Sumário por títulos',exact:true}).click();
 await expect(page.locator('#paper [data-logos-toc] a')).toHaveCount(4);
 await expect(page.locator('#paper [data-logos-toc]')).not.toContainText('RESUMO');
 await expect(page.locator('#paper h2')).toHaveText('1.1 Objetivos');
 await page.getByRole('button',{name:'Sumário por títulos',exact:true}).click();
 await expect(page.locator('#paper [data-logos-toc]')).toHaveCount(1);
 await page.reload();
 await expect(page.locator('#paper [data-logos-toc] a')).toHaveCount(4);
});

test('professional templates preserve the previous document and create an editable report',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').fill('Documento anterior preservado');
 await page.locator('#logos722-open').click();
 await expect(page.locator('#logos722-center button')).toHaveCount(7);
 await page.locator('#logos722-center button').filter({hasText:'Modelos profissionais'}).click();
 await page.locator('#logos722-dialog [name=kind]').selectOption('Relatório profissional');
 await page.locator('#logos722-dialog [name=title]').fill('Relatório de atividades');
 await page.locator('#logos722-dialog [name=body]').fill('Resultados do período');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Criar documento',exact:true}).click();
 await expect(page.locator('#paper')).toContainText('Relatório de atividades');
 await expect(page.locator('#paper')).toContainText('Resultados do período');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('logos-library-v2')).docs.some(d=>d.html.includes('Documento anterior preservado')))).toBe(true);
});
test('professional replace previews matches, preserves marked citations and persists changes',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<p><strong>instituição</strong> e instituição.</p><blockquote>instituição</blockquote>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#logos722-open').click();
 await page.locator('#logos722-center button').filter({hasText:'Localizar e substituir'}).click();
 await page.locator('#logos722-find [name=find]').fill('instituição');
 await page.locator('#logos722-find [name=replace]').fill('colégio');
 await expect(page.locator('#logos722-find-status')).toContainText('2 ocorrência');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Substituir todas',exact:true}).click();
 await expect(page.locator('#paper strong')).toHaveText('colégio');
 await expect(page.locator('#paper blockquote')).toHaveText('instituição');
 await page.reload();
 await expect(page.locator('#paper strong')).toHaveText('colégio');
});

test('manual zoom above 127 percent persists during editing, resizing, mode changes and reload',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#zoom').evaluate(e=>{e.value='160';e.dispatchEvent(new Event('input',{bubbles:true}))});
 await expect(page.locator('#z')).toHaveText('160%');
 await page.locator('#paper').fill('Texto com ampliação fixa.');
 await page.getByRole('button',{name:'Logos Academic',exact:true}).click();
 await expect(page.locator('#z')).toHaveText('160%');
 await page.setViewportSize({width:900,height:1100});
 await expect(page.locator('#z')).toHaveText('160%');
 await page.reload();
 await expect(page.locator('#z')).toHaveText('160%');
 expect(await page.locator('#paper').evaluate(e=>parseFloat(e.style.zoom))).toBeCloseTo(1.6);
 await page.locator('#zoom').evaluate(e=>{e.value='200';e.dispatchEvent(new Event('input',{bubbles:true}))});
 await expect(page.locator('#z')).toHaveText('200%');
 await expect(page.locator('main.workspace')).toHaveClass(/logos712-zoomed/);
});

test('fit page restores automatic zoom while manual zoom persists independently',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#zoom').evaluate(e=>{e.value='180';e.dispatchEvent(new Event('input',{bubbles:true}))});
 await expect(page.locator('#z')).toHaveText('180%');
 await page.locator('#fitPage').evaluate(e=>e.click());
 await expect.poll(()=>page.locator('#zoom').evaluate(e=>Number(e.value))).toBeLessThanOrEqual(100);
 expect(await page.evaluate(()=>localStorage.getItem('logos-view-zoom-v1'))).toBeNull();
 await page.reload();
 await expect(page.locator('main.workspace')).not.toHaveClass(/logos712-zoomed/);
});
test('professional replace does not change registered reference metadata or visible bibliography',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<p>instituição</p><h1>REFERÊNCIAS</h1><div data-logos-refs715="1"><p data-logos-source715="{}">instituição</p></div>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#logos722-open').click();
 await page.locator('#logos722-center button').filter({hasText:'Localizar e substituir'}).click();
 await page.locator('#logos722-find [name=find]').fill('instituição');
 await page.locator('#logos722-find [name=replace]').fill('colégio');
 await expect(page.locator('#logos722-find-status')).toContainText('1 ocorrência');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Substituir todas',exact:true}).click();
 await expect(page.locator('#paper > p')).toHaveText('colégio');
 await expect(page.locator('#paper [data-logos-source715]')).toHaveText('instituição');
});

test('page orientation and size are visible, editable and persisted from writing toolbar',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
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
test.describe('desktop layout',()=>{
 test.use({viewport:{width:1440,height:900},isMobile:false,hasTouch:false,deviceScaleFactor:1,userAgent:devices['Desktop Safari'].userAgent});
 test('compact desktop ribbon leaves room to write and retains four modes',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 const bounds=await page.locator('main.workspace').boundingBox();
 expect(bounds.height).toBeGreaterThan(600);
 await expect(page.locator('#logos717-modes button[data-mode]')).toHaveCount(4);
 await expect(page.locator('#logos725-orientation')).toBeVisible();
 expect((await page.locator('#fontFamily').boundingBox()).width).toBeGreaterThanOrEqual(170);
 await page.locator('#logos725-orientation').selectOption('Paisagem');
 await expect(page.locator('#orientation')).toHaveValue('Paisagem');
 });
});

test('iPad retains touch layout and common page controls',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await expect(page.locator('body')).not.toHaveClass(/logos726-desktop/);
 await expect(page.locator('#logos726-density')).toBeHidden();
 await expect(page.locator('#logos725-orientation')).toBeVisible();
 await expect(page.locator('#logos717-modes button[data-mode]')).toHaveCount(4);
});
test.describe('Mac adaptive layout',()=>{
 test.use({viewport:{width:1440,height:900},isMobile:false,hasTouch:false,deviceScaleFactor:1,userAgent:devices['Desktop Safari'].userAgent});
 test('slim chrome, narrow inspector and reversible ribbon collapse',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await expect(page.locator('body')).toHaveClass(/logos726-desktop/);
 expect((await page.locator('body > header').boundingBox()).height).toBeLessThanOrEqual(32);
 await page.locator('#premium700-toggle').click();
 await expect(page.locator('#premium700')).toBeVisible();
 expect((await page.locator('#premium700').boundingBox()).width).toBeLessThanOrEqual(159);
 const before=(await page.locator('main.workspace').boundingBox()).height;
 await page.locator('#logos726-density').click();
 await expect(page.locator('#fontbar')).toBeHidden();
 expect((await page.locator('main.workspace').boundingBox()).height).toBeGreaterThan(before);
 await page.locator('#logos726-density').click();
 await expect(page.locator('#fontbar')).toBeVisible();
 });
});

test('quick writing toolbar opens shared revision and statistics tools',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').evaluate(el=>{el.innerHTML='<p>Texto de teste.</p>';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.locator('#logos727-stats').click();
 await expect(page.locator('#logos727-dialog')).toContainText('Palavras');
 await expect(page.locator('#logos727-dialog')).toContainText('Caracteres com espaços');
 await page.locator('#logos727-dialog').getByRole('button',{name:'Fechar',exact:true}).click();
 await page.locator('#logos727-review').click();
 await expect(page.locator('#logos717-dialog')).toBeVisible();
});
test('quick find and replace opens without switching workspaces',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#logos727-find').click();
 await expect(page.locator('#logos722-find')).toBeVisible();
 await expect(page.getByRole('button',{name:'Logos Professional',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('dark blue wordmark is unique and credit remains fully visible in footer',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await expect(page.locator('#logos728-brand')).toHaveText('Logos Edition');
 await expect(page.locator('#logos714-credit .logos7247-brand')).toHaveText('Logos Edition');
 await expect(page.locator('#logos714-credit')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 await expect(page.locator('body > header')).not.toContainText('Fúlvio Leite');
 await expect(page.locator('footer #logos714-credit')).toContainText(release.version);
});

test.describe('Mac paragraph formatting',()=>{
 test.use({viewport:{width:1440,height:900},isMobile:false,hasTouch:false,deviceScaleFactor:1,userAgent:devices['Desktop Safari'].userAgent});
 test('paragraph controls preserve other paragraphs and save chosen formatting',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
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
});

test.describe('release check with isolated HTTP fixture',()=>{
 test.use({serviceWorkers:'block'});
 test('release check announces a newer version without reloading the active draft',async({page})=>{
 const next=release.version.split('.').map(Number);next[2]++;const future=next.join('.');
 let advertised=release.version;
 await page.route('**/release.json*',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({...release,version:advertised})}));
 await Promise.all([page.waitForResponse(r=>r.url().includes('/release.json')),page.goto('http://127.0.0.1:8765/index.html')]);
 await page.locator('#paper').fill('Documento preservado durante a consulta de atualização.');
 await expect(page.locator('#update703')).not.toContainText(future);
 advertised=future;
 await expect.poll(async()=>{await page.evaluate(()=>window.dispatchEvent(new Event('online')));return page.locator('#update703').textContent()}).toContain('Atualizar '+future);
 await expect(page.locator('#paper')).toContainText('Documento preservado');
 await expect(page.locator('footer #logos714-credit')).toContainText(release.version);
 });
});

test.describe('Mac centered title',()=>{
 test.use({viewport:{width:1440,height:900},isMobile:false,hasTouch:false,deviceScaleFactor:1,userAgent:devices['Desktop Safari'].userAgent});
 test('document title is centered and remains editable',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 const header=await page.locator('body > header').boundingBox();
 const title=await page.locator('#name').boundingBox();
 expect(Math.abs((title.x+title.width/2)-(header.x+header.width/2))).toBeLessThan(5);
 await page.locator('#name').fill('Meu documento');
 await page.reload();
 await expect(page.locator('#name')).toHaveValue('Meu documento');
 });
});

test.describe('Mac uncluttered title',()=>{test.use({viewport:{width:1440,height:900},isMobile:false,hasTouch:false,deviceScaleFactor:1,userAgent:devices['Desktop Safari'].userAgent});test('duplicate wordmark hidden and clear formatting explicitly labelled',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');await expect(page.locator('#logos728-brand')).toBeHidden();await expect(page.locator('#logos727-clear')).toHaveText('Limpar formato');await expect(page.locator('#name')).toBeVisible()})});
test('predefined palettes apply actual selected text colors',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');await page.locator('#paper').fill('Teste de cores');const select=()=>page.evaluate(()=>{const p=document.querySelector('#paper');p.focus();const r=document.createRange();r.selectNodeContents(p);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))});await select();await page.locator('#logos7216-font').click();await page.locator('#logos7216-palette [data-color="#C00000"]').click();await expect(page.locator('#paper')).toContainText('Teste de cores');expect(await page.locator('#paper').evaluate(p=>[...p.querySelectorAll('*')].some(e=>getComputedStyle(e).color==='rgb(192, 0, 0)'))).toBe(true);await select();await page.locator('#logos7216-highlight').click();await page.locator('#logos7216-palette [data-color="#FFFF00"]').click();expect(await page.locator('#paper').evaluate(p=>[...p.querySelectorAll('*')].some(e=>getComputedStyle(e).backgroundColor==='rgb(255, 255, 0)'))).toBe(true);});
test('workspace descriptions and lower professional center',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');await expect(page.locator('#logos717-modes [data-mode="Academic"]')).toHaveAttribute('title',/ABNT/);await expect(page.locator('footer #logos722-open')).toBeAttached();await expect(page.locator('#logos717-modes button')).toHaveCount(4)});
test('Guardian opens backup center without modifying document',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');await page.locator('#paper').fill('Documento protegido');await page.locator('#logos7219-backup').click();await expect(page.locator('#logos7219-dialog')).toBeVisible();await expect(page.locator('#logos7219-dialog')).toContainText('Exportar backup completo');await page.locator('#logos7219-dialog').getByRole('button',{name:'Fechar'}).click();await expect(page.locator('#paper')).toHaveText('Documento protegido')});
test('symbol library offers hundreds of characters and inserts at saved cursor',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');await page.locator('#paper').fill('Logos ');await page.evaluate(()=>{const p=document.querySelector('#paper');p.focus();const r=document.createRange();r.selectNodeContents(p);r.collapse(false);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))});await page.locator('#logos7220-shortcut').click();expect(await page.locator('#logos7220-grid button').count()).toBeGreaterThan(250);await page.locator('#logos7220-category').selectOption('Grego');await page.locator('#logos7220-grid [data-symbol="λ"]').click();await expect(page.locator('#paper')).toContainText('Logos λ');await page.locator('#logos7220-shortcut').click();await page.locator('#logos7220-category').selectOption('Recentes');await expect(page.locator('#logos7220-grid [data-symbol="λ"]')).toBeVisible()});
test('paragraph shading and list style choices',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');await page.locator('#paper').evaluate(p=>{p.innerHTML='<p>Beta</p><p>Alfa</p>';p.focus();const r=document.createRange();r.selectNodeContents(p.firstElementChild);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))});await page.locator('#logos7221-shading').click();await page.locator('#logos7221-dialog').getByRole('button',{name:'#FFF2CC',exact:true}).click();expect(await page.locator('#paper p').first().evaluate(e=>e.style.backgroundColor)).toBe('rgb(255, 242, 204)');await page.locator('#writing686 [aria-label="Lista numerada"]').click();await expect(page.locator('#logos7221-dialog')).toContainText('I. II. III.');await page.locator('#logos7221-dialog').getByRole('button',{name:'Cancelar'}).click();await expect(page.locator('#fontbar [aria-label="Sobrescrito"]')).toHaveAttribute('title',/acima/);await expect(page.locator('#logos7221-sort')).toBeAttached()});
test('clipboard toolbar inserts text at saved cursor via permission fallback',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');await page.locator('#paper').fill('Logos ');await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{readText:()=>Promise.reject(new Error('denied'))}});const p=document.querySelector('#paper');p.focus();const r=document.createRange();r.selectNodeContents(p);r.collapse(false);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new Event('selectionchange'))});await expect(page.locator('#logos7222-copy')).toBeVisible();await page.locator('#logos7222-paste').click();await page.locator('#logos7222-paste-dialog textarea').fill('Edition');await page.locator('#logos7222-insert').click();await expect(page.locator('#paper')).toContainText('Logos Edition')});
test('six page number positions persist and configure print and preview',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');await page.locator('#logos7223-numbering').click();await page.locator('#l66n').check();await expect(page.locator('#l66pos')).toHaveValue('bottom');await page.locator('#l66pos').selectOption('bottom');await page.locator('#l66align').selectOption('center');await page.locator('#l66apply').click();await expect.poll(()=>page.locator('#printPage').textContent()).toContain('@bottom-center');await page.reload();await page.locator('#logos7223-numbering').click();await expect(page.locator('#l66align')).toHaveValue('center');await page.locator('#l66pos').selectOption('top');await page.locator('#l66align').selectOption('left');await page.locator('#l66apply').click();await expect.poll(()=>page.locator('#printPage').textContent()).toContain('@top-left')});
test.describe('Desktop persistent clipboard and tooltips',()=>{test.use({viewport:{width:1440,height:900},isMobile:false,hasTouch:false,deviceScaleFactor:1,userAgent:devices['Desktop Safari'].userAgent});test('copy paste remain visible and tooltip appears',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');await expect(page.locator('#logos7222-copy')).toBeInViewport();await expect(page.locator('#logos7222-paste')).toBeInViewport();await page.locator('#logos7222-copy').hover();await expect(page.locator('#logos7223-tooltip')).toContainText('Copiar seleção');await expect(page.locator('#logos7223-tooltip')).toBeVisible();await page.locator('#fontbar').evaluate(e=>e.scrollLeft=e.scrollWidth);await expect(page.locator('#logos7222-copy')).toBeInViewport()})});
test.describe('Desktop enhanced hover',()=>{test.use({viewport:{width:1440,height:900},isMobile:false,hasTouch:false,deviceScaleFactor:1,userAgent:devices['Desktop Safari'].userAgent});test('copy button highlights and magnifies icon without changing layout',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');const b=page.locator('#logos7222-copy');const before=await b.boundingBox();await b.hover();await expect(b).toHaveCSS('background-color','rgb(207, 221, 240)');await expect(b.locator('svg')).toHaveCSS('transform','matrix(1.22, 0, 0, 1.22, 0, 0)');expect((await b.boundingBox()).width).toBeCloseTo(before.width,0);await page.locator('#name').hover();await expect(b.locator('svg')).toHaveCSS('transform','none')})});
test('distinct academic commands have visible labels and insert a persistent note',async({page})=>{await page.goto('http://127.0.0.1:8765/index.html');for(const [id,label] of [['logos-ipad-page-details','Cabeçalho e rodapé'],['logos-note683','Nota de rodapé acadêmica']]){const b=page.locator('#'+id);await expect(b).toHaveAttribute('aria-label',label);await expect(b.locator('.logos7225-label')).toBeVisible();await expect(b.locator('.logos7225-label')).toHaveText(label)}await page.locator('#paper').fill('Texto acadêmico');await page.locator('#paper').press('End');page.once('dialog',d=>d.accept('Nota acadêmica de teste'));await page.locator('#logos-note683').click();await expect(page.locator('#paper sup')).toHaveText('[1]');await expect(page.locator('#paper [data-note="1"]')).toContainText('Nota acadêmica de teste');await page.reload();await expect(page.locator('#paper [data-note="1"]')).toContainText('Nota acadêmica de teste');await page.locator('#proof691-open').click();await expect(page.locator('#proof691-pages .proof691-notes')).toContainText('Nota acadêmica de teste')});
test('DOCX preserves native academic formatting, table dimensions, nested lists and page furniture',async({page},testInfo)=>{
 test.setTimeout(90000);
 await page.goto('http://127.0.0.1:8765/index.html');
 const expected=await page.locator('#paper').evaluate(el=>{
  el.innerHTML='<h1 style="font-size:18pt;text-align:center;margin:0 0 12pt">Exposição bíblica</h1><p style="font-size:12pt;line-height:1.5;text-align:justify;margin:0 0 6pt;text-indent:1.25cm;background-color:#fff2cc">Texto <strong>negrito</strong> X<sup>2</sup>.<sup>[1]</sup></p><p style="margin:0"><br></p><ol start="3" style="list-style-type:upper-roman"><li>Primeiro<ol style="list-style-type:lower-alpha"><li>Subitem</li></ol></li><li>Segundo</li></ol><table style="width:60%;margin:0 auto"><tr><td style="width:30%;padding:4pt;background:#d9ead3">Célula A</td><td style="width:70%;padding:4pt">Célula B</td></tr></table><figure data-logos-image="1" data-image-align="right"><img style="width:100px;height:50px"><figcaption>Legenda de imagem</figcaption></figure><div data-page-break="1"></div><p style="text-align:right">Página dois</p><p data-note="1">[1] Nota acadêmica</p>';
  const canvas=document.createElement('canvas');canvas.width=200;canvas.height=100;canvas.getContext('2d').fillRect(0,0,200,100);el.querySelector('img').src=canvas.toDataURL();
  el.style.setProperty('--logos-header',encodeURIComponent('Cabeçalho'));
  el.style.setProperty('--logos-footer',encodeURIComponent('Rodapé'));
  el.style.setProperty('--logos-numbers','1');el.style.setProperty('--logos-number-position','bottom');el.style.setProperty('--logos-number-align','right');
  el.dispatchEvent(new Event('input',{bubbles:true}));
  return {tableWidth:el.querySelector('table').offsetWidth*15,cells:[...el.querySelectorAll('td')].map(cell=>cell.offsetWidth*15)};
 });
 await page.locator('#paper img').evaluate(img=>img.decode());
 const before=await page.locator('#paper').innerHTML();
 await page.locator('#zoom').evaluate(e=>{e.value=200;e.dispatchEvent(new Event('input',{bubbles:true}))});
 await expect(page.locator('#z')).toHaveText('200%');
 const downloadPromise=page.waitForEvent('download',{timeout:60000});
 await page.getByRole('button',{name:'Exportar Word DOCX',exact:true}).click();
 const download=await downloadPromise;
 const path=testInfo.outputPath('fidelidade.docx');await download.saveAs(path);
 const {execFileSync}=await import('node:child_process');
 execFileSync('python3',['-c',`
import sys, json, zipfile, xml.etree.ElementTree as E
expected=json.loads(sys.argv[2])
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main','wp':'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'}
def attr(el,k): return el.attrib['{'+ns['w']+'}'+k]
with zipfile.ZipFile(sys.argv[1]) as z:
 assert z.testzip() is None
 doc=E.fromstring(z.read('word/document.xml'))
 def get(path): return doc.find(path, ns)
 assert int(attr(get('.//w:pgSz'),'w'))==11906
 assert int(attr(get('.//w:pgSz'),'h'))==16838
 mar=get('.//w:pgMar')
 assert abs(int(attr(mar,'top'))-1701)<=1 and abs(int(attr(mar,'left'))-1701)<=1
 assert abs(int(attr(mar,'bottom'))-1134)<=1 and abs(int(attr(mar,'right'))-1134)<=1
 paras=doc.findall('./w:body/w:p',ns)
 def content(p): return ''.join(t.text or '' for t in p.findall('.//w:t',ns))
 p=next(p for p in paras if content(p).startswith('Texto'))
 assert attr(p.find('./w:pPr/w:spacing',ns),'line')=='360'
 assert abs(int(attr(p.find('./w:pPr/w:ind',ns),'firstLine'))-709)<=1
 assert attr(p.find('./w:pPr/w:jc',ns),'val')=='both'
 assert attr(p.find('./w:pPr/w:shd',ns),'fill')=='FFF2CC'
 assert any(r.find('./w:rPr/w:b',ns) is not None and content(r)=='negrito' for r in p.findall('./w:r',ns))
 sup=next(r for r in p.findall('./w:r',ns) if content(r)=='2')
 assert attr(sup.find('./w:rPr/w:vertAlign',ns),'val')=='superscript'
 assert attr(sup.find('./w:rPr/w:sz',ns),'val')=='24'
 assert get('.//w:footnoteReference') is not None
 assert 'Nota acadêmica' in z.read('word/footnotes.xml').decode()
 assert 'Cabeçalho' in z.read('word/header1.xml').decode()
 assert 'Rodapé' in z.read('word/footer1.xml').decode()
 assert 'PAGE' in z.read('word/footer1.xml').decode()
 table=get('.//w:tbl')
 assert attr(table.find('./w:tblPr/w:tblW',ns),'type')=='dxa'
 assert abs(int(attr(table.find('./w:tblPr/w:tblW',ns),'w'))-expected['tableWidth'])<=30
 assert attr(table.find('./w:tblPr/w:jc',ns),'val')=='center'
 widths=[int(attr(c,'w')) for c in table.findall('./w:tr/w:tc/w:tcPr/w:tcW',ns)]
 assert len(widths)==2 and all(abs(a-b)<=30 for a,b in zip(widths,expected['cells']))
 numbering=E.fromstring(z.read('word/numbering.xml'))
 formats={attr(n,'val') for n in numbering.findall('.//w:numFmt',ns)}
 assert {'upperRoman','lowerLetter'}<=formats
 assert any(attr(e,'val')=='3' for e in numbering.findall('.//w:start',ns))
 levels=[attr(e,'val') for e in doc.findall('.//w:numPr/w:ilvl',ns)]
 assert '1' in levels
 extent=get('.//wp:extent')
 assert extent is not None and abs(int(extent.attrib['cx'])-952500)<100 and abs(int(extent.attrib['cy'])-476250)<100
 assert get('.//w:br[@w:type="page"]') is not None
 assert 'Página dois' in content(paras[-1])
`,path,JSON.stringify(expected)],{encoding:'utf8'});
 expect(await page.locator('#paper').innerHTML()).toBe(before);
 await page.reload();
 await expect(page.locator('#paper')).toContainText('Exposição bíblica');
});

test('iPad keeps the exact horizontal position after releasing a one-finger sheet drag',async({page})=>{
 test.setTimeout(90000);
 await page.goto('http://127.0.0.1:8765/index.html');
 const paper=page.locator('#paper'),workspace=page.locator('main.workspace'),slider=page.locator('#zoom');
 await paper.fill(Array.from({length:100},(_,i)=>'Parágrafo '+i+' com texto para verificar a edição e a posição da folha.').join('\n'));
 const sample=()=>page.evaluate(()=>{
  const work=document.querySelector('main.workspace'),r=work.getBoundingClientRect(),sheet=document.querySelector('#paper').getBoundingClientRect();
  const bar=['header','#fontbar','#writing686','footer'].map(s=>{const a=document.querySelector(s).getBoundingClientRect();return [a.x,a.y,a.width,a.height].map(n=>Math.round(n*100)/100)});
  return {x:work.scrollLeft,y:work.scrollTop,max:Math.max(0,work.scrollWidth-work.clientWidth),zoomed:work.classList.contains('logos712-zoomed'),root:[scrollX,document.documentElement.scrollLeft],sheetX:sheet.left,bar,viewport:[r.x,r.y,r.width,r.height],touch:getComputedStyle(work).touchAction};
 });
 async function finger(type,x,y=100){
  return workspace.evaluate((w,{type,x,y})=>{
   const r=w.getBoundingClientRect(),e=new Event(type,{bubbles:true,cancelable:true});
   Object.defineProperty(e,'touches',{value:type==='touchend'||type==='touchcancel'?[]:[{identifier:91,clientX:r.left+x,clientY:r.top+y}]});
   w.querySelector('#paper').dispatchEvent(e);return e.defaultPrevented;
  },{type,x,y});
 }
 const waitFrames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 for(const viewport of [{width:834,height:1194},{width:1194,height:834}]){
  await page.setViewportSize(viewport);
  await waitFrames();
  for(const value of [100,110,127,128,129,130,150,175,200]){
   await slider.evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},value);
   await workspace.evaluate(w=>{w.scrollLeft=0;w.scrollTop=0});
   await waitFrames();const before=await sample();
   expect(before.touch).toBe('pan-y');
   await finger('touchstart',320);
   const prevented=await finger('touchmove',200);
   await finger('touchend',200);
   await waitFrames();
   const after=await sample();const expected=before.zoomed&&before.max>1?Math.min(before.max,120):0;
   expect(Math.abs(after.x-expected)).toBeLessThanOrEqual(1);
   expect(after.bar).toEqual(before.bar);expect(after.viewport).toEqual(before.viewport);expect(after.root).toEqual([0,0]);
   expect(after.y).toBe(before.y);
   if(before.zoomed&&before.max>1){
    expect(prevented).toBe(true);
    // Emulate a delayed horizontal correction from the browser after finger release:
    await workspace.evaluate(w=>{w.scrollLeft=0});await waitFrames();
    const settled=await sample();expect(Math.abs(settled.x-expected)).toBeLessThanOrEqual(1);
    // The next intentional drag must override the held position, not snap back.
    await finger('touchstart',200);await finger('touchmove',260);await finger('touchend',260);
    await waitFrames();
    expect(Math.abs((await sample()).x-Math.max(0,expected-60))).toBeLessThanOrEqual(1);
   }else expect(prevented).toBe(false);
  }
  // A predominantly vertical gesture remains native, with no horizontal capture.
  await finger('touchstart',200,100);
  expect(await finger('touchmove',203,170)).toBe(false);
  expect(await finger('touchend',203,170)).toBe(false);
 }
 await expect(page.locator('#z')).toHaveText('200%');
 await expect(paper).toContainText('Parágrafo 99');
});

test('iPad portrait keeps deliberate horizontal position beyond native momentum and during vertical gestures',async({page})=>{
 await page.setViewportSize({width:1194,height:834});await page.goto('http://127.0.0.1:8765/index.html');
 await expect(page.locator('#logos725-orientation')).toHaveValue('Retrato');
 const w=page.locator('main.workspace');
 await page.locator('#zoom').evaluate(e=>{e.value=200;e.dispatchEvent(new Event('input',{bubbles:true}))});
 const finger=(type,x,y)=>w.evaluate((work,{type,x,y})=>{const event=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(event,'touches',{value:type==='touchend'?[]:[{identifier:7,clientX:x,clientY:y}]});work.querySelector('#paper').dispatchEvent(event);return event.defaultPrevented},{type,x,y});
 await finger('touchstart',400,300);expect(await finger('touchmove',250,300)).toBe(true);await finger('touchend',250,300);
 const target=await w.evaluate(e=>e.scrollLeft);expect(target).toBeGreaterThan(100);
 await page.waitForTimeout(950);
 await w.evaluate(e=>{e.scrollLeft=0;e.dispatchEvent(new Event('scroll'))});
 await expect.poll(()=>w.evaluate(e=>e.scrollLeft)).toBeCloseTo(target,0);
 await finger('touchstart',250,300);expect(await finger('touchmove',251,420)).toBe(false);
 await w.evaluate(e=>{e.scrollLeft=0;e.dispatchEvent(new Event('scroll'))});await finger('touchend',251,420);
 await expect.poll(()=>w.evaluate(e=>e.scrollLeft)).toBeCloseTo(target,0);
 // A deliberate tap or a keyboard edit releases the position lock.
 await finger('touchstart',250,300);await finger('touchend',250,300);
 await w.evaluate(e=>{e.scrollLeft=0;e.dispatchEvent(new Event('scroll'))});
 await expect.poll(()=>w.evaluate(e=>e.scrollLeft)).toBe(0);
});

test('iPad responsive top bars keep all quick actions visible and page controls compact',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 for(const size of [{width:834,height:1194},{width:768,height:1024},{width:1194,height:834},{width:600,height:950}]){
  await page.setViewportSize(size);
  const m=await page.evaluate(()=>{
   const box=e=>e.getBoundingClientRect(),q=document.querySelector('#quick'),h=box(document.querySelector('header')),n=box(document.querySelector('#name'));
   const group=document.querySelector('#logos725-page'),font=document.querySelector('#fontbar'),caseButton=document.querySelector('#logos727-case');
   return {quickFits:[...q.querySelectorAll('button')].filter(b=>b.getClientRects().length).every(b=>{const r=box(b),p=box(q);return r.left>=p.left-1&&r.right<=p.right+1&&r.top>=h.top-1&&r.bottom<=h.bottom+1}),titleDelta:Math.abs((n.left+n.right-h.left-h.right)/2),pageBelow:document.querySelector('body > footer').contains(group),modesAbove:document.querySelector('body > header').contains(document.querySelector('#logos717-modes')),modeFits:[...document.querySelectorAll('#logos717-modes button')].every(b=>{const r=box(b);return r.left>=h.left-1&&r.right<=h.right+1&&r.top>=h.top-1&&r.bottom<=h.bottom+1}),pageHeight:box(group).height,caseNearFont:font.contains(caseButton)&&!caseButton.closest('#logos727-tools'),rootFits:document.documentElement.scrollWidth<=innerWidth+1};
  });
  expect(m.quickFits).toBe(true);expect(m.titleDelta).toBeLessThan(2);expect(m.pageBelow).toBe(true);expect(m.modesAbove).toBe(true);expect(m.modeFits).toBe(true);expect(m.pageHeight).toBeLessThanOrEqual(31);expect(m.caseNearFont).toBe(true);expect(m.rootFits).toBe(true);
 }
 await page.locator('#logos725-orientation').selectOption('Paisagem');await expect(page.locator('#orientation')).toHaveValue('Paisagem');
});

test('iPad keyboard visual viewport leaves room to write and can reopen the secondary bars',async({page})=>{
 await page.setViewportSize({width:1194,height:834});
 await page.addInitScript(()=>{
  const v=new EventTarget();Object.assign(v,{scale:1,offsetTop:0,offsetLeft:0,height:834,width:1194});
  Object.defineProperty(window,'visualViewport',{configurable:true,value:v});
  window.simulateLogosKeyboard=(height,left=0)=>{v.height=height;v.offsetLeft=left;v.dispatchEvent(new Event('resize'))};
 });
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').fill('Texto de teste para o teclado');
 await page.evaluate(()=>window.simulateLogosKeyboard(360));
 await expect(page.locator('body')).toHaveClass(/logos7251-keyboard/);
 await expect(page.locator('#ipad7257-bars')).toBeVisible();
 await expect(page.locator('body > header')).toBeHidden();
 await expect(page.locator('#logos725-modedock')).toBeHidden();
 await expect(page.locator('#writing686')).toBeHidden();
 await expect(page.locator('#fontbar')).toBeHidden();
 await expect(page.locator('#ruler')).toBeHidden();
 await expect(page.locator('body > footer')).toBeHidden();
 const space=await page.evaluate(()=>{
  const work=document.querySelector('main.workspace'),ruler=document.querySelector('#ruler'),paper=document.querySelector('#paper'),sheet=document.querySelector('#ipad7256-writing-space').sheet,maxSheet=document.querySelector('#ipad7257-max-space').sheet;
  const measure=()=>{const s=getComputedStyle(work),p=getComputedStyle(paper);return {usable:work.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom)-ruler.getBoundingClientRect().height,geometry:[p.width,p.paddingTop,p.paddingRight,p.paddingBottom,p.paddingLeft,p.zoom]}};
  const maximum=measure();
  maxSheet.disabled=true;const compact=measure();
  sheet.disabled=true;const previous=measure();sheet.disabled=false;maxSheet.disabled=false;
  return {maximum,compact,previous,gain:(maximum.usable-compact.usable)/compact.usable,totalGain:(maximum.usable-previous.usable)/previous.usable};
 });
 console.log('iPad writing space:',JSON.stringify(space));
 expect(space.totalGain).toBeGreaterThanOrEqual(.30);
 expect(space.gain).toBeGreaterThan(.07);
 expect(space.maximum.usable).toBeGreaterThanOrEqual(356);
 expect(space.maximum.geometry).toEqual(space.previous.geometry);
 expect(space.compact.geometry).toEqual(space.previous.geometry);
 const toggle=page.locator('#ipad7251-bars');
 await page.locator('#ipad7257-bars').tap();await expect(toggle).toBeVisible();await expect(toggle).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('#writing686')).toBeVisible();await expect(page.locator('#logos725-page')).toBeVisible();
 await expect(page.locator('#fontbar')).toBeVisible();await expect(page.locator('#ruler')).toBeVisible();await expect(page.locator('body > footer')).toBeVisible();
 await toggle.evaluate(b=>b.click());await expect(page.locator('#writing686')).toBeHidden();await expect(page.locator('#ipad7257-bars')).toBeVisible();
 await page.evaluate(()=>window.simulateLogosKeyboard(360,12));
 await expect.poll(()=>page.locator('body').evaluate(e=>e.style.getPropertyValue('--logos7248-left'))).toBe('12px');
 await page.evaluate(()=>window.simulateLogosKeyboard(834));
 await expect(page.locator('body')).not.toHaveClass(/logos7251-keyboard/);await expect(page.locator('#writing686')).toBeVisible();await expect(page.locator('#ipad7257-bars')).toBeHidden();
 await expect(page.locator('#fontbar')).toBeVisible();await expect(page.locator('#ruler')).toBeVisible();await expect(page.locator('body > footer')).toBeVisible();
 await expect(page.locator('#paper')).toHaveText('Texto de teste para o teclado');
});

test('iPad ribbon has exactly two steady aligned formatting rows without orphaned revision controls',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 for(const viewport of [{width:1194,height:834},{width:1024,height:768},{width:834,height:1194},{width:600,height:950}]){
  await page.setViewportSize(viewport);
  const m=await page.evaluate(()=>{
   const font=document.querySelector('#fontbar'),writing=document.querySelector('#writing686'),revision=document.querySelector('#logos727-tools'),bounds=e=>e.getBoundingClientRect();
   const day=e=>{const r=bounds(e),visible=[...e.children].filter(b=>{const a=bounds(b);return a.width>0&&a.height>0&&getComputedStyle(b).visibility!=='hidden'&&getComputedStyle(b).position!=='absolute'});return {height:r.height,wrap:getComputedStyle(e).flexWrap,aligned:visible.every(b=>{const a=bounds(b);return a.top>=r.top-1&&a.bottom<=r.bottom+1}),start:visible.length?Math.min(...visible.map(b=>bounds(b).left))-r.left:0,scroll:e.scrollWidth,client:e.clientWidth}};
   return {font:day(font),writing:day(writing),groupInWriting:writing.contains(revision),pageInFooter:document.querySelector('body > footer').contains(document.querySelector('#logos725-page')),root:document.documentElement.scrollWidth<=innerWidth+1,revisionLabels:[...revision.querySelectorAll('button')].every(b=>b.getAttribute('aria-label')&&b.querySelector('svg'))};
  });
  expect(m.groupInWriting).toBe(true);expect(m.pageInFooter).toBe(true);expect(m.root).toBe(true);expect(m.revisionLabels).toBe(true);
  for(const row of [m.font,m.writing]){expect(row.height).toBe(36);expect(row.wrap).toBe('nowrap');expect(row.aligned).toBe(true);expect(row.start).toBeLessThanOrEqual(8)}
  if(viewport.width===1194){expect(m.font.scroll).toBeLessThanOrEqual(m.font.client+2);expect(m.writing.scroll).toBeLessThanOrEqual(m.writing.client+2)}
 }
 await page.locator('#logos727-stats').click();await expect(page.locator('#logos727-dialog')).toBeVisible();
});

test('iPad shows a gold underline below every mode and emphasizes the selected mode without moving the header',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 const buttons=page.locator('header #logos717-modes button');
 await expect(buttons).toHaveCount(4);
 const measure=()=>buttons.evaluateAll(items=>items.map(button=>{const line=getComputedStyle(button,'::after');return {height:line.height,color:line.backgroundColor,selected:button.getAttribute('aria-pressed')==='true',width:button.getBoundingClientRect().width}}));
 const before=await measure();
 expect(before.filter(v=>v.selected)).toHaveLength(1);
 for(const item of before){expect(item.height).toBe(item.selected?'2px':'1px');expect(item.color).toBe(item.selected?'rgb(241, 206, 130)':'rgb(197, 164, 103)')}
 await buttons.filter({hasText:'Acadêmico'}).click();
 const after=await measure();expect(after.filter(v=>v.selected)).toHaveLength(1);
 for(const [i,item] of after.entries()){expect(item.height).toBe(item.selected?'2px':'1px');expect(item.width).toBeCloseTo(before[i].width,1)}
});

test('iPad maximum writing area with keyboard closed preserves zoom, geometry, and restores every bar',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await page.locator('#paper').fill('Área máxima sem teclado');
 const measure=()=>page.evaluate(()=>{
  const w=document.querySelector('main.workspace'),r=document.querySelector('#ruler'),p=document.querySelector('#paper'),s=getComputedStyle(w),g=getComputedStyle(p);
  return {usable:w.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom)-r.getBoundingClientRect().height,viewport:document.body.clientHeight,geometry:[g.width,g.paddingTop,g.paddingRight,g.paddingBottom,g.paddingLeft,g.zoom],zoom:document.querySelector('#zoom').value};
 });
 for(const viewport of [{width:1194,height:834},{width:1024,height:768},{width:834,height:1194}]){
  await page.setViewportSize(viewport);
  await page.locator('#zoom').evaluate(e=>{e.value=150;e.dispatchEvent(new Event('input',{bubbles:true}))});
  const normal=await measure();
  await page.locator('#focusMode').tap();
  await expect(page.locator('#ipad7257-bars')).toBeVisible();
  for(const selector of ['body > header','body > footer','#fontbar','#writing686','#ruler']) await expect(page.locator(selector)).toBeHidden();
  const max=await measure();console.log('iPad writing area without keyboard:',JSON.stringify({viewport,normal,max,gain:(max.usable-normal.usable)/normal.usable}));
  expect(max.usable).toBeGreaterThanOrEqual(max.viewport-4);
  expect(max.usable).toBeGreaterThan(normal.usable);
  expect(max.geometry).toEqual(normal.geometry);
  expect(max.zoom).toBe('150');
  await page.locator('#ipad7257-bars').tap();
  for(const selector of ['body > header','body > footer','#fontbar','#writing686','#ruler']) await expect(page.locator(selector)).toBeVisible();
  await expect(page.locator('#ipad7257-bars')).toBeHidden();
  await expect(page.locator('#paper')).toHaveText('Área máxima sem teclado');
 }
});

test('iPad keeps just one Academic entry and Exibir retains its tools',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 await expect(page.locator('#tabs #logos-academic703')).toHaveCount(0);
 const academic=page.locator('#logos717-modes [data-mode="Academic"]');
 await expect(academic).toHaveCount(1);await expect(academic).toBeVisible();
 await academic.click();await expect(academic).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('button',{name:'Assistente acadêmico',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Montar sumário',exact:true})).toBeVisible();
 const view=page.locator('#tabs button').filter({hasText:/^Exibir$/});
 await expect(view).toHaveCount(1);await view.click();
 await expect(page.locator('#logos717-modes [data-mode="Professional"]')).toHaveAttribute('aria-pressed','true');
 await academic.click();await expect(academic).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('button',{name:'Cadastrar fonte ABNT',exact:true})).toBeVisible();
});

test('iPad paged editor separates A4 sheets automatically, with manual breaks, zoom and unchanged saved document',async({page})=>{
 await page.setViewportSize({width:1194,height:834});await page.goto('http://127.0.0.1:8765/index.html');
 const paper=page.locator('#paper'),add=async html=>{await paper.evaluate((p,html)=>{p.innerHTML=html;p.dispatchEvent(new Event('input',{bubbles:true}))},html)};
 const inspect=()=>page.evaluate(()=>{
  const p=document.querySelector('#paper'),pages=window.logosPageLayout7259(),r=p.getBoundingClientRect(),factor=r.width/p.offsetWidth,cs=getComputedStyle(p);
  const blocks=[...p.children].filter(x=>!x.hasAttribute('data-page-break')).map(x=>{const a=x.getBoundingClientRect();return {top:(a.top-r.top)/factor,bottom:(a.bottom-r.top)/factor}});
  return {pages,blocks,bg:cs.backgroundImage,height:dimensions()[1]*cm,top:parseFloat(cs.paddingTop),bottom:parseFloat(cs.paddingBottom),content:p.innerHTML};
 });
 const content=Array.from({length:105},(_,i)=>'<p>Parágrafo '+i+' com texto de teste e <strong>formatação</strong>.</p>').join('');
 await add(content);await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBeGreaterThanOrEqual(3);
 let layout=await inspect();const count=layout.pages.length;expect(layout.bg).toContain('linear-gradient');
 expect(layout.content).toBe(content);
 for(let i=0;i<count;i++){expect(layout.pages[i].height).toBeCloseTo(layout.height,0);if(i)expect(layout.pages[i].start-layout.pages[i-1].start-layout.pages[i-1].height).toBeCloseTo(20,0)}
 for(const b of layout.blocks)expect(layout.pages.some(a=>b.top>=a.start+layout.top-2&&b.bottom<=a.start+a.height-layout.bottom+2)).toBe(true);
 await expect(page.locator('#logos-page683')).toContainText('de '+count);
 for(const zoom of [100,150,200]){await page.locator('#zoom').evaluate((z,v)=>{z.value=v;z.dispatchEvent(new Event('input',{bubbles:true}))},zoom);await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBe(count);await expect(paper).toHaveCSS('zoom',String(zoom/100))}
 const manual='<p>Primeira folha.</p><div data-page-break="1" style="height:0"></div><p>Segunda folha.</p>';
 await add(manual);await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBe(2);
 layout=await inspect();expect(layout.blocks[1].top).toBeGreaterThanOrEqual(layout.pages[1].start+layout.top-2);expect(layout.content).toBe(manual);
 await page.locator('#logos725-orientation').selectOption('Paisagem');
 await expect.poll(async()=>{const m=await inspect();return Math.abs(m.pages[0].height-m.height)}).toBeLessThan(2);
 expect(await paper.innerHTML()).toBe(manual);await page.reload();await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBe(2);expect(await paper.innerHTML()).toBe(manual);
});
test('iPad paged editor preserves a very long indivisible block and resumes normal separation',async({page})=>{
 await page.goto('http://127.0.0.1:8765/index.html');
 const paper=page.locator('#paper'),content='<p>'+('Parágrafo extenso preservado. '.repeat(350))+'</p>'+Array.from({length:70},(_,i)=>'<p>Trecho '+i+'</p>').join('');
 await paper.evaluate((p,html)=>{p.innerHTML=html;p.dispatchEvent(new Event('input',{bubbles:true}))},content);
 await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBeGreaterThan(1);
 const result=await page.evaluate(()=>({pages:window.logosPageLayout7259(),height:dimensions()[1]*cm,html:p.innerHTML}));
 expect(result.pages[0].height).toBeGreaterThan(result.height);
 expect(result.pages.slice(1).some(a=>Math.abs(a.height-result.height)<2)).toBe(true);
 await expect(page.locator('#engine710-info')).toContainText('bloco extenso preservado');expect(result.html).toBe(content);
});

test('iPad paginates nested Word articles, including white backgrounds, without changing saved HTML',async({page})=>{
 await page.setViewportSize({width:1194,height:834});
 await page.addInitScript(()=>localStorage.setItem('logos-ipad-paged-view-v1','continuous'));
 await page.goto('http://127.0.0.1:8765/index.html');
 const paper=page.locator('#paper'),add=async html=>{await paper.evaluate((p,html)=>{p.innerHTML=html;p.dispatchEvent(new Event('input',{bubbles:true}))},html)};
 const content='<article style="background-color:white"><section><div>'+Array.from({length:105},(_,i)=>'<p>Parágrafo importado '+i+' <strong>em negrito</strong>.</p>').join('')+'</div></section></article>';
 const inspect=()=>page.evaluate(()=>{
  const p=document.querySelector('#paper'),pages=window.logosPageLayout7259(),r=p.getBoundingClientRect(),scale=r.width/p.offsetWidth,cs=getComputedStyle(p),overlay=getComputedStyle(p,'::after');
  const blocks=[...p.querySelectorAll('article p')].map(e=>{const a=e.getBoundingClientRect();return {top:(a.top-r.top)/scale,bottom:(a.bottom-r.top)/scale}});
  return {html:p.innerHTML,pages,height:dimensions()[1]*cm,top:parseFloat(cs.paddingTop),bottom:parseFloat(cs.paddingBottom),overlay:overlay.backgroundImage,pointer:overlay.pointerEvents,blocks};
 });
 await add(content);
 await expect(page.locator('#engine710-toggle')).toHaveAttribute('aria-pressed','true');
 await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBeGreaterThanOrEqual(3);
 const m=await inspect();expect(m.html).toBe(content);expect(m.overlay).toContain('linear-gradient');expect(m.overlay).toMatch(/transparent|rgba\(0, 0, 0, 0\)/);expect(m.overlay).toContain('rgb(217, 226, 236)');expect(m.pointer).toBe('none');
 for(let i=0;i<m.pages.length;i++){expect(m.pages[i].height).toBeCloseTo(m.height,0);if(i)expect(m.pages[i].start-m.pages[i-1].start-m.pages[i-1].height).toBeCloseTo(20,0)}
 for(const b of m.blocks)expect(m.pages.some(a=>b.top>=a.start+m.top-2&&b.bottom<=a.start+a.height-m.bottom+2)).toBe(true);
 await expect(page.locator('#logos-page683')).toContainText('de '+m.pages.length);
 for(const zoom of [150,200]){
  await page.locator('#zoom').evaluate((z,v)=>{z.value=v;z.dispatchEvent(new Event('input',{bubbles:true}))},zoom);
  await expect(paper).toHaveCSS('zoom',String(zoom/100));await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBe(m.pages.length);
  expect(await paper.innerHTML()).toBe(content);
 }
 const manual='<article style="background-color:white"><p>Primeira folha</p><div data-page-break="1"></div><p>Segunda folha</p></article>';
 await add(manual);await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBe(2);
 const split=await inspect();expect(split.blocks[1].top).toBeGreaterThanOrEqual(split.pages[1].start+split.top-2);expect(split.html).toBe(manual);
 await page.reload();await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBe(2);expect(await paper.innerHTML()).toBe(manual);
});

test('iPad page numbers scroll with their sheets without repainting or oscillating at a boundary',async({page})=>{
 await page.setViewportSize({width:1194,height:834});await page.goto('http://127.0.0.1:8765/index.html');
 const paper=page.locator('#paper'),layer=page.locator('#logos-marks684'),status=page.locator('#logos-page683');
 const content='<article style="background-color:white">'+Array.from({length:105},(_,i)=>'<p>Parágrafo '+i+' para verificar numeração.</p>').join('')+'</article>';
 await paper.evaluate((p,html)=>{p.innerHTML=html;p.dispatchEvent(new Event('input',{bubbles:true}))},content);
 await expect.poll(()=>page.evaluate(()=>window.logosPageLayout7259()?.length||0)).toBeGreaterThanOrEqual(3);
 await expect(layer).toHaveCSS('position','absolute');
 expect(await layer.evaluate(e=>e.parentElement.matches('main.workspace')&&!document.querySelector('#paper').contains(e))).toBe(true);
 const count=await page.evaluate(()=>window.logosPageLayout7259().length);
 await expect(layer.locator('span')).toHaveCount(count);
 const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const scroll=async(y)=>{await page.evaluate(y=>document.querySelector('main.workspace').scrollTop=y,y);await settle()};
 const state=()=>page.evaluate(()=>{
  const w=document.querySelector('main.workspace'),p=logosPaperRect(),l=document.querySelector('#logos-marks684'),first=l.firstElementChild;
  return {scroll:w.scrollTop,relative:first.getBoundingClientRect().top-p.top,style:first.getAttribute('style'),count:l.childElementCount,boundary:w.scrollTop+p.top-w.getBoundingClientRect().top+window.logosPageLayout7259()[1].start*p.width/(dimensions()[0]*cm)};
 });
 for(const zoom of [100,150,200]){
  await page.locator('#zoom').evaluate((z,v)=>{z.value=v;z.dispatchEvent(new Event('input',{bubbles:true}))},zoom);await expect(paper).toHaveCSS('zoom',String(zoom/100));await settle();
  await scroll(0);await page.waitForTimeout(100);
  const before=await state();await page.evaluate(()=>{window.testMarks7261=[...document.querySelector('#logos-marks684').children]});
  for(const delta of [150,300,600,300,100,0]){await scroll(delta);const now=await state();expect(now.count).toBe(count);expect(now.style).toBe(before.style);expect(Math.abs(now.relative-before.relative)).toBeLessThan(2);expect(await page.evaluate(()=>window.testMarks7261.every((m,i)=>m===document.querySelector('#logos-marks684').children[i]))).toBe(true)}
  const edge=(await state()).boundary;
  await scroll(edge-50);await expect(status).toContainText('Página 1 de');
  for(const delta of [-6,6,-4,5]){await scroll(edge+delta);await expect(status).toContainText('Página 1 de')}
  await scroll(edge+50);await expect(status).toContainText('Página 2 de');
  for(const delta of [6,-6,4,-5]){await scroll(edge+delta);await expect(status).toContainText('Página 2 de')}
  await scroll(edge-50);await expect(status).toContainText('Página 1 de');
 }
 expect(await paper.innerHTML()).toBe(content);
});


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

test('Intelligence - diagnóstico Cloudflare é opt-in, valida API e mantém documento local',async({page})=>{
 const endpoint='https://logos-backend.fulvioleitepr.workers.dev/health';
 // Simular somente o transporte. O contrato CORS é testado no Worker e a implantação real é uma verificação independente.
 await page.addInitScript(url=>{
  const original=window.fetch.bind(window);window.logosHealthTest={requests:[],response:'success'};
  window.fetch=(input,options={})=>{
   if(input!==url)return original(input,options);
   const t=window.logosHealthTest;t.requests.push({url:input,method:options.method,body:options.body??null,credentials:options.credentials,referrerPolicy:options.referrerPolicy});
   if(t.response==='error')return Promise.reject(new TypeError('offline'));
   return Promise.resolve(new Response(JSON.stringify(t.response==='success'?{service:'logos-backend',status:'ok',apiVersion:1,contextualAI:false}:{service:'wrong',status:'ok',apiVersion:1,contextualAI:false}),{status:200,headers:{'content-type':'application/json'}}));
  };
 },endpoint);
 const requests=()=>page.evaluate(()=>window.logosHealthTest.requests);
 await page.goto('http://127.0.0.1:8765/index.html');const paper=page.locator('#paper');await paper.evaluate(el=>{el.innerHTML='<p><strong>Texto privado de teste.</strong></p>';el.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.getByRole('button',{name:'Logos Intelligence',exact:true}).click();await page.getByRole('button',{name:'Conexão Cloudflare',exact:true}).click();
 const status=page.locator('#logos766-status'),check=page.getByRole('button',{name:'Testar conexão',exact:true});
 await expect(status).toHaveText('Nenhum teste realizado.');expect(await requests()).toEqual([]);
 await check.click();await expect(status).toHaveText('Servidor disponível · API 1.');expect(await requests()).toEqual([{method:'GET',body:null,url:endpoint,credentials:'omit',referrerPolicy:'no-referrer'}]);
 await page.evaluate(()=>{window.logosHealthTest.response='invalid'});await check.click();await expect(status).toContainText('resposta incompatível');
 await page.evaluate(()=>{window.logosHealthTest.response='error'});await check.click();await expect(status).toContainText('editor local permanece disponível');
 await page.getByRole('button',{name:'Concluir',exact:true}).click();await expect(paper.locator('strong')).toHaveText('Texto privado de teste.');expect((await requests()).every(x=>x.method==='GET'&&x.body===null&&x.credentials==='omit')).toBe(true);
});

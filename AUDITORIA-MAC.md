# Logos Mac — Auditoria 7.3.20 beta

Base: Mac 7.3.19 beta / iPad 7.2.65. A edição Mac existente é uma aplicação web que usa WebKit; não é um binário ARM64 assinado.

| Área | Achado / estado | Ação |
|---|---|---|
| Arquivos | Imagens eram tratadas como texto; PDF sem camada textual podia gerar documento vazio | Abrir PNG/JPEG/WebP/GIF com validação; avisar sobre PDF sem texto; limite de 2 MB por imagem para armazenamento local |
| Professional | Muitos recursos distribuídos entre modos e menus | Busca de comandos Mac por ⌘⇧P / Ctrl+Shift+P, sem duplicar os editores |
| Academic | Matriz de evidências, fontes, referências, sumário, ABNT existem | Links rápidos; regressão existente; verificar manualmente sumário em documentos longos e exportação de citações |
| Study | Edição de cartão zerava a agenda de revisão | Preservar vencimento e sequência; validar acervo antes de cada gravação |
| Intelligence | Revisão de clareza ignorava texto solto e incluía citações internas | Analisar texto direto e excluir áreas protegidas; revisão local, sem promessa de IA externa |
| Guardian / estabilidade | Armazenamento e conversores dependem do navegador | Painel de diagnóstico não destrutivo e acesso ao backup; tamanho estimado, não cota real |
| Interface | Menus densos, necessidade de acesso por teclado | Busca, foco visível e contraste dos controles da central; geometria original preservada |
| Compatibilidade | DOC antigo binário, OCR, sincronização e IA remota não implementados | Não anunciar como concluído; manter no roadmap |
| Impressão e DOCX | Dependem do navegador, conversores e diálogo do macOS | Regressão existente, homologação real em Mac M2 ainda necessária |

## Testes e publicação

A análise estática de 63 scripts embutidos, do service worker e da suíte de testes não aponta erro de sintaxe. Quatro regressões novas cobrem busca/diagnóstico, importação PNG, clareza e agenda de cartões. O ambiente local não tem Chromium funcional nem Playwright WebKit; a execução funcional deve ocorrer pelo CI. Não promover a versão beta até regressões Mac e iPad e teste manual no macOS.

## Próxima etapa de homologação

- Edição longa: 50–200% de zoom, régua, margens, paginação, seleção, desfazer/refazer e colagem rica.
- Tipografia, listas multiníveis, tabela, imagens, cabeçalhos/rodapés, cores e atalhos.
- Salvar, recuperar, copiar, importar e exportar com documento grande e armazenamento cheio.
- Matriz ABNT, citações, notas, sumário e DOCX/PDF com comparação visual.
- Interface em janela estreita, foco por teclado, VoiceOver e Dock.
- Validar dependências externas em conexão lenta e offline, sem perda de conteúdo.

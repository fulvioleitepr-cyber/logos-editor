# Auditoria técnica Logos Edition — Mac 7.3.20
Data: 22/12/2026 • Base revisada: Mac 7.3.19 / iPad 7.2.65
## Inventário e diagnóstico
A análise estática do editor único e das suítes WebKit existentes cobriu os comandos, dados e fluxos abaixo. Não substitui a homologação em Apple Silicon físico.
| Área | Evidência e constatação | Intervenção nesta revisão |
| --- | --- | --- |
| Escrita e formatação | Família/tamanho, alinhamento, listas, símbolos, recuos, cores, realce, sombreamento e entrelinhas têm regressões existentes; edição depende de contenteditable/execCommand. | Preservados; regressão integral. |
| Página e navegação | Mac mantinha o motor experimental antigo, limitado a blocos de primeiro nível, sem persistência e com números fixos redesenhados durante o scroll. | Motor de folhas validado no iPad, disponível no Mac por um botão, preferência persistente, número ancorado ao documento. Edição contínua mantida como padrão para não alterar a visualização já homologada. |
| Arquivos e segurança | Biblioteca, pastas, duplicação, lixeira, recuperação, importar/exportar HTML/TXT/nativo/DOCX e recibos possuem regressões. | Diagnóstico local de escrita, rascunho, estrutura da biblioteca e acervos, relatório TXT; não equivale a backup integral. |
| Profissional | Painel de ações gerava tabela editável, mas não mostrava pendências durante o preenchimento. | Contagem ao vivo de conclusão, atrasos e bloqueios, resumo no documento. |
| Acadêmico | Montador, sumário, autor-data, referências, notas, biblioteca e matriz têm regressões. Matriz só reutilizava fontes do documento aberto. | Consulta também às fontes existentes na biblioteca de pesquisa, deduplicação e alternativa manual. |
| Estudo | Cartões têm revisão, busca, backup, importação, edição e exclusão. Alterar um tema reiniciava o agendamento; validação permitia alguns registros inválidos. | Preserva agendamento quando só muda o tema; reinicia quando muda pergunta/resposta; valida identificadores, datas e duplicidades. |
| Intelligence | Revisão local por regras, perfis e glossário; diagnóstico de clareza ignorava texto avulso, incluindo texto simples importado. | Analisa texto avulso e exclui trechos de citações protegidos da contagem de clareza. Não modifica o texto nem envia conteúdo. |
| Visual, acessibilidade e desempenho | Interface Mac compacta, zoom 50–200%, nome central e rodapé testados; marca e metadados tinham tipografia desigual. | Identidade inferior com tipografia simétrica; painel de diagnóstico acessível em Exibir; rolagem de número sem redesenho. |
| Impressão/exportação | DOCX nativo, impressão e arquivos de texto têm cobertura de regressão. | Motor de paginação visual mantém os ajustes fora do HTML salvo/exportado. |
## Limites e homologação
- Folhas visuais preservam blocos indivisíveis maiores que a área útil; conferir em Ver folhas/Imprimir. Não é um motor de composição tipográfica linha a linha.
- Importação de formatos complexos usa dependências externas; fidelidade de documentos heterogêneos, PDFs digitalizados/OCR e formatos antigos não é garantida.
- PDF depende da impressão oferecida pelo navegador/sistema; conferir o resultado final. O Mac nativo distribuído/assinado para ARM64 requer uma etapa própria.
- A revisão é local e baseada em regras; IA contextual opcional não tem backend, política de custos e autorização ainda implementados. Não há sincronização entre dispositivos nem colaboração remota.
- Os testes WebKit simulam Mac/iPad: executar a suíte integral, testar no Mac M2 físico e validar documentos reais antes de promover o canal Beta.
## Próximas etapas recomendadas
1. Testar documentos reais (trabalho ABNT complexo, manuscrito com notas, imagens/tabelas, arquivo importado). Comparar DOCX/PDF com o original.
2. Consolidar integridade persistente e backups restauráveis, bibliotecas de estudo/pesquisa, histórico e migração.
3. Medir desempenho em documentos grandes e melhorar composição, navegação, teclado e acessibilidade.
4. Preparar IA contextual híbrida com consentimento explícito, privacidade, controles de custo e infraestrutura; manter regras locais gratuitas.

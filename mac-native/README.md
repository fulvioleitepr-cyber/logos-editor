# Logos Edition — prévia nativa macOS

Implementação AppKit + WKWebView, separada do aplicativo Chrome. Cabeçalho nativo personalizado com marca dourada; usa o editor existente hospedado no GitHub Pages.

**Não é uma atualização in-place do PWA.** O armazenamento WebKit é separado do Chrome. Não desinstale o PWA. Antes de migrar, exporte a biblioteca e os documentos importantes pelo editor antigo; importe cópias no novo somente após validar o fluxo. Exportação/downloads, seleção de arquivos, impressão, recuperação offline, migração e atualização do binário ainda precisam de homologação. Não há assinatura Developer ID/notarização.

Para compilar em um Mac com Xcode Command Line Tools: `cd mac-native && swift build -c release`. O executável é uma prévia de desenvolvimento. A distribuição .app e os testes reais em Mac Apple Silicon ainda precisam ser realizados.

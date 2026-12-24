# Logos Backend — Cloudflare Workers (experimental)

O editor permanece no GitHub Pages, sem mudanças na origem ou nos documentos locais. Este Worker dispõe exclusivamente de GET /health e de OPTIONS para o preflight do navegador. A resposta não contém dados pessoais e informa que a IA contextual está desativada. CORS restringe a leitura por navegadores à origem oficial; não é autenticação nem limitação global de solicitações. Nenhuma autenticação ou funcionalidade que receba documentos está implementada.

## Verificação
Na raiz do repositório, executar:
```sh
node --test backend/worker.test.mjs
```
A configuração única do Wrangler fica na raiz (`wrangler.toml`) e aponta para `backend/worker.mjs`.

## Workers Builds (integração GitHub existente)
- Worker existente: `logos-backend`. Não criar outro projeto.
- Branch de produção: `main`. Diretório raiz: `/` (raiz do repositório).
- Build command: `node --test backend/worker.test.mjs`.
- Deploy command: `npx wrangler deploy`.
- Para preview, usar o comando de preview configurado pela Cloudflare, sem recursos de produção.
- Manter builds de produção desativados até concluir testes e conferir a configuração. Não adicionar D1, R2, serviços de IA, chaves ou cartão.
- Depois da implantação, abrir https://logos-backend.fulvioleitepr.workers.dev/health e verificar `service: logos-backend`, `status: ok`, `apiVersion: 1`, `contextualAI: false`.
- Se houver falha, conferir os logs do build no painel. Não alterar GitHub Pages. Reverter a versão do Worker pelo painel caso necessário.

A etapa futura de revisão contextual exige autenticação real, limites de uso, autorização e custo explícitos por envio e segredos somente no servidor. Não deve existir código de envio de documentos nesta fase.

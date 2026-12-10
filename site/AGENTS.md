<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Ambiente do site

Trabalhe em `site/` com pnpm. Valide as mudanças com `pnpm lint`, `pnpm build` e `pnpm preview`. O preview usa o runtime local do Cloudflare Workers. Os dados ficam no Neon e a mídia versionada segue pelo binding `ASSETS`. Consulte [MIGRACAO-CLOUDFLARE.md](./MIGRACAO-CLOUDFLARE.md) para as variáveis e o procedimento de publicação.

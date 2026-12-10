# Publicar o Books no Cloudflare Workers

O Worker `books` executa o Next.js de `site/` com `@opennextjs/cloudflare`. Ele usa o mesmo PostgreSQL do Neon, via `@neondatabase/serverless` e Drizzle. A migração de hospedagem dispensa cópia dos dados, alteração de schema, `db:push` e reingestão.

## O que mudou

- O Next passou de 16.2.6 para 16.4.6, compatível com OpenNext 1.20.20. O build standalone gera `.open-next/worker.js`. `worker.js` é a entrada do Wrangler e delega a renderização ao OpenNext. A conexão HTTP com o Neon é inicializada na primeira consulta.
- O build empacota os arquivos versionados de `site/content/` e os de `site/public/` em Workers Static Assets. As URLs existentes no banco continuam válidas. O proxy de senha roda antes dos assets, inclusive em `/fr/` e `/content/`. O Worker serve trechos de áudio para o player e desativa os endpoints de otimização de imagem que antecedem o login.
- As telas que consultam o banco são dinâmicas. O único binding necessário é `ASSETS`, configurado em `wrangler.jsonc`. Os scripts de ingestão e manutenção continuam a rodar em Node.js.
- O lint também cobria erros anteriores à migração. Foram corrigidos os tipos dos slides e da ingestão, a restauração de preferências e o estado dos leitores. `site/vercel.json` desabilita o deploy pelo Git da branch `codex/cloudflare` no projeto com raiz em `site/`.

## Variáveis e secrets

| Nome | Onde configurar | Uso |
| --- | --- | --- |
| `DATABASE_URL` | Secret do Worker | URL de conexão do banco e da branch Neon já usados pelo site. Prefira a conexão pooled fornecida pelo Neon. |
| `SITE_PASSWORD` | Secret do Worker | Senha de acesso à biblioteca. |
| `SESSION_SECRET` | Secret do Worker | Segredo aleatório de alta entropia usado para validar o cookie. Mantenha o atual para preservar sessões no mesmo domínio. A rotação exige novo login. |
| `NEXT_PUBLIC_USER_ID` | Ambiente do **build**, opcional | Identificador associado ao progresso, às notas e aos destaques. Se havia um valor explícito na Vercel, exporte o mesmo antes de `pnpm build`. Quando ausente, o código usa o padrão histórico. |
| `DATABASE_URL_UNPOOLED` | Shell de manutenção, opcional | Conexão direta usada pelo Drizzle Kit para operações de schema. |
| `POSTGRES_URL`, `POSTGRES_URL_NON_POOLING` | Compatibilidade | Aliases aceitos pelo código existente. Configurar `DATABASE_URL` é suficiente para o Worker. |
| `CONTENT_DIR` | Shell local, opcional | Diretório dos scripts de ingestão e da rota de mídia em `next dev`. O pacote Cloudflare lê os arquivos rastreados em `site/content/`. |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Shell de automação, opcionais | Autenticação do Wrangler em CI. Para publicação manual, use `wrangler login`. |

No preview, guarde os três secrets do Worker em `site/.dev.vars`, um por linha no formato `NOME=valor`, usando credenciais de teste. Esse arquivo é ignorado pelo Git. Faça o build em checkout limpo de arquivos `.env*` com segredos. O adaptador pode incorporar arquivos de ambiente do Next ao bundle. Na produção, forneça os secrets diretamente ao Wrangler.

## Preparar e testar localmente

Use Git, Node.js 24 e pnpm 10.34.10. Em um clone do repositório, rode os comandos a partir da raiz. O Corepack usa a versão indicada no `package.json`.

```sh
git fetch origin codex/cloudflare
git switch codex/cloudflare
cd site
corepack enable pnpm
pnpm install --frozen-lockfile
pnpm lint
pnpm build
pnpm exec wrangler deploy --dry-run
pnpm preview
```

Abra a URL local exibida pelo Wrangler. Valide o redirecionamento de uma janela anônima, faça login e abra um episódio. Para testar o banco antes da virada, use uma branch de teste do Neon com dados conhecidos e configure sua URL em `.dev.vars`. Confira um título conhecido, avance o áudio, salve progresso ou uma nota e recarregue a página para confirmar a persistência. Encerre o preview com Ctrl+C.

## Publicar primeiro em workers.dev

1. No diretório `site/`, confira o nome `books` em `wrangler.jsonc`. Autentique-se e verifique se a conta é a pretendida. Se ela ainda não tiver subdomínio `workers.dev`, escolha um em **Workers & Pages** no painel da Cloudflare.

   ```sh
   pnpm exec wrangler login
   pnpm exec wrangler whoami
   ```

2. Cadastre os secrets de produção. Cole cada valor no prompt do Wrangler. Se for a primeira publicação e o Wrangler oferecer criar o Worker `books`, confirme. Se o nome já existir, verifique a titularidade do Worker antes de atualizar seus secrets.

   ```sh
   pnpm exec wrangler secret put DATABASE_URL
   pnpm exec wrangler secret put SITE_PASSWORD
   pnpm exec wrangler secret put SESSION_SECRET
   pnpm exec wrangler secret list
   ```

3. Com o identificador de usuário de produção disponível para o build, gere o pacote e publique. Use **`pnpm run deploy`** para executar o script do projeto.

   ```sh
   pnpm build
   pnpm run deploy
   ```

4. Abra a URL `workers.dev` impressa pelo Wrangler. Faça login, confira se a biblioteca mostra um livro já existente no Neon, reproduza uma faixa e retome uma leitura. Uma página com HTTP 200 pode mostrar a biblioteca vazia quando o Neon falha. Se faltar um título conhecido, confira a branch do banco, o identificador de usuário e os logs com `pnpm exec wrangler tail`.

## Apontar o domínio

1. Use uma zona DNS ativa na mesma conta Cloudflare do Worker. Se a zona ainda estiver em outro provedor, adicione-a à Cloudflare, confira os registros existentes, inclusive e-mail, e conclua a delegação dos nameservers no registrador conforme as instruções da zona. Aguarde o status **Active**. É possível fazer essa etapa conservando o apontamento do site para a Vercel.
2. Anote o tipo, destino, TTL e estado de proxy dos registros que hoje servem o site. Mantenha o domínio associado ao projeto `books` na Vercel durante a validação, para permitir o retorno.
3. Na janela de virada, acrescente os campos abaixo ao objeto principal de `site/wrangler.jsonc`. Substitua o marcador pelo hostname real, sem protocolo nem caminho. Se o site atender o domínio raiz e `www`, inclua uma entrada para cada hostname.

   ```jsonc
   "workers_dev": true,
   "routes": [
     { "pattern": "<hostname-do-site>", "custom_domain": true }
   ]
   ```

4. Execute `pnpm run deploy` em um terminal interativo. Confira o hostname se o Wrangler pedir para substituir um registro conflitante. A Cloudflare cria o registro do Custom Domain e provisiona o certificado. Acompanhe o status em **Workers & Pages → books → Settings → Domains & Routes**.
5. Abra `https://<hostname-do-site>/login` e repita os testes de login, mídia e progresso pelo domínio final. Para voltar à Vercel, retire o Custom Domain do Worker e da configuração de rotas, restaure o registro DNS anotado e confira o HTTPS. Os dois ambientes usam o mesmo banco.

## Validação desta branch

| Verificação | Resultado local |
| --- | --- |
| Dependências, lint e tipos | `pnpm install --frozen-lockfile`, `pnpm lint` e `pnpm exec tsc --noEmit` concluídos. Lint sem avisos. |
| Build | `pnpm build` concluiu com Node.js 24.22.3, pnpm 10.34.10 e Wrangler 4.173.1, sem credenciais do banco. O OpenNext classifica o middleware Node.js do Next 16 como experimental. |
| Empacotamento | `wrangler deploy --dry-run` validou 116 assets e cerca de 1,41 MiB de Worker comprimido. Os 33 arquivos versionados de conteúdo foram comparados por SHA-256 com os empacotados. |
| Login no preview OpenNext | `/login` e CSS retornaram 200. Sem cookie, biblioteca, leitor, progresso, capa, MP3 e `/fr/index.html` retornaram 307 para login. Senha incorreta retornou 303 com erro. A correta retornou 303 para o caminho solicitado e criou o cookie de sessão. |
| Mídia com sessão | Capa, MP3 e JSON de legendas retornaram 200 com bytes idênticos aos arquivos locais. Quatro intervalos de áudio retornaram 206 com os bytes e o `Content-Range` esperados. Intervalo fora do arquivo retornou 416 e arquivo ausente retornou 404. |
| Banco e produção | Sem credenciais Neon neste ambiente, as páginas dinâmicas foram exercitadas no modo de contingência da aplicação. Leitura e gravação reais, domínio, TLS e deploy remoto são verificações da publicação. |

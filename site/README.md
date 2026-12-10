# Audiobook Lab

Biblioteca pessoal de podcasts por capítulo. Cada livro vira uma série de episódios curtos (script + áudio gerado por TTS), com player, progresso, leitor EPUB e — em fase posterior — sincronização palavra-a-palavra (karaoke).

## Estrutura

```
books/
└── site/                          ← projeto Next.js
    └── content/                   ← biblioteca versionada
        └── <slug>/
            ├── book.yml               metadados
            ├── cover.jpg
            ├── book.epub              (opcional, p/ leitor)
            ├── scripts/NN_titulo.txt
            ├── audio/NN_titulo.mp3    (gerado externamente — OmniVoice)
            └── alignment/NN_titulo.json (gerado por WhisperX — fase karaoke)
```

## Fluxo de trabalho

```bash
cd site/
pnpm dev --port 4444   # localhost:4444
CONTENT_DIR=./content pnpm ingest # sincroniza a biblioteca com o Neon
CONTENT_DIR=./content pnpm new-book <slug>              # scaffold de /content/<slug>/
pnpm db:studio                    # interface visual do banco
```

Adicionar um livro novo:

1. `CONTENT_DIR=./content pnpm new-book sapiens` — cria estrutura
2. Editar `content/sapiens/book.yml`
3. Colocar `cover.jpg` e `book.epub` em `content/sapiens/`
4. Escrever scripts em `content/sapiens/scripts/01_titulo.txt`, `02_...`, ...
5. (externo) Gerar áudios no OmniVoice → `content/sapiens/audio/NN_titulo.mp3`
6. `CONTENT_DIR=./content pnpm ingest` atualiza o Neon. Versione as mídias em `site/content/` e refaça o build para incluí-las nos assets do Worker.

## Pipeline de áudio

Os scripts são gerados manualmente (ou por outro Claude) e colocados em `scripts/`. O áudio vem do OmniVoice (fluxo externo). O ingest detecta automaticamente:

| Tem script | Tem mp3 | Tem alignment | status          |
|------------|---------|---------------|-----------------|
| ✓          | —       | —             | `audio_pending` |
| ✓          | ✓       | —             | `aligned`       |
| ✓          | ✓       | ✓             | `ready`         |

O player aparece quando há mp3. O karaoke (highlight palavra-a-palavra) liga quando há alignment JSON.

## Fases futuras

**Fase 2 — Karaoke (forced alignment).** Script Python rodando WhisperX em pt-BR pra gerar `alignment/NN_*.json` no formato `[{word, start, end}]`. O player já consome esse JSON — só falta o gerador.

## Build e publicação

Em `site/`, use Node.js 24 e a versão do pnpm indicada em `package.json`. Execute `pnpm install --frozen-lockfile`, `pnpm lint` e `pnpm build`. O comando `pnpm preview` inicia o Worker local com Wrangler. Para o desenvolvimento rápido com `pnpm dev`, exporte no shell as variáveis de login e do banco.

A aplicação usa Cloudflare Workers com OpenNext. O guia cobre os secrets, a validação no Neon, o deploy e a troca do domínio. [Guia de migração](./MIGRACAO-CLOUDFLARE.md)

## Stack

- Next.js 16 (App Router, async params, Turbopack default)
- shadcn/ui · Tailwind 4
- Drizzle ORM · PostgreSQL no Neon via HTTP
- react-reader + epub.js
- TypeScript estrito

## Atalhos do player

| Tecla    | Ação            |
|----------|------------------|
| espaço, k | play/pausa      |
| ← / j    | −10 s           |
| → / l    | +10 s           |
| ↑        | velocidade ↑    |
| ↓        | velocidade ↓    |

No leitor EPUB: ← / → viram página.

# AGENTS.md — Log Monitor

Este diretório contém o visualizador web de logs. Ele deve poder ser extraído
para um repositório independente sem carregar o downloader Python do projeto
pai.

## Finalidade

Listar arquivos `.log` e exibir seu conteúdo em uma interface web somente para
leitura. A aplicação não edita, exclui, baixa ou acompanha arquivos em
streaming.

## Stack e comandos

- Node.js 18 ou superior.
- Express 5, TypeScript, `dotenv` e `tsx`.
- Tailwind CSS 4.3.3 no frontend, com JavaScript nativo para comportamento.
- Testes com `node:test` e `fetch` nativo.

Na raiz de `log-viewer-web`:

```powershell
npm install
npm test
npm run build
npm run dev
```

`npm run dev` usa `tsx watch src/server.ts`. `npm start` executa o JavaScript
compilado em `dist/server.js`, portanto rode `npm run build` antes dele.

## Configuração

O arquivo `.env` é opcional e deve conter:

```dotenv
PORT=3050
LOGS_DIR=logs
```

`PORT` define a porta HTTP; o fallback é `3050`. `LOGS_DIR` define a pasta de
origem dos logs; o fallback é `logs` dentro da raiz desta aplicação. Caminhos
relativos são resolvidos a partir de `log-viewer-web`, e caminhos absolutos são
aceitos. Nunca adicione `.env`, credenciais ou logs reais ao Git. Use
`.env.example` como modelo seguro.

## Arquitetura

- `src/server.ts`: carrega `.env`, define a porta, resolve a pasta de logs e
  inicia o servidor.
- `src/app.ts`: cria a aplicação Express sem iniciar um listener, permitindo
  testes isolados.
- `src/services/logService.ts`: lista e lê arquivos com `fs.promises`, filtra
  `.log`, ordena por modificação e valida o caminho.
- `src/routes/logs.ts`: expõe a API HTTP.
- `src/styles.css`: entrada do Tailwind; contém `@import "tailwindcss"`.
- `public/`: página, JavaScript e CSS gerado em `styles/tailwind.css`.
- `test/`: testes do serviço e dos endpoints.

Não edite `public/styles/tailwind.css` manualmente. Altere as classes em
`public/index.html`/`public/scripts/app.js` ou a entrada `src/styles.css` e
execute `npm run styles:build` quando precisar gerar o artefato.

O tema usa a classe `dark` no elemento HTML e a variante customizada do
Tailwind. Sem preferência salva, o frontend consulta `prefers-color-scheme`;
uma escolha manual é persistida em `localStorage` com a chave
`log-monitor-theme`. As áreas roláveis usam o utilitário `.scrollbar-slim`
definido em `src/styles.css`.

## API

- `GET /api/logs` retorna `{ logs: LogFile[] }`, com `name`, `size` e
  `modifiedAt`.
- `GET /api/logs/:fileName` retorna o conteúdo e os metadados do log.
- Arquivos inexistentes, não regulares, fora da pasta permitida ou com extensão
  diferente de `.log` devem retornar `404`.
- Falhas inesperadas devem retornar `500` sem expor caminhos internos.

## Segurança

- Nunca interpolar nomes de arquivo diretamente sem validação.
- Rejeitar traversal (`..`, separadores e caminhos fora da pasta permitida).
- Não aceitar symlinks como arquivos de log.
- Renderizar conteúdo de log com `textContent`/`pre`, nunca como HTML.
- Não adicionar autenticação, escrita em disco ou comandos de shell sem uma
  especificação explícita.

## Pasta dos logs

`src/server.ts` usa `LOGS_DIR` para resolver a pasta de origem. Sem essa
variável, a aplicação lê `log-viewer-web/logs`. Para apontar para outra pasta,
defina um caminho relativo no `.env`, por exemplo `LOGS_DIR=../logs`, ou um
caminho absoluto compatível com o sistema operacional.

## Alterações

- Preserve a separação entre servidor, serviço, rotas e frontend.
- Adicione testes para qualquer mudança de comportamento.
- Execute `npm test` e `npm run build` antes de afirmar que uma alteração está
  concluída.
- Não altere `main.py`, `requirements.txt` ou o fluxo do downloader a partir
  deste projeto.
- Não crie commits automaticamente; deixe a decisão de versionamento para o
  usuário.

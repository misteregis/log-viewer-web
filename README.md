# Log Monitor

Aplicação web Express/TypeScript com Tailwind CSS 4.3 para listar e visualizar arquivos `.log` da pasta definida por `LOGS_DIR`.

## Requisitos

- Node.js 18 ou superior;
- npm;
- arquivos `.log` disponíveis na pasta `logs/` por padrão.

## Instalação

```powershell
cd log-viewer-web
npm install
Copy-Item .env.example .env
```

O `.env` usa estas configurações por padrão:

```dotenv
PORT=3050
LOGS_DIR=logs
```

`PORT` define a porta HTTP. `LOGS_DIR` define de onde os logs serão lidos;
caminhos relativos são resolvidos a partir da raiz de `log-viewer-web` e
caminhos absolutos também são aceitos.

## Uso

Modo de desenvolvimento, com reinício automático:

```powershell
npm run dev
```

O comando observa o servidor TypeScript e recompila o CSS a partir de
`src/styles.css` usando Tailwind. O arquivo `public/styles/tailwind.css` é
gerado automaticamente e não deve ser editado manualmente.

Abra [http://localhost:3050](http://localhost:3050) no navegador. A página permite pesquisar os arquivos, selecionar um log, visualizar seu conteúdo e atualizar a listagem.

O tema inicial acompanha a preferência do sistema operacional. O botão de tema
alterna entre claro e escuro e salva a escolha no `localStorage`; uma escolha
salva tem prioridade sobre o sistema. As áreas de lista e conteúdo usam
scrollbar slim.

Para executar a versão compilada:

```powershell
npm run build
npm start
```

## Testes

```powershell
npm test
```

Os testes cobrem listagem de `.log`, ordenação por modificação, leitura de conteúdo, endpoints HTTP e bloqueio de traversal.

## Limites

O visualizador é somente leitura. Ele não edita ou exclui arquivos, não exige autenticação e não acompanha logs em streaming.

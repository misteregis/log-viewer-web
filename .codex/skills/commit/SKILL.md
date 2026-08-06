---
name: commit
description: Use when the user asks to generate a commit message, commit staged files, or says phrases such as "gere o commit", "mensagem de commit", or "commitar staged".
---

# Gerar Commit

## Overview

Gerar uma mensagem de commit em pt-BR a partir dos arquivos staged e executar o commit.

> **Importante:** nunca usar ferramentas MCP do GitKraken para compor ou aplicar commits. Executar o fluxo de commit exclusivamente com `git` via `functions.shell_command`.

## Workflow

1. Inspecionar os arquivos staged com:

```bash
git status --short
git diff --cached
```

## Commit Message Rules

- Escrever sempre em pt-BR, com acentuação correta.
- Usar `tipo(escopo): resumo` na primeira linha.
- Tipos permitidos: `feat`, `fix`, `refactor`, `chore`, `style`, `docs`, `test`.
- Manter o resumo com no máximo 72 caracteres, no imperativo e sem ponto final.
- Definir o escopo pelo módulo, página ou área principal alterada.
- Escrever o corpo como lista com `-`, cada item iniciando com letra maiúscula.
- Explicar o motivo e o impacto das mudanças, não apenas repetir nomes de arquivos.

## Heurísticas

- Se o diff misturar refatoração e correção, priorizar `fix` quando o efeito principal for corrigir comportamento.
- Se houver apenas documentação, usar `docs`.
- Se houver apenas ajuste operacional sem efeito funcional, usar `chore`.
- Se o escopo não estiver óbvio, usar o diretório funcional dominante do diff.

- Para mensagens com acentuação, não usar `git commit -m '...'` como caminho principal. Preferir sempre arquivo temporário UTF-8 + `git commit -F`.
- Se for indispensável usar `-m`, restringir a mensagens ASCII. Para pt-BR com acentos, usar `-F`.
- Nunca remover acentos da mensagem.
- Se o commit falhar por stage vazio ou conflito, relatar o erro ao usuário em vez de inventar nova mensagem.

# Backup da conta: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Exportar todos os dados de rebanho de uma conta num JSON e importá-los de volta (modos Mesclar/Substituir).

**Architecture:** Uma lib pura (`src/lib/account-backup/`) define o formato com Zod, monta o backup a partir do banco e transforma um backup validado em statements Drizzle. Uma rota (`/api/conta/backup`) expõe GET (exportar) e POST (importar, com gzip opcional). Um diálogo no menu do usuário cuida da interface.

**Tech Stack:** Next.js 16 route handlers · Drizzle (neon-http `db.batch`) · Zod 4 · Vitest + PGlite · Radix Dialog/AlertDialog.

**Spec:** `docs/superpowers/specs/2026-11-27-account-backup-design.md`

## Global Constraints

- `format: "integrazoo-backup"`, `version: 1`.
- Nunca exportar `userId`/`bovineUserId`, `user`, `session`, `account`, `verification`, `batch_commit`.
- Toda query filtra por `session.user.id`.
- Importação: todos os IDs são recriados; uma importação = um único `db.batch()`; inserts em lotes de 500 linhas.
- Teto de 50 MB descompactado no POST.
- Textos da interface em português.

## Review Focus

- Arquivo de outro formato ou versão (JSON qualquer, CSV renomeado): rejeitar com 400 e mensagem clara. Teste na Task 2.
- Brinco repetido dentro do próprio arquivo: rejeitar o arquivo. Teste na Task 1.
- Piquetes do arquivo com nomes repetidos: o índice único por usuário quebraria o batch; rejeitar o arquivo. Teste na Task 1.
- Backup vazio (conta sem dados) com modo Substituir: apaga tudo e retorna 200. É o comportamento esperado, e o AlertDialog protege. Teste na Task 2.
- Corpo gzip corrompido: 400, não 500. Teste na Task 2.

---

### Task 1: Formato, exportação e plano de importação (lib)

**Files:**
- Create: `src/lib/account-backup/format.ts` (schema Zod `accountBackupSchema`, tipo `AccountBackup`, `validateBackupReferences`)
- Create: `src/lib/account-backup/export.ts` (`buildAccountBackup(userId: string): Promise<AccountBackup>`)
- Create: `src/lib/account-backup/import.ts` (`importAccountBackup(userId: string, backup: AccountBackup, mode: 'mesclar' | 'substituir'): Promise<ImportSummary>`)
- Test: `tests/account-backup.lib.test.ts`

**Interfaces:**
- Produces: `accountBackupSchema`, `AccountBackup`, `BACKUP_FORMAT`, `BACKUP_VERSION`, `validateBackupReferences(b): string[]` (erros, `[]` = ok), `buildAccountBackup`, `importAccountBackup`, `ImportSummary = Record<TableKey, { created: number; skipped: number }>` com `TableKey` = chaves de `data`.

- [ ] Testes: `validateBackupReferences` aponta um evento com brinco ausente, uma movimentação com piquete ausente, um brinco duplicado e um nome de piquete duplicado.
- [ ] Testes de `buildAccountBackup`: só dados do usuário, nenhum `userId` no JSON serializado.
- [ ] Testes de `importAccountBackup`: ida e volta A→B preserva contagens e religa `currentPaddockId`/movimentações a piquetes novos de B; Mesclar ignora brinco existente e o histórico dele, reaproveita piquete pelo nome e ignora protocolo de nome repetido; Substituir apaga os dados antigos de B e não toca A.
- [ ] Implementar; rodar `npx vitest run tests/account-backup.lib.test.ts` e ver PASS.
- [ ] Commit.

### Task 2: Rota `/api/conta/backup`

**Files:**
- Create: `src/app/api/conta/backup/route.ts`
- Test: `tests/account-backup.route.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces: `GET` responde com o JSON e `Content-Disposition: attachment; filename="integrazoo_backup_YYYY-MM-DD.json"`. `POST ?modo=` responde 200 `{ summary: ImportSummary }`; 400 `{ error, details?: string[] }`; 401.

- [ ] Testes: 401 sem sessão; GET exporta; POST com JSON simples e com corpo gzip importa; `modo` inválido → 400; formato errado → 400; gzip corrompido → 400; arquivo com referência quebrada → 400 sem gravar nada; Substituir com backup vazio → 200 e conta vazia.
- [ ] Implementar (descompactar com `DecompressionStream` quando `content-encoding: gzip`; ler com contador e cortar em 50 MB).
- [ ] Rodar `npx vitest run` e ver todos os testes PASS.
- [ ] Commit.

### Task 3: Diálogo "Backup dos dados"

**Files:**
- Create: `src/components/account/account-backup-dialog.tsx`
- Modify: `src/components/sidebar-user.tsx` (item de menu que abre o diálogo)

**Interfaces:**
- Consumes: Task 2 (HTTP).
- Produces: `<AccountBackupDialog open onOpenChange />`.

- [ ] Implementar: botão exportar (download via blob), seletor de arquivo `.json` com resumo lido no cliente (data e contagens), escolha do modo, AlertDialog para Substituir, envio gzip, toast com o resumo e `window.location.reload()`.
- [ ] Rodar `npx tsc --noEmit` e `npm run build`; conferir no navegador exportar → importar em Mesclar e em Substituir.
- [ ] Commit.

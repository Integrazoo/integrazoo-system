# Backup da conta: exportar e importar todos os dados

## Intenção

O usuário consegue baixar tudo o que a conta guarda num arquivo só e subir esse
arquivo de volta, na mesma conta (restaurar um backup) ou em outra (migrar).

## Objetivos

- Exportar todos os dados de rebanho da conta num JSON versionado.
- Importar esse JSON em dois modos:
  - **Mesclar**: acrescenta o que falta, nunca apaga nem altera o que existe.
  - **Substituir**: apaga os dados de rebanho da conta e grava os do arquivo, tudo ou nada.
- O arquivo serve em qualquer conta: não carrega `userId` e os IDs gerados pelo banco são recriados na importação.

## Fora do escopo

- Perfil, sessões, senha/credenciais (`account`), `verification` e `batch_commit`
  (registro de idempotência, não é dado do usuário).
- Exportar em CSV/Excel: o CSV de animais continua existindo para isso.
- Admin exportar a conta de outro usuário.

## Anti-objetivos

- A importação jamais toca dados de outra conta.
- Uma importação que falha não deixa a conta pela metade.
- O modo Mesclar jamais sobrescreve um registro existente.

## Abordagens consideradas

| | Abordagem | Custo |
|---|---|---|
| **A (escolhida)** | Um JSON com tudo e importação em dois modos | Não abre no Excel |
| B | ZIP com um CSV por tabela | Biblioteca de ZIP, leitura de CSV frágil, relações entre tabelas difíceis de refazer |
| C | Só JSON, importando apenas em conta vazia | Não restaura por cima nem junta contas |

O usuário escolheu a **A**.

## Formato do arquivo (v1)

```json
{
  "format": "integrazoo-backup",
  "version": 1,
  "exportedAt": "2026-11-27T12:00:00.000Z",
  "data": {
    "paddocks": [...],            // com id (usado só para religar referências)
    "sanitaryProtocols": [...],
    "bovines": [...],             // currentPaddockId aponta para paddocks[].id
    "weighings": [...],           // bovineEarTag
    "disposals": [...],
    "reproductiveEvents": [...],
    "healthEvents": [...],
    "movements": [...]            // fromPaddockId/toPaddockId → paddocks[].id
  }
}
```

Todas as colunas de cada tabela entram, exceto `userId`/`bovineUserId`. Os
timestamps saem em ISO e as colunas `date` como `YYYY-MM-DD`. As colunas
`numeric` saem como string.

## Regras de importação

- **Validação:** um schema Zod confere o arquivo inteiro (formato, versão,
  enums, tipos). Também confere as referências internas: os eventos precisam
  apontar para um brinco presente no arquivo, e as referências de piquete para
  um piquete presente no arquivo. Qualquer erro rejeita o arquivo todo, com a
  lista dos primeiros erros e o caminho de cada um. Como o arquivo é gerado
  pela própria máquina, uma importação parcial só esconderia o problema.
- **IDs:** todos os IDs de piquete, evento, movimentação e protocolo são
  gerados de novo, porque são chave primária global. Um mapa
  `id antigo → id novo` religa `currentPaddockId` e as movimentações.
- **Mesclar:**
  - Piquete com o mesmo nome de um já existente (o nome é único por usuário)
    reaproveita o existente; os demais são criados.
  - Protocolo com o mesmo nome de um já existente é ignorado.
  - Animal cujo brinco já existe é ignorado, **com todos os seus eventos e
    movimentações**, para não duplicar histórico.
- **Substituir:** apaga os animais (a cascata leva os eventos e as
  movimentações), os piquetes e os protocolos da conta e insere tudo do
  arquivo. A exclusão e as inserções vão num único `db.batch()`, que é atômico
  no neon-http.
- **Ordem das inserções:** piquetes → protocolos → animais → pesagens, saídas,
  eventos reprodutivos, sanitários → movimentações. As inserções vão em lotes
  de 500 linhas por statement, por causa do limite de parâmetros do Postgres.
- **Resposta:** contagem por tabela de criados e ignorados.

## Transporte

- `GET /api/conta/backup`: baixa `integrazoo_backup_YYYY-MM-DD.json`.
- `POST /api/conta/backup?modo=mesclar|substituir`: o corpo é o JSON. O cliente
  comprime com gzip (`CompressionStream`) e envia `Content-Encoding: gzip`, para
  não bater no limite de 4,5 MB da Vercel. O servidor descompacta e corta em
  50 MB descompactados.
- Ambas as rotas exigem sessão e usam sempre `session.user.id`.

## Interface

- Novo item **"Backup dos dados"** no menu do usuário (`sidebar-user.tsx`), que
  abre um diálogo com duas seções:
  - **Exportar:** um botão que baixa o arquivo.
  - **Importar:** a pessoa escolhe o arquivo, vê o resumo lido do arquivo
    (quantos animais, pesagens etc. e a data do backup), escolhe o modo
    (Mesclar ou Substituir, cada um com uma frase explicando) e confirma.
    Substituir passa por um AlertDialog que avisa que os dados atuais serão
    apagados.
- Ao terminar, aparece o resumo de criados e ignorados e a página recarrega,
  para que as telas e o espelho offline do rebanho se atualizem.

## Decisões minhas (o usuário pode revisar)

- O nome do piquete é a chave de casamento no Mesclar.
- Um animal ignorado no Mesclar leva junto todo o seu histórico do arquivo.
- Um arquivo com qualquer erro é rejeitado inteiro.
- O teto de 50 MB descompactado.

## Testes

Testes de integração Vitest/PGlite, no padrão de `tests/`:
- a exportação só traz dados do próprio usuário e não traz `userId`;
- ida e volta entre contas (exporta de A, importa em B) preserva contagens e
  vínculos de piquete;
- Mesclar ignora brincos existentes e o histórico deles, e reaproveita piquete
  pelo nome;
- Substituir apaga os dados antigos e não toca a outra conta;
- arquivo inválido é rejeitado sem gravar nada;
- corpo com gzip é aceito.

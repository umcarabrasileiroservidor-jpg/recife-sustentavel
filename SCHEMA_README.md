**Schema README (Neon/Postgres)**

Este documento explica o arquivo `src/database/schema_neon.sql` linha a linha: tabelas, relacionamentos, constraints e exemplos de uso. Foi criado para dar à equipe uma visão rápida das estruturas de dados e como interagir com elas.

**Visão geral**
- Primárias com UUID (`gen_random_uuid()` via `pgcrypto`) para facilitar uso em ambientes serverless.
- Operações de saldo são acompanhadas por registros em `transacoes` para manter trilha auditável.
- Uploads de imagens não são armazenados no banco; `descartes.url_foto` guarda apenas a URL pública.

**Tabelas principais**

- `usuarios`
  - Campos importantes: `id` (uuid), `email` (UNIQUE), `senha_hash`, `saldo_pontos`, `is_admin`, `status_conta`.
  - Observação: o schema também contém campos auxiliares que o frontend deve conhecer: `cpf` e `telefone`.
  - Uso: guarda credenciais e estado do usuário.
  - Observações: indexar `email` para autenticação rápida; `atualizado_em` controlado por trigger.

- `pontos_coleta`
  - Campos: `id`, `nome_local`, `latitude`, `longitude`, `tipos_aceitos` (array text), `status`.
  - Uso: pontos exibidos no mapa; `tipos_aceitos` facilita filtragem por tipo de resíduo.

- `descartes`
  - Campos: `usuario_id` (FK), `ponto_coleta_id` (FK opcional), `tipo_residuo`, `multiplicador_volume` (decimal), `pontos_estimados`, `pontos_ganhos` (NULL até auditoria), `status` (pendente/aprovado/rejeitado), `url_foto`.
  - Observação: `multiplicador_volume` é usado no cálculo de `pontos_estimados` (ex.: pontosEstimados = 20 * multiplicador_volume).
  - Uso: registro de cada envio do usuário (scanner/mobile). Após auditoria, `pontos_ganhos` e `status` são atualizados.

- `transacoes`
  - Campos: `usuario_id` (FK), `tipo` (ganho/resgate/penalidade), `descricao`, `valor`.
  - Uso: histórico financeiro de pontos — sempre que alterar `saldo_pontos` deve haver um insert correspondente aqui.

- `recompensas`
  - Catálogo de recompensas com `custo_pontos` e `ativo` flag. Usado pelo endpoint `/api/user-api?type=recompensas`.

- `metas_semanais`
  - Guarda metas por semana por usuário; `UNIQUE(usuario_id, semana_inicio)` evita duplicação.

- `penalidades`
  - Registra penalidades aplicadas aos usuários. Considere inserir também um registro em `transacoes` quando penalidade resultar em perda de pontos.

**Triggers e funções**
- `atualiza_timestamp()` + triggers em `usuarios` e `recompensas` atualizam `atualizado_em` automaticamente.

**Índices sugeridos**
- `CREATE INDEX idx_descartes_usuario_criado ON descartes (usuario_id, criado_em DESC);`
- `CREATE INDEX idx_usuarios_email ON usuarios (email);`
- `CREATE INDEX idx_pontoscoleta_status ON pontos_coleta (status);`

Esses índices melhoram performance em consultas comuns: login, histórico de descartes por usuário e carregamento de bins ativos.

**Exemplos de queries**
- Contar descartes por usuário:
```sql
SELECT usuario_id, COUNT(*) as total
FROM descartes
GROUP BY usuario_id;
```

- Último descarte e saldo de um usuário (por email):
```sql
SELECT u.id, u.nome, u.saldo_pontos, d.criado_em as ultimo_descarte
FROM usuarios u
LEFT JOIN LATERAL (
  SELECT criado_em FROM descartes WHERE usuario_id = u.id ORDER BY criado_em DESC LIMIT 1
) d ON true
WHERE u.email = 'user@example.com';
```

- Registrar transação de resgate (exemplo de uso em backend dentro de transação SQL):
```sql
-- START TRANSACTION;
UPDATE usuarios SET saldo_pontos = saldo_pontos - 100 WHERE id = '...';
INSERT INTO transacoes (usuario_id, tipo, descricao, valor) VALUES ('...', 'resgate', 'Resgate: Vale Cinema', -100);
-- COMMIT;
```

**Observações operacionais**
- Migrations: mantenha arquivo `schema_neon.sql` como referência, mas use ferramentas de migration (pg-migrate, Flyway, Liquibase) em produção.
- Backups e restores: Neon providencia snapshots, mas é recomendado testes de restore periódicos.
- Segurança: nunca versionar `DATABASE_URL` nem credenciais; use secrets do provedor (Vercel/Neon).

**Pontos de Atenção (com base no PDF / especificação completa)**

- Campos menores importam: o README anterior lista os campos principais, mas o schema contém campos adicionais que podem ser relevantes para o frontend:
  - `usuarios.cpf` e `usuarios.telefone` — frequentemente usados em formulários de perfil ou validação; não os omita ao implementar telas de cadastro/edição.
  - `descartes.multiplicador_volume` — usado para ajustar pontos estimados; ao mostrar estimativa para o usuário considere esse multiplicador.

- Lógica de negócio implícita: `pontos_coleta.capacidade_total`
  - O campo `capacidade_total` existe para suportar lógica de "lixeira cheia". Isso significa que:
    - O frontend pode optar por não exibir bins cujo `status = 'cheia'`.
    - Ou pode exibir um badge/overlay indicando ocupação próxima da capacidade.
  - Exemplo de query para exibir apenas pontos com capacidade disponível:

```sql
SELECT * FROM pontos_coleta
WHERE status = 'ativa' AND capacidade_total > 0;
```

  - Exemplo para calcular e filtrar por taxa de ocupação (supondo haver uma coluna `ocupacao_atual` — se não existir, calcule com base em registros relacionados):

```sql
-- Pseudocódigo SQL: mostrar pontos com ocupação menor que 90%
SELECT *, (ocupacao_atual::float / capacidade_total) as occupancy_rate
FROM pontos_coleta
WHERE (ocupacao_atual::float / capacidade_total) < 0.9;
```

- Dica de estudo: trate o PDF como o "dicionário de dados" (fonte completa) e este README como o manual de uso. Na prova, quando perguntarem por campos/validações, cite o PDF/schema para detalhes (ex.: CPF requerido/format). 

**Próximos passos recomendados**
- Gerar diagrama ER (plantuml ou draw.io) a partir do schema para documentação visual.
- Adicionar testes de integração que validem flows críticos (registro, login, descarte → auditoria → crédito de pontos, resgate).
- Avaliar políticas de retenção para `descartes.url_foto` e possíveis limpezas para custos de armazenamento.

Se quiser, eu gero o diagrama ER automático (PlantUML) e adiciono exemplos de respostas JSON/DDL para cada operação.

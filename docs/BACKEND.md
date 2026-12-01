**BACK README**

Este documento descreve os handlers do backend em `api/` e as dependências relevantes (autenticação, conexão com DB, etc.). O objetivo é espelhar o nível de detalhe do `docs/FRONTEND.md`: cada arquivo/rota com o que faz, métodos HTTP, payloads esperados, efeitos no banco e exemplos de uso.

**Variáveis de Ambiente Relevantes**:
- `DATABASE_URL`: string de conexão PostgreSQL (Neon). Obrigatória para operações de DB.
- `JWT_SECRET`: segredo usado para assinar/verificar JWTs.
- `VERCEL_BLOB_TOKEN` ou `BLOB_READ_WRITE_TOKEN`: token para upload no Vercel Blob usado por `/api/descarte`.

**Arquivos principais e resumo**

- **`api/auth.ts`**: helpers de autenticação
  - **O que faz**: exporta funções para gerar/verificar JWT (`gerarToken`, `verificarToken`), extrair token do header (`extrairTokenDoHeader`), e funções para hash/compare de senha (`hashSenha`, `compararSenha`). Também provê `autenticar(req)` que valida o header Authorization e retorna payload ou null.
  - **Uso**: todos os handlers chamam `autenticar(req)` ou `verificarToken` para rotas que exigem autenticação.

- **`api/db.ts`**: inicialização do Pool
  - **O que faz**: configura a conexão com a base via `@neondatabase/serverless` `Pool` usando `DATABASE_URL`. Usa `ssl: true`.

- **`api/admin-api.ts`**: rotas administrativas agrupadas
  - **Endpoint**: `/api/admin-api?type=<tipo>` (disparador por query `type`)
  - **Principais `type` suportados**:
    - `dashboard`: retorna contagens (usuários, descartes, pontos) e dados para gráficos.
    - `users`: GET lista todos os usuários; PUT atualiza status; DELETE remove usuário (`id` query param).
    - `bins`: CRUD de `pontos_coleta` (GET/POST/PUT/DELETE conforme método/query).
    - `rewards`: CRUD de recompensas (`recompensas`).
    - `penalties`: CRUD de `penalidades`.
    - `auditoria`: GET retorna descartes pendentes; POST processa decisão de auditoria (aprovado/rejeitado). Se aprovado, atualiza `descartes` (pontos_ganhos,status) e incrementa `usuarios.saldo_pontos` e insere registro em `transacoes`.
    - `reports`: gera agregados (relatórios por período via `periodo` query param).
  - **Autorização**: exige `autenticar(req)` e tipicamente que o usuário seja admin (`is_admin` verificado no handler).

- **`api/descarte.ts`**: enviar descarte (upload + persistência)
  - **Endpoint**: `POST /api/descarte`
  - **Body esperado**: `{ tipo_residuo, imageBase64, multiplicador_volume }` (imageBase64 é obrigatório)
  - **O que faz**:
    - Autentica o usuário via token.
    - Converte `imageBase64` em `Buffer` e faz upload para Vercel Blob usando `put(...)`, obtendo `url_foto`.
    - Calcula `pontosEstimados = Math.round(20 * multiplicador_volume || 1)`.
    - Insere em `descartes` com `status = 'pendente'` e `pontos_ganhos = NULL` (aguardando auditoria).
  - **Resposta**: `{ success: true, message:'Enviado para análise!', status:'pendente' }` em caso de sucesso.
  - **Notas**: é preciso fornecer `VERCEL_BLOB_TOKEN`/`BLOB_READ_WRITE_TOKEN` no ambiente.

- **`api/descartes-lista.ts`**: lista de descartes do usuário
  - **Endpoint**: `GET /api/descartes-lista`
  - **Autenticação**: requer token; usa `autenticar(req)`
  - **Retorno**: array com campos `{ id, tipo_residuo, pontos_ganhos, criado_em, validado_ia, localizacao }`.

- **`api/me.ts`**: perfil do usuário autenticado
  - **Endpoint**: `GET /api/me`
  - **Autenticação**: extrai token do header e usa `verificarToken(token)`
  - **Retorno**: `{ user: { id, nome, email, cpf, telefone, saldo_pontos, nivel_usuario, is_admin, total_descartes } }`

- **`api/recompensa.ts`**: processa resgates
  - **Endpoint**: `POST /api/recompensa`
  - **Body esperado**: `{ recompensaId }` — o custo e o título são lidos do banco (o servidor não confia em valores enviados pelo cliente)
  - **O que faz**:
    - Autentica o usuário.
    - Busca a recompensa ativa pelo ID e usa o `custo_pontos` do banco.
    - Em uma transação, debita com `UPDATE ... WHERE saldo_pontos >= custo` (checagem e débito atômicos) e registra em `transacoes` com tipo `resgate`.
    - `COMMIT` / `ROLLBACK` em caso de erro.
  - **Respostas**: `{ success: true, novoSaldo: <number> }` ou erro 400 se saldo insuficiente.

- **`api/user-api.ts`**: endpoints públicos e privados para clientes
  - **Endpoint**: `/api/user-api?type=<tipo>`
  - **Tipos suportados** (GET):
    - `lixeiras`: lista `pontos_coleta` com coordenadas (público).
    - `recompensas`: lista de `recompensas` ativas (público).
    - `transacoes`: histórico de transações do usuário (requer autenticação).
    - `historico`: descartes do usuário (requer autenticação).
    - `penalidades`: penalidades do usuário (requer autenticação).
  - **Retornos**: arrays com registros conforme tipo.

- **`api/auth/login.ts`**: login
  - **Endpoint**: `POST /api/auth/login`
  - **Body**: `{ email, senha }`
  - **O que faz**: busca usuário por email, compara hash com `compararSenha`, gera token via `gerarToken` e retorna `{ success: true, token, usuario: { ... } }`.

- **`api/auth/register.ts`**: registro
  - **Endpoint**: `POST /api/auth/register`
  - **Body**: `{ nome, email, senha, cpf?, telefone? }`
  - **O que faz**: gera hash da senha (`hashSenha`), insere em `usuarios` e retorna `token` + `usuario`. Trata conflito (código SQL `23505`) retornando 409.

**Mapeamento com `src/services/dataService.ts` (front → back)**
- `getCurrentUserProfile()` → `GET /api/me`
- `registrarDescarte(...)` → `POST /api/descarte` (body: `{ tipo_residuo, imageBase64, multiplicador_volume }`)
- `resgatarRecompensa(cost, title, id)` → `POST /api/recompensa` (body: `{ recompensaId }`)
- `getLixeiras()` → `GET /api/user-api?type=lixeiras`
- `getRecompensas()` → `GET /api/user-api?type=recompensas`
- Admin functions → `GET/POST/PUT/DELETE /api/admin-api?type=...`

**Exemplos rápidos (cURL)**

- Login (recebe token):

```bash
curl -X POST 'https://<host>/api/auth/login' \
  -H 'Content-Type: application/json' \
  -d '{"email":"user@example.com","senha":"senha123"}'
```

- Obter perfil (`/api/me`) com token:

```bash
curl -H "Authorization: Bearer <TOKEN>" 'https://<host>/api/me'
```

- Enviar descarte (nota: `imageBase64` costuma ser grande; aqui apenas esquema):
```bash
curl -X POST 'https://<host>/api/descarte' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <TOKEN>' \
  -d '{"tipo_residuo":"plastico","multiplicador_volume":1,"imageBase64":"data:image/jpeg;base64,/9j/4AAQSk..." }'
```

- Resgatar recompensa:
```bash
curl -X POST 'https://<host>/api/recompensa' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <TOKEN>' \
  -d '{"recompensaId":"<uuid-da-recompensa>"}'
```

**Notas de segurança e operacional**
- Tokens JWT: sempre via `Authorization: Bearer <token>`; `JWT_SECRET` deve ser forte e manter-se fora do repositório.
- Transações financeiras/pontos: `api/recompensa` usa transação SQL para garantir atomicidade — manter lógica semelhante se adicionar novos passos que alteram saldo.
- Uploads (Vercel Blob): garantir permissões do token e considerar limite de tamanho e validação do MIME antes de salvar.
- Sanitização/Validação: handlers fazem validações básicas; considere adicionar validações mais estritas (tipos, limites de tamanho, content-type) e proteção contra abuse (rate-limit).

**Próximos passos recomendados**
- Adicionar exemplos mais detalhados de resposta (JSON) para cada endpoint, se desejar.
- Criar testes automatizados (integração) para endpoints críticos: login, register, descarte, recompensa.
- Incluir documentação de ER (tabelas) ou um diagrama das tabelas principais (`usuarios`, `descartes`, `transacoes`, `pontos_coleta`, `recompensas`, `penalidades`).

Arquivo gerado automaticamente. Se quiser, adiciono exemplos de resposta JSON detalhados e mais cURL para cada rota.

--

**Adições importantes (baseado em análise do código e limitações serverless)**

1) Arquitetura Monolítica em Serverless — porquê e como funciona

- Contexto: em plataformas serverless (ex.: Vercel), há limites práticos no número de funções/arquivos serveless ativos por projeto no plano gratuito. Para reduzir o número de artefatos deployados, o projeto agrupa várias rotas relacionadas em um único arquivo handler.
- Implementação neste projeto: `api/admin-api.ts` e `api/user-api.ts` implementam um "roteamento interno" baseado no query param `type` (ex.: `?type=lixeiras`, `?type=users`, `?type=auditoria`). O handler lê `req.query.type` e faz um switch/if-else para selecionar o comportamento.
- Por que estudar isso: esse padrão é intencional (economia de funções), não sinal de má organização. Entender o padrão ajuda a localizar lógica (procure pelo `type` no query string) e a estender corretamente — ex.: adicionar um novo sub-endpoint é adicionar mais um branch no switch, não criar um novo arquivo.
- Exemplo simplificado do padrão:

```ts
const { type } = req.query;
if (type === 'lixeiras') { /* ... */ }
else if (type === 'recompensas') { /* ... */ }
else if (type === 'auditoria') { /* ... */ }
```

- Tradeoffs:
  - +Menos arquivos/rotas deployadas (vantajoso em limites serverless).
  - -O arquivo pode crescer e exigir testes mais completos; organize o conteúdo em funções auxiliares para manter legibilidade.

2) Fluxo de Autenticação e "middleware" manual (`autenticar(req)`)

- Implementação atual: não há middleware global como em Express; o projeto usa helpers em `api/auth.ts`.
- A função `autenticar(req)` (em `api/auth.ts`) realiza:
  - Extrai `Authorization` do header (espera `Bearer <token>`).
  - Usa `verificarToken(token)` para validar/decodificar o JWT.
  - Retorna o payload (`{ userId, email, iat?, exp? }`) se válido, ou `null` se inválido/expirado/ausente.

- Efeito prático:
  - Os handlers chamam `const usuario = autenticar(req); if (!usuario) return res.status(401).json({ error: 'Não autorizado' });`
  - `autenticar` NÃO modifica `req` — ele apenas retorna o payload. Portanto, os handlers decidem como usar o payload (ex.: `usuario.userId`).
  - Se o token expirar, `verificarToken` retorna `null` e `autenticar` retorna `null`; o handler normalmente responde `401` para o cliente.

- Nota de operação: `getSecret()` em `auth.ts` lança erro se `JWT_SECRET` estiver faltando — isso fará com que chamadas a `gerarToken` ou `verificarToken` lancem, potencialmente derrubando o handler. Garanta `JWT_SECRET` em ambiente.

3) Desenvolvimento local e mocking do upload (Vercel Blob)

- Problema: `/api/descarte` faz upload usando o SDK `@vercel/blob` (`put(...)`) e espera um token (`VERCEL_BLOB_TOKEN` ou `BLOB_READ_WRITE_TOKEN`). Em desenvolvimento local sem esse token, uploads falharão.

- Opções práticas para desenvolvimento local:
  - Fornecer credenciais reais (definir `VERCEL_BLOB_TOKEN` no ambiente local). Exemplo PowerShell:

```powershell
$env:VERCEL_BLOB_TOKEN = 'seu_token_aqui'; npm run dev
```

  - Usar um modo "mock" no handler `/api/descarte`: detectar ausência do token e retornar uma URL fake ou salvar localmente. Exemplo simplificado (trecho a ser usado apenas em dev):

```ts
// dentro de api/descarte.ts
let url_foto = '';
if (process.env.VERCEL_BLOB_TOKEN) {
  const blob = await put(filename, buffer, { access: 'public', token: process.env.VERCEL_BLOB_TOKEN, contentType: 'image/jpeg' });
  url_foto = blob.url;
} else if (process.env.MOCK_BLOB === 'true') {
  // Modo dev: salve em pasta temporária (ou retorne uma URL placeholder)
  const localPath = `/mock-uploads/${filename}`;
  // opcional: escrever buffer para disco (fs.writeFile) — lembre que em Vercel serverless isso não persiste
  url_foto = `http://localhost:5173${localPath}`; // ./public/mock-uploads/ pode servir esse arquivo no dev
} else {
  throw new Error('BLOB_TOKEN_MISSING');
}
```

  - Alternativa rápida no frontend: para testar fluxo, enviar um `imageBase64` pequeno e, no handler de `descarte`, detectar ambiente de dev e aceitar sem fazer upload, apenas persistindo uma `url_foto` fixa.

- Recomendações:
  - Não commit credenciais. Use `.env.local` para Vite/Vercel em desenvolvimento e configure secrets no provedor para produção.
  - Documente na README local how-to: `VERCEL_BLOB_TOKEN` required or set `MOCK_BLOB=true` to run locally without external dependency.

4) Padronização de erros e exemplos de resposta

- Observação atual: handlers retornam erros com formato `{ error: 'mensagem' }` e, em sucessos, frequentemente `{ success: true, ... }`. Há variação entre endpoints.
- Exemplo conhecido: `api/auth/register.ts` captura erro SQL com code `23505` (unique violation) e retorna `409` com `{ error: 'Email ou CPF já cadastrado' }`.

- Recomendação (padronizar para facilitar integração frontend/backend):
  - Em caso de erro sempre retornar status HTTP apropriado e um JSON com a forma:

```json
{ "success": false, "error": "mensagem curta e amigável", "details": { ...optional } }
```

  - Em caso de sucesso, usar:

```json
{ "success": true, "data": { ... } }
```

- Exemplos práticos:
  - 401 Unauthorized:

```json
HTTP/1.1 401
{ "success": false, "error": "Token ausente ou inválido" }
```

  - 409 Conflict (registro duplicado):

```json
HTTP/1.1 409
{ "success": false, "error": "Email ou CPF já cadastrado" }
```

  - 400 Bad Request (dados inválidos):

```json
HTTP/1.1 400
{ "success": false, "error": "Foto obrigatória" }
```

  - 500 Internal Server Error:

```json
HTTP/1.1 500
{ "success": false, "error": "Erro interno ao processar a requisição" }
```

 - Benefício: com esse padrão o frontend pode unificar tratamento de erros (checando `success === false` e exibindo `error`) e, quando necessário, ler `details` para mensagens técnicas.

--

Se quiser, eu aplico mudanças automáticas (opcionais):
- adicionar um `MOCK_BLOB` branch em `api/descarte.ts` (apenas em dev) com fallback para URL local;
- ajustar `docs/BACKEND.md` para incluir comandos exatos de `env` para PowerShell e Bash;
- gerar exemplos JSON de request/response adicionais para cada endpoint do `docs/BACKEND.md`.


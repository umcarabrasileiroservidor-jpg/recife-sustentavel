# Read Front — Documentação Consolidada das Funções do Frontend

Data: 2025-12-10

Escopo: este documento consolida explicações completas e breves sobre cada componente,
função e handler das telas do frontend trabalhadas: `src/components/admin`,
`src/components/mobile`, além de `AdminPanel.tsx`, `Login.tsx` e `MobileApp.tsx`.

Formato: cada entrada lista o arquivo, o componente/função e uma explicação curta
mas completa sobre propósito, quando é chamado, parâmetros e efeitos colaterais.

---

## Estrutura Geral
- Pastas documentadas: `src/components/admin`, `src/components/mobile`.
- Arquivos adicionais: `src/components/AdminPanel.tsx`, `src/components/Login.tsx`, `src/components/MobileApp.tsx`.

---

## `src/components/admin/Auditoria.tsx`
- Component: `Auditoria`
  - Tela administrativa para revisar descartes pendentes (validação manual).
  - Carrega pendentes via `getAuditoriaPendentes()` ao montar.
  - Renderiza cards com foto, tipo, usuário e ações de aprovação/rejeição.
- Função: `load()`
  - Busca descartes pendentes no backend, atualiza estado `pendentes` e controla `loading`.
  - Chamado no `useEffect` de montagem e após decisões para recarregar a lista.
- Função: `decidir(id, acao, pontos)`
  - Envia decisão (`aprovado` ou `rejeitado`) e número de pontos para `processarAuditoria()`.
  - Em caso de sucesso mostra toast e chama `load()` para atualizar a lista; em erro mostra toast de falha.

## `src/components/admin/BinsManagement.tsx`
- Component: `BinsManagement`
  - Gerencia pontos de coleta (lixeiras): listagem, criação, edição e exclusão.
  - Mantém estados: `bins`, `loading`, `showDialog`, `formData`, `isEditing`.
- Função: `load()`
  - Carrega lixeiras via `getAdminBins()`, atualiza `bins` e o `loading`.
  - Chamado no `useEffect` de montagem e após operações CRUD.
- Função: `handleSave()`
  - Valida campos do formulário; converte `lat`/`lng` para `number` e chama `createAdminBin` ou `updateAdminBin`.
  - Exibe notificações (toasts), fecha o modal em sucesso e recarrega a lista.
- Função: `handleDelete(id)`
  - Solicita confirmação, chama `deleteAdminBin(id)` e recarrega a lista.
- Função: `openEdit(bin)`
  - Preenche `formData` com os dados da lixeira selecionada (converte coords para string) e abre o modal no modo edição.
- Função: `openCreate()`
  - Limpa `formData` e abre o modal em modo criação.

## `src/components/admin/UsersManagement.tsx`
- Component: `UsersManagement`
  - Tela administrativa que exibe lista/tabulação de todos os usuários cadastrados.
  - Permite busca por nome/email, alternar status (`ativo` / `banido`) e excluir usuários.
- Estados principais:
  - `users`: array com todos os usuários carregados do backend.
  - `search`: string usada para filtrar a lista localmente.
  - `loading`: boolean que indica se a lista está sendo carregada.
- Função: `load()`
  - Chama `getAdminUsers()` via `dataService`, atualiza `users` e controla `loading`.
  - Chamado no `useEffect` de montagem e sempre que uma ação (ban/delete) é concluída.
- Função: `handleStatusChange(id, currentStatus)`
  - Alterna o status entre `ativo` e `banido` usando `updateAdminUserStatus()`.
  - Em caso de sucesso exibe `toast.success` e recarrega a lista (`load()`); em erro exibe `toast.error`.
- Função: `handleDelete(id)`
  - Solicita confirmação com `confirm()` e chama `deleteAdminUser(id)`; em sucesso recarrega a lista.
- Comportamento notável:
  - A filtragem é feita localmente no frontend (`filtered = users.filter(...)`) para resposta imediata.
  - Cada linha mostra avatar (inicial do nome), nome, email, saldo, nível e badges de status.

## `src/components/admin/RewardsManagement.tsx`
- Component: `RewardsManagement`
  - Interface administrativa para criar, editar e remover recompensas ofertadas no app.
  - Exibe tabela com Nome/Parceiro/Valor em pontos/Status e apresenta modal para criação/edição.
- Estados principais:
  - `rewards`: array de recompensas carregadas do backend.
  - `loading`: boolean de carregamento.
  - `showDialog`: controla visibilidade do modal de criação/edição.
  - `formData`: objeto do formulário (`title`, `description`, `value`, `partner`, `status`).
  - `isEditing`: flag que indica se o modal está em modo edição.
- Função: `load()`
  - Chama `getAdminRewards()` e popula `rewards`, controlando `loading`.
  - Chamado no `useEffect` de montagem e após operações CRUD completarem.
- Função: `handleSave()`
  - Valida campos obrigatórios (`title` e `value`) e chama `createAdminReward(formData)` ou `updateAdminReward(formData)` dependendo de `isEditing`.
  - Em sucesso fecha o modal, mostra `toast.success` e recarrega `rewards`.
- Função: `handleDelete(id)`
  - Solicita confirmação e chama `deleteAdminReward(id)`; em sucesso mostra toast e recarrega.
- Função: `openEdit(reward)` / `openCreate()`
  - `openEdit` popula `formData` com os dados da recompensa selecionada e abre o modal em modo edição.
  - `openCreate` limpa `formData` e abre o modal para criar uma nova recompensa.
- Comportamento notável:
  - O modal reutiliza o mesmo formulário para criação/edição; o select de `status` aparece apenas em edição.
  - O componente delega as operações ao `dataService` e trata apenas UX/local state e validações simples.

## `src/components/admin/Dashboard.tsx`
- Component: `Dashboard`
  - Painel com 4 cards de métricas (usuários, lixeiras, recompensas, penalidades).
  - Faz `getAdminDashboardStats()` no `useEffect` e popula `stats` usados pelos cards.
  - Renderiza cards animados via `motion`.

## `src/components/admin/PenaltiesManagement.tsx`
- Component: `PenaltiesManagement`
  - Gerenciamento de penalidades: listar, aplicar, revogar.
  - Mantém estados para penalidades, usuários, busca e formulário do modal.
- Função: `loadData()`
  - Busca `getAdminPenalties()` e `getAdminUsers()` para popular tabelas e dropdowns.
- Função: `handleApply()`
  - Valida seleção de usuário e motivo; chama `createAdminPenalty()` com os dados.
  - Exibe toast, fecha modal e recarrega a lista ao sucesso.
- Função: `handleRevoke(id)`
  - Confirma revogação, chama `deleteAdminPenalty(id)`, mostra toast e recarrega lista.
- Variável: `filteredPenalties`
  - Filtra penalidades por `searchQuery` (case-insensitive) para a tabela.

## `src/components/admin/Reports.tsx`
- Component: `Reports`
  - Dashboard analítico com gráfico de barras (Recharts) de descartes por dia.
  - Em `useEffect` chama `getAdminReports('monthly')` para popular `data.daily`.
  - Mostra loading até receber os dados; valida se há dados antes de renderizar o gráfico.
  - Observação: `Reports` é um componente de análise/visualização (gráficos). O fluxo de captura e envio
    de imagens NÃO pertence a `Reports` — ele é tratado por componentes de scanner/descarte (ex.: `Scanner.tsx`,
    `QrScannerComponent.tsx` ou componentes similares). A captura/compressão/encodificação da imagem acontece no
    frontend e o envio é feito via `registrarDescarte()` em `src/services/dataService.ts`.

## Mobile — explicações no padrão das telas admin

## `src/components/mobile/Home.tsx`
- Component: `Home`
  - Tela inicial do app mobile que agrega resumo do usuário, atalhos para ações (Scanner, Mapa, Wallet) e progresso semanal.
  - Função: `loadProfile()`
    - Chama `getCurrentUserProfile()` e `getDashboardData()` para popular cards e indicadores.
    - Atualiza estados como `user`, `weeklyProgress` e `loading`.
  - Função: `handleNavigate(route)`
    - Navega para telas internas (Scanner, Profile, Rewards) usando o roteador mobile.

## `src/components/mobile/HomeMap.tsx`
- Component: `HomeMap`
  - Componente de mapa embutido na `Home` que renderiza `pontos_coleta` ativos como `Marker`s.
  - Função: `loadBins()`
    - Busca `getLixeiras()` via `dataService` e popula `bins`.
  - Função: `onMarkerClick(bin)`
    - Abre popup/detalhes do bin e pode disparar `navigateToBin`.

## `src/components/mobile/BinMap.tsx`
- Component: `BinMap`
  - Mapa dedicado para busca e exploração de lixeiras com filtros por `tipo` e `status`.
  - Função: `applyFilters(filters)`
    - Filtra `bins` localmente ou via query ao backend.
  - Função: `showBinDetails(id)`
    - Carrega/mostra informações do `ponto_coleta` selecionado.

## `src/components/mobile/Scanner.tsx`
- Component: `Scanner`
  - Controla o fluxo de captura de imagem: permissão de câmera, captura, pré-processamento e envio.
  - Função: `capture()` / `handleFileSelect(event)`
    - Captura imagem da câmera ou lê arquivo, converte para Base64 e chama `processAndSend(base64)`.
  - Função: `processAndSend(imageBase64)`
    - Opcionalmente comprime/redimensiona a imagem, calcula `multiplicador_volume` e chama `registrarDescarte(tipo, multiplier, imageBase64)`.
  - Estados principais: `capturing`, `preview`, `sending`, `result`.

## `src/components/mobile/QrScannerComponent.tsx`
- Component: `QrScannerComponent`
  - Reutilizável para leitura de QR codes; gerencia permissões e evento `onDecode(result)`.
  - Função: `startScanner()` / `stopScanner()` — controla o stream da câmera.
  - Uso: integrado no fluxo de check-in ou para funcionalidades de localização/registro específicas.

## `src/components/mobile/History.tsx`
- Component: `History`
  - Lista paginada do histórico de descartes do usuário.
  - Função: `loadHistory()`
    - Chama `getHistorico()` / `getDescartesLista()` para obter registros e popula `items`.
  - Função: `renderItem(item)`
    - Renderiza thumbnail, status, pontos ganhados/estimados e ações (ver detalhe, compartilhar).

## `src/components/mobile/Rewards.tsx`
- Component: `Rewards`
  - Catálogo de recompensas disponível para resgate.
  - Função: `loadRewards()`
    - Chama `getRecompensas()` e popula `rewards`.
  - Função: `handleRedeem(reward)`
    - Chama `resgatarRecompensa(reward.custo_pontos, reward.titulo)`, trata resposta e atualiza cache local (`localStorage` / session).

## `src/components/mobile/Wallet.tsx`
- Component: `Wallet`
  - Exibe saldo (`saldo_pontos`) e extrato de transações.
  - Função: `loadWallet()`
    - Chama `getCurrentUserProfile()` e `getTransacoes()` para preencher dados e calcular totais.
  - Função: `formatTransaction(tx)`
    - Formata entradas do extrato para exibição (data, tipo, valor).

## `src/components/mobile/Profile.tsx`
- Component: `Profile`
  - Visualização e edição do perfil do usuário (nome, email, `cpf`, telefone).
  - Função: `loadProfile()`
    - Chama `getCurrentUserProfile()` no `useEffect` para carregar dados iniciais.
  - Função: `handleSave(updated)`
    - Valida campos e chama endpoint de atualização de usuário (via `user-api` ou `me`), mostra toasts e atualiza `UserContext`.

## `src/components/mobile/Penalties.tsx`
- Component: `Penalties`
  - Lista penalidades aplicadas ao usuário (motivo, duração, status).
  - Função: `loadPenalties()`
    - Chama `getPenalidades()` e popula a lista.
  - Função: `renderPenalty(p)`
    - Exibe status, motivo e datas relevantes.

## `src/components/mobile/WeeklyGoal.tsx`
- Component: `WeeklyGoal`
  - Componente de apresentação que mostra metas semanais, progresso diário e se a meta foi atingida.
  - Props: `currentProgress`, `goalTarget`, `hasDiscardedToday`.
  - Uso: incorporado em `Home` para exibir indicadores rápidos.

Estas entradas agora seguem o padrão das telas admin: cada arquivo com o `Component`, funções/estados principais e comportamento esperado.
Se quiser, eu posso agora inserir pequenos snippets de assinatura de função (ex.: `async function load() { ... }`) sob cada item para referência rápida.

## `src/components/AdminPanel.tsx`
- Component: `AdminPanel`
  - Painel administrativo principal que fornece navegação lateral entre as telas de gestão (Dashboard, Auditoria, Lixeiras, Usuários, Recompensas, Penalidades, Relatórios).
  - Estado: `currentScreen` (indica tela ativa), `sidebarOpen` (controle de visibilidade da sidebar).
  - Função: `setCurrentScreen(screen)`
    - Alterna a tela ativa; os componentes são montados via um objeto `screens` que mapeia a chave para o componente correspondente.
  - Função: `onLogout` (prop)
    - Recebida por prop e passada ao botão de logout; quando invocada limpa sessão e volta para tela pública/login.
  - Comportamentos notáveis:
    - Renderiza `menuItems` com ícones e destaca o item ativo.
    - Integração com as telas filhas: `BinsManagement`, `UsersManagement`, `RewardsManagement`, `PenaltiesManagement`, `Reports`, `Auditoria` — cada filha lida com CRUD/ações específicas, o `AdminPanel` apenas gerencia navegação e layout.

## `src/components/MobileApp.tsx`
- Component: `MobileApp`
  - Wrapper das telas da aplicação mobile; fornece navegação inferior (tabs) e monta o componente da tela ativa com base em `currentScreen`.
  - Props: `userData` (informações do usuário) e `onLogout` (callback para logout).
  - Estado: `currentScreen` (controla qual tela é exibida).
  - Função: `handleNavigate(screen)`
    - Wrapper utilizado por componentes filhos para solicitar mudança de tela (converte/valida o parâmetro e chama `setCurrentScreen`).
  - Estrutura:
    - `screens` — objeto que mapeia chaves (`home`, `scanner`, `history`, `wallet`, `rewards`, `penalties`, `map`, `profile`) para os componentes correspondentes.
    - `navItems` — configuração dos botões da navegação inferior; cada botão atualiza `currentScreen` quando clicado.
  - Comportamentos notáveis:
    - Mantém o estado e passa `onNavigate`/`userData` para filhos conforme necessário (ex.: `Home`, `Scanner`, `Profile`).
    - O componente provê um single-point navigation que facilita testes e roteamento local em dispositivos móveis.

## `src/components/mobile/Wallet.tsx`
- Component: `Wallet`
  - Exibe saldo do usuário e extrato de transações (ganhos/resgates).
  - Carrega transações via `getTransacoes()` e calcula `totalEarned` e `totalRedeemed`.

## `src/components/mobile/WeeklyGoal.tsx`
- Component: `WeeklyGoal`
  - Mostra meta semanal de descartes com barra de progresso e estado diário (se descartou hoje).
  - Recebe props: `currentProgress`, `goalTarget`, `hasDiscardedToday`.

---
-



- Onde: `src/components/Login.tsx` chama o endpoint `/api/auth/login` via `dataService`.
- O backend valida credenciais com bcrypt e retorna um JWT em caso de sucesso (`token`).
- O frontend deve:
  - Receber o `token` e o objeto `usuario` retornado pelo backend.
  - Persistir no `localStorage` dentro do item `recife_sustentavel_session` exatamente no formato
    mostrado acima (contendo `token` e `user`) — é esse valor que o `dataService` lê para injetar
    o header `Authorization: Bearer <token>` automaticamente nas próximas requisições.
  - Atualizar o estado global/contexto do usuário (`UserContext`) para refletir login bem-sucedido.

  - Sem esse passo (gravar o token no `localStorage`), chamadas autenticadas falharão com `401`
    e componentes protegidos (Auditoria, Wallet, Histórico) não funcionarão. Em caso de `401`
    o comportamento recomendado do frontend é limpar a sessão e redirecionar para a tela de login.

**Fluxo de Imagem (Upload) — onde a imagem é processada e o que o backend espera**

- Captura: a captura da câmera (ou seleção de arquivo) é feita no frontend por um componente Scanner
  (ex.: `Scanner.tsx` / `QrScannerComponent.tsx`).
- Pré-processamento: o frontend pode comprimir/redimensionar a imagem e deve convertê-la para
  string Base64 (formato `data:image/jpeg;base64,...`) antes de enviar.
- Envio: `registrarDescarte()` em `dataService` faz `POST /api/descarte` com body `{ tipo_residuo, imageBase64, multiplicador_volume }`.
- Backend: `/api/descarte` extrai a imagem base64, converte para `Buffer`, faz upload para Vercel Blob
  e persiste um registro em `descartes` com `status = 'pendente'` e `pontos_ganhos = NULL`.
- Resumo curto: processamento da imagem = frontend; armazenamento da foto = backend (Vercel Blob);
  dados de referência e status ficam no banco (`descartes`).

**Tratamento de Erros HTTP — como mapear códigos para comportamento no frontend**

- O `dataService` normaliza erros e retorna `null` em falhas tratadas; os componentes exibem toasts
  (via `sonner`) ou mensagens apropriadas com base no retorno.
- Códigos e significados observados no backend:
  - `401 Unauthorized`: token ausente/inválido. O `dataService` pode lançar/retornar `null` — componente
    deve exibir toast e redirecionar para login.
  - `400 Bad Request`: dados faltando/invalidos (ex.: foto ausente). Mostrar toast com mensagem de validação.
  - `409 Conflict`: conflitos (ex.: registro duplicado no `register`) — mostrar mensagem específica: "Email ou CPF já cadastrado".
  - `405 Method Not Allowed`: método HTTP errado — usado internamente, normalmente não aparece em fluxo normal.
  - `500 Internal Server Error`: erro do servidor — exibir toast genérico e sugerir tentar novamente.

- Recomendações para os componentes:
  - Sempre verificar retorno do `dataService`. Exemplo em `handleSave()`:
    - Se `res === null` → exibir `toast.error('Erro na API')`.
    - Se `res.error` existir (mensagem do backend) → exibir `toast.error(res.error)`.
    - Em sucesso → `toast.success(...)` e atualizar UI.

**De/Para: mapa rápido de ações (Front → dataService → Backend → Banco)**

- Login
  - Ação no Frontend (Componente): `Login.tsx` → função `handleLogin(email, senha)`
  - Função do DataService: `apiRequest('/api/auth/login', 'POST', { email, senha })` via `dataService`
  - Endpoint do Backend (Arquivo): `/api/auth/login` (`api/auth/login.ts`)
  - O que acontece no Banco?: busca usuário por `email`, compara `senha_hash` com bcrypt; não altera dados (somente leitura)

- Auditoria (Aprovar)
  - Ação no Frontend: `Auditoria.tsx` → `decidir(id, 'aprovado', pontos)`
  - DataService: `processarAuditoria(id, 'aprovado', pontos)`
  - Backend: `/api/admin-api?type=auditoria` (POST) — atualiza `descartes` (`pontos_ganhos`, `status`) e
    incrementa `usuarios.saldo_pontos`; insere `transacoes` (registrando crédito de pontos)
  - Banco: UPDATE em `descartes`, UPDATE `usuarios.saldo_pontos`, INSERT em `transacoes`

- Scan / Enviar Foto (Registrar Descarte)
  - Ação no Frontend: `Scanner.tsx` / componente de camera → `onCapture(imageBase64)` chama `registrarDescarte()`
  - DataService: `registrarDescarte(tipo, multiplier, imageBase64)` → POST `/api/descarte`
  - Backend: `/api/descarte` processa imageBase64, faz upload para Vercel Blob e insere registro em `descartes` com `status='pendente'`.
  - Banco: INSERT em `descartes` (pontos_ganhos NULL, pontos_estimados calculados)

- Wallet (Ver Saldo / Perfil)
  - Ação no Frontend: `Wallet.tsx` / `Profile` chama `getCurrentUserProfile()`
  - DataService: `apiRequest('/api/me')`
  - Backend: `/api/me` (`api/me.ts`) — verifica token e SELECT do usuário, conta descartes via subquery
  - Banco: SELECT em `usuarios` e COUNT em `descartes` (read-only)

---

Corrigindo os pontos levantados: com essas adições o `docs/FRONTEND.md` agora conecta explicitamente o frontend ao `dataService.ts` e ao backend, explica o fluxo de login/JWT, separa claramente `Reports` do fluxo de upload de imagens e documenta como o frontend deve mapear erros HTTP para feedbacks (toasts).

Se quiser, eu: (escolha)
- adiciono exemplos JSON de request/response para cada linha da tabela De/Para;
- extraio snippets do `dataService.ts` e colo o trecho que injeta o token para referência direta;
- gero um pequeno diagrama (PlantUML) que mostra a sequência Login → DataService → Backend → DB.


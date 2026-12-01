# ♻️ Recife Sustentável

Aplicativo web (mobile-first) que incentiva o descarte correto de resíduos: o cidadão lê o QR Code de uma lixeira, fotografa o descarte e ganha pontos após a auditoria de um administrador. Os pontos podem ser trocados por recompensas.

> Projeto acadêmico, sem vínculo com a Prefeitura do Recife ou com empresas reais.

| Login | Início | Recompensas |
|---|---|---|
| ![Login](docs/screenshots/app-login.jpg) | ![Início](docs/screenshots/app-inicio.jpg) | ![Recompensas](docs/screenshots/app-recompensas.jpg) |

## ✨ Funcionalidades

**App do cidadão**
- Cadastro e login (JWT), com sessão mantida ao recarregar.
- **Scanner de QR Code** da lixeira + foto do descarte (upload para o Vercel Blob).
- Mapa dos pontos de coleta (Leaflet + OpenStreetMap).
- Saldo de pontos, extrato (carteira), histórico de descartes, penalidades e meta semanal (3 dias por semana).
- Troca de pontos por recompensas.

**Painel administrativo**
- Dashboard com indicadores e gráficos.
- **Auditoria** dos descartes com foto: aprovar (definindo os pontos) ou rejeitar.
- Gestão de lixeiras, usuários, recompensas e penalidades; relatórios por período.

![Auditoria](docs/screenshots/admin-auditoria.jpg)

## 🛠️ Tecnologias

| Camada | Stack |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Leaflet, html5-qrcode, Recharts, Motion |
| Backend | Funções serverless da Vercel (TypeScript), JWT, bcrypt |
| Banco | PostgreSQL (Neon) — 7 tabelas |
| Arquivos | Vercel Blob (fotos dos descartes) |

## 🔐 Regras de negócio e segurança

- Rotas administrativas exigem token **e** `is_admin = true` no banco.
- O custo das recompensas é lido do banco (o cliente envia só o ID) e o débito é atômico (`UPDATE ... WHERE saldo >= custo`), evitando fraude e saldo negativo.
- Pontos de descarte só entram após auditoria; a estimativa enviada pelo app é limitada no servidor.
- Senhas com hash bcrypt; credenciais apenas em variáveis de ambiente (`.env.local`, fora do Git).

## 📂 Estrutura

```
├── api/                 # funções serverless (uma por arquivo)
│   ├── auth/            # login e cadastro
│   ├── admin-api.ts     # rotas do painel (?type=dashboard|users|bins|rewards|penalties|auditoria|reports)
│   ├── user-api.ts      # dados do cidadão (lixeiras, recompensas, histórico, extrato, penalidades)
│   ├── descarte.ts      # envio de descarte com foto
│   ├── recompensa.ts    # resgate de recompensa
│   └── me.ts, db.ts, auth.ts
├── database/
│   ├── schema.sql       # tabelas e índices
│   └── seed_demo.sql    # dados de demonstração (opcional)
├── src/
│   ├── components/mobile/   # telas do app
│   ├── components/admin/    # telas do painel
│   └── services/dataService.ts  # chamadas à API
├── docs/                # documentação técnica, QR Codes de teste e prints
└── scripts/             # testes de conexão com o banco e da API
```

## 🚀 Como rodar localmente

**Pré-requisitos:** Node.js 18+, um banco PostgreSQL (ex.: [Neon](https://neon.tech), gratuito) e a [Vercel CLI](https://vercel.com/docs/cli) para rodar as funções da pasta `api/`.

1. **Banco** — rode no seu banco (ou cole no SQL Editor do Neon):
   ```bash
   psql "$DATABASE_URL" -f database/schema.sql
   psql "$DATABASE_URL" -f database/seed_demo.sql   # opcional
   ```
2. **Variáveis** — copie `.env.example` para `.env.local` e preencha `DATABASE_URL`, `JWT_SECRET` e `BLOB_READ_WRITE_TOKEN`.
3. **Rodar** frontend + API juntos:
   ```bash
   npm install
   vercel dev
   ```
   Acesse `http://localhost:3000`. Para testar a conexão com o banco: `npm run test:db`.

Os QR Codes de exemplo das lixeiras estão em [`docs/qr-codes-teste`](docs/qr-codes-teste).

### 👤 Usuários de demonstração

Criados pelo `seed_demo.sql` — senha de ambos: `senha123`

| E-mail | Perfil |
|---|---|
| `cidadao@recife.demo` | Cidadão (app) |
| `admin@recife.demo` | Administrador (painel) |

> 🔒 **Modo demonstração:** as contas de demo podem navegar e cadastrar, mas não conseguem excluir registros nem alterar usuários/senhas — assim a demo pública não pode ser apagada.

## ☁️ Deploy

Projeto pronto para a Vercel (`vercel.json`): o frontend é gerado em `dist/` e cada arquivo de `api/` vira uma função. Configure `DATABASE_URL`, `JWT_SECRET` e `BLOB_READ_WRITE_TOKEN` nas variáveis de ambiente do projeto.

## 📚 Documentação

- [Backend (rotas e payloads)](docs/BACKEND.md)
- [Frontend (telas e fluxo de dados)](docs/FRONTEND.md)
- [Banco de dados](docs/BANCO_DE_DADOS.md)
- [Deploy](docs/DEPLOY_CHECKLIST.md) · [Testes](docs/TESTING_GUIDE.md) · [Problemas comuns](docs/TROUBLESHOOTING.md)

## 👤 Autor

Desenvolvido por [KerllonVt](https://github.com/KerllonVt) — projeto acadêmico de Análise e Desenvolvimento de Sistemas.

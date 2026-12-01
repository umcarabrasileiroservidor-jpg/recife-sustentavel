-- ============================================
-- 1. EXTENSÕES
-- ============================================
-- Extensão: pgcrypto
-- Descrição: Fornece funções criptográficas úteis, incluindo gen_random_uuid(),
-- que é usada para gerar UUIDs seguros para chaves primárias nas tabelas abaixo.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ==================================================================================
-- Observações de design (visão geral)
-- - Chaves primárias: UUIDs são gerados via `gen_random_uuid()` (pgcrypto). Isso facilita
--   distribuição e uso em ambientes serverless/edge sem coordenação central.
-- - Transações/consistência: Operações que alteram saldo de usuários usam transações
--   (por exemplo, em `/api/recompensa`) para garantir atomicidade entre UPDATE e INSERT
--   em `transacoes`.
-- - Armazenamento de imagens: uploads são armazenados externamente (Vercel Blob) e a URL
--   é persistida em `descartes.url_foto`.
-- - Índices: considere índices em `usuarios(email)`, `descartes(usuario_id, criado_em)` e
--   `pontos_coleta(status)` para performance em consultas comuns.
-- ==================================================================================

-- ============================================
-- 2. TABELA DE USUÁRIOS
-- ============================================
-- Tabela: usuarios
-- Descrição: Armazena os dados dos usuários da aplicação, incluindo identificação,
-- credenciais (hash da senha), contato, saldo de pontos e flags administrativas.
-- Campos principais: id (uuid), nome, email (único), senha_hash, saldo_pontos, is_admin.
CREATE TABLE IF NOT EXISTS usuarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  email text NOT NULL UNIQUE,
  senha_hash text NOT NULL,
  cpf text,
  telefone text,
  saldo_pontos integer DEFAULT 0,
  nivel_usuario text DEFAULT 'Iniciante',
  status_conta text DEFAULT 'ativo',
  is_admin boolean DEFAULT false,
  criado_em timestamptz DEFAULT now(),
  atualizado_em timestamptz DEFAULT now()
);

-- TRIGGER de atualização
CREATE OR REPLACE FUNCTION atualiza_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_atualiza_usuarios
BEFORE UPDATE ON usuarios
FOR EACH ROW EXECUTE PROCEDURE atualiza_timestamp();

-- Nota: manter `atualizado_em` atualizado via trigger ajuda auditoria e sincronização
-- com caches no frontend (ex.: forçar refresh quando `atualizado_em` muda).

-- ============================================
-- 3. PONTOS DE COLETA
-- ============================================
-- Tabela: pontos_coleta
-- Descrição: Registra pontos de coleta públicos/privados usados pelo mapa do app.
-- Contém localização (latitude/longitude), tipos aceitos (array), status e capacidade.
CREATE TABLE IF NOT EXISTS pontos_coleta (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_local text NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  tipos_aceitos text[],
  status text DEFAULT 'ativa',
  capacidade_total integer DEFAULT 100,
  criado_em timestamptz DEFAULT now()
);

-- Dica de uso: `tipos_aceitos` é um array de textos; ao consultar por tipo use `ANY`/`= ANY`.
-- Ex: SELECT * FROM pontos_coleta WHERE 'Plástico' = ANY(tipos_aceitos);

-- ============================================
-- 4. TABELA DE DESCARTES (SCANNER)
-- ============================================
-- Tabela: descartes
-- Descrição: Registra cada envio de descarte feito pelo scanner/mobile.
-- Contém referência ao usuário, ponto de coleta (opcional), tipo de resíduo,
-- estimativa/pontos ganhos, URL da foto, status de auditoria e timestamps.
CREATE TABLE IF NOT EXISTS descartes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  ponto_coleta_id uuid REFERENCES pontos_coleta(id) ON DELETE SET NULL,
  tipo_residuo text NOT NULL,
  multiplicador_volume decimal(3,2) DEFAULT 1.0,
  pontos_ganhos integer,
  pontos_estimados integer DEFAULT 0,
  status text DEFAULT 'pendente',
  url_foto text,
  validado_ia boolean DEFAULT false,
  data_analise timestamptz,
  criado_em timestamptz DEFAULT now()
);

-- Observações:
-- - `pontos_ganhos` é NULL até a auditoria (humana/IA) confirmar o descarte;
--   quando aprovado, o handler de auditoria atualiza `pontos_ganhos` e `status`.
-- - `ponto_coleta_id` é opcional (SET NULL) para permitir descartes sem associação a um bin.

-- ============================================
-- 5. TABELA DE TRANSAÇÕES (EXTRATO)
-- ============================================
-- Tabela: transacoes
-- Descrição: Histórico financeiro/contábil de movimentos de pontos por usuário.
-- Registra ganhos, resgates e penalidades com valor, descrição e timestamp.
CREATE TABLE IF NOT EXISTS transacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('ganho', 'resgate', 'penalidade')),
  descricao text,
  valor integer NOT NULL,
  criado_em timestamptz DEFAULT now()
);

-- Boas práticas: sempre inserir um registro em `transacoes` para cada alteração de
-- `saldo_pontos` (ganho ou resgate). Isso fornece trilha auditável.

-- ============================================
-- 6. TABELA DE RECOMPENSAS
-- ============================================
-- Tabela: recompensas
-- Descrição: Catálogo de recompensas disponíveis para resgate por usuários.
-- Contém título, descrição, custo em pontos, parceiro, flag de ativo e validade.
CREATE TABLE IF NOT EXISTS recompensas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  descricao text,
  custo_pontos integer NOT NULL,
  parceiro text,
  imagem_url text,
  ativo boolean DEFAULT true,
  tipo text DEFAULT 'voucher',
  validade date,
  criado_em timestamptz DEFAULT now(),
  atualizado_em timestamptz DEFAULT now()
);

CREATE TRIGGER trigger_atualiza_recompensas
BEFORE UPDATE ON recompensas
FOR EACH ROW EXECUTE PROCEDURE atualiza_timestamp();

-- Nota: `validadade` pode ser usada para filtrar recompensas ativas no frontend.

-- ============================================
-- 7. METAS SEMANAIS
-- ============================================
-- Tabela: metas_semanais
-- Descrição: Armazena metas semanais vinculadas a um usuário (controle de progresso).
-- Guarda semana de início, dias concluídos, último descarte e flag meta_atingida.
CREATE TABLE IF NOT EXISTS metas_semanais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid REFERENCES usuarios(id) ON DELETE CASCADE,
  semana_inicio date NOT NULL,
  dias_concluidos integer DEFAULT 0,
  ultimo_descarte date,
  meta_atingida boolean DEFAULT false,
  criado_em timestamptz DEFAULT now(),
  UNIQUE(usuario_id, semana_inicio)
);

-- Uso: a combinação (usuario_id, semana_inicio) garante uma meta por semana por usuário.

-- ============================================
-- 8. PENALIDADES
-- ============================================
-- Tabela: penalidades
-- Descrição: Registra advertências/suspensões aplicadas a usuários com motivo,
-- duração, status e timestamps para aplicação/expiração da penalidade.
CREATE TABLE IF NOT EXISTS penalidades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo text NOT NULL,
  motivo text,
  duracao_dias integer DEFAULT 0,
  status text DEFAULT 'ativa',
  data_aplicacao timestamptz DEFAULT now(),
  data_expiracao timestamptz
);

-- Sugestão operacional: ao aplicar uma penalidade, insira também em `transacoes` um
-- registro com tipo 'penalidade' para justificar débito de pontos, se aplicável.

-- ============================================
-- 9. DADOS INICIAIS
-- ============================================

-- Pontos de coleta
INSERT INTO pontos_coleta (nome_local, latitude, longitude, tipos_aceitos) VALUES
('Praça do Derby', -8.0522, -34.8956, ARRAY['Plástico','Papel','Metal','Vidro']),
('Shopping Recife', -8.1194, -34.9050, ARRAY['Eletrônico','Pilhas','Baterias']),
('Parque da Jaqueira', -8.0389, -34.8989, ARRAY['Orgânico','Plástico','Metal']),
('Boa Viagem (Posto 7)', -8.1277, -34.8948, ARRAY['Plástico','Metal','Vidro']),
('Casa Forte', -8.0265, -34.9264, ARRAY['Orgânico','Seco']);

-- Recompensas
INSERT INTO recompensas (titulo, descricao, custo_pontos, parceiro) VALUES
('Vale Cinema', 'Ingresso grátis em salas 2D', 500, 'Cinépolis'),
('Desconto VEM', 'Crédito de R$ 10 no cartão VEM', 300, 'Grande Recife'),
('Vale Shopping', 'R$ 50 off em lojas parceiras', 500, 'Shopping Recife'),
('Desconto iFood', 'R$ 20 off em pedidos acima de R$ 40', 200, 'iFood');

-- Torna você Admin (opcional)
UPDATE usuarios SET is_admin = true WHERE email = 'seu-email@exemplo.com';

-- ================================================================================
-- Exemplos úteis de queries (para desenvolvedores/testes)
-- 1) Contar descartes por usuário:
--    SELECT usuario_id, COUNT(*) as total FROM descartes GROUP BY usuario_id;
--
-- 2) Consultar saldo e último descarte de um usuário:
--    SELECT u.id, u.nome, u.saldo_pontos, d.criado_em as ultimo_descarte
--    FROM usuarios u
--    LEFT JOIN LATERAL (
--      SELECT criado_em FROM descartes WHERE usuario_id = u.id ORDER BY criado_em DESC LIMIT 1
--    ) d ON true
--    WHERE u.email = 'user@example.com';
--
-- 3) Inserir transação de ganho (exemplo):
--    INSERT INTO transacoes (usuario_id, tipo, descricao, valor) VALUES ('<uuid>','ganho','Descarte aprovado',50);
--
-- 4) Criar índice recomendado (execute no DB para performance):
--    CREATE INDEX IF NOT EXISTS idx_descartes_usuario_criado ON descartes (usuario_id, criado_em DESC);
--    CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios (email);
--    CREATE INDEX IF NOT EXISTS idx_pontoscoleta_status ON pontos_coleta (status);
--
-- ================================================================================

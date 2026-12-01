-- ============================================================
-- DADOS DE DEMONSTRAÇÃO (opcional) — rode depois do schema.sql
-- Pode ser executado mais de uma vez sem duplicar dados.
-- Logins (senha de ambos: senha123):
--   cidadao@recife.demo -> usuário do app
--   admin@recife.demo   -> administrador (painel de gestão)
-- Troque as senhas antes de usar em produção.
-- ============================================================

-- Pontos de coleta (lixeiras)
INSERT INTO pontos_coleta (nome_local, latitude, longitude, tipos_aceitos)
SELECT v.nome, v.lat, v.lng, v.tipos FROM (VALUES
  ('Praça do Derby', -8.0522, -34.8956, ARRAY['Plástico','Papel','Metal','Vidro']),
  ('Shopping Recife', -8.1194, -34.9050, ARRAY['Eletrônico','Pilhas','Baterias']),
  ('Parque da Jaqueira', -8.0389, -34.8989, ARRAY['Orgânico','Plástico','Metal']),
  ('Boa Viagem (Posto 7)', -8.1277, -34.8948, ARRAY['Plástico','Metal','Vidro']),
  ('Casa Forte', -8.0265, -34.9264, ARRAY['Orgânico','Seco'])
) v(nome, lat, lng, tipos)
WHERE NOT EXISTS (SELECT 1 FROM pontos_coleta p WHERE p.nome_local = v.nome);

-- Recompensas
INSERT INTO recompensas (titulo, descricao, custo_pontos, parceiro)
SELECT v.titulo, v.descricao, v.custo, v.parceiro FROM (VALUES
  ('Vale Cinema', 'Ingresso grátis em salas 2D', 500, 'Cinema parceiro'),
  ('Desconto no transporte', 'Crédito de R$ 10 no cartão de transporte', 300, 'Transporte público'),
  ('Vale Shopping', 'R$ 50 off em lojas parceiras', 500, 'Shopping parceiro'),
  ('Desconto em delivery', 'R$ 20 off em pedidos acima de R$ 40', 200, 'Delivery parceiro')
) v(titulo, descricao, custo, parceiro)
WHERE NOT EXISTS (SELECT 1 FROM recompensas r WHERE r.titulo = v.titulo);

-- Usuários de demonstração
INSERT INTO usuarios (nome, email, senha_hash, cpf, telefone, saldo_pontos, is_admin) VALUES
  ('Cidadã Demo', 'cidadao@recife.demo', '$2b$10$ZaTyOfRHvBPBwfujG/psxuoqT4GFKvb8LoK/XxxbLOQPy7ywgzYOC', '123.456.789-09', '(81) 99999-0001', 350, false),
  ('Administrador Demo', 'admin@recife.demo', '$2b$10$ZaTyOfRHvBPBwfujG/psxuoqT4GFKvb8LoK/XxxbLOQPy7ywgzYOC', NULL, NULL, 0, true)
ON CONFLICT (email) DO NOTHING;

-- Histórico inicial da usuária demo
INSERT INTO transacoes (usuario_id, tipo, descricao, valor)
SELECT u.id, v.tipo, v.descricao, v.valor
FROM (VALUES ('ganho', 'Descarte aprovado: plástico', 150), ('ganho', 'Descarte aprovado: vidro', 200)) v(tipo, descricao, valor)
CROSS JOIN (SELECT id FROM usuarios WHERE email = 'cidadao@recife.demo') u
WHERE NOT EXISTS (SELECT 1 FROM transacoes t WHERE t.usuario_id = u.id);

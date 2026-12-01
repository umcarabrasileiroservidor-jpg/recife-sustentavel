/**
 * ========================================
 * ROTA: user-api (endpoints públicos e privados)
 * ========================================
 * Descrição: Fornece endpoints públicos (lixeiras, recompensas) e privados
 * (transações, histórico, penalidades) que exigem autenticação via token.
 */

import pool from './db';
import { autenticar } from './auth';

export default async function handler(req: any, res: any) {
  // ========== SEÇÃO: CORS ==========
  // Permite chamadas GET e OPTIONS com header Authorization quando necessário.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const { type } = req.query;

  try {
    // ========== SEÇÃO: LIXEIRAS (PÚBLICO) ==========
    // Retorna pontos_coleta ativos com coordenadas para uso em mapas no cliente.
    if (type === 'lixeiras') {
      const { rows } = await pool.query("SELECT * FROM pontos_coleta WHERE status = 'ativa'");
      const bins = rows.map((b: any) => ({
        id: b.id, location: b.nome_local, types: b.tipos_aceitos || ['Geral'],
        lat: b.latitude, lng: b.longitude, status: b.status
      }));
      return res.status(200).json(bins);
    }

    // ========== SEÇÃO: RECOMPENSAS (PÚBLICO) ==========
    // Lista recompensas ativas disponíveis para resgate no app.
    if (type === 'recompensas') {
      const { rows } = await pool.query("SELECT * FROM recompensas WHERE ativo = true");
      const rewards = rows.map((r: any) => ({
        id: r.id, title: r.titulo, description: r.descricao, value: r.custo_pontos,
        partner: r.parceiro, type: 'voucher'
      }));
      return res.status(200).json(rewards);
    }

    // ========== SEÇÃO: AUTENTICAÇÃO (PARA ENDPOINTS PRIVADOS) ==========
    // Os endpoints a seguir exigem um token válido; retorna 401 caso ausente/inválido.
    const usuario = autenticar(req);
    if (!usuario) return res.status(401).json({ error: 'Não autorizado' });

    // ========== SEÇÃO: TRANSAÇÕES ==========
    // Retorna histórico de transações do usuário ordenado por data.
    if (type === 'transacoes') {
      const { rows } = await pool.query("SELECT * FROM transacoes WHERE usuario_id = $1 ORDER BY criado_em DESC", [usuario.userId]);
      return res.status(200).json(rows);
    }

    // ========== SEÇÃO: HISTÓRICO ==========
    // Retorna descartes do usuário com nome da lixeira via LEFT JOIN.
    if (type === 'historico') {
      const { rows } = await pool.query(`
        SELECT d.*, p.nome_local FROM descartes d
        LEFT JOIN pontos_coleta p ON d.ponto_coleta_id = p.id
        WHERE d.usuario_id = $1 ORDER BY d.criado_em DESC
      `, [usuario.userId]);
      return res.status(200).json(rows);
    }

    // ========== SEÇÃO: PENALIDADES ==========
    // Retorna penalidades aplicadas ao usuário (se houver).
    if (type === 'penalidades') {
      const { rows } = await pool.query("SELECT * FROM penalidades WHERE usuario_id = $1 ORDER BY data_aplicacao DESC", [usuario.userId]);
      return res.status(200).json(rows);
    }

    return res.status(404).json({ error: 'Tipo inválido' });

  } catch (error: any) {
    // ========== SEÇÃO: ERRO ==========
    // Erro genérico, retorna 500 com mensagem do DB/execução.
    return res.status(500).json({ error: error.message });
  }
}
/**
 * ========================================
 * ROTA: /api/recompensa
 * ========================================
 * Descrição: Endpoint para resgatar recompensas. Verifica saldo do usuário,
 * realiza débito e registra transação dentro de uma transação atômica (BEGIN/COMMIT).
 */

import pool from './db'; // Importa a conexão que você já tem
import { autenticar } from './auth'; // Reaproveita sua autenticação

export default async function handler(req: any, res: any) {
  // ========== SEÇÃO: CORS ==========
  // Configura CORS padrão e permite métodos que o endpoint usa.
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });

  try {
    // ========== SEÇÃO: AUTENTICAÇÃO ==========
    // Verifica token e autoriza o usuário a realizar resgate.
    const usuario = autenticar(req);
    if (!usuario) {
      return res.status(401).json({ error: 'Não autorizado' });
    }

    // ========== SEÇÃO: VALIDAÇÃO DO BODY ==========
    // Recebe apenas o ID da recompensa. O custo é lido do banco — nunca confiar no valor enviado pelo cliente.
    const { recompensaId } = req.body || {};
    if (!recompensaId) {
      return res.status(400).json({ error: 'Recompensa não informada' });
    }
    const recompensa = await pool.query(
      'SELECT titulo, custo_pontos FROM recompensas WHERE id = $1 AND ativo = true',
      [recompensaId]
    );
    if (recompensa.rows.length === 0) {
      return res.status(404).json({ error: 'Recompensa não encontrada' });
    }
    const { titulo, custo_pontos: cost } = recompensa.rows[0];

    // ========== SEÇÃO: TRANSACAO ATÔMICA ==========
    // Debita somente se houver saldo (checagem e débito no mesmo UPDATE) e registra no histórico.
    const client = await (pool as any).connect();
    try {
      await client.query('BEGIN');

      const debito = await client.query(
        'UPDATE usuarios SET saldo_pontos = saldo_pontos - $1 WHERE id = $2 AND saldo_pontos >= $1 RETURNING saldo_pontos',
        [cost, usuario.userId]
      );
      if (debito.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Saldo insuficiente' });
      }

      await client.query(
        `INSERT INTO transacoes (usuario_id, tipo, descricao, valor, criado_em)
         VALUES ($1, 'resgate', $2, $3, NOW())`,
        [usuario.userId, `Resgate: ${titulo}`, -cost]
      );

      await client.query('COMMIT');

      return res.status(200).json({ success: true, novoSaldo: debito.rows[0].saldo_pontos });
    } catch (err) {
      await client.query('ROLLBACK'); // Desfaz se der erro
      throw err;
    } finally {
      client.release();
    }

  } catch (error: any) {
    // ========== SEÇÃO: ERRO ==========
    // Loga o erro e retorna 500 com mensagem apropriada.
    console.error('recompensa error', error);
    return res.status(500).json({ error: error.message || 'Erro ao processar resgate' });
  }
}

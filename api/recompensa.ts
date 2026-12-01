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
    // Recebe { cost, title } do corpo da requisição para processar o resgate.
    const { cost, title } = req.body; // Recebe o custo e o nome do prêmio

    // ========== SEÇÃO: VERIFICA SALDO ==========
    // Consulta saldo atual do usuário e retorna 400 se insuficiente.
    const { rows } = await pool.query('SELECT saldo_pontos FROM usuarios WHERE id = $1', [usuario.userId]);
    const userDb = rows[0];

    if (!userDb || userDb.saldo_pontos < cost) {
      return res.status(400).json({ error: 'Saldo insuficiente' });
    }

    // ========== SEÇÃO: TRANSACAO ATÔMICA ==========
    // Inicia transação, debita saldo e registra transação no histórico; rollback em erro.
    const client = await (pool as any).connect();
    try {
      await client.query('BEGIN');

      // Debita
      await client.query('UPDATE usuarios SET saldo_pontos = saldo_pontos - $1 WHERE id = $2', [cost, usuario.userId]);

      // Registra no histórico
      await client.query(
        `INSERT INTO transacoes (usuario_id, tipo, descricao, valor, criado_em) 
         VALUES ($1, 'resgate', $2, $3, NOW())`,
        [usuario.userId, `Resgate: ${title}`, -cost]
      );

      await client.query('COMMIT');

      return res.status(200).json({ success: true, novoSaldo: userDb.saldo_pontos - cost });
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

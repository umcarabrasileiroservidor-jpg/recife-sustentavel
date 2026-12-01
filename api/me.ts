/**
 * ========================================
 * ROTA: /api/me
 * ========================================
 * Descrição: Retorna o perfil do usuário autenticado incluindo contagem de descartes.
 * Extrai token do header, valida e executa uma query que traz campos principais do usuário.
 */

import pool from './db';
import { verificarToken, extrairTokenDoHeader } from './auth';

export default async function handler(req: any, res: any) {
  // ========== SEÇÃO: CORS e MÉTODOS ==========
  // Cabeçalhos de segurança e permite apenas GET/OPTIONS para este recurso.
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    // ========== SEÇÃO: EXTRAÇÃO E VALIDAÇÃO DO TOKEN ==========
    const authHeader = req.headers?.authorization || '';
    const token = extrairTokenDoHeader(authHeader);
    
    if (!token) return res.status(401).json({ error: 'Token ausente' });

    const payload = verificarToken(token);
    if (!payload) return res.status(401).json({ error: 'Token inválido' });

    // ========== SEÇÃO: QUERY DO PERFIL ==========
    // Busca dados principais do usuário e conta descartes via subquery (mais eficiente).
    const result = await pool.query(`
      SELECT 
        u.id, 
        u.nome, 
        u.email, 
        u.cpf, 
        u.telefone, 
        u.saldo_pontos, 
        u.nivel_usuario, 
        u.is_admin,
        (SELECT COUNT(*)::int FROM descartes WHERE usuario_id = u.id) as total_descartes
      FROM usuarios u
      WHERE u.id = $1
    `, [payload.userId]);
    
    const user = result.rows[0];

    if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });

    return res.status(200).json({ user });

  } catch (err) {
    // ========== SEÇÃO: ERRO ==========
    // Loga e retorna 500 para problemas internos ao buscar perfil.
    console.error('Erro em /api/me:', err);
    return res.status(500).json({ error: 'Erro interno ao obter perfil' });
  }
}
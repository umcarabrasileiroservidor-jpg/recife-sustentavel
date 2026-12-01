/**
 * ========================================
 * TELA/ROTA: /api/auth/login
 * ========================================
 * Descrição: Endpoint POST para autenticação de usuário. Recebe email/senha,
 * valida credenciais comparando hash bcrypt e retorna um JWT + dados do usuário.
 */

import pool from '../db'; 
import { compararSenha, gerarToken } from '../auth'; 

export default async function handler(req: any, res: any) {
  // ========== SEÇÃO: CORS e Métodos ==========
  // Define cabeçalhos CORS padrão e permite apenas POST para este endpoint.
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  // ========== SEÇÃO: Parsing e Validação do Body ==========
  // Aceita body JSON ou string JSON. Valida presença de email e senha.
  let requestBody = req.body;
  if (typeof requestBody === 'string') {
    try { requestBody = JSON.parse(requestBody); } catch (e) { return res.status(400).json({ error: 'Body JSON inválido' }); }
  }
  const { email, senha } = requestBody || {};
  if (!email || !senha) return res.status(400).json({ error: 'email e senha são obrigatórios' });

  try {
    // ========== SEÇÃO: Busca de Usuário e Verificação ==========
    // Consulta usuário por email, valida existência e compara hash com bcrypt.
    const result = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
    const userDb = result.rows[0];
    
    if (!userDb) return res.status(401).json({ error: 'Credenciais inválidas' });

    const ok = await compararSenha(senha, userDb.senha_hash);
    if (!ok) return res.status(401).json({ error: 'Credenciais inválidas' });

    // ========== SEÇÃO: Geração DO TOKEN E RETORNO ==========
    // Gera JWT e retorna objeto compatível com frontend (token + usuario).
    const token = gerarToken(userDb.id, userDb.email);
    delete userDb.senha_hash;

    return res.status(200).json({ 
      success: true, 
      token, 
      usuario: {
        id: userDb.id,
        nome: userDb.nome,
        email: userDb.email,
        cpf: userDb.cpf,
        telefone: userDb.telefone,
        saldo_pontos: userDb.saldo_pontos,
        nivel_usuario: userDb.nivel_usuario,
        is_admin: userDb.is_admin
      }
    });
  } catch (err) {
    console.error('login error', err);
    return res.status(500).json({ error: 'Erro interno ao autenticar' });
  }
}
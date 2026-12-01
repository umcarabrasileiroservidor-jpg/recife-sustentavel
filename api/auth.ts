/**
 * ========================================
 * MÓDULO: auth (Helpers de Autenticação)
 * ========================================
 * Descrição: Utilitários para criação e verificação de JWT, hashing de senhas
 * com bcrypt e extração de token do header. Usado por endpoints para validar
 * requisições autenticadas e assinar tokens no registro/login.
 */

import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';
import type { SignOptions } from 'jsonwebtoken';

// ========== SEÇÃO: Leitura segura da chave JWT ==========
// Função auxiliar que obtém `JWT_SECRET` da env e lança erro se ausente.
function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("❌ ERRO CRÍTICO: JWT_SECRET não encontrado nas variáveis de ambiente!");
    throw new Error('JWT_SECRET_MISSING');
  }
  return secret;
}

// ========== SEÇÃO: Tipagem do Payload ==========
// Interface simples que representa o payload usado no JWT (userId + email).
export interface TokenPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

// ========== SEÇÃO: Geração de Token ==========
// FUNÇÃO: gerarToken - Cria um JWT assinado com expiresIn (padrão 7d).
export function gerarToken(userId: string, email: string, expiresIn: string | number = '7d'): string {
  const secret = getSecret(); // Verifica só na hora de usar
  const options: SignOptions = { expiresIn: expiresIn as any };
  return jwt.sign({ userId, email }, secret, options);
}

// ========== SEÇÃO: Verificação de Token ==========
// FUNÇÃO: verificarToken - Decodifica e valida um JWT, retorna payload ou null.
export function verificarToken(token: string): TokenPayload | null {
  try {
    const secret = getSecret(); // Verifica só na hora de usar
    const decoded = jwt.verify(token, secret) as TokenPayload;
    return decoded;
  } catch (error) {
    return null;
  }
}

// ========== SEÇÃO: Extração do Header ==========
// FUNÇÃO: extrairTokenDoHeader - Recebe header "Bearer <token>" e retorna token.
export function extrairTokenDoHeader(authHeader?: string): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7);
}

// ========== SEÇÃO: Hashing de Senha ==========
// FUNÇÃO: hashSenha - Retorna hash bcrypt (salt rounds = 10) para persistência.
export async function hashSenha(senha: string): Promise<string> {
  return bcryptjs.hash(senha, 10);
}

// ========== SEÇÃO: Comparação de Senha ==========
// FUNÇÃO: compararSenha - Compara senha limpa com hash armazenado.
export async function compararSenha(senha: string, hash: string): Promise<boolean> {
  return bcryptjs.compare(senha, hash);
}

// ========== SEÇÃO: Autenticação rápida em handlers ==========
// FUNÇÃO: autenticar - Extrai token do header e retorna payload ou null.
export function autenticar(req: any): TokenPayload | null {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  const token = extrairTokenDoHeader(authHeader);

  if (!token) return null;

  return verificarToken(token);
}
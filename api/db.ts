/**
 * ========================================
 * MÓDULO: db (Conexão com o Banco)
 * ========================================
 * Descrição: Inicializa e exporta um `Pool` do Neon para acesso ao PostgreSQL.
 * Lê `DATABASE_URL` das variáveis de ambiente e carrega `.env.local` em dev.
 * Usa SSL para conexões seguras em ambiente de produção.
 */

import { Pool } from '@neondatabase/serverless';
import dotenv from 'dotenv';
import path from 'path';

// ========== SEÇÃO: Carregamento de variáveis de ambiente ==========
// Força leitura de `.env.local` em desenvolvimento; não falha em produção.
try {
  dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
} catch (e) {
  console.log("Aviso: Não foi possível carregar .env.local (normal em produção)");
}

// ========== SEÇÃO: Inicialização do Pool ==========
// Cria um Pool usando `DATABASE_URL`. Se não existir, loga erro crítico.
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("❌ ERRO FATAL: DATABASE_URL não encontrada!");
}

const pool = new Pool({ 
  connectionString,
  ssl: true 
});

export default pool;
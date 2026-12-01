/**
 * ========================================
 * ROTA: /api/descarte
 * ========================================
 * Descrição: Recebe foto (base64) de descarte, faz upload para Blob, calcula
 * pontos estimados e persiste registro no banco com status 'pendente' para auditoria.
 */

import pool from './db';
import { autenticar } from './auth';
import { put } from '@vercel/blob'; // Importa o SDK oficial

export default async function handler(req: any, res: any) {
  // ========== SEÇÃO: CORS e MÉTODOS ==========
  // Permite POST e responde OPTIONS para CORS. Autoriza header Authorization.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    // ========== SEÇÃO: Autenticação ==========
    // Verifica token via `autenticar`. Se inválido, retorna 401.
    const usuario = autenticar(req);
    if (!usuario) return res.status(401).json({ error: 'Login necessário' });

    // ========== SEÇÃO: Validação DO BODY ==========
    // Espera { tipo_residuo, imageBase64, multiplicador_volume }. Foto é obrigatória.
    const { tipo_residuo, imageBase64, multiplicador_volume } = req.body;
    if (!imageBase64) return res.status(400).json({ error: 'Foto obrigatória' });

    // ========== SEÇÃO: Preparar IMAGEM ==========
    // Remove cabeçalho base64 e converte em Buffer; cria filename único por usuário/timestamp.
    const base64Data = imageBase64.split(',')[1]; 
    const buffer = Buffer.from(base64Data, 'base64');
    const filename = `descarte_${usuario.userId}_${Date.now()}.jpg`;

    // ========== SEÇÃO: Upload (Vercel Blob) ==========
    // Usa `put` do SDK para enviar imagem e obter `url_foto` público.
    const blob = await put(filename, buffer, {
      access: 'public',
      token: process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_BLOB_TOKEN,
      contentType: 'image/jpeg', // Garante que o navegador abra como imagem
    });

    const url_foto = blob.url;
    console.log("✅ Upload concluído:", url_foto);

    // ========== SEÇÃO: Cálculo DE PONTOS ==========
    // Lógica de negócio simples: pontosEstimados = 20 * multiplicador_volume (default 1).
    // O multiplicador vem do cliente: limitado a 0.5–3 para evitar pontuações infladas.
    const multiplicador = Math.min(Math.max(Number(multiplicador_volume) || 1, 0.5), 3);
    const pontosEstimados = Math.round(20 * multiplicador);

    // ========== SEÇÃO: Persistência ==========
    // Insere registro na tabela `descartes` com status 'pendente' para auditoria humana/IA.
    await pool.query(
      `INSERT INTO descartes (usuario_id, tipo_residuo, pontos_estimados, pontos_ganhos, url_foto, status, criado_em)
       VALUES ($1, $2, $3, NULL, $4, 'pendente', NOW())`,
      [usuario.userId, tipo_residuo || 'geral', pontosEstimados, url_foto]
    );

    console.log("✅ Salvo no banco!");

    return res.status(200).json({ 
      success: true, 
      message: 'Enviado para análise!',
      status: 'pendente'
    });

  } catch (err: any) {
    // ========== SEÇÃO: Tratamento de Erro ==========
    // Loga erro no servidor e retorna 500 com mensagem para o cliente.
    console.error("🔥 Erro no Descarte:", err);
    return res.status(500).json({ error: err.message });
  }
}
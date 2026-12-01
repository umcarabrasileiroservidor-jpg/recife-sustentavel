import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Trash2, CheckCircle, XCircle, Calendar, Loader2 } from 'lucide-react';
import { getHistorico } from '../../services/dataService';

/**
 * ========================================
 * TELA: HISTORY (Histórico de Descartes)
 * ========================================
 * Descrição: Exibe lista de todos os descartes realizados pelo usuário com seus respectivos
 * detalhes: tipo de resíduo, data, status (validado ou não), pontos ganhos, e URL da foto.
 * Carrega dados do banco de dados e mostra em cards animados com timeline.
 * 
 * Funcionalidades principais:
 * - Listar todos os descartes históricos do usuário
 * - Mostrar status de validação IA (aprovado/recusado)
 * - Exibir pontos ganhos por descarte
 * - Mostrar data e tipo de resíduo
 * - Loading enquanto busca dados
 */

/**
 * COMPONENTE: History
 * Lista o histórico de descartes do usuário com status, pontos e data.
 * Carrega os dados via `getHistorico()` ao montar o componente e exibe
 * um indicador de loading enquanto aguarda a resposta.
 */
export function History() {
  const [disposals, setDisposals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  /**
   * EFEITO: Carregamento do Histórico
   * Executado ao montar o componente. Busca histórico de descartes do banco de dados
   * e armazena em estado. Desativa loading ao concluir.
   */
  useEffect(() => {
    getHistorico().then(data => {
      setDisposals(data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* ========== SEÇÃO: HEADER ========== */}
      {/* Renderiza cabeçalho com título "Meus Descartes" em fundo verde primário */}
      <div className="bg-primary text-primary-foreground p-6">
        <h2 className="mb-2 text-2xl font-bold">Meus Descartes</h2>
      </div>
      
      {/* ========== SEÇÃO: LISTA DE DESCARTES ========== */}
      {/* Renderiza lista de cards animados com histórico de descartes. Cada card exibe:
          - Ícone status (CheckCircle verde se validado, XCircle vermelho se não)
          - Tipo de resíduo
          - Pontos ganhos
          - Data e hora do descarte
          Se loading: mostra spinner. Se vazio: mostra mensagem "Sem histórico". */}
      <div className="p-6 space-y-4">
        {loading ? <Loader2 className="mx-auto animate-spin"/> : disposals.length === 0 ? <p className="text-center text-muted-foreground">Sem histórico.</p> : disposals.map((d, i) => (
          <motion.div key={d.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card>
              <CardContent className="p-4 flex gap-4">
                {/* ÍCONE STATUS - Verde (validado) ou Vermelho (não validado) */}
                <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${d.validado_ia ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                   {d.validado_ia ? <CheckCircle className="w-6 h-6"/> : <XCircle className="w-6 h-6"/>}
                </div>
                {/* INFORMAÇÕES - Tipo resíduo, pontos, data */}
                <div className="flex-1">
                  <div className="flex justify-between mb-2">
                    <span className="font-bold capitalize">{d.tipo_residuo}</span>
                    <Badge className={d.validado_ia ? "bg-primary" : "bg-destructive"}>+{d.pontos_ganhos}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3"/> {new Date(d.criado_em).toLocaleString('pt-BR')}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
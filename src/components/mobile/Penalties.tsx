import { useState, useEffect } from 'react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { getPenalidades } from '../../services/dataService';

/**
 * ========================================
 * TELA: PENALTIES (Penalidades e Advertências)
 * ========================================
 * Descrição: Exibe penalidades ativas do usuário por violação de regras (ex: descarte indevido).
 * Se não houver penalidades, mostra mensagem de "Situação Regular". Carrega dados do banco
 * e diferencia entre penalidades ativas e resolvidas/antigas.
 * 
 * Funcionalidades principais:
 * - Listar penalidades ativas (com destaque em vermelho)
 * - Mostrar penalidades resolvidas (opacidade reduzida)
 * - Exibir motivo e data de cada penalidade
 * - Mostrar status de regularidade quando sem penalidades ativas
 */

/**
 * COMPONENTE: Penalties
 * Exibe as penalidades do usuário (ativas e resolvidas). Carrega a lista via
 * `getPenalidades()` ao montar o componente e separa penalidades ativas para
 * exibir um cabeçalho de aviso quando necessário.
 */
export function Penalties() {
  const [penalties, setPenalties] = useState<any[]>([]);
  
  /**
   * EFEITO: Carregamento de Penalidades
   * Executado ao montar o componente. Busca lista de penalidades do banco de dados.
   */
  useEffect(() => { getPenalidades().then(setPenalties); }, []);
  const active = penalties.filter(p => p.status === 'ativa');

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* ========== SEÇÃO: HEADER COM STATUS DE PENALIDADES ========== */}
      {/* Se há penalidades ativas: header vermelho (destructive) com "Você possui penalidades ativas".
          Caso contrário: header verde com "Situação regular" */}
      <div className={`p-6 ${active.length ? 'bg-destructive text-white' : 'bg-primary text-white'}`}>
        <h2 className="mb-2 font-bold text-2xl">Penalidades</h2>
        <p>{active.length ? 'Você possui penalidades ativas' : 'Situação regular'}</p>
      </div>
      
      {/* ========== SEÇÃO: LISTA DE PENALIDADES OU MENSAGEM DE REGULARIDADE ========== */}
      {/* Se sem penalidades ativas: renderiza card verde com ícone CheckCircle e mensagem "Parabéns! Sua conta está regular".
          Renderiza todas as penalidades com:
          - Badge com tipo (ativa = vermelho, resolvida = outline)
          - Data de aplicação
          - Motivo da penalidade
          Penalidades resolvidas aparecem com opacidade 60%. */}
      <div className="p-6 space-y-4">
         {!active.length && (
             <Card className="border-primary bg-primary/5"><CardContent className="p-6 text-center"><CheckCircle className="w-16 h-16 text-primary mx-auto mb-4"/><h3>Parabéns!</h3><p>Sua conta está regular.</p></CardContent></Card>
         )}
         {penalties.map(p => (
             <Card key={p.id} className={p.status === 'ativa' ? 'border-destructive' : 'opacity-60'}>
                 <CardContent className="p-4">
                    <div className="flex justify-between mb-2"><Badge variant={p.status === 'ativa' ? 'destructive' : 'outline'}>{p.tipo}</Badge> <span className="text-xs text-muted-foreground">{new Date(p.data_aplicacao).toLocaleDateString()}</span></div>
                    <p>{p.motivo}</p>
                 </CardContent>
             </Card>
         ))}
      </div>
    </div>
  );
}
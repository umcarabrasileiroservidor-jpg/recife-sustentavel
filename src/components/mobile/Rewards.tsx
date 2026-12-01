import { useState, useEffect } from 'react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Gift, Ticket, Film, Bus, ShoppingBag, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { toast } from 'sonner';
import { useUser } from '../../contexts/UserContext';
import { resgatarRecompensa, getRecompensas } from '../../services/dataService';

/**
 * ========================================
 * TELA: REWARDS (Resgate de Recompensas)
 * ========================================
 * Descrição: A tela Rewards exibe uma lista de recompensas disponíveis que o usuário
 * pode resgatar usando seus pontos (Capivaras). Mostra saldo atual, custa de cada prêmio,
 * e permite confirmar resgate via modal de diálogo. Após resgate, atualiza saldo em tempo real.
 * 
 * Funcionalidades principais:
 * - Carregar lista de recompensas do banco de dados
 * - Exibir saldo de pontos disponível
 * - Validar se usuário tem saldo suficiente
 * - Resgatar recompensa (desconta pontos e registra transação)
 * - Atualizar saldo após resgate bem-sucedido
 */

export function Rewards() {
  const [rewards, setRewards] = useState<any[]>([]); // Lista dinâmica
  const [loading, setLoading] = useState(true);
  const [selectedReward, setSelectedReward] = useState<any>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);
  
  const { user, refreshUser } = useUser();
  const userBalance = user?.saldo_pontos || 0;

  /**
   * EFEITO: Carregamento de Recompensas
   * Executado ao montar o componente. Busca a lista de recompensas disponíveis
   * do banco de dados e armazena em estado. Desativa loading ao concluir.
   */
  useEffect(() => {
    getRecompensas().then(data => {
        setRewards(data);
        setLoading(false);
    });
  }, []);

  /**
   * FUNÇÃO: handleRedeem
   * Processa o resgate de uma recompensa: chama `resgatarRecompensa`, mostra
   * notificações e atualiza o saldo do usuário com `refreshUser()` em caso de sucesso.
   */

  /**
   * FUNÇÃO: handleRedeem
   * Processa o resgate de uma recompensa. Valida saldo, desconta pontos do banco,
   * registra transação, e atualiza saldo local. Mostra toast de sucesso ou erro.
   */
  const handleRedeem = async () => {
    if (selectedReward) {
      setIsRedeeming(true);
      const success = await resgatarRecompensa(selectedReward.value, selectedReward.title, selectedReward.id);
      if (success) {
        toast.success("Resgate realizado! 🎉");
        await refreshUser(); // Puxa saldo novo do banco
        setShowDialog(false);
      } else {
        toast.error("Saldo insuficiente.");
      }
      setIsRedeeming(false);
    }
  };

  /**
   * FUNÇÃO: getIcon
   * Retorna um ícone dinâmico baseado no nome da recompensa.
   * Ex: "Cinema" → ícone de filme, "Transporte" → ícone de ônibus.
   * Usado para visualização em cards de recompensas.
   */
  // Ícone dinâmico baseado no nome (hack visual simples)
  const getIcon = (title: string) => {
      const t = title.toLowerCase();
      if (t.includes('cinema')) return Film;
      if (t.includes('transporte')) return Bus;
      if (t.includes('shopping')) return ShoppingBag;
      return Ticket;
  };

  /**
   * FUNÇÃO: getIcon
   * Retorna um componente de ícone baseado no título da recompensa para uso visual.
   */

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* ========== SEÇÃO: HEADER COM TÍTULO E SALDO ========== */}
      {/* Renderiza cabeçalho com título "Recompensas" e card display saldo de pontos do usuário.
          Usa cores primárias (verde escuro) com estilo background blur moderno. */}
      <div className="bg-primary text-primary-foreground p-6">
        <h2 className="mb-2 font-bold text-xl">Recompensas</h2>
        <Card className="mt-4 bg-white/10 border-white/20 backdrop-blur-sm shadow-lg">
          <CardContent className="p-4 flex justify-between items-center">
             <span className="font-medium">Seu saldo</span>
             <span className="text-3xl font-bold">{userBalance} 🌿</span>
          </CardContent>
        </Card>
      </div>

      {/* ========== SEÇÃO: GRID DE RECOMPENSAS ========== */}
      {/* Renderiza lista dinâmica de recompensas em grid. Mostra ícone, título, descrição, valor em pontos.
          Cards desativados (opacidade 60%) se usuário não tiver saldo suficiente. */}
      <div className="p-6 space-y-4">
        {loading ? <Loader2 className="mx-auto animate-spin" /> : (
            <div className="grid grid-cols-1 gap-4">
            {rewards.map((reward) => {
                const Icon = getIcon(reward.title);
                const canAfford = userBalance >= reward.value;
                return (
                <Card key={reward.id} className={!canAfford ? 'opacity-60' : ''}>
                    <CardContent className="p-5 flex gap-4 items-center">
                    {/* ÍCONE DINÂMICO - Selecionado pela função getIcon */}
                    <div className="p-3 bg-primary/10 rounded-xl text-primary"><Icon className="w-6 h-6" /></div>
                    {/* INFORMAÇÕES - Título, descrição, valor, botão resgatar */}
                    <div className="flex-1">
                        <h4 className="font-bold">{reward.title}</h4>
                        <p className="text-sm text-muted-foreground">{reward.description}</p>
                        <div className="flex justify-between mt-2 items-center">
                            <Badge>{reward.value} 🌿</Badge>
                            {/* BOTÃO RESGATAR - Desativado se saldo insuficiente */}
                            <Button size="sm" disabled={!canAfford} onClick={() => { setSelectedReward(reward); setShowDialog(true); }}>Resgatar</Button>
                        </div>
                    </div>
                    </CardContent>
                </Card>
                );
            })}
            </div>
        )}
      </div>

      {/* ========== SEÇÃO: MODAL CONFIRMAÇÃO DE RESGATE ========== */}
      {/* Renderiza dialog modal para confirmar resgate. Exibe valor de pontos a descontar e nome da recompensa.
          Botão "Confirmar" chama handleRedeem com loading/disabled durante processamento. */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
            <DialogHeader><DialogTitle>Confirmar</DialogTitle></DialogHeader>
            <p>Trocar <b>{selectedReward?.value}</b> pontos por <b>{selectedReward?.title}</b>?</p>
            <DialogFooter>
                <Button onClick={handleRedeem} disabled={isRedeeming}>{isRedeeming ? '...' : 'Confirmar'}</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
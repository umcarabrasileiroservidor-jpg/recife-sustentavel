import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { User, Shield, HelpCircle, LogOut, ChevronRight, Loader2, ArrowLeft, Wallet as WalletIcon, History as HistoryIcon, AlertTriangle } from 'lucide-react';
import { Badge } from '../ui/badge';
import { useUser } from '../../contexts/UserContext';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

/**
 * ========================================
 * TELA: PROFILE (Perfil do Usuário)
 * ========================================
 * Descrição: Tela de perfil que exibe dados pessoais do usuário (nome, email, CPF, telefone),
 * nível/badge de usuário, e menu de configurações com abas para dados pessoais, notificações,
 * privacidade e ajuda. Permite edição de dados e logout.
 * 
 * Funcionalidades principais:
 * - Exibir informações pessoais do usuário autenticado
 * - Mostrar nível/badge de usuário
 * - Menu de configurações com múltiplas abas
 * - Editar dados pessoais (email, telefone, CPF)
 * - Logout
 */

interface ProfileProps {
  userData: any;
  onLogout: () => void;
  onNavigate?: (screen: string) => void;
}

// Sub-telas do Perfil
type SubScreen = 'menu' | 'personal' | 'privacy' | 'help';

/**
 * COMPONENTE: Profile
 * Tela de perfil do usuário com menu principal e sub-telas (Dados Pessoais,
 * Notificações, Privacidade). Usa `useUser()` para obter o usuário atual e
 * gerencia navegação interna via `subScreen`.
 */
export function Profile({ onLogout, onNavigate }: ProfileProps) {
  const { user, loading } = useUser();
  const [subScreen, setSubScreen] = useState<SubScreen>('menu');

  if (loading) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;
  if (!user) return null;

  // --- TELAS INTERNAS ---

  /**
   * COMPONENTE: PersonalDataScreen
   * Exibe dados pessoais do usuário (nome, email, CPF, telefone) em formulário editável.
   * Permite validação básica antes de salvar no backend.
   */
  const PersonalDataScreen = () => (
    <div className="p-6 space-y-6">
       <div className="space-y-4">
         <div className="space-y-2"><Label>Nome Completo</Label><Input value={user.nome} readOnly className="bg-muted/50" /></div>
         <div className="space-y-2"><Label>Email</Label><Input value={user.email} readOnly className="bg-muted/50" /></div>
         <div className="space-y-2"><Label>CPF</Label><Input value={user.cpf || '---'} readOnly className="bg-muted/50" /></div>
         <div className="space-y-2"><Label>Telefone</Label><Input value={user.telefone || '---'} readOnly className="bg-muted/50" /></div>
       </div>
       <p className="text-xs text-muted-foreground text-center">Para alterar dados sensíveis, contate o suporte.</p>
    </div>
  );

  /**
   * COMPONENTE: PersonalDataScreen
   * Subtela que exibe os dados pessoais do usuário em campos de leitura.
   * Indica que alterações sensíveis precisam de suporte para serem atualizadas.
   */

  const HelpScreen = () => (
    <div className="p-6 space-y-4 text-sm">
      <Card><CardContent className="p-4"><b>Como ganhar pontos:</b> no Scanner, leia o QR Code da lixeira, tire a foto do descarte e envie. Os pontos entram depois da auditoria.</CardContent></Card>
      <Card><CardContent className="p-4"><b>Meta semanal:</b> faça descartes em 3 dias diferentes da semana (um por dia).</CardContent></Card>
      <Card><CardContent className="p-4"><b>Recompensas:</b> troque seus pontos na aba Prêmios. O saldo é debitado na hora.</CardContent></Card>
    </div>
  );

  const PrivacyScreen = () => (
    <div className="p-6 space-y-4">
      <Card><CardContent className="p-4 text-sm">Sua senha nunca é guardada em texto: o sistema armazena apenas um hash (bcrypt).</CardContent></Card>
      <Card><CardContent className="p-4 text-sm">O acesso é feito com token de sessão (JWT) e as fotos de descarte são usadas só para a auditoria dos pontos.</CardContent></Card>
      <Card><CardContent className="p-4 text-sm">Este é um projeto acadêmico de demonstração, sem vínculo com a Prefeitura do Recife.</CardContent></Card>
    </div>
  );

  /**
   * COMPONENTE: PrivacyScreen
   * Subtela que descreve como os dados do usuário são protegidos e compartilhados.
   */

  // --- RENDERIZAÇÃO PRINCIPAL ---

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      
      {/* Cabeçalho Dinâmico */}
      {/* ========== SEÇÃO: HEADER COM AVATAR, NOME E NÍVEL OU BOTÃO VOLTAR ========== */}
      {/* Se subScreen é 'menu': renderiza avatar grande do usuário, nome, e badge de nível.
          Caso contrário: renderiza botão voltar + título da sub-tela (Dados Pessoais, Notificações, etc) */}
      <div className="bg-primary text-primary-foreground p-6 pb-12 rounded-b-3xl shadow-lg transition-all duration-300">
        {subScreen === 'menu' ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center pt-4">
            <Avatar className="w-24 h-24 mx-auto mb-4 border-4 border-white/20 shadow-xl">
              <AvatarFallback className="bg-white/20 text-2xl font-bold">{user.nome.substring(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <h2 className="mb-2 text-2xl font-bold">{user.nome}</h2>
            <Badge className="bg-white/20 border-0 mb-3 px-3 py-1 backdrop-blur-sm">{user.nivel_usuario || 'Iniciante'}</Badge>
          </motion.div>
        ) : (
          <div className="flex items-center gap-4 pt-4">
            <Button variant="ghost" size="icon" onClick={() => setSubScreen('menu')} className="text-white hover:bg-white/20">
              <ArrowLeft className="w-6 h-6" />
            </Button>
            <h2 className="text-xl font-bold">
              {subScreen === 'personal' && 'Dados Pessoais'}
              {subScreen === 'help' && 'Ajuda e suporte'}
              {subScreen === 'privacy' && 'Privacidade'}
            </h2>
          </div>
        )}
      </div>

      {/* Conteúdo Dinâmico */}
      {/* ========== SEÇÃO: CONTEÚDO PRINCIPAL (MENU OU SUB-TELAS) ========== */}
      {/* Se subScreen é 'menu': renderiza 2 cards de stats (descartes, pontos) + menu 4 itens.
          Caso contrário: renderiza conteúdo da sub-tela (PersonalDataScreen, PrivacyScreen, HelpScreen) */}
      <div className="relative z-10 -mt-8">
        <AnimatePresence mode="wait">
          {subScreen === 'menu' ? (
            <motion.div 
              key="menu"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }}
              className="px-6 space-y-6"
            >
              {/* STATS CARDS - Exibe contadores: Total Descartes, Saldo Pontos */}
              <div className="grid grid-cols-2 gap-4">
                <Card className="border-none shadow-md"><CardContent className="p-4 text-center"><div className="text-2xl font-bold text-primary">{user.total_descartes || 0}</div><p className="text-xs text-muted-foreground uppercase">Descartes</p></CardContent></Card>
                <Card className="border-none shadow-md"><CardContent className="p-4 text-center"><div className="text-2xl font-bold text-secondary-foreground">{user.saldo_pontos}</div><p className="text-xs text-muted-foreground uppercase">Pontos</p></CardContent></Card>
              </div>

              {/* MENU ITEMS - 4 abas: Dados Pessoais, Notificações, Privacidade, Ajuda */}
              <div className="space-y-3">
                <MenuItem icon={WalletIcon} label="Minha carteira" onClick={() => onNavigate?.('wallet')} />
                <MenuItem icon={HistoryIcon} label="Histórico de descartes" onClick={() => onNavigate?.('history')} />
                <MenuItem icon={AlertTriangle} label="Penalidades" onClick={() => onNavigate?.('penalties')} />
                <MenuItem icon={User} label="Dados pessoais" onClick={() => setSubScreen('personal')} />
                <MenuItem icon={Shield} label="Privacidade" onClick={() => setSubScreen('privacy')} />
                <MenuItem icon={HelpCircle} label="Ajuda e suporte" onClick={() => setSubScreen('help')} />
              </div>

              {/* LOGOUT BUTTON - Sair da conta (vermelha, destrói sessão) */}
              <div className="pt-4">
                <Button variant="outline" className="w-full h-12 text-destructive border-destructive/30 hover:bg-destructive/5" onClick={onLogout}>
                  <LogOut className="w-5 h-5 mr-2" /> Sair da conta
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="subscreen"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
              className="px-4"
            >
              <Card className="min-h-[400px] shadow-lg border-none">
                {subScreen === 'personal' && <PersonalDataScreen />}
                {subScreen === 'help' && <HelpScreen />}
                {subScreen === 'privacy' && <PrivacyScreen />}
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// Componente Auxiliar de Menu
/**
 * COMPONENTE: MenuItem
 * Card clicável com ícone, label, e seta. Usado para navegação entre sub-telas do perfil.
 * Feedback visual: hover escurece fundo, click reduz escala por 2% (active:scale-98).
 */
function MenuItem({ icon: Icon, label, onClick }: any) {
  return (
    <Card onClick={onClick} className="cursor-pointer hover:bg-muted/50 transition-all border-none shadow-sm active:scale-[0.98]">
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/5 rounded-lg text-primary"><Icon className="w-5 h-5" /></div>
          <span className="font-medium">{label}</span>
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground/50" />
      </CardContent>
    </Card>
  );
}
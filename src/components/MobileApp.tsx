import { useState, lazy, Suspense } from 'react';
import { Home } from './mobile/Home';
// Scanner (leitor de QR Code, biblioteca grande) carregado só quando aberto
const Scanner = lazy(() => import('./mobile/Scanner').then(m => ({ default: m.Scanner })));
import { History } from './mobile/History';
import { Wallet } from './mobile/Wallet';
import { Rewards } from './mobile/Rewards';
import { Penalties } from './mobile/Penalties';
import { BinMap } from './mobile/BinMap';
import { Profile } from './mobile/Profile';
import { Home as HomeIcon, ScanLine, History as HistoryIcon, Wallet as WalletIcon, Gift, AlertTriangle, Map, User } from 'lucide-react';
import { motion } from 'motion/react';
import { UserData } from '../App';

/*
• Tela MobileApp - Descrição: Componente wrapper que organiza as telas móveis do app
  (Home, Scanner, Histórico, Carteira, Recompensas, Penalidades, Mapa, Perfil) e
  exibe navegação inferior para alternar entre elas. Mantém estado de tela atual.
  (Máximo 5 linhas)
• Função de cadastro - Esta função, no contexto móvel, representa fluxos que
  iniciam criação de recursos pelo usuário (ex.: submissão de novo descarte via Scanner)
  — prepara dados e navega para o fluxo apropriado. (Máximo 5 linhas)
• Função de submit - Esta Função é responsável por enviar formulários do app
  (ex.: enviar imagem do Scanner ou resgatar recompensa) usando fetch POST/PUT
  para os endpoints da API e tratar respostas/erros. (Máximo 5 linhas)
*/

interface MobileAppProps {
  userData: UserData;
  onLogout: () => void;
}

// Define o tipo localmente para garantir compatibilidade
type Screen = 'home' | 'scanner' | 'history' | 'wallet' | 'rewards' | 'penalties' | 'map' | 'profile';

/**
 * COMPONENTE: MobileApp
 * Wrapper das telas da aplicação mobile. Mantém `currentScreen` e fornece a
 * navegação inferior para alternar entre telas como Home, Scanner, Histórico,
 * Carteira, Recompensas, Penalidades, Mapa e Perfil. `handleNavigate` é usado
 * como adaptador para navegação entre componentes filhos.
 */
export function MobileApp({ userData, onLogout }: MobileAppProps) {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');

  // --- CORREÇÃO: Wrapper para satisfazer o TypeScript ---
  // Transforma a função de Dispatch do React em uma função simples (string) => void
  const handleNavigate = (screen: any) => {
    setCurrentScreen(screen as Screen);
  };

  /**
   * FUNÇÃO: handleNavigate
   * Pequeno wrapper que converte o valor recebido (provavelmente string) para o
   * tipo `Screen` e atualiza o estado `currentScreen`. Usado por componentes
   * filhos para pedir navegação (ex.: Home, Scanner).
   */
  

  const screens = {
    home: <Home userData={userData} onNavigate={handleNavigate} />,
    scanner: <Scanner onNavigate={handleNavigate} />,
    history: <History />,
    wallet: <Wallet onNavigate={handleNavigate} />,
    rewards: <Rewards />,
    penalties: <Penalties />,
    map: <BinMap />,
    profile: <Profile userData={userData} onLogout={onLogout} onNavigate={handleNavigate} />,
  };

  const navItems = [
    { id: 'home' as Screen, icon: HomeIcon, label: 'Início' },
    { id: 'scanner' as Screen, icon: ScanLine, label: 'Scanner' },
    { id: 'rewards' as Screen, icon: Gift, label: 'Prêmios' },
    { id: 'profile' as Screen, icon: User, label: 'Perfil' },
  ];

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto bg-background">
      {/* Content */}
      <div className="flex-1 overflow-y-auto pb-20">
        <Suspense fallback={<div className="p-6 text-center text-sm text-gray-500">Carregando...</div>}>
          {screens[currentScreen]}
        </Suspense>
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-card border-t border-border">
        <div className="flex items-center justify-around h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentScreen === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => setCurrentScreen(item.id)}
                className="relative flex flex-col items-center justify-center flex-1 h-full"
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-x-4 top-0 h-1 bg-primary rounded-full"
                    initial={false}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                )}
                <Icon className={`w-6 h-6 mb-1 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                <span className={`text-xs ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
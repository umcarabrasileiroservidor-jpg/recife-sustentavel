import { useState, lazy, Suspense } from 'react';
import { Login } from './components/Login';
// App do cidadão e painel admin carregados sob demanda (arquivos separados no build)
const MobileApp = lazy(() => import('./components/MobileApp').then(m => ({ default: m.MobileApp })));
const AdminPanel = lazy(() => import('./components/AdminPanel').then(m => ({ default: m.AdminPanel })));
import { Toaster } from './components/ui/sonner';
import { UserProvider } from './contexts/UserContext';

// Interface definida apenas uma vez aqui para uso legado
export interface UserData {
  id: number;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  saldo_pontos?: number;
}

const SESSION_KEY = 'recife_sustentavel_session';

// Restaura a sessão salva no login (se o token JWT ainda não expirou)
function restaurarSessao(): { user: UserData; admin: boolean } | null {
  try {
    const sessao = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (!sessao?.token || !sessao?.user) return null;
    const payload = JSON.parse(atob(sessao.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    const u = sessao.user;
    return {
      user: { id: u.id, name: u.nome || u.name, email: u.email, phone: u.telefone || '', cpf: u.cpf, saldo_pontos: u.saldo_pontos },
      admin: !!u.is_admin,
    };
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export default function App() {
  const [sessao] = useState(restaurarSessao);
  const [view, setView] = useState<'login' | 'mobile' | 'admin'>(sessao ? (sessao.admin ? 'admin' : 'mobile') : 'login');
  const [userData, setUserData] = useState<UserData | null>(sessao?.user ?? null);

  const handleLogin = (user: UserData, admin: boolean = false) => {
    setUserData(user);
    setView(admin ? 'admin' : 'mobile');
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setUserData(null);
    setView('login');
  };

  return (
    <UserProvider>
      <div className="min-h-screen bg-background">
        {view === 'login' && <Login onLogin={handleLogin} />}
        <Suspense fallback={<div className="p-6 text-center text-sm text-gray-500">Carregando...</div>}>
          {view === 'mobile' && userData && <MobileApp userData={userData} onLogout={handleLogout} />}
          {view === 'admin' && <AdminPanel onLogout={handleLogout} />}
        </Suspense>
        <Toaster />
      </div>
    </UserProvider>
  );
}
import { useState, useEffect } from 'react';
import { Card, CardContent } from '../ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { getAdminReports } from '../../services/dataService';
import { Loader2, TrendingUp } from 'lucide-react';

/**
 * ========================================
 * TELA: REPORTS (Relatórios e Análises)
 * ========================================
 * Descrição: Dashboard de analytics com gráficos de descartes realizados.
 * Exibe bar chart Recharts com eixo-x datas e eixo-y quantidade descartes.
 * Filtra dados por período (últimos 30 dias por padrão).
 */

/**
 * COMPONENTE: Reports
 * Exibe gráficos analíticos (bar chart) de descartes por dia. Carrega dados via
 * `getAdminReports('monthly')` no efeito de montagem e mostra loading até o retorno.
 */
export function Reports() {
  /**
   * ESTADO: data
   * Objeto com propriedade 'daily' (array de {day, descartes}) com descartes por dia.
   */
  const [data, setData] = useState<any>(null);
  
  /**
   * ESTADO: loading
   * Indicador se relatório está sendo carregado do backend.
   */
  const [loading, setLoading] = useState(true);

  /**
   * 
   * FUNÇÃO: useEffect (hook carregamento)
   * Busca relatório mensal via getAdminReports('monthly').
   * Popula estado 'data' com array de descartes diários.
   */
  useEffect(() => {
    getAdminReports('monthly').then(res => {
        setData(res);
        setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-6 flex justify-center"><Loader2 className="animate-spin"/></div>;

  // ========== SEÇÃO: VALIDAÇÃO DADOS VAZIOS ==========
  // Se data.daily não existe ou está vazio, renderiza mensagem "Nenhum dado ainda".
  if (!data?.daily || data.daily.length === 0) {
    return <div className="p-6 text-muted-foreground">Nenhum dado de relatório disponível ainda. Cadastre descartes para ver os gráficos.</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* ========== SEÇÃO: HEADER COM TÍTULO ========== */}
      {/* Renderiza "Relatórios" com ícone trending para indicar analytics. */}
      <h2 className="text-2xl font-bold flex items-center gap-2">
        <TrendingUp className="text-blue-500" /> Relatórios
      </h2>

      {/* ========== SEÇÃO: GRID CARD GRÁFICO ========== */}
      {/* Renderiza 1 card com bar chart Recharts.
          XAxis = 'day' (datas), YAxis = quantidade descartes, Bar fill verde (#2E8B57).
          Altura fixed 264px (h-64). */}
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardContent className="p-6">
            <h3 className="mb-4 font-bold">Descartes por Dia (Última Semana)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.daily}>
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="descartes" fill="#2E8B57" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
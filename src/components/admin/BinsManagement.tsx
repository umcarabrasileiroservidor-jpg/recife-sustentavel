import { useState, useEffect } from 'react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { MapPin, Plus, Edit, Trash2, Loader2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '../ui/dialog';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { getAdminBins, createAdminBin, deleteAdminBin, updateAdminBin } from '../../services/dataService';
import { toast } from 'sonner';

/**
 * ========================================
 * TELA: BINS MANAGEMENT (Gerenciamento de Lixeiras)
 * ========================================
 * Descrição: Tela administrativa para gerenciar pontos de coleta (lixeiras).
 * Permite criar, editar (localização, coordenadas GPS, tipo), e deletar lixeiras.
 * Exibe tabela com todos os pontos cadastrados no mapa (local, lat/lng, ações).
 */

export function BinsManagement() {
  
  /**
   * ESTADO: bins
   * Array de lixeiras carregadas do backend.
   */
  const [bins, setBins] = useState<any[]>([]);
  
  /**
   * ESTADO: loading
   * Indicador de carregamento de dados.
   */
  const [loading, setLoading] = useState(true);
  
  /**
   * ESTADO: showDialog
   * Controla visibilidade do modal novo/editar lixeira.
   */
  const [showDialog, setShowDialog] = useState(false);
  
  /**
   * ESTADO: formData
   * Objeto com dados do formulário (location, lat, lng, type, status).
   * Inicialização segura para evitar "Uncontrolled input" warning.
   */
  const [formData, setFormData] = useState<any>({ location: '', lat: '', lng: '', type: 'reciclavel', status: 'ativa' });
  
  /**
   * ESTADO: isEditing
   * Flag se estamos editando (true) ou criando nova lixeira (false).
   */
  const [isEditing, setIsEditing] = useState(false);

  /**
   * FUNÇÃO: load
   * Busca lista de lixeiras do backend via getAdminBins().
   */
  const load = () => {
    setLoading(true);
    getAdminBins().then(data => setBins(Array.isArray(data) ? data : [])).finally(() => setLoading(false));
  };

  /**
   * FUNÇÃO: load (explicação)
   * Carrega os pontos de coleta do backend e atualiza `bins`. Controla `loading`.
   * Chamado ao montar o componente e após operações CRUD para atualizar a tabela.
   */
  
  useEffect(() => { load(); }, []);

  /**
   * FUNÇÃO: handleSave
   * Valida campos obrigatórios, converte lat/lng para float, chama create ou update.
   * Exibe toast e recarrega lista ao sucesso.
   */
  const handleSave = async () => {
    // Validação
    if (!formData.location || !formData.lat || !formData.lng) {
        toast.error("Preencha todos os campos!");
        return;
    }
    const payload = { ...formData, lat: parseFloat(formData.lat), lng: parseFloat(formData.lng) };
    const success = isEditing ? await updateAdminBin(payload) : await createAdminBin(payload);
    if (success) { toast.success('Salvo!'); setShowDialog(false); load(); } 
    else toast.error('Erro ao salvar');
  };

  /**
   * FUNÇÃO: handleSave
   * Valida os campos do formulário, converte `lat`/`lng` para números e chama
   * `createAdminBin` ou `updateAdminBin` dependendo de `isEditing`.
   * Mostra notificações e recarrega a lista em caso de sucesso.
   */

  /**
   * FUNÇÃO: handleDelete
   * Deleta lixeira com confirmação via deleteAdminBin() e recarrega lista.
   */
  const handleDelete = async (id: string) => {
    if (confirm('Excluir?')) { await deleteAdminBin(id); load(); }
  };

  /**
   * FUNÇÃO: handleDelete
   * Solicita confirmação e deleta a lixeira pelo `id` via `deleteAdminBin`.
   * Recarrega a lista após exclusão.
   */

  /**
   * FUNÇÃO: openEdit
   * Popula formData com dados da lixeira, converte lat/lng em strings para inputs.
   * Abre modal em modo edição (isEditing = true).
   */
  const openEdit = (bin: any) => {
    // Garante que lat/lng virem strings para o input
    setFormData({
        id: bin.id,
        location: bin.location || '',
        lat: bin.lat ? String(bin.lat) : '',
        lng: bin.lng ? String(bin.lng) : '',
        type: bin.type || 'reciclavel',
        status: bin.status || 'ativa'
    });
    setIsEditing(true);
    setShowDialog(true);
  };

  /**
   * FUNÇÃO: openEdit
   * Pré-preenche `formData` com os dados da lixeira selecionada (convertendo
   * coords para string) e abre o modal no modo edição (`isEditing = true`).
   */

  /**
   * FUNÇÃO: openCreate
   * Limpa formData e abre modal em modo criação (isEditing = false).
   */
  const openCreate = () => {
    setFormData({ location: '', lat: '', lng: '', type: 'reciclavel', status: 'ativa' });
    setIsEditing(false);
    setShowDialog(true);
  };

  /**
   * FUNÇÃO: openCreate
   * Limpa o `formData` e abre o modal para criar uma nova lixeira
   * (define `isEditing = false`).
   */

  if (loading) return <div className="p-6 text-center"><Loader2 className="animate-spin mx-auto"/></div>;

  return (
    <div className="p-6 space-y-6 max-w-[1400px]">
      {/* ========== SEÇÃO: HEADER COM TÍTULO E BOTÃO NOVA ========== */}
      {/* Renderiza título "Lixeiras" + botão "Nova" (abre modal criação). */}
      <div className="flex justify-between items-center">
        <h2>Lixeiras</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4"/> Nova</Button>
      </div>
      
      {/* ========== SEÇÃO: MODAL CRIAR/EDITAR LIXEIRA ========== */}
      {/* Dialog com formulário: Nome (location), Latitude, Longitude, Tipo (dropdown).
          Botão "Salvar" chama handleSave() que valida e envia ao backend. */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
            <DialogHeader><DialogTitle>{isEditing ? 'Editar' : 'Nova'}</DialogTitle><DialogDescription>Dados</DialogDescription></DialogHeader>
            <div className="space-y-4">
                <div className="space-y-2"><Label>Nome</Label><Input value={formData.location} onChange={e=>setFormData({...formData, location: e.target.value})} /></div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Lat</Label><Input value={formData.lat} onChange={e=>setFormData({...formData, lat: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Lng</Label><Input value={formData.lng} onChange={e=>setFormData({...formData, lng: e.target.value})} /></div>
                </div>
                <div className="space-y-2"><Label>Tipo</Label>
                    <Select value={formData.type} onValueChange={v=>setFormData({...formData, type: v})}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="reciclavel">Reciclável</SelectItem>
                            <SelectItem value="organico">Orgânico</SelectItem>
                            <SelectItem value="eletronico">Eletrônico</SelectItem>
                            <SelectItem value="vidro">Vidro</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <DialogFooter><Button onClick={handleSave}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* ========== SEÇÃO: TABELA DE LIXEIRAS ========== */}
      {/* Renderiza tabela com colunas: Local (nome), Coordenadas (lat/lng), Ações (Editar/Deletar). */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow><TableHead>Local</TableHead><TableHead>Lat/Lng</TableHead><TableHead>Ações</TableHead></TableRow></TableHeader>
            <TableBody>
              {bins.map((bin) => (
                <TableRow key={bin.id}>
                  <TableCell>{bin.location}</TableCell>
                  <TableCell className="text-xs">{bin.lat}, {bin.lng}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(bin)}><Edit className="w-4 h-4"/></Button>
                    <Button variant="ghost" size="sm" className="text-red-500" onClick={() => handleDelete(bin.id)}><Trash2 className="w-4 h-4"/></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
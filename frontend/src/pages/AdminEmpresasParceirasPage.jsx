import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  Building2, Check, X, Eye, Clock, CheckCircle, XCircle, 
  Search, Filter, RefreshCw, MapPin, Mail, Phone, Globe, Power
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AdminEmpresasParceirasPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [parceiros, setParceiros] = useState([]);
  const [stats, setStats] = useState({ pendentes: 0, aprovados: 0, rejeitados: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedParceiro, setSelectedParceiro] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    // Check if user is admin
    if (user && !['admin', 'superadmin', 'super_admin'].includes(user.role)) {
      toast.error('Acesso não autorizado');
      navigate('/login');
      return;
    }
    fetchParceiros();
  }, [user, statusFilter]);

  const fetchParceiros = async () => {
    try {
      setLoading(true);
      const url = statusFilter 
        ? `${API}/empresas-parceiras/admin/list?status=${statusFilter}`
        : `${API}/empresas-parceiras/admin/list`;
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setParceiros(res.data.parceiros || []);
      setStats(res.data.stats || {});
    } catch (error) {
      console.error('Erro ao buscar parceiros:', error);
      toast.error('Erro ao carregar parceiros');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (parceiro) => {
    setActionLoading(true);
    try {
      const response = await axios.put(`${API}/empresas-parceiras/admin/${parceiro.id}/aprovar`, 
        { status: 'aprovado' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.email_enviado) {
        toast.success(`${parceiro.nome_empresa} aprovada! Email de boas-vindas enviado.`);
      } else {
        toast.success(`${parceiro.nome_empresa} aprovada com sucesso!`);
      }
      
      fetchParceiros();
      setShowDetailModal(false);
    } catch (error) {
      console.error('Erro ao aprovar:', error);
      toast.error('Erro ao aprovar parceiro: ' + (error.response?.data?.detail || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleAtivo = async (parceiro) => {
    setActionLoading(true);
    try {
      const response = await axios.put(`${API}/empresas-parceiras/admin/${parceiro.id}/toggle-ativo`, 
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const novoStatus = response.data.ativo;
      toast.success(`${parceiro.nome_empresa} ${novoStatus ? 'ativada' : 'desativada'} com sucesso!`);
      fetchParceiros();
    } catch (error) {
      console.error('Erro ao alterar status:', error);
      toast.error('Erro ao alterar status: ' + (error.response?.data?.detail || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.error('Informe o motivo do arquivamento');
      return;
    }
    setActionLoading(true);
    try {
      const response = await axios.put(`${API}/empresas-parceiras/admin/${selectedParceiro.id}/aprovar`, 
        { status: 'arquivado', motivo_rejeicao: rejectReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.email_enviado) {
        toast.success(`${selectedParceiro.nome_empresa} arquivada. Email de notificação enviado.`);
      } else {
        toast.success(`${selectedParceiro.nome_empresa} arquivada`);
      }
      
      fetchParceiros();
      setShowRejectModal(false);
      setShowDetailModal(false);
      setRejectReason('');
    } catch (error) {
      console.error('Erro ao arquivar:', error);
      toast.error('Erro ao arquivar parceiro: ' + (error.response?.data?.detail || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetPending = async (parceiro) => {
    // Manter como pendente - NÃO envia email
    setActionLoading(true);
    try {
      await axios.put(`${API}/empresas-parceiras/admin/${parceiro.id}/aprovar`, 
        { status: 'pendente' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.info(`${parceiro.nome_empresa} mantida como pendente (sem email enviado)`);
      fetchParceiros();
    } catch (error) {
      console.error('Erro ao manter pendente:', error);
      toast.error('Erro ao atualizar status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleActive = async (parceiro) => {
    try {
      await axios.put(`${API}/empresas-parceiras/admin/${parceiro.id}/toggle-ativo`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Status de ${parceiro.nome_empresa} atualizado`);
      fetchParceiros();
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast.error('Erro ao atualizar status');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pendente':
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">Pendente</Badge>;
      case 'aprovado':
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/50">Aprovado</Badge>;
      case 'rejeitado':
      case 'arquivado':
        return <Badge className="bg-slate-500/20 text-slate-400 border-slate-500/50">Arquivado</Badge>;
      default:
        return <Badge className="bg-slate-500/20 text-slate-400">{status}</Badge>;
    }
  };

  const filteredParceiros = parceiros.filter(p => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return p.nome_empresa?.toLowerCase().includes(term) ||
           p.email?.toLowerCase().includes(term) ||
           p.cidade?.toLowerCase().includes(term) ||
           p.cnpj?.includes(term);
  });

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="admin-empresas-parceiras-page">
      <AdminSidebar />
      
      <div className="ml-64 p-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Building2 className="h-8 w-8 text-teal-400" />
              Empresas Parceiras
            </h1>
            <p className="text-slate-400 mt-1">Gerencie os cadastros de empresas parceiras</p>
          </div>
          <Button onClick={fetchParceiros} variant="outline" className="border-slate-600">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <div 
          className={`bg-slate-800 rounded-lg p-4 cursor-pointer transition-all ${statusFilter === '' ? 'ring-2 ring-teal-500' : 'hover:bg-slate-700'}`}
          onClick={() => setStatusFilter('')}
        >
          <div className="text-3xl font-bold text-white">{stats.total || 0}</div>
          <div className="text-slate-400 text-sm">Total</div>
        </div>
        <div 
          className={`bg-slate-800 rounded-lg p-4 cursor-pointer transition-all ${statusFilter === 'pendente' ? 'ring-2 ring-yellow-500' : 'hover:bg-slate-700'}`}
          onClick={() => setStatusFilter('pendente')}
        >
          <div className="text-3xl font-bold text-yellow-400">{stats.pendentes || 0}</div>
          <div className="text-slate-400 text-sm">Pendentes</div>
        </div>
        <div 
          className={`bg-slate-800 rounded-lg p-4 cursor-pointer transition-all ${statusFilter === 'aprovado' ? 'ring-2 ring-green-500' : 'hover:bg-slate-700'}`}
          onClick={() => setStatusFilter('aprovado')}
        >
          <div className="text-3xl font-bold text-green-400">{stats.aprovados || 0}</div>
          <div className="text-slate-400 text-sm">Aprovados</div>
        </div>
        <div 
          className={`bg-slate-800 rounded-lg p-4 cursor-pointer transition-all ${statusFilter === 'rejeitado' ? 'ring-2 ring-red-500' : 'hover:bg-slate-700'}`}
          onClick={() => setStatusFilter('rejeitado')}
        >
          <div className="text-3xl font-bold text-red-400">{stats.rejeitados || 0}</div>
          <div className="text-slate-400 text-sm">Rejeitados</div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
          <Input
            type="text"
            placeholder="Buscar por nome, email, cidade ou CNPJ..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-slate-800 border-slate-700"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-800 rounded-xl overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500 mx-auto"></div>
            <p className="text-slate-400 mt-4">Carregando...</p>
          </div>
        ) : filteredParceiros.length === 0 ? (
          <div className="p-8 text-center">
            <Building2 className="h-16 w-16 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">Nenhum parceiro encontrado</p>
          </div>
        ) : (
          <table className="w-full min-w-[900px]">
            <thead className="bg-slate-900/50">
              <tr>
                <th className="text-left p-4 text-slate-400 font-medium whitespace-nowrap">Empresa</th>
                <th className="text-left p-4 text-slate-400 font-medium whitespace-nowrap">Localização</th>
                <th className="text-left p-4 text-slate-400 font-medium whitespace-nowrap">Serviços</th>
                <th className="text-left p-4 text-slate-400 font-medium whitespace-nowrap">Status</th>
                <th className="text-left p-4 text-slate-400 font-medium whitespace-nowrap">Cadastro</th>
                <th className="text-right p-4 text-slate-400 font-medium whitespace-nowrap">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {filteredParceiros.map((parceiro) => (
                <tr key={parceiro.id} className="hover:bg-slate-700/50">
                  <td className="p-4">
                    <div className="font-semibold">{parceiro.nome_empresa}</div>
                    <div className="text-sm text-slate-400">{parceiro.email}</div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-1 text-slate-300">
                      <MapPin className="h-4 w-4 text-slate-500" />
                      {parceiro.cidade}/{parceiro.estado}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="text-sm text-slate-300 max-w-xs truncate" title={parceiro.descricao_servicos}>
                      {parceiro.descricao_servicos}
                    </div>
                  </td>
                  <td className="p-4">
                    {getStatusBadge(parceiro.status)}
                    {parceiro.status === 'aprovado' && !parceiro.ativo && (
                      <Badge className="ml-2 bg-slate-500/20 text-slate-400">Inativo</Badge>
                    )}
                  </td>
                  <td className="p-4 text-sm text-slate-400">
                    {new Date(parceiro.created_at).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => { setSelectedParceiro(parceiro); setShowDetailModal(true); }}
                        data-testid={`view-${parceiro.id}`}
                        title="Ver detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {parceiro.status === 'pendente' && (
                        <>
                          <Button 
                            size="sm" 
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => handleApprove(parceiro)}
                            data-testid={`approve-${parceiro.id}`}
                            title="Aprovar"
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            className="bg-red-600 hover:bg-red-700"
                            onClick={() => { setSelectedParceiro(parceiro); setShowRejectModal(true); }}
                            data-testid={`reject-${parceiro.id}`}
                            title="Arquivar"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      {(parceiro.status === 'aprovado' || parceiro.status === 'ativo') && (
                        <Button 
                          size="sm" 
                          className={parceiro.ativo !== false ? 'bg-amber-600 hover:bg-amber-700' : 'bg-green-600 hover:bg-green-700'}
                          onClick={() => handleToggleAtivo(parceiro)}
                          disabled={actionLoading}
                          data-testid={`toggle-${parceiro.id}`}
                          title={parceiro.ativo !== false ? 'Desativar parceiro' : 'Ativar parceiro'}
                        >
                          <Power className="h-4 w-4" />
                          <span className="ml-1 text-xs">{parceiro.ativo !== false ? 'Desativar' : 'Ativar'}</span>
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Detail Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Building2 className="h-5 w-5 text-teal-400" />
              {selectedParceiro?.nome_empresa}
            </DialogTitle>
          </DialogHeader>
          {selectedParceiro && (
            <div className="space-y-4 text-white">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-slate-400">CNPJ</label>
                  <p className="font-medium text-white">{selectedParceiro.cnpj}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-400">Status</label>
                  <div>{getStatusBadge(selectedParceiro.status)}</div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span className="text-white">{selectedParceiro.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span className="text-white">{selectedParceiro.telefone}</span>
                </div>
              </div>

              {selectedParceiro.site && (
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-slate-400" />
                  <a href={selectedParceiro.site.startsWith('http') ? selectedParceiro.site : `https://${selectedParceiro.site}`} target="_blank" rel="noopener noreferrer" className="text-teal-400 hover:underline">
                    {selectedParceiro.site}
                  </a>
                </div>
              )}

              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span className="text-white">{selectedParceiro.cidade}/{selectedParceiro.estado}</span>
              </div>

              <div className="bg-slate-900/50 p-4 rounded-lg">
                <label className="text-sm text-slate-400 block mb-1">Descrição dos Serviços</label>
                <p className="text-white">{selectedParceiro.descricao_servicos}</p>
              </div>

              <div className="bg-slate-900/50 p-4 rounded-lg">
                <label className="text-sm text-slate-400 block mb-2">Responsável</label>
                <div className="space-y-1 text-white">
                  <p><strong>Nome:</strong> {selectedParceiro.responsavel_nome}</p>
                  <p><strong>Email:</strong> {selectedParceiro.responsavel_email}</p>
                  <p><strong>Telefone:</strong> {selectedParceiro.responsavel_telefone}</p>
                </div>
              </div>

              {selectedParceiro.motivo_rejeicao && (
                <div className="bg-red-900/30 border border-red-500/30 p-4 rounded-lg">
                  <label className="text-sm text-red-400 block mb-1">Motivo da Rejeição</label>
                  <p className="text-white">{selectedParceiro.motivo_rejeicao}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="flex gap-2">
            {selectedParceiro?.status === 'pendente' && (
              <>
                <Button 
                  variant="outline" 
                  className="border-red-500 text-red-400 hover:bg-red-500/20"
                  onClick={() => setShowRejectModal(true)}
                >
                  <X className="h-4 w-4 mr-2" />
                  Arquivar
                </Button>
                <Button 
                  className="bg-green-600 hover:bg-green-700"
                  onClick={() => handleApprove(selectedParceiro)}
                  disabled={actionLoading}
                >
                  <Check className="h-4 w-4 mr-2" />
                  {actionLoading ? 'Aprovando...' : 'Aprovar'}
                </Button>
              </>
            )}
            {selectedParceiro?.status === 'aprovado' && (
              <Button 
                variant="outline" 
                onClick={() => handleToggleActive(selectedParceiro)}
              >
                {selectedParceiro.ativo ? 'Desativar' : 'Ativar'} Visibilidade
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Archive/Reject Modal */}
      <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-amber-400">Arquivar Empresa Parceira</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-slate-200">
              Você está prestes a arquivar <strong className="text-white">{selectedParceiro?.nome_empresa}</strong>.
            </p>
            <p className="text-slate-300 text-sm">
              Um email será enviado informando que o cadastro ficará pendente em arquivos 
              devido ao limite de parceiros atingido para o segmento/cidade.
            </p>
            <div>
              <label className="text-sm text-slate-300 block mb-2">Motivo (interno):</label>
              <Textarea
                placeholder="Motivo do arquivamento (ex: limite de parceiros atingido)..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="bg-slate-900 border-slate-600 min-h-[100px] text-white placeholder:text-slate-500"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectModal(false)} className="text-white border-slate-600">
              Cancelar
            </Button>
            <Button 
              className="bg-amber-600 hover:bg-amber-700"
              onClick={handleReject}
              disabled={actionLoading}
            >
              {actionLoading ? 'Arquivando...' : 'Confirmar Arquivamento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}

export default AdminEmpresasParceirasPage;

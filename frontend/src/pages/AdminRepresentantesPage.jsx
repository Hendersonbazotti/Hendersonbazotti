import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import {
  Users, Search, Filter, CheckCircle, XCircle, Clock, 
  Eye, ChevronDown, RefreshCw, Loader2, ArrowLeft,
  MapPin, Phone, Mail, Calendar, Briefcase
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AdminRepresentantesPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [representantes, setRepresentantes] = useState([]);
  const [stats, setStats] = useState({});
  const [activeTab, setActiveTab] = useState('pendentes');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [selectedRepresentante, setSelectedRepresentante] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [motivoRejeicao, setMotivoRejeicao] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!user || !['admin', 'superadmin', 'super_admin'].includes(user.role)) {
      toast.error('Acesso não autorizado');
      navigate('/login');
      return;
    }
    fetchRepresentantes();
  }, [user, activeTab]);

  const fetchRepresentantes = async () => {
    try {
      setLoading(true);
      // Converter nome da tab para status do banco (pendentes -> pendente)
      let statusFilter = '';
      if (activeTab === 'pendentes') statusFilter = 'pendente';
      else if (activeTab === 'aprovado') statusFilter = 'aprovado';
      else if (activeTab === 'rejeitado') statusFilter = 'rejeitado';
      // 'todos' não passa filtro
      
      const res = await axios.get(`${API}/representantes/admin/list`, {
        params: { status: statusFilter || undefined },
        headers: { Authorization: `Bearer ${token}` }
      });
      setRepresentantes(res.data.representantes || []);
      setStats(res.data.stats || {});
    } catch (error) {
      console.error('Erro ao carregar representantes:', error);
      toast.error('Erro ao carregar lista de representantes');
    } finally {
      setLoading(false);
    }
  };

  const handleAprovar = async () => {
    if (!selectedRepresentante) return;
    
    setActionLoading(true);
    try {
      await axios.put(
        `${API}/representantes/admin/${selectedRepresentante.id}/aprovar`,
        { status: 'aprovado' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Representante aprovado com sucesso!');
      setShowApproveModal(false);
      setSelectedRepresentante(null);
      fetchRepresentantes();
    } catch (error) {
      console.error('Erro ao aprovar representante:', error);
      toast.error(error.response?.data?.detail || 'Erro ao aprovar representante');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejeitar = async () => {
    if (!selectedRepresentante) return;
    
    setActionLoading(true);
    try {
      await axios.put(
        `${API}/representantes/admin/${selectedRepresentante.id}/aprovar`,
        { status: 'rejeitado', motivo_rejeicao: motivoRejeicao },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Representante rejeitado');
      setShowRejectModal(false);
      setSelectedRepresentante(null);
      setMotivoRejeicao('');
      fetchRepresentantes();
    } catch (error) {
      console.error('Erro ao rejeitar representante:', error);
      toast.error(error.response?.data?.detail || 'Erro ao rejeitar representante');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pendente':
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">Pendente</Badge>;
      case 'aprovado':
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/50">Aprovado</Badge>;
      case 'rejeitado':
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/50">Rejeitado</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredRepresentantes = representantes.filter(rep => {
    // Filtrar por tab/status
    if (activeTab !== 'todos') {
      // Notas: 
      // - activeTab='pendentes' (plural) mas status='pendente' (singular)
      // - activeTab='aprovado'/'rejeitado' (singular) = status
      // - status 'ativo' também é considerado aprovado
      if (activeTab === 'pendentes' && rep.status !== 'pendente') return false;
      if (activeTab === 'aprovado' && rep.status !== 'aprovado' && rep.status !== 'ativo') return false;
      if (activeTab === 'rejeitado' && rep.status !== 'rejeitado') return false;
    }
    
    // Filtrar por termo de busca
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      rep.nome?.toLowerCase().includes(term) ||
      rep.email?.toLowerCase().includes(term) ||
      rep.cidade?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="admin-representantes-page">
      <AdminSidebar />
      
      <div className="ml-64">
        {/* Header */}
        <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/admin">
              <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                <Users className="h-5 w-5 text-indigo-400" />
                Representantes Autônomos
              </h1>
              <p className="text-sm text-slate-400">Gerencie os representantes da plataforma</p>
            </div>
          </div>
          <Button onClick={fetchRepresentantes} variant="outline" size="sm" className="border-slate-600">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700 text-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Total</p>
                  <p className="text-2xl font-bold text-white">{stats.total || 0}</p>
                </div>
                <Users className="h-8 w-8 text-slate-400" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700 text-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Pendentes</p>
                  <p className="text-2xl font-bold text-yellow-400">{stats.pendentes || 0}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-400" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700 text-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Aprovados</p>
                  <p className="text-2xl font-bold text-green-400">{stats.aprovados || 0}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-400" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700 text-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Rejeitados</p>
                  <p className="text-2xl font-bold text-red-400">{stats.rejeitados || 0}</p>
                </div>
                <XCircle className="h-8 w-8 text-red-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs and Search */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-slate-800 border border-slate-700">
              <TabsTrigger value="pendentes" className="data-[state=active]:bg-yellow-500 data-[state=active]:text-white">
                Pendentes ({stats.pendentes || 0})
              </TabsTrigger>
              <TabsTrigger value="aprovado" className="data-[state=active]:bg-green-500 data-[state=active]:text-white">
                Aprovados
              </TabsTrigger>
              <TabsTrigger value="rejeitado" className="data-[state=active]:bg-red-500 data-[state=active]:text-white">
                Rejeitados
              </TabsTrigger>
              <TabsTrigger value="todos" className="data-[state=active]:bg-indigo-500 data-[state=active]:text-white">
                Todos
              </TabsTrigger>
            </TabsList>
          </Tabs>
          
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar representante..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700"
            />
          </div>
        </div>

        {/* Lista */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
              </div>
            ) : filteredRepresentantes.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px]">
                  <thead className="bg-slate-900/50">
                    <tr>
                      <th className="text-left p-4 text-slate-400 font-medium whitespace-nowrap">Representante</th>
                      <th className="text-left p-4 text-slate-400 font-medium whitespace-nowrap">Localização</th>
                      <th className="text-left p-4 text-slate-400 font-medium whitespace-nowrap">Contato</th>
                      <th className="text-left p-4 text-slate-400 font-medium whitespace-nowrap">Status</th>
                      <th className="text-left p-4 text-slate-400 font-medium whitespace-nowrap">Data</th>
                      <th className="text-right p-4 text-slate-400 font-medium whitespace-nowrap">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {filteredRepresentantes.map((rep) => (
                      <tr key={rep.id} className="hover:bg-slate-700/50">
                        <td className="p-4">
                          <p className="font-medium">{rep.nome}</p>
                          <p className="text-sm text-slate-400">CPF: {rep.cpf}</p>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-slate-400" />
                            {rep.cidade}/{rep.estado}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 text-sm">
                              <Mail className="h-4 w-4 text-slate-400" />
                              {rep.email}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-slate-400">
                              <Phone className="h-4 w-4" />
                              {rep.telefone}
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          {getStatusBadge(rep.status)}
                        </td>
                        <td className="p-4 text-sm text-slate-400">
                          {new Date(rep.created_at).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="p-4 text-right whitespace-nowrap">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedRepresentante(rep);
                                setShowDetailModal(true);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {rep.status === 'pendente' && (
                              <>
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700"
                                  onClick={() => {
                                    setSelectedRepresentante(rep);
                                    setShowApproveModal(true);
                                  }}
                                >
                                  <CheckCircle className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => {
                                    setSelectedRepresentante(rep);
                                    setShowRejectModal(true);
                                  }}
                                >
                                  <XCircle className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-20 text-slate-400">
                <Users className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">Nenhum representante encontrado</p>
                <p className="text-sm">
                  {activeTab === 'pendentes' 
                    ? 'Não há representantes aguardando aprovação'
                    : 'Nenhum registro para os filtros selecionados'
                  }
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Modal: Detalhes */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-lg text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Users className="h-5 w-5 text-indigo-400" />
              Detalhes do Representante
            </DialogTitle>
          </DialogHeader>
          {selectedRepresentante && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-400">Nome</p>
                  <p className="font-medium text-white">{selectedRepresentante.nome}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">CPF</p>
                  <p className="font-medium text-white">{selectedRepresentante.cpf}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-400">Email</p>
                  <p className="font-medium text-white">{selectedRepresentante.email}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Telefone</p>
                  <p className="font-medium text-white">{selectedRepresentante.telefone}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-400">Cidade</p>
                  <p className="font-medium text-white">{selectedRepresentante.cidade}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Estado</p>
                  <p className="font-medium text-white">{selectedRepresentante.estado}</p>
                </div>
              </div>
              {selectedRepresentante.experiencia_vendas && (
                <div>
                  <p className="text-sm text-slate-400">Experiência em Vendas</p>
                  <p className="font-medium text-white">{selectedRepresentante.experiencia_vendas}</p>
                </div>
              )}
              {selectedRepresentante.como_conheceu && (
                <div>
                  <p className="text-sm text-slate-400">Como conheceu</p>
                  <p className="font-medium text-white">{selectedRepresentante.como_conheceu}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-400">Status</p>
                  {getStatusBadge(selectedRepresentante.status)}
                </div>
                <div>
                  <p className="text-sm text-slate-400">Data do Cadastro</p>
                  <p className="font-medium text-white">
                    {new Date(selectedRepresentante.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </div>
              
              {/* Botões de ação no modal quando pendente */}
              {selectedRepresentante.status === 'pendente' && (
                <div className="flex gap-3 pt-4 border-t border-slate-700">
                  <Button
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    onClick={() => {
                      setShowDetailModal(false);
                      setShowApproveModal(true);
                    }}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Aprovar
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => {
                      setShowDetailModal(false);
                      setShowRejectModal(true);
                    }}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Rejeitar
                  </Button>
                </div>
              )}
              
              {selectedRepresentante.motivo_rejeicao && (
                <div className="bg-red-500/10 border border-red-500/30 p-3 rounded-lg">
                  <p className="text-sm text-red-400">Motivo da Rejeição:</p>
                  <p className="text-sm">{selectedRepresentante.motivo_rejeicao}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setShowDetailModal(false)} variant="outline" className="border-slate-600 text-white">
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Aprovar */}
      <Dialog open={showApproveModal} onOpenChange={setShowApproveModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-400">
              <CheckCircle className="h-5 w-5" />
              Aprovar Representante
            </DialogTitle>
            <DialogDescription>
              Confirma a aprovação de {selectedRepresentante?.nome}?
            </DialogDescription>
          </DialogHeader>
          <div className="bg-green-500/10 border border-green-500/30 p-4 rounded-lg">
            <p className="text-sm text-green-300">
              Ao aprovar, o representante receberá um email com as instruções de acesso ao painel 
              e poderá começar a indicar empresas para serem parceiras.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowApproveModal(false)} variant="outline" className="border-slate-600">
              Cancelar
            </Button>
            <Button onClick={handleAprovar} disabled={actionLoading} className="bg-green-600 hover:bg-green-700">
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
              Aprovar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Rejeitar */}
      <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <XCircle className="h-5 w-5" />
              Rejeitar Representante
            </DialogTitle>
            <DialogDescription>
              Confirma a rejeição de {selectedRepresentante?.nome}?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-slate-400 mb-2">Motivo da rejeição (opcional):</p>
              <Textarea
                value={motivoRejeicao}
                onChange={(e) => setMotivoRejeicao(e.target.value)}
                placeholder="Informe o motivo da rejeição..."
                className="bg-slate-900 border-slate-700"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowRejectModal(false)} variant="outline" className="border-slate-600">
              Cancelar
            </Button>
            <Button onClick={handleRejeitar} disabled={actionLoading} variant="destructive">
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
              Rejeitar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}

export default AdminRepresentantesPage;

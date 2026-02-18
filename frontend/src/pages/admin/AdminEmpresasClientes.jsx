import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Building2, Search, Filter, Eye, Lock, Unlock, Calendar,
  Users, DollarSign, AlertTriangle, CheckCircle, XCircle,
  ChevronLeft, ChevronRight, MoreVertical, Mail, Phone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const API = process.env.REACT_APP_BACKEND_URL;

function AdminEmpresasClientes() {
  const { token } = useAuth();
  const [empresas, setEmpresas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedEmpresa, setSelectedEmpresa] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [stats, setStats] = useState({
    total: 0,
    ativas: 0,
    pendentes: 0,
    inadimplentes: 0,
    bloqueadas: 0
  });

  useEffect(() => {
    fetchEmpresas();
  }, [currentPage, statusFilter, searchTerm]);

  const fetchEmpresas = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage,
        limit: 10,
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(searchTerm && { search: searchTerm })
      });

      const res = await axios.get(`${API}/api/admin/empresas-clientes?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setEmpresas(res.data.empresas || []);
      setTotalPages(res.data.totalPages || 1);
      setStats(res.data.stats || stats);
    } catch (error) {
      console.error('Erro ao buscar empresas:', error);
      toast.error('Erro ao carregar empresas');
    } finally {
      setLoading(false);
    }
  };

  const handleBlockUnblock = async (empresa, action) => {
    try {
      await axios.post(`${API}/api/admin/empresas-clientes/${empresa._id}/${action}`, 
        { reason: blockReason },
        { headers: { Authorization: `Bearer ${token}` }}
      );
      
      toast.success(action === 'block' ? 'Empresa bloqueada com sucesso' : 'Empresa desbloqueada com sucesso');
      setShowBlockModal(false);
      setBlockReason('');
      fetchEmpresas();
    } catch (error) {
      toast.error('Erro ao atualizar status da empresa');
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      ativa: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Ativa' },
      pendente: { color: 'bg-yellow-100 text-yellow-800', icon: AlertTriangle, label: 'Pendente' },
      inadimplente: { color: 'bg-orange-100 text-orange-800', icon: AlertTriangle, label: 'Inadimplente' },
      bloqueada: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Bloqueada' }
    };
    const config = statusConfig[status] || statusConfig.pendente;
    const Icon = config.icon;
    
    return (
      <Badge className={`${config.color} flex items-center gap-1`}>
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('pt-BR');
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Gestão de Empresas Clientes</h1>
            <p className="text-slate-500">Gerencie todas as empresas cadastradas na plataforma</p>
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-5 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
                <p className="text-sm text-slate-500">Total</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-green-600">{stats.ativas}</p>
                <p className="text-sm text-slate-500">Ativas</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-600">{stats.pendentes}</p>
                <p className="text-sm text-slate-500">Pendentes</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <DollarSign className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-orange-600">{stats.inadimplentes}</p>
                <p className="text-sm text-slate-500">Inadimplentes</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm border">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <Lock className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-red-600">{stats.bloqueadas}</p>
                <p className="text-sm text-slate-500">Bloqueadas</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow-sm border mb-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Buscar por nome, CNPJ ou email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filtrar por status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="ativa">Ativas</SelectItem>
                <SelectItem value="pendente">Pendentes</SelectItem>
                <SelectItem value="inadimplente">Inadimplentes</SelectItem>
                <SelectItem value="bloqueada">Bloqueadas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="text-left p-4 font-medium text-slate-600">Empresa</th>
                  <th className="text-left p-4 font-medium text-slate-600">CNPJ</th>
                  <th className="text-left p-4 font-medium text-slate-600">Funcionários</th>
                  <th className="text-left p-4 font-medium text-slate-600">Mensalidade</th>
                  <th className="text-left p-4 font-medium text-slate-600">Vencimento</th>
                  <th className="text-left p-4 font-medium text-slate-600">Status</th>
                  <th className="text-left p-4 font-medium text-slate-600">Indicado por</th>
                  <th className="text-center p-4 font-medium text-slate-600">Ações</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      Carregando...
                    </td>
                  </tr>
                ) : empresas.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      Nenhuma empresa encontrada
                    </td>
                  </tr>
                ) : (
                  empresas.map((empresa) => (
                    <tr key={empresa._id} className="border-b hover:bg-slate-50">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                            <Building2 className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{empresa.razao_social || empresa.nome}</p>
                            <p className="text-sm text-slate-500">{empresa.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-slate-600">{empresa.cnpj || '-'}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4 text-slate-400" />
                          <span className="text-slate-900">{empresa.num_funcionarios || 0}</span>
                        </div>
                      </td>
                      <td className="p-4 font-medium text-slate-900">
                        {formatCurrency((empresa.num_funcionarios || 0) * 29.90)}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          <span className="text-slate-600">
                            Dia {empresa.dia_vencimento || 10}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">{getStatusBadge(empresa.status)}</td>
                      <td className="p-4 text-slate-600 text-sm">
                        {empresa.indicado_por_nome || '-'}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedEmpresa(empresa);
                              setShowDetailsModal(true);
                            }}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {empresa.status !== 'bloqueada' ? (
                                <DropdownMenuItem
                                  className="text-red-600"
                                  onClick={() => {
                                    setSelectedEmpresa(empresa);
                                    setShowBlockModal(true);
                                  }}
                                >
                                  <Lock className="w-4 h-4 mr-2" />
                                  Bloquear Empresa
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  className="text-green-600"
                                  onClick={() => handleBlockUnblock(empresa, 'unblock')}
                                >
                                  <Unlock className="w-4 h-4 mr-2" />
                                  Desbloquear Empresa
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between p-4 border-t">
            <p className="text-sm text-slate-500">
              Página {currentPage} de {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Details Modal */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes da Empresa</DialogTitle>
          </DialogHeader>
          {selectedEmpresa && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-slate-500">Razão Social</label>
                  <p className="font-medium">{selectedEmpresa.razao_social || selectedEmpresa.nome}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">CNPJ</label>
                  <p className="font-medium">{selectedEmpresa.cnpj || '-'}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Email</label>
                  <p className="font-medium flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-400" />
                    {selectedEmpresa.email}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Telefone</label>
                  <p className="font-medium flex items-center gap-2">
                    <Phone className="w-4 h-4 text-slate-400" />
                    {selectedEmpresa.telefone || '-'}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Funcionários</label>
                  <p className="font-medium">{selectedEmpresa.num_funcionarios || 0}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Mensalidade</label>
                  <p className="font-medium text-emerald-600">
                    {formatCurrency((selectedEmpresa.num_funcionarios || 0) * 29.90)}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Dia de Vencimento</label>
                  <p className="font-medium">Dia {selectedEmpresa.dia_vencimento || 10}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Status</label>
                  <div className="mt-1">{getStatusBadge(selectedEmpresa.status)}</div>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Data de Cadastro</label>
                  <p className="font-medium">{formatDate(selectedEmpresa.created_at)}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Indicado por</label>
                  <p className="font-medium">{selectedEmpresa.indicado_por_nome || 'Cadastro direto'}</p>
                </div>
              </div>
              
              {selectedEmpresa.status === 'bloqueada' && selectedEmpresa.motivo_bloqueio && (
                <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                  <p className="text-sm text-red-600 font-medium">Motivo do Bloqueio:</p>
                  <p className="text-red-800">{selectedEmpresa.motivo_bloqueio}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetailsModal(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Block Modal */}
      <Dialog open={showBlockModal} onOpenChange={setShowBlockModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bloquear Empresa</DialogTitle>
            <DialogDescription>
              Esta ação irá bloquear o acesso da empresa à plataforma.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Motivo do Bloqueio</label>
              <Input
                placeholder="Ex: Inadimplência há mais de 30 dias"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBlockModal(false)}>
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => handleBlockUnblock(selectedEmpresa, 'block')}
            >
              <Lock className="w-4 h-4 mr-2" />
              Bloquear Empresa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminEmpresasClientes;

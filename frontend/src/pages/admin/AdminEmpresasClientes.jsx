import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  Building2, Search, Eye, Lock, Unlock, Calendar, Users, DollarSign, 
  AlertTriangle, CheckCircle, XCircle, MoreVertical, Mail, Phone,
  ArrowRight, TrendingUp, Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const API = process.env.REACT_APP_BACKEND_URL;

function AdminEmpresasClientes() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [data, setData] = useState({
    empresas_sem_indicacao: [],
    empresas_com_indicacao: [],
    stats_sem_indicacao: {},
    stats_com_indicacao: {},
    totais_gerais: {}
  });
  const [selectedEmpresa, setSelectedEmpresa] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusAction, setStatusAction] = useState('');
  const [statusReason, setStatusReason] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/admin/empresas-clientes-detalhado`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data);
    } catch (error) {
      console.error('Erro ao buscar empresas:', error);
      toast.error('Erro ao carregar empresas');
    } finally {
      setLoading(false);
    }
  };

  const handleChangeStatus = async (empresa, newStatus) => {
    try {
      await axios.post(
        `${API}/api/admin/empresas-clientes/${empresa._id}/change-status`,
        { status: newStatus, reason: statusReason },
        { headers: { Authorization: `Bearer ${token}` }}
      );
      
      toast.success(`Status alterado para ${newStatus}`);
      setShowStatusModal(false);
      setStatusReason('');
      fetchData();
    } catch (error) {
      toast.error('Erro ao alterar status');
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      ativa: { color: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle, label: 'Ativa' },
      pendente: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock, label: 'Pendente' },
      inadimplente: { color: 'bg-orange-100 text-orange-800 border-orange-200', icon: AlertTriangle, label: 'Inadimplente' },
      bloqueada: { color: 'bg-red-100 text-red-800 border-red-200', icon: XCircle, label: 'Bloqueada' }
    };
    const config = statusConfig[status] || statusConfig.pendente;
    const Icon = config.icon;
    
    return (
      <Badge className={`${config.color} border flex items-center gap-1`}>
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  };

  const filterEmpresas = (empresas) => {
    if (!searchTerm) return empresas;
    const term = searchTerm.toLowerCase();
    return empresas.filter(e => 
      (e.razao_social || '').toLowerCase().includes(term) ||
      (e.cnpj || '').toLowerCase().includes(term) ||
      (e.email || '').toLowerCase().includes(term)
    );
  };

  const empresasSemIndicacaoFiltradas = filterEmpresas(data.empresas_sem_indicacao || []);
  const empresasComIndicacaoFiltradas = filterEmpresas(data.empresas_com_indicacao || []);

  const stats_sem = data.stats_sem_indicacao || {};
  const stats_com = data.stats_com_indicacao || {};
  const totais = data.totais_gerais || {};

  const renderEmpresaRow = (empresa, index, isIndicada = false) => (
    <tr key={empresa._id} className="border-b hover:bg-slate-50">
      <td className="p-3 text-center font-medium text-slate-500">{index + 1}</td>
      <td className="p-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Building2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-slate-900 truncate">{empresa.razao_social}</p>
            <p className="text-xs text-slate-500">{empresa.email}</p>
          </div>
        </div>
      </td>
      <td className="p-3 text-sm text-slate-600">{empresa.cnpj || '-'}</td>
      <td className="p-3 text-center">
        <span className="inline-flex items-center gap-1">
          <Users className="w-3 h-3 text-slate-400" />
          {empresa.num_funcionarios}
        </span>
      </td>
      <td className="p-3 text-right font-medium text-slate-900">
        {formatCurrency(empresa.mensalidade)}
      </td>
      {isIndicada && (
        <>
          <td className="p-3 text-right font-medium text-amber-600">
            {formatCurrency(empresa.comissao)}
          </td>
          <td className="p-3 text-sm">
            <div>
              <p className="font-medium text-slate-700">{empresa.indicador_nome}</p>
              <p className="text-xs text-slate-500 capitalize">{empresa.indicador_tipo}</p>
            </div>
          </td>
        </>
      )}
      <td className="p-3">{getStatusBadge(empresa.status)}</td>
      <td className="p-3">
        <div className="flex items-center justify-center gap-1">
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
              <DropdownMenuItem
                className="text-green-600"
                onClick={() => handleChangeStatus(empresa, 'ativa')}
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Ativar
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-yellow-600"
                onClick={() => handleChangeStatus(empresa, 'pendente')}
              >
                <Clock className="w-4 h-4 mr-2" />
                Pendente
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-orange-600"
                onClick={() => handleChangeStatus(empresa, 'inadimplente')}
              >
                <AlertTriangle className="w-4 h-4 mr-2" />
                Inadimplente
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-red-600"
                onClick={() => handleChangeStatus(empresa, 'bloqueada')}
              >
                <Lock className="w-4 h-4 mr-2" />
                Bloquear
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </td>
    </tr>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100">
        <AdminSidebar />
        <div className="ml-64 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
            <p className="mt-4 text-slate-600">Carregando...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="admin-empresas-clientes">
      <AdminSidebar />
      
      <div className="ml-64">
        {/* Header */}
        <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Gestão de Empresas Clientes</h1>
            <p className="text-slate-500">Visão detalhada de todas as empresas com análise de receita</p>
          </div>
          <div className="relative w-80">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <Input
              placeholder="Buscar por nome, CNPJ ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </div>

      <div className="p-6 space-y-8">
        {/* SEÇÃO 1: Empresas SEM indicação */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Building2 className="w-6 h-6" />
              Empresas SEM Indicação (Captação Direta)
            </h2>
            <p className="text-blue-100 text-sm">Empresas que entraram sem indicação de parceiros ou representantes</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="p-3 text-center font-medium text-slate-600 w-12">#</th>
                  <th className="p-3 text-left font-medium text-slate-600">Empresa</th>
                  <th className="p-3 text-left font-medium text-slate-600">CNPJ</th>
                  <th className="p-3 text-center font-medium text-slate-600">Func.</th>
                  <th className="p-3 text-right font-medium text-slate-600">Mensalidade</th>
                  <th className="p-3 text-left font-medium text-slate-600">Status</th>
                  <th className="p-3 text-center font-medium text-slate-600 w-24">Ações</th>
                </tr>
              </thead>
              <tbody>
                {empresasSemIndicacaoFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      Nenhuma empresa sem indicação encontrada
                    </td>
                  </tr>
                ) : (
                  empresasSemIndicacaoFiltradas.map((empresa, index) => renderEmpresaRow(empresa, index, false))
                )}
              </tbody>
            </table>
          </div>
          
          {/* Resumo SEM indicação */}
          <div className="bg-blue-50 border-t border-blue-200 p-4">
            <div className="grid grid-cols-4 gap-4 text-sm">
              <div className="bg-white p-3 rounded-lg border border-blue-200">
                <p className="text-slate-500">Total de Empresas</p>
                <p className="text-2xl font-bold text-blue-700">{stats_sem.total || 0}</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-green-200">
                <p className="text-slate-500">{stats_sem.ativas || 0} Ativas</p>
                <p className="text-xl font-bold text-green-600">{formatCurrency(stats_sem.receita_ativas)}</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-orange-200">
                <p className="text-slate-500">{stats_sem.inadimplentes || 0} Inadimplentes</p>
                <p className="text-xl font-bold text-orange-600">{formatCurrency(stats_sem.receita_inadimplentes)}</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-red-200">
                <p className="text-slate-500">{stats_sem.bloqueadas || 0} Bloqueadas</p>
                <p className="text-xl font-bold text-red-600">{formatCurrency(stats_sem.receita_bloqueadas)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* SEÇÃO 2: Empresas COM indicação */}
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Users className="w-6 h-6" />
              Empresas COM Indicação (Parceiros/Representantes)
            </h2>
            <p className="text-emerald-100 text-sm">Empresas indicadas por parceiros - comissão de 25%</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="p-3 text-center font-medium text-slate-600 w-12">#</th>
                  <th className="p-3 text-left font-medium text-slate-600">Empresa</th>
                  <th className="p-3 text-left font-medium text-slate-600">CNPJ</th>
                  <th className="p-3 text-center font-medium text-slate-600">Func.</th>
                  <th className="p-3 text-right font-medium text-slate-600">Mensalidade</th>
                  <th className="p-3 text-right font-medium text-slate-600">Comissão (25%)</th>
                  <th className="p-3 text-left font-medium text-slate-600">Indicador</th>
                  <th className="p-3 text-left font-medium text-slate-600">Status</th>
                  <th className="p-3 text-center font-medium text-slate-600 w-24">Ações</th>
                </tr>
              </thead>
              <tbody>
                {empresasComIndicacaoFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-500">
                      Nenhuma empresa com indicação encontrada
                    </td>
                  </tr>
                ) : (
                  empresasComIndicacaoFiltradas.map((empresa, index) => renderEmpresaRow(empresa, index, true))
                )}
              </tbody>
            </table>
          </div>
          
          {/* Resumo COM indicação */}
          <div className="bg-emerald-50 border-t border-emerald-200 p-4">
            <div className="grid grid-cols-5 gap-4 text-sm">
              <div className="bg-white p-3 rounded-lg border border-emerald-200">
                <p className="text-slate-500">Total Indicadas</p>
                <p className="text-2xl font-bold text-emerald-700">{stats_com.total || 0}</p>
                <p className="text-xs text-slate-400">
                  {stats_com.por_representante || 0} representantes, {stats_com.por_parceiro || 0} parceiros
                </p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-green-200">
                <p className="text-slate-500">{stats_com.ativas || 0} Ativas</p>
                <p className="text-lg font-bold text-green-600">{formatCurrency(stats_com.receita_ativas)}</p>
                <p className="text-xs text-amber-600">-{formatCurrency(stats_com.total_comissoes_ativas)} comissão</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-orange-200">
                <p className="text-slate-500">{stats_com.inadimplentes || 0} Inadimplentes</p>
                <p className="text-lg font-bold text-orange-600">{formatCurrency(stats_com.receita_inadimplentes)}</p>
                <p className="text-xs text-amber-600">-{formatCurrency(stats_com.total_comissoes_inadimplentes)} comissão</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-red-200">
                <p className="text-slate-500">{stats_com.bloqueadas || 0} Bloqueadas</p>
                <p className="text-lg font-bold text-red-600">{formatCurrency(stats_com.receita_bloqueadas)}</p>
                <p className="text-xs text-amber-600">-{formatCurrency(stats_com.total_comissoes_bloqueadas)} comissão</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-amber-200">
                <p className="text-slate-500">Total Comissões</p>
                <p className="text-xl font-bold text-amber-600">{formatCurrency(totais.total_comissoes)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* TOTAIS CONSOLIDADOS */}
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-xl shadow-lg p-6 text-white">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <TrendingUp className="w-6 h-6" />
            Totais Consolidados - Receita Líquida (já descontadas as comissões)
          </h3>
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white/10 backdrop-blur p-4 rounded-lg">
              <p className="text-slate-300">Total de Empresas</p>
              <p className="text-3xl font-bold">{totais.total_empresas || 0}</p>
              <p className="text-xs text-slate-400">{stats_sem.total || 0} diretas + {stats_com.total || 0} indicadas</p>
            </div>
            <div className="bg-green-500/20 border border-green-500/30 p-4 rounded-lg">
              <p className="text-green-300">Receita Líquida ATIVAS</p>
              <p className="text-2xl font-bold text-green-400">{formatCurrency(totais.receita_liquida_ativas)}</p>
              <p className="text-xs text-green-300/70">Bruto: {formatCurrency(totais.receita_total_ativas)}</p>
            </div>
            <div className="bg-orange-500/20 border border-orange-500/30 p-4 rounded-lg">
              <p className="text-orange-300">Receita Líquida INADIMPLENTES</p>
              <p className="text-2xl font-bold text-orange-400">{formatCurrency(totais.receita_liquida_inadimplentes)}</p>
              <p className="text-xs text-orange-300/70">Bruto: {formatCurrency(totais.receita_total_inadimplentes)}</p>
            </div>
            <div className="bg-red-500/20 border border-red-500/30 p-4 rounded-lg">
              <p className="text-red-300">Receita Líquida BLOQUEADAS</p>
              <p className="text-2xl font-bold text-red-400">{formatCurrency(totais.receita_liquida_bloqueadas)}</p>
              <p className="text-xs text-red-300/70">Bruto: {formatCurrency(totais.receita_total_bloqueadas)}</p>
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
                  <p className="font-medium">{selectedEmpresa.razao_social}</p>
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
                  <p className="font-medium">{selectedEmpresa.num_funcionarios}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Mensalidade</label>
                  <p className="font-medium text-emerald-600">{formatCurrency(selectedEmpresa.mensalidade)}</p>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Status</label>
                  <div className="mt-1">{getStatusBadge(selectedEmpresa.status)}</div>
                </div>
                <div>
                  <label className="text-sm text-slate-500">Localização</label>
                  <p className="font-medium">{selectedEmpresa.cidade || '-'} / {selectedEmpresa.estado || '-'}</p>
                </div>
                {selectedEmpresa.indicador_nome && (
                  <>
                    <div>
                      <label className="text-sm text-slate-500">Indicado por</label>
                      <p className="font-medium">{selectedEmpresa.indicador_nome}</p>
                    </div>
                    <div>
                      <label className="text-sm text-slate-500">Comissão (25%)</label>
                      <p className="font-medium text-amber-600">{formatCurrency(selectedEmpresa.comissao)}</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetailsModal(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}

export default AdminEmpresasClientes;

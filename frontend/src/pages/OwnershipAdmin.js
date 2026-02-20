import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  Users, Building2, Target, Clock, AlertTriangle, CheckCircle2,
  RefreshCw, ArrowRight, Search, Filter, LogOut, BarChart3,
  Shield, Calendar, XCircle, Zap, Bell, DollarSign, FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function OwnershipAdmin() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [expiringItems, setExpiringItems] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [representatives, setRepresentatives] = useState([]);
  const [contabilidades, setContabilidades] = useState([]);
  const [reassignForm, setReassignForm] = useState({
    new_rep_owner_id: '',
    new_accounting_owner_id: '',
    reason: ''
  });
  const [expirationDays, setExpirationDays] = useState(7);

  useEffect(() => {
    fetchData();
  }, [expirationDays]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, expiringRes, logsRes, repsRes, contsRes] = await Promise.all([
        axios.get(`${API}/ownership/stats`),
        axios.get(`${API}/ownership/expiring-soon?days=${expirationDays}`),
        axios.get(`${API}/ownership/audit-logs?limit=20`),
        axios.get(`${API}/representantes/admin/list`),
        axios.get(`${API}/contabilidades`)
      ]);
      setStats(statsRes.data);
      setExpiringItems(expiringRes.data.items || []);
      setAuditLogs(logsRes.data);
      setRepresentatives(repsRes.data.representantes || []);
      setContabilidades(contsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const runExpirationCheck = async () => {
    try {
      const response = await axios.post(`${API}/ownership/expire-check`);
      toast.success(`Verificação concluída: ${response.data.results.total_expired} registros expirados`);
      fetchData();
    } catch (error) {
      console.error('Error running expiration check:', error);
      toast.error('Erro ao executar verificação');
    }
  };

  const openReassignModal = (item) => {
    setSelectedItem(item);
    setReassignForm({
      new_rep_owner_id: item.rep_owner_id || '',
      new_accounting_owner_id: item.accounting_owner_id || '',
      reason: ''
    });
    setShowReassignModal(true);
  };

  const handleReassign = async (e) => {
    e.preventDefault();
    if (!reassignForm.reason.trim()) {
      toast.error('Motivo é obrigatório');
      return;
    }

    try {
      await axios.post(
        `${API}/ownership/reassign/${selectedItem.entity_type}/${selectedItem.id}`,
        {
          new_rep_owner_id: reassignForm.new_rep_owner_id || null,
          new_accounting_owner_id: reassignForm.new_accounting_owner_id || null,
          reason: reassignForm.reason
        }
      );
      toast.success('Ownership reatribuído com sucesso');
      setShowReassignModal(false);
      fetchData();
    } catch (error) {
      console.error('Error reassigning ownership:', error);
      toast.error(error.response?.data?.detail || 'Erro ao reatribuir ownership');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { bg: 'bg-gray-100', text: 'text-gray-700', label: 'Pendente' },
      active: { bg: 'bg-green-100', text: 'text-green-700', label: 'Ativo' },
      expired: { bg: 'bg-red-100', text: 'text-red-700', label: 'Expirado' },
      converted: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Convertido' }
    };
    const badge = badges[status] || badges.pending;
    return (
      <span className={`px-2 py-1 rounded-full text-xs ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  const getEntityTypeBadge = (type) => {
    const types = {
      empresa: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Empresa' },
      lead_empresa: { bg: 'bg-cyan-100', text: 'text-cyan-700', label: 'Lead Empresa' },
      lead_contabilidade: { bg: 'bg-green-100', text: 'text-green-700', label: 'Lead Contab.' },
      lead_representante: { bg: 'bg-purple-100', text: 'text-purple-700', label: 'Lead Rep.' }
    };
    const badge = types[type] || types.empresa;
    return (
      <span className={`px-2 py-1 rounded-full text-xs ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const totals = stats?.totals || {};

  return (
    <div className="min-h-screen bg-slate-100" data-testid="ownership-admin-page">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">NR-1 SOCIAL</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <BarChart3 className="h-4 w-4 inline mr-2" />
              Dashboard
            </Link>
            <Link to="/crm" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Users className="h-4 w-4 inline mr-2" />
              CRM / Pipeline
            </Link>
            <Link to="/automation" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Zap className="h-4 w-4 inline mr-2" />
              Automação
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              <Target className="h-4 w-4 inline mr-2" />
              Ownership
            </a>
            <Link to="/inadimplencia" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <AlertTriangle className="h-4 w-4 inline mr-2" />
              Inadimplência
            </Link>
            <Link to="/resgates" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <DollarSign className="h-4 w-4 inline mr-2" />
              Resgates
            </Link>
            <Link to="/admin/emails" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Bell className="h-4 w-4 inline mr-2" />
              Emails
            </Link>
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Home Pública
            </Link>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
          </div>
          <Button onClick={logout} variant="outline" className="w-full text-white border-slate-700 hover:bg-slate-800">
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-semibold text-slate-900">Gestão de Ownership</h2>
            <p className="text-slate-600">Gerencie ownership de leads e empresas (regra dos 30 dias)</p>
          </div>
          <Button onClick={runExpirationCheck} variant="outline" data-testid="run-expiration-btn">
            <RefreshCw className="h-4 w-4 mr-2" />
            Verificar Expirações
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-5 w-5 text-gray-500" />
              <span className="text-sm text-slate-600">Pendentes</span>
            </div>
            <p className="text-2xl font-bold text-gray-600">{totals.pending || 0}</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              <span className="text-sm text-slate-600">Ativos</span>
            </div>
            <p className="text-2xl font-bold text-green-600">{totals.active || 0}</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <XCircle className="h-5 w-5 text-red-500" />
              <span className="text-sm text-slate-600">Expirados</span>
            </div>
            <p className="text-2xl font-bold text-red-600">{totals.expired || 0}</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-5 w-5 text-blue-500" />
              <span className="text-sm text-slate-600">Convertidos</span>
            </div>
            <p className="text-2xl font-bold text-blue-600">{totals.converted || 0}</p>
          </div>

          <div className="bg-white p-4 rounded-xl border border-orange-200 shadow-sm bg-orange-50">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              <span className="text-sm text-orange-700">Expirando em 7 dias</span>
            </div>
            <p className="text-2xl font-bold text-orange-600">{totals.expiring_7_days || 0}</p>
          </div>
        </div>

        <Tabs defaultValue="expiring" className="space-y-4">
          <TabsList>
            <TabsTrigger value="expiring">Expirando em Breve</TabsTrigger>
            <TabsTrigger value="audit">Log de Auditoria</TabsTrigger>
            <TabsTrigger value="stats">Estatísticas Detalhadas</TabsTrigger>
          </TabsList>

          {/* Expiring Soon Tab */}
          <TabsContent value="expiring">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Leads/Empresas com Ownership Expirando</h3>
                <div className="flex items-center gap-2">
                  <Label className="text-sm">Exibir expirando em:</Label>
                  <select
                    value={expirationDays}
                    onChange={(e) => setExpirationDays(parseInt(e.target.value))}
                    className="border border-slate-300 rounded px-3 py-1 text-sm"
                  >
                    <option value={3}>3 dias</option>
                    <option value={7}>7 dias</option>
                    <option value={14}>14 dias</option>
                    <option value={30}>30 dias</option>
                  </select>
                </div>
              </div>

              {expiringItems.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <CheckCircle2 className="h-12 w-12 mx-auto mb-2 text-green-500" />
                  <p>Nenhum lead/empresa expirando nos próximos {expirationDays} dias</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="text-left p-3 text-sm font-semibold text-slate-600">Tipo</th>
                        <th className="text-left p-3 text-sm font-semibold text-slate-600">Nome</th>
                        <th className="text-left p-3 text-sm font-semibold text-slate-600">Email</th>
                        <th className="text-left p-3 text-sm font-semibold text-slate-600">Dias Restantes</th>
                        <th className="text-left p-3 text-sm font-semibold text-slate-600">Rep. Owner</th>
                        <th className="text-left p-3 text-sm font-semibold text-slate-600">Cont. Owner</th>
                        <th className="text-center p-3 text-sm font-semibold text-slate-600">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expiringItems.map((item) => (
                        <tr key={item.id} className="border-t border-slate-100 hover:bg-slate-50">
                          <td className="p-3">{getEntityTypeBadge(item.entity_type)}</td>
                          <td className="p-3 font-medium">
                            {item.name || item.empresa || item.responsavel || item.nome}
                          </td>
                          <td className="p-3 text-sm text-slate-600">{item.email}</td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              item.days_remaining <= 3 ? 'bg-red-100 text-red-700' :
                              item.days_remaining <= 7 ? 'bg-orange-100 text-orange-700' :
                              'bg-yellow-100 text-yellow-700'
                            }`}>
                              {item.days_remaining} dias
                            </span>
                          </td>
                          <td className="p-3 text-sm text-slate-600">
                            {item.rep_owner_id ? item.rep_owner_id.substring(0, 8) + '...' : '-'}
                          </td>
                          <td className="p-3 text-sm text-slate-600">
                            {item.accounting_owner_id ? item.accounting_owner_id.substring(0, 8) + '...' : '-'}
                          </td>
                          <td className="p-3 text-center">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openReassignModal(item)}
                              data-testid={`reassign-btn-${item.id}`}
                            >
                              Reatribuir
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Audit Log Tab */}
          <TabsContent value="audit">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-4">Histórico de Reatribuições</h3>
              
              {auditLogs.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <FileText className="h-12 w-12 mx-auto mb-2 text-slate-400" />
                  <p>Nenhuma reatribuição realizada</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{log.entity_name}</span>
                          {getEntityTypeBadge(log.entity_type)}
                        </div>
                        <span className="text-sm text-slate-500">
                          {new Date(log.created_at).toLocaleString('pt-BR')}
                        </span>
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-4 mb-2">
                        <div>
                          <p className="text-xs text-slate-500 mb-1">Representante Owner</p>
                          <p className="text-sm">
                            {log.old_rep_owner_name || 'N/A'} → {log.new_rep_owner_name || 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 mb-1">Contabilidade Owner</p>
                          <p className="text-sm">
                            {log.old_accounting_owner_name || 'N/A'} → {log.new_accounting_owner_name || 'N/A'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="mt-2 pt-2 border-t border-slate-200">
                        <p className="text-sm text-slate-600">
                          <strong>Motivo:</strong> {log.reason}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Por: {log.performed_by_email}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Detailed Stats Tab */}
          <TabsContent value="stats">
            <div className="grid md:grid-cols-2 gap-6">
              {stats && Object.entries(stats).filter(([key]) => key !== 'totals' && key !== 'recent_reassignments_30_days').map(([key, value]) => (
                <div key={key} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                  <h3 className="text-lg font-semibold mb-4 capitalize">
                    {key.replace(/_/g, ' ')}
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Pendentes</span>
                      <span className="font-medium text-gray-600">{value.pending || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Ativos</span>
                      <span className="font-medium text-green-600">{value.active || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Expirados</span>
                      <span className="font-medium text-red-600">{value.expired || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">Convertidos</span>
                      <span className="font-medium text-blue-600">{value.converted || 0}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="text-orange-600">Expirando em 7 dias</span>
                      <span className="font-medium text-orange-600">{value.expiring_7_days || 0}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-6 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-2">Reatribuições nos últimos 30 dias</h3>
              <p className="text-3xl font-bold text-purple-600">
                {stats?.recent_reassignments_30_days || 0}
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Reassign Modal */}
      <Dialog open={showReassignModal} onOpenChange={setShowReassignModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Reatribuir Ownership</DialogTitle>
          </DialogHeader>
          
          {selectedItem && (
            <form onSubmit={handleReassign} className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="font-medium">
                  {selectedItem.name || selectedItem.empresa || selectedItem.responsavel || selectedItem.nome}
                </p>
                <p className="text-sm text-slate-600">{selectedItem.email}</p>
                <div className="mt-2">{getEntityTypeBadge(selectedItem.entity_type)}</div>
              </div>

              <div>
                <Label htmlFor="new-rep-owner">Novo Representante Owner</Label>
                <select
                  id="new-rep-owner"
                  value={reassignForm.new_rep_owner_id}
                  onChange={(e) => setReassignForm({ ...reassignForm, new_rep_owner_id: e.target.value })}
                  className="w-full border border-slate-300 rounded-md p-2 mt-1"
                >
                  <option value="">-- Nenhum --</option>
                  {representatives.map((rep) => (
                    <option key={rep.id} value={rep.id}>
                      {rep.name} ({rep.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="new-cont-owner">Nova Contabilidade Owner</Label>
                <select
                  id="new-cont-owner"
                  value={reassignForm.new_accounting_owner_id}
                  onChange={(e) => setReassignForm({ ...reassignForm, new_accounting_owner_id: e.target.value })}
                  className="w-full border border-slate-300 rounded-md p-2 mt-1"
                >
                  <option value="">-- Nenhum --</option>
                  {contabilidades.map((cont) => (
                    <option key={cont.id} value={cont.id}>
                      {cont.name} ({cont.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="reason">Motivo da Reatribuição *</Label>
                <textarea
                  id="reason"
                  value={reassignForm.reason}
                  onChange={(e) => setReassignForm({ ...reassignForm, reason: e.target.value })}
                  className="w-full border border-slate-300 rounded-md p-2 mt-1"
                  rows={3}
                  placeholder="Informe o motivo da reatribuição (obrigatório para auditoria)"
                  required
                />
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-sm text-yellow-800">
                  <AlertTriangle className="h-4 w-4 inline mr-1" />
                  Esta ação será registrada no log de auditoria. Não é possível reatribuir leads que já são clientes pagantes.
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowReassignModal(false)}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1" data-testid="confirm-reassign-btn">
                  Confirmar Reatribuição
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default OwnershipAdmin;

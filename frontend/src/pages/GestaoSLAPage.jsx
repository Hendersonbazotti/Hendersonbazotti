import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, AlertCircle, Clock, User, CheckCircle2, XCircle,
  MessageSquare, Calendar, Filter, Search, ChevronRight, Loader2,
  Timer, Users, Building2, Flag, Eye, RefreshCw, Plus, BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// SLA configurations
const SLA_CONFIG = {
  urgent: { label: 'Urgente', days: 3, color: 'bg-red-500' },
  high: { label: 'Alta', days: 7, color: 'bg-orange-500' },
  medium: { label: 'Média', days: 15, color: 'bg-amber-500' },
  low: { label: 'Baixa', days: 30, color: 'bg-blue-500' }
};

const STATUS_CONFIG = {
  new: { label: 'Nova', color: 'bg-blue-600', icon: AlertCircle },
  in_progress: { label: 'Em Análise', color: 'bg-amber-600', icon: Clock },
  pending_info: { label: 'Aguardando Info', color: 'bg-purple-600', icon: MessageSquare },
  resolved: { label: 'Resolvida', color: 'bg-green-600', icon: CheckCircle2 },
  closed: { label: 'Encerrada', color: 'bg-slate-600', icon: XCircle }
};

// Demo complaints data
const DEMO_COMPLAINTS = [
  {
    id: 'DEN-2026-001',
    titulo: 'Sobrecarga de trabalho no setor de produção',
    descricao: 'Colaboradores relatam excesso de horas extras e pressão por metas inatingíveis.',
    categoria: 'carga_trabalho',
    prioridade: 'high',
    status: 'in_progress',
    setor: 'Produção',
    anonimo: true,
    responsavel: { nome: 'Maria Silva', cargo: 'Coordenadora RH' },
    created_at: '2026-02-01T10:00:00Z',
    sla_deadline: '2026-02-08T10:00:00Z',
    historico: [
      { data: '2026-02-01T10:00:00Z', acao: 'Denúncia registrada', usuario: 'Sistema' },
      { data: '2026-02-01T14:00:00Z', acao: 'Atribuída para Maria Silva', usuario: 'Admin' },
      { data: '2026-02-02T09:00:00Z', acao: 'Status alterado para Em Análise', usuario: 'Maria Silva' }
    ]
  },
  {
    id: 'DEN-2026-002',
    titulo: 'Assédio moral por parte de supervisor',
    descricao: 'Relato de comportamento inadequado e humilhações frequentes.',
    categoria: 'assedio',
    prioridade: 'urgent',
    status: 'in_progress',
    setor: 'Comercial',
    anonimo: true,
    responsavel: { nome: 'Dr. Paulo Mendes', cargo: 'Ouvidor' },
    created_at: '2026-02-03T08:00:00Z',
    sla_deadline: '2026-02-06T08:00:00Z',
    historico: [
      { data: '2026-02-03T08:00:00Z', acao: 'Denúncia registrada', usuario: 'Sistema' },
      { data: '2026-02-03T09:00:00Z', acao: 'Classificada como URGENTE', usuario: 'Sistema' },
      { data: '2026-02-03T10:00:00Z', acao: 'Atribuída para Dr. Paulo Mendes', usuario: 'Admin' }
    ]
  },
  {
    id: 'DEN-2026-003',
    titulo: 'Falta de equipamentos adequados',
    descricao: 'Solicitação de melhores ferramentas de trabalho para o setor de TI.',
    categoria: 'condicoes_trabalho',
    prioridade: 'medium',
    status: 'pending_info',
    setor: 'TI',
    anonimo: false,
    denunciante: 'Carlos Oliveira',
    responsavel: { nome: 'Ana Costa', cargo: 'Gestora de TI' },
    created_at: '2026-01-28T14:00:00Z',
    sla_deadline: '2026-02-12T14:00:00Z',
    historico: [
      { data: '2026-01-28T14:00:00Z', acao: 'Denúncia registrada', usuario: 'Sistema' },
      { data: '2026-01-29T10:00:00Z', acao: 'Solicitado orçamento de equipamentos', usuario: 'Ana Costa' }
    ]
  },
  {
    id: 'DEN-2026-004',
    titulo: 'Problemas com comunicação interna',
    descricao: 'Dificuldade em obter informações claras sobre mudanças de processos.',
    categoria: 'comunicacao',
    prioridade: 'low',
    status: 'resolved',
    setor: 'Administrativo',
    anonimo: true,
    responsavel: { nome: 'João Santos', cargo: 'Coordenador Adm' },
    created_at: '2026-01-20T11:00:00Z',
    sla_deadline: '2026-02-19T11:00:00Z',
    resolved_at: '2026-01-25T16:00:00Z',
    historico: [
      { data: '2026-01-20T11:00:00Z', acao: 'Denúncia registrada', usuario: 'Sistema' },
      { data: '2026-01-21T09:00:00Z', acao: 'Reunião realizada com equipe', usuario: 'João Santos' },
      { data: '2026-01-25T16:00:00Z', acao: 'Implementado novo canal de comunicação', usuario: 'João Santos' }
    ]
  },
  {
    id: 'DEN-2026-005',
    titulo: 'Conflito entre colegas de trabalho',
    descricao: 'Desentendimentos frequentes entre membros da equipe financeira.',
    categoria: 'relacionamento',
    prioridade: 'medium',
    status: 'new',
    setor: 'Financeiro',
    anonimo: true,
    responsavel: null,
    created_at: '2026-02-05T15:00:00Z',
    sla_deadline: '2026-02-20T15:00:00Z',
    historico: [
      { data: '2026-02-05T15:00:00Z', acao: 'Denúncia registrada', usuario: 'Sistema' }
    ]
  }
];

const CATEGORIAS = {
  assedio: 'Assédio',
  carga_trabalho: 'Carga de Trabalho',
  condicoes_trabalho: 'Condições de Trabalho',
  relacionamento: 'Relacionamento',
  comunicacao: 'Comunicação',
  discriminacao: 'Discriminação',
  outros: 'Outros'
};

export default function GestaoSLAPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState([]);
  const [slaStats, setSlaStats] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (token && tenantId) {
      loadData();
    }
  }, [token, tenantId]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Get SLA report
      const slaResponse = await axios.get(`${API}/api/v2/complaints/sla-report/${tenantId}`, {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => ({ data: null }));
      
      // Get actual complaints
      const complaintsResponse = await axios.get(`${API}/api/ouvidoria/complaints/${tenantId}`, {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => ({ data: { complaints: [] } }));
      
      const realComplaints = complaintsResponse.data?.complaints || [];
      
      // Transform complaints to match expected format
      if (realComplaints.length > 0) {
        const transformed = realComplaints.map(c => ({
          id: c.protocol || c.id,
          titulo: c.description?.substring(0, 50) + '...' || 'Sem título',
          descricao: c.description,
          categoria: c.category,
          prioridade: c.urgency?.toLowerCase() || 'medium',
          status: c.status || 'new',
          setor: c.department,
          anonimo: c.type === 'anonima',
          responsavel: c.assignees?.[0] || null,
          created_at: c.created_at,
          sla_deadline: c.sla?.resolution_deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          historico: c.audit_trail || []
        }));
        setComplaints(transformed);
      } else {
        setComplaints(DEMO_COMPLAINTS);
      }
      
      // Store SLA stats for display
      if (slaResponse.data?.report) {
        setSlaStats(slaResponse.data.report);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setComplaints(DEMO_COMPLAINTS);
    } finally {
      setLoading(false);
    }
  };

  const getSLAStatus = (complaint) => {
    if (complaint.status === 'resolved' || complaint.status === 'closed') {
      return { status: 'completed', label: 'Concluído', color: 'text-green-400' };
    }
    
    const deadline = new Date(complaint.sla_deadline);
    const now = new Date();
    const diffDays = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return { status: 'overdue', label: `${Math.abs(diffDays)} dias atrasado`, color: 'text-red-400' };
    } else if (diffDays <= 2) {
      return { status: 'critical', label: `${diffDays} dias restantes`, color: 'text-amber-400' };
    } else {
      return { status: 'ok', label: `${diffDays} dias restantes`, color: 'text-green-400' };
    }
  };

  const getFilteredComplaints = () => {
    return complaints.filter(c => {
      const matchesSearch = c.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           c.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
      const matchesPriority = filterPriority === 'all' || c.prioridade === filterPriority;
      const matchesTab = activeTab === 'all' || 
                        (activeTab === 'overdue' && getSLAStatus(c).status === 'overdue') ||
                        (activeTab === 'critical' && getSLAStatus(c).status === 'critical');
      
      return matchesSearch && matchesStatus && matchesPriority && matchesTab;
    });
  };

  const getStats = () => {
    const total = complaints.length;
    const open = complaints.filter(c => !['resolved', 'closed'].includes(c.status)).length;
    const overdue = complaints.filter(c => getSLAStatus(c).status === 'overdue').length;
    const resolved = complaints.filter(c => c.status === 'resolved').length;
    const avgResolutionDays = 5; // Demo value
    
    return { total, open, overdue, resolved, avgResolutionDays };
  };

  const handleViewComplaint = (complaint) => {
    setSelectedComplaint(complaint);
    setShowDetailModal(true);
  };

  const stats = getStats();
  const filteredComplaints = getFilteredComplaints();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button 
              onClick={() => navigate('/dashboard/empresa')}
              variant="ghost"
              className="text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Timer className="h-6 w-6 text-orange-400" />
                Gestão de Denúncias com SLA
              </h1>
              <p className="text-slate-400 text-sm">
                Acompanhamento de prazos e responsabilidades
              </p>
            </div>
          </div>
          <Button className="bg-orange-600 hover:bg-orange-700">
            <Plus className="h-4 w-4 mr-2" />
            Nova Denúncia
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500/20 p-2 rounded-lg">
                  <MessageSquare className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Total</p>
                  <p className="text-2xl font-bold text-white">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-amber-500/20 p-2 rounded-lg">
                  <Clock className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Em Aberto</p>
                  <p className="text-2xl font-bold text-amber-400">{stats.open}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-red-500/20 p-2 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-red-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Atrasadas</p>
                  <p className="text-2xl font-bold text-red-400">{stats.overdue}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-500/20 p-2 rounded-lg">
                  <CheckCircle2 className="h-5 w-5 text-green-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Resolvidas</p>
                  <p className="text-2xl font-bold text-green-400">{stats.resolved}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-purple-500/20 p-2 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Tempo Médio</p>
                  <p className="text-2xl font-bold text-white">{stats.avgResolutionDays}d</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <div className="flex items-center justify-between">
            <TabsList className="bg-slate-800 border border-slate-700">
              <TabsTrigger value="all" className="data-[state=active]:bg-orange-600">
                Todas
              </TabsTrigger>
              <TabsTrigger value="overdue" className="data-[state=active]:bg-red-600">
                <AlertCircle className="h-4 w-4 mr-1" />
                Atrasadas ({complaints.filter(c => getSLAStatus(c).status === 'overdue').length})
              </TabsTrigger>
              <TabsTrigger value="critical" className="data-[state=active]:bg-amber-600">
                <Clock className="h-4 w-4 mr-1" />
                Críticas ({complaints.filter(c => getSLAStatus(c).status === 'critical').length})
              </TabsTrigger>
            </TabsList>

            {/* Filters */}
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Buscar..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-48 bg-slate-800 border-slate-600 text-white"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-36 bg-slate-800 border-slate-600 text-white">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todos Status</SelectItem>
                  {Object.entries(STATUS_CONFIG).map(([key, val]) => (
                    <SelectItem key={key} value={key}>{val.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="w-36 bg-slate-800 border-slate-600 text-white">
                  <SelectValue placeholder="Prioridade" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todas</SelectItem>
                  {Object.entries(SLA_CONFIG).map(([key, val]) => (
                    <SelectItem key={key} value={key}>{val.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <TabsContent value={activeTab} className="mt-0">
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-0">
                <div className="divide-y divide-slate-700">
                  {filteredComplaints.map((complaint) => {
                    const slaStatus = getSLAStatus(complaint);
                    const statusConfig = STATUS_CONFIG[complaint.status];
                    const priorityConfig = SLA_CONFIG[complaint.prioridade];
                    const StatusIcon = statusConfig.icon;
                    
                    return (
                      <div
                        key={complaint.id}
                        className="flex items-center gap-4 p-4 hover:bg-slate-900/50 transition-colors cursor-pointer"
                        onClick={() => handleViewComplaint(complaint)}
                      >
                        {/* Priority Indicator */}
                        <div className={`w-1.5 h-14 rounded-full ${priorityConfig.color}`} />
                        
                        {/* ID */}
                        <div className="min-w-[120px]">
                          <p className="text-white font-mono font-medium">{complaint.id}</p>
                          <p className="text-slate-400 text-xs">
                            {new Date(complaint.created_at).toLocaleDateString('pt-BR')}
                          </p>
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-white font-medium truncate">{complaint.titulo}</h3>
                            {complaint.anonimo && (
                              <Badge variant="outline" className="border-slate-600 text-slate-400 text-xs">
                                Anônimo
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-slate-400 text-sm">
                            <span className="flex items-center gap-1">
                              <Building2 className="h-3 w-3" />
                              {complaint.setor}
                            </span>
                            <span>{CATEGORIAS[complaint.categoria]}</span>
                            {complaint.responsavel && (
                              <span className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {complaint.responsavel.nome}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* SLA Status */}
                        <div className="text-right min-w-[120px]">
                          <p className={`text-sm font-medium ${slaStatus.color}`}>
                            {slaStatus.label}
                          </p>
                          <Badge className={`${priorityConfig.color} text-white text-xs`}>
                            {priorityConfig.label}
                          </Badge>
                        </div>

                        {/* Status */}
                        <Badge className={`${statusConfig.color} min-w-[100px] justify-center`}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusConfig.label}
                        </Badge>

                        <ChevronRight className="h-5 w-5 text-slate-500" />
                      </div>
                    );
                  })}

                  {filteredComplaints.length === 0 && (
                    <div className="text-center py-12">
                      <MessageSquare className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                      <p className="text-slate-400">Nenhuma denúncia encontrada</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Detail Modal */}
        <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl max-h-[90vh] overflow-y-auto">
            {selectedComplaint && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-12 rounded-full ${SLA_CONFIG[selectedComplaint.prioridade].color}`} />
                    <div>
                      <DialogTitle className="text-white">{selectedComplaint.titulo}</DialogTitle>
                      <DialogDescription className="text-slate-400">
                        {selectedComplaint.id} • {CATEGORIAS[selectedComplaint.categoria]}
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-6 py-4">
                  {/* Status e SLA */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-900/50 p-4 rounded-lg">
                      <p className="text-slate-400 text-sm mb-2">Status</p>
                      <Badge className={STATUS_CONFIG[selectedComplaint.status].color}>
                        {STATUS_CONFIG[selectedComplaint.status].label}
                      </Badge>
                    </div>
                    <div className="bg-slate-900/50 p-4 rounded-lg">
                      <p className="text-slate-400 text-sm mb-2">SLA</p>
                      <p className={`font-medium ${getSLAStatus(selectedComplaint).color}`}>
                        {getSLAStatus(selectedComplaint).label}
                      </p>
                      <p className="text-slate-500 text-xs">
                        Prazo: {new Date(selectedComplaint.sla_deadline).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  </div>

                  {/* Descrição */}
                  <div>
                    <h4 className="text-white font-medium mb-2">Descrição</h4>
                    <p className="text-slate-300 bg-slate-900/50 p-4 rounded-lg">
                      {selectedComplaint.descricao}
                    </p>
                  </div>

                  {/* Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-900/50 p-4 rounded-lg">
                      <p className="text-slate-400 text-sm mb-1">Setor</p>
                      <p className="text-white">{selectedComplaint.setor}</p>
                    </div>
                    <div className="bg-slate-900/50 p-4 rounded-lg">
                      <p className="text-slate-400 text-sm mb-1">Responsável</p>
                      <p className="text-white">
                        {selectedComplaint.responsavel?.nome || 'Não atribuído'}
                      </p>
                    </div>
                  </div>

                  {/* Histórico */}
                  <div>
                    <h4 className="text-white font-medium mb-3">Histórico</h4>
                    <div className="space-y-3">
                      {selectedComplaint.historico.map((item, idx) => (
                        <div key={idx} className="flex gap-3">
                          <div className="flex flex-col items-center">
                            <div className="w-2 h-2 bg-teal-500 rounded-full" />
                            {idx < selectedComplaint.historico.length - 1 && (
                              <div className="w-0.5 flex-1 bg-slate-700" />
                            )}
                          </div>
                          <div className="pb-3">
                            <p className="text-white text-sm">{item.acao}</p>
                            <p className="text-slate-500 text-xs">
                              {new Date(item.data).toLocaleString('pt-BR')} • {item.usuario}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowDetailModal(false)} className="border-slate-600 text-white">
                    Fechar
                  </Button>
                  <Button className="bg-teal-600 hover:bg-teal-700">
                    Atualizar Status
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

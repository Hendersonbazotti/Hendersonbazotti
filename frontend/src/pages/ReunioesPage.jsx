import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  Calendar, Plus, Search, Filter, Clock, Users, AlertTriangle,
  CheckCircle2, AlertCircle, FileText, ChevronRight, ArrowLeft,
  Building2, Play, Eye, Edit2, Send, Trash2, Target, BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Alert,
  AlertDescription,
} from '@/components/ui/alert';

const API = process.env.REACT_APP_BACKEND_URL;

const MEETING_TYPE_CONFIG = {
  action_plan: {
    label: 'Plano de Ação',
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: Target,
    bgGradient: 'from-red-500 to-rose-600'
  },
  kpi_review: {
    label: 'Revisão de Indicadores',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: BarChart3,
    bgGradient: 'from-blue-500 to-indigo-600'
  },
  incident_alert: {
    label: 'Incidente/Alerta',
    color: 'bg-orange-100 text-orange-800 border-orange-200',
    icon: AlertTriangle,
    bgGradient: 'from-orange-500 to-amber-600'
  }
};

const STATUS_CONFIG = {
  draft: { label: 'Rascunho', color: 'bg-slate-100 text-slate-700' },
  scheduled: { label: 'Agendada', color: 'bg-blue-100 text-blue-700' },
  in_progress: { label: 'Em Andamento', color: 'bg-yellow-100 text-yellow-700' },
  completed: { label: 'Concluída', color: 'bg-green-100 text-green-700' },
  canceled: { label: 'Cancelada', color: 'bg-red-100 text-red-700' }
};

function ReunioesPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState([]);
  const [stats, setStats] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [meetingTypes, setMeetingTypes] = useState([]);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterSector, setFilterSector] = useState('all');
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    meeting_type: 'action_plan',
    title: '',
    objective: '',
    sector_id: '',
    scheduled_start: '',
    scheduled_end: '',
    participants: []
  });
  
  const companyId = user?.empresa_id || user?.tenant_id;
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (companyId) {
      fetchData();
    }
  }, [companyId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      const [meetingsRes, statsRes, sectorsRes, typesRes] = await Promise.all([
        axios.get(`${API}/api/meetings/company/${companyId}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/meetings/company/${companyId}/stats`, { headers }).catch(() => ({ data: { total: 0, by_status: {}, by_type: {} } })),
        axios.get(`${API}/api/nr1/company/${companyId}/departments`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/meetings/types`).catch(() => ({ data: [] }))
      ]);
      
      setMeetings(meetingsRes.data || []);
      setStats(statsRes.data || { total: 0, by_status: {}, by_type: {} });
      // Departments retorna array diretamente, não objeto com sectors
      const depts = Array.isArray(sectorsRes.data) ? sectorsRes.data : sectorsRes.data?.sectors || [];
      setSectors(depts);
      setMeetingTypes(typesRes.data || []);
      setRetryCount(0);
    } catch (error) {
      console.error('Error fetching data:', error);
      // Retry automático até 3 vezes
      if (retryCount < 3) {
        setRetryCount(prev => prev + 1);
        setTimeout(() => fetchData(), 2000);
      } else {
        toast.error('Erro ao carregar reuniões. Clique em atualizar para tentar novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMeeting = async () => {
    if (!formData.title || !formData.scheduled_start) {
      toast.error('Preencha título e data da reunião');
      return;
    }
    
    try {
      setCreating(true);
      await axios.post(
        `${API}/api/meetings/company/${companyId}`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Reunião criada com sucesso!');
      setShowCreateModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar reunião');
    } finally {
      setCreating(false);
    }
  };

  const resetForm = () => {
    setFormData({
      meeting_type: 'action_plan',
      title: '',
      objective: '',
      sector_id: '',
      scheduled_start: '',
      scheduled_end: '',
      participants: []
    });
  };

  const filteredMeetings = meetings.filter(meeting => {
    const matchesSearch = searchTerm === '' || 
      meeting.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      meeting.sector_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = filterType === 'all' || meeting.meeting_type === filterType;
    const matchesStatus = filterStatus === 'all' || meeting.status === filterStatus;
    const matchesSector = filterSector === 'all' || meeting.sector_id === filterSector;
    
    return matchesSearch && matchesType && matchesStatus && matchesSector;
  });

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="reunioes-page">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/empresa" className="text-slate-500 hover:text-slate-700">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div className="flex items-center gap-2">
                <Calendar className="h-6 w-6 text-teal-600" />
                <h1 className="text-xl font-bold text-slate-900">Reuniões</h1>
              </div>
            </div>
            <Button onClick={() => setShowCreateModal(true)} data-testid="create-meeting-btn">
              <Plus className="h-4 w-4 mr-2" />
              Nova Reunião
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-teal-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{stats?.total || 0}</p>
                  <p className="text-xs text-slate-500">Total</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-blue-200">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-blue-700">{stats?.upcoming || 0}</p>
                  <p className="text-xs text-slate-500">Próximas</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-yellow-200">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Play className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-yellow-700">{stats?.by_status?.in_progress || 0}</p>
                  <p className="text-xs text-slate-500">Em Andamento</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-green-200">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-700">{stats?.by_status?.completed || 0}</p>
                  <p className="text-xs text-slate-500">Concluídas</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar reunião..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="search-input"
              />
            </div>
          </div>
          
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[180px]" data-testid="type-filter">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Tipos</SelectItem>
              {meetingTypes.map(type => (
                <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[180px]" data-testid="status-filter">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value="draft">Rascunho</SelectItem>
              <SelectItem value="scheduled">Agendada</SelectItem>
              <SelectItem value="in_progress">Em Andamento</SelectItem>
              <SelectItem value="completed">Concluída</SelectItem>
              <SelectItem value="canceled">Cancelada</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={filterSector} onValueChange={setFilterSector}>
            <SelectTrigger className="w-[180px]" data-testid="sector-filter">
              <SelectValue placeholder="Setor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Setores</SelectItem>
              {sectors.map(sector => (
                <SelectItem key={sector.id || sector.name} value={sector.id || sector.name}>
                  {sector.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Meetings List */}
        {filteredMeetings.length > 0 ? (
          <div className="space-y-4">
            {filteredMeetings.map((meeting) => {
              const typeConfig = MEETING_TYPE_CONFIG[meeting.meeting_type] || MEETING_TYPE_CONFIG.action_plan;
              const statusConfig = STATUS_CONFIG[meeting.status] || STATUS_CONFIG.draft;
              const TypeIcon = typeConfig.icon;
              
              return (
                <Card 
                  key={meeting.id}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => navigate(`/empresa/reunioes/${meeting.id}`)}
                  data-testid={`meeting-card-${meeting.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${typeConfig.bgGradient} flex items-center justify-center flex-shrink-0`}>
                          <TypeIcon className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={typeConfig.color}>{typeConfig.label}</Badge>
                            <Badge className={statusConfig.color}>{statusConfig.label}</Badge>
                          </div>
                          <h3 className="font-semibold text-slate-900 truncate">{meeting.title}</h3>
                          <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-slate-500">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDate(meeting.scheduled_start)}
                            </span>
                            {meeting.sector_name && (
                              <span className="flex items-center gap-1">
                                <Building2 className="h-3 w-3" />
                                {meeting.sector_name}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {meeting.participants?.length || 0} participantes
                            </span>
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-400 flex-shrink-0" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="p-8 text-center">
            <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 mb-4">Nenhuma reunião encontrada</p>
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Criar Primeira Reunião
            </Button>
          </Card>
        )}
      </main>

      {/* Create Meeting Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Nova Reunião
            </DialogTitle>
            <DialogDescription>
              Agende uma nova reunião para sua equipe
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label>Tipo de Reunião *</Label>
              <Select 
                value={formData.meeting_type} 
                onValueChange={(v) => setFormData({ ...formData, meeting_type: v })}
              >
                <SelectTrigger data-testid="input-meeting-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {meetingTypes.map(type => (
                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Título *</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Reunião de Plano de Ação - TI"
                data-testid="input-title"
              />
            </div>
            
            <div>
              <Label>Objetivo</Label>
              <Textarea
                value={formData.objective}
                onChange={(e) => setFormData({ ...formData, objective: e.target.value })}
                placeholder="Descreva o objetivo da reunião..."
                rows={3}
              />
            </div>
            
            <div>
              <Label>Setor</Label>
              <Select 
                value={formData.sector_id} 
                onValueChange={(v) => setFormData({ ...formData, sector_id: v })}
              >
                <SelectTrigger data-testid="input-sector">
                  <SelectValue placeholder="Selecione o setor" />
                </SelectTrigger>
                <SelectContent>
                  {sectors.map(sector => (
                    <SelectItem key={sector.id || sector.name} value={sector.id || sector.name}>
                      {sector.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Data/Hora Início *</Label>
                <Input
                  type="datetime-local"
                  value={formData.scheduled_start}
                  onChange={(e) => setFormData({ ...formData, scheduled_start: e.target.value })}
                  data-testid="input-start"
                />
              </div>
              <div>
                <Label>Data/Hora Fim</Label>
                <Input
                  type="datetime-local"
                  value={formData.scheduled_end}
                  onChange={(e) => setFormData({ ...formData, scheduled_end: e.target.value })}
                />
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => { resetForm(); setShowCreateModal(false); }}>
              Cancelar
            </Button>
            <Button onClick={handleCreateMeeting} disabled={creating} data-testid="save-meeting-btn">
              {creating ? 'Criando...' : 'Criar Reunião'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ReunioesPage;

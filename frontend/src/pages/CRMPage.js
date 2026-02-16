import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Users, Building2, Briefcase, Filter, Plus, Search, 
  Calendar, Clock, CheckCircle2, AlertTriangle, Mail,
  Phone, MapPin, ArrowRight, MoreVertical, X, Send,
  ChevronDown, Eye, Edit, Trash2, MessageSquare, Target,
  LogOut, BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import NotificationBell from '@/components/NotificationBell';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STAGE_COLORS = {
  novo: 'bg-blue-500',
  qualificado: 'bg-cyan-500',
  reuniao: 'bg-purple-500',
  proposta: 'bg-orange-500',
  negociacao: 'bg-yellow-500',
  ganho: 'bg-green-500',
  perdido: 'bg-red-500'
};

const STAGE_BG = {
  novo: 'bg-blue-50 border-blue-200',
  qualificado: 'bg-cyan-50 border-cyan-200',
  reuniao: 'bg-purple-50 border-purple-200',
  proposta: 'bg-orange-50 border-orange-200',
  negociacao: 'bg-yellow-50 border-yellow-200',
  ganho: 'bg-green-50 border-green-200',
  perdido: 'bg-red-50 border-red-200'
};

function CRMPage() {
  const { user, logout } = useAuth();
  const [view, setView] = useState('pipeline'); // pipeline, list, tasks
  const [pipeline, setPipeline] = useState([]);
  const [leads, setLeads] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState(null);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [showNewLeadModal, setShowNewLeadModal] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Task form
  const [taskForm, setTaskForm] = useState({
    lead_id: '',
    lead_type: '',
    title: '',
    description: '',
    due_date: '',
    due_time: '09:00',
    priority: 'media',
    task_type: 'follow_up'
  });
  
  // Follow-up form
  const [followUpForm, setFollowUpForm] = useState({
    lead_id: '',
    lead_type: '',
    subject: '',
    message: '',
    schedule_task: true,
    task_days: 3
  });

  // New Lead form
  const [newLeadForm, setNewLeadForm] = useState({
    tipo: 'empresa',
    responsavel: '',
    empresa: '',
    email: '',
    whatsapp: '',
    cidade: '',
    uf: '',
    mensagem: ''
  });

  useEffect(() => {
    fetchData();
  }, [filterType]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pipelineRes, leadsRes, tasksRes, statsRes] = await Promise.all([
        axios.get(`${API}/crm/pipeline`, { params: { lead_type: filterType || undefined } }),
        axios.get(`${API}/crm/leads`, { params: { lead_type: filterType || undefined } }),
        axios.get(`${API}/crm/tasks`),
        axios.get(`${API}/crm/stats`)
      ]);
      setPipeline(pipelineRes.data);
      setLeads(leadsRes.data);
      setTasks(tasksRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching CRM data:', error);
      toast.error('Erro ao carregar dados do CRM');
    } finally {
      setLoading(false);
    }
  };

  const handleStageChange = async (leadId, leadType, newStage) => {
    try {
      await axios.put(`${API}/crm/leads/${leadType}/${leadId}`, { stage: newStage });
      toast.success('Lead atualizado!');
      fetchData();
    } catch (error) {
      console.error('Error updating lead:', error);
      toast.error('Erro ao atualizar lead');
    }
  };

  const openLeadDetail = async (lead) => {
    try {
      const response = await axios.get(`${API}/crm/leads/${lead.tipo}/${lead.id}`);
      setSelectedLead(response.data);
      setShowLeadModal(true);
    } catch (error) {
      console.error('Error fetching lead detail:', error);
      toast.error('Erro ao carregar detalhes');
    }
  };

  const openTaskModal = (lead = null) => {
    if (lead) {
      setTaskForm({
        ...taskForm,
        lead_id: lead.id,
        lead_type: lead.tipo,
        title: `Contato: ${lead.responsavel || lead.nome}`
      });
    }
    setShowTaskModal(true);
  };

  const openFollowUpModal = (lead) => {
    setFollowUpForm({
      lead_id: lead.id,
      lead_type: lead.tipo,
      subject: `Continuando nossa conversa - NR-1 SOCIAL`,
      message: `Olá ${lead.responsavel || lead.nome},\n\nEspero que esteja bem! Estou entrando em contato para dar continuidade à nossa conversa.\n\nGostaria de saber se você teve a oportunidade de avaliar nossa proposta e se há alguma dúvida que eu possa esclarecer.\n\nAguardo seu retorno!\n\nAtenciosamente,\nEquipe NR-1 SOCIAL`,
      schedule_task: true,
      task_days: 3
    });
    setShowFollowUpModal(true);
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/crm/tasks`, taskForm);
      toast.success('Tarefa criada!');
      setShowTaskModal(false);
      setTaskForm({
        lead_id: '',
        lead_type: '',
        title: '',
        description: '',
        due_date: '',
        due_time: '09:00',
        priority: 'media',
        task_type: 'follow_up'
      });
      fetchData();
    } catch (error) {
      console.error('Error creating task:', error);
      toast.error('Erro ao criar tarefa');
    }
  };

  const handleSendFollowUp = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/crm/follow-up`, followUpForm);
      toast.success(response.data.message);
      setShowFollowUpModal(false);
      fetchData();
    } catch (error) {
      console.error('Error sending follow-up:', error);
      toast.error('Erro ao enviar follow-up');
    }
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/crm/leads`, newLeadForm);
      toast.success('Lead criado com sucesso!');
      setShowNewLeadModal(false);
      setNewLeadForm({
        tipo: 'empresa',
        responsavel: '',
        empresa: '',
        email: '',
        whatsapp: '',
        cidade: '',
        uf: '',
        mensagem: ''
      });
      fetchData();
    } catch (error) {
      console.error('Error creating lead:', error);
      toast.error(error.response?.data?.detail || 'Erro ao criar lead');
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      await axios.put(`${API}/crm/tasks/${taskId}`, { status: 'concluida' });
      toast.success('Tarefa concluída!');
      fetchData();
    } catch (error) {
      console.error('Error completing task:', error);
      toast.error('Erro ao concluir tarefa');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Deseja remover esta tarefa?')) return;
    try {
      await axios.delete(`${API}/crm/tasks/${taskId}`);
      toast.success('Tarefa removida');
      fetchData();
    } catch (error) {
      console.error('Error deleting task:', error);
      toast.error('Erro ao remover tarefa');
    }
  };

  const getLeadIcon = (tipo) => {
    switch (tipo) {
      case 'empresa': return <Building2 className="h-4 w-4" />;
      case 'contabilidade': return <Briefcase className="h-4 w-4" />;
      case 'representante': return <Users className="h-4 w-4" />;
      default: return <Users className="h-4 w-4" />;
    }
  };

  const filteredLeads = leads.filter(lead => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (lead.responsavel || '').toLowerCase().includes(term) ||
      (lead.nome || '').toLowerCase().includes(term) ||
      (lead.empresa || '').toLowerCase().includes(term) ||
      (lead.email || '').toLowerCase().includes(term)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="crm-page">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-xl font-bold">CRM</h1>
            <NotificationBell />
          </div>
          <nav className="space-y-2">
            <button
              onClick={() => setView('pipeline')}
              className={`w-full text-left px-4 py-2 rounded ${view === 'pipeline' ? 'bg-slate-800' : 'hover:bg-slate-800'}`}
            >
              <Target className="h-4 w-4 inline mr-2" />
              Pipeline
            </button>
            <button
              onClick={() => setView('list')}
              className={`w-full text-left px-4 py-2 rounded ${view === 'list' ? 'bg-slate-800' : 'hover:bg-slate-800'}`}
            >
              <Users className="h-4 w-4 inline mr-2" />
              Lista de Leads
            </button>
            <button
              onClick={() => setView('tasks')}
              className={`w-full text-left px-4 py-2 rounded ${view === 'tasks' ? 'bg-slate-800' : 'hover:bg-slate-800'}`}
            >
              <CheckCircle2 className="h-4 w-4 inline mr-2" />
              Tarefas
              {stats?.tasks?.pendentes > 0 && (
                <span className="ml-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                  {stats.tasks.pendentes}
                </span>
              )}
            </button>
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <BarChart3 className="h-4 w-4 inline mr-2" />
              Dashboard Admin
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
      <div className="ml-64 p-4 lg:p-8 min-h-screen" style={{ width: 'calc(100vw - 256px)' }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-semibold text-slate-900">
              {view === 'pipeline' ? 'Pipeline de Vendas' : view === 'list' ? 'Lista de Leads' : 'Tarefas'}
            </h2>
            <p className="text-slate-600">Gerencie seus leads e oportunidades</p>
          </div>
          <div className="flex items-center gap-4">
            <Button onClick={() => setShowNewLeadModal(true)} className="bg-teal-600 hover:bg-teal-700">
              <Plus className="h-4 w-4 mr-2" />
              Novo Lead
            </Button>
            <Button onClick={() => openTaskModal()} variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Nova Tarefa
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-sm text-slate-600">Total Leads</p>
            <p className="text-2xl font-bold text-slate-900">{stats?.total_leads || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-sm text-slate-600">LGPD Aceitos</p>
            <p className="text-2xl font-bold text-green-600">{stats?.lgpd_aceitos || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-sm text-slate-600">Tasks Pendentes</p>
            <p className="text-2xl font-bold text-blue-600">{stats?.tasks?.pendentes || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-sm text-slate-600">Tasks Hoje</p>
            <p className="text-2xl font-bold text-orange-600">{stats?.tasks?.hoje || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-sm text-slate-600">Tasks Atrasadas</p>
            <p className="text-2xl font-bold text-red-600">{stats?.tasks?.atrasadas || 0}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-500" />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Todos os tipos</option>
              <option value="empresa">Empresas</option>
              <option value="contabilidade">Contabilidades</option>
              <option value="representante">Representantes</option>
            </select>
          </div>
          {view === 'list' && (
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Buscar leads..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          )}
        </div>

        {/* Pipeline View */}
        {view === 'pipeline' && (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {pipeline.map((stage) => (
              <div key={stage.id} className={`flex-shrink-0 w-72 rounded-xl border ${STAGE_BG[stage.id]} p-4`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full ${STAGE_COLORS[stage.id]}`}></span>
                    <h3 className="font-semibold text-slate-900">{stage.label}</h3>
                  </div>
                  <span className="bg-white px-2 py-0.5 rounded-full text-sm font-medium text-slate-600">
                    {stage.count}
                  </span>
                </div>
                <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                  {stage.leads.map((lead) => (
                    <div
                      key={lead.id}
                      className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => openLeadDetail(lead)}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`p-1 rounded ${
                          lead.tipo === 'empresa' ? 'bg-blue-100 text-blue-600' :
                          lead.tipo === 'contabilidade' ? 'bg-green-100 text-green-600' :
                          'bg-purple-100 text-purple-600'
                        }`}>
                          {getLeadIcon(lead.tipo)}
                        </span>
                        <span className="text-xs text-slate-500 capitalize">{lead.tipo}</span>
                        {lead.lgpd_consent && (
                          <span className="ml-auto text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                            LGPD ✓
                          </span>
                        )}
                      </div>
                      <h4 className="font-medium text-slate-900 truncate">
                        {lead.responsavel || lead.nome}
                      </h4>
                      {lead.empresa && (
                        <p className="text-sm text-slate-600 truncate">{lead.empresa}</p>
                      )}
                      <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
                        {lead.cidade && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {lead.cidade}/{lead.uf}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-3">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2"
                          onClick={(e) => { e.stopPropagation(); openFollowUpModal(lead); }}
                        >
                          <Mail className="h-3 w-3 mr-1" />
                          Follow-up
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2"
                          onClick={(e) => { e.stopPropagation(); openTaskModal(lead); }}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Task
                        </Button>
                      </div>
                    </div>
                  ))}
                  {stage.leads.length === 0 && (
                    <p className="text-sm text-slate-500 text-center py-4">
                      Nenhum lead
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* List View */}
        {view === 'list' && (
          <div 
            className="bg-white rounded-xl border border-slate-200 shadow-sm"
            style={{ position: 'relative' }}
          >
            <div 
              style={{ 
                overflowX: 'auto', 
                overflowY: 'visible',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'thin',
                msOverflowStyle: 'auto'
              }}
            >
              <table style={{ minWidth: '950px', width: '100%', tableLayout: 'auto' }}>
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600 whitespace-nowrap" style={{ minWidth: '180px' }}>Lead</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600 whitespace-nowrap" style={{ minWidth: '90px' }}>Tipo</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600 whitespace-nowrap" style={{ minWidth: '180px' }}>Contato</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600 whitespace-nowrap" style={{ minWidth: '80px' }}>Local</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600 whitespace-nowrap" style={{ minWidth: '110px' }}>Estágio</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600 whitespace-nowrap" style={{ minWidth: '80px' }}>LGPD</th>
                    <th className="text-center p-3 text-sm font-semibold text-slate-600 whitespace-nowrap" style={{ minWidth: '100px' }}>Ações</th>
                  </tr>
                </thead>
              <tbody>
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-4">
                      <p className="font-medium text-slate-900">{lead.responsavel || lead.nome}</p>
                      {lead.empresa && <p className="text-sm text-slate-500">{lead.empresa}</p>}
                    </td>
                    <td className="p-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                        lead.tipo === 'empresa' ? 'bg-blue-100 text-blue-700' :
                        lead.tipo === 'contabilidade' ? 'bg-green-100 text-green-700' :
                        'bg-purple-100 text-purple-700'
                      }`}>
                        {getLeadIcon(lead.tipo)}
                        {lead.tipo}
                      </span>
                    </td>
                    <td className="p-3">
                      <p className="text-sm text-slate-600 truncate max-w-[180px]">{lead.email}</p>
                      {lead.whatsapp && <p className="text-sm text-slate-500">{lead.whatsapp}</p>}
                    </td>
                    <td className="p-3 text-sm text-slate-600 hidden lg:table-cell">
                      {lead.cidade ? `${lead.cidade}/${lead.uf}` : '-'}
                    </td>
                    <td className="p-3">
                      <select
                        value={lead.stage || 'novo'}
                        onChange={(e) => handleStageChange(lead.id, lead.tipo, e.target.value)}
                        className={`text-xs px-2 py-1 rounded-full border-0 ${STAGE_COLORS[lead.stage || 'novo']} text-white cursor-pointer`}
                      >
                        {pipeline.map((s) => (
                          <option key={s.id} value={s.id} className="bg-slate-800 text-white">
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3 hidden md:table-cell">
                      {lead.lgpd_consent ? (
                        <span className="text-green-600 text-sm">✓ Aceito</span>
                      ) : (
                        <span className="text-slate-400 text-sm">Pendente</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-center gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openLeadDetail(lead)} className="h-8 w-8 p-0">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openFollowUpModal(lead)} className="h-8 w-8 p-0">
                          <Mail className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openTaskModal(lead)} className="h-8 w-8 p-0">
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            {filteredLeads.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                Nenhum lead encontrado
              </div>
            )}
          </div>
        )}

        {/* Tasks View */}
        {view === 'tasks' && (
          <div className="space-y-4">
            {/* Tasks Atrasadas */}
            {tasks.filter(t => t.status === 'pendente' && t.due_date < new Date().toISOString().split('T')[0]).length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <h3 className="font-semibold text-red-800 mb-3 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Tarefas Atrasadas
                </h3>
                <div className="space-y-2">
                  {tasks.filter(t => t.status === 'pendente' && t.due_date < new Date().toISOString().split('T')[0]).map((task) => (
                    <TaskCard key={task.id} task={task} onComplete={handleCompleteTask} onDelete={handleDeleteTask} />
                  ))}
                </div>
              </div>
            )}

            {/* Tasks de Hoje */}
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
              <h3 className="font-semibold text-orange-800 mb-3 flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Tarefas de Hoje
              </h3>
              <div className="space-y-2">
                {tasks.filter(t => t.status === 'pendente' && t.due_date === new Date().toISOString().split('T')[0]).map((task) => (
                  <TaskCard key={task.id} task={task} onComplete={handleCompleteTask} onDelete={handleDeleteTask} />
                ))}
                {tasks.filter(t => t.status === 'pendente' && t.due_date === new Date().toISOString().split('T')[0]).length === 0 && (
                  <p className="text-sm text-orange-600">Nenhuma tarefa para hoje</p>
                )}
              </div>
            </div>

            {/* Próximas Tasks */}
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Próximas Tarefas
              </h3>
              <div className="space-y-2">
                {tasks.filter(t => t.status === 'pendente' && t.due_date > new Date().toISOString().split('T')[0]).map((task) => (
                  <TaskCard key={task.id} task={task} onComplete={handleCompleteTask} onDelete={handleDeleteTask} />
                ))}
                {tasks.filter(t => t.status === 'pendente' && t.due_date > new Date().toISOString().split('T')[0]).length === 0 && (
                  <p className="text-sm text-slate-500">Nenhuma tarefa futura</p>
                )}
              </div>
            </div>

            {/* Tasks Concluídas */}
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5" />
                Tarefas Concluídas (Últimas 10)
              </h3>
              <div className="space-y-2">
                {tasks.filter(t => t.status === 'concluida').slice(0, 10).map((task) => (
                  <TaskCard key={task.id} task={task} onComplete={handleCompleteTask} onDelete={handleDeleteTask} completed />
                ))}
                {tasks.filter(t => t.status === 'concluida').length === 0 && (
                  <p className="text-sm text-green-600">Nenhuma tarefa concluída</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Lead Detail Modal */}
      <Dialog open={showLeadModal} onOpenChange={setShowLeadModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              {selectedLead && getLeadIcon(selectedLead.tipo)}
              Detalhes do Lead
            </DialogTitle>
          </DialogHeader>
          {selectedLead && (
            <div className="space-y-6">
              {/* Info Principal */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-500">Nome</Label>
                  <p className="font-medium text-slate-900">{selectedLead.responsavel || selectedLead.nome}</p>
                </div>
                {selectedLead.empresa && (
                  <div>
                    <Label className="text-slate-500">Empresa</Label>
                    <p className="font-medium text-slate-900">{selectedLead.empresa}</p>
                  </div>
                )}
                <div>
                  <Label className="text-slate-500">Email</Label>
                  <p className="font-medium text-slate-900">{selectedLead.email}</p>
                </div>
                <div>
                  <Label className="text-slate-500">WhatsApp</Label>
                  <p className="font-medium text-slate-900">{selectedLead.whatsapp}</p>
                </div>
                {selectedLead.cidade && (
                  <div>
                    <Label className="text-slate-500">Localização</Label>
                    <p className="font-medium text-slate-900">{selectedLead.cidade}/{selectedLead.uf}</p>
                  </div>
                )}
                <div>
                  <Label className="text-slate-500">Estágio</Label>
                  <select
                    value={selectedLead.stage || 'novo'}
                    onChange={(e) => {
                      handleStageChange(selectedLead.id, selectedLead.tipo, e.target.value);
                      setSelectedLead({ ...selectedLead, stage: e.target.value });
                    }}
                    className="block w-full border border-slate-300 rounded-md px-3 py-2 mt-1 bg-white text-slate-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {pipeline.map((s) => (
                      <option key={s.id} value={s.id} className="bg-white text-slate-900">
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* LGPD Status */}
              <div className={`p-4 rounded-lg ${selectedLead.lgpd_consent ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
                <h4 className="font-semibold mb-2 text-slate-900">{selectedLead.lgpd_consent ? '✅ LGPD Aceito' : '⏳ LGPD Pendente'}</h4>
                {selectedLead.lgpd_consent && (
                  <p className="text-sm text-green-700">
                    Aceito em: {new Date(selectedLead.lgpd_consent_at).toLocaleString('pt-BR')}
                  </p>
                )}
              </div>

              {/* Tasks do Lead */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-slate-900">Tarefas</h4>
                  <Button size="sm" variant="outline" onClick={() => { setShowLeadModal(false); openTaskModal(selectedLead); }}>
                    <Plus className="h-4 w-4 mr-1" />
                    Nova
                  </Button>
                </div>
                <div className="space-y-2">
                  {selectedLead.tasks?.map((task) => (
                    <div key={task.id} className={`p-3 rounded-lg border ${task.status === 'concluida' ? 'bg-green-50' : 'bg-slate-50'}`}>
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-slate-900">{task.title}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          task.status === 'concluida' ? 'bg-green-100 text-green-700' :
                          task.status === 'pendente' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {task.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500">
                        {new Date(task.due_date).toLocaleDateString('pt-BR')} às {task.due_time}
                      </p>
                    </div>
                  ))}
                  {(!selectedLead.tasks || selectedLead.tasks.length === 0) && (
                    <p className="text-sm text-slate-500">Nenhuma tarefa</p>
                  )}
                </div>
              </div>

              {/* Histórico de Emails */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-slate-900">Histórico de Emails</h4>
                  <Button size="sm" variant="outline" onClick={() => { setShowLeadModal(false); openFollowUpModal(selectedLead); }}>
                    <Mail className="h-4 w-4 mr-1" />
                    Enviar
                  </Button>
                </div>
                <div className="space-y-2">
                  {selectedLead.email_history?.map((email, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-slate-50 border">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-sm text-slate-900">{email.subject}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          email.status === 'sent' ? 'bg-green-100 text-green-700' :
                          email.status === 'simulated' ? 'bg-blue-100 text-blue-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {email.status === 'sent' ? 'Enviado' : email.status === 'simulated' ? 'Simulado' : 'Falhou'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {new Date(email.created_at).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  ))}
                  {(!selectedLead.email_history || selectedLead.email_history.length === 0) && (
                    <p className="text-sm text-slate-500">Nenhum email enviado</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Task Modal */}
      <Dialog open={showTaskModal} onOpenChange={setShowTaskModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Tarefa</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div>
              <Label htmlFor="task-title">Título</Label>
              <Input
                id="task-title"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="task-description">Descrição</Label>
              <textarea
                id="task-description"
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                className="w-full border border-slate-300 rounded-md p-2 text-sm"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="task-date">Data</Label>
                <Input
                  id="task-date"
                  type="date"
                  value={taskForm.due_date}
                  onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="task-time">Hora</Label>
                <Input
                  id="task-time"
                  type="time"
                  value={taskForm.due_time}
                  onChange={(e) => setTaskForm({ ...taskForm, due_time: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="task-priority">Prioridade</Label>
                <select
                  id="task-priority"
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                  className="w-full border border-slate-300 rounded-md p-2 text-sm"
                >
                  <option value="baixa">Baixa</option>
                  <option value="media">Média</option>
                  <option value="alta">Alta</option>
                </select>
              </div>
              <div>
                <Label htmlFor="task-type">Tipo</Label>
                <select
                  id="task-type"
                  value={taskForm.task_type}
                  onChange={(e) => setTaskForm({ ...taskForm, task_type: e.target.value })}
                  className="w-full border border-slate-300 rounded-md p-2 text-sm"
                >
                  <option value="primeiro_contato">Primeiro Contato</option>
                  <option value="follow_up">Follow-up</option>
                  <option value="reuniao">Reunião</option>
                  <option value="proposta">Proposta</option>
                </select>
              </div>
            </div>
            <Button type="submit" className="w-full">
              Criar Tarefa
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Follow-up Modal */}
      <Dialog open={showFollowUpModal} onOpenChange={setShowFollowUpModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Enviar Follow-up
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSendFollowUp} className="space-y-4">
            <div>
              <Label htmlFor="followup-subject">Assunto</Label>
              <Input
                id="followup-subject"
                value={followUpForm.subject}
                onChange={(e) => setFollowUpForm({ ...followUpForm, subject: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="followup-message">Mensagem</Label>
              <textarea
                id="followup-message"
                value={followUpForm.message}
                onChange={(e) => setFollowUpForm({ ...followUpForm, message: e.target.value })}
                className="w-full border border-slate-300 rounded-md p-2 text-sm"
                rows={8}
                required
              />
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={followUpForm.schedule_task}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, schedule_task: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span className="text-sm">Agendar tarefa de retorno em</span>
              </label>
              <Input
                type="number"
                value={followUpForm.task_days}
                onChange={(e) => setFollowUpForm({ ...followUpForm, task_days: parseInt(e.target.value) })}
                className="w-20"
                min={1}
              />
              <span className="text-sm text-slate-600">dias</span>
            </div>
            <Button type="submit" className="w-full">
              <Send className="h-4 w-4 mr-2" />
              Enviar Follow-up
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* New Lead Modal */}
      <Dialog open={showNewLeadModal} onOpenChange={setShowNewLeadModal}>
        <DialogContent className="max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <Users className="h-5 w-5 text-teal-500" />
              Novo Lead
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateLead} className="space-y-4">
            <div>
              <Label htmlFor="lead-tipo" className="text-slate-700">Tipo de Lead</Label>
              <select
                id="lead-tipo"
                value={newLeadForm.tipo}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, tipo: e.target.value })}
                className="w-full border border-slate-300 rounded-md p-2 text-sm bg-white text-slate-900"
              >
                <option value="empresa">Empresa</option>
                <option value="contabilidade">Contabilidade</option>
                <option value="representante">Representante</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="lead-responsavel" className="text-slate-700">Nome do Responsável *</Label>
                <Input
                  id="lead-responsavel"
                  value={newLeadForm.responsavel}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, responsavel: e.target.value })}
                  placeholder="João Silva"
                  required
                  className="bg-white text-slate-900"
                />
              </div>
              <div>
                <Label htmlFor="lead-empresa" className="text-slate-700">Empresa</Label>
                <Input
                  id="lead-empresa"
                  value={newLeadForm.empresa}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, empresa: e.target.value })}
                  placeholder="Empresa LTDA"
                  className="bg-white text-slate-900"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="lead-email" className="text-slate-700">Email *</Label>
                <Input
                  id="lead-email"
                  type="email"
                  value={newLeadForm.email}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                  placeholder="contato@empresa.com"
                  required
                  className="bg-white text-slate-900"
                />
              </div>
              <div>
                <Label htmlFor="lead-whatsapp" className="text-slate-700">WhatsApp</Label>
                <Input
                  id="lead-whatsapp"
                  value={newLeadForm.whatsapp}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, whatsapp: e.target.value })}
                  placeholder="(11) 99999-9999"
                  className="bg-white text-slate-900"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="lead-cidade" className="text-slate-700">Cidade</Label>
                <Input
                  id="lead-cidade"
                  value={newLeadForm.cidade}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, cidade: e.target.value })}
                  placeholder="São Paulo"
                  className="bg-white text-slate-900"
                />
              </div>
              <div>
                <Label htmlFor="lead-uf" className="text-slate-700">UF</Label>
                <select
                  id="lead-uf"
                  value={newLeadForm.uf}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, uf: e.target.value })}
                  className="w-full border border-slate-300 rounded-md p-2 text-sm bg-white text-slate-900"
                >
                  <option value="">Selecione</option>
                  <option value="AC">AC</option>
                  <option value="AL">AL</option>
                  <option value="AP">AP</option>
                  <option value="AM">AM</option>
                  <option value="BA">BA</option>
                  <option value="CE">CE</option>
                  <option value="DF">DF</option>
                  <option value="ES">ES</option>
                  <option value="GO">GO</option>
                  <option value="MA">MA</option>
                  <option value="MT">MT</option>
                  <option value="MS">MS</option>
                  <option value="MG">MG</option>
                  <option value="PA">PA</option>
                  <option value="PB">PB</option>
                  <option value="PR">PR</option>
                  <option value="PE">PE</option>
                  <option value="PI">PI</option>
                  <option value="RJ">RJ</option>
                  <option value="RN">RN</option>
                  <option value="RS">RS</option>
                  <option value="RO">RO</option>
                  <option value="RR">RR</option>
                  <option value="SC">SC</option>
                  <option value="SP">SP</option>
                  <option value="SE">SE</option>
                  <option value="TO">TO</option>
                </select>
              </div>
            </div>
            <div>
              <Label htmlFor="lead-mensagem" className="text-slate-700">Observações</Label>
              <textarea
                id="lead-mensagem"
                value={newLeadForm.mensagem}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, mensagem: e.target.value })}
                className="w-full border border-slate-300 rounded-md p-2 text-sm bg-white text-slate-900"
                rows={3}
                placeholder="Anotações sobre o lead..."
              />
            </div>
            <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700">
              <Plus className="h-4 w-4 mr-2" />
              Criar Lead
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// TaskCard Component
function TaskCard({ task, onComplete, onDelete, completed = false }) {
  return (
    <div className={`flex items-center justify-between p-3 rounded-lg ${completed ? 'bg-white/50' : 'bg-white'} border border-slate-200`}>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className={`font-medium ${completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
            {task.title}
          </p>
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            task.priority === 'alta' ? 'bg-red-100 text-red-700' :
            task.priority === 'media' ? 'bg-yellow-100 text-yellow-700' :
            'bg-slate-100 text-slate-700'
          }`}>
            {task.priority}
          </span>
        </div>
        <div className="flex items-center gap-4 mt-1 text-sm text-slate-500">
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {new Date(task.due_date).toLocaleDateString('pt-BR')} às {task.due_time}
          </span>
          {task.lead_info && (
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {task.lead_info.responsavel || task.lead_info.nome}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {!completed && (
          <Button size="sm" variant="ghost" onClick={() => onComplete(task.id)} className="text-green-600 hover:text-green-700">
            <CheckCircle2 className="h-4 w-4" />
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => onDelete(task.id)} className="text-red-600 hover:text-red-700">
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export default CRMPage;

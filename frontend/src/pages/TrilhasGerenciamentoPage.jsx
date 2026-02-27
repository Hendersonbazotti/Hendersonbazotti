import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  Route, ArrowLeft, Play, CheckCircle2, Clock, AlertCircle, 
  ChevronRight, FileText, Users, Target, Flag, Pause, 
  RefreshCw, Eye, Loader2, Calendar, FolderOpen, Sparkles,
  ArrowRight, MoreVertical, XCircle, Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';

const API = process.env.REACT_APP_BACKEND_URL;

// Status colors and labels
const STATUS_CONFIG = {
  draft: { color: 'bg-slate-500', label: 'Rascunho', icon: FileText },
  active: { color: 'bg-blue-500', label: 'Em Andamento', icon: Play },
  paused: { color: 'bg-amber-500', label: 'Pausada', icon: Pause },
  completed: { color: 'bg-green-500', label: 'Concluída', icon: CheckCircle2 },
  cancelled: { color: 'bg-red-500', label: 'Cancelada', icon: XCircle },
};

const ETAPA_STATUS_CONFIG = {
  pending: { color: 'bg-slate-400', label: 'Pendente' },
  in_progress: { color: 'bg-blue-400', label: 'Em Andamento' },
  awaiting_signature: { color: 'bg-amber-400', label: 'Aguardando Assinatura' },
  completed: { color: 'bg-green-400', label: 'Concluída' },
  skipped: { color: 'bg-slate-300', label: 'Pulada' },
};

function TrilhasGerenciamentoPage() {
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [trilhas, setTrilhas] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [stats, setStats] = useState({ total: 0, ativas: 0, concluidas: 0 });
  
  // Modal states
  const [showNewModal, setShowNewModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedTrilha, setSelectedTrilha] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState('nr1_padrao');
  const [selectedCampaign, setSelectedCampaign] = useState('');
  const [creating, setCreating] = useState(false);
  const [advancing, setAdvancing] = useState(false);

  const companyId = user?.empresa_id || user?.tenant_id;

  useEffect(() => {
    if (companyId && token) {
      loadData();
    }
  }, [companyId, token]);

  const loadData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const [trilhasRes, templatesRes, campaignsRes] = await Promise.all([
        axios.get(`${API}/api/trilhas-evidencias/${companyId}`, { headers }).catch(() => ({ data: { trilhas: [], stats: {} } })),
        axios.get(`${API}/api/trilhas-evidencias/templates`, { headers }).catch(() => ({ data: { templates: [] } })),
        axios.get(`${API}/api/nr1/campaigns/company/${companyId}`, { headers }).catch(() => ({ data: [] }))
      ]);

      setTrilhas(trilhasRes.data?.trilhas || []);
      setStats(trilhasRes.data?.stats || { total: 0, ativas: 0, concluidas: 0 });
      setTemplates(templatesRes.data?.templates || []);
      setCampaigns(campaignsRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTrilha = async () => {
    if (!selectedCampaign) {
      toast.error('Selecione uma campanha');
      return;
    }

    setCreating(true);
    try {
      const response = await axios.post(
        `${API}/api/trilhas-evidencias/iniciar`,
        {
          campaign_id: selectedCampaign,
          tipo: selectedTemplate
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success(response.data.message || 'Trilha iniciada!');
      setShowNewModal(false);
      setSelectedCampaign('');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar trilha');
    } finally {
      setCreating(false);
    }
  };

  const handleOpenDetail = async (trilha) => {
    try {
      const response = await axios.get(
        `${API}/api/trilhas-evidencias/${companyId}/${trilha.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSelectedTrilha(response.data);
      setShowDetailModal(true);
    } catch (error) {
      toast.error('Erro ao carregar detalhes');
    }
  };

  const handleAdvanceEtapa = async () => {
    if (!selectedTrilha?.trilha?.id) return;

    setAdvancing(true);
    try {
      const response = await axios.post(
        `${API}/api/trilhas-evidencias/${companyId}/${selectedTrilha.trilha.id}/avancar`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success(response.data.message);
      
      // Recarregar detalhes
      const updated = await axios.get(
        `${API}/api/trilhas-evidencias/${companyId}/${selectedTrilha.trilha.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSelectedTrilha(updated.data);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao avançar etapa');
    } finally {
      setAdvancing(false);
    }
  };

  const handleCancelTrilha = async (trilhaId) => {
    if (!window.confirm('Tem certeza que deseja cancelar esta trilha?')) return;

    try {
      await axios.delete(
        `${API}/api/trilhas-evidencias/${companyId}/${trilhaId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Trilha cancelada');
      setShowDetailModal(false);
      loadData();
    } catch (error) {
      toast.error('Erro ao cancelar trilha');
    }
  };

  const getEtapaIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'in_progress': return <Play className="h-5 w-5 text-blue-500" />;
      case 'awaiting_signature': return <Clock className="h-5 w-5 text-amber-500" />;
      default: return <Clock className="h-5 w-5 text-slate-400" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900" data-testid="trilhas-gerenciamento-page">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div className="flex items-center gap-2">
                <Route className="h-6 w-6 text-purple-400" />
                <h1 className="text-xl font-bold text-white">Trilhas de Evidências</h1>
              </div>
            </div>
            <Button 
              onClick={() => setShowNewModal(true)} 
              className="bg-purple-600 hover:bg-purple-700"
              data-testid="new-trilha-btn"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Nova Trilha
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Info Alert */}
        <Alert className="mb-6 bg-purple-500/10 border-purple-500/30">
          <Sparkles className="h-4 w-4 text-purple-400" />
          <AlertTitle className="text-purple-300">Automação de Evidências</AlertTitle>
          <AlertDescription className="text-purple-200/80">
            As trilhas geram automaticamente toda a documentação necessária para compliance NR-1: 
            atas, relatórios, planos de ação e dossiês. Cada documento pode ser assinado digitalmente.
          </AlertDescription>
        </Alert>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center">
                  <Route className="h-5 w-5 text-slate-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats.total}</p>
                  <p className="text-xs text-slate-400">Total de Trilhas</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                  <Play className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-blue-400">{stats.ativas}</p>
                  <p className="text-xs text-slate-400">Em Andamento</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-400">{stats.concluidas}</p>
                  <p className="text-xs text-slate-400">Concluídas</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Trilhas List */}
        {trilhas.length > 0 ? (
          <div className="space-y-4">
            {trilhas.map((trilha) => {
              const statusConfig = STATUS_CONFIG[trilha.status] || STATUS_CONFIG.draft;
              const StatusIcon = statusConfig.icon;
              
              return (
                <Card 
                  key={trilha.id} 
                  className="bg-slate-800 border-slate-700 hover:border-purple-500/50 transition-all cursor-pointer"
                  onClick={() => handleOpenDetail(trilha)}
                  data-testid={`trilha-${trilha.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`w-12 h-12 ${statusConfig.color}/20 rounded-xl flex items-center justify-center`}>
                          <StatusIcon className={`h-6 w-6 ${statusConfig.color.replace('bg-', 'text-')}`} />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-white">{trilha.nome}</h3>
                            <Badge className={`${statusConfig.color} text-white`}>
                              {statusConfig.label}
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-400">{trilha.descricao}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(trilha.created_at).toLocaleDateString('pt-BR')}
                            </span>
                            <span className="flex items-center gap-1">
                              <Target className="h-3 w-3" />
                              Etapa {trilha.etapa_atual}/{trilha.total_etapas}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="text-right mr-4">
                          <p className="text-lg font-bold text-white">{trilha.progresso_percentual}%</p>
                          <Progress value={trilha.progresso_percentual} className="w-24 h-2" />
                        </div>
                        <ChevronRight className="h-5 w-5 text-slate-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="bg-slate-800 border-slate-700 p-12 text-center">
            <Route className="h-16 w-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">Nenhuma trilha criada</h3>
            <p className="text-slate-400 mb-6">
              Crie sua primeira trilha de evidências para automatizar a documentação NR-1
            </p>
            <Button onClick={() => setShowNewModal(true)} className="bg-purple-600 hover:bg-purple-700">
              <Sparkles className="h-4 w-4 mr-2" />
              Criar Primeira Trilha
            </Button>
          </Card>
        )}
      </main>

      {/* New Trilha Modal */}
      <Dialog open={showNewModal} onOpenChange={setShowNewModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-400" />
              Nova Trilha de Evidências
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Selecione uma campanha e um modelo de trilha para iniciar a automação
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm text-slate-300 mb-2 block">Campanha</label>
              <Select value={selectedCampaign} onValueChange={setSelectedCampaign}>
                <SelectTrigger className="bg-slate-900 border-slate-600 text-white" data-testid="campaign-select">
                  <SelectValue placeholder="Selecione uma campanha" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {campaigns.map((campaign) => (
                    <SelectItem key={campaign.id} value={campaign.id} className="text-white">
                      {campaign.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm text-slate-300 mb-2 block">Modelo de Trilha</label>
              <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                <SelectTrigger className="bg-slate-900 border-slate-600 text-white" data-testid="template-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  {templates.map((template) => (
                    <SelectItem key={template.id} value={template.id} className="text-white">
                      <div className="flex flex-col">
                        <span>{template.nome}</span>
                        <span className="text-xs text-slate-400">{template.total_etapas} etapas</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedTemplate && (
              <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                <p className="text-sm text-slate-300 mb-2">
                  {templates.find(t => t.id === selectedTemplate)?.descricao}
                </p>
                <p className="text-xs text-purple-400">
                  Esta trilha gerará {templates.find(t => t.id === selectedTemplate)?.total_etapas} documentos automaticamente
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewModal(false)} className="border-slate-600 text-slate-300">
              Cancelar
            </Button>
            <Button 
              onClick={handleCreateTrilha} 
              disabled={creating || !selectedCampaign}
              className="bg-purple-600 hover:bg-purple-700"
              data-testid="create-trilha-btn"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Play className="h-4 w-4 mr-2" />
              )}
              Iniciar Trilha
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-3xl max-h-[90vh] overflow-y-auto">
          {selectedTrilha?.trilha && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <DialogTitle className="flex items-center gap-2">
                    <Route className="h-5 w-5 text-purple-400" />
                    {selectedTrilha.trilha.nome}
                  </DialogTitle>
                  <Badge className={`${STATUS_CONFIG[selectedTrilha.trilha.status]?.color} text-white`}>
                    {STATUS_CONFIG[selectedTrilha.trilha.status]?.label}
                  </Badge>
                </div>
                <DialogDescription className="text-slate-400">
                  {selectedTrilha.trilha.descricao}
                </DialogDescription>
              </DialogHeader>

              <div className="py-4 space-y-6">
                {/* Progress */}
                <div className="bg-slate-900/50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-slate-300">Progresso</span>
                    <span className="text-white font-bold">{selectedTrilha.trilha.progresso_percentual}%</span>
                  </div>
                  <Progress value={selectedTrilha.trilha.progresso_percentual} className="h-3" />
                  <p className="text-xs text-slate-400 mt-2">
                    {selectedTrilha.trilha.etapas_concluidas} de {selectedTrilha.trilha.total_etapas} etapas concluídas
                  </p>
                </div>

                {/* Etapas */}
                <div>
                  <h4 className="text-sm font-medium text-slate-300 mb-3">Etapas da Trilha</h4>
                  <div className="space-y-2">
                    {selectedTrilha.trilha.etapas?.map((etapa, index) => {
                      const isCurrentEtapa = etapa.ordem === selectedTrilha.trilha.etapa_atual;
                      const etapaConfig = ETAPA_STATUS_CONFIG[etapa.status] || ETAPA_STATUS_CONFIG.pending;
                      
                      return (
                        <div 
                          key={etapa.id}
                          className={`flex items-center gap-4 p-3 rounded-lg transition-all ${
                            isCurrentEtapa ? 'bg-purple-500/20 border border-purple-500/50' : 'bg-slate-900/50'
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            etapa.status === 'completed' ? 'bg-green-500/20' :
                            etapa.status === 'in_progress' ? 'bg-blue-500/20' :
                            'bg-slate-700'
                          }`}>
                            {getEtapaIcon(etapa.status)}
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-white">{etapa.nome}</span>
                              {isCurrentEtapa && (
                                <Badge variant="outline" className="border-purple-500 text-purple-400 text-xs">
                                  Atual
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-slate-400">{etapa.descricao}</p>
                            {etapa.requer_assinatura && etapa.assinaturas_obrigatorias.length > 0 && (
                              <p className="text-xs text-amber-400 mt-1">
                                Requer assinatura: {etapa.assinaturas_obrigatorias.join(', ').toUpperCase()}
                              </p>
                            )}
                          </div>

                          <Badge className={`${etapaConfig.color} text-white text-xs`}>
                            {etapaConfig.label}
                          </Badge>

                          {etapa.documento_id && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/dashboard/empresa/biblioteca-evidencias`);
                              }}
                              className="text-slate-400 hover:text-white"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Documentos Gerados */}
                {selectedTrilha.documentos?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-slate-300 mb-3">Documentos Gerados</h4>
                    <div className="grid gap-2">
                      {selectedTrilha.documentos.map((doc) => (
                        <div key={doc.id} className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-lg">
                          <FileText className="h-5 w-5 text-teal-400" />
                          <div className="flex-1">
                            <p className="text-sm text-white">{doc.title}</p>
                            <p className="text-xs text-slate-400">
                              {new Date(doc.created_at).toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                          <Badge variant="outline" className="border-slate-600 text-slate-300 text-xs">
                            {doc.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="flex gap-2">
                {selectedTrilha.trilha.status === 'active' && (
                  <>
                    <Button 
                      variant="outline" 
                      onClick={() => handleCancelTrilha(selectedTrilha.trilha.id)}
                      className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Cancelar Trilha
                    </Button>
                    <Button 
                      onClick={handleAdvanceEtapa}
                      disabled={advancing}
                      className="bg-purple-600 hover:bg-purple-700"
                      data-testid="advance-btn"
                    >
                      {advancing ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4 mr-2" />
                      )}
                      Avançar Etapa
                    </Button>
                  </>
                )}
                {selectedTrilha.trilha.status === 'completed' && (
                  <Button 
                    onClick={() => navigate('/dashboard/empresa/biblioteca-evidencias')}
                    className="bg-teal-600 hover:bg-teal-700"
                  >
                    <FolderOpen className="h-4 w-4 mr-2" />
                    Ver Documentos
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TrilhasGerenciamentoPage;

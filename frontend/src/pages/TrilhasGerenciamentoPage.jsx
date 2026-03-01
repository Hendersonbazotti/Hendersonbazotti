import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import SignatureCanvas from 'react-signature-canvas';
import {
  Route, ArrowLeft, Play, CheckCircle2, Clock, AlertCircle, 
  ChevronRight, FileText, Users, Target, Flag, Pause, 
  RefreshCw, Eye, Loader2, Calendar, FolderOpen, Sparkles,
  ArrowRight, MoreVertical, XCircle, Info, Send, Smartphone,
  Mail, PenTool, UserCheck, Check, Phone, FileSignature,
  Download, FileDown, Book, History, Circle, Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';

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

  // Signature modal states
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [selectedSigners, setSelectedSigners] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [sendingSignatures, setSendingSignatures] = useState(false);
  const [currentDocument, setCurrentDocument] = useState(null);
  const [linksGerados, setLinksGerados] = useState([]);

  // Simulator modal states  
  const [showSimulatorModal, setShowSimulatorModal] = useState(false);
  const [simulatorType, setSimulatorType] = useState('celular');
  const [simulatorQueue, setSimulatorQueue] = useState([]);
  const [simulatorIndex, setSimulatorIndex] = useState(0);
  const [simulatorSigning, setSimulatorSigning] = useState(false);
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  
  // Timeline state
  const [timeline, setTimeline] = useState([]);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [activeTab, setActiveTab] = useState('etapas');
  
  const signatureCanvasRef = useRef(null);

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
        axios.get(`${API}/api/nr1/company/${companyId}/campaigns`, { headers }).catch(() => ({ data: [] }))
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

  const loadEmployees = async () => {
    setLoadingEmployees(true);
    try {
      const response = await axios.get(
        `${API}/api/empresa/${companyId}/colaboradores`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEmployees(response.data || []);
    } catch (error) {
      console.error('Error loading employees:', error);
      toast.error('Erro ao carregar colaboradores');
    } finally {
      setLoadingEmployees(false);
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
      setActiveTab('etapas');
      setTimeline([]);
      setShowDetailModal(true);
    } catch (error) {
      toast.error('Erro ao carregar detalhes');
    }
  };

  const loadTimeline = async () => {
    if (!selectedTrilha?.trilha?.id) return;
    
    setLoadingTimeline(true);
    try {
      const response = await axios.get(
        `${API}/api/trilhas-evidencias/${companyId}/${selectedTrilha.trilha.id}/timeline`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTimeline(response.data?.timeline || []);
    } catch (error) {
      console.error('Error loading timeline:', error);
      toast.error('Erro ao carregar timeline');
    } finally {
      setLoadingTimeline(false);
    }
  };

  // Load timeline when tab changes
  useEffect(() => {
    if (activeTab === 'timeline' && timeline.length === 0 && selectedTrilha?.trilha?.id) {
      loadTimeline();
    }
  }, [activeTab, selectedTrilha]);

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
      
      // Reload details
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

  // Download PDF of a single document
  const handleDownloadPdf = async (documentoId) => {
    if (!selectedTrilha?.trilha?.id) return;
    
    try {
      toast.info('Gerando PDF...');
      const response = await axios.get(
        `${API}/api/trilhas-evidencias/${companyId}/${selectedTrilha.trilha.id}/documento/${documentoId}/pdf`,
        { 
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `documento_${documentoId.slice(0, 8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('PDF baixado com sucesso!');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      toast.error('Erro ao gerar PDF');
    }
  };

  // Download complete dossie PDF
  const handleDownloadDossie = async () => {
    if (!selectedTrilha?.trilha?.id) return;
    
    try {
      toast.info('Gerando dossiê completo... Isso pode levar alguns segundos.');
      const response = await axios.get(
        `${API}/api/trilhas-evidencias/${companyId}/${selectedTrilha.trilha.id}/dossie/pdf`,
        { 
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `dossie_nr1_${selectedTrilha.trilha.id.slice(0, 8)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Dossiê baixado com sucesso!');
    } catch (error) {
      console.error('Error downloading dossie:', error);
      toast.error('Erro ao gerar dossiê');
    }
  };

  // Open signature modal for current document
  const handleOpenSignatureModal = (doc) => {
    setCurrentDocument(doc);
    setSelectedSigners([]);
    setLinksGerados([]);
    loadEmployees();
    setShowSignatureModal(true);
  };

  // Toggle signer selection
  const toggleSigner = (employee) => {
    const isSelected = selectedSigners.some(s => s.id === employee.id);
    if (isSelected) {
      setSelectedSigners(selectedSigners.filter(s => s.id !== employee.id));
    } else {
      setSelectedSigners([...selectedSigners, employee]);
    }
  };

  // Send signature requests
  const handleSendSignatures = async () => {
    if (selectedSigners.length === 0) {
      toast.error('Selecione pelo menos um signatário');
      return;
    }

    setSendingSignatures(true);
    try {
      const signers = selectedSigners.map(emp => ({
        name: emp.name || emp.nome,
        email: emp.email,
        phone: emp.phone || emp.telefone,
        role: 'colaborador',
        user_id: emp.id
      }));

      const response = await axios.post(
        `${API}/api/evidencias-nr1/assinaturas/solicitar`,
        {
          document_id: currentDocument.id,
          signers,
          send_sms: false,
          expires_days: 7
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setLinksGerados(response.data.links || []);
      toast.success(`${response.data.total_enviados} link(s) de assinatura criado(s)`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar links');
    } finally {
      setSendingSignatures(false);
    }
  };

  // Start simulator
  const startSimulator = (type) => {
    if (linksGerados.length === 0) {
      toast.error('Nenhum link de assinatura disponível');
      return;
    }
    setSimulatorType(type);
    setSimulatorQueue(linksGerados.map(l => ({ ...l, signed: false })));
    setSimulatorIndex(0);
    setLgpdAccepted(false);
    setHasSignature(false);
    setShowSignatureModal(false);
    setShowSimulatorModal(true);
  };

  // Sign in simulator
  const handleSimulatorSign = async () => {
    if (!lgpdAccepted) {
      toast.error('Aceite os termos LGPD para continuar');
      return;
    }

    if (simulatorType === 'celular' && !hasSignature) {
      toast.error('Desenhe sua assinatura');
      return;
    }

    setSimulatorSigning(true);
    try {
      const current = simulatorQueue[simulatorIndex];
      
      let signatureBase64 = null;
      if (simulatorType === 'celular' && signatureCanvasRef.current) {
        signatureBase64 = signatureCanvasRef.current.getTrimmedCanvas().toDataURL('image/png');
      }

      await axios.post(
        `${API}/api/evidencias-nr1/assinaturas/assinar/${current.token}`,
        {
          consent_lgpd: true,
          signature_base64: signatureBase64,
          method: simulatorType === 'celular' ? 'draw' : 'typed'
        }
      );

      // Update queue
      const newQueue = [...simulatorQueue];
      newQueue[simulatorIndex].signed = true;
      setSimulatorQueue(newQueue);

      // Clear canvas
      if (signatureCanvasRef.current) {
        signatureCanvasRef.current.clear();
      }

      // Next or finish
      if (simulatorIndex < simulatorQueue.length - 1) {
        setSimulatorIndex(simulatorIndex + 1);
        setLgpdAccepted(false);
        setHasSignature(false);
      } else {
        toast.success('Todas as assinaturas concluídas!');
        setShowSimulatorModal(false);
        
        // Refresh trilha details
        if (selectedTrilha?.trilha?.id) {
          const updated = await axios.get(
            `${API}/api/trilhas-evidencias/${companyId}/${selectedTrilha.trilha.id}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          setSelectedTrilha(updated.data);
        }
        loadData();
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao assinar');
    } finally {
      setSimulatorSigning(false);
    }
  };

  const clearCanvas = () => {
    if (signatureCanvasRef.current) {
      signatureCanvasRef.current.clear();
      setHasSignature(false);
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

  const getTimelineIcon = (icone, tipo) => {
    switch (icone) {
      case 'play': return <Play className="h-4 w-4" />;
      case 'check': return <CheckCircle2 className="h-4 w-4" />;
      case 'flag': return <Flag className="h-4 w-4" />;
      case 'file': return <FileText className="h-4 w-4" />;
      default: return <Circle className="h-4 w-4" />;
    }
  };

  const getTimelineColor = (tipo, status) => {
    if (tipo === 'inicio') return 'bg-purple-500';
    if (tipo === 'conclusao') return 'bg-green-500';
    if (tipo === 'etapa_concluida' || status === 'completed') return 'bg-green-500';
    if (tipo === 'etapa_iniciada' || status === 'in_progress') return 'bg-blue-500';
    return 'bg-slate-500';
  };

  const formatTimelineDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  const getCurrentEtapaDocument = () => {
    if (!selectedTrilha?.trilha?.etapas) return null;
    const currentEtapa = selectedTrilha.trilha.etapas.find(
      e => e.ordem === selectedTrilha.trilha.etapa_atual
    );
    if (!currentEtapa?.documento_id) return null;
    return selectedTrilha.documentos?.find(d => d.id === currentEtapa.documento_id);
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

        {/* Etapas Estáticas - Trilha Campanha NR-1 (8 etapas) */}
        <Card className="bg-slate-800 border-slate-700 mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg text-purple-400 flex items-center gap-2">
              <Route className="h-5 w-5" />
              Trilha Campanha NR-1 Padrão
            </CardTitle>
            <CardDescription className="text-slate-400 text-sm">
              8 etapas do ciclo completo de avaliação psicossocial
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
              {[
                { num: 1, nome: 'Abertura', icon: '📋' },
                { num: 2, nome: 'Configuração', icon: '⚙️' },
                { num: 3, nome: 'Resultados', icon: '📊' },
                { num: 4, nome: 'Análise Riscos', icon: '🔍' },
                { num: 5, nome: 'Plano de Ação', icon: '📝' },
                { num: 6, nome: 'Acompanhamento', icon: '👁️' },
                { num: 7, nome: 'Encerramento', icon: '🏁' },
                { num: 8, nome: 'Dossiê Final', icon: '📁' },
              ].map((etapa, index, arr) => (
                <div key={etapa.num} className="flex items-center">
                  <div className="flex flex-col items-center min-w-[80px]">
                    <div className="w-10 h-10 rounded-full bg-purple-500/20 border-2 border-purple-500/50 flex items-center justify-center text-lg">
                      {etapa.icon}
                    </div>
                    <span className="text-xs text-white font-medium mt-1 text-center">{etapa.num}. {etapa.nome}</span>
                  </div>
                  {index < arr.length - 1 && (
                    <ChevronRight className="h-4 w-4 text-purple-400 mx-1 flex-shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Etapas Estáticas - Trilha Pulso (3 etapas) */}
        <Card className="bg-slate-800 border-slate-700 mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg text-teal-400 flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Trilha Pulso NR-1
            </CardTitle>
            <CardDescription className="text-slate-400 text-sm">
              3 etapas para reavaliação periódica entre campanhas completas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-start gap-1">
              {[
                { num: 1, nome: 'Abertura Pulso', icon: '🚀' },
                { num: 2, nome: 'Relatório Pulso', icon: '📈' },
                { num: 3, nome: 'Atualização Plano', icon: '🔄' },
              ].map((etapa, index, arr) => (
                <div key={etapa.num} className="flex items-center">
                  <div className="flex flex-col items-center min-w-[100px]">
                    <div className="w-10 h-10 rounded-full bg-teal-500/20 border-2 border-teal-500/50 flex items-center justify-center text-lg">
                      {etapa.icon}
                    </div>
                    <span className="text-xs text-white font-medium mt-1 text-center">{etapa.num}. {etapa.nome}</span>
                  </div>
                  {index < arr.length - 1 && (
                    <ChevronRight className="h-4 w-4 text-teal-400 mx-1 flex-shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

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

              <div className="py-4 space-y-4">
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

                {/* Current Document Action */}
                {selectedTrilha.trilha.status === 'active' && (
                  <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-purple-300 font-medium flex items-center gap-2">
                          <FileSignature className="h-4 w-4" />
                          Documento da Etapa Atual
                        </h4>
                        <p className="text-sm text-purple-200/70 mt-1">
                          {getCurrentEtapaDocument()?.title || 'Documento pendente'}
                        </p>
                      </div>
                      {getCurrentEtapaDocument() && (
                        <Button
                          onClick={() => handleOpenSignatureModal(getCurrentEtapaDocument())}
                          className="bg-purple-600 hover:bg-purple-700"
                          data-testid="send-signature-btn"
                        >
                          <Send className="h-4 w-4 mr-2" />
                          Enviar para Assinatura
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Tabs */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-3 bg-slate-900">
                    <TabsTrigger value="etapas" className="data-[state=active]:bg-purple-600">
                      <Target className="h-4 w-4 mr-2" />
                      Etapas
                    </TabsTrigger>
                    <TabsTrigger value="timeline" className="data-[state=active]:bg-purple-600" data-testid="timeline-tab">
                      <History className="h-4 w-4 mr-2" />
                      Timeline
                    </TabsTrigger>
                    <TabsTrigger value="documentos" className="data-[state=active]:bg-purple-600">
                      <FileText className="h-4 w-4 mr-2" />
                      Documentos
                    </TabsTrigger>
                  </TabsList>

                  {/* Etapas Tab */}
                  <TabsContent value="etapas" className="mt-4">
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
                  </TabsContent>

                  {/* Timeline Tab */}
                  <TabsContent value="timeline" className="mt-4">
                    {loadingTimeline ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
                      </div>
                    ) : timeline.length > 0 ? (
                      <div className="relative">
                        {/* Timeline vertical line */}
                        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gradient-to-b from-purple-500 via-blue-500 to-green-500" />
                        
                        <div className="space-y-4">
                          {timeline.map((item, index) => {
                            const color = getTimelineColor(item.tipo, item.status);
                            const isLast = index === timeline.length - 1;
                            
                            return (
                              <div key={index} className="relative flex items-start gap-4 pl-2">
                                {/* Icon circle */}
                                <div className={`relative z-10 w-8 h-8 rounded-full ${color} flex items-center justify-center text-white shadow-lg ${
                                  item.tipo === 'inicio' ? 'ring-2 ring-purple-400 ring-offset-2 ring-offset-slate-800' :
                                  item.tipo === 'conclusao' ? 'ring-2 ring-green-400 ring-offset-2 ring-offset-slate-800' : ''
                                }`}>
                                  {getTimelineIcon(item.icone, item.tipo)}
                                </div>
                                
                                {/* Content */}
                                <div className={`flex-1 pb-4 ${!isLast ? 'border-b border-slate-700/50' : ''}`}>
                                  <div className="flex items-center justify-between">
                                    <h4 className="text-sm font-medium text-white">{item.titulo}</h4>
                                    <span className="text-xs text-slate-500">
                                      {formatTimelineDate(item.data)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-400 mt-1">{item.descricao}</p>
                                  {item.status && (
                                    <Badge 
                                      className={`mt-2 text-xs ${
                                        item.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                                        item.status === 'in_progress' ? 'bg-blue-500/20 text-blue-400' :
                                        'bg-slate-500/20 text-slate-400'
                                      }`}
                                    >
                                      {ETAPA_STATUS_CONFIG[item.status]?.label || item.status}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <History className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                        <p className="text-slate-400">Nenhum evento registrado ainda</p>
                      </div>
                    )}
                  </TabsContent>

                  {/* Documentos Tab */}
                  <TabsContent value="documentos" className="mt-4">
                    {selectedTrilha.documentos?.length > 0 ? (
                      <div>
                        {selectedTrilha.documentos.length >= 2 && (
                          <div className="flex justify-end mb-3">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDownloadDossie()}
                              className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10"
                              data-testid="download-dossie-btn"
                            >
                              <Book className="h-4 w-4 mr-2" />
                              Baixar Dossiê Completo
                            </Button>
                          </div>
                        )}
                        <div className="grid gap-2">
                          {selectedTrilha.documentos.map((doc) => (
                            <div key={doc.id} className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-lg group hover:bg-slate-900/70 transition-colors">
                              <FileText className="h-5 w-5 text-teal-400" />
                              <div className="flex-1">
                                <p className="text-sm text-white">{doc.title}</p>
                                <p className="text-xs text-slate-400">
                                  {new Date(doc.created_at).toLocaleDateString('pt-BR')}
                                  {doc.required_signatures > 0 && (
                                    <span className="ml-2">
                                      • Assinaturas: {doc.completed_signatures || 0}/{doc.required_signatures}
                                    </span>
                                  )}
                                </p>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadPdf(doc.id);
                                }}
                                className="opacity-0 group-hover:opacity-100 text-teal-400 hover:text-teal-300 transition-opacity"
                                data-testid={`download-pdf-${doc.id}`}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Badge variant="outline" className="border-slate-600 text-slate-300 text-xs">
                                {doc.status}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <FileText className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                        <p className="text-slate-400">Nenhum documento gerado ainda</p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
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

      {/* Signature Selection Modal */}
      <Dialog open={showSignatureModal} onOpenChange={setShowSignatureModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSignature className="h-5 w-5 text-teal-400" />
              Enviar para Assinatura
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Selecione os colaboradores que devem assinar este documento
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-4">
            {/* Document Info */}
            {currentDocument && (
              <div className="bg-slate-900/50 rounded-lg p-3">
                <p className="text-sm text-white font-medium">{currentDocument.title}</p>
                <p className="text-xs text-slate-400">{currentDocument.type}</p>
              </div>
            )}

            {/* Employee List */}
            {loadingEmployees ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-teal-400" />
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {employees.length > 0 ? employees.map((emp) => {
                  const isSelected = selectedSigners.some(s => s.id === emp.id);
                  return (
                    <div
                      key={emp.id}
                      onClick={() => toggleSigner(emp)}
                      className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                        isSelected ? 'bg-teal-500/20 border border-teal-500/50' : 'bg-slate-900/50 hover:bg-slate-700'
                      }`}
                    >
                      <Checkbox checked={isSelected} />
                      <div className="flex-1">
                        <p className="text-sm text-white">{emp.name || emp.nome}</p>
                        <p className="text-xs text-slate-400">
                          {emp.email} • {emp.phone || emp.telefone || 'Sem telefone'}
                        </p>
                      </div>
                      {isSelected && <Check className="h-4 w-4 text-teal-400" />}
                    </div>
                  );
                }) : (
                  <p className="text-center text-slate-400 py-4">Nenhum colaborador cadastrado</p>
                )}
              </div>
            )}

            {/* Selected Count */}
            {selectedSigners.length > 0 && (
              <p className="text-sm text-teal-400">
                {selectedSigners.length} signatário(s) selecionado(s)
              </p>
            )}

            {/* Links Generated */}
            {linksGerados.length > 0 && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                <p className="text-green-300 font-medium mb-3">Links de assinatura criados!</p>
                <div className="flex gap-2">
                  <Button onClick={() => startSimulator('celular')} className="flex-1 bg-blue-600 hover:bg-blue-700">
                    <Smartphone className="h-4 w-4 mr-2" />
                    Simular Celular
                  </Button>
                  <Button onClick={() => startSimulator('email')} variant="outline" className="flex-1 border-slate-600">
                    <Mail className="h-4 w-4 mr-2" />
                    Simular Email
                  </Button>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSignatureModal(false)} className="border-slate-600 text-slate-300">
              Cancelar
            </Button>
            {linksGerados.length === 0 && (
              <Button
                onClick={handleSendSignatures}
                disabled={sendingSignatures || selectedSigners.length === 0}
                className="bg-teal-600 hover:bg-teal-700"
              >
                {sendingSignatures ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Gerar Links ({selectedSigners.length})
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Simulator Modal */}
      <Dialog open={showSimulatorModal} onOpenChange={setShowSimulatorModal}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-md p-0 overflow-hidden">
          {/* Phone Frame */}
          <div className="bg-slate-800 p-3 flex items-center justify-between border-b border-slate-700">
            <div className="flex items-center gap-2">
              {simulatorType === 'celular' ? (
                <Smartphone className="h-4 w-4 text-teal-400" />
              ) : (
                <Mail className="h-4 w-4 text-teal-400" />
              )}
              <span className="text-sm text-white">
                Simulador de {simulatorType === 'celular' ? 'Celular' : 'Email'}
              </span>
            </div>
            <span className="text-xs text-slate-400">
              {simulatorIndex + 1}/{simulatorQueue.length}
            </span>
          </div>

          <div className="p-6 space-y-4">
            {simulatorQueue[simulatorIndex] && (
              <>
                {/* Signer Info */}
                <div className="text-center">
                  <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                    <UserCheck className="h-8 w-8 text-teal-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    {simulatorQueue[simulatorIndex].signer_name}
                  </h3>
                  <p className="text-sm text-slate-400">
                    {simulatorQueue[simulatorIndex].signer_phone || simulatorQueue[simulatorIndex].signer_email}
                  </p>
                </div>

                {/* Document Title */}
                <div className="bg-slate-800 rounded-lg p-3 text-center">
                  <p className="text-xs text-slate-400">Documento</p>
                  <p className="text-sm text-white font-medium">{currentDocument?.title}</p>
                </div>

                {/* Signature Area */}
                {simulatorType === 'celular' && (
                  <div>
                    <label className="text-sm text-slate-300 mb-2 block">Desenhe sua assinatura:</label>
                    <div className="border-2 border-dashed border-slate-600 rounded-lg bg-white relative">
                      <SignatureCanvas
                        ref={signatureCanvasRef}
                        canvasProps={{
                          width: 350,
                          height: 150,
                          className: 'signature-canvas rounded-lg'
                        }}
                        onEnd={() => setHasSignature(true)}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearCanvas}
                      className="mt-2 text-slate-400 hover:text-white"
                    >
                      <RefreshCw className="h-3 w-3 mr-1" />
                      Limpar
                    </Button>
                  </div>
                )}

                {/* LGPD Consent */}
                <div 
                  className="flex items-start gap-3 p-3 bg-slate-800 rounded-lg cursor-pointer"
                  onClick={() => setLgpdAccepted(!lgpdAccepted)}
                >
                  <Checkbox checked={lgpdAccepted} />
                  <p className="text-xs text-slate-300">
                    Declaro que li e concordo com os termos da LGPD para assinatura digital deste documento.
                  </p>
                </div>

                {/* Progress Bar */}
                <Progress 
                  value={((simulatorIndex + 1) / simulatorQueue.length) * 100} 
                  className="h-2"
                />
              </>
            )}
          </div>

          <DialogFooter className="p-4 bg-slate-800 border-t border-slate-700">
            <Button
              onClick={handleSimulatorSign}
              disabled={simulatorSigning || !lgpdAccepted || (simulatorType === 'celular' && !hasSignature)}
              className="w-full bg-teal-600 hover:bg-teal-700"
              data-testid="sign-simulator-btn"
            >
              {simulatorSigning ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <PenTool className="h-4 w-4 mr-2" />
              )}
              {simulatorIndex < simulatorQueue.length - 1 ? 'Assinar e Próximo' : 'Assinar e Finalizar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TrilhasGerenciamentoPage;

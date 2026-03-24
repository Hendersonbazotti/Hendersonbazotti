import React, { useState, useEffect, useCallback } from 'react';
import EmpresaSidebar from '@/components/EmpresaSidebar';
import { 
  Megaphone, FileText, BarChart3, MessageSquare, Plus, 
  Send, Edit2, Trash2, Eye, EyeOff, Calendar, MapPin,
  Users, CheckCircle2, Clock, ChevronRight, X, Loader2,
  PieChart, List, MessageCircle, Archive, RefreshCw,
  AlertCircle, ThumbsUp, ExternalLink, Monitor, UserCheck,
  UserX, Mail, Phone, Search, CreditCard, Heart, Shield,
  AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// Tipos de publicação
const TIPOS_PUBLICACAO = [
  { value: 'comunicado', label: 'Comunicado', icon: Megaphone, color: 'bg-blue-100 text-blue-700' },
  { value: 'noticia', label: 'Notícia', icon: FileText, color: 'bg-green-100 text-green-700' },
  { value: 'aviso', label: 'Aviso', icon: AlertCircle, color: 'bg-amber-100 text-amber-700' },
  { value: 'evento', label: 'Evento', icon: Calendar, color: 'bg-purple-100 text-purple-700' }
];

// Status de sugestões
const STATUS_SUGESTAO = {
  nova: { label: 'Nova', color: 'bg-blue-100 text-blue-700' },
  em_analise: { label: 'Em Análise', color: 'bg-amber-100 text-amber-700' },
  respondida: { label: 'Respondida', color: 'bg-green-100 text-green-700' },
  arquivada: { label: 'Arquivada', color: 'bg-slate-100 text-slate-700' }
};

// Status de denúncias
const STATUS_DENUNCIA = {
  nova: { label: 'Nova', color: 'bg-red-100 text-red-700' },
  em_analise: { label: 'Em Análise', color: 'bg-amber-100 text-amber-700' },
  encerrada: { label: 'Encerrada', color: 'bg-green-100 text-green-700' }
};

// Tipos de denúncia
const TIPOS_DENUNCIA = {
  assedio_moral: 'Assédio Moral',
  assedio_sexual: 'Assédio Sexual',
  discriminacao: 'Discriminação',
  fraude: 'Fraude/Corrupção',
  seguranca: 'Risco de Segurança',
  outros: 'Outros'
};

function PortalColaboradorAdminPage() {
  const [companyId, setCompanyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('publicacoes');
  
  // Stats
  const [stats, setStats] = useState(null);
  
  // Publicações
  const [publicacoes, setPublicacoes] = useState([]);
  const [showPublicacaoModal, setShowPublicacaoModal] = useState(false);
  const [editingPublicacao, setEditingPublicacao] = useState(null);
  const [publicacaoForm, setPublicacaoForm] = useState({
    tipo: 'comunicado',
    titulo: '',
    conteudo: '',
    imagem_url: '',
    data_evento: '',
    local_evento: '',
    publicado: true
  });
  
  // Enquetes
  const [enquetes, setEnquetes] = useState([]);
  const [showEnqueteModal, setShowEnqueteModal] = useState(false);
  const [showResultadosModal, setShowResultadosModal] = useState(false);
  const [selectedEnquete, setSelectedEnquete] = useState(null);
  const [enqueteForm, setEnqueteForm] = useState({
    tipo: 'enquete',
    titulo: '',
    descricao: '',
    perguntas: [{ texto: '', opcoes: ['', ''], obrigatoria: true }],
    gerar_evidencia: true,
    anonima: false,
    data_inicio: new Date().toISOString().split('T')[0],
    data_fim: ''
  });
  
  // Sugestões
  const [sugestoes, setSugestoes] = useState([]);
  const [showRespostaModal, setShowRespostaModal] = useState(false);
  const [selectedSugestao, setSelectedSugestao] = useState(null);
  const [respostaForm, setRespostaForm] = useState({
    status: 'em_analise',
    resposta: ''
  });
  
  // Solicitações de ativação
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [showSolicitacaoModal, setShowSolicitacaoModal] = useState(false);
  const [selectedSolicitacao, setSelectedSolicitacao] = useState(null);
  const [colaboradoresBusca, setColaboradoresBusca] = useState([]);
  const [motivoNaoEncontrado, setMotivoNaoEncontrado] = useState('');
  const [filtroSolicitacao, setFiltroSolicitacao] = useState('pendente');
  
  // Denúncias/Ouvidoria
  const [denuncias, setDenuncias] = useState([]);
  const [showDenunciaModal, setShowDenunciaModal] = useState(false);
  const [selectedDenuncia, setSelectedDenuncia] = useState(null);
  const [filtroDenuncia, setFiltroDenuncia] = useState('nova');
  
  // Ouvidoria - Acesso Restrito do Auditor
  const [ouvidoriaAutenticado, setOuvidoriaAutenticado] = useState(false);
  const [ouvidoriaLoginForm, setOuvidoriaLoginForm] = useState({ email: '', senha: '' });
  const [ouvidoriaLoginError, setOuvidoriaLoginError] = useState('');
  const [denunciaAcoes, setDenunciaAcoes] = useState({});
  const [salvandoAcao, setSalvandoAcao] = useState(null);
  
  // Familiares Telemedicina
  const [familiares, setFamiliares] = useState([]);
  const [filtroFamiliar, setFiltroFamiliar] = useState('pendente');
  
  const [saving, setSaving] = useState(false);

  // Carregar dados iniciais
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const token = localStorage.getItem('token');
        const meResponse = await axios.get(`${API}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const empresaId = meResponse.data.empresa_id;
        setCompanyId(empresaId);
        
        await Promise.all([
          loadStats(empresaId),
          loadPublicacoes(empresaId),
          loadEnquetes(empresaId),
          loadSugestoes(empresaId),
          loadSolicitacoes(empresaId),
          loadDenuncias(empresaId),
          loadFamiliares(empresaId)
        ]);
      } catch (error) {
        console.error('Erro ao carregar dados:', error);
        toast.error('Erro ao carregar dados do portal');
      } finally {
        setLoading(false);
      }
    };
    
    fetchInitialData();
  }, []);

  const getAuthHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });

  const loadStats = async (empresaId) => {
    try {
      const response = await axios.get(
        `${API}/api/portal-admin/${empresaId}/stats`,
        getAuthHeaders()
      );
      setStats(response.data);
    } catch (error) {
      console.error('Erro ao carregar stats:', error);
    }
  };

  const loadPublicacoes = async (empresaId) => {
    try {
      const response = await axios.get(
        `${API}/api/portal-admin/${empresaId}/publicacoes`,
        getAuthHeaders()
      );
      setPublicacoes(response.data.publicacoes || []);
    } catch (error) {
      console.error('Erro ao carregar publicações:', error);
    }
  };

  const loadEnquetes = async (empresaId) => {
    try {
      const response = await axios.get(
        `${API}/api/portal-admin/${empresaId}/enquetes`,
        getAuthHeaders()
      );
      setEnquetes(response.data.enquetes || []);
    } catch (error) {
      console.error('Erro ao carregar enquetes:', error);
    }
  };

  const loadSugestoes = async (empresaId) => {
    try {
      const response = await axios.get(
        `${API}/api/portal-admin/${empresaId}/sugestoes`,
        getAuthHeaders()
      );
      setSugestoes(response.data.sugestoes || []);
    } catch (error) {
      console.error('Erro ao carregar sugestões:', error);
    }
  };

  const loadSolicitacoes = async (empresaId) => {
    try {
      const response = await axios.get(
        `${API}/api/portal-colaborador/solicitacoes-ativacao/${empresaId}`,
        getAuthHeaders()
      );
      setSolicitacoes(response.data || []);
    } catch (error) {
      console.error('Erro ao carregar solicitações:', error);
    }
  };

  const loadDenuncias = async (empresaId) => {
    try {
      const response = await axios.get(
        `${API}/api/portal-admin/${empresaId}/denuncias`,
        getAuthHeaders()
      );
      setDenuncias(response.data.denuncias || []);
    } catch (error) {
      console.error('Erro ao carregar denúncias:', error);
    }
  };

  const loadFamiliares = async (empresaId) => {
    try {
      const response = await axios.get(
        `${API}/api/portal-admin/${empresaId}/familiares-pendentes?status=todos`,
        getAuthHeaders()
      );
      setFamiliares(response.data.familiares || []);
    } catch (error) {
      console.error('Erro ao carregar familiares:', error);
    }
  };

  const refreshData = useCallback(() => {
    if (companyId) {
      loadStats(companyId);
      loadPublicacoes(companyId);
      loadEnquetes(companyId);
      loadSugestoes(companyId);
      loadSolicitacoes(companyId);
      loadDenuncias(companyId);
      loadFamiliares(companyId);
    }
  }, [companyId]);

  // ===================== SOLICITAÇÕES DE ATIVAÇÃO =====================

  const handleAbrirSolicitacao = async (solicitacao) => {
    setSelectedSolicitacao(solicitacao);
    setMotivoNaoEncontrado('');
    setColaboradoresBusca([]);
    setShowSolicitacaoModal(true);
    
    // Buscar colaboradores que podem ser vinculados
    try {
      const response = await axios.get(
        `${API}/api/portal-colaborador/solicitacoes-ativacao/${solicitacao.id}/buscar-colaborador`,
        getAuthHeaders()
      );
      setColaboradoresBusca(response.data.colaboradores_encontrados || []);
    } catch (error) {
      console.error('Erro ao buscar colaboradores:', error);
    }
  };

  const handleValidarSolicitacao = async (colaboradorId) => {
    if (!selectedSolicitacao) return;
    
    setSaving(true);
    try {
      const response = await axios.post(
        `${API}/api/portal-colaborador/solicitacoes-ativacao/${selectedSolicitacao.id}/validar`,
        {
          acao: 'validar',
          colaborador_id: colaboradorId,
          empresa_id: companyId,
          rh_user_id: 'admin'
        },
        getAuthHeaders()
      );
      
      toast.success('Convite enviado com sucesso!');
      setShowSolicitacaoModal(false);
      loadSolicitacoes(companyId);
      
      // Mostrar preview do email
      if (response.data.email_preview) {
        console.log('Email enviado:', response.data.email_preview);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao validar solicitação');
    } finally {
      setSaving(false);
    }
  };

  const handleMarcarNaoEncontrado = async () => {
    if (!selectedSolicitacao) return;
    
    setSaving(true);
    try {
      await axios.post(
        `${API}/api/portal-colaborador/solicitacoes-ativacao/${selectedSolicitacao.id}/validar`,
        {
          acao: 'nao_encontrado',
          motivo: motivoNaoEncontrado || 'Dados não encontrados no cadastro do RH',
          rh_user_id: 'admin'
        },
        getAuthHeaders()
      );
      
      toast.success('Solicitação marcada como não encontrada. E-mail de orientação enviado.');
      setShowSolicitacaoModal(false);
      loadSolicitacoes(companyId);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao processar solicitação');
    } finally {
      setSaving(false);
    }
  };

  // ===================== PUBLICAÇÕES =====================

  const handleSavePublicacao = async () => {
    if (!publicacaoForm.titulo || !publicacaoForm.conteudo) {
      toast.error('Preencha título e conteúdo');
      return;
    }
    
    setSaving(true);
    try {
      if (editingPublicacao) {
        await axios.put(
          `${API}/api/portal-admin/${companyId}/publicacoes/${editingPublicacao.id}`,
          publicacaoForm,
          getAuthHeaders()
        );
        toast.success('Publicação atualizada!');
      } else {
        await axios.post(
          `${API}/api/portal-admin/${companyId}/publicacoes`,
          publicacaoForm,
          getAuthHeaders()
        );
        toast.success('Publicação criada!');
      }
      
      setShowPublicacaoModal(false);
      setEditingPublicacao(null);
      setPublicacaoForm({
        tipo: 'comunicado',
        titulo: '',
        conteudo: '',
        imagem_url: '',
        data_evento: '',
        local_evento: '',
        publicado: true
      });
      refreshData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao salvar publicação');
    } finally {
      setSaving(false);
    }
  };

  const handleEditPublicacao = (pub) => {
    setEditingPublicacao(pub);
    setPublicacaoForm({
      tipo: pub.tipo,
      titulo: pub.titulo,
      conteudo: pub.conteudo,
      imagem_url: pub.imagem_url || '',
      data_evento: pub.data_evento || '',
      local_evento: pub.local_evento || '',
      publicado: pub.publicado
    });
    setShowPublicacaoModal(true);
  };

  const handleDeletePublicacao = async (pubId) => {
    if (!window.confirm('Excluir esta publicação?')) return;
    
    try {
      await axios.delete(
        `${API}/api/portal-admin/${companyId}/publicacoes/${pubId}`,
        getAuthHeaders()
      );
      toast.success('Publicação excluída');
      refreshData();
    } catch (error) {
      toast.error('Erro ao excluir publicação');
    }
  };

  const handleTogglePublicacao = async (pub) => {
    try {
      await axios.put(
        `${API}/api/portal-admin/${companyId}/publicacoes/${pub.id}`,
        { publicado: !pub.publicado },
        getAuthHeaders()
      );
      toast.success(pub.publicado ? 'Publicação ocultada' : 'Publicação visível');
      refreshData();
    } catch (error) {
      toast.error('Erro ao alterar visibilidade');
    }
  };

  // ===================== ENQUETES =====================

  const handleSaveEnquete = async () => {
    if (!enqueteForm.titulo) {
      toast.error('Preencha o título da enquete');
      return;
    }
    
    // Validar perguntas
    const perguntasValidas = enqueteForm.perguntas.filter(p => p.texto.trim() !== '');
    if (perguntasValidas.length === 0) {
      toast.error('Adicione pelo menos 1 pergunta');
      return;
    }
    
    // Validar opções em cada pergunta
    for (let i = 0; i < perguntasValidas.length; i++) {
      const opcoesValidas = perguntasValidas[i].opcoes.filter(o => o.trim() !== '');
      if (opcoesValidas.length < 2) {
        toast.error(`Pergunta ${i + 1} deve ter pelo menos 2 opções`);
        return;
      }
      perguntasValidas[i].opcoes = opcoesValidas;
    }
    
    setSaving(true);
    try {
      await axios.post(
        `${API}/api/portal-admin/${companyId}/enquetes`,
        {
          tipo: enqueteForm.tipo,
          titulo: enqueteForm.titulo,
          descricao: enqueteForm.descricao,
          perguntas: perguntasValidas,
          gerar_evidencia: enqueteForm.gerar_evidencia,
          anonima: enqueteForm.anonima,
          data_inicio: enqueteForm.data_inicio || null,
          data_fim: enqueteForm.data_fim || null
        },
        getAuthHeaders()
      );
      toast.success('Enquete criada!');
      
      setShowEnqueteModal(false);
      setEnqueteForm({
        tipo: 'enquete',
        titulo: '',
        descricao: '',
        perguntas: [{ texto: '', opcoes: ['', ''], obrigatoria: true }],
        gerar_evidencia: true,
        anonima: false,
        data_inicio: new Date().toISOString().split('T')[0],
        data_fim: ''
      });
      refreshData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar enquete');
    } finally {
      setSaving(false);
    }
  };

  const handleViewResultados = async (enquete) => {
    try {
      const response = await axios.get(
        `${API}/api/portal-admin/${companyId}/enquetes/${enquete.id}`,
        getAuthHeaders()
      );
      setSelectedEnquete(response.data);
      setShowResultadosModal(true);
    } catch (error) {
      toast.error('Erro ao carregar resultados');
    }
  };

  const handleEncerrarEnquete = async (enqueteId) => {
    if (!window.confirm('Encerrar esta enquete? Não será mais possível receber respostas.')) return;
    
    try {
      await axios.put(
        `${API}/api/portal-admin/${companyId}/enquetes/${enqueteId}/encerrar`,
        {},
        getAuthHeaders()
      );
      toast.success('Enquete encerrada');
      refreshData();
    } catch (error) {
      toast.error('Erro ao encerrar enquete');
    }
  };

  const handleDeleteEnquete = async (enqueteId) => {
    if (!window.confirm('Excluir esta enquete e todas as respostas?')) return;
    
    try {
      await axios.delete(
        `${API}/api/portal-admin/${companyId}/enquetes/${enqueteId}`,
        getAuthHeaders()
      );
      toast.success('Enquete excluída');
      refreshData();
    } catch (error) {
      toast.error('Erro ao excluir enquete');
    }
  };

  // Funções para perguntas
  const addPergunta = () => {
    setEnqueteForm(prev => ({
      ...prev,
      perguntas: [...prev.perguntas, { texto: '', opcoes: ['', ''], obrigatoria: true }]
    }));
  };

  const removePergunta = (index) => {
    if (enqueteForm.perguntas.length <= 1) return;
    setEnqueteForm(prev => ({
      ...prev,
      perguntas: prev.perguntas.filter((_, i) => i !== index)
    }));
  };

  const updatePergunta = (index, field, value) => {
    setEnqueteForm(prev => ({
      ...prev,
      perguntas: prev.perguntas.map((p, i) => 
        i === index ? { ...p, [field]: value } : p
      )
    }));
  };

  const addOpcaoToPergunta = (perguntaIndex) => {
    setEnqueteForm(prev => ({
      ...prev,
      perguntas: prev.perguntas.map((p, i) => 
        i === perguntaIndex ? { ...p, opcoes: [...p.opcoes, ''] } : p
      )
    }));
  };

  const removeOpcaoFromPergunta = (perguntaIndex, opcaoIndex) => {
    const pergunta = enqueteForm.perguntas[perguntaIndex];
    if (pergunta.opcoes.length <= 2) return;
    setEnqueteForm(prev => ({
      ...prev,
      perguntas: prev.perguntas.map((p, i) => 
        i === perguntaIndex ? { ...p, opcoes: p.opcoes.filter((_, oi) => oi !== opcaoIndex) } : p
      )
    }));
  };

  const updateOpcaoInPergunta = (perguntaIndex, opcaoIndex, value) => {
    setEnqueteForm(prev => ({
      ...prev,
      perguntas: prev.perguntas.map((p, i) => 
        i === perguntaIndex ? { 
          ...p, 
          opcoes: p.opcoes.map((o, oi) => oi === opcaoIndex ? value : o) 
        } : p
      )
    }));
  };

  // ===================== DENÚNCIAS/OUVIDORIA =====================

  const handleAtualizarDenuncia = async (status) => {
    if (!selectedDenuncia) return;
    
    setSaving(true);
    try {
      await axios.put(
        `${API}/api/portal-admin/${companyId}/denuncias/${selectedDenuncia.id}`,
        { status },
        getAuthHeaders()
      );
      toast.success('Denúncia atualizada');
      setShowDenunciaModal(false);
      loadDenuncias(companyId);
    } catch (error) {
      toast.error('Erro ao atualizar denúncia');
    } finally {
      setSaving(false);
    }
  };

  // ===================== OUVIDORIA - LOGIN AUDITOR =====================
  const handleOuvidoriaLogin = async () => {
    setOuvidoriaLoginError('');
    try {
      const response = await axios.post(`${API}/api/auth/login`, {
        email: ouvidoriaLoginForm.email,
        password: ouvidoriaLoginForm.senha
      });
      if (response.data?.user?.role === 'ouvidoria') {
        setOuvidoriaAutenticado(true);
        toast.success('Acesso autorizado - Auditor');
        // Load existing acoes
        const acoes = {};
        denuncias.forEach(d => { if (d.observacao) acoes[d.id] = d.observacao; });
        setDenunciaAcoes(acoes);
      } else {
        setOuvidoriaLoginError('Apenas o auditor da empresa tem acesso à Ouvidoria.');
      }
    } catch {
      setOuvidoriaLoginError('Credenciais inválidas.');
    }
  };

  const handleSalvarAcaoDenuncia = async (denunciaId) => {
    setSalvandoAcao(denunciaId);
    try {
      await axios.put(
        `${API}/api/portal-admin/${companyId}/denuncias/${denunciaId}`,
        { observacao: denunciaAcoes[denunciaId] || '', status: 'em_analise' },
        getAuthHeaders()
      );
      toast.success('Ação registrada com sucesso');
      loadDenuncias(companyId);
    } catch {
      toast.error('Erro ao salvar ação');
    } finally {
      setSalvandoAcao(null);
    }
  };

  // ===================== FAMILIARES TELEMEDICINA =====================

  const handleAprovarFamiliar = async (familiarId) => {
    try {
      await axios.put(
        `${API}/api/portal-admin/${companyId}/familiares/${familiarId}/aprovar`,
        {},
        getAuthHeaders()
      );
      toast.success('Familiar aprovado!');
      loadFamiliares(companyId);
      loadStats(companyId);
    } catch (error) {
      toast.error('Erro ao aprovar familiar');
    }
  };

  const handleRejeitarFamiliar = async (familiarId) => {
    if (!window.confirm('Rejeitar este familiar?')) return;
    try {
      await axios.put(
        `${API}/api/portal-admin/${companyId}/familiares/${familiarId}/rejeitar`,
        {},
        getAuthHeaders()
      );
      toast.success('Familiar rejeitado');
      loadFamiliares(companyId);
      loadStats(companyId);
    } catch (error) {
      toast.error('Erro ao rejeitar familiar');
    }
  };

  // ===================== SUGESTÕES =====================

  const handleOpenResposta = (sugestao) => {
    setSelectedSugestao(sugestao);
    setRespostaForm({
      status: sugestao.status || 'em_analise',
      resposta: sugestao.resposta || ''
    });
    setShowRespostaModal(true);
  };

  const handleSaveResposta = async () => {
    setSaving(true);
    try {
      await axios.put(
        `${API}/api/portal-admin/${companyId}/sugestoes/${selectedSugestao.id}`,
        respostaForm,
        getAuthHeaders()
      );
      toast.success('Sugestão atualizada!');
      setShowRespostaModal(false);
      refreshData();
    } catch (error) {
      toast.error('Erro ao salvar resposta');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSugestao = async (sugestaoId) => {
    if (!window.confirm('Excluir esta sugestão?')) return;
    
    try {
      await axios.delete(
        `${API}/api/portal-admin/${companyId}/sugestoes/${sugestaoId}`,
        getAuthHeaders()
      );
      toast.success('Sugestão excluída');
      refreshData();
    } catch (error) {
      toast.error('Erro ao excluir sugestão');
    }
  };

  // ===================== RENDER =====================

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="portal-colaborador-admin-page">
      <EmpresaSidebar />
      
      <div className="pl-64">
        <div className="p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="h-7 w-7 text-purple-600" />
                Portal do Colaborador
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                Gerencie publicações, enquetes e sugestões para os colaboradores
              </p>
            </div>
            <Button 
              onClick={refreshData}
              variant="outline"
              size="sm"
              data-testid="refresh-btn"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
          </div>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-4 gap-4 mb-6">
              <Card className="bg-white">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Publicações</p>
                      <p className="text-2xl font-bold">{stats.publicacoes?.total || 0}</p>
                      <p className="text-xs text-green-600">{stats.publicacoes?.publicadas || 0} ativas</p>
                    </div>
                    <FileText className="h-8 w-8 text-slate-300" />
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Enquetes</p>
                      <p className="text-2xl font-bold text-purple-600">{stats.enquetes?.total || 0}</p>
                      <p className="text-xs text-purple-600">{stats.enquetes?.ativas || 0} ativas</p>
                    </div>
                    <BarChart3 className="h-8 w-8 text-purple-300" />
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Sugestões</p>
                      <p className="text-2xl font-bold text-amber-600">{stats.sugestoes?.novas || 0}</p>
                      <p className="text-xs text-slate-500">{stats.sugestoes?.total || 0} total</p>
                    </div>
                    <MessageSquare className="h-8 w-8 text-amber-300" />
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Respostas Coletadas</p>
                      <p className="text-2xl font-bold text-green-600">{stats.enquetes?.total_respostas || 0}</p>
                      <p className="text-xs text-green-600">{stats.evidencias_geradas || 0} evidências</p>
                    </div>
                    <Send className="h-8 w-8 text-green-300" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="bg-white border flex-wrap">
              <TabsTrigger value="publicacoes" className="data-[state=active]:bg-purple-50">
                <FileText className="h-4 w-4 mr-2" />
                Publicações
              </TabsTrigger>
              <TabsTrigger value="enquetes" className="data-[state=active]:bg-purple-50">
                <BarChart3 className="h-4 w-4 mr-2" />
                Enquetes
              </TabsTrigger>
              <TabsTrigger value="sugestoes" className="data-[state=active]:bg-purple-50">
                <MessageSquare className="h-4 w-4 mr-2" />
                Sugestões
              </TabsTrigger>
              <TabsTrigger value="ouvidoria" className="data-[state=active]:bg-red-50 data-[state=active]:text-red-700">
                <AlertTriangle className="h-4 w-4 mr-2" />
                Ouvidoria
                {stats?.denuncias?.novas > 0 && (
                  <Badge className="ml-2 bg-red-500 text-white text-xs">
                    {stats.denuncias.novas}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="familiares" className="data-[state=active]:bg-rose-50 data-[state=active]:text-rose-700">
                <Heart className="h-4 w-4 mr-2" />
                Familiares
                {stats?.familiares?.pendentes > 0 && (
                  <Badge className="ml-2 bg-rose-500 text-white text-xs">
                    {stats.familiares.pendentes}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="solicitacoes" className="data-[state=active]:bg-amber-50 data-[state=active]:text-amber-700">
                <UserCheck className="h-4 w-4 mr-2" />
                Solicitações
                {solicitacoes.filter(s => s.status === 'pendente').length > 0 && (
                  <Badge className="ml-2 bg-amber-500 text-white text-xs">
                    {solicitacoes.filter(s => s.status === 'pendente').length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="visualizacao" className="data-[state=active]:bg-teal-50 data-[state=active]:text-teal-700">
                <Monitor className="h-4 w-4 mr-2" />
                Preview
              </TabsTrigger>
            </TabsList>

            {/* ===================== TAB PUBLICAÇÕES ===================== */}
            <TabsContent value="publicacoes">
              <Card className="bg-white">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Publicações</CardTitle>
                    <CardDescription>Comunicados, notícias, avisos e eventos</CardDescription>
                  </div>
                  <Button 
                    className="bg-purple-600 hover:bg-purple-700"
                    onClick={() => {
                      setEditingPublicacao(null);
                      setPublicacaoForm({
                        tipo: 'comunicado',
                        titulo: '',
                        conteudo: '',
                        imagem_url: '',
                        data_evento: '',
                        local_evento: '',
                        publicado: true
                      });
                      setShowPublicacaoModal(true);
                    }}
                    data-testid="nova-publicacao-btn"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Nova Publicação
                  </Button>
                </CardHeader>
                <CardContent>
                  {publicacoes.length === 0 ? (
                    <div className="text-center py-12">
                      <Megaphone className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-slate-700 mb-2">Nenhuma publicação ainda</h3>
                      <p className="text-slate-500 mb-4">
                        Crie comunicados, enquetes e eventos para os colaboradores
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {publicacoes.map(pub => {
                        const tipoInfo = TIPOS_PUBLICACAO.find(t => t.value === pub.tipo) || TIPOS_PUBLICACAO[0];
                        const TipoIcon = tipoInfo.icon;
                        
                        return (
                          <div 
                            key={pub.id} 
                            className={`p-4 border rounded-lg ${pub.publicado ? 'bg-white' : 'bg-slate-50'}`}
                            data-testid={`publicacao-${pub.id}`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex items-start gap-3">
                                <div className={`p-2 rounded-lg ${tipoInfo.color}`}>
                                  <TipoIcon className="h-5 w-5" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-semibold text-slate-900">{pub.titulo}</h4>
                                    <Badge variant="outline" className={tipoInfo.color}>
                                      {tipoInfo.label}
                                    </Badge>
                                    {!pub.publicado && (
                                      <Badge variant="secondary">Oculto</Badge>
                                    )}
                                  </div>
                                  <p className="text-sm text-slate-600 mt-1 line-clamp-2">{pub.conteudo}</p>
                                  <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                                    <span>{new Date(pub.created_at).toLocaleDateString('pt-BR')}</span>
                                    {pub.tipo === 'evento' && pub.data_evento && (
                                      <span className="flex items-center gap-1">
                                        <Calendar className="h-3 w-3" />
                                        {new Date(pub.data_evento).toLocaleDateString('pt-BR')}
                                      </span>
                                    )}
                                    <span className="flex items-center gap-1">
                                      <Eye className="h-3 w-3" />
                                      {pub.visualizacoes} views
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleTogglePublicacao(pub)}
                                  title={pub.publicado ? 'Ocultar' : 'Publicar'}
                                >
                                  {pub.publicado ? (
                                    <EyeOff className="h-4 w-4 text-slate-500" />
                                  ) : (
                                    <Eye className="h-4 w-4 text-green-600" />
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEditPublicacao(pub)}
                                >
                                  <Edit2 className="h-4 w-4 text-slate-500" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeletePublicacao(pub.id)}
                                >
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ===================== TAB ENQUETES ===================== */}
            <TabsContent value="enquetes">
              <Card className="bg-white">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Enquetes e Inscrições</CardTitle>
                    <CardDescription>Crie pesquisas e formulários de inscrição</CardDescription>
                  </div>
                  <Button 
                    className="bg-purple-600 hover:bg-purple-700"
                    onClick={() => {
                      setEnqueteForm({
                        tipo: 'enquete',
                        titulo: '',
                        descricao: '',
                        opcoes: ['', '', ''],
                        gerar_evidencia: true
                      });
                      setShowEnqueteModal(true);
                    }}
                    data-testid="nova-enquete-btn"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Nova Enquete
                  </Button>
                </CardHeader>
                <CardContent>
                  {enquetes.length === 0 ? (
                    <div className="text-center py-12">
                      <PieChart className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-slate-700 mb-2">Nenhuma enquete ainda</h3>
                      <p className="text-slate-500 mb-4">
                        Crie enquetes para coletar opiniões dos colaboradores
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {enquetes.map(enq => (
                        <div 
                          key={enq.id} 
                          className={`p-4 border rounded-lg ${enq.ativa ? 'bg-white border-purple-200' : 'bg-slate-50'}`}
                          data-testid={`enquete-${enq.id}`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-semibold text-slate-900">{enq.titulo}</h4>
                                <Badge variant={enq.ativa ? 'default' : 'secondary'}>
                                  {enq.ativa ? 'Ativa' : 'Encerrada'}
                                </Badge>
                                {enq.gerar_evidencia && (
                                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                    Gera Evidência
                                  </Badge>
                                )}
                              </div>
                              {enq.descricao && (
                                <p className="text-sm text-slate-600 mt-1">{enq.descricao}</p>
                              )}
                              <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                                <span className="flex items-center gap-1">
                                  <List className="h-3 w-3" />
                                  {enq.opcoes?.length || 0} opções
                                </span>
                                <span className="flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {enq.total_respostas || 0} respostas
                                </span>
                                <span>{new Date(enq.created_at).toLocaleDateString('pt-BR')}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewResultados(enq)}
                                data-testid={`ver-resultados-${enq.id}`}
                              >
                                <PieChart className="h-4 w-4 mr-1" />
                                Resultados
                              </Button>
                              {enq.ativa && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEncerrarEnquete(enq.id)}
                                  title="Encerrar enquete"
                                >
                                  <Clock className="h-4 w-4 text-amber-500" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteEnquete(enq.id)}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ===================== TAB SUGESTÕES ===================== */}
            <TabsContent value="sugestoes">
              <Card className="bg-white">
                <CardHeader>
                  <CardTitle>Sugestões e Perguntas</CardTitle>
                  <CardDescription>Gerencie sugestões enviadas pelos colaboradores</CardDescription>
                </CardHeader>
                <CardContent>
                  {sugestoes.length === 0 ? (
                    <div className="text-center py-12">
                      <MessageCircle className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-slate-700 mb-2">Nenhuma sugestão ainda</h3>
                      <p className="text-slate-500 mb-4">
                        Sugestões enviadas pelos colaboradores aparecerão aqui
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {sugestoes.map(sug => {
                        const statusInfo = STATUS_SUGESTAO[sug.status] || STATUS_SUGESTAO.nova;
                        
                        return (
                          <div 
                            key={sug.id} 
                            className="p-4 border rounded-lg bg-white"
                            data-testid={`sugestao-${sug.id}`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <h4 className="font-semibold text-slate-900">{sug.titulo}</h4>
                                  <Badge className={statusInfo.color}>
                                    {statusInfo.label}
                                  </Badge>
                                  {sug.anonima && (
                                    <Badge variant="outline">Anônima</Badge>
                                  )}
                                </div>
                                <p className="text-sm text-slate-600 mt-1">{sug.mensagem || sug.descricao}</p>
                                {sug.resposta && (
                                  <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                                    <p className="text-sm text-green-800">
                                      <strong>Resposta:</strong> {sug.resposta}
                                    </p>
                                    {sug.respondido_por_nome && (
                                      <p className="text-xs text-green-600 mt-1">
                                        Por {sug.respondido_por_nome} em {new Date(sug.respondido_em).toLocaleDateString('pt-BR')}
                                      </p>
                                    )}
                                  </div>
                                )}
                                <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                                  {!sug.anonima && sug.colaborador_nome && (
                                    <span>De: {sug.colaborador_nome}{sug.colaborador_setor ? ` - ${sug.colaborador_setor}` : ''}</span>
                                  )}
                                  <span>{new Date(sug.created_at).toLocaleDateString('pt-BR')}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleOpenResposta(sug)}
                                  data-testid={`responder-${sug.id}`}
                                >
                                  <MessageCircle className="h-4 w-4 mr-1" />
                                  Responder
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteSugestao(sug.id)}
                                >
                                  <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ===================== TAB OUVIDORIA ===================== */}
            <TabsContent value="ouvidoria" data-testid="tab-ouvidoria">
              <Card className="bg-white">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-600" />
                      Ouvidoria / Denúncias
                    </CardTitle>
                    <CardDescription>
                      Acesso restrito ao auditor da empresa. Tratamento confidencial.
                    </CardDescription>
                  </div>
                  {ouvidoriaAutenticado && (
                    <Select value={filtroDenuncia} onValueChange={setFiltroDenuncia}>
                      <SelectTrigger className="w-[180px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nova">Novas</SelectItem>
                        <SelectItem value="em_analise">Em Análise</SelectItem>
                        <SelectItem value="encerrada">Encerradas</SelectItem>
                        <SelectItem value="todas">Todas</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </CardHeader>
                <CardContent className="p-4">
                  {!ouvidoriaAutenticado ? (
                    /* Login Gate - Auditor */
                    <div className="max-w-md mx-auto py-8" data-testid="ouvidoria-login-gate">
                      <div className="text-center mb-6">
                        <div className="h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                          <Shield className="h-8 w-8 text-red-600" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-800">Acesso Restrito</h3>
                        <p className="text-sm text-slate-500 mt-1">
                          Apenas o auditor autorizado pode visualizar as denúncias.
                          <br />Insira suas credenciais para continuar.
                        </p>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <label className="text-sm font-medium text-slate-700 block mb-1">E-mail do Auditor</label>
                          <input
                            type="email"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                            placeholder="ouvidoria@nr1.social"
                            value={ouvidoriaLoginForm.email}
                            onChange={(e) => setOuvidoriaLoginForm(p => ({...p, email: e.target.value}))}
                            data-testid="ouvidoria-email-input"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium text-slate-700 block mb-1">Senha</label>
                          <input
                            type="password"
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                            placeholder="Senha do auditor"
                            value={ouvidoriaLoginForm.senha}
                            onChange={(e) => setOuvidoriaLoginForm(p => ({...p, senha: e.target.value}))}
                            onKeyDown={(e) => e.key === 'Enter' && handleOuvidoriaLogin()}
                            data-testid="ouvidoria-senha-input"
                          />
                        </div>
                        {ouvidoriaLoginError && (
                          <p className="text-sm text-red-600 bg-red-50 p-2 rounded" data-testid="ouvidoria-login-error">
                            {ouvidoriaLoginError}
                          </p>
                        )}
                        <Button 
                          className="w-full bg-red-600 hover:bg-red-700 mt-2"
                          onClick={handleOuvidoriaLogin}
                          data-testid="ouvidoria-login-btn"
                        >
                          <Shield className="h-4 w-4 mr-2" />
                          Acessar Ouvidoria
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* Denúncias - Visível apenas para auditor autenticado */
                    <>
                      {denuncias.filter(d => filtroDenuncia === 'todas' || d.status === filtroDenuncia).length === 0 ? (
                        <div className="text-center py-12 text-slate-400">
                          <Shield className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p>Nenhuma denúncia {filtroDenuncia !== 'todas' ? `com status "${STATUS_DENUNCIA[filtroDenuncia]?.label}"` : ''}</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {denuncias
                            .filter(d => filtroDenuncia === 'todas' || d.status === filtroDenuncia)
                            .map(denuncia => (
                            <div 
                              key={denuncia.id}
                              className="border rounded-lg p-4 hover:border-red-200 transition-colors"
                              data-testid={`denuncia-${denuncia.id}`}
                            >
                              <div className="flex items-start gap-4">
                                {/* Denúncia content */}
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <Badge className={STATUS_DENUNCIA[denuncia.status]?.color || 'bg-slate-100'}>
                                      {STATUS_DENUNCIA[denuncia.status]?.label || denuncia.status}
                                    </Badge>
                                    <Badge variant="outline" className="text-xs">
                                      {TIPOS_DENUNCIA[denuncia.tipo] || denuncia.tipo}
                                    </Badge>
                                    {denuncia.protocolo && (
                                      <span className="text-xs font-mono text-slate-400">{denuncia.protocolo}</span>
                                    )}
                                    {denuncia.anonima && (
                                      <Badge variant="secondary" className="text-xs">Anônima</Badge>
                                    )}
                                  </div>
                                  <p className="text-sm text-slate-700 whitespace-pre-wrap mb-2">
                                    {denuncia.descricao || denuncia.mensagem || 'Sem descrição'}
                                  </p>
                                  {denuncia.setor && (
                                    <p className="text-xs text-slate-500 mb-1">Setor mencionado: {denuncia.setor}</p>
                                  )}
                                  <p className="text-xs text-slate-400">
                                    {new Date(denuncia.created_at).toLocaleDateString('pt-BR', { 
                                      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' 
                                    })}
                                  </p>
                                </div>
                                
                                {/* Ação do Auditor - Caixa de texto ao lado */}
                                <div className="w-80 flex-shrink-0 border-l border-slate-200 pl-4" data-testid={`acao-auditor-${denuncia.id}`}>
                                  <label className="text-xs font-semibold text-red-700 block mb-1">
                                    Ação do Auditor
                                  </label>
                                  <textarea
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
                                    rows={3}
                                    placeholder="Descreva a atitude tomada em relação a esta denúncia..."
                                    value={denunciaAcoes[denuncia.id] || denuncia.observacao || ''}
                                    onChange={(e) => setDenunciaAcoes(prev => ({...prev, [denuncia.id]: e.target.value}))}
                                  />
                                  <Button
                                    size="sm"
                                    className="mt-1 bg-red-600 hover:bg-red-700 w-full"
                                    onClick={() => handleSalvarAcaoDenuncia(denuncia.id)}
                                    disabled={salvandoAcao === denuncia.id}
                                    data-testid={`salvar-acao-${denuncia.id}`}
                                  >
                                    {salvandoAcao === denuncia.id ? 'Salvando...' : 'Registrar Ação'}
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ===================== TAB FAMILIARES TELEMEDICINA ===================== */}
            <TabsContent value="familiares" data-testid="tab-familiares">
              <Card className="bg-white">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Heart className="h-5 w-5 text-rose-600" />
                      Familiares - Telemedicina
                    </CardTitle>
                    <CardDescription>
                      Familiares cadastrados pelos colaboradores para acesso à telemedicina
                    </CardDescription>
                  </div>
                  <Select value={filtroFamiliar} onValueChange={setFiltroFamiliar}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pendente">Pendentes</SelectItem>
                      <SelectItem value="aprovado">Aprovados</SelectItem>
                      <SelectItem value="rejeitado">Rejeitados</SelectItem>
                      <SelectItem value="todos">Todos</SelectItem>
                    </SelectContent>
                  </Select>
                </CardHeader>
                <CardContent className="p-4">
                  {familiares.filter(f => filtroFamiliar === 'todos' || f.status === filtroFamiliar).length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                      <Heart className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>Nenhum familiar {filtroFamiliar !== 'todos' ? `com status "${filtroFamiliar}"` : 'cadastrado'}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {familiares
                        .filter(f => filtroFamiliar === 'todos' || f.status === filtroFamiliar)
                        .map(familiar => (
                        <div 
                          key={familiar.id}
                          className="border rounded-lg p-4 hover:border-rose-200 transition-colors"
                          data-testid={`familiar-${familiar.id}`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h4 className="font-medium">{familiar.nome_completo}</h4>
                                <Badge className={
                                  familiar.status === 'pendente' ? 'bg-amber-100 text-amber-700' :
                                  familiar.status === 'aprovado' ? 'bg-green-100 text-green-700' :
                                  'bg-red-100 text-red-700'
                                }>
                                  {familiar.status === 'pendente' ? 'Pendente' :
                                   familiar.status === 'aprovado' ? 'Aprovado' : 'Rejeitado'}
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  {familiar.parentesco}
                                </Badge>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-sm text-slate-600">
                                <p><span className="text-slate-400">CPF:</span> {familiar.cpf}</p>
                                <p><span className="text-slate-400">Nascimento:</span> {familiar.data_nascimento}</p>
                                <p><span className="text-slate-400">Colaborador:</span> {familiar.colaborador_nome || 'N/A'}</p>
                                <p><span className="text-slate-400">Cadastrado:</span> {new Date(familiar.created_at).toLocaleDateString('pt-BR')}</p>
                              </div>
                            </div>
                            {familiar.status === 'pendente' && (
                              <div className="flex flex-col gap-1">
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700"
                                  onClick={() => handleAprovarFamiliar(familiar.id)}
                                  data-testid={`aprovar-familiar-${familiar.id}`}
                                >
                                  <CheckCircle2 className="h-4 w-4 mr-1" />
                                  Aprovar
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-red-600 border-red-200 hover:bg-red-50"
                                  onClick={() => handleRejeitarFamiliar(familiar.id)}
                                  data-testid={`rejeitar-familiar-${familiar.id}`}
                                >
                                  <X className="h-4 w-4 mr-1" />
                                  Rejeitar
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ===================== TAB SOLICITAÇÕES DE ATIVAÇÃO ===================== */}
            <TabsContent value="solicitacoes">
              <Card className="bg-white">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <UserCheck className="h-5 w-5 text-amber-600" />
                      Solicitações de Ativação
                    </CardTitle>
                    <CardDescription>
                      Colaboradores solicitando acesso ao portal. Valide os dados e envie o convite.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={filtroSolicitacao} onValueChange={setFiltroSolicitacao}>
                      <SelectTrigger className="w-[180px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pendente">Pendentes</SelectItem>
                        <SelectItem value="convite_enviado">Convite Enviado</SelectItem>
                        <SelectItem value="nao_encontrado">Não Encontrado</SelectItem>
                        <SelectItem value="todos">Todos</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="outline" onClick={() => loadSolicitacoes(companyId)}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Atualizar
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {solicitacoes.filter(s => filtroSolicitacao === 'todos' || s.status === filtroSolicitacao).length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                      <UserCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Nenhuma solicitação {filtroSolicitacao !== 'todos' ? `com status "${filtroSolicitacao}"` : ''}</p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {solicitacoes
                        .filter(s => filtroSolicitacao === 'todos' || s.status === filtroSolicitacao)
                        .map((sol) => (
                          <div key={sol.id} className="p-4 hover:bg-slate-50">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <h4 className="font-medium text-slate-900">{sol.nome_completo}</h4>
                                  <Badge 
                                    variant="outline"
                                    className={
                                      sol.status === 'pendente' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                      sol.status === 'convite_enviado' ? 'bg-green-50 text-green-700 border-green-200' :
                                      'bg-red-50 text-red-700 border-red-200'
                                    }
                                  >
                                    {sol.status === 'pendente' && 'Pendente'}
                                    {sol.status === 'convite_enviado' && 'Convite Enviado'}
                                    {sol.status === 'nao_encontrado' && 'Não Encontrado'}
                                  </Badge>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-slate-500">
                                  <div className="flex items-center gap-1">
                                    <CreditCard className="h-3 w-3" />
                                    CPF: {sol.cpf_formatado || sol.cpf}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Mail className="h-3 w-3" />
                                    {sol.email}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    {sol.whatsapp}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {sol.empresa} - {sol.cidade}
                                  </div>
                                </div>
                                {sol.motivo && (
                                  <p className="text-sm text-red-600 mt-2">Motivo: {sol.motivo}</p>
                                )}
                                <p className="text-xs text-slate-400 mt-2">
                                  Solicitado em: {new Date(sol.criado_em).toLocaleString('pt-BR')}
                                </p>
                              </div>
                              {sol.status === 'pendente' && (
                                <Button 
                                  size="sm"
                                  className="bg-amber-600 hover:bg-amber-700"
                                  onClick={() => handleAbrirSolicitacao(sol)}
                                >
                                  <Search className="h-4 w-4 mr-2" />
                                  Analisar
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ===================== TAB VISUALIZAÇÃO DO PORTAL ===================== */}
            <TabsContent value="visualizacao">
              <Card className="bg-white">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Monitor className="h-5 w-5 text-teal-600" />
                      Visualização do Portal
                    </CardTitle>
                    <CardDescription>
                      Veja como o portal aparece para os colaboradores. As publicações e enquetes criadas são refletidas aqui em tempo real.
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline"
                      onClick={() => {
                        const iframe = document.getElementById('portal-preview-iframe');
                        if (iframe) {
                          iframe.src = iframe.src;
                          toast.success('Portal atualizado');
                        }
                      }}
                      data-testid="refresh-portal-btn"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Atualizar Preview
                    </Button>
                    <Button 
                      className="bg-teal-600 hover:bg-teal-700"
                      onClick={() => window.open('/portal-colaborador', '_blank')}
                      data-testid="open-portal-btn"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Abrir Portal em Nova Aba
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="bg-slate-100 p-4">
                    <div className="bg-white rounded-lg shadow-lg overflow-hidden border-2 border-slate-200">
                      {/* Barra simulando navegador */}
                      <div className="bg-slate-800 px-4 py-2 flex items-center gap-3">
                        <div className="flex gap-1.5">
                          <div className="w-3 h-3 rounded-full bg-red-500"></div>
                          <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                          <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        </div>
                        <div className="flex-1 bg-slate-700 rounded px-3 py-1 text-sm text-slate-300 flex items-center gap-2">
                          <span className="text-slate-500">🔒</span>
                          <span>{window.location.origin}/portal-colaborador</span>
                        </div>
                      </div>
                      {/* Iframe do Portal */}
                      <iframe 
                        id="portal-preview-iframe"
                        src="/portal-colaborador"
                        className="w-full border-0"
                        style={{ height: '600px' }}
                        title="Preview do Portal do Colaborador"
                        data-testid="portal-preview-iframe"
                      />
                    </div>
                    <p className="text-center text-sm text-slate-500 mt-4">
                      💡 <strong>Dica:</strong> Faça login com um colaborador de teste para ver o conteúdo completo do portal.
                      <br />
                      As publicações e enquetes criadas nesta página aparecerão automaticamente no portal.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* ===================== MODAL PUBLICAÇÃO ===================== */}
      <Dialog open={showPublicacaoModal} onOpenChange={setShowPublicacaoModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingPublicacao ? 'Editar Publicação' : 'Nova Publicação'}
            </DialogTitle>
            <DialogDescription>
              Crie comunicados, notícias, avisos ou eventos
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>Tipo</Label>
              <Select 
                value={publicacaoForm.tipo} 
                onValueChange={(v) => setPublicacaoForm({...publicacaoForm, tipo: v})}
              >
                <SelectTrigger data-testid="tipo-publicacao">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_PUBLICACAO.map(t => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Título *</Label>
              <Input
                value={publicacaoForm.titulo}
                onChange={(e) => setPublicacaoForm({...publicacaoForm, titulo: e.target.value})}
                placeholder="Título da publicação"
                data-testid="titulo-publicacao"
              />
            </div>
            
            <div>
              <Label>Conteúdo *</Label>
              <textarea
                value={publicacaoForm.conteudo}
                onChange={(e) => setPublicacaoForm({...publicacaoForm, conteudo: e.target.value})}
                placeholder="Conteúdo da publicação..."
                className="w-full h-32 px-3 py-2 border border-slate-200 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
                data-testid="conteudo-publicacao"
              />
            </div>
            
            {publicacaoForm.tipo === 'evento' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Data do Evento</Label>
                  <Input
                    type="date"
                    value={publicacaoForm.data_evento}
                    onChange={(e) => setPublicacaoForm({...publicacaoForm, data_evento: e.target.value})}
                  />
                </div>
                <div>
                  <Label>Local</Label>
                  <Input
                    value={publicacaoForm.local_evento}
                    onChange={(e) => setPublicacaoForm({...publicacaoForm, local_evento: e.target.value})}
                    placeholder="Local do evento"
                  />
                </div>
              </div>
            )}
            
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="publicado"
                checked={publicacaoForm.publicado}
                onChange={(e) => setPublicacaoForm({...publicacaoForm, publicado: e.target.checked})}
                className="rounded border-slate-300"
              />
              <Label htmlFor="publicado" className="font-normal">
                Publicar imediatamente
              </Label>
            </div>
            
            <div className="flex gap-3 pt-2">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setShowPublicacaoModal(false)}
              >
                Cancelar
              </Button>
              <Button 
                className="flex-1 bg-purple-600 hover:bg-purple-700"
                onClick={handleSavePublicacao}
                disabled={saving}
                data-testid="salvar-publicacao-btn"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                {editingPublicacao ? 'Salvar' : 'Criar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===================== MODAL ENQUETE ===================== */}
      <Dialog open={showEnqueteModal} onOpenChange={setShowEnqueteModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova Enquete</DialogTitle>
            <DialogDescription>
              Crie uma pesquisa com múltiplas perguntas
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>Título da Enquete *</Label>
              <Input
                value={enqueteForm.titulo}
                onChange={(e) => setEnqueteForm({...enqueteForm, titulo: e.target.value})}
                placeholder="Ex: Pesquisa de Clima Organizacional"
                data-testid="titulo-enquete"
              />
            </div>
            
            <div>
              <Label>Descrição (opcional)</Label>
              <Textarea
                value={enqueteForm.descricao}
                onChange={(e) => setEnqueteForm({...enqueteForm, descricao: e.target.value})}
                placeholder="Contexto adicional sobre a pesquisa"
                rows={2}
              />
            </div>

            {/* Datas de vigência */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Data de Início *</Label>
                <Input
                  type="date"
                  value={enqueteForm.data_inicio}
                  onChange={(e) => setEnqueteForm({...enqueteForm, data_inicio: e.target.value})}
                  data-testid="data-inicio-enquete"
                />
              </div>
              <div>
                <Label>Data de Fim (opcional)</Label>
                <Input
                  type="date"
                  value={enqueteForm.data_fim}
                  onChange={(e) => setEnqueteForm({...enqueteForm, data_fim: e.target.value})}
                  min={enqueteForm.data_inicio}
                  data-testid="data-fim-enquete"
                />
                <p className="text-xs text-slate-500 mt-1">Deixe em branco para sem prazo</p>
              </div>
            </div>

            {/* Perguntas */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Perguntas</Label>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={addPergunta}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Adicionar Pergunta
                </Button>
              </div>

              {enqueteForm.perguntas.map((pergunta, pIndex) => (
                <Card key={pIndex} className="p-4 bg-slate-50">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <Label className="text-xs text-slate-500">Pergunta {pIndex + 1}</Label>
                        <Input
                          value={pergunta.texto}
                          onChange={(e) => updatePergunta(pIndex, 'texto', e.target.value)}
                          placeholder="Digite a pergunta"
                          data-testid={`pergunta-${pIndex}`}
                        />
                      </div>
                      {enqueteForm.perguntas.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removePergunta(pIndex)}
                          className="mt-5"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-xs text-slate-500">Opções de Resposta</Label>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm"
                          onClick={() => addOpcaoToPergunta(pIndex)}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Opção
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {pergunta.opcoes.map((opcao, oIndex) => (
                          <div key={oIndex} className="flex gap-2">
                            <Input
                              value={opcao}
                              onChange={(e) => updateOpcaoInPergunta(pIndex, oIndex, e.target.value)}
                              placeholder={`Opção ${oIndex + 1}`}
                              className="text-sm"
                              data-testid={`pergunta-${pIndex}-opcao-${oIndex}`}
                            />
                            {pergunta.opcoes.length > 2 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeOpcaoFromPergunta(pIndex, oIndex)}
                              >
                                <X className="h-4 w-4 text-red-500" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Configurações */}
            <div className="space-y-3 pt-2 border-t">
              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
                <input
                  type="checkbox"
                  id="gerar_evidencia"
                  checked={enqueteForm.gerar_evidencia}
                  onChange={(e) => setEnqueteForm({...enqueteForm, gerar_evidencia: e.target.checked})}
                  className="rounded border-green-300"
                />
                <Label htmlFor="gerar_evidencia" className="font-normal text-green-800">
                  <span className="font-medium">Gerar evidência automática</span>
                  <span className="text-xs ml-2">- Cada resposta criará um registro no Arquivo Central</span>
                </Label>
              </div>

              <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <input
                  type="checkbox"
                  id="anonima"
                  checked={enqueteForm.anonima}
                  onChange={(e) => setEnqueteForm({...enqueteForm, anonima: e.target.checked})}
                  className="rounded border-blue-300"
                />
                <Label htmlFor="anonima" className="font-normal text-blue-800">
                  <span className="font-medium">Enquete anônima</span>
                  <span className="text-xs ml-2">- Não registrar quem respondeu</span>
                </Label>
              </div>
            </div>
            
            <div className="flex gap-3 pt-2">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setShowEnqueteModal(false)}
              >
                Cancelar
              </Button>
              <Button 
                className="flex-1 bg-purple-600 hover:bg-purple-700"
                onClick={handleSaveEnquete}
                disabled={saving}
                data-testid="salvar-enquete-btn"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Criar Enquete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===================== MODAL RESULTADOS ===================== */}
      <Dialog open={showResultadosModal} onOpenChange={setShowResultadosModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5 text-purple-600" />
              Resultados da Enquete
            </DialogTitle>
            <DialogDescription>
              {selectedEnquete?.titulo}
            </DialogDescription>
          </DialogHeader>
          
          {selectedEnquete && (
            <div className="space-y-4">
              {/* Stats */}
              <div className="flex gap-4 p-4 bg-slate-50 rounded-lg">
                <div className="text-center">
                  <p className="text-2xl font-bold text-purple-600">{selectedEnquete.total_respostas || 0}</p>
                  <p className="text-xs text-slate-500">Respostas</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-slate-900">{selectedEnquete.total_perguntas || selectedEnquete.perguntas?.length || selectedEnquete.opcoes?.length || 0}</p>
                  <p className="text-xs text-slate-500">Perguntas</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-slate-700">{selectedEnquete.total_opcoes || 0}</p>
                  <p className="text-xs text-slate-500">Opções Total</p>
                </div>
                <div className="text-center">
                  <Badge variant={selectedEnquete.ativa ? 'default' : 'secondary'}>
                    {selectedEnquete.ativa ? 'Ativa' : 'Encerrada'}
                  </Badge>
                </div>
              </div>
              
              {/* Novo formato: Perguntas com opções */}
              {selectedEnquete.perguntas?.length > 0 ? (
                <div className="space-y-6">
                  {selectedEnquete.perguntas.map((pergunta, pIndex) => {
                    const totalRespostasPergunta = Object.values(pergunta.respostas_por_opcao || {}).reduce((sum, v) => sum + v, 0);
                    
                    return (
                      <Card key={pergunta.id || pIndex} className="p-4">
                        <h4 className="font-medium text-slate-900 mb-3">
                          {pIndex + 1}. {pergunta.texto}
                        </h4>
                        <div className="space-y-2">
                          {pergunta.opcoes.map((opcao, oIndex) => {
                            const votos = pergunta.respostas_por_opcao?.[opcao] || 0;
                            const percent = totalRespostasPergunta > 0 ? ((votos / totalRespostasPergunta) * 100).toFixed(1) : 0;
                            
                            return (
                              <div key={oIndex} className="space-y-1">
                                <div className="flex items-center justify-between text-sm">
                                  <span>{opcao}</span>
                                  <span className="font-medium">{votos} ({percent}%)</span>
                                </div>
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-purple-500 rounded-full transition-all"
                                    style={{ width: `${percent}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ) : selectedEnquete.opcoes?.length > 0 ? (
                // Formato legado com opcoes simples
                <div className="space-y-3">
                  <h4 className="font-medium text-slate-900">Distribuição de Respostas</h4>
                  {selectedEnquete.opcoes.map((opt, i) => {
                    const totalVotos = selectedEnquete.opcoes.reduce((sum, o) => sum + (o.votos || 0), 0);
                    const percent = totalVotos > 0 ? ((opt.votos || 0) / totalVotos * 100).toFixed(1) : 0;
                    
                    return (
                      <div key={opt.id || i} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span>{opt.texto}</span>
                          <span className="font-medium">{opt.votos || 0} ({percent}%)</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-purple-500 rounded-full transition-all"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  Nenhum dado de resultados disponível
                </div>
              )}
              
              {/* Lista de respostas recentes */}
              {selectedEnquete.respostas?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-slate-900">Respostas Recentes</h4>
                  <div className="max-h-48 overflow-y-auto space-y-2">
                    {selectedEnquete.respostas.slice(0, 10).map(resp => (
                      <div key={resp.id} className="p-2 bg-slate-50 rounded text-sm">
                        <span className="font-medium">{resp.colaborador_nome || 'Anônimo'}</span>
                        <span className="text-slate-500 ml-2">
                          {new Date(resp.created_at).toLocaleString('pt-BR')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ===================== MODAL RESPOSTA SUGESTÃO ===================== */}
      <Dialog open={showRespostaModal} onOpenChange={setShowRespostaModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Responder Sugestão</DialogTitle>
            <DialogDescription>
              {selectedSugestao?.titulo}
            </DialogDescription>
          </DialogHeader>
          
          {selectedSugestao && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-700">{selectedSugestao.descricao}</p>
                <p className="text-xs text-slate-500 mt-2">
                  {selectedSugestao.anonima ? 'Sugestão anônima' : `De: ${selectedSugestao.colaborador_nome}`}
                </p>
              </div>
              
              <div>
                <Label>Status</Label>
                <Select 
                  value={respostaForm.status} 
                  onValueChange={(v) => setRespostaForm({...respostaForm, status: v})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nova">Nova</SelectItem>
                    <SelectItem value="em_analise">Em Análise</SelectItem>
                    <SelectItem value="respondida">Respondida</SelectItem>
                    <SelectItem value="arquivada">Arquivada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Resposta</Label>
                <textarea
                  value={respostaForm.resposta}
                  onChange={(e) => setRespostaForm({...respostaForm, resposta: e.target.value})}
                  placeholder="Digite sua resposta..."
                  className="w-full h-24 px-3 py-2 border border-slate-200 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
                  data-testid="resposta-sugestao"
                />
              </div>
              
              <div className="flex gap-3 pt-2">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => setShowRespostaModal(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  className="flex-1 bg-purple-600 hover:bg-purple-700"
                  onClick={handleSaveResposta}
                  disabled={saving}
                  data-testid="salvar-resposta-btn"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  Salvar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ===================== MODAL ANÁLISE SOLICITAÇÃO ===================== */}
      <Dialog open={showSolicitacaoModal} onOpenChange={setShowSolicitacaoModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-amber-600" />
              Analisar Solicitação de Ativação
            </DialogTitle>
            <DialogDescription>
              Verifique os dados do solicitante e vincule ao cadastro de colaborador existente.
            </DialogDescription>
          </DialogHeader>
          
          {selectedSolicitacao && (
            <div className="space-y-6">
              {/* Dados da Solicitação */}
              <Card className="bg-slate-50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-slate-600">Dados da Solicitação</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <Label className="text-xs text-slate-500">Nome Completo</Label>
                    <p className="font-medium">{selectedSolicitacao.nome_completo}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">CPF</Label>
                    <p className="font-medium">{selectedSolicitacao.cpf_formatado || selectedSolicitacao.cpf}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">E-mail</Label>
                    <p className="font-medium">{selectedSolicitacao.email}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">WhatsApp</Label>
                    <p className="font-medium">{selectedSolicitacao.whatsapp}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">Empresa</Label>
                    <p className="font-medium">{selectedSolicitacao.empresa}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-slate-500">Cidade</Label>
                    <p className="font-medium">{selectedSolicitacao.cidade}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Colaboradores Encontrados */}
              <div>
                <h4 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  Colaboradores Encontrados na Base
                </h4>
                
                {colaboradoresBusca.length === 0 ? (
                  <Alert className="bg-red-50 border-red-200">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-700">
                      Nenhum colaborador encontrado com CPF ou e-mail semelhante.
                      <br />
                      Você pode marcar como "Não Encontrado" para enviar orientações ao solicitante.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-2">
                    {colaboradoresBusca.map((colab) => (
                      <div 
                        key={colab.id} 
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-green-50 hover:border-green-300 transition-colors"
                      >
                        <div>
                          <p className="font-medium">{colab.nome}</p>
                          <p className="text-sm text-slate-500">
                            CPF: {colab.cpf} | Email: {colab.email}
                          </p>
                        </div>
                        <Button 
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          onClick={() => handleValidarSolicitacao(colab.id)}
                          disabled={saving}
                        >
                          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4 mr-2" />}
                          Validar e Enviar Convite
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ação: Não Encontrado */}
              <Card className="border-red-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-red-700 flex items-center gap-2">
                    <UserX className="h-4 w-4" />
                    Marcar como Não Encontrado
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-slate-600">
                    Se o colaborador não foi encontrado, ele receberá um e-mail orientando a comparecer ao RH presencialmente.
                  </p>
                  <div>
                    <Label className="text-xs text-slate-500">Motivo (opcional)</Label>
                    <Textarea
                      value={motivoNaoEncontrado}
                      onChange={(e) => setMotivoNaoEncontrado(e.target.value)}
                      placeholder="Ex: CPF não consta no cadastro de funcionários ativos..."
                      className="h-20"
                    />
                  </div>
                  <Button 
                    variant="outline"
                    className="w-full border-red-300 text-red-700 hover:bg-red-50"
                    onClick={handleMarcarNaoEncontrado}
                    disabled={saving}
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <UserX className="h-4 w-4 mr-2" />}
                    Marcar como Não Encontrado e Enviar E-mail
                  </Button>
                </CardContent>
              </Card>

              <DialogFooter>
                <Button variant="outline" onClick={() => setShowSolicitacaoModal(false)}>
                  Fechar
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal de Análise de Denúncia */}
      <Dialog open={showDenunciaModal} onOpenChange={setShowDenunciaModal}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Analisar Denúncia
            </DialogTitle>
            <DialogDescription>
              Visualize e gerencie o status desta denúncia
            </DialogDescription>
          </DialogHeader>
          
          {selectedDenuncia && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500">Tipo</Label>
                  <p className="font-medium">{TIPOS_DENUNCIA[selectedDenuncia.tipo] || selectedDenuncia.tipo}</p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Status</Label>
                  <Badge className={STATUS_DENUNCIA[selectedDenuncia.status]?.color}>
                    {STATUS_DENUNCIA[selectedDenuncia.status]?.label || selectedDenuncia.status}
                  </Badge>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Data</Label>
                  <p>{new Date(selectedDenuncia.created_at).toLocaleString('pt-BR')}</p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Identificação</Label>
                  <p>{selectedDenuncia.anonima ? 'Anônima' : selectedDenuncia.colaborador_nome || 'Identificada'}</p>
                </div>
              </div>
              
              <div>
                <Label className="text-xs text-slate-500">Descrição</Label>
                <div className="mt-1 p-3 bg-slate-50 rounded-lg text-sm whitespace-pre-wrap">
                  {selectedDenuncia.descricao || selectedDenuncia.mensagem || 'Sem descrição'}
                </div>
              </div>
              
              {selectedDenuncia.observacao_rh && (
                <div>
                  <Label className="text-xs text-slate-500">Observação do RH</Label>
                  <div className="mt-1 p-3 bg-blue-50 rounded-lg text-sm">
                    {selectedDenuncia.observacao_rh}
                  </div>
                </div>
              )}
              
              <div className="flex gap-2 justify-end pt-4 border-t">
                {selectedDenuncia.status === 'nova' && (
                  <Button 
                    onClick={() => handleAtualizarDenuncia('em_analise')}
                    disabled={saving}
                    className="bg-amber-600 hover:bg-amber-700"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    Iniciar Análise
                  </Button>
                )}
                {selectedDenuncia.status === 'em_analise' && (
                  <Button 
                    onClick={() => handleAtualizarDenuncia('encerrada')}
                    disabled={saving}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    Encerrar
                  </Button>
                )}
                <Button variant="outline" onClick={() => setShowDenunciaModal(false)}>
                  Fechar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default PortalColaboradorAdminPage;

import React, { useState, useEffect, useCallback } from 'react';
import EmpresaSidebar from '@/components/EmpresaSidebar';
import { 
  Megaphone, FileText, BarChart3, MessageSquare, Plus, 
  Send, Edit2, Trash2, Eye, EyeOff, Calendar, MapPin,
  Users, CheckCircle2, Clock, ChevronRight, X, Loader2,
  PieChart, List, MessageCircle, Archive, RefreshCw,
  AlertCircle, ThumbsUp, ExternalLink, Monitor, UserCheck,
  UserX, Mail, Phone, Search, CreditCard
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
    opcoes: ['', '', ''],
    gerar_evidencia: true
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
          loadSolicitacoes(empresaId)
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

  const refreshData = useCallback(() => {
    if (companyId) {
      loadStats(companyId);
      loadPublicacoes(companyId);
      loadEnquetes(companyId);
      loadSugestoes(companyId);
      loadSolicitacoes(companyId);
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
    
    const opcoesValidas = enqueteForm.opcoes.filter(o => o.trim() !== '');
    if (opcoesValidas.length < 2) {
      toast.error('Adicione pelo menos 2 opções');
      return;
    }
    
    setSaving(true);
    try {
      await axios.post(
        `${API}/api/portal-admin/${companyId}/enquetes`,
        {
          ...enqueteForm,
          opcoes: opcoesValidas.map(texto => ({ texto }))
        },
        getAuthHeaders()
      );
      toast.success('Enquete criada!');
      
      setShowEnqueteModal(false);
      setEnqueteForm({
        tipo: 'enquete',
        titulo: '',
        descricao: '',
        opcoes: ['', '', ''],
        gerar_evidencia: true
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

  const addOpcao = () => {
    setEnqueteForm(prev => ({
      ...prev,
      opcoes: [...prev.opcoes, '']
    }));
  };

  const removeOpcao = (index) => {
    if (enqueteForm.opcoes.length <= 2) return;
    setEnqueteForm(prev => ({
      ...prev,
      opcoes: prev.opcoes.filter((_, i) => i !== index)
    }));
  };

  const updateOpcao = (index, value) => {
    setEnqueteForm(prev => ({
      ...prev,
      opcoes: prev.opcoes.map((o, i) => i === index ? value : o)
    }));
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
            <TabsList className="bg-white border">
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
                Visualização do Portal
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
                                <p className="text-sm text-slate-600 mt-1">{sug.descricao}</p>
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
                                    <span>De: {sug.colaborador_nome}</span>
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
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Nova Enquete</DialogTitle>
            <DialogDescription>
              Crie uma pesquisa para os colaboradores
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>Título *</Label>
              <Input
                value={enqueteForm.titulo}
                onChange={(e) => setEnqueteForm({...enqueteForm, titulo: e.target.value})}
                placeholder="Pergunta da enquete"
                data-testid="titulo-enquete"
              />
            </div>
            
            <div>
              <Label>Descrição (opcional)</Label>
              <Input
                value={enqueteForm.descricao}
                onChange={(e) => setEnqueteForm({...enqueteForm, descricao: e.target.value})}
                placeholder="Contexto adicional"
              />
            </div>
            
            <div>
              <Label className="flex items-center justify-between">
                <span>Opções de Resposta *</span>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm"
                  onClick={addOpcao}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Adicionar
                </Button>
              </Label>
              <div className="space-y-2 mt-2">
                {enqueteForm.opcoes.map((opt, i) => (
                  <div key={i} className="flex gap-2">
                    <Input
                      value={opt}
                      onChange={(e) => updateOpcao(i, e.target.value)}
                      placeholder={`Opção ${i + 1}`}
                      data-testid={`opcao-${i}`}
                    />
                    {enqueteForm.opcoes.length > 2 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeOpcao(i)}
                      >
                        <X className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
            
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
                <br />
                <span className="text-xs">Cada resposta criará um registro no Arquivo Central</span>
              </Label>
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
        <DialogContent className="max-w-2xl">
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
                  <p className="text-2xl font-bold text-purple-600">{selectedEnquete.total_respostas}</p>
                  <p className="text-xs text-slate-500">Respostas</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-slate-900">{selectedEnquete.opcoes?.length || 0}</p>
                  <p className="text-xs text-slate-500">Opções</p>
                </div>
                <div className="text-center">
                  <Badge variant={selectedEnquete.ativa ? 'default' : 'secondary'}>
                    {selectedEnquete.ativa ? 'Ativa' : 'Encerrada'}
                  </Badge>
                </div>
              </div>
              
              {/* Opções com votos */}
              <div className="space-y-3">
                <h4 className="font-medium text-slate-900">Distribuição de Respostas</h4>
                {selectedEnquete.opcoes?.map((opt, i) => {
                  const totalVotos = selectedEnquete.opcoes.reduce((sum, o) => sum + (o.votos || 0), 0);
                  const percent = totalVotos > 0 ? ((opt.votos || 0) / totalVotos * 100).toFixed(1) : 0;
                  
                  return (
                    <div key={opt.id} className="space-y-1">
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
    </div>
  );
}

export default PortalColaboradorAdminPage;

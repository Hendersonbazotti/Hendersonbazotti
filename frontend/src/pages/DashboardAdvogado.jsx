import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Scale, Building2, FileText, AlertTriangle, CheckCircle2,
  Clock, Download, Eye, Calendar, Shield, Gavel, BookOpen,
  Briefcase, ChevronRight, LogOut, Search, Filter, RefreshCw,
  Plus, FolderOpen, Send, Link2, Copy, ExternalLink, X, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CASE_TYPES = {
  acao_trabalhista: "Ação Trabalhista",
  indenizacao: "Indenização por Danos Morais",
  assedio: "Assédio Moral/Sexual",
  acidente: "Acidente de Trabalho",
  doenca_ocupacional: "Doença Ocupacional",
  burnout: "Síndrome de Burnout",
  perseguicao: "Perseguição no Trabalho",
  discriminacao: "Discriminação",
  outros: "Outros"
};

export default function DashboardAdvogado() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [jurisprudencia, setJurisprudencia] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('empresas');
  const [selectedEmpresa, setSelectedEmpresa] = useState(null);
  const [empresaDocs, setEmpresaDocs] = useState(null);
  
  // Modal states
  const [showNewCaseModal, setShowNewCaseModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showCaseDetail, setShowCaseDetail] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  // Form states
  const [newCase, setNewCase] = useState({
    nome: '',
    tipo: 'acao_trabalhista',
    numero_processo: '',
    vara: '',
    empresa_id: '',
    data_recebimento: '',
    descricao: '',
    peticao_inicial: ''
  });
  
  const [campaignRequest, setCampaignRequest] = useState({
    empresa_id: '',
    periodo_inicio: '',
    periodo_fim: '',
    motivo: '',
    case_id: ''
  });

  useEffect(() => {
    if (user?.id) {
      fetchDashboardData();
      fetchJurisprudencia();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get(`${API}/advogado/dashboard?user_id=${user?.id}`);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const fetchJurisprudencia = async () => {
    try {
      const response = await axios.get(`${API}/advogado/jurisprudencia`);
      setJurisprudencia(response.data);
    } catch (error) {
      console.error('Error fetching jurisprudencia:', error);
    }
  };

  const fetchEmpresaDocs = async (empresaId) => {
    try {
      const response = await axios.get(`${API}/advogado/empresas/${empresaId}/campanhas`);
      setEmpresaDocs(response.data);
      setSelectedEmpresa(empresaId);
    } catch (error) {
      console.error('Error fetching empresa docs:', error);
      toast.error('Erro ao carregar documentos');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleCreateCase = async () => {
    if (!newCase.nome || !newCase.empresa_id) {
      toast.error('Preencha o nome do caso e selecione a empresa');
      return;
    }
    
    setSubmitting(true);
    try {
      await axios.post(`${API}/advogado/casos?user_id=${user?.id}`, newCase);
      toast.success('Caso criado com sucesso!');
      setShowNewCaseModal(false);
      setNewCase({
        nome: '', tipo: 'acao_trabalhista', numero_processo: '', vara: '',
        empresa_id: '', data_recebimento: '', descricao: '', peticao_inicial: ''
      });
      fetchDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar caso');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestCampaigns = async () => {
    if (!campaignRequest.empresa_id || !campaignRequest.periodo_inicio || !campaignRequest.periodo_fim) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    setSubmitting(true);
    try {
      await axios.post(`${API}/advogado/solicitar-campanhas?user_id=${user?.id}`, campaignRequest);
      toast.success('Solicitação enviada! Aguarde aprovação do RH.');
      setShowRequestModal(false);
      setCampaignRequest({ empresa_id: '', periodo_inicio: '', periodo_fim: '', motivo: '', case_id: '' });
      fetchDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao solicitar campanhas');
    } finally {
      setSubmitting(false);
    }
  };

  const copyReferralLink = () => {
    if (dashboardData?.referral?.url) {
      navigator.clipboard.writeText(dashboardData.referral.url);
      toast.success('Link copiado!');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'em_andamento': 
        return <span className="px-2 py-1 text-xs font-bold bg-amber-500/20 text-amber-400 rounded">EM ANDAMENTO</span>;
      case 'sentenciado': 
        return <span className="px-2 py-1 text-xs font-bold bg-green-500/20 text-green-400 rounded">SENTENCIADO</span>;
      case 'arquivado': 
        return <span className="px-2 py-1 text-xs font-bold bg-slate-500/20 text-slate-400 rounded">ARQUIVADO</span>;
      default: 
        return <span className="px-2 py-1 text-xs bg-slate-700 text-slate-400 rounded">-</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  const stats = dashboardData?.stats || {};
  const empresas = dashboardData?.empresas || [];
  const casos = dashboardData?.casos || [];
  const advogado = dashboardData?.advogado || {};
  const referral = dashboardData?.referral || {};
  const documentosRecentes = dashboardData?.documentos_recentes || [];

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Scale className="w-6 h-6 text-purple-400" />
                <span className="text-white font-semibold text-lg">Painel Advogado</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-white font-medium">{advogado.name || user?.name}</p>
                <p className="text-purple-400 text-sm">{advogado.oab || 'OAB Não informada'}</p>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleLogout}
                className="text-slate-400 hover:text-white"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="bg-slate-800/50 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
              <Building2 className="w-8 h-8 text-purple-400 mb-2" />
              <p className="text-2xl font-bold text-white">{stats.empresas_vinculadas || 0}</p>
              <p className="text-slate-400 text-sm">Empresas</p>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
              <Briefcase className="w-8 h-8 text-amber-400 mb-2" />
              <p className="text-2xl font-bold text-white">{stats.casos_ativos || 0}</p>
              <p className="text-slate-400 text-sm">Casos Ativos</p>
            </div>
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
              <CheckCircle2 className="w-8 h-8 text-green-400 mb-2" />
              <p className="text-2xl font-bold text-white">{stats.casos_sentenciados || 0}</p>
              <p className="text-slate-400 text-sm">Sentenciados</p>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
              <FileText className="w-8 h-8 text-blue-400 mb-2" />
              <p className="text-2xl font-bold text-white">{stats.documentos_recebidos || 0}</p>
              <p className="text-slate-400 text-sm">Documentos</p>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <Clock className="w-8 h-8 text-red-400 mb-2" />
              <p className="text-2xl font-bold text-white">{stats.solicitacoes_pendentes || 0}</p>
              <p className="text-slate-400 text-sm">Pendentes</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-800 border border-slate-700 mb-6">
            <TabsTrigger value="empresas" className="data-[state=active]:bg-purple-600">
              <Building2 className="w-4 h-4 mr-2" />
              Empresas
            </TabsTrigger>
            <TabsTrigger value="casos" className="data-[state=active]:bg-purple-600">
              <Briefcase className="w-4 h-4 mr-2" />
              Casos
            </TabsTrigger>
            <TabsTrigger value="documentos" className="data-[state=active]:bg-purple-600">
              <FileText className="w-4 h-4 mr-2" />
              Documentos
            </TabsTrigger>
            <TabsTrigger value="jurisprudencia" className="data-[state=active]:bg-purple-600">
              <BookOpen className="w-4 h-4 mr-2" />
              Jurisprudência
            </TabsTrigger>
            <TabsTrigger value="indicacao" className="data-[state=active]:bg-purple-600">
              <Link2 className="w-4 h-4 mr-2" />
              Indicação
            </TabsTrigger>
          </TabsList>

          {/* Empresas Tab */}
          <TabsContent value="empresas">
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-white">Empresas Clientes</h2>
                <Button variant="outline" size="sm" onClick={fetchDashboardData} className="border-slate-700 text-slate-300">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Atualizar
                </Button>
              </div>
              
              {empresas.length === 0 ? (
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
                  <Building2 className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-white font-medium mb-2">Nenhuma empresa vinculada</h3>
                  <p className="text-slate-400 text-sm">Aguarde que uma empresa conecte você ou envie seu link de indicação.</p>
                </div>
              ) : (
                empresas.map((empresa, idx) => (
                  <div 
                    key={idx} 
                    className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-purple-500/50 transition-colors"
                    data-testid={`empresa-card-${empresa.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                          <Building2 className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                          <h3 className="text-white font-semibold">{empresa.name}</h3>
                          <p className="text-slate-400 text-sm">CNPJ: {empresa.cnpj}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="text-slate-500 text-xs">Campanhas</p>
                          <p className="text-purple-400 font-semibold">{empresa.campaign_count || 0}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-slate-500 text-xs">Docs</p>
                          <p className="text-blue-400 font-semibold">{empresa.document_count || 0}</p>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="border-purple-500/50 text-purple-400"
                          onClick={() => {
                            setCampaignRequest(prev => ({ ...prev, empresa_id: empresa.id }));
                            setShowRequestModal(true);
                          }}
                        >
                          <Send className="w-4 h-4 mr-1" />
                          Solicitar
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-purple-400"
                          onClick={() => fetchEmpresaDocs(empresa.id)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Ver
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* Casos Tab */}
          <TabsContent value="casos">
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-white">Meus Casos</h2>
                <Button 
                  className="bg-purple-600 hover:bg-purple-700"
                  onClick={() => setShowNewCaseModal(true)}
                  disabled={empresas.length === 0}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Caso
                </Button>
              </div>
              
              {casos.length === 0 ? (
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
                  <Briefcase className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-white font-medium mb-2">Nenhum caso registrado</h3>
                  <p className="text-slate-400 text-sm">Crie um novo caso quando receber uma ação trabalhista.</p>
                </div>
              ) : (
                casos.map((caso, idx) => (
                  <div 
                    key={idx} 
                    className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-purple-500/50 transition-colors cursor-pointer"
                    onClick={() => setShowCaseDetail(caso)}
                    data-testid={`case-card-${caso.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-amber-500/20 rounded-lg flex items-center justify-center">
                          <Gavel className="w-6 h-6 text-amber-400" />
                        </div>
                        <div>
                          <h3 className="text-white font-semibold">{caso.nome}</h3>
                          <p className="text-slate-400 text-sm">{caso.empresa_nome} • {CASE_TYPES[caso.tipo] || caso.tipo}</p>
                          {caso.numero_processo && (
                            <p className="text-slate-500 text-xs">Processo: {caso.numero_processo}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="text-slate-500 text-xs">Campanhas</p>
                          <p className="text-purple-400 font-semibold">{caso.campanhas_vinculadas?.length || 0}</p>
                        </div>
                        {getStatusBadge(caso.status)}
                        <ChevronRight className="w-5 h-5 text-slate-500" />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* Documentos Tab */}
          <TabsContent value="documentos">
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-white">Documentos Recebidos</h2>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input 
                      placeholder="Buscar documento..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-slate-800 border-slate-700 text-white w-64"
                    />
                  </div>
                </div>
              </div>

              {selectedEmpresa && empresaDocs ? (
                <div className="space-y-4">
                  <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-white font-semibold">{empresaDocs.empresa?.name}</h3>
                        <p className="text-purple-300 text-sm">CNPJ: {empresaDocs.empresa?.cnpj}</p>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => { setSelectedEmpresa(null); setEmpresaDocs(null); }}
                        className="border-purple-500/50 text-purple-400"
                      >
                        Ver Todos
                      </Button>
                    </div>
                  </div>

                  {empresaDocs.campanhas?.length > 0 ? (
                    <div className="space-y-2">
                      {empresaDocs.campanhas.map((doc, idx) => (
                        <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <FileText className="w-5 h-5 text-purple-400" />
                              <div>
                                <p className="text-white">{doc.campaign_name || `Campanha ${idx + 1}`}</p>
                                <p className="text-slate-400 text-sm">
                                  Recebido em: {doc.received_at ? new Date(doc.received_at).toLocaleDateString('pt-BR') : '-'}
                                </p>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" className="text-purple-400">
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
                      <FileText className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                      <p className="text-slate-400">Nenhum documento recebido desta empresa.</p>
                      <Button 
                        variant="outline" 
                        className="mt-4 border-purple-500/50 text-purple-400"
                        onClick={() => {
                          setCampaignRequest(prev => ({ ...prev, empresa_id: selectedEmpresa }));
                          setShowRequestModal(true);
                        }}
                      >
                        <Send className="w-4 h-4 mr-2" />
                        Solicitar Campanhas
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  {documentosRecentes.length > 0 ? (
                    <div className="space-y-2">
                      {documentosRecentes.map((doc, idx) => (
                        <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <FileText className="w-5 h-5 text-blue-400" />
                              <div>
                                <p className="text-white">{doc.campaign_name || 'Documento'}</p>
                                <p className="text-slate-400 text-sm">{doc.empresa_nome}</p>
                                <p className="text-slate-500 text-xs">
                                  Recebido em: {doc.received_at ? new Date(doc.received_at).toLocaleDateString('pt-BR') : '-'}
                                </p>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" className="text-purple-400">
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
                      <FolderOpen className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                      <h3 className="text-white font-medium mb-2">Nenhum documento</h3>
                      <p className="text-slate-400 text-sm">Selecione uma empresa ou solicite campanhas para receber documentos.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Jurisprudência Tab */}
          <TabsContent value="jurisprudencia">
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-white mb-4">Base de Conhecimento NR-1</h2>
              
              {jurisprudencia ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Súmulas */}
                  <div className="space-y-3">
                    <h3 className="text-purple-400 font-medium flex items-center gap-2">
                      <Gavel className="w-4 h-4" />
                      Súmulas TST
                    </h3>
                    {jurisprudencia.sumulas?.map((item, idx) => (
                      <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-purple-500/50 transition-colors cursor-pointer">
                        <h4 className="text-white font-medium">{item.titulo}</h4>
                        <p className="text-slate-400 text-sm mt-1">{item.descricao}</p>
                      </div>
                    ))}
                  </div>

                  {/* Decisões */}
                  <div className="space-y-3">
                    <h3 className="text-blue-400 font-medium flex items-center gap-2">
                      <BookOpen className="w-4 h-4" />
                      Decisões Recentes
                    </h3>
                    {jurisprudencia.decisoes?.map((item, idx) => (
                      <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-blue-500/50 transition-colors cursor-pointer">
                        <h4 className="text-white font-medium">{item.titulo}</h4>
                        <p className="text-slate-400 text-sm mt-1">{item.descricao}</p>
                      </div>
                    ))}
                  </div>

                  {/* Pareceres */}
                  <div className="space-y-3">
                    <h3 className="text-amber-400 font-medium flex items-center gap-2">
                      <Briefcase className="w-4 h-4" />
                      Pareceres Oficiais
                    </h3>
                    {jurisprudencia.pareceres?.map((item, idx) => (
                      <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-amber-500/50 transition-colors cursor-pointer">
                        <h4 className="text-white font-medium">{item.titulo}</h4>
                        <p className="text-slate-400 text-sm mt-1">{item.descricao}</p>
                      </div>
                    ))}
                  </div>

                  {/* Modelos */}
                  <div className="space-y-3">
                    <h3 className="text-green-400 font-medium flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Modelos e Templates
                    </h3>
                    {jurisprudencia.modelos?.map((item, idx) => (
                      <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-green-500/50 transition-colors cursor-pointer">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-white font-medium">{item.titulo}</h4>
                            <p className="text-slate-400 text-sm mt-1">{item.descricao}</p>
                          </div>
                          <Button variant="outline" size="sm" className="border-green-500/50 text-green-400">
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
                  <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">Carregando base de conhecimento...</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Indicação Tab */}
          <TabsContent value="indicacao">
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-white mb-4">Link de Indicação</h2>
              
              <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-6">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 bg-purple-500/20 rounded-xl flex items-center justify-center">
                    <Link2 className="w-7 h-7 text-purple-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-semibold text-lg mb-2">Seu Link de Indicação</h3>
                    <p className="text-purple-200/70 text-sm mb-4">
                      Compartilhe este link com empresas que você assessora. Quando elas se cadastrarem, 
                      aparecerão automaticamente no CRM do administrador como indicação sua.
                    </p>
                    
                    <div className="flex gap-2">
                      <Input 
                        readOnly 
                        value={referral.url || ''} 
                        className="bg-slate-800 border-slate-700 text-purple-300 flex-1"
                      />
                      <Button onClick={copyReferralLink} className="bg-purple-600 hover:bg-purple-700">
                        <Copy className="w-4 h-4 mr-2" />
                        Copiar
                      </Button>
                    </div>
                    
                    <div className="mt-4 flex items-center gap-4 text-sm">
                      <span className="text-slate-400">Código: <span className="text-purple-400 font-mono">{referral.codigo}</span></span>
                      <span className="text-slate-400">Empresas indicadas: <span className="text-white font-bold">{referral.empresas_indicadas || 0}</span></span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
                <h4 className="text-white font-medium mb-3">Como funciona?</h4>
                <ol className="text-slate-400 text-sm space-y-2 list-decimal list-inside">
                  <li>Envie seu link de indicação para empresas que você assessora juridicamente</li>
                  <li>Quando a empresa se cadastrar usando seu link, ela aparecerá no sistema</li>
                  <li>O administrador verá a indicação no CRM</li>
                  <li>Após aprovação, você poderá receber campanhas e documentos da empresa</li>
                </ol>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal: Novo Caso */}
      {showNewCaseModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-white">Novo Caso</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowNewCaseModal(false)}>
                <X className="w-5 h-5" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nome do Caso *</label>
                <Input
                  value={newCase.nome}
                  onChange={(e) => setNewCase(prev => ({ ...prev, nome: e.target.value }))}
                  className="bg-slate-800 border-slate-700 text-white"
                  placeholder="Ex: Ação Trabalhista - João Silva"
                />
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Empresa *</label>
                <select
                  value={newCase.empresa_id}
                  onChange={(e) => setNewCase(prev => ({ ...prev, empresa_id: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="">Selecione a empresa</option>
                  {empresas.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Tipo de Caso *</label>
                <select
                  value={newCase.tipo}
                  onChange={(e) => setNewCase(prev => ({ ...prev, tipo: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  {Object.entries(CASE_TYPES).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Nº Processo</label>
                  <Input
                    value={newCase.numero_processo}
                    onChange={(e) => setNewCase(prev => ({ ...prev, numero_processo: e.target.value }))}
                    className="bg-slate-800 border-slate-700 text-white"
                    placeholder="0000000-00.0000.0.00.0000"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Vara</label>
                  <Input
                    value={newCase.vara}
                    onChange={(e) => setNewCase(prev => ({ ...prev, vara: e.target.value }))}
                    className="bg-slate-800 border-slate-700 text-white"
                    placeholder="1ª Vara do Trabalho"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Data de Recebimento</label>
                <Input
                  type="date"
                  value={newCase.data_recebimento}
                  onChange={(e) => setNewCase(prev => ({ ...prev, data_recebimento: e.target.value }))}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Resumo da Petição Inicial</label>
                <textarea
                  value={newCase.peticao_inicial}
                  onChange={(e) => setNewCase(prev => ({ ...prev, peticao_inicial: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white h-24"
                  placeholder="Resumo dos pedidos e fundamentos..."
                />
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Descrição Adicional</label>
                <textarea
                  value={newCase.descricao}
                  onChange={(e) => setNewCase(prev => ({ ...prev, descricao: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white h-20"
                  placeholder="Observações, contexto..."
                />
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                className="flex-1 border-slate-700"
                onClick={() => setShowNewCaseModal(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-purple-600 hover:bg-purple-700"
                onClick={handleCreateCase}
                disabled={submitting}
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar Caso'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Solicitar Campanhas */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-white">Solicitar Campanhas</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowRequestModal(false)}>
                <X className="w-5 h-5" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Empresa *</label>
                <select
                  value={campaignRequest.empresa_id}
                  onChange={(e) => setCampaignRequest(prev => ({ ...prev, empresa_id: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="">Selecione a empresa</option>
                  {empresas.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Período Início *</label>
                  <Input
                    type="month"
                    value={campaignRequest.periodo_inicio}
                    onChange={(e) => setCampaignRequest(prev => ({ ...prev, periodo_inicio: e.target.value }))}
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Período Fim *</label>
                  <Input
                    type="month"
                    value={campaignRequest.periodo_fim}
                    onChange={(e) => setCampaignRequest(prev => ({ ...prev, periodo_fim: e.target.value }))}
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Caso Relacionado (opcional)</label>
                <select
                  value={campaignRequest.case_id}
                  onChange={(e) => setCampaignRequest(prev => ({ ...prev, case_id: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                >
                  <option value="">Nenhum</option>
                  {casos.filter(c => c.empresa_id === campaignRequest.empresa_id).map(caso => (
                    <option key={caso.id} value={caso.id}>{caso.nome}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Motivo da Solicitação</label>
                <textarea
                  value={campaignRequest.motivo}
                  onChange={(e) => setCampaignRequest(prev => ({ ...prev, motivo: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white h-20"
                  placeholder="Descreva o motivo..."
                />
              </div>
              
              <p className="text-slate-500 text-sm">
                * O RH da empresa receberá uma notificação e precisará aprovar sua solicitação.
              </p>
            </div>
            
            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                className="flex-1 border-slate-700"
                onClick={() => setShowRequestModal(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-purple-600 hover:bg-purple-700"
                onClick={handleRequestCampaigns}
                disabled={submitting}
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enviar Solicitação'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Detalhes do Caso */}
      {showCaseDetail && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-xl font-semibold text-white">{showCaseDetail.nome}</h3>
                <p className="text-slate-400 text-sm">{showCaseDetail.empresa_nome}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowCaseDetail(null)}>
                <X className="w-5 h-5" />
              </Button>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-slate-800 rounded-lg p-3">
                <p className="text-slate-500 text-xs">Tipo</p>
                <p className="text-white">{CASE_TYPES[showCaseDetail.tipo] || showCaseDetail.tipo}</p>
              </div>
              <div className="bg-slate-800 rounded-lg p-3">
                <p className="text-slate-500 text-xs">Status</p>
                {getStatusBadge(showCaseDetail.status)}
              </div>
              {showCaseDetail.numero_processo && (
                <div className="bg-slate-800 rounded-lg p-3">
                  <p className="text-slate-500 text-xs">Nº Processo</p>
                  <p className="text-white font-mono text-sm">{showCaseDetail.numero_processo}</p>
                </div>
              )}
              {showCaseDetail.vara && (
                <div className="bg-slate-800 rounded-lg p-3">
                  <p className="text-slate-500 text-xs">Vara</p>
                  <p className="text-white">{showCaseDetail.vara}</p>
                </div>
              )}
            </div>
            
            {showCaseDetail.peticao_inicial && (
              <div className="mb-4">
                <h4 className="text-slate-400 text-sm mb-2">Resumo da Petição Inicial</h4>
                <div className="bg-slate-800 rounded-lg p-4">
                  <p className="text-white text-sm whitespace-pre-wrap">{showCaseDetail.peticao_inicial}</p>
                </div>
              </div>
            )}
            
            {showCaseDetail.descricao && (
              <div className="mb-4">
                <h4 className="text-slate-400 text-sm mb-2">Descrição</h4>
                <div className="bg-slate-800 rounded-lg p-4">
                  <p className="text-white text-sm">{showCaseDetail.descricao}</p>
                </div>
              </div>
            )}
            
            <div className="mb-4">
              <h4 className="text-slate-400 text-sm mb-2">Campanhas Vinculadas ({showCaseDetail.campanhas_vinculadas?.length || 0})</h4>
              {showCaseDetail.campanhas_vinculadas?.length > 0 ? (
                <div className="space-y-2">
                  {/* Aqui listaria as campanhas */}
                </div>
              ) : (
                <div className="bg-slate-800 rounded-lg p-4 text-center">
                  <p className="text-slate-500 text-sm">Nenhuma campanha vinculada</p>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="mt-2 border-purple-500/50 text-purple-400"
                    onClick={() => {
                      setCampaignRequest(prev => ({ 
                        ...prev, 
                        empresa_id: showCaseDetail.empresa_id,
                        case_id: showCaseDetail.id
                      }));
                      setShowCaseDetail(null);
                      setShowRequestModal(true);
                    }}
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Solicitar Campanhas
                  </Button>
                </div>
              )}
            </div>
            
            <div className="flex justify-end">
              <Button variant="outline" className="border-slate-700" onClick={() => setShowCaseDetail(null)}>
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

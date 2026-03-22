import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Building2, Users, DollarSign, Link2, Mail, Send, Download, Copy,
  TrendingUp, Clock, CheckCircle, XCircle, AlertCircle, Wallet,
  Plus, Eye, RefreshCw, Loader2, ExternalLink, FileText,
  CreditCard, Building, Phone, User, Bell, UserPlus, Upload, Trash2,
  BookOpen, Play, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const VIDEO_URL = 'https://customer-assets.emergentagent.com/job_39b12a79-4dd9-4861-9178-8d8f87440b14/artifacts/ee1lsl3m_NR-1_SOCIAL__Cuidado_e_Risco.mp4';

function DashboardParceiro() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [showVideo, setShowVideo] = useState(false);
  
  // Notificações
  const [notificacoes, setNotificacoes] = useState([]);
  const [notificacoesNaoLidas, setNotificacoesNaoLidas] = useState(0);
  const [showNotificacoes, setShowNotificacoes] = useState(false);
  
  // Modal states
  const [showNovaIndicacao, setShowNovaIndicacao] = useState(false);
  const [showDadosBancarios, setShowDadosBancarios] = useState(false);
  const [showUploadPdf, setShowUploadPdf] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  
  // PDF de apresentação
  const [pdfInfo, setPdfInfo] = useState(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const pdfInputRef = React.useRef(null);
  
  // Form states
  const [novaIndicacao, setNovaIndicacao] = useState({
    empresa_nome: '',
    empresa_cnpj: '',
    contato_nome: '',
    contato_email: '',
    contato_telefone: '',
    mensagem_personalizada: ''
  });
  
  const [dadosBancarios, setDadosBancarios] = useState({
    banco: '',
    agencia: '',
    conta: '',
    tipo_conta: 'corrente',
    titular: '',
    cpf_cnpj: '',
    pix_tipo: '',
    pix_chave: ''
  });

  useEffect(() => {
    if (!user || user.role !== 'empresa_parceira') {
      toast.error('Acesso não autorizado');
      navigate('/login');
      return;
    }
    fetchDashboard();
    fetchNotificacoes();
    
    // Polling de notificações a cada 30 segundos
    const interval = setInterval(fetchNotificacoes, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/empresas-parceiras/dashboard/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDashboardData(res.data);
      
      // Carregar dados bancários se existirem
      if (res.data.parceiro?.dados_bancarios) {
        setDadosBancarios(res.data.parceiro.dados_bancarios);
      }
      
      // Carregar PDF de apresentação
      fetchPdfInfo();
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        toast.error('Sessão expirada. Faça login novamente.');
        logout();
        navigate('/login');
      } else {
        toast.error('Erro ao carregar dashboard');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchPdfInfo = async () => {
    try {
      const res = await axios.get(`${API}/empresas-parceiras/dashboard/pdf-apresentacao`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPdfInfo(res.data);
    } catch (error) {
      console.error('Erro ao carregar info do PDF:', error);
    }
  };

  const handleUploadPdf = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Apenas arquivos PDF são permitidos');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      toast.error('Arquivo muito grande. Máximo 20MB');
      return;
    }

    setUploadingPdf(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await axios.post(
        `${API}/empresas-parceiras/dashboard/pdf-apresentacao/upload`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      toast.success('PDF enviado com sucesso!');
      setPdfInfo({
        pdf_url: res.data.pdf_url,
        nome: res.data.nome,
        personalizado: true
      });
      setShowUploadPdf(false);
    } catch (error) {
      console.error('Erro ao fazer upload do PDF:', error);
      toast.error(error.response?.data?.detail || 'Erro ao enviar PDF');
    } finally {
      setUploadingPdf(false);
      if (pdfInputRef.current) {
        pdfInputRef.current.value = '';
      }
    }
  };

  const handleRemovePdf = async () => {
    if (!pdfInfo?.personalizado) return;

    try {
      await axios.delete(`${API}/empresas-parceiras/dashboard/pdf-apresentacao`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('PDF removido. Usando apresentação padrão.');
      fetchPdfInfo();
    } catch (error) {
      console.error('Erro ao remover PDF:', error);
      toast.error('Erro ao remover PDF');
    }
  };

  const fetchNotificacoes = async () => {
    try {
      const res = await axios.get(`${API}/empresas-parceiras/dashboard/notificacoes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotificacoes(res.data.notificacoes || []);
      setNotificacoesNaoLidas(res.data.nao_lidas || 0);
    } catch (error) {
      console.error('Erro ao carregar notificações:', error);
    }
  };

  const marcarNotificacaoLida = async (notificacaoId) => {
    try {
      await axios.put(`${API}/empresas-parceiras/dashboard/notificacoes/${notificacaoId}/marcar-lida`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchNotificacoes();
    } catch (error) {
      console.error('Erro ao marcar notificação como lida:', error);
    }
  };

  const marcarTodasLidas = async () => {
    try {
      await axios.put(`${API}/empresas-parceiras/dashboard/notificacoes/marcar-todas-lidas`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchNotificacoes();
      toast.success('Todas as notificações foram marcadas como lidas');
    } catch (error) {
      console.error('Erro ao marcar todas como lidas:', error);
    }
  };

  const getNotificacaoIcon = (tipo) => {
    switch (tipo) {
      case 'indicacao_enviada':
        return <Send className="h-4 w-4 text-blue-400" />;
      case 'indicacao_cadastrada':
        return <UserPlus className="h-4 w-4 text-yellow-400" />;
      case 'indicacao_ativa':
        return <CheckCircle className="h-4 w-4 text-green-400" />;
      case 'indicacao_expirada':
        return <Clock className="h-4 w-4 text-red-400" />;
      case 'comissao_gerada':
      case 'comissao_paga':
        return <DollarSign className="h-4 w-4 text-yellow-400" />;
      default:
        return <Bell className="h-4 w-4 text-slate-400" />;
    }
  };

  const handleCriarIndicacao = async () => {
    if (!novaIndicacao.empresa_nome || !novaIndicacao.contato_nome || !novaIndicacao.contato_email) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }
    
    setActionLoading(true);
    try {
      const res = await axios.post(`${API}/empresas-parceiras/dashboard/indicacoes`, novaIndicacao, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Indicação criada com sucesso!');
      setShowNovaIndicacao(false);
      setNovaIndicacao({
        empresa_nome: '',
        empresa_cnpj: '',
        contato_nome: '',
        contato_email: '',
        contato_telefone: '',
        mensagem_personalizada: ''
      });
      fetchDashboard();
    } catch (error) {
      console.error('Erro ao criar indicação:', error);
      toast.error(error.response?.data?.detail || 'Erro ao criar indicação');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSalvarDadosBancarios = async () => {
    if (!dadosBancarios.banco || !dadosBancarios.agencia || !dadosBancarios.conta || !dadosBancarios.titular) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }
    
    setActionLoading(true);
    try {
      await axios.put(`${API}/empresas-parceiras/dashboard/dados-bancarios`, dadosBancarios, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Dados bancários salvos com sucesso!');
      setShowDadosBancarios(false);
      fetchDashboard();
    } catch (error) {
      console.error('Erro ao salvar dados bancários:', error);
      toast.error(error.response?.data?.detail || 'Erro ao salvar dados bancários');
    } finally {
      setActionLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Link copiado para a área de transferência!');
  };

  const formatPhone = (value) => {
    return value
      .replace(/\D/g, '')
      .replace(/^(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2')
      .substring(0, 15);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'enviado':
        return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/50">Enviado</Badge>;
      case 'cadastrado':
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">Cadastrado</Badge>;
      case 'ativo':
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/50">Ativo</Badge>;
      case 'expirado':
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/50">Expirado</Badge>;
      default:
        return <Badge className="bg-slate-500/20 text-slate-400">{status}</Badge>;
    }
  };

  const [sendingEmail, setSendingEmail] = useState(null);
  
  const handleEnviarEmail = async (indicacaoId, contato_email) => {
    setSendingEmail(indicacaoId);
    try {
      await axios.post(`${API}/empresas-parceiras/dashboard/indicacoes/${indicacaoId}/enviar-email`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Email enviado para ${contato_email}!`);
      fetchDashboard();
    } catch (error) {
      console.error('Erro ao enviar email:', error);
      toast.error(error.response?.data?.detail || 'Erro ao enviar email');
    } finally {
      setSendingEmail(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-teal-500 mx-auto mb-4" />
          <p className="text-slate-400">Carregando dashboard...</p>
        </div>
      </div>
    );
  }

  const { parceiro, stats, indicacoes_recentes, comissoes_recentes } = dashboardData || {};
  
  // Gerar link de referência - usar o ID do parceiro como código se não tiver referral_code
  const referralCode = parceiro?.referral_code || parceiro?.id || '';
  const linkReferencia = `${window.location.origin}/empresa/cadastro?parceiro=${referralCode}`;
  const linkApresentacao = `${window.location.origin}/apresentacao/${referralCode}`;
  
  // Link para WhatsApp com mensagem pré-formatada - agora aponta para a página de apresentação
  const mensagemWhatsApp = encodeURIComponent(
    `Olá! ${parceiro?.nome_empresa || 'Empresa Parceira'} está te indicando para conhecer a plataforma NR-1 SOCIAL.\n\n` +
    `📄 Veja a apresentação completa e cadastre-se com 7 dias GRÁTIS:\n${linkApresentacao}\n\n` +
    `Qualquer dúvida, estou à disposição!`
  );
  const linkWhatsApp = `https://api.whatsapp.com/send?text=${mensagemWhatsApp}`;

  return (
    <div className="min-h-screen bg-slate-900 text-white dark" data-testid="dashboard-parceiro">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex justify-between items-center max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <div className="bg-teal-500/20 p-2 rounded-lg">
              <Building2 className="h-6 w-6 text-teal-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold">{parceiro?.nome_empresa}</h1>
              <p className="text-sm text-slate-400">Painel do Parceiro</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {/* Guia do Parceiro */}
            <Link to="/dashboard/parceiro/guia">
              <Button variant="outline" size="sm" className="border-teal-500/50 text-teal-400 hover:bg-teal-500/20" data-testid="btn-guia">
                <BookOpen className="h-4 w-4 mr-2" />
                Guia
              </Button>
            </Link>
            {/* Notificações */}
            <Popover open={showNotificacoes} onOpenChange={setShowNotificacoes}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="border-slate-600 relative" data-testid="btn-notificacoes">
                  <Bell className="h-4 w-4" />
                  {notificacoesNaoLidas > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {notificacoesNaoLidas > 9 ? '9+' : notificacoesNaoLidas}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0 bg-slate-800 border-slate-700" align="end">
                <div className="flex items-center justify-between p-3 border-b border-slate-700">
                  <h4 className="font-semibold text-white">Notificações</h4>
                  {notificacoesNaoLidas > 0 && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={marcarTodasLidas}
                      className="text-xs text-teal-400 hover:text-teal-300"
                    >
                      Marcar todas como lidas
                    </Button>
                  )}
                </div>
                <ScrollArea className="h-[300px]">
                  {notificacoes.length > 0 ? (
                    <div className="divide-y divide-slate-700">
                      {notificacoes.map((notif) => (
                        <div 
                          key={notif.id} 
                          className={`p-3 hover:bg-slate-700/50 cursor-pointer ${!notif.lida ? 'bg-slate-700/30' : ''}`}
                          onClick={() => !notif.lida && marcarNotificacaoLida(notif.id)}
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-1">
                              {getNotificacaoIcon(notif.tipo)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-white">{notif.titulo}</p>
                              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{notif.mensagem}</p>
                              <p className="text-xs text-slate-500 mt-1">
                                {new Date(notif.created_at).toLocaleDateString('pt-BR', { 
                                  day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' 
                                })}
                              </p>
                            </div>
                            {!notif.lida && (
                              <div className="w-2 h-2 bg-teal-400 rounded-full mt-2" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-slate-400">
                      <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">Nenhuma notificação</p>
                    </div>
                  )}
                </ScrollArea>
              </PopoverContent>
            </Popover>
            
            <Button onClick={fetchDashboard} variant="outline" size="sm" className="border-slate-600">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={logout} variant="ghost" size="sm" className="text-slate-400 hover:text-white">
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Card de Vídeo de Apresentação */}
        <Card className="bg-slate-800 border-slate-700 mb-8" data-testid="video-card-parceiro">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex-1">
                <h3 className="text-white font-bold text-lg mb-2 flex items-center gap-2">
                  <Play className="h-5 w-5 text-teal-400" />
                  Vídeo de Apresentação da Plataforma
                </h3>
                <p className="text-slate-400 text-sm mb-4">
                  Use este vídeo para apresentar a NR-1 SOCIAL aos seus clientes
                </p>
                
                {!showVideo ? (
                  <button
                    onClick={() => setShowVideo(true)}
                    className="relative group cursor-pointer w-full max-w-md"
                    data-testid="play-video-btn-parceiro"
                  >
                    <div className="relative aspect-video bg-gradient-to-br from-slate-700 to-slate-600 rounded-xl overflow-hidden border border-slate-600 group-hover:border-teal-500 transition-all">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-16 h-16 bg-teal-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-all shadow-lg">
                          <Play className="w-8 h-8 text-white ml-1" fill="white" />
                        </div>
                      </div>
                      <div className="absolute bottom-3 left-3">
                        <p className="text-white font-semibold text-sm">Clique para assistir</p>
                      </div>
                    </div>
                  </button>
                ) : (
                  <div className="w-full max-w-2xl">
                    <video
                      controls
                      autoPlay
                      className="w-full rounded-xl"
                      src={VIDEO_URL}
                    >
                      Seu navegador não suporta vídeos.
                    </video>
                    <button
                      onClick={() => setShowVideo(false)}
                      className="mt-2 text-slate-400 hover:text-white text-sm flex items-center gap-1"
                    >
                      <X className="w-4 h-4" /> Fechar vídeo
                    </button>
                  </div>
                )}
              </div>
              
              <div className="md:w-64 flex-shrink-0">
                <div className="bg-teal-500/10 border border-teal-500/30 rounded-lg p-4">
                  <h4 className="text-teal-400 font-semibold mb-2">Dica para Parceiros</h4>
                  <p className="text-slate-400 text-sm">
                    Compartilhe este vídeo junto com seu link de indicação para aumentar suas conversões!
                  </p>
                  <Button
                    onClick={() => {
                      navigator.clipboard.writeText(VIDEO_URL);
                      toast.success('Link do vídeo copiado!');
                    }}
                    variant="outline"
                    size="sm"
                    className="mt-3 w-full border-teal-500/50 text-teal-400 hover:bg-teal-500/20"
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copiar Link do Vídeo
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Total de Indicações</p>
                  <p className="text-3xl font-bold">{stats?.total_indicacoes || 0}</p>
                </div>
                <div className="bg-blue-500/20 p-3 rounded-lg">
                  <Send className="h-6 w-6 text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Clientes Ativos</p>
                  <p className="text-3xl font-bold text-green-400">{stats?.indicacoes_ativas || 0}</p>
                </div>
                <div className="bg-green-500/20 p-3 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Funcionários Ativos</p>
                  <p className="text-3xl font-bold text-teal-400">{stats?.total_funcionarios_ativos || 0}</p>
                </div>
                <div className="bg-teal-500/20 p-3 rounded-lg">
                  <Users className="h-6 w-6 text-teal-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Comissão Mensal</p>
                  <p className="text-3xl font-bold text-yellow-400">
                    R$ {(stats?.comissao_mensal_projetada || 0).toFixed(2)}
                  </p>
                </div>
                <div className="bg-yellow-500/20 p-3 rounded-lg">
                  <DollarSign className="h-6 w-6 text-yellow-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Card destacado - Valor a Depositar */}
        <Card className="bg-gradient-to-r from-emerald-900/50 to-teal-900/50 border-emerald-500/30 mb-8">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-emerald-300 flex items-center gap-2">
                  <Wallet className="h-4 w-4" />
                  Valor a Receber Este Mês
                </p>
                <p className="text-4xl font-bold text-emerald-400 mt-2">
                  R$ {(stats?.valor_a_depositar || stats?.comissao_mensal_projetada || 0).toFixed(2)}
                </p>
                <p className="text-xs text-emerald-300/70 mt-2">
                  * Valor calculado com base nas empresas indicadas que efetuaram pagamento
                </p>
              </div>
              <div className="bg-emerald-500/20 p-4 rounded-xl">
                <TrendingUp className="h-10 w-10 text-emerald-400" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-emerald-500/20">
              <div>
                <p className="text-emerald-300/70">Modelo de Comissão</p>
                <p className="text-emerald-300 font-medium">25% fixo sobre R$ 39,70/funcionário/mês</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Link de Referência */}
        <Card className="bg-gradient-to-r from-teal-900/50 to-teal-800/30 border-teal-500/30 mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Link2 className="h-5 w-5 text-teal-400" />
                  Seus Links de Indicação
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                  Escolha como compartilhar: com apresentação ou direto para cadastro.
                </p>
              </div>
              
              {/* Link com Apresentação (Recomendado) */}
              <div className="bg-teal-500/10 rounded-lg p-4 border border-teal-500/30">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="h-4 w-4 text-teal-400" />
                  <span className="text-sm font-medium text-teal-300">Link com Apresentação</span>
                  <span className="bg-teal-500 text-white text-xs px-2 py-0.5 rounded">RECOMENDADO</span>
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  O cliente verá o PDF de apresentação antes de cadastrar.
                </p>
                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
                  <Input 
                    value={linkApresentacao}
                    readOnly
                    className="bg-slate-900/50 border-slate-600 text-sm flex-1"
                  />
                  <div className="flex gap-2">
                    <Button onClick={() => copyToClipboard(linkApresentacao)} className="bg-teal-600 hover:bg-teal-700" title="Copiar link">
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button 
                      onClick={() => window.open(linkWhatsApp, '_blank')} 
                      className="bg-green-600 hover:bg-green-700"
                      title="Compartilhar via WhatsApp"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                    </Button>
                    <Button 
                      onClick={() => window.open(linkApresentacao, '_blank')} 
                      variant="outline"
                      className="border-slate-600"
                      title="Visualizar página"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
              
              {/* Link direto para cadastro */}
              <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                <div className="flex items-center gap-2 mb-2">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  <span className="text-sm font-medium text-slate-300">Link Direto para Cadastro</span>
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  O cliente vai direto para o formulário de cadastro.
                </p>
                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
                  <Input 
                    value={linkReferencia}
                    readOnly
                    className="bg-slate-900/50 border-slate-600 text-sm flex-1"
                  />
                  <div className="flex gap-2">
                    <Button onClick={() => copyToClipboard(linkReferencia)} variant="outline" className="border-slate-600" title="Copiar link">
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button 
                      onClick={() => window.open(linkReferencia, '_blank')} 
                      variant="outline"
                      className="border-slate-600"
                      title="Testar link"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
              
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span className="bg-teal-500/20 text-teal-400 px-2 py-0.5 rounded">Código: {referralCode}</span>
                <span>•</span>
                <span>7 dias grátis para empresas indicadas</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="overview" className="data-[state=active]:bg-teal-500">Visão Geral</TabsTrigger>
            <TabsTrigger value="indicacoes" className="data-[state=active]:bg-teal-500">Indicações</TabsTrigger>
            <TabsTrigger value="comissoes" className="data-[state=active]:bg-teal-500">Comissões</TabsTrigger>
            <TabsTrigger value="materiais" className="data-[state=active]:bg-teal-500">Materiais</TabsTrigger>
          </TabsList>

          {/* Tab: Visão Geral */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Indicações Recentes */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Indicações Recentes</CardTitle>
                    <CardDescription>Últimas indicações enviadas</CardDescription>
                  </div>
                  <Button onClick={() => setShowNovaIndicacao(true)} size="sm" className="bg-teal-600 hover:bg-teal-700">
                    <Plus className="h-4 w-4 mr-1" />
                    Nova
                  </Button>
                </CardHeader>
                <CardContent>
                  {indicacoes_recentes?.length > 0 ? (
                    <div className="space-y-3">
                      {indicacoes_recentes.slice(0, 5).map((ind) => (
                        <div key={ind.id} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                          <div>
                            <p className="font-medium">{ind.empresa_nome}</p>
                            <p className="text-sm text-slate-400">{ind.contato_nome}</p>
                          </div>
                          {getStatusBadge(ind.status)}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-400">
                      <Send className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>Nenhuma indicação ainda</p>
                      <Button onClick={() => setShowNovaIndicacao(true)} className="mt-4 bg-teal-600 hover:bg-teal-700">
                        Criar Primeira Indicação
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Resumo de Comissões */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Resumo de Comissões</CardTitle>
                    <CardDescription>25% de R$39,70 por funcionário/mês</CardDescription>
                  </div>
                  <Button onClick={() => setShowDadosBancarios(true)} size="sm" variant="outline" className="border-slate-600">
                    <Wallet className="h-4 w-4 mr-1" />
                    PIX
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
                      <div>
                        <p className="text-sm text-slate-400">Comissão Pendente</p>
                        <p className="text-2xl font-bold text-yellow-400">
                          R$ {(stats?.total_comissoes_pendentes || 0).toFixed(2)}
                        </p>
                      </div>
                      <Clock className="h-8 w-8 text-yellow-400" />
                    </div>
                    <div className="flex justify-between items-center p-4 bg-green-500/10 rounded-lg border border-green-500/30">
                      <div>
                        <p className="text-sm text-slate-400">Total Pago</p>
                        <p className="text-2xl font-bold text-green-400">
                          R$ {(stats?.total_comissoes_pagas || 0).toFixed(2)}
                        </p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-green-400" />
                    </div>
                    <p className="text-xs text-slate-500 text-center">
                      Pagamentos realizados todo dia 10 via PIX
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tab: Indicações */}
          <TabsContent value="indicacoes">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Minhas Indicações</CardTitle>
                  <CardDescription>Gerencie suas indicações de clientes</CardDescription>
                </div>
                <Button onClick={() => setShowNovaIndicacao(true)} className="bg-teal-600 hover:bg-teal-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Indicação
                </Button>
              </CardHeader>
              <CardContent>
                {indicacoes_recentes?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-slate-900/50">
                        <tr>
                          <th className="text-left p-3 text-slate-400 font-medium">Empresa</th>
                          <th className="text-left p-3 text-slate-400 font-medium">Contato</th>
                          <th className="text-left p-3 text-slate-400 font-medium">Status</th>
                          <th className="text-left p-3 text-slate-400 font-medium">Expira em</th>
                          <th className="text-right p-3 text-slate-400 font-medium">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700">
                        {indicacoes_recentes.map((ind) => (
                          <tr key={ind.id} className="hover:bg-slate-700/50">
                            <td className="p-3">
                              <p className="font-medium">{ind.empresa_nome}</p>
                              <p className="text-sm text-slate-400">{ind.empresa_cnpj}</p>
                            </td>
                            <td className="p-3">
                              <p>{ind.contato_nome}</p>
                              <p className="text-sm text-slate-400">{ind.contato_email}</p>
                            </td>
                            <td className="p-3">
                              <div className="flex flex-col gap-1">
                                {getStatusBadge(ind.status)}
                                {ind.email_enviado && (
                                  <span className="text-xs text-green-400 flex items-center gap-1">
                                    <Mail className="h-3 w-3" /> Email enviado
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-sm text-slate-400">
                              {new Date(ind.expira_em).toLocaleDateString('pt-BR')}
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex justify-end gap-1">
                                {!ind.email_enviado && (
                                  <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => handleEnviarEmail(ind.id, ind.contato_email)}
                                    disabled={sendingEmail === ind.id}
                                    title="Enviar email com PDF"
                                    className="text-teal-400 hover:text-teal-300"
                                  >
                                    {sendingEmail === ind.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Mail className="h-4 w-4" />
                                    )}
                                  </Button>
                                )}
                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  onClick={() => copyToClipboard(`${window.location.origin}${ind.link_referencia}`)}
                                  title="Copiar link"
                                >
                                  <Copy className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    <Send className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg mb-2">Nenhuma indicação criada</p>
                    <p className="text-sm mb-6">Comece indicando empresas para ganhar comissões</p>
                    <Button onClick={() => setShowNovaIndicacao(true)} className="bg-teal-600 hover:bg-teal-700">
                      Criar Primeira Indicação
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Comissões */}
          <TabsContent value="comissoes">
            <div className="space-y-6">
              {/* Resumo de Comissões */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-400">Comissão Atual</p>
                        <p className="text-2xl font-bold text-teal-400">R$ {(stats?.comissao_mensal || 0).toFixed(2)}</p>
                        <p className="text-xs text-slate-500 mt-1">{stats?.funcionarios_ativos || 0} funcionários ativos</p>
                      </div>
                      <div className="bg-teal-500/20 p-3 rounded-lg">
                        <DollarSign className="h-6 w-6 text-teal-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-400">Total Pendente</p>
                        <p className="text-2xl font-bold text-yellow-400">R$ {(stats?.comissao_pendente || 0).toFixed(2)}</p>
                        <p className="text-xs text-slate-500 mt-1">Aguardando pagamento</p>
                      </div>
                      <div className="bg-yellow-500/20 p-3 rounded-lg">
                        <Clock className="h-6 w-6 text-yellow-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-400">Total Recebido</p>
                        <p className="text-2xl font-bold text-green-400">R$ {(parceiro?.total_comissoes || 0).toFixed(2)}</p>
                        <p className="text-xs text-slate-500 mt-1">Desde o início</p>
                      </div>
                      <div className="bg-green-500/20 p-3 rounded-lg">
                        <Wallet className="h-6 w-6 text-green-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Explicação do Modelo */}
              <Card className="bg-gradient-to-r from-teal-900/50 to-slate-800 border-teal-700">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-teal-500/20 p-3 rounded-lg flex-shrink-0">
                      <TrendingUp className="h-6 w-6 text-teal-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-teal-300 mb-2">Como funciona sua comissão?</h4>
                      <p className="text-sm text-slate-300">
                        Você recebe <span className="font-bold text-teal-400">25% de R$39,70</span> por cada funcionário ativo 
                        nas empresas que você indicou. Isso significa <span className="font-bold text-teal-400">R$9,97</span> por 
                        funcionário por mês, creditado automaticamente enquanto a empresa permanecer ativa!
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Histórico */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Histórico de Comissões</CardTitle>
                    <CardDescription>Acompanhe seus ganhos mensais</CardDescription>
                  </div>
                  <Button onClick={() => setShowDadosBancarios(true)} variant="outline" className="border-slate-600" data-testid="btn-dados-bancarios">
                    <CreditCard className="h-4 w-4 mr-2" />
                    Dados Bancários
                  </Button>
                </CardHeader>
                <CardContent>
                  {comissoes_recentes?.length > 0 ? (
                    <div className="space-y-4">
                      {comissoes_recentes.map((com) => (
                        <div key={com.id} className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                          <div>
                            <p className="font-medium">{com.mes}</p>
                            <p className="text-sm text-slate-400">{com.total_funcionarios} funcionários ativos</p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-teal-400">R$ {(com.valor_comissao || 0).toFixed(2)}</p>
                            <Badge className={
                              com.status === 'pago' 
                                ? 'bg-green-500/20 text-green-400 border-green-500/50' 
                                : com.status === 'aprovado'
                                  ? 'bg-blue-500/20 text-blue-400 border-blue-500/50'
                                  : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50'
                            }>
                              {com.status === 'pago' ? 'Pago' : com.status === 'aprovado' ? 'Aprovado' : 'Pendente'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400">
                      <DollarSign className="h-16 w-16 mx-auto mb-4 opacity-50" />
                      <p className="text-lg mb-2">Nenhuma comissão ainda</p>
                      <p className="text-sm">Suas comissões aparecerão aqui quando seus clientes indicados se tornarem ativos</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tab: Materiais */}
          <TabsContent value="materiais">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* PDF de Apresentação */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-teal-400" />
                    PDF de Apresentação
                  </CardTitle>
                  <CardDescription>
                    {pdfInfo?.personalizado 
                      ? 'Usando seu PDF personalizado' 
                      : 'Material padrão para enviar aos clientes'
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Status do PDF atual */}
                  <div className={`p-3 rounded-lg ${pdfInfo?.personalizado ? 'bg-teal-500/20 border border-teal-500/30' : 'bg-slate-700/50'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <FileText className="h-4 w-4 text-teal-400" />
                      <span className="font-medium text-sm">
                        {pdfInfo?.personalizado ? 'PDF Personalizado' : 'PDF Padrão'}
                      </span>
                      {pdfInfo?.personalizado && (
                        <span className="bg-teal-500/30 text-teal-300 text-xs px-2 py-0.5 rounded">
                          ATIVO
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate">
                      {pdfInfo?.nome || 'NR-1 SOCIAL - Apresentação para Empresas'}
                    </p>
                  </div>

                  {/* Botões de ação */}
                  <div className="flex gap-2">
                    <a 
                      href={`${process.env.REACT_APP_BACKEND_URL}${pdfInfo?.pdf_url || '/api/pdfs/nr1_social_apresentacao.pdf'}`}
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex-1"
                    >
                      <Button className="w-full bg-teal-600 hover:bg-teal-700">
                        <Eye className="h-4 w-4 mr-2" />
                        Visualizar
                      </Button>
                    </a>
                    <a 
                      href={`${process.env.REACT_APP_BACKEND_URL}${pdfInfo?.pdf_url || '/api/pdfs/nr1_social_apresentacao.pdf'}`}
                      download
                      className="flex-1"
                    >
                      <Button variant="outline" className="w-full border-slate-600">
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </a>
                  </div>

                  {/* Upload de PDF personalizado */}
                  <div className="pt-3 border-t border-slate-700">
                    <p className="text-xs text-slate-400 mb-3">
                      Envie seu próprio PDF de apresentação para personalizar o material enviado aos clientes.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handleUploadPdf}
                        ref={pdfInputRef}
                        className="hidden"
                        id="pdf-upload"
                      />
                      <label htmlFor="pdf-upload" className="flex-1">
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full border-slate-600 cursor-pointer"
                          disabled={uploadingPdf}
                          asChild
                        >
                          <span>
                            {uploadingPdf ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Enviando...
                              </>
                            ) : (
                              <>
                                <Upload className="h-4 w-4 mr-2" />
                                Selecionar PDF
                              </>
                            )}
                          </span>
                        </Button>
                      </label>
                      {pdfInfo?.personalizado && (
                        <Button
                          variant="outline"
                          className="border-red-600/50 text-red-400 hover:bg-red-600/20"
                          onClick={handleRemovePdf}
                          title="Remover PDF personalizado"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      Formato: PDF • Tamanho máximo: 20MB
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Link para WhatsApp com PDF */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Link2 className="h-5 w-5 text-teal-400" />
                    Compartilhar via WhatsApp
                  </CardTitle>
                  <CardDescription>Envie seu link junto com a apresentação</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-400 mb-4">
                    Compartilhe seu link de indicação junto com o PDF via WhatsApp para facilitar o contato.
                  </p>
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <Input 
                        value={linkReferencia}
                        readOnly
                        className="bg-slate-900/50 border-slate-600 text-sm"
                      />
                      <Button onClick={() => copyToClipboard(linkReferencia)} variant="outline" className="border-slate-600">
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <Button 
                      onClick={() => window.open(linkWhatsApp, '_blank')}
                      className="w-full bg-green-600 hover:bg-green-700"
                    >
                      <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      Enviar via WhatsApp
                    </Button>
                    
                    {/* Mensagem pré-visualização */}
                    <div className="bg-slate-900/50 rounded-lg p-3 text-xs text-slate-400">
                      <p className="font-medium text-slate-300 mb-1">Preview da mensagem:</p>
                      <p>
                        "Olá! {parceiro?.nome_empresa} está te indicando para conhecer a plataforma NR-1 SOCIAL.
                        Cadastre sua empresa pelo link e ganhe 7 dias grátis!"
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Modal: Nova Indicação */}
      <Dialog open={showNovaIndicacao} onOpenChange={setShowNovaIndicacao}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Plus className="h-5 w-5 text-teal-400" />
              Nova Indicação de Cliente
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Preencha os dados do cliente potencial. Um link único será gerado para acompanhamento.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-slate-200">Nome da Empresa *</Label>
              <Input
                value={novaIndicacao.empresa_nome}
                onChange={(e) => setNovaIndicacao(prev => ({ ...prev, empresa_nome: e.target.value }))}
                placeholder="Razão social ou nome fantasia"
                className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <Label className="text-slate-200">CNPJ (opcional)</Label>
              <Input
                value={novaIndicacao.empresa_cnpj}
                onChange={(e) => setNovaIndicacao(prev => ({ ...prev, empresa_cnpj: e.target.value }))}
                placeholder="00.000.000/0000-00"
                className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-200">Nome do Contato *</Label>
                <Input
                  value={novaIndicacao.contato_nome}
                  onChange={(e) => setNovaIndicacao(prev => ({ ...prev, contato_nome: e.target.value }))}
                  placeholder="Nome completo"
                  className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
                />
              </div>
              <div>
                <Label className="text-slate-200">Telefone</Label>
                <Input
                  value={novaIndicacao.contato_telefone}
                  onChange={(e) => setNovaIndicacao(prev => ({ ...prev, contato_telefone: formatPhone(e.target.value) }))}
                  placeholder="(00) 00000-0000"
                  className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
                />
              </div>
            </div>
            <div>
              <Label className="text-slate-200">Email do Contato *</Label>
              <Input
                type="email"
                value={novaIndicacao.contato_email}
                onChange={(e) => setNovaIndicacao(prev => ({ ...prev, contato_email: e.target.value }))}
                placeholder="email@empresa.com"
                className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <Label className="text-slate-200">Mensagem Personalizada (opcional)</Label>
              <Textarea
                value={novaIndicacao.mensagem_personalizada}
                onChange={(e) => setNovaIndicacao(prev => ({ ...prev, mensagem_personalizada: e.target.value }))}
                placeholder="Adicione uma mensagem pessoal para o cliente..."
                className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNovaIndicacao(false)} className="border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white">
              Cancelar
            </Button>
            <Button onClick={handleCriarIndicacao} disabled={actionLoading} className="bg-teal-600 hover:bg-teal-700 text-white">
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
              Criar Indicação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Dados Bancários */}
      <Dialog open={showDadosBancarios} onOpenChange={setShowDadosBancarios}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <CreditCard className="h-5 w-5 text-teal-400" />
              Dados Bancários para Recebimento
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Configure sua conta para receber as comissões via PIX todo dia 10.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-200">Banco *</Label>
                <Input
                  value={dadosBancarios.banco}
                  onChange={(e) => setDadosBancarios(prev => ({ ...prev, banco: e.target.value }))}
                  placeholder="Nome do banco"
                  className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
                />
              </div>
              <div>
                <Label className="text-slate-200">Tipo de Conta *</Label>
                <Select 
                  value={dadosBancarios.tipo_conta} 
                  onValueChange={(v) => setDadosBancarios(prev => ({ ...prev, tipo_conta: v }))}
                >
                  <SelectTrigger className="bg-slate-900 border-slate-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-600">
                    <SelectItem value="corrente" className="text-white focus:bg-slate-700 focus:text-white">Corrente</SelectItem>
                    <SelectItem value="poupanca" className="text-white focus:bg-slate-700 focus:text-white">Poupança</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-200">Agência *</Label>
                <Input
                  value={dadosBancarios.agencia}
                  onChange={(e) => setDadosBancarios(prev => ({ ...prev, agencia: e.target.value }))}
                  placeholder="0000"
                  className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
                />
              </div>
              <div>
                <Label className="text-slate-200">Conta *</Label>
                <Input
                  value={dadosBancarios.conta}
                  onChange={(e) => setDadosBancarios(prev => ({ ...prev, conta: e.target.value }))}
                  placeholder="00000-0"
                  className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
                />
              </div>
            </div>
            <div>
              <Label className="text-slate-200">Nome do Titular *</Label>
              <Input
                value={dadosBancarios.titular}
                onChange={(e) => setDadosBancarios(prev => ({ ...prev, titular: e.target.value }))}
                placeholder="Nome completo"
                className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <Label className="text-slate-200">CPF/CNPJ do Titular *</Label>
              <Input
                value={dadosBancarios.cpf_cnpj}
                onChange={(e) => setDadosBancarios(prev => ({ ...prev, cpf_cnpj: e.target.value }))}
                placeholder="000.000.000-00"
                className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
              />
            </div>
            <div className="border-t border-slate-700 pt-4">
              <Label className="text-teal-400">Chave PIX (preferencial)</Label>
              <div className="grid grid-cols-2 gap-4 mt-2">
                <div>
                  <Label className="text-sm text-slate-300">Tipo</Label>
                  <Select 
                    value={dadosBancarios.pix_tipo} 
                    onValueChange={(v) => setDadosBancarios(prev => ({ ...prev, pix_tipo: v }))}
                  >
                    <SelectTrigger className="bg-slate-900 border-slate-600 text-white">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      <SelectItem value="cpf" className="text-white focus:bg-slate-700 focus:text-white">CPF</SelectItem>
                      <SelectItem value="cnpj" className="text-white focus:bg-slate-700 focus:text-white">CNPJ</SelectItem>
                      <SelectItem value="email" className="text-white focus:bg-slate-700 focus:text-white">E-mail</SelectItem>
                      <SelectItem value="telefone" className="text-white focus:bg-slate-700 focus:text-white">Telefone</SelectItem>
                      <SelectItem value="aleatoria" className="text-white focus:bg-slate-700 focus:text-white">Chave Aleatória</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm text-slate-300">Chave</Label>
                  <Input
                    value={dadosBancarios.pix_chave}
                    onChange={(e) => setDadosBancarios(prev => ({ ...prev, pix_chave: e.target.value }))}
                    placeholder="Sua chave PIX"
                    className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
                  />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDadosBancarios(false)} className="border-slate-600 text-slate-200 hover:bg-slate-700 hover:text-white">
              Cancelar
            </Button>
            <Button onClick={handleSalvarDadosBancarios} disabled={actionLoading} className="bg-teal-600 hover:bg-teal-700 text-white">
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
              Salvar Dados
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DashboardParceiro;

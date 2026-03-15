import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Users, DollarSign, Link2, Mail, Send, Download, Copy,
  TrendingUp, Clock, CheckCircle, XCircle, AlertCircle, Wallet,
  Plus, Eye, RefreshCw, Loader2, ExternalLink, FileText,
  CreditCard, Building, Phone, User, Bell, UserPlus, Gift,
  Handshake, ArrowRight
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

// Segmentos de parceiros disponíveis
const SEGMENTOS_PARCEIROS = [
  { id: 'consultoria_sst', nome: 'Consultoria de SST' },
  { id: 'consultoria_rh', nome: 'Consultoria de RH' },
  { id: 'treinamento_corporativo', nome: 'Treinamento Corporativo' },
  { id: 'seguros_empresariais', nome: 'Seguros Empresariais' },
  { id: 'medicina_ocupacional', nome: 'Medicina Ocupacional' },
  { id: 'contabilidade', nome: 'Contabilidade' },
  { id: 'engenheiro_seguranca', nome: 'Engenheiros de Segurança do Trabalho' },
  { id: 'profissional_autonomo', nome: 'Profissionais Autônomos de Consultoria' },
];

const ESTADOS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
  'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
  'SP', 'SE', 'TO'
];

function DashboardRepresentanteNovo() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Notificações
  const [notificacoes, setNotificacoes] = useState([]);
  const [notificacoesNaoLidas, setNotificacoesNaoLidas] = useState(0);
  const [showNotificacoes, setShowNotificacoes] = useState(false);
  
  // Modal states
  const [showNovaIndicacao, setShowNovaIndicacao] = useState(false);
  const [showDadosBancarios, setShowDadosBancarios] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Form states - Indicação de Parceiro
  const [novaIndicacao, setNovaIndicacao] = useState({
    empresa_nome: '',
    empresa_cnpj: '',
    segmento: '',
    contato_nome: '',
    contato_email: '',
    contato_telefone: '',
    cidade: '',
    estado: '',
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
    if (!user || user.role !== 'representante') {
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
      const res = await axios.get(`${API}/representantes/dashboard/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDashboardData(res.data);
      
      // Carregar dados bancários se existirem
      if (res.data.representante?.dados_bancarios) {
        setDadosBancarios(res.data.representante.dados_bancarios);
      }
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

  const fetchNotificacoes = async () => {
    try {
      const res = await axios.get(`${API}/representantes/dashboard/notificacoes`, {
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
      await axios.put(`${API}/representantes/dashboard/notificacoes/${notificacaoId}/marcar-lida`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchNotificacoes();
    } catch (error) {
      console.error('Erro ao marcar notificação como lida:', error);
    }
  };

  const marcarTodasLidas = async () => {
    try {
      await axios.put(`${API}/representantes/dashboard/notificacoes/marcar-todas-lidas`, {}, {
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
      case 'parceiro_cadastrado':
        return <UserPlus className="h-4 w-4 text-yellow-400" />;
      case 'parceiro_aprovado':
        return <CheckCircle className="h-4 w-4 text-teal-400" />;
      case 'parceiro_ativo':
        return <CheckCircle className="h-4 w-4 text-green-400" />;
      case 'bonus_ativacao':
        return <Gift className="h-4 w-4 text-yellow-400" />;
      case 'comissao_gerada':
      case 'comissao_paga':
        return <DollarSign className="h-4 w-4 text-yellow-400" />;
      default:
        return <Bell className="h-4 w-4 text-slate-400" />;
    }
  };

  const handleCriarIndicacao = async () => {
    if (!novaIndicacao.empresa_nome || !novaIndicacao.contato_nome || !novaIndicacao.contato_email || !novaIndicacao.segmento) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }
    
    setActionLoading(true);
    try {
      const res = await axios.post(`${API}/representantes/dashboard/indicacoes-parceiros`, novaIndicacao, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Indicação de parceiro criada com sucesso!');
      setShowNovaIndicacao(false);
      setNovaIndicacao({
        empresa_nome: '',
        empresa_cnpj: '',
        segmento: '',
        contato_nome: '',
        contato_email: '',
        contato_telefone: '',
        cidade: '',
        estado: '',
        mensagem_personalizada: ''
      });
      fetchDashboard();
    } catch (error) {
      console.error('Erro ao criar indicação:', error);
      const detail = error.response?.data?.detail;
      let errorMsg = 'Erro ao criar indicação';
      if (typeof detail === 'string') {
        errorMsg = detail;
      } else if (Array.isArray(detail)) {
        // Pydantic validation errors
        errorMsg = detail.map(e => e.msg || e.message || String(e)).join(', ');
      } else if (detail?.msg) {
        errorMsg = detail.msg;
      }
      toast.error(errorMsg);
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
      await axios.put(`${API}/representantes/dashboard/dados-bancarios`, dadosBancarios, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Dados bancários salvos com sucesso!');
      setShowDadosBancarios(false);
      fetchDashboard();
    } catch (error) {
      console.error('Erro ao salvar dados bancários:', error);
      const detail = error.response?.data?.detail;
      let errorMsg = 'Erro ao salvar dados bancários';
      if (typeof detail === 'string') {
        errorMsg = detail;
      } else if (Array.isArray(detail)) {
        errorMsg = detail.map(e => e.msg || e.message || String(e)).join(', ');
      } else if (detail?.msg) {
        errorMsg = detail.msg;
      }
      toast.error(errorMsg);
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
      case 'aprovado':
        return <Badge className="bg-teal-500/20 text-teal-400 border-teal-500/50">Aprovado</Badge>;
      case 'ativo':
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/50">Ativo</Badge>;
      case 'rejeitado':
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/50">Rejeitado</Badge>;
      case 'expirado':
        return <Badge className="bg-slate-500/20 text-slate-400 border-slate-500/50">Expirado</Badge>;
      default:
        return <Badge className="bg-slate-500/20 text-slate-400">{status}</Badge>;
    }
  };

  const [sendingEmail, setSendingEmail] = useState(null);
  
  const handleEnviarEmail = async (indicacaoId, contato_email) => {
    setSendingEmail(indicacaoId);
    try {
      await axios.post(`${API}/representantes/dashboard/indicacoes-parceiros/${indicacaoId}/enviar-email`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`Email enviado para ${contato_email}!`);
      fetchDashboard();
    } catch (error) {
      console.error('Erro ao enviar email:', error);
      const detail = error.response?.data?.detail;
      let errorMsg = 'Erro ao enviar email';
      if (typeof detail === 'string') {
        errorMsg = detail;
      } else if (Array.isArray(detail)) {
        errorMsg = detail.map(e => e.msg || e.message || String(e)).join(', ');
      } else if (detail?.msg) {
        errorMsg = detail.msg;
      }
      toast.error(errorMsg);
    } finally {
      setSendingEmail(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-500 mx-auto mb-4" />
          <p className="text-slate-400">Carregando dashboard...</p>
        </div>
      </div>
    );
  }

  const { representante, stats, indicacoes_parceiros_recentes, comissoes_recentes } = dashboardData || {};
  const linkParceiro = `${window.location.origin}/cadastro-parceiro?rep=${representante?.referral_code}`;

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="dashboard-representante">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex justify-between items-center max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <div className="bg-indigo-500/20 p-2 rounded-lg">
              <Users className="h-6 w-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold">{representante?.nome}</h1>
              <p className="text-sm text-slate-400">Painel do Representante</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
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
                      className="text-xs text-indigo-400 hover:text-indigo-300"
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
                              <div className="w-2 h-2 bg-indigo-400 rounded-full mt-2" />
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
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Parceiros Indicados</p>
                  <p className="text-3xl font-bold">{stats?.total_indicacoes_parceiros || 0}</p>
                </div>
                <div className="bg-blue-500/20 p-3 rounded-lg">
                  <Handshake className="h-6 w-6 text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Parceiros Ativos</p>
                  <p className="text-3xl font-bold text-green-400">{stats?.parceiros_ativos || 0}</p>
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
                  <p className="text-sm text-slate-400">Bônus Ativações</p>
                  <p className="text-3xl font-bold text-yellow-400">
                    R$ {(stats?.bonus_ativacoes || 0).toFixed(0)}
                  </p>
                </div>
                <div className="bg-yellow-500/20 p-3 rounded-lg">
                  <Gift className="h-6 w-6 text-yellow-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Comissão Mensal</p>
                  <p className="text-3xl font-bold text-indigo-400">
                    R$ {(stats?.comissao_mensal_projetada || 0).toFixed(2)}
                  </p>
                </div>
                <div className="bg-indigo-500/20 p-3 rounded-lg">
                  <DollarSign className="h-6 w-6 text-indigo-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Link de Indicação de Parceiro */}
        <Card className="bg-gradient-to-r from-indigo-900/50 to-purple-900/30 border-indigo-500/30 mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Link2 className="h-5 w-5 text-indigo-400" />
                  Seu Link para Recrutar Parceiros
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                  Use este link para convidar empresas dos 7 segmentos a se tornarem parceiras NR-1 SOCIAL.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Input 
                  value={linkParceiro}
                  readOnly
                  className="bg-slate-900/50 border-slate-600 text-sm w-80"
                />
                <Button onClick={() => copyToClipboard(linkParceiro)} className="bg-indigo-600 hover:bg-indigo-700">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="overview" className="data-[state=active]:bg-indigo-500">Visão Geral</TabsTrigger>
            <TabsTrigger value="parceiros" className="data-[state=active]:bg-indigo-500">Indicações</TabsTrigger>
            <TabsTrigger value="comissoes" className="data-[state=active]:bg-indigo-500">Comissões</TabsTrigger>
            <TabsTrigger value="materiais" className="data-[state=active]:bg-indigo-500">Materiais</TabsTrigger>
          </TabsList>

          {/* Tab: Visão Geral */}
          <TabsContent value="overview" className="space-y-6">
            {/* Como Funciona */}
            <Card className="bg-gradient-to-r from-slate-800 to-slate-800/50 border-slate-700">
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold text-white mb-4">Como funciona sua comissão?</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-start gap-4">
                    <div className="bg-teal-500/20 p-3 rounded-lg flex-shrink-0">
                      <Handshake className="h-6 w-6 text-teal-400" />
                    </div>
                    <div>
                      <p className="font-semibold text-teal-400">Indicação de Parceiros</p>
                      <p className="text-sm text-slate-400 mt-1">
                        Recrute empresas dos 7 segmentos para serem parceiras.
                        Você ganha <strong className="text-teal-300">15%</strong> sobre toda a carteira de clientes que esse parceiro trouxer!
                      </p>
                      <p className="text-sm text-yellow-400 mt-2">
                        + R$200 de bônus por cada empresa que ativar na carteira do parceiro
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="bg-green-500/20 p-3 rounded-lg flex-shrink-0">
                      <DollarSign className="h-6 w-6 text-green-400" />
                    </div>
                    <div>
                      <p className="font-semibold text-green-400">Venda Direta (opcional)</p>
                      <p className="text-sm text-slate-400 mt-1">
                        Você também pode vender diretamente ao cliente final.
                        Nesse caso, sua comissão é de <strong className="text-green-300">25%</strong> sobre R$29,90/funcionário/mês.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Indicações Recentes */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Parceiros Indicados</CardTitle>
                    <CardDescription>Últimas indicações de empresas parceiras</CardDescription>
                  </div>
                  <Button onClick={() => setShowNovaIndicacao(true)} size="sm" className="bg-indigo-600 hover:bg-indigo-700">
                    <Plus className="h-4 w-4 mr-1" />
                    Nova
                  </Button>
                </CardHeader>
                <CardContent>
                  {indicacoes_parceiros_recentes?.length > 0 ? (
                    <div className="space-y-3">
                      {indicacoes_parceiros_recentes.slice(0, 5).map((ind) => (
                        <div key={ind.id} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                          <div>
                            <p className="font-medium">{ind.empresa_nome}</p>
                            <p className="text-sm text-slate-400">{ind.segmento_nome}</p>
                          </div>
                          {getStatusBadge(ind.status)}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-400">
                      <Handshake className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>Nenhuma indicação ainda</p>
                      <Button onClick={() => setShowNovaIndicacao(true)} className="mt-4 bg-indigo-600 hover:bg-indigo-700">
                        Indicar Primeiro Parceiro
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
                    <CardDescription>Pagamento via PIX todo dia 10</CardDescription>
                  </div>
                  <Button onClick={() => setShowDadosBancarios(true)} size="sm" variant="outline" className="border-slate-600">
                    <Wallet className="h-4 w-4 mr-1" />
                    PIX
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-4 bg-indigo-500/10 rounded-lg border border-indigo-500/30">
                      <div>
                        <p className="text-sm text-slate-400">Comissão sobre Parceiros</p>
                        <p className="text-2xl font-bold text-indigo-400">
                          R$ {(stats?.comissao_parceiros || 0).toFixed(2)}
                        </p>
                      </div>
                      <TrendingUp className="h-8 w-8 text-indigo-400" />
                    </div>
                    <div className="flex justify-between items-center p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
                      <div>
                        <p className="text-sm text-slate-400">Bônus por Ativações</p>
                        <p className="text-2xl font-bold text-yellow-400">
                          R$ {(stats?.bonus_ativacoes || 0).toFixed(2)}
                        </p>
                      </div>
                      <Gift className="h-8 w-8 text-yellow-400" />
                    </div>
                    <div className="flex justify-between items-center p-4 bg-green-500/10 rounded-lg border border-green-500/30">
                      <div>
                        <p className="text-sm text-slate-400">Total Recebido</p>
                        <p className="text-2xl font-bold text-green-400">
                          R$ {(stats?.total_comissoes_pagas || 0).toFixed(2)}
                        </p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-green-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tab: Indicações de Parceiros */}
          <TabsContent value="parceiros">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Indicações de Parceiros</CardTitle>
                  <CardDescription>Empresas que você está recrutando para serem parceiras</CardDescription>
                </div>
                <Button onClick={() => setShowNovaIndicacao(true)} className="bg-indigo-600 hover:bg-indigo-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Indicação
                </Button>
              </CardHeader>
              <CardContent>
                {indicacoes_parceiros_recentes?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-slate-900/50">
                        <tr>
                          <th className="text-left p-3 text-slate-400 font-medium">Empresa</th>
                          <th className="text-left p-3 text-slate-400 font-medium">Segmento</th>
                          <th className="text-left p-3 text-slate-400 font-medium">Contato</th>
                          <th className="text-left p-3 text-slate-400 font-medium">Status</th>
                          <th className="text-right p-3 text-slate-400 font-medium">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700">
                        {indicacoes_parceiros_recentes.map((ind) => (
                          <tr key={ind.id} className="hover:bg-slate-700/50">
                            <td className="p-3">
                              <p className="font-medium">{ind.empresa_nome}</p>
                              <p className="text-sm text-slate-400">{ind.cidade}/{ind.estado}</p>
                            </td>
                            <td className="p-3">
                              <Badge variant="outline" className="border-slate-600">{ind.segmento_nome}</Badge>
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
                            <td className="p-3 text-right">
                              <div className="flex justify-end gap-1">
                                {!ind.email_enviado && (
                                  <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => handleEnviarEmail(ind.id, ind.contato_email)}
                                    disabled={sendingEmail === ind.id}
                                    title="Enviar email com PDF"
                                    className="text-indigo-400 hover:text-indigo-300"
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
                    <Handshake className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg mb-2">Nenhuma indicação criada</p>
                    <p className="text-sm mb-6">Comece indicando empresas dos 7 segmentos para serem parceiras</p>
                    <Button onClick={() => setShowNovaIndicacao(true)} className="bg-indigo-600 hover:bg-indigo-700">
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
                        <p className="text-sm text-slate-400">Sobre Carteira Parceiros</p>
                        <p className="text-2xl font-bold text-indigo-400">R$ {(stats?.comissao_parceiros || 0).toFixed(2)}</p>
                        <p className="text-xs text-slate-500 mt-1">15% sobre carteira</p>
                      </div>
                      <div className="bg-indigo-500/20 p-3 rounded-lg">
                        <TrendingUp className="h-6 w-6 text-indigo-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-400">Bônus Ativações</p>
                        <p className="text-2xl font-bold text-yellow-400">R$ {(stats?.bonus_ativacoes || 0).toFixed(2)}</p>
                        <p className="text-xs text-slate-500 mt-1">R$200 por empresa</p>
                      </div>
                      <div className="bg-yellow-500/20 p-3 rounded-lg">
                        <Gift className="h-6 w-6 text-yellow-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-400">Total Recebido</p>
                        <p className="text-2xl font-bold text-green-400">R$ {(stats?.total_comissoes_pagas || 0).toFixed(2)}</p>
                        <p className="text-xs text-slate-500 mt-1">Desde o início</p>
                      </div>
                      <div className="bg-green-500/20 p-3 rounded-lg">
                        <Wallet className="h-6 w-6 text-green-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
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
                            <p className="text-sm text-slate-400">
                              {com.parceiros_ativos || 0} parceiros | {com.empresas_ativadas || 0} ativações
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-indigo-400">R$ {(com.valor || 0).toFixed(2)}</p>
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
                      <p className="text-sm">Suas comissões aparecerão aqui quando seus parceiros indicados se tornarem ativos</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tab: Materiais */}
          <TabsContent value="materiais">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-indigo-400" />
                    PDF - Programa de Parceiros
                  </CardTitle>
                  <CardDescription>Material para recrutar empresas parceiras</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-400 mb-4">
                    Use este PDF para apresentar os benefícios de se tornar uma Empresa Parceira NR-1 SOCIAL.
                  </p>
                  <div className="flex gap-2">
                    <a 
                      href={`${API}/pdfs/nr1_social_programa_parceiros.pdf`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex-1"
                    >
                      <Button className="w-full bg-indigo-600 hover:bg-indigo-700">
                        <Eye className="h-4 w-4 mr-2" />
                        Visualizar
                      </Button>
                    </a>
                    <a 
                      href={`${API}/pdfs/nr1_social_programa_parceiros.pdf`} 
                      download
                      className="flex-1"
                    >
                      <Button variant="outline" className="w-full border-slate-600">
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </a>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Link2 className="h-5 w-5 text-indigo-400" />
                    Compartilhar via WhatsApp
                  </CardTitle>
                  <CardDescription>Envie seu link de indicação por WhatsApp</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-400 mb-4">
                    Copie o link e envie para empresas que podem se tornar parceiras.
                  </p>
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <Input 
                        value={linkParceiro}
                        readOnly
                        className="bg-slate-900/50 border-slate-600 text-sm"
                      />
                      <Button onClick={() => copyToClipboard(linkParceiro)} variant="outline" className="border-slate-600">
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <a 
                      href={`https://wa.me/?text=Olá! Conheça o Programa de Parceiros NR-1 SOCIAL. Ganhe comissões indicando empresas para a plataforma de conformidade NR-1! Cadastre-se: ${encodeURIComponent(linkParceiro)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button className="w-full bg-green-600 hover:bg-green-700">
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Compartilhar no WhatsApp
                      </Button>
                    </a>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Modal: Nova Indicação de Parceiro */}
      <Dialog open={showNovaIndicacao} onOpenChange={setShowNovaIndicacao}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Handshake className="h-5 w-5 text-indigo-400" />
              Nova Indicação de Parceiro
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Indique uma empresa dos 7 segmentos para se tornar parceira NR-1 SOCIAL.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <div>
              <Label className="text-white">Nome da Empresa *</Label>
              <Input
                value={novaIndicacao.empresa_nome}
                onChange={(e) => setNovaIndicacao(prev => ({ ...prev, empresa_nome: e.target.value }))}
                placeholder="Razão social ou nome fantasia"
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
            <div>
              <Label className="text-white">Segmento *</Label>
              <Select 
                value={novaIndicacao.segmento} 
                onValueChange={(v) => setNovaIndicacao(prev => ({ ...prev, segmento: v }))}
              >
                <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                  <SelectValue placeholder="Selecione o segmento" />
                </SelectTrigger>
                <SelectContent>
                  {SEGMENTOS_PARCEIROS.map(seg => (
                    <SelectItem key={seg.id} value={seg.id}>{seg.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white">Cidade *</Label>
                <Input
                  value={novaIndicacao.cidade}
                  onChange={(e) => setNovaIndicacao(prev => ({ ...prev, cidade: e.target.value }))}
                  placeholder="Cidade"
                  className="bg-slate-900 border-slate-700 text-white"
                />
              </div>
              <div>
                <Label className="text-white">Estado *</Label>
                <Select 
                  value={novaIndicacao.estado} 
                  onValueChange={(v) => setNovaIndicacao(prev => ({ ...prev, estado: v }))}
                >
                  <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                    <SelectValue placeholder="UF" />
                  </SelectTrigger>
                  <SelectContent>
                    {ESTADOS_BRASIL.map(uf => (
                      <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white">Nome do Contato *</Label>
                <Input
                  value={novaIndicacao.contato_nome}
                  onChange={(e) => setNovaIndicacao(prev => ({ ...prev, contato_nome: e.target.value }))}
                  placeholder="Nome completo"
                  className="bg-slate-900 border-slate-700 text-white"
                />
              </div>
              <div>
                <Label className="text-white">Telefone</Label>
                <Input
                  value={novaIndicacao.contato_telefone}
                  onChange={(e) => setNovaIndicacao(prev => ({ ...prev, contato_telefone: formatPhone(e.target.value) }))}
                  placeholder="(00) 00000-0000"
                  className="bg-slate-900 border-slate-700 text-white"
                />
              </div>
            </div>
            <div>
              <Label className="text-white">Email do Contato *</Label>
              <Input
                type="email"
                value={novaIndicacao.contato_email}
                onChange={(e) => setNovaIndicacao(prev => ({ ...prev, contato_email: e.target.value }))}
                placeholder="email@empresa.com"
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
            <div>
              <Label className="text-white">Mensagem Personalizada (opcional)</Label>
              <Textarea
                value={novaIndicacao.mensagem_personalizada}
                onChange={(e) => setNovaIndicacao(prev => ({ ...prev, mensagem_personalizada: e.target.value }))}
                placeholder="Adicione uma mensagem pessoal..."
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNovaIndicacao(false)} className="border-slate-600 text-white">
              Cancelar
            </Button>
            <Button onClick={handleCriarIndicacao} disabled={actionLoading} className="bg-indigo-600 hover:bg-indigo-700">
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
              <CreditCard className="h-5 w-5 text-indigo-400" />
              Dados Bancários para Recebimento
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Configure sua conta para receber as comissões via PIX todo dia 10.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white">Banco *</Label>
                <Input
                  value={dadosBancarios.banco}
                  onChange={(e) => setDadosBancarios(prev => ({ ...prev, banco: e.target.value }))}
                  placeholder="Nome do banco"
                  className="bg-slate-900 border-slate-700 text-white"
                />
              </div>
              <div>
                <Label className="text-white">Tipo de Conta *</Label>
                <Select 
                  value={dadosBancarios.tipo_conta} 
                  onValueChange={(v) => setDadosBancarios(prev => ({ ...prev, tipo_conta: v }))}
                >
                  <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="corrente">Corrente</SelectItem>
                    <SelectItem value="poupanca">Poupança</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white">Agência *</Label>
                <Input
                  value={dadosBancarios.agencia}
                  onChange={(e) => setDadosBancarios(prev => ({ ...prev, agencia: e.target.value }))}
                  placeholder="0000"
                  className="bg-slate-900 border-slate-700 text-white"
                />
              </div>
              <div>
                <Label className="text-white">Conta *</Label>
                <Input
                  value={dadosBancarios.conta}
                  onChange={(e) => setDadosBancarios(prev => ({ ...prev, conta: e.target.value }))}
                  placeholder="00000-0"
                  className="bg-slate-900 border-slate-700 text-white"
                />
              </div>
            </div>
            <div>
              <Label className="text-white">Nome do Titular *</Label>
              <Input
                value={dadosBancarios.titular}
                onChange={(e) => setDadosBancarios(prev => ({ ...prev, titular: e.target.value }))}
                placeholder="Nome completo"
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
            <div>
              <Label className="text-white">CPF do Titular *</Label>
              <Input
                value={dadosBancarios.cpf_cnpj}
                onChange={(e) => setDadosBancarios(prev => ({ ...prev, cpf_cnpj: e.target.value }))}
                placeholder="000.000.000-00"
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
            <div className="border-t border-slate-700 pt-4">
              <Label className="text-indigo-400">Chave PIX (preferencial)</Label>
              <div className="grid grid-cols-2 gap-4 mt-2">
                <div>
                  <Label className="text-sm text-slate-400">Tipo</Label>
                  <Select 
                    value={dadosBancarios.pix_tipo} 
                    onValueChange={(v) => setDadosBancarios(prev => ({ ...prev, pix_tipo: v }))}
                  >
                    <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cpf">CPF</SelectItem>
                      <SelectItem value="email">E-mail</SelectItem>
                      <SelectItem value="telefone">Telefone</SelectItem>
                      <SelectItem value="aleatoria">Chave Aleatória</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm text-slate-400">Chave</Label>
                  <Input
                    value={dadosBancarios.pix_chave}
                    onChange={(e) => setDadosBancarios(prev => ({ ...prev, pix_chave: e.target.value }))}
                    placeholder="Sua chave PIX"
                    className="bg-slate-900 border-slate-700 text-white"
                  />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDadosBancarios(false)} className="border-slate-600 text-white">
              Cancelar
            </Button>
            <Button onClick={handleSalvarDadosBancarios} disabled={actionLoading} className="bg-indigo-600 hover:bg-indigo-700">
              {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
              Salvar Dados
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DashboardRepresentanteNovo;

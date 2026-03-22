import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Users, DollarSign, Link2, Copy, Building, TrendingUp, 
  Clock, CheckCircle, Wallet, Plus, RefreshCw, Loader2, 
  CreditCard, Phone, User, Bell, ArrowRight, LogOut,
  Mail, Send, MessageSquare, Share2, QrCode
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

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ESTADOS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
  'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
  'SP', 'SE', 'TO'
];

function DashboardEmpresaParceira() {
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
  const [showCompartilhar, setShowCompartilhar] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Form state - Indicação de Empresa
  const [novaIndicacao, setNovaIndicacao] = useState({
    empresa_nome: '',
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
    if (!user || user.role !== 'empresa_parceira') {
      toast.error('Acesso não autorizado');
      navigate('/login');
      return;
    }
    fetchDashboard();
    fetchNotificacoes();
    
    const interval = setInterval(fetchNotificacoes, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/representantes-empresas/dashboard/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDashboardData(res.data);
      
      if (res.data.dados_bancarios) {
        setDadosBancarios(res.data.dados_bancarios);
      }
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
      // Tentar buscar dados do parceiro
      try {
        const parceiro = await axios.get(`${API}/parceiros/meu-perfil`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setDashboardData({
          representante: {
            id: user.id,
            nome: parceiro.data.razao_social,
            email: parceiro.data.email,
            codigo_referencia: parceiro.data.codigo_referencia,
            link_indicacao: `/parceiros?ref=${parceiro.data.codigo_referencia}`
          },
          stats: {
            total_indicacoes: 0,
            empresas_pendentes: 0,
            empresas_ativas: 0,
            comissao_a_receber: 0,
            comissao_confirmada: 0,
            total_recebido: 0
          },
          empresas_pendentes: [],
          empresas_ativas: [],
          dados_bancarios: parceiro.data.dados_bancarios || {},
          config: {
            valor_por_funcionario: 39.70,
            percentual_comissao: 25
          }
        });
      } catch (err) {
        toast.error('Erro ao carregar dados');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchNotificacoes = async () => {
    try {
      const res = await axios.get(`${API}/representantes-empresas/notificacoes/${user?.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotificacoes(res.data.notificacoes || []);
      setNotificacoesNaoLidas(res.data.nao_lidas || 0);
    } catch (error) {
      console.error('Erro ao carregar notificações:', error);
    }
  };

  const handleCriarIndicacao = async () => {
    if (!novaIndicacao.empresa_nome || !novaIndicacao.contato_nome || !novaIndicacao.contato_email) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }
    
    setActionLoading(true);
    try {
      await axios.post(`${API}/representantes-empresas/indicar-empresa/${user.id}`, novaIndicacao, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Indicação criada com sucesso!');
      setShowNovaIndicacao(false);
      setNovaIndicacao({
        empresa_nome: '',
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
        errorMsg = detail.map(e => e.msg || e.message || String(e)).join(', ');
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
      await axios.put(`${API}/representantes-empresas/dados-bancarios/${user.id}`, dadosBancarios, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Dados bancários salvos com sucesso!');
      setShowDadosBancarios(false);
      fetchDashboard();
    } catch (error) {
      console.error('Erro ao salvar dados bancários:', error);
      toast.error('Erro ao salvar dados bancários');
    } finally {
      setActionLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Link copiado!');
  };

  const formatPhone = (value) => {
    return value
      .replace(/\D/g, '')
      .replace(/^(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2')
      .substring(0, 15);
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      enviado: { label: 'Enviado', className: 'bg-blue-500/20 text-blue-400 border-blue-500/50' },
      cadastrado: { label: 'Cadastrado', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50' },
      em_teste: { label: 'Em Teste', className: 'bg-purple-500/20 text-purple-400 border-purple-500/50' },
      ativo: { label: 'Ativo', className: 'bg-green-500/20 text-green-400 border-green-500/50' },
      expirado: { label: 'Expirado', className: 'bg-slate-500/20 text-slate-400 border-slate-500/50' },
      cancelado: { label: 'Cancelado', className: 'bg-red-500/20 text-red-400 border-red-500/50' }
    };
    const config = statusConfig[status] || statusConfig.enviado;
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  // Mensagem de compartilhamento
  const getMensagemCompartilhamento = () => {
    const nome = dashboardData?.representante?.nome || 'Nossa empresa';
    return `${nome}, representante oficial da CONSULTA MÉDICO & GROUP COMPLIANCE NR-1, está com vagas limitadas para empresas parceiras!\n\nDescubra sua renda recorrente mensal:\n${linkCompleto}\n\n✅ Comissão de 25% recorrente\n✅ 8 IAs de última geração\n✅ Telemedicina incluída\n\nSaiba Mais!`;
  };

  const shareWhatsApp = () => {
    const msg = encodeURIComponent(getMensagemCompartilhamento());
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  const shareEmail = () => {
    const subject = encodeURIComponent('Oportunidade: Seja Parceiro NR-1 SOCIAL');
    const body = encodeURIComponent(getMensagemCompartilhamento());
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-500 mx-auto mb-4" />
          <p className="text-white">Carregando dashboard...</p>
        </div>
      </div>
    );
  }

  const { representante, stats, empresas_pendentes, empresas_ativas, config } = dashboardData || {};
  const linkCompleto = `${window.location.origin}${representante?.link_indicacao || '/parceiros'}`;

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="dashboard-empresa-parceira">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Building className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">{representante?.nome || user?.name}</h1>
              <p className="text-sm text-slate-400">Painel da Empresa Parceira</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Notificações */}
            <Popover open={showNotificacoes} onOpenChange={setShowNotificacoes}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative text-white">
                  <Bell className="h-5 w-5" />
                  {notificacoesNaoLidas > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {notificacoesNaoLidas}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 bg-slate-800 border-slate-700 p-0">
                <div className="p-4 border-b border-slate-700">
                  <h4 className="font-semibold text-white">Notificações</h4>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notificacoes.length > 0 ? (
                    notificacoes.slice(0, 10).map((notif) => (
                      <div key={notif.id} className={`p-4 border-b border-slate-700 ${!notif.lida ? 'bg-slate-700/50' : ''}`}>
                        <p className="font-medium text-sm text-white">{notif.titulo}</p>
                        <p className="text-xs text-slate-400 mt-1">{notif.mensagem}</p>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-slate-400">
                      <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">Nenhuma notificação</p>
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>
            
            <Button variant="ghost" size="sm" onClick={fetchDashboard} className="text-white">
              <RefreshCw className="h-4 w-4" />
            </Button>
            
            <Button onClick={logout} variant="ghost" size="sm" className="text-slate-400 hover:text-white">
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Empresas Indicadas</p>
                  <p className="text-3xl font-bold text-white">{stats?.total_indicacoes || 0}</p>
                </div>
                <div className="bg-blue-500/20 p-3 rounded-lg">
                  <Building className="h-6 w-6 text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">Empresas Ativas</p>
                  <p className="text-3xl font-bold text-green-400">{stats?.empresas_ativas || 0}</p>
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
                  <p className="text-sm text-slate-400">A Receber</p>
                  <p className="text-3xl font-bold text-yellow-400">{formatCurrency(stats?.comissao_a_receber || 0)}</p>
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
                  <p className="text-sm text-slate-400">Confirmado</p>
                  <p className="text-3xl font-bold text-indigo-400">{formatCurrency(stats?.comissao_confirmada || 0)}</p>
                </div>
                <div className="bg-indigo-500/20 p-3 rounded-lg">
                  <DollarSign className="h-6 w-6 text-indigo-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Link de Indicação com Compartilhamento */}
        <Card className="bg-gradient-to-r from-indigo-900/50 to-purple-900/50 border-indigo-500/30 mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Link2 className="h-5 w-5 text-indigo-400" />
                  <h3 className="text-lg font-semibold text-white">Seu Link de Indicação</h3>
                </div>
                <p className="text-sm text-slate-300 mb-4">
                  Compartilhe este link com empresas. Quando elas se cadastrarem e ativarem, você ganha {config?.percentual_comissao || 25}% de comissão recorrente!
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
                <Input
                  value={linkCompleto}
                  readOnly
                  className="bg-slate-900/50 border-slate-600 text-white text-sm flex-1 lg:w-80"
                />
                <div className="flex gap-2">
                  <Button onClick={() => copyToClipboard(linkCompleto)} className="bg-indigo-600 hover:bg-indigo-700">
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button onClick={() => setShowCompartilhar(true)} variant="outline" className="border-indigo-500 text-indigo-400 hover:bg-indigo-500/10">
                    <Share2 className="h-4 w-4 mr-2" />
                    Compartilhar
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Explicação da Comissão */}
        <Card className="bg-slate-800 border-slate-700 mb-8">
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold text-white mb-4">Como funciona sua comissão?</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="flex gap-4">
                <div className="bg-indigo-500/20 p-3 rounded-lg h-fit">
                  <Building className="h-6 w-6 text-indigo-400" />
                </div>
                <div>
                  <p className="font-semibold text-indigo-400">Indicação de Empresas</p>
                  <p className="text-sm text-slate-300 mt-1">
                    Você ganha <span className="text-green-400 font-bold">{config?.percentual_comissao || 25}%</span> sobre o valor que cada empresa indicada paga mensalmente.
                  </p>
                  <p className="text-xs text-slate-400 mt-2">
                    Valor base: R$ {config?.valor_por_funcionario || 39.70} por funcionário/mês
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="bg-green-500/20 p-3 rounded-lg h-fit">
                  <TrendingUp className="h-6 w-6 text-green-400" />
                </div>
                <div>
                  <p className="font-semibold text-green-400">Comissão Recorrente</p>
                  <p className="text-sm text-slate-300 mt-1">
                    A comissão é paga <span className="text-green-400 font-bold">todo mês</span> enquanto a empresa permanecer ativa na plataforma.
                  </p>
                  <p className="text-xs text-slate-400 mt-2">
                    Pagamento via PIX todo dia 10
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-800 border-slate-700">
            <TabsTrigger value="overview" className="data-[state=active]:bg-indigo-600 text-white">Visão Geral</TabsTrigger>
            <TabsTrigger value="pendentes" className="data-[state=active]:bg-indigo-600 text-white">Pendentes ({stats?.empresas_pendentes || 0})</TabsTrigger>
            <TabsTrigger value="ativas" className="data-[state=active]:bg-indigo-600 text-white">Ativas ({stats?.empresas_ativas || 0})</TabsTrigger>
            <TabsTrigger value="comissoes" className="data-[state=active]:bg-indigo-600 text-white">Comissões</TabsTrigger>
          </TabsList>

          {/* Tab: Visão Geral */}
          <TabsContent value="overview">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Empresas Pendentes */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Empresas Indicadas</CardTitle>
                    <CardDescription className="text-slate-400">Aguardando cadastro ou ativação</CardDescription>
                  </div>
                  <Button onClick={() => setShowNovaIndicacao(true)} className="bg-indigo-600 hover:bg-indigo-700">
                    <Plus className="h-4 w-4 mr-2" />
                    Nova
                  </Button>
                </CardHeader>
                <CardContent>
                  {empresas_pendentes && empresas_pendentes.length > 0 ? (
                    <div className="space-y-3">
                      {empresas_pendentes.slice(0, 5).map((empresa) => (
                        <div key={empresa.id} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                          <div>
                            <p className="font-medium text-white">{empresa.empresa_nome}</p>
                            <p className="text-sm text-slate-400">{empresa.contato_nome}</p>
                          </div>
                          {getStatusBadge(empresa.status)}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-400">
                      <Building className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p className="text-white">Nenhuma indicação ainda</p>
                      <p className="text-sm">Clique em "Nova" para indicar uma empresa</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Resumo de Comissões */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-white">Resumo de Comissões</CardTitle>
                    <CardDescription className="text-slate-400">Pagamento via PIX todo dia 10</CardDescription>
                  </div>
                  <Button onClick={() => setShowDadosBancarios(true)} variant="outline" className="border-slate-600 text-white">
                    <CreditCard className="h-4 w-4 mr-2" />
                    PIX
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-slate-900/50 rounded-lg">
                    <p className="text-sm text-slate-400">A Receber (pendente confirmação)</p>
                    <p className="text-2xl font-bold text-yellow-400">{formatCurrency(stats?.comissao_a_receber || 0)}</p>
                  </div>
                  <div className="p-4 bg-slate-900/50 rounded-lg">
                    <p className="text-sm text-slate-400">Confirmado (será pago)</p>
                    <p className="text-2xl font-bold text-green-400">{formatCurrency(stats?.comissao_confirmada || 0)}</p>
                  </div>
                  <div className="p-4 bg-slate-900/50 rounded-lg">
                    <p className="text-sm text-slate-400">Total Já Recebido</p>
                    <p className="text-2xl font-bold text-indigo-400">{formatCurrency(stats?.total_recebido || 0)}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tab: Pendentes */}
          <TabsContent value="pendentes">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-white">Empresas Pendentes</CardTitle>
                  <CardDescription className="text-slate-400">Empresas indicadas aguardando cadastro ou ativação</CardDescription>
                </div>
                <Button onClick={() => setShowNovaIndicacao(true)} className="bg-indigo-600 hover:bg-indigo-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Indicação
                </Button>
              </CardHeader>
              <CardContent>
                {empresas_pendentes && empresas_pendentes.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-700">
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Empresa</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Contato</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Cidade</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Status</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Data</th>
                        </tr>
                      </thead>
                      <tbody>
                        {empresas_pendentes.map((empresa) => (
                          <tr key={empresa.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                            <td className="py-3 px-4">
                              <p className="font-medium text-white">{empresa.empresa_nome}</p>
                            </td>
                            <td className="py-3 px-4">
                              <p className="text-white">{empresa.contato_nome}</p>
                              <p className="text-sm text-slate-400">{empresa.contato_email}</p>
                            </td>
                            <td className="py-3 px-4 text-slate-300">
                              {empresa.cidade}{empresa.estado ? ` - ${empresa.estado}` : ''}
                            </td>
                            <td className="py-3 px-4">{getStatusBadge(empresa.status)}</td>
                            <td className="py-3 px-4 text-slate-400">
                              {new Date(empresa.created_at).toLocaleDateString('pt-BR')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    <Building className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg text-white mb-2">Nenhuma indicação pendente</p>
                    <p className="text-sm mb-6">Comece indicando empresas para ganhar comissões</p>
                    <Button onClick={() => setShowNovaIndicacao(true)} className="bg-indigo-600 hover:bg-indigo-700">
                      <Plus className="h-4 w-4 mr-2" />
                      Criar Primeira Indicação
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Ativas */}
          <TabsContent value="ativas">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Empresas Ativas</CardTitle>
                <CardDescription className="text-slate-400">Empresas gerando comissão mensal para você</CardDescription>
              </CardHeader>
              <CardContent>
                {empresas_ativas && empresas_ativas.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-700">
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Empresa</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Funcionários</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Valor Mensal</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Sua Comissão</th>
                          <th className="text-left py-3 px-4 text-slate-400 font-medium">Status Pgto</th>
                        </tr>
                      </thead>
                      <tbody>
                        {empresas_ativas.map((empresa) => (
                          <tr key={empresa.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                            <td className="py-3 px-4">
                              <p className="font-medium text-white">{empresa.empresa_nome}</p>
                              <p className="text-sm text-slate-400">Ativa desde: {empresa.data_ativacao ? new Date(empresa.data_ativacao).toLocaleDateString('pt-BR') : '-'}</p>
                            </td>
                            <td className="py-3 px-4 text-white">{empresa.num_funcionarios || 0}</td>
                            <td className="py-3 px-4 text-white">{formatCurrency(empresa.valor_mensal || 0)}</td>
                            <td className="py-3 px-4 text-green-400 font-bold">{formatCurrency(empresa.comissao_mensal || 0)}</td>
                            <td className="py-3 px-4">
                              {empresa.pagamento_confirmado ? (
                                <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Confirmado
                                </Badge>
                              ) : (
                                <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Pendente
                                </Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    <CheckCircle className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg text-white mb-2">Nenhuma empresa ativa ainda</p>
                    <p className="text-sm">Quando suas indicações se tornarem clientes, aparecerão aqui</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Comissões */}
          <TabsContent value="comissoes">
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-400">A Receber</p>
                      <p className="text-2xl font-bold text-yellow-400">{formatCurrency(stats?.comissao_a_receber || 0)}</p>
                      <p className="text-xs text-slate-500 mt-1">Aguardando confirmação</p>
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
                      <p className="text-sm text-slate-400">Confirmado</p>
                      <p className="text-2xl font-bold text-green-400">{formatCurrency(stats?.comissao_confirmada || 0)}</p>
                      <p className="text-xs text-slate-500 mt-1">Será pago dia 10</p>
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
                      <p className="text-sm text-slate-400">Total Recebido</p>
                      <p className="text-2xl font-bold text-indigo-400">{formatCurrency(stats?.total_recebido || 0)}</p>
                      <p className="text-xs text-slate-500 mt-1">Desde o início</p>
                    </div>
                    <div className="bg-indigo-500/20 p-3 rounded-lg">
                      <Wallet className="h-6 w-6 text-indigo-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-white">Dados para Recebimento</CardTitle>
                  <CardDescription className="text-slate-400">Configure sua conta para receber as comissões</CardDescription>
                </div>
                <Button onClick={() => setShowDadosBancarios(true)} variant="outline" className="border-slate-600 text-white">
                  <CreditCard className="h-4 w-4 mr-2" />
                  {dashboardData?.dados_bancarios?.banco ? 'Editar' : 'Configurar'}
                </Button>
              </CardHeader>
              <CardContent>
                {dashboardData?.dados_bancarios?.banco ? (
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-900/50 rounded-lg">
                      <p className="text-sm text-slate-400">Banco</p>
                      <p className="text-white font-medium">{dashboardData.dados_bancarios.banco}</p>
                    </div>
                    <div className="p-4 bg-slate-900/50 rounded-lg">
                      <p className="text-sm text-slate-400">Agência / Conta</p>
                      <p className="text-white font-medium">{dashboardData.dados_bancarios.agencia} / {dashboardData.dados_bancarios.conta}</p>
                    </div>
                    <div className="p-4 bg-slate-900/50 rounded-lg">
                      <p className="text-sm text-slate-400">Titular</p>
                      <p className="text-white font-medium">{dashboardData.dados_bancarios.titular}</p>
                    </div>
                    {dashboardData.dados_bancarios.pix_chave && (
                      <div className="p-4 bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-400">Chave PIX</p>
                        <p className="text-white font-medium">{dashboardData.dados_bancarios.pix_chave}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-400">
                    <CreditCard className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="text-white">Nenhum dado bancário cadastrado</p>
                    <p className="text-sm mb-4">Configure para receber suas comissões</p>
                    <Button onClick={() => setShowDadosBancarios(true)} className="bg-indigo-600 hover:bg-indigo-700">
                      Configurar Dados Bancários
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Modal: Compartilhar */}
      <Dialog open={showCompartilhar} onOpenChange={setShowCompartilhar}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Share2 className="h-5 w-5 text-indigo-400" />
              Compartilhar Link de Indicação
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Envie essa mensagem para potenciais clientes
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-4 bg-slate-900 rounded-lg">
              <p className="text-white text-sm whitespace-pre-line">{getMensagemCompartilhamento()}</p>
            </div>
            
            <div className="flex gap-2">
              <Button onClick={shareWhatsApp} className="flex-1 bg-green-600 hover:bg-green-700">
                <MessageSquare className="h-4 w-4 mr-2" />
                WhatsApp
              </Button>
              <Button onClick={shareEmail} variant="outline" className="flex-1 border-slate-600 text-white">
                <Mail className="h-4 w-4 mr-2" />
                Email
              </Button>
              <Button onClick={() => copyToClipboard(getMensagemCompartilhamento())} variant="outline" className="border-slate-600 text-white">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal: Nova Indicação */}
      <Dialog open={showNovaIndicacao} onOpenChange={setShowNovaIndicacao}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Building className="h-5 w-5 text-indigo-400" />
              Nova Indicação de Empresa
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Indique uma empresa para usar a plataforma NR-1 SOCIAL.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-white">Nome da Empresa *</Label>
              <Input
                value={novaIndicacao.empresa_nome}
                onChange={(e) => setNovaIndicacao(prev => ({ ...prev, empresa_nome: e.target.value }))}
                placeholder="Razão social ou nome fantasia"
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white">Cidade</Label>
                <Input
                  value={novaIndicacao.cidade}
                  onChange={(e) => setNovaIndicacao(prev => ({ ...prev, cidade: e.target.value }))}
                  placeholder="Cidade"
                  className="bg-slate-900 border-slate-700 text-white"
                />
              </div>
              <div>
                <Label className="text-white">Estado</Label>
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
            <DialogTitle className="text-white flex items-center gap-2">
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
              <Label className="text-white">CPF/CNPJ do Titular</Label>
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
                      <SelectItem value="cnpj">CNPJ</SelectItem>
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

export default DashboardEmpresaParceira;

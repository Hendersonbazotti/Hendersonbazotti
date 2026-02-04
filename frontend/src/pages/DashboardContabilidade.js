import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Building2, DollarSign, Plus, LogOut, Users, Wallet, 
  CheckCircle2, AlertTriangle, XCircle, Clock, Copy, CreditCard,
  Banknote, PiggyBank, TrendingUp, Link as LinkIcon, Share2,
  Calculator, Target, Award, Eye, FolderOpen, FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import NotificationBell from '@/components/NotificationBell';
import ContractModal, { ContractPendingBanner } from '@/components/ContractModal';
import KitSection from '@/components/KitSection';
import { PendingAddendumBanner } from '@/components/AddendumSection';
import SimuladorGanhos from '@/components/SimuladorGanhos';
import LedgerComissoes from '@/components/LedgerComissoes';
import { TutorialButton } from '@/components/Tutorial';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DashboardContabilidade() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [panelData, setPanelData] = useState(null);
  const [payoutRequests, setPayoutRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBankModal, setShowBankModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSimulatorModal, setShowSimulatorModal] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);
  const [contractSigned, setContractSigned] = useState(true);
  const [bankData, setBankData] = useState({
    bank_name: '',
    agency: '',
    account: '',
    account_type: 'corrente',
    pix_key: '',
    pix_type: 'cpf'
  });
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawTerms, setWithdrawTerms] = useState(false);
  const [newEmpresa, setNewEmpresa] = useState({
    name: '',
    cnpj: '',
    city: '',
    state: '',
    employees_count: '1-30'
  });
  
  // Simulator state
  const [simEmpresas, setSimEmpresas] = useState(20);
  const [simTicketMedio, setSimTicketMedio] = useState(299);
  const [simTelemedicina, setSimTelemedicina] = useState(5);
  const [simVidasTele, setSimVidasTele] = useState(50);

  useEffect(() => {
    fetchData();
    checkContractStatus();
  }, []);

  const checkContractStatus = async () => {
    try {
      const response = await axios.get(`${API}/contracts/status/me`);
      setContractSigned(response.data.contract_signed);
      // Se contrato não assinado, mostra modal automaticamente após 2 segundos
      if (response.data.contract_required && !response.data.contract_signed) {
        setTimeout(() => setShowContractModal(true), 2000);
      }
    } catch (error) {
      console.error('Error checking contract status:', error);
    }
  };

  const fetchData = async () => {
    try {
      const [panelRes, payoutsRes, bankRes] = await Promise.all([
        axios.get(`${API}/commissions/panel/contabilidade`),
        axios.get(`${API}/payouts/my-requests`),
        axios.get(`${API}/users/bank-data`)
      ]);
      setPanelData(panelRes.data);
      setPayoutRequests(payoutsRes.data);
      if (bankRes.data.bank_data) {
        setBankData(bankRes.data.bank_data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleContractSigned = () => {
    setContractSigned(true);
    toast.success('Contrato assinado! Acesso completo liberado.');
  };

  const handleSaveBankData = async () => {
    try {
      await axios.put(`${API}/users/bank-data`, bankData);
      toast.success('Dados bancários salvos!');
      setShowBankModal(false);
      fetchData();
    } catch (error) {
      console.error('Error saving bank data:', error);
      toast.error('Erro ao salvar dados bancários');
    }
  };

  const handleWithdraw = async () => {
    if (!withdrawTerms) {
      toast.error('Você precisa aceitar os termos');
      return;
    }
    
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Valor inválido');
      return;
    }
    
    if (amount > panelData.commissions.total_available) {
      toast.error('Saldo insuficiente');
      return;
    }
    
    try {
      await axios.post(`${API}/payouts/request`, {
        amount_requested: amount,
        bank_data: bankData
      });
      toast.success('Solicitação de resgate enviada!');
      setShowWithdrawModal(false);
      setWithdrawAmount('');
      setWithdrawTerms(false);
      fetchData();
    } catch (error) {
      console.error('Error requesting payout:', error);
      toast.error(error.response?.data?.detail || 'Erro ao solicitar resgate');
    }
  };

  const handleAddEmpresa = async (e) => {
    e.preventDefault();
    try {
      const empresaData = {
        ...newEmpresa,
        cont_id: panelData?.contabilidade?.id
      };
      
      await axios.post(`${API}/empresas`, empresaData);
      toast.success('Empresa cadastrada com sucesso!');
      setShowAddModal(false);
      setNewEmpresa({ name: '', cnpj: '', city: '', state: '', employees_count: '1-30' });
      fetchData();
    } catch (error) {
      console.error('Error adding empresa:', error);
      toast.error(error.response?.data?.detail || 'Erro ao cadastrar empresa');
    }
  };

  const copyIndicatorLink = () => {
    const link = `${window.location.origin}${panelData?.indicator_link}`;
    navigator.clipboard.writeText(link);
    toast.success('Link de indicação copiado!');
  };

  const getStatusBadge = (status) => {
    const badges = {
      active: { text: 'Ativa', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
      overdue: { text: 'Inadimplente', color: 'bg-yellow-100 text-yellow-700', icon: AlertTriangle },
      blocked: { text: 'Bloqueada', color: 'bg-red-100 text-red-700', icon: XCircle },
      pending: { text: 'Pendente', color: 'bg-blue-100 text-blue-700', icon: Clock },
      no_subscription: { text: 'Sem assinatura', color: 'bg-slate-100 text-slate-600', icon: Clock }
    };
    return badges[status] || badges.pending;
  };

  // TAREFA 5: Função para exibir status de ownership
  const getOwnershipBadge = (status, daysRemaining) => {
    if (status === 'converted') {
      return { text: 'Convertido ✓', color: 'bg-blue-100 text-blue-700' };
    } else if (status === 'active') {
      if (daysRemaining <= 7) {
        return { text: `${daysRemaining}d restantes`, color: 'bg-orange-100 text-orange-700' };
      }
      return { text: `${daysRemaining}d restantes`, color: 'bg-green-100 text-green-700' };
    } else if (status === 'expired') {
      return { text: 'Expirado', color: 'bg-red-100 text-red-700' };
    }
    return { text: 'Pendente', color: 'bg-gray-100 text-gray-600' };
  };

  // Cálculo do simulador - REGRAS OFICIAIS (20%)
  const calcSimulator = () => {
    const receitaNR1 = simEmpresas * simTicketMedio;
    const comissaoNR1 = receitaNR1 * 0.20; // 20% para contabilidade (REGRA OFICIAL)
    const comissaoTele = simTelemedicina * simVidasTele * 24.50 * 0.10; // 10% de R$24,50/vida (adicional)
    const comissaoMensal = comissaoNR1 + comissaoTele;
    const comissaoAnual = comissaoMensal * 12;
    return { receitaNR1, comissaoNR1, comissaoTele, comissaoMensal, comissaoAnual };
  };

  const simResult = calcSimulator();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="contabilidade-dashboard">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-xl font-bold">CONTABILIDADE NR-1</h1>
            <div className="flex items-center gap-2">
              <TutorialButton dashboardType="contabilidade" variant="icon" />
              <NotificationBell />
            </div>
          </div>
          <nav className="space-y-2">
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">Dashboard</a>
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded">Home Pública</Link>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
            <p className="text-xs text-slate-400">{user?.email}</p>
          </div>
          <Button onClick={logout} variant="outline" className="w-full text-white border-slate-700 hover:bg-slate-800">
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-semibold text-slate-900">
            Olá, {panelData?.contabilidade?.name?.split(' ')[0]}!
          </h2>
          <p className="text-slate-600">Painel de Comissões - Contabilidade Parceira</p>
        </div>

        {/* Cards de Resumo */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-full">
                <Wallet className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Disponível para Resgate</p>
                <p className="text-2xl font-bold text-green-600">
                  R$ {panelData?.commissions?.total_available?.toFixed(2) || '0,00'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-full">
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Comissão do Mês</p>
                <p className="text-2xl font-bold text-slate-900">
                  R$ {panelData?.commissions?.month_total?.toFixed(2) || '0,00'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-full">
                <Building2 className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Empresas Ativas</p>
                <p className="text-2xl font-bold text-slate-900">
                  {panelData?.status_counts?.active || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="bg-yellow-100 p-3 rounded-full">
                <PiggyBank className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Recebido</p>
                <p className="text-2xl font-bold text-slate-900">
                  R$ {panelData?.commissions?.total_paid?.toFixed(2) || '0,00'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Link de Indicação */}
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-xl text-white mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
                <Share2 className="h-5 w-5" />
                Seu Link de Indicação
              </h3>
              <p className="text-purple-100 text-sm mb-3">
                Compartilhe este link com seus clientes. Você receberá 20% de comissão recorrente!
              </p>
              <code className="bg-white/20 px-3 py-1 rounded text-sm" data-testid="indicator-link">
                {window.location.origin}{panelData?.indicator_link}
              </code>
            </div>
            <Button 
              onClick={copyIndicatorLink}
              className="bg-white text-purple-600 hover:bg-purple-50"
              data-testid="copy-link-btn"
            >
              <Copy className="h-4 w-4 mr-2" />
              Copiar Link
            </Button>
          </div>
        </div>

        {/* Ações Rápidas */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-xl text-white">
            <h3 className="text-lg font-semibold mb-2">Resgatar Comissão</h3>
            <p className="text-green-100 mb-4 text-sm">
              Saldo: R$ {panelData?.commissions?.total_available?.toFixed(2) || '0,00'}
            </p>
            <Button 
              onClick={() => setShowWithdrawModal(true)}
              className="bg-white text-green-600 hover:bg-green-50"
              disabled={!panelData?.commissions?.total_available || panelData.commissions.total_available <= 0}
              data-testid="withdraw-btn"
            >
              <Banknote className="h-4 w-4 mr-2" />
              Solicitar Resgate
            </Button>
          </div>

          <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-xl text-white">
            <h3 className="text-lg font-semibold mb-2">Dados Bancários</h3>
            <p className="text-blue-100 mb-4 text-sm">
              {bankData.bank_name ? `${bankData.bank_name} - Ag: ${bankData.agency}` : 'Configure para receber'}
            </p>
            <Button 
              onClick={() => setShowBankModal(true)}
              className="bg-white text-blue-600 hover:bg-blue-50"
              data-testid="bank-data-btn"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              {bankData.bank_name ? 'Atualizar' : 'Cadastrar'}
            </Button>
          </div>

          <div className="bg-gradient-to-r from-slate-700 to-slate-800 p-6 rounded-xl text-white">
            <h3 className="text-lg font-semibold mb-2">Nova Empresa</h3>
            <p className="text-slate-300 mb-4 text-sm">
              Cadastre empresas manualmente
            </p>
            <Button 
              onClick={() => setShowAddModal(true)}
              className="bg-white text-slate-700 hover:bg-slate-100"
              data-testid="add-empresa-btn"
            >
              <Plus className="h-4 w-4 mr-2" />
              Cadastrar
            </Button>
          </div>

          <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-6 rounded-xl text-white">
            <h3 className="text-lg font-semibold mb-2">Simulador de Ganhos</h3>
            <p className="text-orange-100 mb-4 text-sm">
              Calcule seu potencial de comissão
            </p>
            <Button 
              onClick={() => setShowSimulatorModal(true)}
              className="bg-white text-orange-600 hover:bg-orange-50"
              data-testid="simulator-btn"
            >
              <Calculator className="h-4 w-4 mr-2" />
              Simular Ganhos
            </Button>
          </div>
        </div>

        {/* Info Box - Comissões */}
        <div className="bg-green-50 border border-green-200 rounded-xl p-6 mb-8">
          <h3 className="text-lg font-semibold text-green-800 mb-3 flex items-center gap-2">
            <Award className="h-5 w-5" />
            Suas Comissões
          </h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-lg">
              <p className="text-sm text-green-700">
                <strong>NR-1 (20% recorrente):</strong> A cada pagamento de uma empresa indicada, 
                você recebe 20% do valor do plano automaticamente.
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg">
              <p className="text-sm text-green-700">
                <strong>Telemedicina (10% por vida):</strong> Se a empresa contratar telemedicina, 
                você recebe 10% por vida ativa/mês.
              </p>
            </div>
          </div>
        </div>

        {/* Banner de Contrato Pendente */}
        {!contractSigned && (
          <ContractPendingBanner onSignClick={() => setShowContractModal(true)} />
        )}

        {/* Banner de Aditivos Pendentes */}
        {contractSigned && (
          <PendingAddendumBanner onSignComplete={() => {}} />
        )}

        {/* Tabs */}
        <Tabs defaultValue="empresas" className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <TabsList className="w-full grid grid-cols-6 bg-slate-100 p-1 rounded-t-xl">
            <TabsTrigger value="empresas">Empresas</TabsTrigger>
            <TabsTrigger value="simulador" data-testid="tab-simulador">
              <Calculator className="h-4 w-4 mr-1" />
              Simulador
            </TabsTrigger>
            <TabsTrigger value="comissoes" data-testid="tab-comissoes">
              <Wallet className="h-4 w-4 mr-1" />
              Comissões
            </TabsTrigger>
            <TabsTrigger value="kit">
              <FolderOpen className="h-4 w-4 mr-1" />
              Kit
            </TabsTrigger>
            <TabsTrigger value="historico">Histórico</TabsTrigger>
            <TabsTrigger value="resgates">Resgates</TabsTrigger>
          </TabsList>

          <TabsContent value="empresas" className="p-6">
            {/* Status Summary */}
            <div className="flex gap-4 mb-6">
              <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-sm">
                {panelData?.status_counts?.active || 0} Ativas
              </span>
              <span className="px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 text-sm">
                {panelData?.status_counts?.overdue || 0} Inadimplentes
              </span>
              <span className="px-3 py-1 rounded-full bg-red-100 text-red-700 text-sm">
                {panelData?.status_counts?.blocked || 0} Bloqueadas
              </span>
            </div>

            {/* Tabela de Empresas */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">Empresa</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">Cidade/UF</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">Plano</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">Status</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">Ownership</th>
                    <th className="text-right p-3 text-sm font-semibold text-slate-600">Sua Comissão (20%)</th>
                    <th className="text-center p-3 text-sm font-semibold text-slate-600">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {panelData?.empresas?.map((empresa, idx) => {
                    const badge = getStatusBadge(empresa.subscription_status);
                    const ownershipBadge = getOwnershipBadge(empresa.ownership_display_status, empresa.days_remaining);
                    const Icon = badge.icon;
                    return (
                      <tr key={idx} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="p-3">
                          <p className="font-medium text-slate-900">{empresa.name}</p>
                          <p className="text-xs text-slate-500">{empresa.cnpj}</p>
                        </td>
                        <td className="p-3 text-slate-600">{empresa.city}/{empresa.state}</td>
                        <td className="p-3 text-slate-600">R$ {empresa.plan_amount?.toFixed(2) || '0,00'}</td>
                        <td className="p-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${badge.color}`}>
                            <Icon className="h-3 w-3" />
                            {badge.text}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded-full text-xs ${ownershipBadge.color}`}>
                            {ownershipBadge.text}
                          </span>
                        </td>
                        <td className="p-3 text-right font-semibold text-green-600">
                          R$ {((empresa.plan_amount || 0) * 0.20).toFixed(2)}
                        </td>
                        <td className="p-3 text-center">
                          <Link to={`/empresa/${empresa.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {(!panelData?.empresas || panelData.empresas.length === 0) && (
                <div className="text-center py-8 text-slate-500">
                  Nenhuma empresa indicada ainda. Compartilhe seu link de indicação!
                </div>
              )}
            </div>
          </TabsContent>

          {/* Tab Simulador de Ganhos */}
          <TabsContent value="simulador" className="p-6">
            <SimuladorGanhos tipo="contabilidade" comissaoPadrao={30} />
          </TabsContent>

          {/* Tab Minhas Comissões (Ledger) */}
          <TabsContent value="comissoes" className="p-6">
            <LedgerComissoes onRequestWithdraw={() => setShowWithdrawModal(true)} />
          </TabsContent>

          {/* Tab Kit do Parceiro */}
          <TabsContent value="kit" className="p-6">
            <KitSection 
              kitType="contabilidade" 
              contractSigned={contractSigned}
              onNeedContract={() => setShowContractModal(true)}
            />
          </TabsContent>

          <TabsContent value="historico" className="p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Histórico por Competência</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">Competência</th>
                    <th className="text-right p-3 text-sm font-semibold text-slate-600">Empresas Ativas</th>
                    <th className="text-right p-3 text-sm font-semibold text-slate-600">Receita Gerada</th>
                    <th className="text-right p-3 text-sm font-semibold text-slate-600">Sua Comissão</th>
                  </tr>
                </thead>
                <tbody>
                  {panelData?.monthly_history?.map((month, idx) => (
                    <tr key={idx} className="border-t border-slate-100">
                      <td className="p-3 font-medium text-slate-900">{month.label}</td>
                      <td className="p-3 text-right text-slate-600">{month.empresas_ativas}</td>
                      <td className="p-3 text-right text-slate-600">R$ {month.receita.toFixed(2)}</td>
                      <td className="p-3 text-right font-semibold text-green-600">R$ {month.comissao.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="resgates" className="p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Solicitações de Resgate</h3>
            <div className="space-y-3">
              {payoutRequests.map((payout, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                  <div>
                    <p className="font-medium text-slate-900">R$ {payout.amount_requested.toFixed(2)}</p>
                    <p className="text-sm text-slate-500">
                      {new Date(payout.created_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    payout.status === 'paid' ? 'bg-green-100 text-green-700' :
                    payout.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                    payout.status === 'rejected' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {payout.status === 'paid' ? 'Pago' :
                     payout.status === 'approved' ? 'Aprovado' :
                     payout.status === 'rejected' ? 'Rejeitado' :
                     'Pendente'}
                  </span>
                </div>
              ))}
              {payoutRequests.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  Nenhuma solicitação de resgate ainda.
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal Dados Bancários */}
      <Dialog open={showBankModal} onOpenChange={setShowBankModal}>
        <DialogContent data-testid="bank-modal">
          <DialogHeader>
            <DialogTitle>Dados Bancários</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="bank_name">Banco</Label>
              <Input
                id="bank_name"
                value={bankData.bank_name}
                onChange={(e) => setBankData({...bankData, bank_name: e.target.value})}
                placeholder="Ex: Banco do Brasil"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="agency">Agência</Label>
                <Input
                  id="agency"
                  value={bankData.agency}
                  onChange={(e) => setBankData({...bankData, agency: e.target.value})}
                  placeholder="0000"
                />
              </div>
              <div>
                <Label htmlFor="account">Conta</Label>
                <Input
                  id="account"
                  value={bankData.account}
                  onChange={(e) => setBankData({...bankData, account: e.target.value})}
                  placeholder="00000-0"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="account_type">Tipo de Conta</Label>
              <select
                id="account_type"
                value={bankData.account_type}
                onChange={(e) => setBankData({...bankData, account_type: e.target.value})}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="corrente">Conta Corrente</option>
                <option value="poupanca">Conta Poupança</option>
              </select>
            </div>
            <div>
              <Label htmlFor="pix_key">Chave PIX (opcional)</Label>
              <Input
                id="pix_key"
                value={bankData.pix_key}
                onChange={(e) => setBankData({...bankData, pix_key: e.target.value})}
                placeholder="CPF, CNPJ, email ou telefone"
              />
            </div>
            <Button onClick={handleSaveBankData} className="w-full">
              Salvar Dados
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Resgate */}
      <Dialog open={showWithdrawModal} onOpenChange={setShowWithdrawModal}>
        <DialogContent data-testid="withdraw-modal">
          <DialogHeader>
            <DialogTitle>Solicitar Resgate</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm text-green-700">Saldo disponível</p>
              <p className="text-2xl font-bold text-green-600">
                R$ {panelData?.commissions?.total_available?.toFixed(2) || '0,00'}
              </p>
            </div>

            {!bankData.bank_name ? (
              <div className="bg-yellow-50 p-4 rounded-lg">
                <p className="text-yellow-800 font-medium">Cadastre seus dados bancários primeiro</p>
                <Button 
                  onClick={() => { setShowWithdrawModal(false); setShowBankModal(true); }}
                  className="mt-2"
                  variant="outline"
                >
                  Cadastrar Dados
                </Button>
              </div>
            ) : (
              <>
                <div>
                  <Label htmlFor="amount">Valor do Resgate</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="0,00"
                    max={panelData?.commissions?.total_available}
                  />
                </div>

                <div className="bg-slate-50 p-3 rounded-lg text-sm">
                  <p className="font-medium text-slate-700">Conta para depósito:</p>
                  <p className="text-slate-600">{bankData.bank_name} - Ag: {bankData.agency} - CC: {bankData.account}</p>
                  {bankData.pix_key && <p className="text-slate-600">PIX: {bankData.pix_key}</p>}
                </div>

                <div className="flex items-start gap-2">
                  <Checkbox 
                    id="terms" 
                    checked={withdrawTerms}
                    onCheckedChange={setWithdrawTerms}
                  />
                  <label htmlFor="terms" className="text-sm text-slate-600">
                    Declaro que os dados bancários estão corretos e solicito o resgate do valor informado.
                    Estou ciente de que o prazo de processamento é de até 5 dias úteis.
                  </label>
                </div>

                <Button 
                  onClick={handleWithdraw} 
                  className="w-full bg-green-600 hover:bg-green-700"
                  disabled={!withdrawTerms || !withdrawAmount}
                  data-testid="confirm-withdraw-btn"
                >
                  Confirmar Resgate
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Nova Empresa */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent data-testid="add-empresa-modal">
          <DialogHeader>
            <DialogTitle>Cadastrar Nova Empresa</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddEmpresa} className="space-y-4">
            <div>
              <Label htmlFor="name">Razão Social</Label>
              <Input
                id="name"
                value={newEmpresa.name}
                onChange={(e) => setNewEmpresa({...newEmpresa, name: e.target.value})}
                required
              />
            </div>
            <div>
              <Label htmlFor="cnpj">CNPJ</Label>
              <Input
                id="cnpj"
                value={newEmpresa.cnpj}
                onChange={(e) => setNewEmpresa({...newEmpresa, cnpj: e.target.value})}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="city">Cidade</Label>
                <Input
                  id="city"
                  value={newEmpresa.city}
                  onChange={(e) => setNewEmpresa({...newEmpresa, city: e.target.value})}
                  required
                />
              </div>
              <div>
                <Label htmlFor="state">Estado</Label>
                <Input
                  id="state"
                  value={newEmpresa.state}
                  onChange={(e) => setNewEmpresa({...newEmpresa, state: e.target.value})}
                  placeholder="SP"
                  maxLength={2}
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="employees">Nº de Colaboradores</Label>
              <select
                id="employees"
                value={newEmpresa.employees_count}
                onChange={(e) => setNewEmpresa({...newEmpresa, employees_count: e.target.value})}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="1-30">Até 30</option>
                <option value="31-150">31 a 150</option>
                <option value="151-500">151 a 500</option>
                <option value="500+">Mais de 500</option>
              </select>
            </div>
            <Button type="submit" className="w-full">
              Cadastrar Empresa
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Simulador */}
      <Dialog open={showSimulatorModal} onOpenChange={setShowSimulatorModal}>
        <DialogContent className="max-w-lg" data-testid="simulator-modal">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-orange-600" />
              Simulador de Ganhos
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <p className="text-sm text-slate-600">
              Calcule seu potencial de comissão baseado nas empresas indicadas.
            </p>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="sim-emp">Empresas Indicadas (NR-1)</Label>
                <Input
                  id="sim-emp"
                  type="number"
                  value={simEmpresas}
                  onChange={(e) => setSimEmpresas(Number(e.target.value) || 0)}
                  min={1}
                />
                <p className="text-xs text-slate-500 mt-1">Quantas empresas você planeja indicar</p>
              </div>

              <div>
                <Label htmlFor="sim-ticket">Ticket Médio (R$)</Label>
                <Input
                  id="sim-ticket"
                  type="number"
                  value={simTicketMedio}
                  onChange={(e) => setSimTicketMedio(Number(e.target.value) || 0)}
                  min={99}
                />
                <p className="text-xs text-slate-500 mt-1">Valor médio do plano NR-1</p>
              </div>

              <div className="border-t pt-4">
                <Label className="text-orange-600">Comissão Telemedicina (opcional)</Label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="sim-tele">Empresas c/ Telemedicina</Label>
                  <Input
                    id="sim-tele"
                    type="number"
                    value={simTelemedicina}
                    onChange={(e) => setSimTelemedicina(Number(e.target.value) || 0)}
                    min={0}
                  />
                </div>
                <div>
                  <Label htmlFor="sim-vidas">Vidas por Empresa</Label>
                  <Input
                    id="sim-vidas"
                    type="number"
                    value={simVidasTele}
                    onChange={(e) => setSimVidasTele(Number(e.target.value) || 0)}
                    min={0}
                  />
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-r from-green-50 to-orange-50 p-6 rounded-xl border border-green-200">
              <h4 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-green-600" />
                Projeção de Ganhos
              </h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-600">Comissão NR-1 (20%)</p>
                  <p className="text-xl font-bold text-green-600">R$ {simResult.comissaoNR1.toLocaleString('pt-BR')}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Comissão Telemedicina</p>
                  <p className="text-xl font-bold text-orange-600">R$ {simResult.comissaoTele.toLocaleString('pt-BR')}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Total Mensal</p>
                  <p className="text-2xl font-bold text-slate-900">R$ {simResult.comissaoMensal.toLocaleString('pt-BR')}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Total Anual</p>
                  <p className="text-2xl font-bold text-blue-600">R$ {simResult.comissaoAnual.toLocaleString('pt-BR')}</p>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-500 text-center">
              * Valores simulados. Comissão real depende dos pagamentos efetivados pelas empresas.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Contract Modal */}
      <ContractModal
        isOpen={showContractModal}
        onClose={() => setShowContractModal(false)}
        onSigned={handleContractSigned}
        contractType="contrato_contabilidade"
      />
    </div>
  );
}

export default DashboardContabilidade;

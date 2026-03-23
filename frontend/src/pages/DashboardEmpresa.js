import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Building2, FileText, GraduationCap, CreditCard, AlertTriangle, 
  CheckCircle2, XCircle, LogOut, Clock, ArrowRight, Lock,
  QrCode, Copy, Wallet, Users, ClipboardList, Heart, Eye, BookOpen, Brain, BarChart3, Shield, Play, TrendingUp, Bell, Rocket, Calendar, Activity, UserCheck, Handshake, Lightbulb, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TrialBanner, TrialReadOnlyNotice } from '@/components/TrialBanner';
import { GuiaColaborador } from '@/components/GuiaColaborador';
import { TutorialButton } from '@/components/Tutorial';
import NotificationBell from '@/components/NotificationBell';
import OnboardingWizard from '@/components/OnboardingWizard';
import { NR1Logo } from '@/components/NR1Logo';
import EmpresaSidebar from '@/components/EmpresaSidebar';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const VIDEO_URL = 'https://customer-assets.emergentagent.com/job_39b12a79-4dd9-4861-9178-8d8f87440b14/artifacts/ee1lsl3m_NR-1_SOCIAL__Cuidado_e_Risco.mp4';

function DashboardEmpresa() {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const [empresa, setEmpresa] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [pendingPayment, setPendingPayment] = useState(null);
  const [stats, setStats] = useState(null);
  const [showVideo, setShowVideo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showPayModal, setShowPayModal] = useState(false);
  const [trialInfo, setTrialInfo] = useState(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [pendingApprovals, setPendingApprovals] = useState(0);

  // Check if user is in trial mode
  const isTrial = user?.is_trial || false;
  const trialDaysLeft = user?.trial_days_left ?? null;
  const isTrialExpired = isTrial && trialDaysLeft !== null && trialDaysLeft <= 0;
  const isReadOnly = isTrial; // In trial mode, everything is read-only

  // Fetch pending approvals count
  useEffect(() => {
    const fetchPendingApprovals = async () => {
      const tenantId = user?.empresa_id || user?.tenant_id;
      if (!tenantId || !token) return;
      try {
        const res = await axios.get(`${API}/portal-colaborador/pendentes/${tenantId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const total = (res.data.colaboradores?.length || 0) + (res.data.familiares?.length || 0);
        setPendingApprovals(total);
      } catch (error) {
        console.log('Erro ao buscar pendentes:', error);
      }
    };
    fetchPendingApprovals();
  }, [user, token]);

  // Onboarding modal desabilitado conforme solicitação do usuário
  // O modal de configuração inicial foi removido para não aparecer em cada visita
  useEffect(() => {
    // Modal de onboarding removido - não mais necessário
  }, [user, loading]);

  useEffect(() => {
    if (user?.empresa_id || user?.tenant_id) {
      fetchData();
    }
    // Fetch trial info if in trial mode
    if (isTrial && user?.tenant_id) {
      fetchTrialInfo();
    }
  }, [user]);

  const fetchTrialInfo = async () => {
    try {
      const res = await axios.get(`${API}/self-registration/by-tenant/${user.tenant_id}`);
      setTrialInfo(res.data);
    } catch (error) {
      console.log('Trial info not found');
    }
  };

  const fetchData = async () => {
    try {
      const empresaId = user.empresa_id || user.tenant_id;
      
      // For trial users, we might not have empresa data yet
      if (!empresaId) {
        setLoading(false);
        return;
      }
      
      const headers = { Authorization: `Bearer ${token}` };
      
      const requests = [
        axios.get(`${API}/empresas/${empresaId}`, { headers }).catch(() => ({ data: null })),
        axios.get(`${API}/subscriptions/empresa/${empresaId}`, { headers }).catch(() => ({ data: null })),
        axios.get(`${API}/payments/empresa/${empresaId}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/treinamentos/stats/${empresaId}`, { headers }).catch(() => ({ data: null }))
      ];

      const [empresaRes, subRes, paymentsRes, treinoStatsRes] = await Promise.all(requests);

      setEmpresa(empresaRes.data);
      setSubscription(subRes.data);
      setStats(treinoStatsRes.data);
      
      // Buscar pagamento pendente mais recente
      if (Array.isArray(paymentsRes.data)) {
        const pending = paymentsRes.data.find(p => p.status === 'pending' || p.status === 'overdue');
        setPendingPayment(pending);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyPixCode = () => {
    // PIX copia e cola simulado
    const pixCode = `00020126580014br.gov.bcb.pix0136${user?.empresa_id}5204000053039865406${pendingPayment?.amount || 299}5802BR5925NR1 SOCIAL6009SAO PAULO62070503***63041D14`;
    navigator.clipboard.writeText(pixCode);
    toast.success('Código PIX copiado!');
  };

  const getStatusInfo = () => {
    // Check trial status first
    if (isTrial) {
      if (isTrialExpired) {
        return { 
          status: 'trial_expired', 
          label: 'TRIAL EXPIRADO', 
          color: 'bg-red-100 text-red-700',
          icon: XCircle,
          alert: true
        };
      }
      return { 
        status: 'trial', 
        label: `TRIAL (${trialDaysLeft} dias)`, 
        color: 'bg-blue-100 text-blue-700',
        icon: Eye,
        alert: false
      };
    }

    if (!subscription) {
      return { 
        status: 'no_subscription', 
        label: 'SEM ASSINATURA', 
        color: 'bg-slate-100 text-slate-700',
        icon: XCircle,
        alert: false
      };
    }
    
    switch (subscription.status) {
      case 'active':
        return { 
          status: 'active', 
          label: 'ATIVA', 
          color: 'bg-green-100 text-green-700',
          icon: CheckCircle2,
          alert: false
        };
      case 'overdue':
        return { 
          status: 'overdue', 
          label: 'INADIMPLENTE', 
          color: 'bg-yellow-100 text-yellow-700',
          icon: AlertTriangle,
          alert: true
        };
      case 'blocked':
        return { 
          status: 'blocked', 
          label: 'BLOQUEADA', 
          color: 'bg-red-100 text-red-700',
          icon: XCircle,
          alert: true
        };
      case 'pending':
        return { 
          status: 'pending', 
          label: 'AGUARDANDO PAGAMENTO', 
          color: 'bg-blue-100 text-blue-700',
          icon: Clock,
          alert: false
        };
      default:
        return { 
          status: 'unknown', 
          label: subscription.status?.toUpperCase(), 
          color: 'bg-slate-100 text-slate-700',
          icon: Clock,
          alert: false
        };
    }
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;
  const isBlocked = subscription?.status === 'blocked' || isTrialExpired;

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  // Allow trial users without empresa_id
  if (!user?.empresa_id && !user?.tenant_id) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Acesso Restrito</h2>
          <p className="text-slate-600 mb-4">Sua conta não está vinculada a uma empresa.</p>
          <Button onClick={() => navigate('/')}>Voltar ao Início</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="dashboard-empresa">
      {/* Sidebar Component */}
      <EmpresaSidebar />

      {/* Onboarding Wizard */}
      {showOnboarding && (
        <OnboardingWizard 
          onComplete={() => {
            setShowOnboarding(false);
            localStorage.setItem(`onboarding_complete_${user?.empresa_id || user?.tenant_id}`, 'true');
          }}
          onSkip={() => {
            setShowOnboarding(false);
            localStorage.setItem(`onboarding_complete_${user?.empresa_id || user?.tenant_id}`, 'true');
          }}
        />
      )}

      {/* Main Content - Fixed layout with proper margin for sidebar */}
      <div className="pl-64">
        <div className={`p-8 ${isTrial ? 'pt-4' : ''}`}>
          {/* Trial Read-Only Notice */}
          {isTrial && !isTrialExpired && (
            <TrialReadOnlyNotice />
          )}

        {/* Alerta de Trial Expirado */}
        {isTrialExpired && (
          <div className="bg-red-600 text-white rounded-xl p-6 mb-8 shadow-lg" data-testid="trial-expired-alert">
            <div className="flex items-start gap-4">
              <div className="bg-white/20 p-3 rounded-full">
                <Lock className="h-8 w-8" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2">Período de Teste Expirado</h3>
                <p className="mb-4">
                  Seu período de teste de 7 dias terminou. 
                  Efetue o pagamento do setup para ativar sua conta e cadastrar colaboradores.
                </p>
                <Button 
                  onClick={() => setShowPayModal(true)}
                  className="bg-white text-red-600 hover:bg-red-50"
                  data-testid="pay-setup-btn"
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  Pagar Setup
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Alerta de Bloqueio (non-trial) */}
        {isBlocked && !isTrialExpired && (
          <div className="bg-red-600 text-white rounded-xl p-6 mb-8 shadow-lg" data-testid="blocked-alert">
            <div className="flex items-start gap-4">
              <div className="bg-white/20 p-3 rounded-full">
                <Lock className="h-8 w-8" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2">Acesso Bloqueado</h3>
                <p className="mb-4">
                  Sua assinatura está bloqueada por falta de pagamento. 
                  Regularize a situação para voltar a ter acesso aos módulos NR-1 e Treinamentos.
                </p>
                <Button 
                  onClick={() => setShowPayModal(true)}
                  className="bg-white text-red-600 hover:bg-red-50"
                  data-testid="pay-now-btn"
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  Pagar Agora
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Alerta de Inadimplência */}
        {subscription?.status === 'overdue' && (
          <div className="bg-yellow-500 text-white rounded-xl p-6 mb-8 shadow-lg" data-testid="overdue-alert">
            <div className="flex items-start gap-4">
              <div className="bg-white/20 p-3 rounded-full">
                <AlertTriangle className="h-8 w-8" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2">Pagamento em Atraso</h3>
                <p className="mb-4">
                  Você tem um pagamento pendente. Regularize para evitar o bloqueio do acesso aos módulos.
                  {subscription.block_date && (
                    <span className="block mt-1 font-semibold">
                      Prazo limite: {new Date(subscription.block_date).toLocaleDateString('pt-BR')}
                    </span>
                  )}
                </p>
                <Button 
                  onClick={() => setShowPayModal(true)}
                  className="bg-white text-yellow-600 hover:bg-yellow-50"
                  data-testid="pay-now-btn-overdue"
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  Pagar Agora
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* HOME INSTITUCIONAL - CONTEÚDO INFORMATIVO */}
        <div className="max-w-4xl mx-auto" data-testid="home-institucional">
          {/* Header com Logo e Saudação */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Olá, {user?.name?.split(' ')[0]}!
              </h1>
              <p className="text-slate-500">{empresa?.name}</p>
            </div>
            <NR1Logo size="md" />
          </div>

          {/* Card de Vídeo de Apresentação */}
          <div className="bg-slate-900 rounded-2xl shadow-lg overflow-hidden mb-8" data-testid="video-card">
            <div className="p-6">
              <h3 className="text-white font-bold text-lg mb-2 flex items-center gap-2">
                <Play className="h-5 w-5 text-teal-400" />
                Vídeo de Apresentação
              </h3>
              <p className="text-slate-400 text-sm mb-4">
                Entenda como a plataforma pode ajudar sua empresa
              </p>
              
              {!showVideo ? (
                <button
                  onClick={() => setShowVideo(true)}
                  className="relative group cursor-pointer w-full"
                  data-testid="play-video-btn"
                >
                  <div className="relative aspect-video bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl overflow-hidden border border-slate-600 group-hover:border-teal-500 transition-all">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-16 h-16 bg-teal-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-all shadow-lg">
                        <Play className="w-8 h-8 text-white ml-1" fill="white" />
                      </div>
                    </div>
                    <div className="absolute bottom-4 left-4">
                      <p className="text-white font-semibold">Clique para assistir</p>
                    </div>
                  </div>
                </button>
              ) : (
                <div className="w-full">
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
          </div>

          {/* Card Principal com Conteúdo Informativo */}
          <div className="bg-white rounded-2xl shadow-lg border border-slate-100 overflow-hidden">
            {/* Header do Card */}
            <div className="bg-gradient-to-r from-teal-600 to-teal-700 px-8 py-6">
              <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-3">
                <Shield className="h-7 w-7" />
                Plataforma inteligente, automatizada e preparada para a realidade da NR-1
              </h2>
            </div>

            {/* Conteúdo */}
            <div className="px-8 py-6 space-y-6">
              {/* Seção 1 - Introdução */}
              <div className="prose prose-slate max-w-none">
                <p className="text-slate-700 leading-relaxed text-base">
                  A plataforma foi desenvolvida para operar de forma ampla, integrada e automatizada, em conformidade com a NR-1, reunindo recursos que ajudam a empresa a gerar <strong className="text-teal-700">evidências fiscais, trabalhistas, administrativas e jurídicas</strong>, ao mesmo tempo em que identifica, acompanha e contribui para o tratamento de fatores físicos, emocionais, comportamentais e psicossociais no ambiente corporativo.
                </p>
              </div>

              {/* Seção 2 - Governança */}
              <div className="bg-slate-50 rounded-xl p-5 border-l-4 border-teal-500">
                <div className="flex items-start gap-3">
                  <div className="bg-teal-100 p-2 rounded-lg">
                    <Handshake className="h-5 w-5 text-teal-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-2">Governança e Compliance</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Mais do que centralizar processos, a solução fortalece a governança, o compliance, a rastreabilidade das ações e a construção de planos de ação personalizados, com trilhas de evidência organizadas e interligadas entre administração, gestores, RH e colaboradores.
                    </p>
                  </div>
                </div>
              </div>

              {/* Seção 3 - Portal do Colaborador */}
              <div className="bg-blue-50 rounded-xl p-5 border-l-4 border-blue-500">
                <div className="flex items-start gap-3">
                  <div className="bg-blue-100 p-2 rounded-lg">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-2">Portal do Colaborador</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Tudo isso ocorre por meio do Portal do Colaborador, onde cada usuário possui seu próprio acesso e onde a comunicação pode ser conduzida de forma <strong>individualizada, segura e documentada</strong>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Seção 4 - Simplicidade */}
              <div className="prose prose-slate max-w-none">
                <p className="text-slate-700 leading-relaxed text-base">
                  Embora a plataforma ofereça um conjunto robusto de funcionalidades, sua operação foi pensada para ser <strong className="text-teal-700">simples e prática</strong>. A execução de campanhas, avaliações e jornadas de acompanhamento pode ser realizada com poucos cliques, do início ao fim, sem a necessidade de redigir textos manualmente, imprimir documentos, organizar controles paralelos ou elaborar planos de ação do zero.
                </p>
              </div>

              {/* Seção 5 - Capacitação */}
              <div className="bg-amber-50 rounded-xl p-5 border-l-4 border-amber-500">
                <div className="flex items-start gap-3">
                  <div className="bg-amber-100 p-2 rounded-lg">
                    <GraduationCap className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-2">Trilha de Capacitação</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      O sistema conta com uma trilha estruturada de capacitação, incluindo <strong>10 vídeos de aproximadamente 30 minutos cada</strong>, desenvolvidos para o treinamento comportamental de gestores, com emissão de certificado de execução. Dessa forma, a empresa não apenas executa ações, mas também registra formalmente a realização de cada etapa.
                    </p>
                  </div>
                </div>
              </div>

              {/* Seção 6 - Evidências Assinadas */}
              <div className="bg-green-50 rounded-xl p-5 border-l-4 border-green-500">
                <div className="flex items-start gap-3">
                  <div className="bg-green-100 p-2 rounded-lg">
                    <FileText className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-2">Evidências Assinadas Digitalmente</h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Outro diferencial essencial é que toda atividade passível de comprovação pode ser convertida em evidência assinada digitalmente por gestores e colaboradores dentro do próprio portal. Aqui, não se trabalha apenas com declarações de que algo foi realizado: <strong>apresentam-se as evidências assinadas, organizadas e armazenadas por anos</strong>, conforme a natureza e a exigência documental de cada processo.
                    </p>
                  </div>
                </div>
              </div>

              {/* Seção Final - Call to Action */}
              <div className="bg-gradient-to-r from-teal-50 to-blue-50 rounded-xl p-6 mt-6">
                <div className="flex items-center gap-4">
                  <div className="bg-teal-600 p-3 rounded-full">
                    <Rocket className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-slate-900 text-lg mb-1">NR-1 Social</h3>
                    <p className="text-slate-700 text-sm leading-relaxed">
                      Existe para realizar todas essas etapas de forma integrada, inteligente e prática, facilitando a vida de todos os envolvidos e trazendo a <strong className="text-teal-700">tranquilidade de poder comprovar qualquer ação com apenas um clique</strong>.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Cards de Acesso Rápido */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
            <Link 
              to="/dashboard/empresa/campanhas"
              className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 hover:shadow-md hover:border-teal-200 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="bg-teal-100 p-2 rounded-lg group-hover:bg-teal-200 transition-colors">
                  <ClipboardList className="h-5 w-5 text-teal-600" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Campanhas</h4>
                  <p className="text-xs text-slate-500">Gerir avaliações e jornadas</p>
                </div>
              </div>
            </Link>

            <Link 
              to="/dashboard/empresa/evidencias"
              className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 hover:shadow-md hover:border-green-200 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="bg-green-100 p-2 rounded-lg group-hover:bg-green-200 transition-colors">
                  <Shield className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Evidências</h4>
                  <p className="text-xs text-slate-500">Central de documentos</p>
                </div>
              </div>
            </Link>

            <Link 
              to="/dashboard/empresa/colaboradores"
              className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 hover:shadow-md hover:border-blue-200 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-lg group-hover:bg-blue-200 transition-colors">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Colaboradores</h4>
                  <p className="text-xs text-slate-500">Gerir equipe</p>
                </div>
              </div>
            </Link>
          </div>
        </div>
        </div>
      </div>

      {/* Modal Pagar Agora */}
      <Dialog open={showPayModal} onOpenChange={setShowPayModal}>
        <DialogContent className="max-w-md" data-testid="pay-modal">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-blue-600" />
              Pagar Fatura
            </DialogTitle>
          </DialogHeader>
          
          {pendingPayment && (
            <div className="space-y-6">
              {/* Detalhes da Fatura */}
              <div className="bg-slate-50 p-4 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-slate-600">Referência:</span>
                  <span className="font-medium">{pendingPayment.reference_month}</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-slate-600">Vencimento:</span>
                  <span className="font-medium">
                    {new Date(pendingPayment.due_date).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <span className="text-lg font-semibold">Total:</span>
                  <span className="text-2xl font-bold text-blue-600">
                    R$ {pendingPayment.amount.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* PIX */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <QrCode className="h-5 w-5 text-green-600" />
                  <h4 className="font-semibold text-green-800">Pagar com PIX</h4>
                </div>
                
                {/* QR Code Simulado */}
                <div className="bg-white p-4 rounded-lg text-center mb-3">
                  <div className="w-40 h-40 mx-auto bg-slate-100 rounded-lg flex items-center justify-center mb-2">
                    <QrCode className="h-20 w-20 text-slate-400" />
                  </div>
                  <p className="text-xs text-slate-500">QR Code PIX</p>
                </div>

                <Button 
                  onClick={copyPixCode}
                  variant="outline"
                  className="w-full border-green-300 text-green-700 hover:bg-green-100"
                  data-testid="copy-pix-btn"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar Código PIX
                </Button>
              </div>

              {/* Boleto */}
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="h-5 w-5 text-orange-600" />
                  <h4 className="font-semibold text-orange-800">Pagar com Boleto</h4>
                </div>
                <Button 
                  variant="outline"
                  className="w-full border-orange-300 text-orange-700 hover:bg-orange-100"
                  data-testid="generate-boleto-btn"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Gerar Boleto
                </Button>
              </div>

              <p className="text-xs text-slate-500 text-center">
                Após o pagamento, a confirmação pode levar até 24h para pagamentos manuais.
                Com PIX, a confirmação é imediata.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal Guia do Colaborador */}
      <Dialog open={showGuideModal} onOpenChange={setShowGuideModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
          <GuiaColaborador 
            companyName={empresa?.name || trialInfo?.razao_social || 'Sua Empresa'} 
            showSendInstructions={!isReadOnly} 
          />
        </DialogContent>
      </Dialog>

      {/* Onboarding Wizard */}
      <OnboardingWizard
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        companyId={user?.empresa_id || user?.tenant_id}
        onComplete={() => {
          // Refresh data after onboarding
          fetchData();
        }}
      />
    </div>
  );
}

export default DashboardEmpresa;

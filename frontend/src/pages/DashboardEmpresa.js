import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Building2, FileText, GraduationCap, CreditCard, AlertTriangle, 
  CheckCircle2, XCircle, LogOut, Clock, ArrowRight, Lock,
  QrCode, Copy, Wallet, Users, ClipboardList, Heart, Eye, BookOpen, Brain, BarChart3, Shield, Play, TrendingUp, Bell, Rocket, Calendar, Activity, UserCheck, Handshake, Lightbulb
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

function DashboardEmpresa() {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const [empresa, setEmpresa] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [pendingPayment, setPendingPayment] = useState(null);
  const [stats, setStats] = useState(null);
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

  // Check if onboarding should be shown
  useEffect(() => {
    const empresaId = user?.empresa_id || user?.tenant_id;
    if (empresaId && !isTrial && !loading) {
      const onboardingComplete = localStorage.getItem(`onboarding_complete_${empresaId}`);
      if (!onboardingComplete) {
        // Show onboarding after a short delay
        const timer = setTimeout(() => setShowOnboarding(true), 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [user, isTrial, loading]);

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
      
      const requests = [
        axios.get(`${API}/empresas/${empresaId}`).catch(() => ({ data: null })),
        axios.get(`${API}/subscriptions/empresa/${empresaId}`).catch(() => ({ data: null })),
        axios.get(`${API}/payments/empresa/${empresaId}`).catch(() => ({ data: [] })),
        axios.get(`${API}/treinamentos/stats/${empresaId}`).catch(() => ({ data: null }))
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
      {/* Sidebar */}
      <div className="fixed top-0 inset-y-0 left-0 w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 flex-shrink-0">
          <div className="flex items-center justify-between mb-8">
            <NR1Logo />
            <div className="flex items-center gap-1">
              <NotificationBell />
              <TutorialButton dashboardType="empresa" variant="icon" />
            </div>
          </div>
          
          {/* Trial Badge in Sidebar */}
          {isTrial && (
            <div className="mb-4 px-3 py-2 bg-blue-500/20 border border-blue-500/30 rounded-lg">
              <div className="flex items-center gap-2 text-blue-400">
                <Eye className="w-4 h-4" />
                <span className="text-sm font-medium">Modo Visualização</span>
              </div>
            </div>
          )}
        </div>
        
        <div className="flex-1 overflow-y-auto px-6">
          <nav className="space-y-2">
            {/* Dashboard */}
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              Dashboard
            </a>

            {/* CONFIGURAÇÕES */}
            <div className="pt-4 mt-4 border-t border-slate-700">
              <p className="px-4 text-xs text-slate-500 uppercase tracking-wider mb-2">Configurações</p>
              <Link 
                to="/empresa/configuracoes" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-configurar-empresa"
              >
                <Building2 className="h-4 w-4 mr-2 text-blue-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Configurar Empresa
              </Link>
              <Link 
                to="/empresa/colaboradores" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-gestao-funcionarios"
              >
                <Users className="h-4 w-4 mr-2 text-green-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Gestão de Funcionários
              </Link>
            </div>

            {/* TREINAMENTOS */}
            <div className="pt-4 mt-4 border-t border-slate-700">
              <p className="px-4 text-xs text-slate-500 uppercase tracking-wider mb-2">Treinamentos</p>
              <Link 
                to="/dashboard/empresa/treinamento-gestores" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-treinamento-gestores"
              >
                <GraduationCap className="h-4 w-4 mr-2 text-purple-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Treinamento de Gestores
              </Link>
              <Link 
                to={`/empresa/${user.empresa_id || user.tenant_id}/treinamentos`} 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-treinamento-colaboradores"
              >
                <GraduationCap className="h-4 w-4 mr-2 text-teal-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Treinamento de Colaboradores
              </Link>
              <Link 
                to="/empresa/telemedicina" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-ver-planos"
              >
                <Heart className="h-4 w-4 mr-2 text-rose-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Ver Planos (Telemedicina)
              </Link>
            </div>

            {/* AVALIAÇÃO / MÓDULO NR-1 */}
            <div className="pt-4 mt-4 border-t border-slate-700">
              <p className="px-4 text-xs text-slate-500 uppercase tracking-wider mb-2">Avaliação</p>
              <Link 
                to="/empresa/nr1/avaliacao" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-modulo-nr1"
              >
                <Brain className="h-4 w-4 mr-2 text-amber-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Módulo NR-1
              </Link>
              <Link 
                to="/empresa/biblioteca-acoes" 
                className="flex items-center px-4 py-2 rounded hover:bg-slate-800"
                data-testid="sidebar-biblioteca-acoes"
              >
                <Lightbulb className="h-4 w-4 mr-2 text-yellow-400" />
                Biblioteca de Ações
              </Link>
            </div>

            {/* TELEMEDICINA */}
            <div className="pt-4 mt-4 border-t border-slate-700">
              <p className="px-4 text-xs text-slate-500 uppercase tracking-wider mb-2">Telemedicina</p>
              <Link 
                to="/empresa/colaboradores" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-colaboradores"
              >
                <Heart className="h-4 w-4 mr-2 text-rose-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Colaboradores
              </Link>
              <button 
                onClick={() => setShowGuideModal(true)}
                className="flex items-center w-full px-4 py-2 rounded hover:bg-slate-800 text-left"
                data-testid="sidebar-guia-colaborador"
              >
                <BookOpen className="h-4 w-4 mr-2 text-teal-400" />
                Guia do Colaborador
              </button>
              <Link 
                to="/dashboard/empresa/aprovacoes-portal" 
                className="flex items-center px-4 py-2 rounded hover:bg-slate-800 justify-between"
                data-testid="sidebar-aprovacoes-portal"
              >
                <div className="flex items-center">
                  <UserCheck className="h-4 w-4 mr-2 text-amber-400" />
                  Aprovações Portal
                </div>
                {pendingApprovals > 0 && (
                  <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                    {pendingApprovals > 99 ? '99+' : pendingApprovals}
                  </span>
                )}
              </Link>
            </div>
            
            {/* Evidências RH / Diligência NR-1 */}
            <div className="pt-4 mt-4 border-t border-slate-700">
              <p className="px-4 text-xs text-slate-500 uppercase tracking-wider mb-2">Evidências RH</p>
              <Link 
                to="/dashboard/empresa/politicas" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-politicas"
              >
                <FileText className="h-4 w-4 mr-2 text-blue-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Políticas & Comunicados
              </Link>
              <Link 
                to="/dashboard/empresa/plano-acao" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-plano-acao"
              >
                <ClipboardList className="h-4 w-4 mr-2 text-green-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Plano de Ação
              </Link>
              <Link 
                to="/dashboard/empresa/biblioteca-acoes" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-biblioteca-acoes"
              >
                <BookOpen className="h-4 w-4 mr-2 text-teal-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Biblioteca de Ações
              </Link>
              <Link 
                to="/empresa/reunioes" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-reunioes"
              >
                <Calendar className="h-4 w-4 mr-2 text-cyan-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Reuniões & Atas
              </Link>
              <Link 
                to="/dashboard/empresa/biblioteca-evidencias" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-biblioteca-evidencias"
              >
                <FileText className="h-4 w-4 mr-2 text-indigo-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Biblioteca de Evidências
              </Link>
              <Link 
                to="/dashboard/empresa/eventos" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-eventos"
              >
                <GraduationCap className="h-4 w-4 mr-2 text-purple-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Eventos & Presença
              </Link>
              <Link 
                to="/dashboard/empresa/alertas" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-alertas"
              >
                <AlertTriangle className="h-4 w-4 mr-2 text-amber-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Alertas de Pendências
              </Link>
              <Link 
                to="/dashboard/empresa/setores-risco" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-setores-risco"
              >
                <Brain className="h-4 w-4 mr-2 text-rose-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Setores Alto Risco
              </Link>
              <Link 
                to="/dashboard/empresa/relatorio-telepsico" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-relatorio-telepsico"
              >
                <BarChart3 className="h-4 w-4 mr-2 text-purple-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Relatório Telepsico
              </Link>
              <Link 
                to="/dashboard/empresa/historico-campanhas" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-historico-campanhas"
              >
                <TrendingUp className="h-4 w-4 mr-2 text-blue-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Histórico & Pulsos
              </Link>
              <Link 
                to="/dashboard/empresa/tempo-real" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-tempo-real"
              >
                <Activity className="h-4 w-4 mr-2 text-teal-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Dashboard Tempo Real
              </Link>
              <Link 
                to="/dashboard/empresa/atas" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-atas"
              >
                <FileText className="h-4 w-4 mr-2 text-amber-400" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Atas & Treinamentos
              </Link>
            </div>
            
            {/* Administração */}
            <div className="pt-4 mt-4 border-t border-slate-700">
              <p className="px-4 text-xs text-slate-500 uppercase tracking-wider mb-2">Administração</p>
              <Link 
                to={`/empresa/${user.empresa_id || user.tenant_id}/financeiro`} 
                className="flex items-center px-4 py-2 rounded hover:bg-slate-800"
                data-testid="sidebar-financeiro"
              >
                <CreditCard className="h-4 w-4 mr-2 text-green-400" />
                Financeiro
              </Link>
              <Link 
                to="/empresa/usuarios" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-user-management"
              >
                <Users className="h-4 w-4 mr-2" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Gestão de Usuários
              </Link>
              <Link 
                to="/dashboard/empresa/sub-usuarios" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-sub-users"
              >
                <Eye className="h-4 w-4 mr-2" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Sub-usuários (Visualização)
              </Link>
              <Link 
                to="/empresa/auditoria" 
                className={`flex items-center px-4 py-2 rounded ${(isBlocked || isReadOnly) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-800'}`}
                onClick={(e) => {
                  if (isBlocked || isReadOnly) {
                    e.preventDefault();
                    if (isReadOnly) toast.info('Funcionalidade disponível após pagamento do setup');
                  }
                }}
                data-testid="sidebar-audit-logs"
              >
                <ClipboardList className="h-4 w-4 mr-2" />
                {(isBlocked || isReadOnly) && <Lock className="inline h-3 w-3 mr-1" />}
                Logs de Auditoria
              </Link>
              <Link 
                to="/empresas-parceiras" 
                className="flex items-center px-4 py-2 rounded hover:bg-teal-500/20 text-teal-300 mt-2"
                data-testid="sidebar-empresas-parceiras"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Handshake className="h-4 w-4 mr-2 text-teal-400" />
                Empresas Parceiras
              </Link>
            </div>
            
            {/* Demo Section - Only for test accounts */}
            {user?.is_test_account && (
              <div className="pt-4 mt-4 border-t border-purple-500/30">
                <p className="px-4 text-xs text-purple-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Play className="h-3 w-3" /> Modo Demo
                </p>
                <Link 
                  to="/demo/denuncia" 
                  className="flex items-center px-4 py-2 rounded hover:bg-purple-500/20 text-purple-300"
                  data-testid="sidebar-demo-denuncia"
                >
                  <Shield className="h-4 w-4 mr-2 text-red-400" />
                  Demo: Canal de Denúncias
                </Link>
              </div>
            )}
          </nav>
        </div>
        <div className="flex-shrink-0 p-6 border-t border-slate-700 bg-slate-900">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 truncate">{empresa?.name || trialInfo?.razao_social || 'Empresa'}</p>
          </div>
          <Button onClick={logout} variant="outline" className="w-full text-white border-slate-700 hover:bg-slate-800">
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className={`ml-64 p-8 ${isTrial ? 'pt-4' : ''}`}>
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

        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-semibold text-slate-900" data-testid="page-title">
            Olá, {user?.name?.split(' ')[0]}!
          </h2>
          <p className="text-slate-600">{empresa?.name}</p>
        </div>

        {/* Status Card */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${statusInfo.color}`}>
                <StatusIcon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Status</p>
                <p className={`text-lg font-bold ${statusInfo.color.includes('green') ? 'text-green-700' : statusInfo.color.includes('yellow') ? 'text-yellow-700' : statusInfo.color.includes('red') ? 'text-red-700' : 'text-slate-700'}`}>
                  {statusInfo.label}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-full">
                <Wallet className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Plano</p>
                <p className="text-lg font-bold text-slate-900">
                  {subscription?.plan_name || 'N/A'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-full">
                <CreditCard className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Mensalidade</p>
                <p className="text-lg font-bold text-slate-900">
                  R$ {subscription?.amount?.toFixed(2) || '0,00'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-full">
                <Clock className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Próximo Vencimento</p>
                <p className="text-lg font-bold text-slate-900">
                  {subscription?.next_due_date 
                    ? new Date(subscription.next_due_date).toLocaleDateString('pt-BR')
                    : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Onboarding Card - Show if not completed */}
        {!isTrial && !localStorage.getItem(`onboarding_complete_${user?.empresa_id || user?.tenant_id}`) && (
          <div className="mb-8 bg-gradient-to-r from-teal-500 to-emerald-600 rounded-xl p-6 text-white shadow-lg" data-testid="onboarding-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-3 rounded-xl">
                  <Rocket className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Configure sua Empresa</h3>
                  <p className="text-white/80">Complete o setup inicial em poucos passos</p>
                </div>
              </div>
              <Button 
                onClick={() => setShowOnboarding(true)}
                className="bg-white text-teal-600 hover:bg-teal-50"
                data-testid="start-onboarding-btn"
              >
                <Rocket className="h-4 w-4 mr-2" />
                Iniciar Setup
              </Button>
            </div>
          </div>
        )}

        {/* Módulos */}
        <h3 className="text-xl font-semibold text-slate-900 mb-4">Módulos Disponíveis</h3>
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Avaliações NR-1 */}
          <div className={`bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden ${isBlocked ? 'opacity-60' : ''}`}>
            <div className="bg-blue-600 p-4 text-white">
              <FileText className="h-8 w-8 mb-2" />
              <h4 className="text-lg font-semibold">Avaliações NR-1</h4>
            </div>
            <div className="p-6">
              <p className="text-slate-600 mb-4 text-sm">
                Aplique avaliações psicossociais anônimas para seus colaboradores e gestores.
              </p>
              {isBlocked ? (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                  <Lock className="h-4 w-4" />
                  <span>Bloqueado</span>
                </div>
              ) : (
                <Link to="/empresa/nr1/campanhas">
                  <Button className="w-full">
                    Acessar
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Treinamentos */}
          <div className={`bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden ${isBlocked ? 'opacity-60' : ''}`}>
            <div className="bg-green-600 p-4 text-white">
              <GraduationCap className="h-8 w-8 mb-2" />
              <h4 className="text-lg font-semibold">Treinamentos</h4>
            </div>
            <div className="p-6">
              {stats && !isBlocked && (
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-600">Progresso</span>
                    <span className="font-medium">{stats.completed}/{stats.total}</span>
                  </div>
                  <Progress value={(stats.completed / stats.total) * 100} className="h-2" />
                </div>
              )}
              {isBlocked ? (
                <div className="flex items-center gap-2 text-red-600 text-sm">
                  <Lock className="h-4 w-4" />
                  <span>Bloqueado</span>
                </div>
              ) : (
                <Link to={`/empresa/${user.empresa_id}/treinamentos`}>
                  <Button className="w-full bg-green-600 hover:bg-green-700">
                    Acessar
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Financeiro */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-purple-600 p-4 text-white">
              <CreditCard className="h-8 w-8 mb-2" />
              <h4 className="text-lg font-semibold">Financeiro</h4>
            </div>
            <div className="p-6">
              <p className="text-slate-600 mb-4 text-sm">
                Gerencie sua assinatura, faturas e formas de pagamento.
              </p>
              <Link to={`/empresa/${user.empresa_id}/financeiro`}>
                <Button variant="outline" className="w-full">
                  Acessar
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Pagamento Pendente */}
        {pendingPayment && (subscription?.status === 'overdue' || subscription?.status === 'pending') && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Fatura Pendente</h3>
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div>
                <p className="font-medium text-slate-900">{pendingPayment.reference_month}</p>
                <p className="text-sm text-slate-600">
                  Vencimento: {new Date(pendingPayment.due_date).toLocaleDateString('pt-BR')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-slate-900">
                  R$ {pendingPayment.amount.toFixed(2)}
                </p>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  pendingPayment.status === 'overdue' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {pendingPayment.status === 'overdue' ? 'VENCIDO' : 'PENDENTE'}
                </span>
              </div>
              <Button 
                onClick={() => setShowPayModal(true)}
                className="ml-4"
                data-testid="pay-pending-btn"
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Pagar
              </Button>
            </div>
          </div>
        )}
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

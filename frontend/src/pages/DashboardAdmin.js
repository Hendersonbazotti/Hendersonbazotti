import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Building2, Users, TrendingUp, BarChart3, LogOut, Bell, 
  DollarSign, ArrowUpRight, ArrowDownRight, Calendar, 
  Trophy, Medal, Award, Target, Activity, FileText,
  CheckCircle2, Clock, AlertTriangle, XCircle, Briefcase, Zap,
  X, ExternalLink, ChevronRight, Scale, Handshake, MapPin
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TutorialButton } from '@/components/Tutorial';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DashboardAdmin() {
  const { user, logout } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [locationMetrics, setLocationMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [badges, setBadges] = useState({
    self_registrations: 0,
    inadimplencia: 0,
    resgates: 0,
    leads_novos: 0,
    notificacoes: 0,
    lawyer_connections: 0,
    total: 0
  });
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationDetails, setNotificationDetails] = useState(null);
  const notificationRef = useRef(null);

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    fetchMetrics();
    fetchBadges();
    fetchLocationMetrics();
    // Atualizar badges a cada 30 segundos
    const badgeInterval = setInterval(fetchBadges, 30000);
    return () => clearInterval(badgeInterval);
  }, []);

  const fetchMetrics = async () => {
    try {
      const response = await axios.get(`${API}/admin/metrics`);
      setMetrics(response.data);
    } catch (error) {
      console.error('Error fetching metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBadges = async () => {
    try {
      const response = await axios.get(`${API}/admin/sidebar-badges`);
      setBadges(response.data);
    } catch (error) {
      console.error('Error fetching badges:', error);
    }
  };

  const fetchLocationMetrics = async () => {
    try {
      const response = await axios.get(`${API}/admin/metrics/by-location`);
      setLocationMetrics(response.data);
    } catch (error) {
      console.error('Error fetching location metrics:', error);
    }
  };

  const fetchNotificationDetails = async () => {
    try {
      const response = await axios.get(`${API}/admin/notification-details`);
      setNotificationDetails(response.data);
    } catch (error) {
      console.error('Error fetching notification details:', error);
    }
  };

  const toggleNotifications = () => {
    if (!showNotifications) {
      fetchNotificationDetails();
    }
    setShowNotifications(!showNotifications);
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Carregando métricas...</p>
        </div>
      </div>
    );
  }

  const overview = metrics?.overview || {};
  const cadastros = metrics?.cadastros || {};
  const notificacoes = metrics?.notificacoes || {};
  const financeiro = metrics?.financeiro || {};
  const leads = metrics?.leads || {};

  return (
    <div className="min-h-screen bg-slate-100" data-testid="admin-dashboard">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 flex-1 overflow-y-auto">
          <h1 className="text-xl font-bold mb-8 flex items-center justify-between" data-testid="sidebar-title">
            NR-1 SOCIAL
            <TutorialButton dashboardType="admin" variant="icon" />
          </h1>
          <nav className="space-y-1 pb-4">
            {/* Seção Principal */}
            <p className="text-xs text-slate-500 uppercase tracking-wider px-4 pt-4 pb-2">Principal</p>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded text-white" data-testid="sidebar-dashboard">
              <BarChart3 className="h-4 w-4 inline mr-2" />
              Dashboard
            </a>
            <Link to="/relatorios" className="block px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <FileText className="h-4 w-4 inline mr-2" />
              Relatórios
            </Link>
            
            {/* Seção Gestão de Clientes */}
            <p className="text-xs text-slate-500 uppercase tracking-wider px-4 pt-4 pb-2">Gestão de Clientes</p>
            <Link to="/admin/empresas-clientes" className="block px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <Building2 className="h-4 w-4 inline mr-2" />
              Empresas Clientes
            </Link>
            <Link to="/admin/self-registrations" className="flex items-center justify-between px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <span>
                <Building2 className="h-4 w-4 inline mr-2" />
                Cadastros Self-Service
              </span>
              {badges.self_registrations > 0 && (
                <span className="bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
                  {badges.self_registrations}
                </span>
              )}
            </Link>
            <Link to="/crm" className="flex items-center justify-between px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <span>
                <Users className="h-4 w-4 inline mr-2" />
                CRM / Pipeline
              </span>
              {badges.leads_novos > 0 && (
                <span className="bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
                  {badges.leads_novos}
                </span>
              )}
            </Link>
            
            {/* Seção Parceiros */}
            <p className="text-xs text-slate-500 uppercase tracking-wider px-4 pt-4 pb-2">Parceiros</p>
            <Link to="/admin/financeiro-parceiros" className="block px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <DollarSign className="h-4 w-4 inline mr-2" />
              Financeiro / Comissões
            </Link>
            <Link to="/admin/empresas-parceiras" className="flex items-center justify-between px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white" data-testid="sidebar-empresas-parceiras">
              <span>
                <Handshake className="h-4 w-4 inline mr-2" />
                Empresas Parceiras
              </span>
              {badges.parceiros_pendentes > 0 && (
                <span className="bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
                  {badges.parceiros_pendentes}
                </span>
              )}
            </Link>
            <Link to="/admin/representantes" className="flex items-center justify-between px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white" data-testid="sidebar-representantes">
              <span>
                <Users className="h-4 w-4 inline mr-2" />
                Representantes
              </span>
              {badges.representantes_pendentes > 0 && (
                <span className="bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
                  {badges.representantes_pendentes}
                </span>
              )}
            </Link>
            <Link to="/admin/lawyer-approvals" className="flex items-center justify-between px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white" data-testid="sidebar-lawyer-approvals">
              <span>
                <Briefcase className="h-4 w-4 inline mr-2" />
                Aprovação Advogados
              </span>
              {badges.lawyer_connections > 0 && (
                <span className="bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
                  {badges.lawyer_connections}
                </span>
              )}
            </Link>
            
            {/* Seção Financeiro */}
            <p className="text-xs text-slate-500 uppercase tracking-wider px-4 pt-4 pb-2">Financeiro</p>
            <Link to="/inadimplencia" className="flex items-center justify-between px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <span>
                <AlertTriangle className="h-4 w-4 inline mr-2" />
                Inadimplência
              </span>
              {badges.inadimplencia > 0 && (
                <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {badges.inadimplencia}
                </span>
              )}
            </Link>
            <Link to="/resgates" className="flex items-center justify-between px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <span>
                <DollarSign className="h-4 w-4 inline mr-2" />
                Resgates
              </span>
              {badges.resgates > 0 && (
                <span className="bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {badges.resgates}
                </span>
              )}
            </Link>
            
            {/* Seção Operacional */}
            <p className="text-xs text-slate-500 uppercase tracking-wider px-4 pt-4 pb-2">Operacional</p>
            <Link to="/admin/treinamentos" className="block px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <Target className="h-4 w-4 inline mr-2" />
              Treinamentos
            </Link>
            <Link to="/automation" className="block px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <Zap className="h-4 w-4 inline mr-2" />
              Automação
            </Link>
            <Link to="/admin/ownership" className="block px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <Target className="h-4 w-4 inline mr-2" />
              Ownership
            </Link>
            <Link to="/admin/capacidade" className="block px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <Users className="h-4 w-4 inline mr-2" />
              Capacidade
            </Link>
            
            {/* Seção Comunicação */}
            <p className="text-xs text-slate-500 uppercase tracking-wider px-4 pt-4 pb-2">Comunicação</p>
            <Link to="/admin/emails" className="flex items-center justify-between px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <span>
                <Bell className="h-4 w-4 inline mr-2" />
                Emails
              </span>
              {badges.notificacoes > 0 && (
                <span className="bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {badges.notificacoes}
                </span>
              )}
            </Link>
            <Link to="/admin/notificacoes" className="block px-4 py-2 hover:bg-slate-800 rounded text-slate-300 hover:text-white">
              <Bell className="h-4 w-4 inline mr-2" />
              Notificações Enviadas
            </Link>
            
            {/* Link Home */}
            <div className="border-t border-slate-700 mt-4 pt-4">
              <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded text-slate-400 hover:text-white" data-testid="sidebar-home">
                Home Pública
              </Link>
            </div>
          </nav>
        </div>
        <div className="p-6 border-t border-slate-700 flex-shrink-0">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
            <p className="text-xs text-slate-400">{user?.email}</p>
          </div>
          <Button
            onClick={logout}
            variant="outline"
            className="w-full text-white border-slate-700 hover:bg-slate-800"
            data-testid="logout-btn"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        {/* Header com Notificações */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-semibold text-slate-900" data-testid="dashboard-title">
              Dashboard Administrativo
            </h2>
            <p className="text-slate-600">Métricas e performance da plataforma</p>
          </div>
          
          {/* Notification Bell */}
          <div className="relative" ref={notificationRef}>
            <button
              onClick={toggleNotifications}
              className="relative p-3 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all"
              data-testid="notification-bell"
            >
              <Bell className="h-6 w-6 text-slate-600" />
              {badges.total > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full animate-pulse">
                  {badges.total > 9 ? '9+' : badges.total}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
                  <h3 className="font-semibold text-slate-900">Notificações</h3>
                  <button 
                    onClick={() => setShowNotifications(false)}
                    className="p-1 hover:bg-slate-200 rounded"
                  >
                    <X className="h-4 w-4 text-slate-500" />
                  </button>
                </div>
                
                <div className="max-h-96 overflow-y-auto">
                  {/* Self-Service Pendentes */}
                  {badges.self_registrations > 0 && (
                    <Link 
                      to="/admin/self-registrations"
                      onClick={() => setShowNotifications(false)}
                      className="flex items-center gap-3 p-4 hover:bg-teal-50 border-b border-slate-100 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-teal-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">Cadastros Pendentes</p>
                        <p className="text-sm text-slate-500">{badges.self_registrations} empresa(s) aguardando aprovação</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-400" />
                    </Link>
                  )}

                  {/* Leads Novos */}
                  {badges.leads_novos > 0 && (
                    <Link 
                      to="/crm"
                      onClick={() => setShowNotifications(false)}
                      className="flex items-center gap-3 p-4 hover:bg-blue-50 border-b border-slate-100 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <Users className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">Novos Leads</p>
                        <p className="text-sm text-slate-500">{badges.leads_novos} lead(s) nas últimas 24h</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-400" />
                    </Link>
                  )}

                  {/* Inadimplência */}
                  {badges.inadimplencia > 0 && (
                    <Link 
                      to="/inadimplencia"
                      onClick={() => setShowNotifications(false)}
                      className="flex items-center gap-3 p-4 hover:bg-red-50 border-b border-slate-100 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                        <AlertTriangle className="h-5 w-5 text-red-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">Inadimplência</p>
                        <p className="text-sm text-slate-500">{badges.inadimplencia} empresa(s) inadimplentes</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-400" />
                    </Link>
                  )}

                  {/* Resgates Pendentes */}
                  {badges.resgates > 0 && (
                    <Link 
                      to="/resgates"
                      onClick={() => setShowNotifications(false)}
                      className="flex items-center gap-3 p-4 hover:bg-amber-50 border-b border-slate-100 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                        <DollarSign className="h-5 w-5 text-amber-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">Resgates Pendentes</p>
                        <p className="text-sm text-slate-500">{badges.resgates} resgate(s) para processar</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-400" />
                    </Link>
                  )}

                  {/* Notificações do Sistema */}
                  {badges.notificacoes > 0 && (
                    <Link 
                      to="/admin/emails"
                      onClick={() => setShowNotifications(false)}
                      className="flex items-center gap-3 p-4 hover:bg-purple-50 border-b border-slate-100 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                        <Bell className="h-5 w-5 text-purple-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">Notificações</p>
                        <p className="text-sm text-slate-500">{badges.notificacoes} notificação(ões) não lida(s)</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-400" />
                    </Link>
                  )}

                  {/* Sem notificações */}
                  {badges.total === 0 && (
                    <div className="p-8 text-center">
                      <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="h-8 w-8 text-green-500" />
                      </div>
                      <p className="font-medium text-slate-700">Tudo em dia!</p>
                      <p className="text-sm text-slate-500">Nenhuma notificação pendente</p>
                    </div>
                  )}
                </div>

                {/* Footer do Dropdown */}
                {badges.total > 0 && (
                  <div className="p-3 bg-slate-50 border-t border-slate-100">
                    <p className="text-xs text-center text-slate-500">
                      {badges.total} item(s) pendente(s) no total
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm" data-testid="stat-representantes">
            <div className="flex items-center justify-between mb-2">
              <Users className="h-8 w-8 text-blue-600" />
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">Parceiros</span>
            </div>
            <p className="text-3xl font-bold text-slate-900">{overview.total_representantes || 0}</p>
            <p className="text-sm text-slate-600">Representantes</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm" data-testid="stat-contabilidades">
            <div className="flex items-center justify-between mb-2">
              <Building2 className="h-8 w-8 text-green-600" />
              <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Parceiros</span>
            </div>
            <p className="text-3xl font-bold text-slate-900">{overview.total_contabilidades || 0}</p>
            <p className="text-sm text-slate-600">Contabilidades</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm" data-testid="stat-empresas">
            <div className="flex items-center justify-between mb-2">
              <Briefcase className="h-8 w-8 text-purple-600" />
              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">Clientes</span>
            </div>
            <p className="text-3xl font-bold text-slate-900">{overview.total_empresas || 0}</p>
            <p className="text-sm text-slate-600">Total Empresas</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm" data-testid="stat-receita">
            <div className="flex items-center justify-between mb-2">
              <DollarSign className="h-8 w-8 text-emerald-600" />
              <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">Mês</span>
            </div>
            <p className="text-3xl font-bold text-slate-900">{formatCurrency(financeiro.receita_mes)}</p>
            <p className="text-sm text-slate-600">Receita do Mês</p>
          </div>
        </div>

        {/* Status das Empresas */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-gradient-to-r from-green-500 to-green-600 p-4 rounded-xl text-white">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6" />
              <div>
                <p className="text-2xl font-bold">{overview.empresas_ativas || 0}</p>
                <p className="text-sm text-green-100">Ativas</p>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-xl text-white">
            <div className="flex items-center gap-3">
              <Clock className="h-6 w-6" />
              <div>
                <p className="text-2xl font-bold">{overview.empresas_pendentes || 0}</p>
                <p className="text-sm text-blue-100">Pendentes</p>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 p-4 rounded-xl text-white">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-6 w-6" />
              <div>
                <p className="text-2xl font-bold">{overview.empresas_inadimplentes || 0}</p>
                <p className="text-sm text-yellow-100">Inadimplentes</p>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-red-500 to-red-600 p-4 rounded-xl text-white">
            <div className="flex items-center gap-3">
              <XCircle className="h-6 w-6" />
              <div>
                <p className="text-2xl font-bold">{overview.empresas_bloqueadas || 0}</p>
                <p className="text-sm text-red-100">Bloqueadas</p>
              </div>
            </div>
          </div>
        </div>

        {/* Cadastros e Notificações */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Cadastros */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-600" />
                Cadastros de Empresas
              </h3>
              <span className={`flex items-center gap-1 text-sm font-medium ${
                cadastros.variacao_percentual >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {cadastros.variacao_percentual >= 0 ? (
                  <ArrowUpRight className="h-4 w-4" />
                ) : (
                  <ArrowDownRight className="h-4 w-4" />
                )}
                {cadastros.variacao_percentual || 0}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-2xl font-bold text-blue-700">{cadastros.hoje || 0}</p>
                <p className="text-xs text-blue-600">Hoje</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg">
                <p className="text-2xl font-bold text-green-700">{cadastros.mes_atual || 0}</p>
                <p className="text-xs text-green-600">Este Mês</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-2xl font-bold text-slate-700">{cadastros.mes_anterior || 0}</p>
                <p className="text-xs text-slate-600">Mês Anterior</p>
              </div>
            </div>
            {/* Mini Chart */}
            <div className="h-24 flex items-end gap-1">
              {cadastros.historico_diario?.slice(-15).map((dia, idx) => (
                <div
                  key={idx}
                  className="flex-1 bg-blue-400 hover:bg-blue-500 rounded-t transition-colors"
                  style={{ height: `${Math.max(10, (dia.count / Math.max(...cadastros.historico_diario.map(d => d.count || 1), 1)) * 100)}%` }}
                  title={`${dia.date}: ${dia.count} cadastros`}
                ></div>
              ))}
            </div>
            <p className="text-xs text-slate-500 text-center mt-2">Últimos 15 dias</p>
          </div>

          {/* Notificações */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <Bell className="h-5 w-5 text-purple-600" />
              Notificações Enviadas
            </h3>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="bg-purple-50 p-3 rounded-lg">
                <p className="text-2xl font-bold text-purple-700">{notificacoes.hoje || 0}</p>
                <p className="text-xs text-purple-600">Hoje</p>
              </div>
              <div className="bg-indigo-50 p-3 rounded-lg">
                <p className="text-2xl font-bold text-indigo-700">{notificacoes.mes || 0}</p>
                <p className="text-xs text-indigo-600">Este Mês</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-2xl font-bold text-slate-700">{notificacoes.total || 0}</p>
                <p className="text-xs text-slate-600">Total</p>
              </div>
            </div>
            {/* Por tipo */}
            <div className="space-y-2">
              {notificacoes.por_tipo?.map((tipo, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">{tipo._id || 'Outro'}</span>
                  <span className="text-sm font-medium text-slate-900">{tipo.count}</span>
                </div>
              ))}
              {(!notificacoes.por_tipo || notificacoes.por_tipo.length === 0) && (
                <p className="text-sm text-slate-500 text-center py-4">Nenhuma notificação ainda</p>
              )}
            </div>
          </div>
        </div>

        {/* Leads */}
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-6 rounded-xl text-white mb-8">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Target className="h-5 w-5" />
            Leads Capturados
          </h3>
          <div className="grid md:grid-cols-4 gap-4">
            <div className="bg-white/10 backdrop-blur p-4 rounded-lg">
              <p className="text-3xl font-bold">{leads.empresas || 0}</p>
              <p className="text-sm text-slate-300">Empresas</p>
            </div>
            <div className="bg-white/10 backdrop-blur p-4 rounded-lg">
              <p className="text-3xl font-bold">{leads.contabilidades || 0}</p>
              <p className="text-sm text-slate-300">Contabilidades</p>
            </div>
            <div className="bg-white/10 backdrop-blur p-4 rounded-lg">
              <p className="text-3xl font-bold">{leads.representantes || 0}</p>
              <p className="text-sm text-slate-300">Representantes</p>
            </div>
            <div className="bg-white/10 backdrop-blur p-4 rounded-lg">
              <p className="text-3xl font-bold">{leads.total || 0}</p>
              <p className="text-sm text-slate-300">Total Leads</p>
            </div>
          </div>
        </div>

        {/* Rankings */}
        <Tabs defaultValue="representantes" className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <TabsList className="w-full grid grid-cols-2 bg-slate-100 p-1 rounded-t-xl">
            <TabsTrigger value="representantes" className="flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              Ranking Representantes
            </TabsTrigger>
            <TabsTrigger value="contabilidades" className="flex items-center gap-2">
              <Medal className="h-4 w-4" />
              Ranking Contabilidades
            </TabsTrigger>
          </TabsList>

          <TabsContent value="representantes" className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">#</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">Representante</th>
                    <th className="text-center p-3 text-sm font-semibold text-slate-600">Contabilidades</th>
                    <th className="text-center p-3 text-sm font-semibold text-slate-600">Empresas na Rede</th>
                    <th className="text-center p-3 text-sm font-semibold text-slate-600">Empresas Ativas</th>
                    <th className="text-right p-3 text-sm font-semibold text-slate-600">Receita Estimada</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics?.ranking_representantes?.map((rep, idx) => (
                    <tr key={rep.id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-3">
                        {idx === 0 ? <Trophy className="h-5 w-5 text-yellow-500" /> :
                         idx === 1 ? <Medal className="h-5 w-5 text-slate-400" /> :
                         idx === 2 ? <Award className="h-5 w-5 text-amber-700" /> :
                         <span className="text-slate-500">{idx + 1}</span>}
                      </td>
                      <td className="p-3">
                        <p className="font-medium text-slate-900">{rep.name}</p>
                        <p className="text-xs text-slate-500">{rep.email}</p>
                      </td>
                      <td className="p-3 text-center">
                        <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-sm font-medium">
                          {rep.total_contabilidades}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-sm font-medium">
                          {rep.total_empresas_rede}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-sm font-medium">
                          {rep.empresas_ativas}
                        </span>
                      </td>
                      <td className="p-3 text-right font-semibold text-emerald-600">
                        {formatCurrency(rep.receita_estimada)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(!metrics?.ranking_representantes || metrics.ranking_representantes.length === 0) && (
                <div className="text-center py-8 text-slate-500">
                  Nenhum representante cadastrado ainda
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="contabilidades" className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">#</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">Contabilidade</th>
                    <th className="text-left p-3 text-sm font-semibold text-slate-600">Cidade/UF</th>
                    <th className="text-center p-3 text-sm font-semibold text-slate-600">Total Empresas</th>
                    <th className="text-center p-3 text-sm font-semibold text-slate-600">Empresas Ativas</th>
                    <th className="text-right p-3 text-sm font-semibold text-slate-600">Receita Estimada</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics?.ranking_contabilidades?.map((cont, idx) => (
                    <tr key={cont.id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-3">
                        {idx === 0 ? <Trophy className="h-5 w-5 text-yellow-500" /> :
                         idx === 1 ? <Medal className="h-5 w-5 text-slate-400" /> :
                         idx === 2 ? <Award className="h-5 w-5 text-amber-700" /> :
                         <span className="text-slate-500">{idx + 1}</span>}
                      </td>
                      <td className="p-3">
                        <p className="font-medium text-slate-900">{cont.name}</p>
                        <p className="text-xs text-slate-500">{cont.email}</p>
                      </td>
                      <td className="p-3 text-slate-600">
                        {cont.city || 'N/A'}/{cont.state || 'N/A'}
                      </td>
                      <td className="p-3 text-center">
                        <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-sm font-medium">
                          {cont.total_empresas}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-sm font-medium">
                          {cont.empresas_ativas}
                        </span>
                      </td>
                      <td className="p-3 text-right font-semibold text-emerald-600">
                        {formatCurrency(cont.receita_estimada)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(!metrics?.ranking_contabilidades || metrics.ranking_contabilidades.length === 0) && (
                <div className="text-center py-8 text-slate-500">
                  Nenhuma contabilidade cadastrada ainda
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Métricas por Localização - EPIC 3 */}
        <div className="mt-8 grid md:grid-cols-2 gap-6">
          {/* Empresas por UF */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <MapPin className="h-5 w-5 text-blue-600" />
              Empresas por Estado
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {locationMetrics?.empresas_por_uf?.map((uf, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700 w-8">{uf._id || 'N/A'}</span>
                    <div className="flex-1 bg-slate-200 rounded-full h-2 w-24">
                      <div 
                        className="bg-blue-500 h-2 rounded-full" 
                        style={{ width: `${(uf.total / Math.max(...(locationMetrics?.empresas_por_uf?.map(u => u.total) || [1]))) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-600">{uf.total} total</span>
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">{uf.ativas} ativas</span>
                    {uf.inadimplentes > 0 && (
                      <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded">{uf.inadimplentes} inad.</span>
                    )}
                  </div>
                </div>
              ))}
              {(!locationMetrics?.empresas_por_uf || locationMetrics.empresas_por_uf.length === 0) && (
                <p className="text-sm text-slate-500 text-center py-4">Nenhuma empresa com estado cadastrado</p>
              )}
            </div>
          </div>

          {/* Top Cidades */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <Building2 className="h-5 w-5 text-purple-600" />
              Top 10 Cidades
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {locationMetrics?.top_cidades?.map((cidade, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 flex items-center justify-center bg-purple-100 text-purple-700 rounded-full text-xs font-bold">
                      {idx + 1}
                    </span>
                    <span className="font-medium text-slate-700">{cidade.city}/{cidade.state}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-600">{cidade.total} empresas</span>
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">{cidade.ativas} ativas</span>
                  </div>
                </div>
              ))}
              {(!locationMetrics?.top_cidades || locationMetrics.top_cidades.length === 0) && (
                <p className="text-sm text-slate-500 text-center py-4">Nenhuma cidade cadastrada</p>
              )}
            </div>
          </div>
        </div>

        {/* Parceiros e Contabilidades por UF */}
        <div className="mt-6 grid md:grid-cols-2 gap-6">
          {/* Parceiros por UF */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <Handshake className="h-5 w-5 text-teal-600" />
              Parceiros por Estado
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {locationMetrics?.parceiros_por_uf?.map((uf, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                  <span className="font-bold text-slate-700">{uf._id || 'N/A'}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-600">{uf.total} total</span>
                    <span className="text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded">{uf.aprovados} aprovados</span>
                  </div>
                </div>
              ))}
              {(!locationMetrics?.parceiros_por_uf || locationMetrics.parceiros_por_uf.length === 0) && (
                <p className="text-sm text-slate-500 text-center py-4">Nenhum parceiro com estado cadastrado</p>
              )}
            </div>
          </div>

          {/* Contabilidades por UF */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <Scale className="h-5 w-5 text-amber-600" />
              Contabilidades por Estado
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {locationMetrics?.contabilidades_por_uf?.map((uf, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                  <span className="font-bold text-slate-700">{uf._id || 'N/A'}</span>
                  <span className="text-sm font-medium text-slate-600">{uf.total} contabilidades</span>
                </div>
              ))}
              {(!locationMetrics?.contabilidades_por_uf || locationMetrics.contabilidades_por_uf.length === 0) && (
                <p className="text-sm text-slate-500 text-center py-4">Nenhuma contabilidade com estado cadastrado</p>
              )}
            </div>
          </div>
        </div>

        {/* Últimos Eventos */}
        <div className="mt-8 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-4">
            <Activity className="h-5 w-5 text-blue-600" />
            Últimos Eventos do Sistema
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {metrics?.ultimos_eventos?.map((evento, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className={`w-2 h-2 rounded-full ${
                    evento.type === 'empresa_cadastrada' ? 'bg-green-500' :
                    evento.type === 'pagamento' ? 'bg-blue-500' :
                    evento.type === 'bloqueio' ? 'bg-red-500' :
                    'bg-slate-400'
                  }`}></span>
                  <span className="text-sm text-slate-700">{evento.message}</span>
                </div>
                <span className="text-xs text-slate-500">
                  {new Date(evento.created_at).toLocaleString('pt-BR')}
                </span>
              </div>
            ))}
            {(!metrics?.ultimos_eventos || metrics.ultimos_eventos.length === 0) && (
              <p className="text-sm text-slate-500 text-center py-4">Nenhum evento registrado</p>
            )}
          </div>
        </div>

        {/* Link para NR-1 */}
        {/* Banner NR-1 - Funcionalidade em desenvolvimento */}
        {/* TODO: Criar página AdminAvaliacoesNR1 para gestão de avaliações psicossociais */}
      </div>
    </div>
  );
}

export default DashboardAdmin;

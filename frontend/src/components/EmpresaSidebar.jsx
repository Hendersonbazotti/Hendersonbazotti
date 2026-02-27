import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { 
  BarChart3, Building2, Users, Settings, GraduationCap, Heart, Brain, 
  Lightbulb, BookOpen, UserCheck, FileText, ClipboardList, Calendar, 
  CreditCard, LogOut, Eye, Lock, FolderOpen, Route, Archive, UserCog
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NR1Logo } from '@/components/NR1Logo';
import NotificationBell from '@/components/NotificationBell';
import { TutorialButton } from '@/components/Tutorial';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function EmpresaSidebar() {
  const { user, logout, token } = useAuth();
  const location = useLocation();
  const [pendingApprovals, setPendingApprovals] = useState(0);
  
  const empresaId = user?.empresa_id || user?.tenant_id;
  const isTrial = user?.is_trial || false;
  const trialDaysLeft = user?.trial_days_left ?? null;
  const isTrialExpired = isTrial && trialDaysLeft !== null && trialDaysLeft <= 0;
  const isReadOnly = isTrial;
  const isBlocked = isTrialExpired;

  // Fetch pending approvals
  useEffect(() => {
    const fetchPendingApprovals = async () => {
      if (!empresaId || !token) return;
      try {
        const res = await axios.get(`${API}/portal-colaborador/pendentes/${empresaId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const total = (res.data.colaboradores?.length || 0) + (res.data.familiares?.length || 0);
        setPendingApprovals(total);
      } catch (error) {
        console.log('Erro ao buscar pendentes:', error);
      }
    };
    fetchPendingApprovals();
    const interval = setInterval(fetchPendingApprovals, 30000);
    return () => clearInterval(interval);
  }, [empresaId, token]);

  const isActive = (path) => location.pathname === path;
  const isActiveGroup = (paths) => paths.some(p => location.pathname.startsWith(p));

  const handleBlockedClick = (e) => {
    if (isBlocked || isReadOnly) {
      e.preventDefault();
      if (isReadOnly) {
        // Toast handled by component using this
      }
    }
  };

  const linkClass = (path, blocked = false) => {
    const base = `flex items-center px-4 py-2 rounded text-slate-300 hover:text-white`;
    const active = isActive(path) ? 'bg-slate-800 text-white' : 'hover:bg-slate-800';
    const blockedStyle = (blocked && (isBlocked || isReadOnly)) ? 'opacity-50 cursor-not-allowed' : '';
    return `${base} ${active} ${blockedStyle}`;
  };

  return (
    <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white flex flex-col">
      <div className="p-6 flex-shrink-0">
        <div className="flex items-center justify-between mb-6">
          <NR1Logo />
          <div className="flex items-center gap-1">
            <NotificationBell />
            <TutorialButton dashboardType="empresa" variant="icon" />
          </div>
        </div>
        
        {/* Trial Badge */}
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
        <nav className="space-y-1 pb-4">
          {/* Principal */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-2 pb-2 font-semibold">Principal</p>
          <Link 
            to="/dashboard/empresa" 
            className={linkClass('/dashboard/empresa')}
            data-testid="sidebar-dashboard"
          >
            <BarChart3 className="h-4 w-4 mr-2 text-teal-400" />
            Dashboard
          </Link>

          {/* Configurações */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2 font-semibold">Configurações</p>
          <Link 
            to="/empresa/configuracoes" 
            className={linkClass('/empresa/configuracoes', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-configurar-empresa"
          >
            <Settings className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Configurar Empresa
          </Link>
          <Link 
            to="/empresa/colaboradores" 
            className={linkClass('/empresa/colaboradores', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-gestao-funcionarios"
          >
            <Users className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Gestão de Funcionários
          </Link>
          <Link 
            to="/dashboard/empresa/gestao-usuarios" 
            className={linkClass('/dashboard/empresa/gestao-usuarios', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-gestao-usuarios"
          >
            <UserCog className="h-4 w-4 mr-2 text-amber-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Gestão de Usuários
          </Link>

          {/* Treinamentos */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2 font-semibold">Treinamentos</p>
          <Link 
            to="/dashboard/empresa/treinamento-gestores" 
            className={linkClass('/dashboard/empresa/treinamento-gestores', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-treinamento-gestores"
          >
            <GraduationCap className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Treinamento de Gestores
          </Link>
          <Link 
            to={`/empresa/${empresaId}/treinamentos`}
            className={linkClass(`/empresa/${empresaId}/treinamentos`, true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-treinamento-colaboradores"
          >
            <GraduationCap className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Treinamento de Colaboradores
          </Link>
          <Link 
            to="/empresa/telemedicina" 
            className={linkClass('/empresa/telemedicina', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-ver-planos"
          >
            <Heart className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Ver Planos (Telemedicina)
          </Link>

          {/* Avaliação NR-1 */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2 font-semibold">Avaliação NR-1</p>
          <Link 
            to="/empresa/nr1/avaliacao" 
            className={linkClass('/empresa/nr1/avaliacao', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-modulo-nr1"
          >
            <Brain className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Módulo NR-1
          </Link>
          <Link 
            to="/empresa/biblioteca-acoes" 
            className={linkClass('/empresa/biblioteca-acoes')}
            data-testid="sidebar-biblioteca-acoes"
          >
            <Lightbulb className="h-4 w-4 mr-2 text-teal-400" />
            Biblioteca de Ações
          </Link>

          {/* Telemedicina */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2 font-semibold">Telemedicina</p>
          <Link 
            to="/empresa/colaboradores" 
            className={linkClass('/empresa/colaboradores', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-colaboradores-tele"
          >
            <Heart className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Colaboradores
          </Link>
          <Link 
            to="/dashboard/empresa/aprovacoes-portal" 
            className={`${linkClass('/dashboard/empresa/aprovacoes-portal')} justify-between`}
            data-testid="sidebar-aprovacoes-portal"
          >
            <div className="flex items-center">
              <UserCheck className="h-4 w-4 mr-2 text-teal-400" />
              Aprovações Portal
            </div>
            {pendingApprovals > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                {pendingApprovals > 99 ? '99+' : pendingApprovals}
              </span>
            )}
          </Link>

          {/* Evidências RH */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2 font-semibold">Evidências NR-1</p>
          <Link 
            to="/dashboard/empresa/evidencias" 
            className={linkClass('/dashboard/empresa/evidencias', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-central-evidencias"
          >
            <FolderOpen className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Central de Evidências
          </Link>
          <Link 
            to="/dashboard/empresa/politicas" 
            className={linkClass('/dashboard/empresa/politicas', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-politicas"
          >
            <FileText className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Políticas & Comunicados
          </Link>
          <Link 
            to="/dashboard/empresa/plano-acao" 
            className={linkClass('/dashboard/empresa/plano-acao', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-plano-acao"
          >
            <ClipboardList className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Plano de Ação
          </Link>
          <Link 
            to="/empresa/reunioes" 
            className={linkClass('/empresa/reunioes', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-reunioes"
          >
            <Calendar className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Reuniões & Atas
          </Link>
          <Link 
            to="/dashboard/empresa/biblioteca-evidencias" 
            className={linkClass('/dashboard/empresa/biblioteca-evidencias', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-biblioteca-evidencias"
          >
            <FolderOpen className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Biblioteca de Evidências
          </Link>
          <Link 
            to="/dashboard/empresa/trilhas-evidencias" 
            className={linkClass('/dashboard/empresa/trilhas-evidencias', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-trilhas-evidencias"
          >
            <Route className="h-4 w-4 mr-2 text-purple-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Trilhas Automatizadas
          </Link>
          <Link 
            to="/dashboard/empresa/arquivo-campanhas" 
            className={`${linkClass('/dashboard/empresa/arquivo-campanhas', true)} bg-teal-600/20 border border-teal-500/30`}
            onClick={handleBlockedClick}
            data-testid="sidebar-arquivo-campanhas"
          >
            <Archive className="h-4 w-4 mr-2 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Arquivo de Campanhas
          </Link>

          {/* Financeiro */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2 font-semibold">Financeiro</p>
          <Link 
            to="/empresa/financeiro" 
            className={linkClass('/empresa/financeiro')}
            data-testid="sidebar-financeiro"
          >
            <CreditCard className="h-4 w-4 mr-2 text-teal-400" />
            Financeiro
          </Link>
        </nav>
      </div>

      {/* User Info & Logout */}
      <div className="p-6 border-t border-slate-700 flex-shrink-0">
        <div className="mb-4">
          <p className="text-sm text-slate-400">Logado como:</p>
          <p className="font-semibold truncate">{user?.name}</p>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
        </div>
        <Button 
          onClick={logout} 
          variant="outline" 
          className="w-full text-white border-slate-700 hover:bg-slate-800"
          data-testid="sidebar-logout"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sair
        </Button>
      </div>
    </div>
  );
}

export default EmpresaSidebar;

import React, { useEffect, useRef, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { 
  Settings, Users, UserCog, Megaphone, GraduationCap, BookOpen,
  Lightbulb, FolderOpen, ClipboardCheck, FileInput, Archive,
  FileText, Calendar, CreditCard, LogOut, Eye, Lock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NR1Logo } from '@/components/NR1Logo';

// Chave para persistir scroll position
const SIDEBAR_SCROLL_KEY = 'empresaSidebarScrollTop';

function EmpresaSidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const scrollContainerRef = useRef(null);
  const activeItemRef = useRef(null);
  
  const empresaId = user?.empresa_id || user?.tenant_id;
  const isTrial = user?.is_trial || false;
  const trialDaysLeft = user?.trial_days_left ?? null;
  const isTrialExpired = isTrial && trialDaysLeft !== null && trialDaysLeft <= 0;
  const isReadOnly = isTrial;
  const isBlocked = isTrialExpired;

  const isActive = (path) => location.pathname === path;

  // Restaurar scroll position ao montar
  useEffect(() => {
    const savedScroll = sessionStorage.getItem(SIDEBAR_SCROLL_KEY);
    if (savedScroll && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = parseInt(savedScroll, 10);
    }
  }, []);

  // Garantir que item ativo fique visível quando a rota mudar
  useEffect(() => {
    if (activeItemRef.current) {
      // Pequeno delay para garantir que o DOM atualizou
      setTimeout(() => {
        activeItemRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 100);
    }
  }, [location.pathname]);

  // Salvar scroll position com throttle
  const handleScroll = useCallback(() => {
    if (scrollContainerRef.current) {
      sessionStorage.setItem(SIDEBAR_SCROLL_KEY, scrollContainerRef.current.scrollTop.toString());
    }
  }, []);

  // Throttle para performance
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          handleScroll();
          ticking = false;
        });
        ticking = true;
      }
    };

    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, [handleScroll]);

  const handleBlockedClick = (e) => {
    if (isBlocked || isReadOnly) {
      e.preventDefault();
    }
  };

  // Classes para hover e estado ativo com faixa de destaque
  const linkClass = (path, blocked = false) => {
    const isCurrentActive = isActive(path);
    const base = `flex items-center px-4 py-2 text-sm transition-all duration-150 ease-in-out -mx-4 px-4`;
    
    // Estado ativo: faixa permanente
    const activeStyle = isCurrentActive 
      ? 'bg-slate-700/80 text-white font-medium border-l-2 border-teal-400' 
      : 'text-slate-300 border-l-2 border-transparent';
    
    // Hover: faixa cinza clara
    const hoverStyle = !isCurrentActive 
      ? 'hover:bg-slate-800/60 hover:text-white hover:border-l-2 hover:border-slate-500' 
      : '';
    
    const blockedStyle = (blocked && (isBlocked || isReadOnly)) ? 'opacity-50 cursor-not-allowed' : '';
    
    return `${base} ${activeStyle} ${hoverStyle} ${blockedStyle}`;
  };

  // Renderizar link com ref condicional para item ativo
  const renderLink = (to, icon, label, blocked = false, testId) => {
    const Icon = icon;
    const isCurrentActive = isActive(to);
    
    return (
      <Link 
        to={to} 
        className={linkClass(to, blocked)}
        onClick={handleBlockedClick}
        data-testid={testId}
        ref={isCurrentActive ? activeItemRef : null}
      >
        <Icon className="h-4 w-4 mr-3 flex-shrink-0" style={{ color: 'inherit' }} />
        {(blocked && (isBlocked || isReadOnly)) && <Lock className="h-3 w-3 mr-1 flex-shrink-0" />}
        <span className="truncate">{label}</span>
      </Link>
    );
  };

  return (
    <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white flex flex-col">
      {/* TOPO: Apenas Logo NR-1 SOCIAL (sem sino, sem tutorial) */}
      <div className="p-6 flex-shrink-0">
        <div className="flex items-center justify-center mb-4">
          <NR1Logo />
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
      
      <div className="flex-1 overflow-y-auto px-4">
        <nav className="space-y-1 pb-4">
          
          {/* ===== 1. CONFIGURAÇÕES DA EMPRESA ===== */}
          <Link 
            to="/empresa/configuracoes" 
            className={linkClass('/empresa/configuracoes', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-configuracoes"
          >
            <Settings className="h-4 w-4 mr-3 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Configurações da Empresa
          </Link>

          {/* ===== 2. GESTÃO DE COLABORADORES ===== */}
          <Link 
            to="/dashboard/empresa/colaboradores" 
            className={linkClass('/dashboard/empresa/colaboradores', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-gestao-colaboradores"
          >
            <Users className="h-4 w-4 mr-3 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Gestão de Colaboradores
          </Link>

          {/* ===== 3. GESTÃO DE USUÁRIO ===== */}
          <Link 
            to="/dashboard/empresa/gestao-usuarios" 
            className={linkClass('/dashboard/empresa/gestao-usuarios', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-gestao-usuarios"
          >
            <UserCog className="h-4 w-4 mr-3 text-amber-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Gestão de Usuário
          </Link>

          {/* ===== 4. PORTAL DO COLABORADOR ===== */}
          <Link 
            to="/dashboard/empresa/portal-colaborador" 
            className={linkClass('/dashboard/empresa/portal-colaborador', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-portal-colaborador"
          >
            <Megaphone className="h-4 w-4 mr-3 text-purple-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Portal do Colaborador
          </Link>

          {/* ===== 5. TREINAMENTO DE GESTORES ===== */}
          <Link 
            to="/dashboard/empresa/treinamento-gestores" 
            className={linkClass('/dashboard/empresa/treinamento-gestores', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-treinamento-gestores"
          >
            <GraduationCap className="h-4 w-4 mr-3 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Treinamento de Gestores
          </Link>

          {/* ===== 6. ENTENDENDO A METODOLOGIA ===== */}
          <Link 
            to="/dashboard/empresa/metodologia" 
            className={linkClass('/dashboard/empresa/metodologia')}
            data-testid="sidebar-metodologia"
          >
            <BookOpen className="h-4 w-4 mr-3 text-blue-400" />
            Entendendo a Metodologia
          </Link>

          {/* ===== 7. BIBLIOTECA DE AÇÕES ===== */}
          <Link 
            to="/empresa/biblioteca-acoes" 
            className={linkClass('/empresa/biblioteca-acoes')}
            data-testid="sidebar-biblioteca-acoes"
          >
            <Lightbulb className="h-4 w-4 mr-3 text-yellow-400" />
            Biblioteca de Ações
          </Link>

          {/* ===== 8. BIBLIOTECA DE EVIDÊNCIAS ===== */}
          <Link 
            to="/dashboard/empresa/biblioteca-evidencias" 
            className={linkClass('/dashboard/empresa/biblioteca-evidencias', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-biblioteca-evidencias"
          >
            <FolderOpen className="h-4 w-4 mr-3 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Biblioteca de Evidências
          </Link>

          {/* ===== 9. CAMPANHA AVALIAÇÃO DE RISCO ===== */}
          <Link 
            to="/empresa/nr1/avaliacao" 
            className={linkClass('/empresa/nr1/avaliacao', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-campanha-avaliacao"
          >
            <ClipboardCheck className="h-4 w-4 mr-3 text-red-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Campanha Avaliação de Risco
          </Link>

          {/* ===== 10. DOCUMENTOS EM TRÂNSITO ===== */}
          <Link 
            to="/dashboard/empresa/documentos-transito" 
            className={linkClass('/dashboard/empresa/documentos-transito', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-documentos-transito"
          >
            <FileInput className="h-4 w-4 mr-3 text-orange-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Documentos em Trânsito
          </Link>

          {/* ===== 11. CAMPANHAS/EVIDÊNCIAS/TRILHAS (ARQUIVO) ===== */}
          <Link 
            to="/dashboard/empresa/arquivo-campanhas" 
            className={linkClass('/dashboard/empresa/arquivo-campanhas', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-arquivo-campanhas"
          >
            <Archive className="h-4 w-4 mr-3 text-green-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Campanhas/Evidências/Trilhas
          </Link>

          {/* ===== 12. CENTRAL DE EVIDÊNCIAS (INTOCADA) ===== */}
          <Link 
            to="/dashboard/empresa/evidencias" 
            className={linkClass('/dashboard/empresa/evidencias', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-central-evidencias"
          >
            <FolderOpen className="h-4 w-4 mr-3 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Central de Evidências
          </Link>

          {/* ===== 13. POLÍTICAS E COMUNICADOS (INTOCADA) ===== */}
          <Link 
            to="/dashboard/empresa/politicas" 
            className={linkClass('/dashboard/empresa/politicas', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-politicas"
          >
            <FileText className="h-4 w-4 mr-3 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Políticas e Comunicados
          </Link>

          {/* ===== 14. REUNIÕES E ATAS (INTOCADA) ===== */}
          <Link 
            to="/empresa/reunioes" 
            className={linkClass('/empresa/reunioes', true)}
            onClick={handleBlockedClick}
            data-testid="sidebar-reunioes"
          >
            <Calendar className="h-4 w-4 mr-3 text-teal-400" />
            {(isBlocked || isReadOnly) && <Lock className="h-3 w-3 mr-1" />}
            Reuniões e Atas
          </Link>

          {/* ===== 15. FINANCEIRO (INTOCADA) ===== */}
          <Link 
            to="/empresa/financeiro" 
            className={linkClass('/empresa/financeiro')}
            data-testid="sidebar-financeiro"
          >
            <CreditCard className="h-4 w-4 mr-3 text-teal-400" />
            Financeiro
          </Link>

        </nav>
      </div>

      {/* User Info & Logout */}
      <div className="p-4 border-t border-slate-700 flex-shrink-0">
        <div className="mb-3">
          <p className="text-xs text-slate-400">Logado como:</p>
          <p className="font-semibold text-sm truncate">{user?.name}</p>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
        </div>
        <Button 
          onClick={logout} 
          variant="outline" 
          size="sm"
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

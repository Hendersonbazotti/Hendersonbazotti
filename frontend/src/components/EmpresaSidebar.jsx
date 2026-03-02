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
  const renderLink = (to, icon, label, blocked = false, testId, iconColor = 'text-teal-400') => {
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
        <Icon className={`h-4 w-4 mr-3 flex-shrink-0 ${iconColor}`} />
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
      
      <div className="flex-1 overflow-y-auto px-4" ref={scrollContainerRef}>
        <nav className="space-y-0.5 pb-4">
          
          {/* ===== 1. CONFIGURAÇÕES DA EMPRESA ===== */}
          {renderLink('/empresa/configuracoes', Settings, 'Configurações da Empresa', true, 'sidebar-configuracoes', 'text-teal-400')}

          {/* ===== 2. GESTÃO DE COLABORADORES ===== */}
          {renderLink('/dashboard/empresa/colaboradores', Users, 'Gestão de Colaboradores', true, 'sidebar-gestao-colaboradores', 'text-teal-400')}

          {/* ===== 3. GESTÃO DE USUÁRIO ===== */}
          {renderLink('/dashboard/empresa/gestao-usuarios', UserCog, 'Gestão de Usuário', true, 'sidebar-gestao-usuarios', 'text-amber-400')}

          {/* ===== 4. PORTAL DO COLABORADOR ===== */}
          {renderLink('/dashboard/empresa/portal-colaborador', Megaphone, 'Portal do Colaborador', true, 'sidebar-portal-colaborador', 'text-purple-400')}

          {/* ===== 5. TREINAMENTO DE GESTORES ===== */}
          {renderLink('/dashboard/empresa/treinamento-gestores', GraduationCap, 'Treinamento de Gestores', true, 'sidebar-treinamento-gestores', 'text-teal-400')}

          {/* ===== 6. ENTENDENDO A METODOLOGIA ===== */}
          {renderLink('/dashboard/empresa/metodologia', BookOpen, 'Entendendo a Metodologia', false, 'sidebar-metodologia', 'text-blue-400')}

          {/* ===== 7. BIBLIOTECA DE AÇÕES ===== */}
          {renderLink('/empresa/biblioteca-acoes', Lightbulb, 'Biblioteca de Ações', false, 'sidebar-biblioteca-acoes', 'text-yellow-400')}

          {/* ===== 8. BIBLIOTECA DE EVIDÊNCIAS ===== */}
          {renderLink('/dashboard/empresa/biblioteca-evidencias', FolderOpen, 'Biblioteca de Evidências', true, 'sidebar-biblioteca-evidencias', 'text-teal-400')}

          {/* ===== 9. CAMPANHA AVALIAÇÃO DE RISCO ===== */}
          {renderLink('/empresa/nr1/avaliacao', ClipboardCheck, 'Campanha Avaliação de Risco', true, 'sidebar-campanha-avaliacao', 'text-red-400')}

          {/* ===== 10. DOCUMENTOS EM TRÂNSITO ===== */}
          {renderLink('/dashboard/empresa/documentos-transito', FileInput, 'Documentos em Trânsito', true, 'sidebar-documentos-transito', 'text-orange-400')}

          {/* ===== 11. CAMPANHAS/EVIDÊNCIAS/TRILHAS (ARQUIVO) ===== */}
          {renderLink('/dashboard/empresa/arquivo-campanhas', Archive, 'Campanhas/Evidências/Trilhas', true, 'sidebar-arquivo-campanhas', 'text-green-400')}

          {/* ===== 12. CENTRAL DE EVIDÊNCIAS (INTOCADA) ===== */}
          {renderLink('/dashboard/empresa/evidencias', FolderOpen, 'Central de Evidências', true, 'sidebar-central-evidencias', 'text-teal-400')}

          {/* ===== 13. POLÍTICAS E COMUNICADOS (INTOCADA) ===== */}
          {renderLink('/dashboard/empresa/politicas', FileText, 'Políticas e Comunicados', true, 'sidebar-politicas', 'text-teal-400')}

          {/* ===== 14. REUNIÕES E ATAS (INTOCADA) ===== */}
          {renderLink('/empresa/reunioes', Calendar, 'Reuniões e Atas', true, 'sidebar-reunioes', 'text-teal-400')}

          {/* ===== 15. FINANCEIRO (INTOCADA) ===== */}
          {renderLink('/empresa/financeiro', CreditCard, 'Financeiro', false, 'sidebar-financeiro', 'text-teal-400')}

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

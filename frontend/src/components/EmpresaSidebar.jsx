import React, { useEffect, useRef, useCallback, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { 
  Settings, Users, UserCog, Megaphone, GraduationCap, BookOpen,
  Lightbulb, FolderOpen, ClipboardCheck, FileInput, Archive,
  FileText, Calendar, CreditCard, LogOut, Eye, Lock, Sparkles, Layers, TrendingUp, LayoutDashboard, Stethoscope
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NR1Logo } from '@/components/NR1Logo';

// Chaves para persistência
const SIDEBAR_SCROLL_KEY = 'empresaSidebarScrollTop';
const SIDEBAR_SELECTED_KEY = 'empresaSidebarSelectedKey';

// Lista de todas as rotas do sidebar para verificação
const SIDEBAR_ROUTES = [
  '/empresa/configuracoes',
  '/dashboard/empresa/colaboradores',
  '/dashboard/empresa/gestao-usuarios',
  '/dashboard/empresa/portal-colaborador',
  '/dashboard/empresa/treinamento-gestores',
  '/dashboard/empresa/painel-rh',
  '/dashboard/empresa/tendencias',
  '/dashboard/empresa/executivo',
  '/dashboard/empresa/processo-telemedicina',
  '/dashboard/empresa/telemedicina-cadastros',
  '/dashboard/empresa/metodologia',
  '/empresa/biblioteca-acoes',
  '/dashboard/empresa/biblioteca-evidencias',
  '/empresa/nr1/avaliacao',
  '/dashboard/empresa/documentos-transito',
  '/dashboard/empresa/arquivo-campanhas',
  '/dashboard/empresa/evidencias',
  '/dashboard/empresa/politicas',
  '/dashboard/empresa/atas',
  '/empresa/financeiro',
  '/dashboard/empresa/campanha-passo-a-passo',
];

function EmpresaSidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const scrollContainerRef = useRef(null);
  const activeItemRef = useRef(null);
  
  // Estado para o item selecionado persistente
  const [selectedPath, setSelectedPath] = useState(() => {
    // Inicializar com o valor salvo ou a rota atual se corresponder ao sidebar
    const saved = sessionStorage.getItem(SIDEBAR_SELECTED_KEY);
    if (saved && SIDEBAR_ROUTES.includes(saved)) {
      return saved;
    }
    // Se a rota atual é do sidebar, usar ela
    if (SIDEBAR_ROUTES.includes(location.pathname)) {
      return location.pathname;
    }
    return saved || null;
  });
  
  const empresaId = user?.empresa_id || user?.tenant_id;
  const isTrial = user?.is_trial || false;
  const trialDaysLeft = user?.trial_days_left ?? null;
  const isTrialExpired = isTrial && trialDaysLeft !== null && trialDaysLeft <= 0;
  const isReadOnly = isTrial;
  const isBlocked = isTrialExpired;

  // Verificar se a rota atual corresponde a um item do sidebar
  const isRouteInSidebar = (path) => SIDEBAR_ROUTES.includes(path);

  // Determinar qual item está "ativo" (selecionado)
  // Prioridade: rota atual se estiver no sidebar, senão o último selecionado
  const getActiveItem = () => {
    if (isRouteInSidebar(location.pathname)) {
      return location.pathname;
    }
    return selectedPath;
  };

  const activeItem = getActiveItem();

  // Atualizar seleção quando a rota mudar para uma rota do sidebar
  useEffect(() => {
    if (isRouteInSidebar(location.pathname)) {
      setSelectedPath(location.pathname);
      sessionStorage.setItem(SIDEBAR_SELECTED_KEY, location.pathname);
    }
  }, [location.pathname]);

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
      setTimeout(() => {
        activeItemRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 100);
    }
  }, [activeItem]);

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

  // Handler para clique em item do sidebar
  // No modo demo (is_demo), permitir navegação mas mostrar feedback em ações
  const handleItemClick = (path, e) => {
    // Em modo demo, permitir navegação livre
    if (user?.is_demo) {
      // Permitir navegação - não bloquear
      setSelectedPath(path);
      sessionStorage.setItem(SIDEBAR_SELECTED_KEY, path);
      return;
    }
    
    // Para trial expirado ou bloqueado, bloquear navegação
    if (isBlocked) {
      e.preventDefault();
      return;
    }
    
    // Atualizar seleção
    setSelectedPath(path);
    sessionStorage.setItem(SIDEBAR_SELECTED_KEY, path);
  };

  // Classes para hover e estado ativo com faixa de destaque
  const linkClass = (path, blocked = false) => {
    const isCurrentActive = activeItem === path;
    const base = `flex items-center px-4 py-2 text-sm transition-all duration-150 ease-in-out -mx-4 px-4`;
    
    // Estado ativo/selecionado: faixa permanente
    const activeStyle = isCurrentActive 
      ? 'bg-slate-700/80 text-white font-medium border-l-2 border-teal-400' 
      : 'text-slate-300 border-l-2 border-transparent';
    
    // Hover: faixa cinza clara (apenas para itens não ativos)
    const hoverStyle = !isCurrentActive 
      ? 'hover:bg-slate-800/60 hover:text-white hover:border-l-2 hover:border-slate-500' 
      : '';
    
    // No modo demo, nunca mostrar como bloqueado (permitir navegação visual livre)
    const isUserDemo = user?.is_demo === true;
    const blockedStyle = (blocked && (isBlocked || (isReadOnly && !isUserDemo))) ? 'opacity-50 cursor-not-allowed' : '';
    
    return `${base} ${activeStyle} ${hoverStyle} ${blockedStyle}`;
  };

  // Renderizar link com ref condicional para item ativo
  const renderLink = (to, icon, label, blocked = false, testId, iconColor = 'text-teal-400') => {
    const Icon = icon;
    const isCurrentActive = activeItem === to;
    const isUserDemo = user?.is_demo === true;
    // No modo demo, não mostrar cadeado (navegação é livre)
    const showLock = blocked && (isBlocked || (isReadOnly && !isUserDemo));
    
    return (
      <Link 
        to={to} 
        className={linkClass(to, blocked)}
        onClick={(e) => handleItemClick(to, e)}
        data-testid={testId}
        ref={isCurrentActive ? activeItemRef : null}
      >
        <Icon className={`h-4 w-4 mr-3 flex-shrink-0 ${iconColor}`} />
        {showLock && <Lock className="h-3 w-3 mr-1 flex-shrink-0" />}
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
        {isTrial && !user?.is_demo && (
          <div className="mb-4 px-3 py-2 bg-blue-500/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-blue-400">
              <Eye className="w-4 h-4" />
              <span className="text-sm font-medium">Modo Visualização</span>
            </div>
          </div>
        )}
        
        {/* Demo Badge */}
        {user?.is_demo && (
          <div className="mb-4 px-3 py-2 bg-teal-500/20 border border-teal-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-teal-400">
              <Eye className="w-4 h-4" />
              <span className="text-sm font-medium">Modo Demonstração</span>
            </div>
            <p className="text-xs text-teal-300/70 mt-1">Navegue livremente</p>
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

          {/* ===== 5.1 PAINEL ADMIN RH ===== */}
          {renderLink('/dashboard/empresa/painel-rh', Layers, 'Painel Admin RH', true, 'sidebar-painel-rh', 'text-indigo-400')}

          {/* ===== 5.2 TENDÊNCIAS E ANÁLISES ===== */}
          {renderLink('/dashboard/empresa/tendencias', TrendingUp, 'Tendências e Análises', true, 'sidebar-tendencias', 'text-emerald-400')}

          {/* ===== 5.3 DASHBOARD EXECUTIVO ===== */}
          {renderLink('/dashboard/empresa/executivo', LayoutDashboard, 'Dashboard Executivo', true, 'sidebar-executivo', 'text-sky-400')}

          {/* ===== 6. TELEMEDICINA ===== */}
          <div className="mt-4 mb-1 px-3">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold flex items-center gap-1.5">
              <Stethoscope className="w-3 h-3" /> Telemedicina
            </p>
          </div>
          {renderLink('/dashboard/empresa/processo-telemedicina', FileText, 'Processo Telemedicina', true, 'sidebar-processo-tele', 'text-rose-400')}
          {renderLink('/dashboard/empresa/telemedicina-cadastros', ClipboardCheck, 'Cadastros Telemedicina', true, 'sidebar-tele-cadastros', 'text-rose-400')}

          {/* ===== 6. ENTENDENDO A METODOLOGIA ===== */}
          {renderLink('/dashboard/empresa/metodologia', BookOpen, 'Entendendo a Metodologia', false, 'sidebar-metodologia', 'text-blue-400')}

          {/* ===== 7. BIBLIOTECA DE AÇÕES ===== */}
          {renderLink('/empresa/biblioteca-acoes', Lightbulb, 'Biblioteca de Ações', false, 'sidebar-biblioteca-acoes', 'text-yellow-400')}

          {/* ===== 9. CAMPANHA AVALIAÇÃO DE RISCO ===== */}
          {renderLink('/empresa/nr1/avaliacao', ClipboardCheck, 'Campanha Avaliação de Risco', true, 'sidebar-campanha-avaliacao', 'text-red-400')}

          {/* ===== 9.1 JORNADA NR-1 PASSO A PASSO ===== */}
          {renderLink('/dashboard/empresa/campanha-passo-a-passo', Sparkles, 'Jornada NR-1 Completa', true, 'sidebar-passo-a-passo', 'text-amber-400')}

          {/* ===== 10. DOCUMENTOS EM TRÂNSITO ===== */}
          {renderLink('/dashboard/empresa/documentos-transito', FileInput, 'Documentos em Trânsito', true, 'sidebar-documentos-transito', 'text-orange-400')}

          {/* ===== 11. CAMPANHAS/EVIDÊNCIAS/TRILHAS (ARQUIVO) ===== */}
          {renderLink('/dashboard/empresa/arquivo-campanhas', Archive, 'Campanhas/Evidências/Trilhas', true, 'sidebar-arquivo-campanhas', 'text-green-400')}

          {/* ===== 12. CENTRAL DE EVIDÊNCIAS (INTOCADA) ===== */}
          {renderLink('/dashboard/empresa/evidencias', FolderOpen, 'Central de Evidências', true, 'sidebar-central-evidencias', 'text-teal-400')}

          {/* ===== 13. POLÍTICAS E COMUNICADOS (INTOCADA) ===== */}
          {renderLink('/dashboard/empresa/politicas', FileText, 'Políticas e Comunicados', true, 'sidebar-politicas', 'text-teal-400')}

          {/* ===== 14. REUNIÕES E ATAS ===== */}
          {renderLink('/dashboard/empresa/atas', Calendar, 'Reuniões e Atas', true, 'sidebar-reunioes', 'text-teal-400')}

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

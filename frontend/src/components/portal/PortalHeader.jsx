import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, LogOut, Bell, Menu, X, Home, FileText, 
  Heart, Award, MessageSquare, Camera, Settings,
  Phone, ChevronDown, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator,
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { NR1Logo } from '@/components/NR1Logo';
import { toast } from 'sonner';
import { NotificationBadge, NotificationCard } from './NotificationComponents';

const MENU_ITEMS = [
  { icon: Home, label: 'Início', path: '/portal-colaborador/home', color: 'text-teal-600' },
  { icon: User, label: 'Meu Cadastro', path: '/portal-colaborador/meu-cadastro', color: 'text-blue-600' },
  { icon: Heart, label: 'Telemedicina', path: '/portal-colaborador/telemedicina', color: 'text-rose-600' },
  { icon: Award, label: 'Certificados', path: '/portal-colaborador/certificados', color: 'text-purple-600' },
  { icon: FileText, label: 'Documentos', path: '/portal-colaborador/documentos', color: 'text-amber-600' },
  { icon: Camera, label: 'Galeria', path: '/portal-colaborador/galeria', color: 'text-cyan-600' },
  { icon: User, label: 'Familiares', path: '/portal-colaborador/familiares', color: 'text-green-600' },
];

export default function PortalHeader({ colaborador, notificacoesCount = 0, documentosPendentes = 0, onRefreshNotifications }) {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const totalNotificacoes = notificacoesCount + documentosPendentes;

  const handleRefresh = async () => {
    if (onRefreshNotifications) {
      setIsRefreshing(true);
      await onRefreshNotifications();
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('portal_colaborador');
    localStorage.removeItem('portal_token');
    localStorage.removeItem('portal_must_change_password');
    localStorage.removeItem('portal_temp_password');
    toast.success('Logout realizado com sucesso');
    navigate('/portal-colaborador');
  };

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50 border-b border-slate-200" data-testid="portal-header">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/portal-colaborador/home" className="flex items-center gap-2">
            <NR1Logo textColor="text-slate-900" />
            <span className="hidden sm:inline text-xs font-medium text-slate-500 border-l border-slate-300 pl-2 ml-2">
              Portal do Colaborador
            </span>
          </Link>
          
          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {MENU_ITEMS.slice(0, 4).map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-2"
              >
                <item.icon className={`w-4 h-4 ${item.color}`} />
                {item.label}
              </Link>
            ))}
          </nav>
          
          {/* Right side actions */}
          <div className="flex items-center gap-2">
            {/* Notificações */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative" data-testid="btn-notificacoes">
                  <Bell className="w-5 h-5 text-slate-600" />
                  {totalNotificacoes > 0 && (
                    <span className={`absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium ${documentosPendentes > 0 ? 'animate-pulse' : ''}`}>
                      {totalNotificacoes > 9 ? '9+' : totalNotificacoes}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <div className="p-3 border-b flex items-center justify-between">
                  <h4 className="font-semibold text-sm">Notificações</h4>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleRefresh}
                    className="h-7 px-2"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
                
                {/* Documentos Pendentes */}
                {documentosPendentes > 0 && (
                  <div className="p-2 border-b bg-amber-50">
                    <NotificationCard
                      type="documento"
                      title={`${documentosPendentes} documento${documentosPendentes > 1 ? 's' : ''} pendente${documentosPendentes > 1 ? 's' : ''}`}
                      message="Você tem documentos aguardando sua assinatura"
                      isNew={true}
                      onClick={() => navigate('/portal-colaborador/documentos')}
                    />
                  </div>
                )}
                
                {totalNotificacoes === 0 ? (
                  <div className="p-6 text-center text-slate-500 text-sm">
                    <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    Nenhuma notificação
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto p-2 space-y-2">
                    {notificacoesCount > 0 && (
                      <div className="text-xs text-slate-500 px-2">
                        Outras notificações: {notificacoesCount}
                      </div>
                    )}
                  </div>
                )}
                
                <div className="p-2 border-t">
                  <Button 
                    variant="ghost" 
                    className="w-full text-sm text-teal-600 hover:text-teal-700"
                    onClick={() => navigate('/portal-colaborador/documentos')}
                  >
                    Ver todos os documentos
                  </Button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {/* User Menu (Desktop) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="hidden sm:flex items-center gap-2 px-2" data-testid="user-menu">
                  <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-teal-600" />
                  </div>
                  <div className="text-left hidden md:block">
                    <p className="text-sm font-medium text-slate-900 line-clamp-1 max-w-32">
                      {colaborador?.nome_completo?.split(' ')[0]}
                    </p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="p-3 border-b">
                  <p className="font-medium text-sm">{colaborador?.nome_completo}</p>
                  <p className="text-xs text-slate-500">{colaborador?.empresa}</p>
                </div>
                <DropdownMenuItem asChild>
                  <Link to="/portal-colaborador/meu-cadastro" className="flex items-center gap-2 cursor-pointer">
                    <User className="w-4 h-4" />
                    Meu Cadastro
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/portal-colaborador/alterar-senha" className="flex items-center gap-2 cursor-pointer">
                    <Settings className="w-4 h-4" />
                    Alterar Senha
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-600 cursor-pointer">
                  <LogOut className="w-4 h-4 mr-2" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            
            {/* Mobile Menu Button */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" data-testid="mobile-menu-btn">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 p-0">
                <div className="p-4 border-b bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center">
                      <User className="w-6 h-6 text-teal-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{colaborador?.nome_completo}</p>
                      <p className="text-sm text-slate-500">{colaborador?.empresa}</p>
                    </div>
                  </div>
                </div>
                
                <nav className="p-2">
                  {MENU_ITEMS.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      <item.icon className={`w-5 h-5 ${item.color}`} />
                      <span className="font-medium">{item.label}</span>
                    </Link>
                  ))}
                </nav>
                
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t bg-white">
                  <Button 
                    variant="outline" 
                    className="w-full text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sair do Portal
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}

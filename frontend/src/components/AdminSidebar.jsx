import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { 
  BarChart3, FileText, Building2, Users, DollarSign, Target, Zap, Bell, 
  AlertTriangle, LogOut, Handshake, Scale, Stethoscope, Clock, Star, Key
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AdminSidebar({ badges: propBadges }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [badges, setBadges] = useState(propBadges || {});
  
  // Buscar badges se não foram passados como prop
  useEffect(() => {
    if (!propBadges) {
      fetchBadges();
      const interval = setInterval(fetchBadges, 30000);
      return () => clearInterval(interval);
    }
  }, [propBadges]);
  
  // Atualizar badges quando prop mudar
  useEffect(() => {
    if (propBadges) {
      setBadges(propBadges);
    }
  }, [propBadges]);
  
  const fetchBadges = async () => {
    try {
      const response = await axios.get(`${API}/admin/sidebar-badges`);
      setBadges(response.data);
    } catch (error) {
      console.error('Error fetching badges:', error);
    }
  };
  
  const isActive = (path) => location.pathname === path;
  const isActiveGroup = (paths) => paths.some(p => location.pathname.startsWith(p));

  return (
    <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white flex flex-col">
      <div className="p-6 flex-1 overflow-y-auto">
        <h1 className="text-xl font-bold mb-8">NR-1 SOCIAL</h1>
        <nav className="space-y-1 pb-4">
          {/* Seção Principal */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2">Principal</p>
          <Link 
            to="/dashboard/admin" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/dashboard/admin') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <BarChart3 className="h-4 w-4 inline mr-2" />
            Dashboard
          </Link>
          <Link 
            to="/admin/resumo-geral" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/resumo-geral') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <Building2 className="h-4 w-4 inline mr-2" />
            Resumo Geral
          </Link>
          <Link 
            to="/admin/senhas" 
            className={`block px-4 py-2 rounded text-amber-400 hover:text-amber-300 ${isActive('/admin/senhas') ? 'bg-slate-800 text-amber-300' : 'hover:bg-slate-800'}`}
          >
            <Key className="h-4 w-4 inline mr-2" />
            Senhas
          </Link>
          <Link 
            to="/relatorios" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/relatorios') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <FileText className="h-4 w-4 inline mr-2" />
            Relatórios
          </Link>
          
          {/* Seção Gestão de Clientes */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2">Gestão de Clientes</p>
          <Link 
            to="/admin/empresas-clientes" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/empresas-clientes') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <Building2 className="h-4 w-4 inline mr-2" />
            Empresas Clientes
          </Link>
          <Link 
            to="/crm" 
            className={`flex items-center justify-between px-4 py-2 rounded text-slate-300 hover:text-white ${isActiveGroup(['/crm']) ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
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
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2">Parceiros</p>
          <Link 
            to="/admin/financeiro-parceiros" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/financeiro-parceiros') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <DollarSign className="h-4 w-4 inline mr-2" />
            Financeiro / Comissões
          </Link>
          <Link 
            to="/admin/empresas-parceiras" 
            className={`flex items-center justify-between px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/empresas-parceiras') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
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
          <Link 
            to="/admin/parceiros-oficiais" 
            className={`flex items-center px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/parceiros-oficiais') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <Star className="h-4 w-4 inline mr-2" />
            Parceiros Oficiais Convite
          </Link>
          <Link 
            to="/admin/trial-pipeline" 
            className={`flex items-center justify-between px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/trial-pipeline') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <span>
              <Clock className="h-4 w-4 inline mr-2" />
              Trial Pipeline
            </span>
          </Link>
          <Link 
            to="/admin/representantes" 
            className={`flex items-center justify-between px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/representantes') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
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
          <Link 
            to="/admin/financeiro-representantes" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/financeiro-representantes') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <DollarSign className="h-4 w-4 inline mr-2" />
            Financeiro Representantes
          </Link>
          <Link 
            to="/admin/lawyer-approvals" 
            className={`flex items-center justify-between px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/lawyer-approvals') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <span>
              <Scale className="h-4 w-4 inline mr-2" />
              Aprovação Advogados
            </span>
            {badges.lawyer_connections > 0 && (
              <span className="bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded-full animate-pulse">
                {badges.lawyer_connections}
              </span>
            )}
          </Link>
          
          {/* Seção Financeiro */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2">Financeiro</p>
          <Link 
            to="/inadimplencia" 
            className={`flex items-center justify-between px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/inadimplencia') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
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
          <Link 
            to="/resgates" 
            className={`flex items-center justify-between px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/resgates') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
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
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2">Operacional</p>
          <Link 
            to="/admin/telemedicina" 
            className={`flex items-center justify-between px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/telemedicina') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <span>
              <Stethoscope className="h-4 w-4 inline mr-2" />
              Telemedicina
            </span>
          </Link>
          <Link 
            to="/admin/campanhas-nr1" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/campanhas-nr1') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <Target className="h-4 w-4 inline mr-2" />
            Campanhas NR-1
          </Link>
          <Link 
            to="/admin/treinamentos" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/treinamentos') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <Target className="h-4 w-4 inline mr-2" />
            Treinamentos
          </Link>
          <Link 
            to="/automation" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/automation') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <Zap className="h-4 w-4 inline mr-2" />
            Automação
          </Link>
          <Link 
            to="/admin/ownership" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/ownership') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <Target className="h-4 w-4 inline mr-2" />
            Ownership
          </Link>
          <Link 
            to="/admin/capacidade" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/capacidade') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <Users className="h-4 w-4 inline mr-2" />
            Capacidade
          </Link>
          
          {/* Seção Comunicação */}
          <p className="text-xs text-teal-400 uppercase tracking-wider px-4 pt-4 pb-2">Comunicação</p>
          <Link 
            to="/admin/emails" 
            className={`flex items-center justify-between px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/emails') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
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
          <Link 
            to="/admin/notificacoes" 
            className={`block px-4 py-2 rounded text-slate-300 hover:text-white ${isActive('/admin/notificacoes') ? 'bg-slate-800 text-white' : 'hover:bg-slate-800'}`}
          >
            <Bell className="h-4 w-4 inline mr-2" />
            Notificações Enviadas
          </Link>
          
          {/* Link Home */}
          <div className="border-t border-slate-700 mt-4 pt-4">
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded text-slate-400 hover:text-white">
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
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sair
        </Button>
      </div>
    </div>
  );
}

export default AdminSidebar;

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Building2, Users, TrendingUp, BarChart3, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DashboardAdmin() {
  const { user, logout } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/admin`);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="admin-dashboard">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8" data-testid="sidebar-title">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded" data-testid="sidebar-dashboard">Dashboard</a>
            <Link to="/relatorios" className="block px-4 py-2 hover:bg-slate-800 rounded">Relatórios</Link>
            <Link to="/admin/treinamentos" className="block px-4 py-2 hover:bg-slate-800 rounded">Treinamentos</Link>
            <Link to="/inadimplencia" className="block px-4 py-2 hover:bg-slate-800 rounded">Inadimplência</Link>
            <Link to="/resgates" className="block px-4 py-2 hover:bg-slate-800 rounded">Resgates</Link>
            <Link to="/admin/emails" className="block px-4 py-2 hover:bg-slate-800 rounded">Emails</Link>
            <Link to="/configuracoes" className="block px-4 py-2 hover:bg-slate-800 rounded">Configurações</Link>
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded" data-testid="sidebar-home">Home Pública</Link>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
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
        <div className="mb-8">
          <h2 className="text-3xl font-semibold text-slate-900" data-testid="dashboard-title">Dashboard Admin</h2>
          <p className="text-slate-600">Visão geral da plataforma</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-representantes">
            <div className="flex items-center gap-4">
              <Users className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-slate-600">Representantes</p>
                <p className="text-2xl font-bold text-slate-900">{dashboardData?.total_representantes || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-contabilidades">
            <div className="flex items-center gap-4">
              <Building2 className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-slate-600">Contabilidades</p>
                <p className="text-2xl font-bold text-slate-900">{dashboardData?.total_contabilidades || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-empresas">
            <div className="flex items-center gap-4">
              <BarChart3 className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-sm text-slate-600">Total Empresas</p>
                <p className="text-2xl font-bold text-slate-900">{dashboardData?.total_empresas || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-empresas-ativas">
            <div className="flex items-center gap-4">
              <TrendingUp className="h-8 w-8 text-orange-600" />
              <div>
                <p className="text-sm text-slate-600">Empresas Ativas</p>
                <p className="text-2xl font-bold text-slate-900">{dashboardData?.active_empresas || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Rankings */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="top-representantes">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">Top Representantes</h3>
            {dashboardData?.top_representantes && dashboardData.top_representantes.length > 0 ? (
              <ul className="space-y-3">
                {dashboardData.top_representantes.map((rep, index) => (
                  <li key={index} className="flex justify-between items-center">
                    <span className="text-slate-600">Rep ID: {rep._id}</span>
                    <span className="font-semibold text-slate-900">{rep.count} empresas</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500">Nenhum dado disponível</p>
            )}
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="top-contabilidades">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">Top Contabilidades</h3>
            {dashboardData?.top_contabilidades && dashboardData.top_contabilidades.length > 0 ? (
              <ul className="space-y-3">
                {dashboardData.top_contabilidades.map((cont, index) => (
                  <li key={index} className="flex justify-between items-center">
                    <span className="text-slate-600">Cont ID: {cont._id}</span>
                    <span className="font-semibold text-slate-900">{cont.count} empresas</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500">Nenhum dado disponível</p>
            )}
          </div>
        </div>

        {/* Estatísticas NR-1 */}
        <div className="mt-8 bg-gradient-to-r from-blue-50 to-green-50 p-8 rounded-lg border border-blue-200">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">📊 Módulo NR-1 - Visão Geral</h2>
          <Link to="#" onClick={() => window.location.href = '/avaliacoes-nr1-admin'}>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              Ver Dashboard Completo NR-1
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default DashboardAdmin;

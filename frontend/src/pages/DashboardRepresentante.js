import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Building2, TrendingUp, DollarSign, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DashboardRepresentante() {
  const { user, logout } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/representante`);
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
    <div className="min-h-screen bg-slate-50" data-testid="representante-dashboard">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8" data-testid="sidebar-title">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded" data-testid="sidebar-dashboard">Dashboard</a>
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
          <h2 className="text-3xl font-semibold text-slate-900" data-testid="dashboard-title">Dashboard Representante</h2>
          <p className="text-slate-600">Gerencie suas contabilidades e comissões</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-contabilidades">
            <div className="flex items-center gap-4">
              <Building2 className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-slate-600">Contabilidades</p>
                <p className="text-2xl font-bold text-slate-900">{dashboardData?.contabilidades?.length || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-empresas">
            <div className="flex items-center gap-4">
              <TrendingUp className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-slate-600">Empresas Ativas</p>
                <p className="text-2xl font-bold text-slate-900">{dashboardData?.active_empresas || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-comissoes">
            <div className="flex items-center gap-4">
              <DollarSign className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-sm text-slate-600">Comissão Prevista</p>
                <p className="text-2xl font-bold text-slate-900">R$ {dashboardData?.commission_prevista?.toFixed(2) || '0.00'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Funil */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm mb-8" data-testid="funil-section">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Funil de Vendas</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {dashboardData?.funil?.map((stage, index) => (
              <div key={index} className="text-center p-4 bg-slate-50 rounded" data-testid={`funil-${stage.status}`}>
                <p className="text-2xl font-bold text-slate-900">{stage.count}</p>
                <p className="text-sm text-slate-600 capitalize">{stage.status}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Contabilidades List */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="contabilidades-list">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Contabilidades Vinculadas</h3>
          {dashboardData?.contabilidades && dashboardData.contabilidades.length > 0 ? (
            <div className="space-y-3">
              {dashboardData.contabilidades.map((cont, index) => (
                <div key={index} className="flex justify-between items-center p-4 bg-slate-50 rounded" data-testid={`contabilidade-${index}`}>
                  <div>
                    <p className="font-semibold text-slate-900">{cont.name}</p>
                    <p className="text-sm text-slate-600">{cont.email}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm ${
                    cont.status === 'ativa' ? 'bg-green-100 text-green-700' :
                    cont.status === 'proposta' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {cont.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500">Nenhuma contabilidade vinculada</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default DashboardRepresentante;

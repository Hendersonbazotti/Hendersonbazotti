import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { AlertTriangle, XCircle, Download, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DashboardInadimplencia() {
  const { user, logout } = useAuth();
  const [overdueCompanies, setOverdueCompanies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOverdueCompanies();
  }, []);

  const fetchOverdueCompanies = async () => {
    try {
      const response = await axios.get(`${API}/billing/overdue`);
      setOverdueCompanies(response.data);
    } catch (error) {
      console.error('Error fetching overdue companies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    const headers = ['Empresa', 'CNPJ', 'Status', 'Dias de Atraso', 'Valor Mensal', 'Próximo Vencimento'];
    const rows = overdueCompanies.map(item => [
      item.empresa.name,
      item.empresa.cnpj,
      item.subscription.status.toUpperCase(),
      item.days_overdue,
      `R$ ${item.subscription.amount.toFixed(2)}`,
      new Date(item.subscription.next_due_date).toLocaleDateString('pt-BR')
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `inadimplencia_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  const overdueCount = overdueCompanies.filter(c => c.subscription.status === 'overdue').length;
  const blockedCount = overdueCompanies.filter(c => c.subscription.status === 'blocked').length;

  return (
    <div className="min-h-screen bg-slate-50" data-testid="inadimplencia-dashboard">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Dashboard Principal
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              Inadimplência
            </a>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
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

      {/* Main Content */}
      <div className="ml-64 p-8">
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-semibold text-slate-900">Inadimplência do Dia</h2>
              <p className="text-slate-600">Empresas em atraso ou bloqueadas</p>
            </div>
            <Button onClick={handleExportCSV} variant="outline" data-testid="export-csv-btn">
              <Download className="h-4 w-4 mr-2" />
              Exportar CSV
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <p className="text-sm text-slate-600">Total Inadimplentes</p>
            <p className="text-3xl font-bold text-slate-900">{overdueCompanies.length}</p>
          </div>
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-yellow-600" />
              <div>
                <p className="text-sm text-slate-600">Em Atraso</p>
                <p className="text-3xl font-bold text-yellow-600">{overdueCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <XCircle className="h-8 w-8 text-red-600" />
              <div>
                <p className="text-sm text-slate-600">Bloqueadas</p>
                <p className="text-3xl font-bold text-red-600">{blockedCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Lista de Empresas */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Empresas Inadimplentes</h3>
          {overdueCompanies.length > 0 ? (
            <div className="space-y-3">
              {overdueCompanies.map((item, index) => (
                <div
                  key={index}
                  className={`p-4 rounded border-2 ${
                    item.subscription.status === 'blocked' 
                      ? 'bg-red-50 border-red-200' 
                      : 'bg-yellow-50 border-yellow-200'
                  }`}
                  data-testid={`overdue-${index}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-semibold text-slate-900 text-lg">{item.empresa.name}</h4>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          item.subscription.status === 'blocked' 
                            ? 'bg-red-100 text-red-700' 
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {item.subscription.status === 'blocked' ? 'BLOQUEADA' : 'EM ATRASO'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">{item.empresa.cnpj}</p>
                      <p className="text-sm text-slate-600">
                        {item.empresa.city}/{item.empresa.state}
                      </p>
                      <div className="mt-3 flex gap-6 text-sm">
                        <div>
                          <span className="text-slate-500">Dias de atraso:</span>
                          <span className="font-semibold text-red-600 ml-2">{item.days_overdue}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Vencimento:</span>
                          <span className="font-semibold text-slate-900 ml-2">
                            {new Date(item.subscription.next_due_date).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Plano</p>
                      <p className="font-semibold text-slate-900">{item.subscription.plan_name}</p>
                      <p className="text-xl font-bold text-green-600 mt-1">
                        R$ {item.subscription.amount.toFixed(2)}/mês
                      </p>
                      <Link to={`/empresa/${item.empresa.id}/financeiro`}>
                        <Button size="sm" className="mt-3" data-testid={`view-financial-${index}`}>
                          Ver Financeiro
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-slate-500 text-lg">🎉 Nenhuma empresa inadimplente!</p>
              <p className="text-slate-400 text-sm mt-2">Todos os pagamentos estão em dia.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DashboardInadimplencia;

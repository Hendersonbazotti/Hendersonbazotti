import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Building2, DollarSign, Plus, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DashboardContabilidade() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEmpresa, setNewEmpresa] = useState({
    name: '',
    cnpj: '',
    city: '',
    state: '',
    employees_count: 'ate_30',
    sectors: [],
    shifts: []
  });

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/contabilidade`);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddEmpresa = async (e) => {
    e.preventDefault();
    try {
      // Get contabilidade ID
      const contResponse = await axios.get(`${API}/contabilidades`);
      const cont = contResponse.data.find(c => c.email === user.email);
      
      const empresaData = {
        ...newEmpresa,
        cont_id: cont?.id,
        rep_id: cont?.rep_id
      };
      
      await axios.post(`${API}/empresas`, empresaData);
      toast.success('Empresa cadastrada com sucesso!');
      setShowAddModal(false);
      setNewEmpresa({
        name: '',
        cnpj: '',
        city: '',
        state: '',
        employees_count: 'ate_30',
        sectors: [],
        shifts: []
      });
      fetchDashboard();
    } catch (error) {
      console.error('Error adding empresa:', error);
      toast.error('Erro ao cadastrar empresa');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="contabilidade-dashboard">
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
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-semibold text-slate-900" data-testid="dashboard-title">Dashboard Contabilidade</h2>
            <p className="text-slate-600">Gerencie suas empresas clientes</p>
          </div>
          <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="add-empresa-btn">
                <Plus className="h-4 w-4 mr-2" />
                Cadastrar Empresa
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="add-empresa-modal">
              <DialogHeader>
                <DialogTitle>Cadastrar Nova Empresa</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddEmpresa} className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome da Empresa *</Label>
                  <Input
                    id="name"
                    value={newEmpresa.name}
                    onChange={(e) => setNewEmpresa({...newEmpresa, name: e.target.value})}
                    required
                    data-testid="empresa-name-input"
                  />
                </div>
                <div>
                  <Label htmlFor="cnpj">CNPJ *</Label>
                  <Input
                    id="cnpj"
                    value={newEmpresa.cnpj}
                    onChange={(e) => setNewEmpresa({...newEmpresa, cnpj: e.target.value})}
                    required
                    data-testid="empresa-cnpj-input"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">Cidade *</Label>
                    <Input
                      id="city"
                      value={newEmpresa.city}
                      onChange={(e) => setNewEmpresa({...newEmpresa, city: e.target.value})}
                      required
                      data-testid="empresa-city-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">UF *</Label>
                    <Input
                      id="state"
                      value={newEmpresa.state}
                      onChange={(e) => setNewEmpresa({...newEmpresa, state: e.target.value})}
                      required
                      maxLength={2}
                      data-testid="empresa-state-input"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="employees_count">Número de Colaboradores *</Label>
                  <select
                    id="employees_count"
                    value={newEmpresa.employees_count}
                    onChange={(e) => setNewEmpresa({...newEmpresa, employees_count: e.target.value})}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    data-testid="empresa-employees-select"
                    required
                  >
                    <option value="ate_30">Até 30</option>
                    <option value="31_150">31 a 150</option>
                    <option value="151_500">151 a 500</option>
                    <option value="500_mais">Mais de 500</option>
                  </select>
                </div>
                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="empresa-submit-btn">
                  Cadastrar
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-empresas">
            <div className="flex items-center gap-4">
              <Building2 className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-slate-600">Empresas Ativas</p>
                <p className="text-2xl font-bold text-slate-900">{dashboardData?.active_empresas || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="stat-comissoes">
            <div className="flex items-center gap-4">
              <DollarSign className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-slate-600">Comissão Prevista</p>
                <p className="text-2xl font-bold text-slate-900">R$ {dashboardData?.commission_prevista?.toFixed(2) || '0.00'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Empresas List */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm" data-testid="empresas-list">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Empresas Clientes</h3>
          {dashboardData?.empresas && dashboardData.empresas.length > 0 ? (
            <div className="space-y-3">
              {dashboardData.empresas.map((empresa, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center p-4 bg-slate-50 rounded hover:bg-slate-100 cursor-pointer"
                  onClick={() => navigate(`/empresa/${empresa.id}`)}
                  data-testid={`empresa-${index}`}
                >
                  <div>
                    <p className="font-semibold text-slate-900">{empresa.name}</p>
                    <p className="text-sm text-slate-600">{empresa.cnpj} - {empresa.city}/{empresa.state}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm ${
                    empresa.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {empresa.is_active ? 'Ativa' : 'Inativa'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500">Nenhuma empresa cadastrada. Clique em "Cadastrar Empresa" para começar.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default DashboardContabilidade;

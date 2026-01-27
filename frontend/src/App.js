import '@/App.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import LandingPage from './pages/LandingPage';
import Planos from './pages/Planos';
import Parceiros from './pages/Parceiros';
import Contato from './pages/Contato';
import Login from './pages/Login';
import RegistrarEmpresa from './pages/RegistrarEmpresa';
import CadastroEmpresa from './pages/CadastroEmpresa';
import EmpresaTreinamentos from './pages/EmpresaTreinamentos';
import AdminTreinamentos from './pages/AdminTreinamentos';
import DashboardEmpresa from './pages/DashboardEmpresa';
import DashboardAdmin from './pages/DashboardAdmin';
import DashboardRepresentante from './pages/DashboardRepresentante';
import DashboardContabilidade from './pages/DashboardContabilidade';
import EmpresaDetalhes from './pages/EmpresaDetalhes';
import AvaliacaoPublica from './pages/AvaliacaoPublica';
import EmpresaNR1 from './pages/EmpresaNR1';
import EmpresaFinanceiro from './pages/EmpresaFinanceiro';
import DashboardInadimplencia from './pages/DashboardInadimplencia';
import Comissoes from './pages/Comissoes';
import DashboardResgates from './pages/DashboardResgates';
import DashboardRelatorios from './pages/DashboardRelatorios';
import KioskAvaliacao from './pages/KioskAvaliacao';
import EmpresaAplicacoes from './pages/EmpresaAplicacoes';
import DashboardConfiguracoes from './pages/DashboardConfiguracoes';
import ContabilidadeEstrategica from './pages/ContabilidadeEstrategica';
import ContabilidadeObrigado from './pages/ContabilidadeObrigado';
import { AuthProvider, useAuth } from './context/AuthContext';

function PrivateRoute({ children, role }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  if (role && user.role !== role) {
    return <Navigate to="/login" />;
  }
  
  return children;
}

function App() {
  return (
    <AuthProvider>
      <div className="App">
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/planos" element={<Planos />} />
            <Route path="/parceiros" element={<Parceiros />} />
            <Route path="/parceiros/contabilidade" element={<ContabilidadeEstrategica />} />
            <Route path="/parceiros/contabilidade/obrigado" element={<ContabilidadeObrigado />} />
            <Route path="/contato" element={<Contato />} />
            <Route path="/login" element={<Login />} />
            <Route path="/registrar-empresa" element={<RegistrarEmpresa />} />
            <Route path="/empresa/cadastro" element={<CadastroEmpresa />} />
            <Route path="/avaliacao/:empresaId" element={<AvaliacaoPublica />} />
            <Route path="/kiosk/:token" element={<KioskAvaliacao />} />
            <Route 
              path="/dashboard/admin" 
              element={
                <PrivateRoute role="admin">
                  <DashboardAdmin />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/representante" 
              element={
                <PrivateRoute role="representante">
                  <DashboardRepresentante />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/contabilidade" 
              element={
                <PrivateRoute role="contabilidade">
                  <DashboardContabilidade />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/dashboard/empresa" 
              element={
                <PrivateRoute role="empresa">
                  <DashboardEmpresa />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/:empresaId" 
              element={
                <PrivateRoute>
                  <EmpresaDetalhes />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/:empresaId/nr1" 
              element={
                <PrivateRoute>
                  <EmpresaNR1 />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/:empresaId/financeiro" 
              element={
                <PrivateRoute>
                  <EmpresaFinanceiro />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/:empresaId/treinamentos" 
              element={
                <PrivateRoute>
                  <EmpresaTreinamentos />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/admin/treinamentos" 
              element={
                <PrivateRoute role="admin">
                  <AdminTreinamentos />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/inadimplencia" 
              element={
                <PrivateRoute role="admin">
                  <DashboardInadimplencia />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/comissoes" 
              element={
                <PrivateRoute>
                  <Comissoes />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/resgates" 
              element={
                <PrivateRoute role="admin">
                  <DashboardResgates />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/relatorios" 
              element={
                <PrivateRoute role="admin">
                  <DashboardRelatorios />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/empresa/:empresaId/aplicacoes" 
              element={
                <PrivateRoute>
                  <EmpresaAplicacoes />
                </PrivateRoute>
              } 
            />
            <Route 
              path="/configuracoes" 
              element={
                <PrivateRoute role="admin">
                  <DashboardConfiguracoes />
                </PrivateRoute>
              } 
            />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" richColors />
      </div>
    </AuthProvider>
  );
}

export default App;

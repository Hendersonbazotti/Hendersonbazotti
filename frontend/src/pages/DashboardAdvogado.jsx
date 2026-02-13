import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Scale, Building2, FileText, AlertTriangle, CheckCircle2,
  Clock, Download, Eye, Calendar, Shield, Gavel, BookOpen,
  Briefcase, ChevronRight, LogOut, Search, Filter, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function DashboardAdvogado() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [jurisprudencia, setJurisprudencia] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('empresas');
  const [selectedEmpresa, setSelectedEmpresa] = useState(null);
  const [empresaDocs, setEmpresaDocs] = useState(null);

  useEffect(() => {
    fetchDashboardData();
    fetchJurisprudencia();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get(`${API}/advogado/dashboard`);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const fetchJurisprudencia = async () => {
    try {
      const response = await axios.get(`${API}/advogado/jurisprudencia`);
      setJurisprudencia(response.data);
    } catch (error) {
      console.error('Error fetching jurisprudencia:', error);
    }
  };

  const fetchEmpresaDocs = async (empresaId) => {
    try {
      const response = await axios.get(`${API}/advogado/empresas/${empresaId}/documentos`);
      setEmpresaDocs(response.data);
      setSelectedEmpresa(empresaId);
    } catch (error) {
      console.error('Error fetching empresa docs:', error);
      toast.error('Erro ao carregar documentos');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'compliant': 
        return <span className="px-2 py-1 text-xs font-bold bg-green-500/20 text-green-400 rounded">CONFORME</span>;
      case 'pending': 
        return <span className="px-2 py-1 text-xs font-bold bg-amber-500/20 text-amber-400 rounded">PENDENTE</span>;
      case 'alert': 
        return <span className="px-2 py-1 text-xs font-bold bg-red-500/20 text-red-400 rounded">ALERTA</span>;
      default: 
        return <span className="px-2 py-1 text-xs bg-slate-700 text-slate-400 rounded">-</span>;
    }
  };

  const getRiskBadge = (risk) => {
    switch (risk) {
      case 'high': 
        return <span className="px-2 py-1 text-xs font-bold bg-red-500/20 text-red-400 rounded">ALTO</span>;
      case 'medium': 
        return <span className="px-2 py-1 text-xs font-bold bg-amber-500/20 text-amber-400 rounded">MÉDIO</span>;
      case 'low': 
        return <span className="px-2 py-1 text-xs font-bold bg-green-500/20 text-green-400 rounded">BAIXO</span>;
      default: 
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  const stats = dashboardData?.stats || { empresas_vinculadas: 0, documentos_total: 0, compliance_ok: 0, alertas: 0 };
  const empresas = dashboardData?.empresas || [];
  const advogado = dashboardData?.advogado || {};

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Scale className="w-6 h-6 text-purple-400" />
                <span className="text-white font-semibold text-lg">Painel Advogado</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-white font-medium">{advogado.name || user?.name}</p>
                <p className="text-purple-400 text-sm">{advogado.oab || 'OAB Não informada'}</p>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleLogout}
                className="text-slate-400 hover:text-white"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="bg-slate-800/50 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
              <Building2 className="w-8 h-8 text-purple-400 mb-2" />
              <p className="text-2xl font-bold text-white">{stats.empresas_vinculadas}</p>
              <p className="text-slate-400 text-sm">Empresas Clientes</p>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
              <FileText className="w-8 h-8 text-blue-400 mb-2" />
              <p className="text-2xl font-bold text-white">{stats.documentos_total}</p>
              <p className="text-slate-400 text-sm">Documentos</p>
            </div>
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
              <CheckCircle2 className="w-8 h-8 text-green-400 mb-2" />
              <p className="text-2xl font-bold text-white">{stats.compliance_ok}</p>
              <p className="text-slate-400 text-sm">Compliance OK</p>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
              <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
              <p className="text-2xl font-bold text-white">{stats.alertas}</p>
              <p className="text-slate-400 text-sm">Alertas</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-800 border border-slate-700 mb-6">
            <TabsTrigger value="empresas" className="data-[state=active]:bg-purple-600">
              <Building2 className="w-4 h-4 mr-2" />
              Empresas Clientes
            </TabsTrigger>
            <TabsTrigger value="documentos" className="data-[state=active]:bg-purple-600">
              <FileText className="w-4 h-4 mr-2" />
              Documentos
            </TabsTrigger>
            <TabsTrigger value="jurisprudencia" className="data-[state=active]:bg-purple-600">
              <BookOpen className="w-4 h-4 mr-2" />
              Jurisprudência
            </TabsTrigger>
          </TabsList>

          {/* Empresas Tab */}
          <TabsContent value="empresas">
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-white">Empresas sob Assessoria</h2>
                <Button variant="outline" size="sm" onClick={fetchDashboardData} className="border-slate-700 text-slate-300">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Atualizar
                </Button>
              </div>
              
              {empresas.length === 0 ? (
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
                  <Building2 className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-white font-medium mb-2">Nenhuma empresa vinculada</h3>
                  <p className="text-slate-400 text-sm">Entre em contato com o suporte para vincular empresas ao seu perfil.</p>
                </div>
              ) : (
                empresas.map((empresa, idx) => (
                  <div 
                    key={idx} 
                    className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-purple-500/50 transition-colors cursor-pointer"
                    onClick={() => fetchEmpresaDocs(empresa.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                          <Building2 className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                          <h3 className="text-white font-semibold">{empresa.name}</h3>
                          <p className="text-slate-400 text-sm">CNPJ: {empresa.cnpj}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-slate-500 text-xs">Última Auditoria</p>
                          <p className="text-slate-300 text-sm">
                            {empresa.last_audit ? new Date(empresa.last_audit).toLocaleDateString('pt-BR') : '-'}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-slate-500 text-xs">Risco</p>
                          {getRiskBadge(empresa.risk_level)}
                        </div>
                        <div className="text-center">
                          <p className="text-slate-500 text-xs">Docs</p>
                          <p className="text-purple-400 font-semibold">{empresa.document_count}</p>
                        </div>
                        {getStatusBadge(empresa.status)}
                        <Button variant="ghost" size="sm" className="text-purple-400">
                          <Eye className="w-4 h-4 mr-1" />
                          Ver
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* Documentos Tab */}
          <TabsContent value="documentos">
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-white">Documentos NR-1</h2>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input 
                      placeholder="Buscar documento..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-slate-800 border-slate-700 text-white w-64"
                    />
                  </div>
                </div>
              </div>

              {selectedEmpresa && empresaDocs ? (
                <div className="space-y-4">
                  <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-white font-semibold">{empresaDocs.empresa?.name}</h3>
                        <p className="text-purple-300 text-sm">CNPJ: {empresaDocs.empresa?.cnpj}</p>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => { setSelectedEmpresa(null); setEmpresaDocs(null); }}
                        className="border-purple-500/50 text-purple-400"
                      >
                        Ver Todas
                      </Button>
                    </div>
                  </div>

                  {/* Campanhas */}
                  {empresaDocs.campanhas?.length > 0 && (
                    <div>
                      <h4 className="text-white font-medium mb-2">Campanhas NR-1</h4>
                      {empresaDocs.campanhas.map((doc, idx) => (
                        <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <FileText className="w-5 h-5 text-purple-400" />
                              <div>
                                <p className="text-white">{doc.name || `Campanha ${idx + 1}`}</p>
                                <p className="text-slate-400 text-sm">
                                  {doc.created_at ? new Date(doc.created_at).toLocaleDateString('pt-BR') : '-'}
                                </p>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" className="text-purple-400">
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Atas */}
                  {empresaDocs.atas?.length > 0 && (
                    <div>
                      <h4 className="text-white font-medium mb-2">Atas de Reunião</h4>
                      {empresaDocs.atas.map((doc, idx) => (
                        <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Gavel className="w-5 h-5 text-amber-400" />
                              <div>
                                <p className="text-white">{doc.titulo || `Ata ${idx + 1}`}</p>
                                <p className="text-slate-400 text-sm">
                                  {doc.data ? new Date(doc.data).toLocaleDateString('pt-BR') : '-'}
                                </p>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" className="text-purple-400">
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Planos de Ação */}
                  {empresaDocs.planos_acao?.length > 0 && (
                    <div>
                      <h4 className="text-white font-medium mb-2">Planos de Ação</h4>
                      {empresaDocs.planos_acao.map((doc, idx) => (
                        <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 mb-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Shield className="w-5 h-5 text-teal-400" />
                              <div>
                                <p className="text-white">{doc.titulo || `Plano ${idx + 1}`}</p>
                                <p className="text-slate-400 text-sm">
                                  {doc.created_at ? new Date(doc.created_at).toLocaleDateString('pt-BR') : '-'}
                                </p>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" className="text-purple-400">
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {empresaDocs.campanhas?.length === 0 && empresaDocs.atas?.length === 0 && empresaDocs.planos_acao?.length === 0 && (
                    <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
                      <FileText className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                      <p className="text-slate-400">Nenhum documento encontrado para esta empresa.</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
                  <Building2 className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-white font-medium mb-2">Selecione uma empresa</h3>
                  <p className="text-slate-400 text-sm">Clique em uma empresa na aba "Empresas Clientes" para ver seus documentos.</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Jurisprudência Tab */}
          <TabsContent value="jurisprudencia">
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-white mb-4">Base de Conhecimento NR-1</h2>
              
              {jurisprudencia ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Súmulas */}
                  <div className="space-y-3">
                    <h3 className="text-purple-400 font-medium flex items-center gap-2">
                      <Gavel className="w-4 h-4" />
                      Súmulas TST
                    </h3>
                    {jurisprudencia.sumulas?.map((item, idx) => (
                      <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-purple-500/50 transition-colors cursor-pointer">
                        <h4 className="text-white font-medium">{item.titulo}</h4>
                        <p className="text-slate-400 text-sm mt-1">{item.descricao}</p>
                      </div>
                    ))}
                  </div>

                  {/* Decisões */}
                  <div className="space-y-3">
                    <h3 className="text-blue-400 font-medium flex items-center gap-2">
                      <BookOpen className="w-4 h-4" />
                      Decisões Recentes
                    </h3>
                    {jurisprudencia.decisoes?.map((item, idx) => (
                      <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-blue-500/50 transition-colors cursor-pointer">
                        <h4 className="text-white font-medium">{item.titulo}</h4>
                        <p className="text-slate-400 text-sm mt-1">{item.descricao}</p>
                      </div>
                    ))}
                  </div>

                  {/* Pareceres */}
                  <div className="space-y-3">
                    <h3 className="text-amber-400 font-medium flex items-center gap-2">
                      <Briefcase className="w-4 h-4" />
                      Pareceres Oficiais
                    </h3>
                    {jurisprudencia.pareceres?.map((item, idx) => (
                      <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-amber-500/50 transition-colors cursor-pointer">
                        <h4 className="text-white font-medium">{item.titulo}</h4>
                        <p className="text-slate-400 text-sm mt-1">{item.descricao}</p>
                      </div>
                    ))}
                  </div>

                  {/* Modelos */}
                  <div className="space-y-3">
                    <h3 className="text-green-400 font-medium flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Modelos e Templates
                    </h3>
                    {jurisprudencia.modelos?.map((item, idx) => (
                      <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-green-500/50 transition-colors cursor-pointer">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-white font-medium">{item.titulo}</h4>
                            <p className="text-slate-400 text-sm mt-1">{item.descricao}</p>
                          </div>
                          <Button variant="outline" size="sm" className="border-green-500/50 text-green-400">
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 text-center">
                  <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">Carregando base de conhecimento...</p>
                </div>
              )}

              {/* Legal Notice */}
              <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-6 mt-6">
                <div className="flex items-start gap-4">
                  <Scale className="w-8 h-8 text-purple-400 flex-shrink-0" />
                  <div>
                    <h3 className="text-white font-semibold mb-2">Documentação para Defesa Trabalhista</h3>
                    <p className="text-purple-200/70 text-sm">
                      Todos os relatórios, atas e evidências gerados pelo sistema são armazenados com 
                      validade jurídica e podem ser utilizados como prova em processos trabalhistas 
                      relacionados a riscos psicossociais e NR-1.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

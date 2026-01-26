import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Download, BarChart3, TrendingUp, AlertTriangle, Map, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DashboardRelatorios() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('representantes');
  const [repEstado, setRepEstado] = useState(null);
  const [contEstado, setContEstado] = useState(null);
  const [rankingMensal, setRankingMensal] = useState(null);
  const [alertas, setAlertas] = useState(null);
  const [portalVsTele, setPortalVsTele] = useState(null);
  const [mesSelecionado, setMesSelecionado] = useState(new Date().toISOString().substring(0, 7));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'representantes') fetchRepEstado();
    else if (activeTab === 'contabilidades') fetchContEstado();
    else if (activeTab === 'ranking') fetchRankingMensal();
    else if (activeTab === 'alertas') fetchAlertas();
    else if (activeTab === 'portal') fetchPortalVsTele();
  }, [activeTab, mesSelecionado]);

  const fetchRepEstado = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/representantes-por-estado`);
      setRepEstado(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchContEstado = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/contabilidades-por-estado`);
      setContEstado(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRankingMensal = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/ranking-mensal?mes=${mesSelecionado}`);
      setRankingMensal(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAlertas = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/alertas-performance`);
      setAlertas(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPortalVsTele = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/portal-vs-telemedicina`);
      setPortalVsTele(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = (data, filename) => {
    const csvContent = data.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const exportRepEstado = () => {
    if (!repEstado) return;
    const data = [
      ['Representante', 'Email', 'Total Empresas', 'Empresas Ativas', 'Receita Confirmada', 'Comissões Geradas'],
      ...Object.entries(repEstado.representantes).map(([id, rep]) => [
        rep.name, rep.email, rep.total_empresas, rep.empresas_ativas,
        `R$ ${rep.receita_confirmada.toFixed(2)}`, `R$ ${rep.comissoes_geradas.toFixed(2)}`
      ])
    ];
    exportCSV(data, 'representantes_estado');
  };

  return (
    <div className="min-h-screen bg-slate-50" data-testid="relatorios-dashboard">
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">Dashboard Principal</Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">Relatórios</a>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
          </div>
          <Button onClick={logout} variant="outline" className="w-full text-white border-slate-700 hover:bg-slate-800">
            <LogOut className="h-4 w-4 mr-2" />Sair
          </Button>
        </div>
      </div>

      <div className="ml-64 p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-semibold text-slate-900">Relatórios Master</h2>
          <p className="text-slate-600">Visões agregadas e análises estratégicas</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="representantes">Representantes</TabsTrigger>
            <TabsTrigger value="contabilidades">Contabilidades</TabsTrigger>
            <TabsTrigger value="ranking">Ranking Mensal</TabsTrigger>
            <TabsTrigger value="alertas">Alertas Performance</TabsTrigger>
            <TabsTrigger value="portal">Portal vs Telemedicina</TabsTrigger>
          </TabsList>

          {/* Representantes */}
          <TabsContent value="representantes">
            {loading ? <p>Carregando...</p> : repEstado && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-semibold">Representantes por Estado</h3>
                  <Button onClick={exportRepEstado} variant="outline"><Download className="h-4 w-4 mr-2" />Exportar CSV</Button>
                </div>

                <div className="bg-white p-6 rounded-lg border">
                  <h4 className="font-semibold mb-4">Empresas por Estado</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Object.entries(repEstado.por_estado).map(([estado, dados]) => (
                      <div key={estado} className="p-4 bg-slate-50 rounded">
                        <p className="text-2xl font-bold">{estado}</p>
                        <p className="text-sm text-green-600">Ativas: {dados.ativas}</p>
                        <p className="text-sm text-red-600">Inativas: {dados.inativas}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-lg border">
                    <h4 className="font-semibold mb-4">🏆 Top por Empresas Ativas</h4>
                    <div className="space-y-2">
                      {repEstado.ranking_por_empresas.slice(0, 5).map((rep, i) => (
                        <div key={i} className="flex justify-between p-3 bg-slate-50 rounded">
                          <span className="font-medium">{rep.name}</span>
                          <span className="text-blue-600 font-bold">{rep.empresas_ativas} empresas</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-lg border">
                    <h4 className="font-semibold mb-4">💰 Top por Receita</h4>
                    <div className="space-y-2">
                      {repEstado.ranking_por_receita.slice(0, 5).map((rep, i) => (
                        <div key={i} className="flex justify-between p-3 bg-slate-50 rounded">
                          <span className="font-medium">{rep.name}</span>
                          <span className="text-green-600 font-bold">R$ {rep.receita_confirmada.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Contabilidades */}
          <TabsContent value="contabilidades">
            {loading ? <p>Carregando...</p> : contEstado && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-semibold">Contabilidades por Estado</h3>
                  <Button onClick={() => {
                    const data = [
                      ['Contabilidade', 'Email', 'Total Empresas', 'Empresas Ativas', 'Receita Confirmada', 'Comissões Geradas'],
                      ...Object.entries(contEstado.contabilidades).map(([id, cont]) => [
                        cont.name, cont.email, cont.total_empresas, cont.empresas_ativas,
                        `R$ ${cont.receita_confirmada.toFixed(2)}`, `R$ ${cont.comissoes_geradas.toFixed(2)}`
                      ])
                    ];
                    exportCSV(data, 'contabilidades_estado');
                  }} variant="outline"><Download className="h-4 w-4 mr-2" />Exportar CSV</Button>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-lg border">
                    <h4 className="font-semibold mb-4">🏆 Top por Empresas Ativas</h4>
                    <div className="space-y-2">
                      {contEstado.ranking_por_empresas.slice(0, 5).map((cont, i) => (
                        <div key={i} className="flex justify-between p-3 bg-slate-50 rounded">
                          <span className="font-medium">{cont.name}</span>
                          <span className="text-blue-600 font-bold">{cont.empresas_ativas} empresas</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-lg border">
                    <h4 className="font-semibold mb-4">💰 Top por Receita</h4>
                    <div className="space-y-2">
                      {contEstado.ranking_por_receita.slice(0, 5).map((cont, i) => (
                        <div key={i} className="flex justify-between p-3 bg-slate-50 rounded">
                          <span className="font-medium">{cont.name}</span>
                          <span className="text-green-600 font-bold">R$ {cont.receita_confirmada.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Ranking Mensal */}
          <TabsContent value="ranking">
            <div className="mb-4">
              <Label>Selecionar Mês</Label>
              <Input type="month" value={mesSelecionado} onChange={(e) => setMesSelecionado(e.target.value)} className="max-w-xs" />
            </div>

            {loading ? <p>Carregando...</p> : rankingMensal && (
              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-lg border">
                    <h4 className="font-semibold mb-4">📊 Representantes - {rankingMensal.mes}</h4>
                    <div className="space-y-2">
                      {rankingMensal.representantes.slice(0, 10).map(([id, rep], i) => (
                        <div key={i} className="p-3 bg-slate-50 rounded">
                          <p className="font-medium">{rep.name}</p>
                          <div className="text-sm text-slate-600 flex gap-4 mt-1">
                            <span>Cadastros: {rep.novos_cadastros}</span>
                            <span>Pagamentos: {rep.pagamentos_confirmados}</span>
                            <span className="text-red-600">Inadimpl: {rep.taxa_inadimplencia}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-lg border">
                    <h4 className="font-semibold mb-4">📊 Contabilidades - {rankingMensal.mes}</h4>
                    <div className="space-y-2">
                      {rankingMensal.contabilidades.slice(0, 10).map(([id, cont], i) => (
                        <div key={i} className="p-3 bg-slate-50 rounded">
                          <p className="font-medium">{cont.name}</p>
                          <div className="text-sm text-slate-600 flex gap-4 mt-1">
                            <span>Cadastros: {cont.novos_cadastros}</span>
                            <span>Pagamentos: {cont.pagamentos_confirmados}</span>
                            <span className="text-red-600">Inadimpl: {cont.taxa_inadimplencia}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Alertas */}
          <TabsContent value="alertas">
            {loading ? <p>Carregando...</p> : alertas && (
              <div className="space-y-6">
                <h3 className="text-2xl font-semibold">⚠️ Alertas de Performance</h3>

                {alertas.representantes.length > 0 && (
                  <div className="bg-white p-6 rounded-lg border">
                    <h4 className="font-semibold mb-4">Representantes</h4>
                    <div className="space-y-3">
                      {alertas.representantes.map((rep, i) => (
                        <div key={i} className={`p-4 rounded border-2 ${rep.nivel_alerta === 'CRÍTICO' ? 'bg-red-50 border-red-300' : 'bg-yellow-50 border-yellow-300'}`}>
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-bold">{rep.name}</p>
                              <p className="text-sm text-slate-600">{rep.email}</p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${rep.nivel_alerta === 'CRÍTICO' ? 'bg-red-600 text-white' : 'bg-yellow-600 text-white'}`}>
                              {rep.nivel_alerta}
                            </span>
                          </div>
                          <div className="mt-3 space-y-1 text-sm">
                            <p>🚫 Meses sem fechamento: <strong>{rep.meses_sem_fechamento}</strong></p>
                            <p>⚠️ Empresas com problema: <strong>{rep.empresas_problema}</strong></p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {alertas.contabilidades.length > 0 && (
                  <div className="bg-white p-6 rounded-lg border">
                    <h4 className="font-semibold mb-4">Contabilidades</h4>
                    <div className="space-y-3">
                      {alertas.contabilidades.map((cont, i) => (
                        <div key={i} className={`p-4 rounded border-2 ${cont.nivel_alerta === 'CRÍTICO' ? 'bg-red-50 border-red-300' : 'bg-yellow-50 border-yellow-300'}`}>
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-bold">{cont.name}</p>
                              <p className="text-sm text-slate-600">{cont.email}</p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${cont.nivel_alerta === 'CRÍTICO' ? 'bg-red-600 text-white' : 'bg-yellow-600 text-white'}`}>
                              {cont.nivel_alerta}
                            </span>
                          </div>
                          <div className="mt-3 space-y-1 text-sm">
                            <p>🚫 Meses sem fechamento: <strong>{cont.meses_sem_fechamento}</strong></p>
                            <p>⚠️ Empresas com problema: <strong>{cont.empresas_problema}</strong></p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Portal vs Telemedicina */}
          <TabsContent value="portal">
            {loading ? <p>Carregando...</p> : portalVsTele && (
              <div className="space-y-6">
                <h3 className="text-2xl font-semibold">Portal vs Telemedicina</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-8 rounded-lg border-2 border-blue-200">
                    <h4 className="text-xl font-bold text-blue-900 mb-6">🌐 Portal NR-1</h4>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-blue-700">Total de Empresas</p>
                        <p className="text-4xl font-bold text-blue-900">{portalVsTele.portal.total_empresas}</p>
                      </div>
                      <div>
                        <p className="text-sm text-blue-700">Empresas Ativas</p>
                        <p className="text-3xl font-bold text-blue-900">{portalVsTele.portal.empresas_ativas}</p>
                      </div>
                      <div>
                        <p className="text-sm text-blue-700">Receita Total</p>
                        <p className="text-3xl font-bold text-green-600">R$ {portalVsTele.portal.receita_total.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-8 rounded-lg border-2 border-purple-200">
                    <h4 className="text-xl font-bold text-purple-900 mb-6">🏥 Telemedicina</h4>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-purple-700">Total de Empresas</p>
                        <p className="text-4xl font-bold text-purple-900">{portalVsTele.telemedicina.total_empresas}</p>
                      </div>
                      <div>
                        <p className="text-sm text-purple-700">Empresas Ativas</p>
                        <p className="text-3xl font-bold text-purple-900">{portalVsTele.telemedicina.empresas_ativas}</p>
                      </div>
                      <div>
                        <p className="text-sm text-purple-700">Receita Total</p>
                        <p className="text-3xl font-bold text-green-600">R$ {portalVsTele.telemedicina.receita_total.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default DashboardRelatorios;

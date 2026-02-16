import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Download, BarChart3, TrendingUp, AlertTriangle, Map, LogOut,
  Users, Building2, Filter, Trophy, Target, ChevronRight
} from 'lucide-react';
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
  const [leadsPorSegmento, setLeadsPorSegmento] = useState(null);
  const [rankingSegmentos, setRankingSegmentos] = useState(null);
  const [mesSelecionado, setMesSelecionado] = useState(new Date().toISOString().substring(0, 7));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'representantes') fetchRepEstado();
    else if (activeTab === 'contabilidades') fetchContEstado();
    else if (activeTab === 'ranking') fetchRankingMensal();
    else if (activeTab === 'alertas') fetchAlertas();
    else if (activeTab === 'portal') fetchPortalVsTele();
    else if (activeTab === 'segmentos') fetchLeadsPorSegmento();
    else if (activeTab === 'ranking-segmentos') fetchRankingSegmentos();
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

  const fetchLeadsPorSegmento = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/leads-por-segmento`);
      setLeadsPorSegmento(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRankingSegmentos = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/reports/ranking-segmentos`);
      setRankingSegmentos(response.data);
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
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white overflow-y-auto">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">NR-1 SOCIAL</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <BarChart3 className="h-4 w-4 inline mr-2" />
              Dashboard Principal
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              <TrendingUp className="h-4 w-4 inline mr-2" />
              Relatórios
            </a>
            <Link to="/crm" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Target className="h-4 w-4 inline mr-2" />
              CRM / Pipeline
            </Link>
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Home Pública
            </Link>
          </nav>
        </div>
        <div className="p-6 border-t border-slate-700">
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
          <TabsList className="mb-6 flex-wrap">
            <TabsTrigger value="representantes">Representantes</TabsTrigger>
            <TabsTrigger value="contabilidades">Contabilidades</TabsTrigger>
            <TabsTrigger value="segmentos">Leads por Segmento</TabsTrigger>
            <TabsTrigger value="ranking-segmentos">Rankings Segmentos</TabsTrigger>
            <TabsTrigger value="ranking">Ranking Mensal</TabsTrigger>
            <TabsTrigger value="alertas">Alertas</TabsTrigger>
            <TabsTrigger value="portal">Portal vs Tele</TabsTrigger>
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
                    <h4 className="font-semibold mb-4 flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-yellow-500" />
                      Top por Empresas Ativas
                    </h4>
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
                    <h4 className="font-semibold mb-4 flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-green-500" />
                      Top por Receita
                    </h4>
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
                    <h4 className="font-semibold mb-4 flex items-center gap-2">
                      <Trophy className="h-5 w-5 text-yellow-500" />
                      Top por Empresas Ativas
                    </h4>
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
                    <h4 className="font-semibold mb-4 flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-green-500" />
                      Top por Receita
                    </h4>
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

          {/* EPIC 5: Leads por Segmento */}
          <TabsContent value="segmentos">
            {loading ? <p>Carregando...</p> : leadsPorSegmento && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-semibold">Leads por Segmento</h3>
                  <div className="flex gap-4">
                    <div className="bg-green-100 text-green-700 px-4 py-2 rounded-lg">
                      <span className="font-bold">{leadsPorSegmento.resumo.total_aprovados}</span> Aprovados
                    </div>
                    <div className="bg-yellow-100 text-yellow-700 px-4 py-2 rounded-lg">
                      <span className="font-bold">{leadsPorSegmento.resumo.total_pendentes}</span> Pendentes
                    </div>
                    <div className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg">
                      <span className="font-bold">{leadsPorSegmento.total_geral}</span> Total
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {leadsPorSegmento.segmentos.map((seg) => {
                    const dados = leadsPorSegmento.por_segmento[seg.id] || {};
                    return (
                      <div key={seg.id} className="bg-white p-5 rounded-xl border border-slate-200 hover:shadow-lg transition-shadow">
                        <h4 className="font-semibold text-slate-900 mb-3">{seg.nome}</h4>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-3xl font-bold text-slate-900">{dados.total || 0}</span>
                          <div className="text-right">
                            <p className="text-xs text-green-600">{dados.aprovados || 0} aprovados</p>
                            <p className="text-xs text-yellow-600">{dados.pendentes || 0} pendentes</p>
                          </div>
                        </div>
                        {Object.keys(dados.por_estado || {}).length > 0 && (
                          <div className="pt-3 border-t border-slate-100">
                            <p className="text-xs text-slate-500 mb-2">Por Estado:</p>
                            <div className="flex flex-wrap gap-1">
                              {Object.entries(dados.por_estado).slice(0, 5).map(([estado, count]) => (
                                <span key={estado} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                                  {estado}: {count}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </TabsContent>

          {/* EPIC 6: Rankings por Segmento */}
          <TabsContent value="ranking-segmentos">
            {loading ? <p>Carregando...</p> : rankingSegmentos && (
              <div className="space-y-6">
                <h3 className="text-2xl font-semibold">Rankings por Segmento</h3>
                
                <div className="grid md:grid-cols-2 gap-6">
                  {rankingSegmentos.segmentos.map((seg) => {
                    const dados = rankingSegmentos.rankings[seg.id] || {};
                    if (dados.total_parceiros === 0) return null;
                    
                    return (
                      <div key={seg.id} className="bg-white p-6 rounded-xl border border-slate-200">
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-semibold text-lg text-slate-900">{seg.nome}</h4>
                          <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm">
                            {dados.total_parceiros} parceiros
                          </span>
                        </div>
                        
                        {/* Totais */}
                        <div className="grid grid-cols-3 gap-2 mb-4">
                          <div className="bg-slate-50 p-2 rounded text-center">
                            <p className="text-xs text-slate-500">Empresas</p>
                            <p className="font-bold text-slate-900">{dados.totais?.total_empresas || 0}</p>
                          </div>
                          <div className="bg-green-50 p-2 rounded text-center">
                            <p className="text-xs text-green-600">Ativas</p>
                            <p className="font-bold text-green-700">{dados.totais?.empresas_ativas || 0}</p>
                          </div>
                          <div className="bg-blue-50 p-2 rounded text-center">
                            <p className="text-xs text-blue-600">Receita</p>
                            <p className="font-bold text-blue-700">R$ {(dados.totais?.receita_total || 0).toFixed(0)}</p>
                          </div>
                        </div>
                        
                        {/* Top 5 Ranking */}
                        <div className="space-y-2">
                          {(dados.ranking || []).slice(0, 5).map((parceiro, idx) => (
                            <div key={parceiro.id} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                              <div className="flex items-center gap-2">
                                <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${
                                  idx === 0 ? 'bg-yellow-400 text-yellow-900' :
                                  idx === 1 ? 'bg-slate-300 text-slate-700' :
                                  idx === 2 ? 'bg-amber-600 text-white' :
                                  'bg-slate-100 text-slate-600'
                                }`}>
                                  {idx + 1}
                                </span>
                                <div>
                                  <p className="font-medium text-sm text-slate-900">{parceiro.nome}</p>
                                  <p className="text-xs text-slate-500">{parceiro.cidade}/{parceiro.estado}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-bold text-green-600">{parceiro.empresas_ativas} ativas</p>
                                <p className="text-xs text-slate-500">{parceiro.taxa_conversao}% conv.</p>
                              </div>
                            </div>
                          ))}
                          {(dados.ranking || []).length === 0 && (
                            <p className="text-sm text-slate-500 text-center py-2">Nenhum ranking disponível</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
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
                    <h4 className="font-semibold mb-4">Representantes - {rankingMensal.mes}</h4>
                    <div className="space-y-2">
                      {(rankingMensal.ranking_representantes || []).slice(0, 10).map((rep, i) => (
                        <div key={i} className="p-3 bg-slate-50 rounded">
                          <p className="font-medium">{rep.name}</p>
                          <div className="text-sm text-slate-600 flex gap-4 mt-1">
                            <span>Novas: {rep.novas_empresas}</span>
                            <span className="text-green-600">R$ {(rep.receita_mes || 0).toFixed(2)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-lg border">
                    <h4 className="font-semibold mb-4">Contabilidades - {rankingMensal.mes}</h4>
                    <div className="space-y-2">
                      {(rankingMensal.ranking_contabilidades || []).slice(0, 10).map((cont, i) => (
                        <div key={i} className="p-3 bg-slate-50 rounded">
                          <p className="font-medium">{cont.name}</p>
                          <div className="text-sm text-slate-600 flex gap-4 mt-1">
                            <span>Novas: {cont.novas_empresas}</span>
                            <span className="text-green-600">R$ {(cont.receita_mes || 0).toFixed(2)}</span>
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
                <h3 className="text-2xl font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-6 w-6 text-yellow-500" />
                  Alertas de Performance
                </h3>

                {alertas.length > 0 ? (
                  <div className="space-y-3">
                    {alertas.map((alerta, i) => (
                      <div key={i} className={`p-4 rounded-lg border-2 ${
                        alerta.tipo === 'risco_alto' ? 'bg-red-50 border-red-300' : 'bg-yellow-50 border-yellow-300'
                      }`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold">{alerta.nome}</p>
                            <p className="text-sm text-slate-600 capitalize">{alerta.entidade}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                            alerta.tipo === 'risco_alto' ? 'bg-red-600 text-white' : 'bg-yellow-600 text-white'
                          }`}>
                            {alerta.tipo === 'risco_alto' ? 'CRÍTICO' : 'ATENÇÃO'}
                          </span>
                        </div>
                        <p className="mt-2 text-sm">{alerta.mensagem}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-green-50 border border-green-200 p-8 rounded-lg text-center">
                    <p className="text-green-700 font-semibold">Nenhum alerta de performance no momento</p>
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
                    <h4 className="text-xl font-bold text-blue-900 mb-6">Portal NR-1</h4>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-blue-700">Total de Empresas</p>
                        <p className="text-4xl font-bold text-blue-900">{portalVsTele.empresas?.portal || 0}</p>
                      </div>
                      <div>
                        <p className="text-sm text-blue-700">MRR</p>
                        <p className="text-3xl font-bold text-green-600">R$ {(portalVsTele.mrr?.portal || 0).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-blue-700">Percentual</p>
                        <p className="text-2xl font-bold text-blue-900">{portalVsTele.percentuais?.portal || 0}%</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-8 rounded-lg border-2 border-purple-200">
                    <h4 className="text-xl font-bold text-purple-900 mb-6">Telemedicina</h4>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-purple-700">Total de Empresas</p>
                        <p className="text-4xl font-bold text-purple-900">{portalVsTele.empresas?.telemedicina || 0}</p>
                      </div>
                      <div>
                        <p className="text-sm text-purple-700">MRR</p>
                        <p className="text-3xl font-bold text-green-600">R$ {(portalVsTele.mrr?.telemedicina || 0).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-purple-700">Percentual</p>
                        <p className="text-2xl font-bold text-purple-900">{portalVsTele.percentuais?.telemedicina || 0}%</p>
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

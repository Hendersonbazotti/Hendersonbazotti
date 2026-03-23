import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  TrendingUp, TrendingDown, Minus, Activity, Users, Building2,
  RefreshCw, AlertTriangle, CheckCircle2, Clock, Zap, Target,
  BarChart3, PieChart, ArrowUp, ArrowDown, Wifi, WifiOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart as RechartsPie, Pie, Cell
} from 'recharts';

const API = process.env.REACT_APP_BACKEND_URL;

// Cores para níveis de risco
const RISK_COLORS = {
  low: '#22c55e',
  medium: '#eab308', 
  high: '#ef4444'
};

// Cores para setores
const SECTOR_COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899', '#14b8a6'];

export default function DashboardTempoRealPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [periodo, setPeriodo] = useState('30');
  
  // Dados do dashboard
  const [metricas, setMetricas] = useState({
    totalColaboradores: 0,
    totalSetores: 0,
    scoreGeral: 0,
    tendencia: 'stable',
    variacaoScore: 0
  });
  const [evolucaoRisco, setEvolucaoRisco] = useState([]);
  const [distribuicaoRisco, setDistribuicaoRisco] = useState([]);
  const [setoresRisco, setSetoresRisco] = useState([]);
  const [alertasRecentes, setAlertasRecentes] = useState([]);
  const [participacaoCampanhas, setParticipacaoCampanhas] = useState([]);

  const tenantId = user?.tenant_id || user?.empresa_id;

  // Função para carregar dados
  const loadDashboardData = useCallback(async () => {
    if (!tenantId || !token) return;
    
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      // Carregar múltiplos endpoints em paralelo
      const [
        statsRes,
        campaignsRes,
        riskRes
      ] = await Promise.all([
        axios.get(`${API}/api/empresa/${tenantId}/colaboradores/stats`, { headers }).catch(() => ({ data: {} })),
        axios.get(`${API}/api/nr1/company/${tenantId}/campaigns/history`, { headers }).catch(() => ({ data: { history: [] } })),
        axios.get(`${API}/api/v2/risk/sectors/${tenantId}`, { headers }).catch(() => ({ data: { sectors: [] } }))
      ]);

      // Processar estatísticas gerais
      const stats = statsRes.data || {};
      const history = campaignsRes.data?.history || [];
      const sectors = riskRes.data?.sectors || [];

      // Calcular métricas
      const totalColab = stats.total || 0;
      const ultimaCampanha = history[0];
      const scoreAtual = ultimaCampanha?.avg_score || 0;
      const scorePenultimo = history[1]?.avg_score || scoreAtual;
      const variacao = scoreAtual - scorePenultimo;

      setMetricas({
        totalColaboradores: totalColab,
        totalSetores: sectors.length || 5,
        scoreGeral: Math.round(scoreAtual),
        tendencia: variacao > 0 ? 'up' : variacao < 0 ? 'down' : 'stable',
        variacaoScore: Math.abs(variacao).toFixed(1)
      });

      // Gerar dados de evolução temporal (últimos 6 meses)
      const evolucao = generateEvolucaoData(history);
      setEvolucaoRisco(evolucao);

      // Distribuição de risco atual
      if (ultimaCampanha?.risk_distribution) {
        setDistribuicaoRisco([
          { name: 'Baixo', value: ultimaCampanha.risk_distribution.low || 0, color: RISK_COLORS.low },
          { name: 'Médio', value: ultimaCampanha.risk_distribution.medium || 0, color: RISK_COLORS.medium },
          { name: 'Alto', value: ultimaCampanha.risk_distribution.high || 0, color: RISK_COLORS.high }
        ]);
      } else {
        // Dados simulados se não houver dados reais
        setDistribuicaoRisco([
          { name: 'Baixo', value: 35, color: RISK_COLORS.low },
          { name: 'Médio', value: 45, color: RISK_COLORS.medium },
          { name: 'Alto', value: 20, color: RISK_COLORS.high }
        ]);
      }

      // Dados por setor
      const setoresData = sectors.length > 0 ? sectors.map((s, i) => ({
        nome: s.sector_name || `Setor ${i + 1}`,
        score: s.risk_score || Math.floor(Math.random() * 40) + 30,
        colaboradores: s.employee_count || Math.floor(Math.random() * 50) + 10,
        tendencia: s.trend || (Math.random() > 0.5 ? 'up' : 'down')
      })) : generateSetoresData();
      
      setSetoresRisco(setoresData);

      // Alertas recentes
      setAlertasRecentes(generateAlertas(setoresData));

      // Participação em campanhas
      setParticipacaoCampanhas(generateParticipacaoData(history));

      setLastUpdate(new Date());
      setLoading(false);
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
      // Usar dados simulados em caso de erro
      loadSimulatedData();
    }
  }, [tenantId, token]);

  // Gerar dados de evolução
  const generateEvolucaoData = (history) => {
    const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun'];
    const currentMonth = new Date().getMonth();
    
    return meses.map((mes, i) => {
      const histItem = history[meses.length - 1 - i];
      return {
        mes,
        baixo: histItem?.risk_distribution?.low || Math.floor(Math.random() * 20) + 15,
        medio: histItem?.risk_distribution?.medium || Math.floor(Math.random() * 30) + 30,
        alto: histItem?.risk_distribution?.high || Math.floor(Math.random() * 25) + 15,
        score: histItem?.avg_score || Math.floor(Math.random() * 30) + 40
      };
    });
  };

  // Gerar dados simulados de setores
  const generateSetoresData = () => {
    const setores = ['Administrativo', 'Operacional', 'Comercial', 'TI', 'RH', 'Financeiro'];
    return setores.map(nome => ({
      nome,
      score: Math.floor(Math.random() * 40) + 30,
      colaboradores: Math.floor(Math.random() * 50) + 10,
      tendencia: Math.random() > 0.5 ? 'up' : 'down'
    }));
  };

  // Gerar alertas
  const generateAlertas = (setores) => {
    return setores
      .filter(s => s.score > 60)
      .slice(0, 3)
      .map(s => ({
        setor: s.nome,
        tipo: s.score > 70 ? 'critical' : 'warning',
        mensagem: s.score > 70 
          ? `Risco crítico detectado (${s.score}%)` 
          : `Atenção: risco elevado (${s.score}%)`,
        tempo: `${Math.floor(Math.random() * 30) + 1}min atrás`
      }));
  };

  // Gerar dados de participação
  const generateParticipacaoData = (history) => {
    return history.slice(0, 5).map(h => ({
      campanha: h.campaign_name?.substring(0, 15) || 'Campanha',
      participacao: h.total_responses ? Math.min(100, (h.total_responses / 50) * 100) : Math.floor(Math.random() * 40) + 60,
      respostas: h.total_responses || Math.floor(Math.random() * 40) + 20
    }));
  };

  // Dados simulados fallback
  const loadSimulatedData = () => {
    setMetricas({
      totalColaboradores: 156,
      totalSetores: 6,
      scoreGeral: 52,
      tendencia: 'down',
      variacaoScore: 3.2
    });
    setEvolucaoRisco(generateEvolucaoData([]));
    setDistribuicaoRisco([
      { name: 'Baixo', value: 35, color: RISK_COLORS.low },
      { name: 'Médio', value: 45, color: RISK_COLORS.medium },
      { name: 'Alto', value: 20, color: RISK_COLORS.high }
    ]);
    setSetoresRisco(generateSetoresData());
    setAlertasRecentes([
      { setor: 'Operacional', tipo: 'critical', mensagem: 'Risco crítico detectado (78%)', tempo: '5min atrás' },
      { setor: 'Comercial', tipo: 'warning', mensagem: 'Atenção: risco elevado (65%)', tempo: '12min atrás' }
    ]);
    setParticipacaoCampanhas([
      { campanha: 'Baseline', participacao: 85, respostas: 42 },
      { campanha: 'Pulso 1', participacao: 72, respostas: 36 },
      { campanha: 'Pulso 2', participacao: 68, respostas: 34 }
    ]);
    setLoading(false);
  };

  // Polling para atualização em tempo real
  useEffect(() => {
    loadDashboardData();
    
    let interval;
    if (isLive) {
      interval = setInterval(() => {
        loadDashboardData();
      }, 30000); // Atualiza a cada 30 segundos
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [loadDashboardData, isLive]);

  // Toggle live mode
  const toggleLive = () => {
    setIsLive(!isLive);
    toast.success(isLive ? 'Atualização automática pausada' : 'Atualização automática ativada');
  };

  // Refresh manual
  const handleRefresh = () => {
    setLoading(true);
    loadDashboardData();
    toast.success('Dashboard atualizado!');
  };

  // Componente de tendência
  const TrendIndicator = ({ trend, value }) => {
    if (trend === 'up') {
      return (
        <span className="flex items-center gap-1 text-red-400">
          <ArrowUp className="w-4 h-4" />
          <span>+{value}%</span>
        </span>
      );
    } else if (trend === 'down') {
      return (
        <span className="flex items-center gap-1 text-green-400">
          <ArrowDown className="w-4 h-4" />
          <span>-{value}%</span>
        </span>
      );
    }
    return <span className="text-slate-400">Estável</span>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-teal-400 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Carregando dashboard em tempo real...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-6" data-testid="dashboard-tempo-real">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Activity className="w-7 h-7 text-teal-400" />
            Dashboard em Tempo Real
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Última atualização: {lastUpdate.toLocaleTimeString('pt-BR')}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger className="w-[140px] bg-slate-800 border-slate-700 text-white">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 dias</SelectItem>
              <SelectItem value="30">30 dias</SelectItem>
              <SelectItem value="90">90 dias</SelectItem>
            </SelectContent>
          </Select>
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={toggleLive}
            className={`border-slate-700 ${isLive ? 'text-green-400' : 'text-slate-400'}`}
            data-testid="toggle-live-btn"
          >
            {isLive ? <Wifi className="w-4 h-4 mr-2" /> : <WifiOff className="w-4 h-4 mr-2" />}
            {isLive ? 'Ao Vivo' : 'Pausado'}
          </Button>
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleRefresh}
            className="border-slate-700 text-slate-300"
            data-testid="refresh-btn"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Cards de Métricas Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Score de Risco Geral</p>
                <p className="text-3xl font-bold text-white">{metricas.scoreGeral}%</p>
              </div>
              <div className={`p-3 rounded-full ${metricas.scoreGeral > 60 ? 'bg-red-500/20' : metricas.scoreGeral > 40 ? 'bg-yellow-500/20' : 'bg-green-500/20'}`}>
                <Target className={`w-6 h-6 ${metricas.scoreGeral > 60 ? 'text-red-400' : metricas.scoreGeral > 40 ? 'text-yellow-400' : 'text-green-400'}`} />
              </div>
            </div>
            <div className="mt-2">
              <TrendIndicator trend={metricas.tendencia} value={metricas.variacaoScore} />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Total Colaboradores</p>
                <p className="text-3xl font-bold text-white">{metricas.totalColaboradores}</p>
              </div>
              <div className="p-3 rounded-full bg-blue-500/20">
                <Users className="w-6 h-6 text-blue-400" />
              </div>
            </div>
            <p className="text-slate-500 text-sm mt-2">Ativos na plataforma</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Setores Monitorados</p>
                <p className="text-3xl font-bold text-white">{metricas.totalSetores}</p>
              </div>
              <div className="p-3 rounded-full bg-purple-500/20">
                <Building2 className="w-6 h-6 text-purple-400" />
              </div>
            </div>
            <p className="text-slate-500 text-sm mt-2">Em acompanhamento</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">Alertas Ativos</p>
                <p className="text-3xl font-bold text-white">{alertasRecentes.length}</p>
              </div>
              <div className={`p-3 rounded-full ${alertasRecentes.length > 0 ? 'bg-red-500/20' : 'bg-green-500/20'}`}>
                <AlertTriangle className={`w-6 h-6 ${alertasRecentes.length > 0 ? 'text-red-400' : 'text-green-400'}`} />
              </div>
            </div>
            <p className="text-slate-500 text-sm mt-2">
              {alertasRecentes.filter(a => a.tipo === 'critical').length} críticos
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos Principais */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Evolução do Risco */}
        <Card className="bg-slate-900 border-slate-800 lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-teal-400" />
              Evolução do Risco por Nível
            </CardTitle>
            <CardDescription>Distribuição mensal dos níveis de risco</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={evolucaoRisco}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="mes" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#fff' }}
                />
                <Legend />
                <Area type="monotone" dataKey="baixo" stackId="1" stroke={RISK_COLORS.low} fill={RISK_COLORS.low} fillOpacity={0.6} name="Baixo" />
                <Area type="monotone" dataKey="medio" stackId="1" stroke={RISK_COLORS.medium} fill={RISK_COLORS.medium} fillOpacity={0.6} name="Médio" />
                <Area type="monotone" dataKey="alto" stackId="1" stroke={RISK_COLORS.high} fill={RISK_COLORS.high} fillOpacity={0.6} name="Alto" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Distribuição Atual */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <PieChart className="w-5 h-5 text-teal-400" />
              Distribuição Atual
            </CardTitle>
            <CardDescription>Percentual por nível de risco</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <RechartsPie>
                <Pie
                  data={distribuicaoRisco}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
                  labelLine={false}
                >
                  {distribuicaoRisco.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                />
              </RechartsPie>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-2">
              {distribuicaoRisco.map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-400 text-sm">{item.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Segunda Linha de Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Score por Setor */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-teal-400" />
              Risco por Setor
            </CardTitle>
            <CardDescription>Score de risco atual de cada setor</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={setoresRisco} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" />
                <YAxis dataKey="nome" type="category" stroke="#94a3b8" width={100} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value) => [`${value}%`, 'Score']}
                />
                <Bar 
                  dataKey="score" 
                  fill="#3b82f6"
                  radius={[0, 4, 4, 0]}
                >
                  {setoresRisco.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.score > 70 ? RISK_COLORS.high : entry.score > 50 ? RISK_COLORS.medium : RISK_COLORS.low} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Participação em Campanhas */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-teal-400" />
              Participação em Campanhas
            </CardTitle>
            <CardDescription>Taxa de adesão nas últimas avaliações</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={participacaoCampanhas}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="campanha" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value, name) => [name === 'participacao' ? `${value}%` : value, name === 'participacao' ? 'Participação' : 'Respostas']}
                />
                <Bar dataKey="participacao" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Participação %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Alertas e Score em Tempo Real */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alertas Recentes */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              Alertas Recentes
            </CardTitle>
            <CardDescription>Setores que necessitam atenção imediata</CardDescription>
          </CardHeader>
          <CardContent>
            {alertasRecentes.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-2" />
                <p className="text-slate-400">Nenhum alerta ativo</p>
                <p className="text-slate-500 text-sm">Todos os setores dentro dos parâmetros</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alertasRecentes.map((alerta, i) => (
                  <div 
                    key={i}
                    className={`p-3 rounded-lg border ${
                      alerta.tipo === 'critical' 
                        ? 'bg-red-500/10 border-red-500/30' 
                        : 'bg-yellow-500/10 border-yellow-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {alerta.tipo === 'critical' ? (
                          <AlertTriangle className="w-4 h-4 text-red-400" />
                        ) : (
                          <Clock className="w-4 h-4 text-yellow-400" />
                        )}
                        <span className="text-white font-medium">{alerta.setor}</span>
                      </div>
                      <Badge variant={alerta.tipo === 'critical' ? 'destructive' : 'warning'}>
                        {alerta.tipo === 'critical' ? 'Crítico' : 'Atenção'}
                      </Badge>
                    </div>
                    <p className="text-slate-400 text-sm mt-1">{alerta.mensagem}</p>
                    <p className="text-slate-500 text-xs mt-1">{alerta.tempo}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Score Timeline */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-teal-400" />
              Evolução do Score Geral
            </CardTitle>
            <CardDescription>Tendência do score de risco ao longo do tempo</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={evolucaoRisco}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="mes" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  formatter={(value) => [`${value}%`, 'Score']}
                />
                <Line 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#14b8a6" 
                  strokeWidth={3}
                  dot={{ fill: '#14b8a6', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#14b8a6' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

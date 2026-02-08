import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Filter, BarChart3, TrendingUp, TrendingDown, Users,
  Building2, Clock, Briefcase, Download, RefreshCw, Loader2,
  ChevronDown, ChevronUp, Medal, Target, AlertTriangle, CheckCircle2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// Demo data for advanced filters
const DEMO_DATA = {
  shifts: [
    { id: 'manha', name: 'Manhã', employees: 45, avg_score: 42, risk_high: 5, risk_medium: 15, risk_low: 25, trend: -3 },
    { id: 'tarde', name: 'Tarde', employees: 38, avg_score: 55, risk_high: 8, risk_medium: 18, risk_low: 12, trend: +5 },
    { id: 'noite', name: 'Noite', employees: 22, avg_score: 68, risk_high: 10, risk_medium: 8, risk_low: 4, trend: +2 },
    { id: 'administrativo', name: 'Administrativo', employees: 35, avg_score: 38, risk_high: 3, risk_medium: 12, risk_low: 20, trend: -5 }
  ],
  units: [
    { id: 'matriz', name: 'Matriz - São Paulo', employees: 80, avg_score: 45, risk_high: 12, risk_medium: 28, risk_low: 40, trend: -2 },
    { id: 'filial-rj', name: 'Filial - Rio de Janeiro', employees: 35, avg_score: 52, risk_high: 8, risk_medium: 15, risk_low: 12, trend: +3 },
    { id: 'filial-mg', name: 'Filial - Belo Horizonte', employees: 25, avg_score: 62, risk_high: 6, risk_medium: 10, risk_low: 9, trend: +7 }
  ],
  roles: [
    { id: 'operador', name: 'Operador', employees: 50, avg_score: 58, risk_high: 12, risk_medium: 22, risk_low: 16, trend: +2 },
    { id: 'analista', name: 'Analista', employees: 30, avg_score: 45, risk_high: 5, risk_medium: 12, risk_low: 13, trend: -3 },
    { id: 'supervisor', name: 'Supervisor', employees: 15, avg_score: 52, risk_high: 4, risk_medium: 6, risk_low: 5, trend: 0 },
    { id: 'gerente', name: 'Gerente', employees: 8, avg_score: 38, risk_high: 1, risk_medium: 3, risk_low: 4, trend: -5 },
    { id: 'diretor', name: 'Diretor', employees: 5, avg_score: 35, risk_high: 0, risk_medium: 2, risk_low: 3, trend: -2 },
    { id: 'auxiliar', name: 'Auxiliar', employees: 32, avg_score: 48, risk_high: 4, risk_medium: 10, risk_low: 18, trend: +1 }
  ],
  sectors: [
    { id: 'producao', name: 'Produção', employees: 45, avg_score: 65, risk_high: 12, trend: +3 },
    { id: 'administrativo', name: 'Administrativo', employees: 20, avg_score: 42, risk_high: 3, trend: -2 },
    { id: 'comercial', name: 'Comercial', employees: 25, avg_score: 48, risk_high: 5, trend: +1 },
    { id: 'ti', name: 'TI', employees: 15, avg_score: 55, risk_high: 4, trend: +5 },
    { id: 'rh', name: 'RH', employees: 10, avg_score: 35, risk_high: 1, trend: -4 },
    { id: 'financeiro', name: 'Financeiro', employees: 12, avg_score: 52, risk_high: 3, trend: 0 }
  ]
};

const getRiskLevel = (score) => {
  if (score <= 40) return { level: 'low', color: 'text-green-400', bg: 'bg-green-500/20', label: 'Baixo' };
  if (score <= 70) return { level: 'medium', color: 'text-amber-400', bg: 'bg-amber-500/20', label: 'Moderado' };
  return { level: 'high', color: 'text-red-400', bg: 'bg-red-500/20', label: 'Alto' };
};

const TrendBadge = ({ value }) => {
  if (value === 0) return <Badge className="bg-slate-600">Estável</Badge>;
  if (value < 0) return (
    <Badge className="bg-green-500/20 text-green-400">
      <TrendingDown className="h-3 w-3 mr-1" />
      {Math.abs(value)} pts
    </Badge>
  );
  return (
    <Badge className="bg-red-500/20 text-red-400">
      <TrendingUp className="h-3 w-3 mr-1" />
      +{value} pts
    </Badge>
  );
};

const RankingCard = ({ data, title, icon: Icon, sortKey = 'avg_score' }) => {
  const [sortOrder, setSortOrder] = useState('desc');
  
  const sortedData = [...data].sort((a, b) => {
    const multiplier = sortOrder === 'desc' ? -1 : 1;
    return (a[sortKey] - b[sortKey]) * multiplier;
  });

  const companyAvg = Math.round(data.reduce((acc, d) => acc + d.avg_score, 0) / data.length);

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-white text-lg flex items-center gap-2">
            <Icon className="h-5 w-5 text-teal-400" />
            {title}
          </CardTitle>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            className="text-slate-400 hover:text-white"
          >
            {sortOrder === 'desc' ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
            Score
          </Button>
        </div>
        <CardDescription className="text-slate-400">
          Média geral: <span className="text-white font-medium">{companyAvg}</span> pontos
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {sortedData.map((item, index) => {
          const risk = getRiskLevel(item.avg_score);
          const isAboveAvg = item.avg_score > companyAvg;
          
          return (
            <div 
              key={item.id}
              className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-lg"
            >
              {/* Ranking Position */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                index === 0 && sortOrder === 'asc' ? 'bg-green-500/20 text-green-400' :
                index === 0 && sortOrder === 'desc' ? 'bg-red-500/20 text-red-400' :
                'bg-slate-700 text-slate-400'
              }`}>
                {index + 1}
              </div>
              
              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-white font-medium truncate">{item.name}</p>
                  {index === 0 && (
                    <Medal className={`h-4 w-4 ${sortOrder === 'asc' ? 'text-green-400' : 'text-red-400'}`} />
                  )}
                </div>
                <p className="text-slate-400 text-xs">{item.employees} colaboradores</p>
              </div>
              
              {/* Score */}
              <div className="text-right">
                <p className={`text-lg font-bold ${risk.color}`}>{item.avg_score}</p>
                <TrendBadge value={item.trend} />
              </div>
              
              {/* Comparison to avg */}
              <div className={`w-2 h-12 rounded-full ${isAboveAvg ? 'bg-red-500' : 'bg-green-500'}`} 
                   title={isAboveAvg ? 'Acima da média' : 'Abaixo da média'} />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};

export default function FiltrosAvancadosPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('shifts');
  const [selectedShift, setSelectedShift] = useState('all');
  const [selectedUnit, setSelectedUnit] = useState('all');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedSector, setSelectedSector] = useState('all');

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (token && tenantId) {
      loadData();
    }
  }, [token, tenantId]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Get available filters
      const filtersResponse = await axios.get(`${API}/api/v2/reports/filters/${tenantId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Transform the data for the UI
      const filters = filtersResponse.data?.filters || {};
      const transformedData = {
        shifts: (filters.shifts || []).map(s => ({
          id: s.id,
          name: s.name,
          employees: 0,
          avg_score: 50,
          risk_high: 0,
          risk_medium: 0,
          risk_low: 0,
          trend: 0
        })),
        units: (filters.units || []).map(u => ({
          id: u.id,
          name: u.name,
          employees: 0,
          avg_score: 50,
          risk_high: 0,
          risk_medium: 0,
          risk_low: 0,
          trend: 0
        })),
        roles: (filters.roles || []).map(r => ({
          id: r.id,
          name: r.name,
          employees: 0,
          avg_score: 50,
          risk_high: 0,
          risk_medium: 0,
          risk_low: 0,
          trend: 0
        })),
        sectors: (filters.sectors || []).map(s => ({
          id: s.id,
          name: s.name,
          employees: 0,
          avg_score: 50,
          risk_high: 0,
          trend: 0
        }))
      };
      
      // Use demo data if no real filters available
      if (transformedData.shifts.length === 0 && transformedData.units.length === 0 && 
          transformedData.roles.length === 0 && transformedData.sectors.length === 0) {
        setData(DEMO_DATA);
      } else {
        setData(transformedData.sectors.length > 0 || transformedData.shifts.length > 0 ? transformedData : DEMO_DATA);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setData(DEMO_DATA);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredStats = () => {
    if (!data) return null;
    
    let filtered = {
      totalEmployees: 0,
      avgScore: 0,
      highRisk: 0,
      mediumRisk: 0,
      lowRisk: 0
    };

    // Aggregate based on active tab
    const sourceData = data[activeTab] || [];
    sourceData.forEach(item => {
      filtered.totalEmployees += item.employees;
      filtered.avgScore += item.avg_score * item.employees;
      filtered.highRisk += item.risk_high || 0;
      filtered.mediumRisk += item.risk_medium || 0;
      filtered.lowRisk += item.risk_low || 0;
    });

    if (filtered.totalEmployees > 0) {
      filtered.avgScore = Math.round(filtered.avgScore / filtered.totalEmployees);
    }

    return filtered;
  };

  const stats = getFilteredStats();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button 
              onClick={() => navigate('/dashboard/empresa')}
              variant="ghost"
              className="text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Filter className="h-6 w-6 text-blue-400" />
                Filtros Avançados
              </h1>
              <p className="text-slate-400 text-sm">
                Análise comparativa por turno, unidade e cargo
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={loadData} className="border-slate-600 text-white">
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
          </div>
        </div>

        {/* Quick Filters */}
        <Card className="bg-slate-800 border-slate-700 mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <span className="text-slate-400 text-sm">Filtrar:</span>
              </div>
              
              <Select value={selectedShift} onValueChange={setSelectedShift}>
                <SelectTrigger className="w-36 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Turno" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todos Turnos</SelectItem>
                  {data?.shifts?.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedUnit} onValueChange={setSelectedUnit}>
                <SelectTrigger className="w-44 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Unidade" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todas Unidades</SelectItem>
                  {data?.units?.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger className="w-36 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Cargo" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todos Cargos</SelectItem>
                  {data?.roles?.map(r => (
                    <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedSector} onValueChange={setSelectedSector}>
                <SelectTrigger className="w-36 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Setor" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todos Setores</SelectItem>
                  {data?.sectors?.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Summary Stats */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-500/20 p-2 rounded-lg">
                    <Users className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Colaboradores</p>
                    <p className="text-2xl font-bold text-white">{stats.totalEmployees}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="bg-purple-500/20 p-2 rounded-lg">
                    <Target className="h-5 w-5 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Score Médio</p>
                    <p className="text-2xl font-bold text-white">{stats.avgScore}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="bg-red-500/20 p-2 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-red-400" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Alto Risco</p>
                    <p className="text-2xl font-bold text-red-400">{stats.highRisk}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="bg-amber-500/20 p-2 rounded-lg">
                    <BarChart3 className="h-5 w-5 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Moderado</p>
                    <p className="text-2xl font-bold text-amber-400">{stats.mediumRisk}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="bg-green-500/20 p-2 rounded-lg">
                    <CheckCircle2 className="h-5 w-5 text-green-400" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">Baixo Risco</p>
                    <p className="text-2xl font-bold text-green-400">{stats.lowRisk}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tabs for different views */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="shifts" className="data-[state=active]:bg-blue-600">
              <Clock className="h-4 w-4 mr-2" />
              Por Turno
            </TabsTrigger>
            <TabsTrigger value="units" className="data-[state=active]:bg-blue-600">
              <Building2 className="h-4 w-4 mr-2" />
              Por Unidade
            </TabsTrigger>
            <TabsTrigger value="roles" className="data-[state=active]:bg-blue-600">
              <Briefcase className="h-4 w-4 mr-2" />
              Por Cargo
            </TabsTrigger>
            <TabsTrigger value="sectors" className="data-[state=active]:bg-blue-600">
              <Users className="h-4 w-4 mr-2" />
              Por Setor
            </TabsTrigger>
          </TabsList>

          {/* Shifts Tab */}
          <TabsContent value="shifts">
            <RankingCard 
              data={data?.shifts || []} 
              title="Ranking por Turno"
              icon={Clock}
            />
          </TabsContent>

          {/* Units Tab */}
          <TabsContent value="units">
            <RankingCard 
              data={data?.units || []} 
              title="Ranking por Unidade"
              icon={Building2}
            />
          </TabsContent>

          {/* Roles Tab */}
          <TabsContent value="roles">
            <RankingCard 
              data={data?.roles || []} 
              title="Ranking por Cargo"
              icon={Briefcase}
            />
          </TabsContent>

          {/* Sectors Tab */}
          <TabsContent value="sectors">
            <RankingCard 
              data={data?.sectors || []} 
              title="Ranking por Setor"
              icon={Users}
            />
          </TabsContent>
        </Tabs>

        {/* Comparison Legend */}
        <Card className="bg-slate-800 border-slate-700 mt-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center justify-center gap-6">
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 rounded-full bg-red-500" />
                <span className="text-slate-300 text-sm">Acima da média (pior)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-6 rounded-full bg-green-500" />
                <span className="text-slate-300 text-sm">Abaixo da média (melhor)</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-green-400" />
                <span className="text-slate-300 text-sm">Melhoria no período</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-red-400" />
                <span className="text-slate-300 text-sm">Piora no período</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, AlertTriangle, TrendingUp, TrendingDown, Minus,
  Building2, Users, Clock, Filter, Download, RefreshCw, Loader2,
  ChevronRight, Calendar, Target, BarChart3, Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// Risk level configurations
const RISK_CONFIG = {
  low: { 
    color: 'bg-green-500', 
    textColor: 'text-green-400', 
    bgLight: 'bg-green-500/20',
    label: 'Baixo', 
    icon: '🟢',
    range: '0-40' 
  },
  medium: { 
    color: 'bg-amber-500', 
    textColor: 'text-amber-400', 
    bgLight: 'bg-amber-500/20',
    label: 'Moderado', 
    icon: '🟡',
    range: '41-70' 
  },
  high: { 
    color: 'bg-red-500', 
    textColor: 'text-red-400', 
    bgLight: 'bg-red-500/20',
    label: 'Alto', 
    icon: '🔴',
    range: '71-100' 
  }
};

// Demo data for sectors
const DEMO_SECTORS = [
  { 
    id: 'producao', 
    name: 'Produção', 
    employees: 45,
    current_score: 72, 
    risk_level: 'high',
    trend_30d: -5,
    trend_60d: -8,
    trend_90d: +3,
    last_evaluation: '2026-01-30',
    high_risk_count: 12,
    factors: ['Carga de trabalho', 'Pressão por metas']
  },
  { 
    id: 'administrativo', 
    name: 'Administrativo', 
    employees: 20,
    current_score: 45, 
    risk_level: 'medium',
    trend_30d: +2,
    trend_60d: -3,
    trend_90d: -5,
    last_evaluation: '2026-01-30',
    high_risk_count: 3,
    factors: ['Relacionamento interpessoal']
  },
  { 
    id: 'comercial', 
    name: 'Comercial', 
    employees: 15,
    current_score: 35, 
    risk_level: 'low',
    trend_30d: -2,
    trend_60d: -4,
    trend_90d: -8,
    last_evaluation: '2026-01-30',
    high_risk_count: 1,
    factors: []
  },
  { 
    id: 'ti', 
    name: 'TI', 
    employees: 12,
    current_score: 55, 
    risk_level: 'medium',
    trend_30d: +5,
    trend_60d: +3,
    trend_90d: 0,
    last_evaluation: '2026-01-30',
    high_risk_count: 2,
    factors: ['Demanda excessiva', 'Falta de recursos']
  },
  { 
    id: 'rh', 
    name: 'RH', 
    employees: 8,
    current_score: 28, 
    risk_level: 'low',
    trend_30d: -1,
    trend_60d: -2,
    trend_90d: -5,
    last_evaluation: '2026-01-30',
    high_risk_count: 0,
    factors: []
  },
  { 
    id: 'financeiro', 
    name: 'Financeiro', 
    employees: 10,
    current_score: 62, 
    risk_level: 'medium',
    trend_30d: +8,
    trend_60d: +4,
    trend_90d: +2,
    last_evaluation: '2026-01-30',
    high_risk_count: 4,
    factors: ['Pressão de fechamento']
  }
];

const getRiskLevel = (score) => {
  if (score <= 40) return 'low';
  if (score <= 70) return 'medium';
  return 'high';
};

const TrendIndicator = ({ value, size = 'default' }) => {
  if (value === 0) {
    return <Minus className={`${size === 'small' ? 'h-3 w-3' : 'h-4 w-4'} text-slate-400`} />;
  }
  if (value < 0) {
    return (
      <span className={`flex items-center gap-1 text-green-400 ${size === 'small' ? 'text-xs' : 'text-sm'}`}>
        <TrendingDown className={`${size === 'small' ? 'h-3 w-3' : 'h-4 w-4'}`} />
        {Math.abs(value)}
      </span>
    );
  }
  return (
    <span className={`flex items-center gap-1 text-red-400 ${size === 'small' ? 'text-xs' : 'text-sm'}`}>
      <TrendingUp className={`${size === 'small' ? 'h-3 w-3' : 'h-4 w-4'}`} />
      +{value}
    </span>
  );
};

export default function PainelRiscoSetorPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [sectors, setSectors] = useState([]);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const [selectedRiskFilter, setSelectedRiskFilter] = useState('all');
  const [sortBy, setSortBy] = useState('risk_desc');

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (token && tenantId) {
      loadData();
    }
  }, [token, tenantId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/api/v2/risk/sectors/${tenantId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data?.sectors?.length > 0) {
        setSectors(response.data.sectors);
      } else {
        // Use demo data if no real data
        setSectors(DEMO_SECTORS);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setSectors(DEMO_SECTORS);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredAndSortedSectors = () => {
    let filtered = [...sectors];
    
    // Filter by risk level
    if (selectedRiskFilter !== 'all') {
      filtered = filtered.filter(s => s.risk_level === selectedRiskFilter);
    }
    
    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'risk_desc':
          return b.current_score - a.current_score;
        case 'risk_asc':
          return a.current_score - b.current_score;
        case 'name':
          return a.name.localeCompare(b.name);
        case 'employees':
          return b.employees - a.employees;
        default:
          return 0;
      }
    });
    
    return filtered;
  };

  const getTrendValue = (sector) => {
    switch (selectedPeriod) {
      case '30d': return sector.trend_30d;
      case '60d': return sector.trend_60d;
      case '90d': return sector.trend_90d;
      default: return sector.trend_30d;
    }
  };

  const getOverallStats = () => {
    const total = sectors.length;
    const high = sectors.filter(s => s.risk_level === 'high').length;
    const medium = sectors.filter(s => s.risk_level === 'medium').length;
    const low = sectors.filter(s => s.risk_level === 'low').length;
    const avgScore = Math.round(sectors.reduce((acc, s) => acc + s.current_score, 0) / total) || 0;
    const totalHighRisk = sectors.reduce((acc, s) => acc + s.high_risk_count, 0);
    
    return { total, high, medium, low, avgScore, totalHighRisk };
  };

  const stats = getOverallStats();
  const filteredSectors = getFilteredAndSortedSectors();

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
                <Activity className="h-6 w-6 text-purple-400" />
                Painel de Risco por Setor
              </h1>
              <p className="text-slate-400 text-sm">
                Monitoramento em tempo real da saúde organizacional
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={loadData} className="border-slate-600 text-white">
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
            <Button className="bg-purple-600 hover:bg-purple-700">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-purple-500/20 p-2 rounded-lg">
                  <Building2 className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Setores</p>
                  <p className="text-2xl font-bold text-white">{stats.total}</p>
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
                  <p className="text-2xl font-bold text-red-400">{stats.high}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-amber-500/20 p-2 rounded-lg">
                  <Target className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Moderado</p>
                  <p className="text-2xl font-bold text-amber-400">{stats.medium}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-500/20 p-2 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-green-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Baixo</p>
                  <p className="text-2xl font-bold text-green-400">{stats.low}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-slate-600 p-2 rounded-lg">
                  <Users className="h-5 w-5 text-slate-300" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Colaboradores Alto Risco</p>
                  <p className="text-2xl font-bold text-white">{stats.totalHighRisk}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="bg-slate-800 border-slate-700 mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <span className="text-slate-400 text-sm">Filtros:</span>
              </div>
              
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-32 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Período" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="30d">30 dias</SelectItem>
                  <SelectItem value="60d">60 dias</SelectItem>
                  <SelectItem value="90d">90 dias</SelectItem>
                </SelectContent>
              </Select>

              <Select value={selectedRiskFilter} onValueChange={setSelectedRiskFilter}>
                <SelectTrigger className="w-36 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Nível de Risco" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="high">Alto Risco</SelectItem>
                  <SelectItem value="medium">Moderado</SelectItem>
                  <SelectItem value="low">Baixo</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Ordenar por" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="risk_desc">Maior Risco</SelectItem>
                  <SelectItem value="risk_asc">Menor Risco</SelectItem>
                  <SelectItem value="name">Nome</SelectItem>
                  <SelectItem value="employees">Colaboradores</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Sectors Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSectors.map((sector) => {
            const config = RISK_CONFIG[sector.risk_level];
            const trend = getTrendValue(sector);
            
            return (
              <Card 
                key={sector.id} 
                className={`bg-slate-800 border-slate-700 hover:border-slate-600 transition-all cursor-pointer`}
                onClick={() => navigate(`/dashboard/empresa/setor/${sector.id}`)}
              >
                <CardContent className="p-6">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-1">{sector.name}</h3>
                      <p className="text-slate-400 text-sm">{sector.employees} colaboradores</p>
                    </div>
                    <Badge className={`${config.bgLight} ${config.textColor} border-0`}>
                      {config.icon} {config.label}
                    </Badge>
                  </div>

                  {/* Score and Trend */}
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-slate-400 text-xs mb-1">Score de Risco</p>
                      <div className="flex items-baseline gap-2">
                        <span className={`text-3xl font-bold ${config.textColor}`}>
                          {sector.current_score}
                        </span>
                        <span className="text-slate-500 text-sm">/100</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-400 text-xs mb-1">Tendência {selectedPeriod}</p>
                      <TrendIndicator value={trend} />
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="relative h-3 bg-slate-700 rounded-full overflow-hidden mb-4">
                    <div 
                      className={`absolute left-0 top-0 h-full ${config.color} transition-all`}
                      style={{ width: `${sector.current_score}%` }}
                    />
                  </div>

                  {/* Risk Factors */}
                  {sector.factors?.length > 0 && (
                    <div className="mb-4">
                      <p className="text-slate-400 text-xs mb-2">Principais Fatores de Risco</p>
                      <div className="flex flex-wrap gap-1">
                        {sector.factors.map((factor, idx) => (
                          <Badge key={idx} variant="outline" className="border-slate-600 text-slate-300 text-xs">
                            {factor}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-4 border-t border-slate-700">
                    <div className="flex items-center gap-1 text-slate-400 text-xs">
                      <Clock className="h-3 w-3" />
                      {new Date(sector.last_evaluation).toLocaleDateString('pt-BR')}
                    </div>
                    {sector.high_risk_count > 0 && (
                      <span className="text-red-400 text-xs">
                        {sector.high_risk_count} em alto risco
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Legend */}
        <Card className="bg-slate-800 border-slate-700 mt-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center justify-center gap-6">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-green-500" />
                <span className="text-slate-300 text-sm">Baixo (0-40)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-amber-500" />
                <span className="text-slate-300 text-sm">Moderado (41-70)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-red-500" />
                <span className="text-slate-300 text-sm">Alto (71-100)</span>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <TrendingDown className="h-4 w-4 text-green-400" />
                <span className="text-slate-300 text-sm">Melhoria</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-red-400" />
                <span className="text-slate-300 text-sm">Piora</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

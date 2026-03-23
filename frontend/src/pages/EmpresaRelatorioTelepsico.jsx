import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  FileText, 
  Users, 
  CheckCircle2, 
  XCircle, 
  Calendar,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Info,
  BarChart3,
  Download,
  RefreshCw,
  Clock,
  UserCheck,
  UserX
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Progress } from '../components/ui/progress';

const API = process.env.REACT_APP_BACKEND_URL;

export default function EmpresaRelatorioTelepsico() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [viewMode, setViewMode] = useState('consolidated'); // 'consolidated' or 'monthly'

  useEffect(() => {
    fetchConsolidatedReport();
  }, [token]);

  useEffect(() => {
    if (viewMode === 'monthly') {
      fetchMonthlyReport();
    }
  }, [selectedMonth, selectedYear, viewMode, token]);

  const fetchConsolidatedReport = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/telepsico/report/consolidated`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setReport(res.data);
    } catch (error) {
      toast.error('Erro ao carregar relatório');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMonthlyReport = async () => {
    try {
      const res = await axios.get(`${API}/api/telepsico/monthly-report`, {
        params: { month: selectedMonth, year: selectedYear },
        headers: { Authorization: `Bearer ${token}` }
      });
      setMonthlyReport(res.data);
    } catch (error) {
      toast.error('Erro ao carregar relatório mensal');
    }
  };

  const getInsightIcon = (type) => {
    switch (type) {
      case 'success': return <CheckCircle2 className="h-5 w-5 text-green-400" />;
      case 'warning': return <AlertTriangle className="h-5 w-5 text-amber-400" />;
      case 'error': return <XCircle className="h-5 w-5 text-red-400" />;
      default: return <Info className="h-5 w-5 text-blue-400" />;
    }
  };

  const getInsightBg = (type) => {
    switch (type) {
      case 'success': return 'bg-green-500/10 border-green-500/30';
      case 'warning': return 'bg-amber-500/10 border-amber-500/30';
      case 'error': return 'bg-red-500/10 border-red-500/30';
      default: return 'bg-blue-500/10 border-blue-500/30';
    }
  };

  const months = [
    { value: 1, label: 'Janeiro' },
    { value: 2, label: 'Fevereiro' },
    { value: 3, label: 'Março' },
    { value: 4, label: 'Abril' },
    { value: 5, label: 'Maio' },
    { value: 6, label: 'Junho' },
    { value: 7, label: 'Julho' },
    { value: 8, label: 'Agosto' },
    { value: 9, label: 'Setembro' },
    { value: 10, label: 'Outubro' },
    { value: 11, label: 'Novembro' },
    { value: 12, label: 'Dezembro' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <BarChart3 className="h-6 w-6 text-purple-400" />
                Relatório de Telepsicologia
              </h1>
              <p className="text-slate-400 text-sm">Métricas consolidadas do programa de saúde mental</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* View Mode Toggle */}
            <div className="flex bg-slate-800 rounded-lg p-1">
              <button
                onClick={() => setViewMode('consolidated')}
                className={`px-3 py-1.5 rounded text-sm transition-colors ${
                  viewMode === 'consolidated' 
                    ? 'bg-purple-600 text-white' 
                    : 'text-slate-400 hover:text-white'
                }`}
                data-testid="view-consolidated-btn"
              >
                Consolidado
              </button>
              <button
                onClick={() => setViewMode('monthly')}
                className={`px-3 py-1.5 rounded text-sm transition-colors ${
                  viewMode === 'monthly' 
                    ? 'bg-purple-600 text-white' 
                    : 'text-slate-400 hover:text-white'
                }`}
                data-testid="view-monthly-btn"
              >
                Mensal
              </button>
            </div>
            
            <Button 
              onClick={fetchConsolidatedReport}
              variant="outline"
              className="border-slate-600"
              data-testid="refresh-report-btn"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
          </div>
        </div>

        {viewMode === 'consolidated' && report && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-sm">Total Convocações</p>
                      <p className="text-3xl font-bold text-white">{report.overall.total_convocations}</p>
                    </div>
                    <div className="p-3 bg-purple-500/20 rounded-lg">
                      <Users className="h-6 w-6 text-purple-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-sm">Consultas Realizadas</p>
                      <p className="text-3xl font-bold text-green-400">{report.overall.total_completed}</p>
                    </div>
                    <div className="p-3 bg-green-500/20 rounded-lg">
                      <CheckCircle2 className="h-6 w-6 text-green-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-sm">Taxa de Adesão</p>
                      <p className="text-3xl font-bold text-teal-400">{report.overall.overall_acceptance_rate}%</p>
                    </div>
                    <div className="p-3 bg-teal-500/20 rounded-lg">
                      <TrendingUp className="h-6 w-6 text-teal-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-sm">Planos Ativos</p>
                      <p className="text-3xl font-bold text-amber-400">{report.overall.active_plans}</p>
                    </div>
                    <div className="p-3 bg-amber-500/20 rounded-lg">
                      <FileText className="h-6 w-6 text-amber-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Insights */}
            {report.insights && report.insights.length > 0 && (
              <Card className="bg-slate-800 border-slate-700 mb-6">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Info className="h-5 w-5 text-blue-400" />
                    Insights e Recomendações
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {report.insights.map((insight, idx) => (
                      <div 
                        key={idx}
                        className={`p-4 rounded-lg border ${getInsightBg(insight.type)}`}
                      >
                        <div className="flex items-start gap-3">
                          {getInsightIcon(insight.type)}
                          <p className="text-white">{insight.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Monthly Trend Chart */}
            <Card className="bg-slate-800 border-slate-700 mb-6">
              <CardHeader>
                <CardTitle className="text-white">Tendência Mensal (Últimos 12 meses)</CardTitle>
                <CardDescription>Evolução das convocações e consultas realizadas</CardDescription>
              </CardHeader>
              <CardContent>
                {report.monthly_trend && report.monthly_trend.length > 0 ? (
                  <div className="space-y-4">
                    {/* Simple bar chart using divs */}
                    <div className="flex items-end justify-between gap-2 h-40">
                      {report.monthly_trend.map((month, idx) => {
                        const maxConvocations = Math.max(...report.monthly_trend.map(m => m.convocations), 1);
                        const height = (month.convocations / maxConvocations) * 100;
                        const completedHeight = (month.completed / maxConvocations) * 100;
                        
                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                            <div className="w-full flex flex-col items-center justify-end h-32 relative">
                              <div 
                                className="w-full bg-slate-600 rounded-t relative"
                                style={{ height: `${height}%`, minHeight: month.convocations > 0 ? '4px' : '0' }}
                              >
                                <div 
                                  className="absolute bottom-0 left-0 right-0 bg-green-500 rounded-t"
                                  style={{ height: `${month.convocations > 0 ? (month.completed / month.convocations) * 100 : 0}%` }}
                                />
                              </div>
                            </div>
                            <span className="text-xs text-slate-400">{month.label.slice(0, 2)}</span>
                          </div>
                        );
                      })}
                    </div>
                    
                    {/* Legend */}
                    <div className="flex items-center justify-center gap-6 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-slate-600 rounded" />
                        <span className="text-slate-400">Convocações</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-green-500 rounded" />
                        <span className="text-slate-400">Realizadas</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-400">
                    Nenhum dado disponível para o período
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sector Analysis */}
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Análise por Setor</CardTitle>
                <CardDescription>Performance do programa em cada setor</CardDescription>
              </CardHeader>
              <CardContent>
                {report.by_sector && report.by_sector.length > 0 ? (
                  <div className="space-y-4">
                    {report.by_sector.map((sector, idx) => (
                      <div key={idx} className="bg-slate-700/50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <h4 className="font-medium text-white">{sector.name}</h4>
                            <Badge className={`${
                              sector.risk_level === 'critico' ? 'bg-red-500' :
                              sector.risk_level === 'alto' ? 'bg-orange-500' :
                              'bg-yellow-500'
                            } text-white`}>
                              {sector.risk_level}
                            </Badge>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-slate-400">{sector.total_convocations} convocações</p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4 mb-3">
                          <div className="flex items-center gap-2">
                            <UserCheck className="h-4 w-4 text-green-400" />
                            <span className="text-sm text-slate-300">{sector.completed} realizadas</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <UserX className="h-4 w-4 text-red-400" />
                            <span className="text-sm text-slate-300">{sector.declined} recusadas</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-amber-400" />
                            <span className="text-sm text-slate-300">
                              {sector.total_convocations - sector.completed - sector.declined} pendentes
                            </span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <Progress 
                            value={sector.completion_rate} 
                            className="flex-1 h-2"
                          />
                          <span className={`text-sm font-medium ${
                            sector.completion_rate >= 70 ? 'text-green-400' :
                            sector.completion_rate >= 40 ? 'text-amber-400' :
                            'text-red-400'
                          }`}>
                            {sector.completion_rate}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-400">
                    <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Nenhum setor com convocações registradas</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {viewMode === 'monthly' && (
          <>
            {/* Month Selector */}
            <Card className="bg-slate-800 border-slate-700 mb-6">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                    <SelectTrigger className="w-40 bg-slate-700 border-slate-600" data-testid="month-selector">
                      <SelectValue placeholder="Mês" />
                    </SelectTrigger>
                    <SelectContent>
                      {months.map(m => (
                        <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                    <SelectTrigger className="w-32 bg-slate-700 border-slate-600" data-testid="year-selector">
                      <SelectValue placeholder="Ano" />
                    </SelectTrigger>
                    <SelectContent>
                      {[2024, 2025, 2026, 2027].map(y => (
                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {monthlyReport && (
              <>
                {/* Monthly Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <Card className="bg-slate-800 border-slate-700">
                    <CardContent className="p-4">
                      <p className="text-slate-400 text-sm">Convocações no Mês</p>
                      <p className="text-3xl font-bold text-white">{monthlyReport.summary.total_convocations}</p>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-slate-800 border-slate-700">
                    <CardContent className="p-4">
                      <p className="text-slate-400 text-sm">Consultas Realizadas</p>
                      <p className="text-3xl font-bold text-green-400">{monthlyReport.summary.total_completed}</p>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-slate-800 border-slate-700">
                    <CardContent className="p-4">
                      <p className="text-slate-400 text-sm">Taxa de Adesão</p>
                      <p className="text-3xl font-bold text-teal-400">{monthlyReport.summary.acceptance_rate}%</p>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-slate-800 border-slate-700">
                    <CardContent className="p-4">
                      <p className="text-slate-400 text-sm">Taxa de Recusa</p>
                      <p className="text-3xl font-bold text-red-400">{monthlyReport.summary.decline_rate}%</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Monthly Sector Breakdown */}
                <Card className="bg-slate-800 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white">Detalhamento por Setor - {months.find(m => m.value === selectedMonth)?.label} {selectedYear}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {monthlyReport.by_sector && monthlyReport.by_sector.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-slate-700">
                              <th className="text-left py-3 px-4 text-slate-400 font-medium">Setor</th>
                              <th className="text-center py-3 px-4 text-slate-400 font-medium">Enviadas</th>
                              <th className="text-center py-3 px-4 text-slate-400 font-medium">Agendadas</th>
                              <th className="text-center py-3 px-4 text-slate-400 font-medium">Realizadas</th>
                              <th className="text-center py-3 px-4 text-slate-400 font-medium">Recusadas</th>
                            </tr>
                          </thead>
                          <tbody>
                            {monthlyReport.by_sector.map((s, idx) => (
                              <tr key={idx} className="border-b border-slate-700/50">
                                <td className="py-3 px-4 text-white">{s.sector}</td>
                                <td className="py-3 px-4 text-center text-slate-300">{s.sent}</td>
                                <td className="py-3 px-4 text-center text-purple-400">{s.scheduled}</td>
                                <td className="py-3 px-4 text-center text-green-400">{s.completed}</td>
                                <td className="py-3 px-4 text-center text-red-400">{s.declined}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-slate-400">
                        Nenhuma convocação neste período
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  TrendingUp, TrendingDown, Minus, BarChart3, Calendar, 
  Users, ArrowLeft, RefreshCw, Play, ChevronRight,
  AlertTriangle, CheckCircle2, Clock, Zap, Target
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// Risk level colors
const RISK_COLORS = {
  low: { bg: 'bg-green-500', text: 'text-green-400', label: 'Baixo' },
  medium: { bg: 'bg-yellow-500', text: 'text-yellow-400', label: 'Médio' },
  high: { bg: 'bg-red-500', text: 'text-red-400', label: 'Alto' }
};

// Campaign type labels
const CAMPAIGN_TYPES = {
  baseline: { label: 'Baseline', color: 'bg-blue-600', icon: Target },
  pulse: { label: 'Pulso', color: 'bg-purple-600', icon: Zap },
  post_action: { label: 'Pós-Ação', color: 'bg-teal-600', icon: CheckCircle2 }
};

export default function EmpresaHistoricoCampanhas() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [trends, setTrends] = useState({});
  const [selectedCampaigns, setSelectedCampaigns] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [comparingLoading, setComparingLoading] = useState(false);

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (tenantId && token) {
      loadHistory();
    }
  }, [tenantId, token]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/nr1/company/${tenantId}/campaigns/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHistory(res.data.history || []);
      setTrends(res.data.trends || {});
    } catch (error) {
      console.error('Error loading history:', error);
      toast.error('Erro ao carregar histórico');
    } finally {
      setLoading(false);
    }
  };

  const toggleCampaignSelection = (campaignId) => {
    setSelectedCampaigns(prev => {
      if (prev.includes(campaignId)) {
        return prev.filter(id => id !== campaignId);
      }
      if (prev.length >= 2) {
        return [prev[1], campaignId];
      }
      return [...prev, campaignId];
    });
  };

  const compareSelected = async () => {
    if (selectedCampaigns.length !== 2) {
      toast.error('Selecione exatamente 2 campanhas para comparar');
      return;
    }
    
    setComparingLoading(true);
    try {
      const [current, baseline] = selectedCampaigns;
      const res = await axios.get(
        `${API}/api/nr1/campaigns/${current}/compare/${baseline}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setComparison(res.data);
    } catch (error) {
      console.error('Error comparing:', error);
      toast.error('Erro ao comparar campanhas');
    } finally {
      setComparingLoading(false);
    }
  };

  const getTrendIcon = (trend) => {
    if (trend === 'improving') return <TrendingUp className="h-4 w-4 text-green-400" />;
    if (trend === 'declining' || trend === 'worsening') return <TrendingDown className="h-4 w-4 text-red-400" />;
    return <Minus className="h-4 w-4 text-slate-400" />;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  };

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
                <BarChart3 className="h-6 w-6 text-teal-400" />
                Histórico de Campanhas
              </h1>
              <p className="text-slate-400 text-sm">
                Evolução dos indicadores ao longo do tempo
              </p>
            </div>
          </div>
          <Button onClick={loadHistory} variant="outline" className="border-slate-600 text-white">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>

        {/* Trends Summary */}
        {trends.campaigns_count > 0 && (
          <Card className="bg-gradient-to-r from-teal-900/30 to-blue-900/30 border-teal-500/30 mb-8">
            <CardContent className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="bg-teal-500/20 p-3 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-teal-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">Tendência Geral</h3>
                  <p className="text-teal-200 text-sm">Baseado em {trends.campaigns_count} campanhas</p>
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <p className="text-slate-400 text-sm mb-1">Variação no Score</p>
                  <div className="flex items-center gap-2">
                    {getTrendIcon(trends.score_trend)}
                    <span className={`text-2xl font-bold ${
                      trends.score_change > 0 ? 'text-green-400' : 
                      trends.score_change < 0 ? 'text-red-400' : 'text-slate-300'
                    }`}>
                      {trends.score_change > 0 ? '+' : ''}{trends.score_change}%
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-slate-400 text-sm mb-1">Alto Risco</p>
                  <div className="flex items-center gap-2">
                    {getTrendIcon(trends.high_risk_change < 0 ? 'improving' : trends.high_risk_change > 0 ? 'worsening' : 'stable')}
                    <span className={`text-2xl font-bold ${
                      trends.high_risk_change < 0 ? 'text-green-400' : 
                      trends.high_risk_change > 0 ? 'text-red-400' : 'text-slate-300'
                    }`}>
                      {trends.high_risk_change > 0 ? '+' : ''}{trends.high_risk_change}%
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-slate-400 text-sm mb-1">Status</p>
                  <Badge className={`text-sm ${
                    trends.score_trend === 'improving' ? 'bg-green-600' :
                    trends.score_trend === 'declining' ? 'bg-red-600' : 'bg-slate-600'
                  }`}>
                    {trends.score_trend === 'improving' ? 'Melhorando' :
                     trends.score_trend === 'declining' ? 'Piorando' : 'Estável'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Comparison Selection Info */}
        {selectedCampaigns.length > 0 && (
          <Card className="bg-purple-900/20 border-purple-500/30 mb-6">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-purple-500/20 p-2 rounded-lg">
                    <BarChart3 className="h-5 w-5 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium">
                      {selectedCampaigns.length}/2 campanhas selecionadas
                    </p>
                    <p className="text-purple-300 text-sm">
                      Selecione 2 campanhas para comparar
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="ghost" 
                    onClick={() => setSelectedCampaigns([])}
                    className="text-slate-400"
                  >
                    Limpar
                  </Button>
                  <Button 
                    onClick={compareSelected}
                    disabled={selectedCampaigns.length !== 2 || comparingLoading}
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    {comparingLoading ? 'Comparando...' : 'Comparar'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Comparison Result */}
        {comparison && (
          <Card className="bg-slate-800 border-slate-700 mb-8">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-white flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-purple-400" />
                  Comparação de Campanhas
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setComparison(null)}
                  className="text-slate-400"
                >
                  Fechar
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6">
                {/* Baseline */}
                <div className="bg-slate-900/50 rounded-xl p-4">
                  <Badge className="bg-blue-600 mb-3">Baseline</Badge>
                  <h4 className="text-white font-medium mb-2">{comparison.baseline_campaign.name}</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Score médio:</span>
                      <span className="text-white font-medium">{comparison.baseline_campaign.stats.avg_score}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Respostas:</span>
                      <span className="text-white">{comparison.baseline_campaign.stats.total}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Alto risco:</span>
                      <span className="text-red-400">{comparison.baseline_campaign.stats.risk_distribution?.high || 0}%</span>
                    </div>
                  </div>
                </div>

                {/* Changes */}
                <div className="bg-gradient-to-b from-purple-900/30 to-slate-900/50 rounded-xl p-4 flex flex-col items-center justify-center">
                  <div className="text-center mb-4">
                    <p className="text-slate-400 text-sm mb-1">Variação do Score</p>
                    <div className="flex items-center justify-center gap-2">
                      {getTrendIcon(comparison.comparison.score_trend)}
                      <span className={`text-3xl font-bold ${
                        comparison.comparison.score_change > 0 ? 'text-green-400' : 
                        comparison.comparison.score_change < 0 ? 'text-red-400' : 'text-slate-300'
                      }`}>
                        {comparison.comparison.score_change > 0 ? '+' : ''}{comparison.comparison.score_change}%
                      </span>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-slate-400 text-sm mb-1">Alto Risco</p>
                    <div className="flex items-center justify-center gap-2">
                      {getTrendIcon(comparison.comparison.high_risk_trend === 'improving' ? 'improving' : 'worsening')}
                      <span className={`text-xl font-bold ${
                        comparison.comparison.high_risk_change < 0 ? 'text-green-400' : 
                        comparison.comparison.high_risk_change > 0 ? 'text-red-400' : 'text-slate-300'
                      }`}>
                        {comparison.comparison.high_risk_change > 0 ? '+' : ''}{comparison.comparison.high_risk_change}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Current */}
                <div className="bg-slate-900/50 rounded-xl p-4">
                  <Badge className="bg-purple-600 mb-3">Atual</Badge>
                  <h4 className="text-white font-medium mb-2">{comparison.current_campaign.name}</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Score médio:</span>
                      <span className="text-white font-medium">{comparison.current_campaign.stats.avg_score}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Respostas:</span>
                      <span className="text-white">{comparison.current_campaign.stats.total}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Alto risco:</span>
                      <span className="text-red-400">{comparison.current_campaign.stats.risk_distribution?.high || 0}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Campaign List */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Calendar className="h-5 w-5 text-slate-400" />
            Campanhas Encerradas
          </h2>

          {loading ? (
            <div className="text-center py-12">
              <RefreshCw className="h-8 w-8 animate-spin text-teal-400 mx-auto mb-4" />
              <p className="text-slate-400">Carregando histórico...</p>
            </div>
          ) : history.length === 0 ? (
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-12 text-center">
                <BarChart3 className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                <h3 className="text-white font-medium mb-2">Nenhuma campanha encerrada</h3>
                <p className="text-slate-400 mb-4">
                  Crie e encerre campanhas para visualizar o histórico de evolução.
                </p>
                <Button 
                  onClick={() => navigate('/dashboard/empresa/campanhas')}
                  className="bg-teal-600 hover:bg-teal-700"
                >
                  Criar Campanha
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {history.map((campaign, index) => {
                const type = CAMPAIGN_TYPES[campaign.campaign_type] || CAMPAIGN_TYPES.baseline;
                const TypeIcon = type.icon;
                const isSelected = selectedCampaigns.includes(campaign.campaign_id);
                
                return (
                  <Card 
                    key={campaign.campaign_id}
                    className={`bg-slate-800 border-slate-700 cursor-pointer transition-all ${
                      isSelected ? 'ring-2 ring-purple-500 border-purple-500' : 'hover:border-slate-600'
                    }`}
                    onClick={() => toggleCampaignSelection(campaign.campaign_id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`p-2 rounded-lg ${isSelected ? 'bg-purple-500' : 'bg-slate-700'}`}>
                            <TypeIcon className={`h-5 w-5 ${isSelected ? 'text-white' : 'text-slate-300'}`} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="text-white font-medium">{campaign.campaign_name}</h3>
                              <Badge className={type.color}>{type.label}</Badge>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-slate-400">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDate(campaign.end_date || campaign.created_at)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {campaign.total_responses} respostas
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-6">
                          {/* Score */}
                          <div className="text-right">
                            <p className="text-xs text-slate-500 mb-1">Score</p>
                            <p className={`text-xl font-bold ${
                              campaign.avg_score >= 70 ? 'text-green-400' :
                              campaign.avg_score >= 50 ? 'text-yellow-400' : 'text-red-400'
                            }`}>
                              {campaign.avg_score}%
                            </p>
                          </div>
                          
                          {/* Risk Distribution */}
                          <div className="hidden md:flex items-center gap-2">
                            {['low', 'medium', 'high'].map(level => (
                              <div key={level} className="text-center px-2">
                                <p className="text-xs text-slate-500 mb-1">{RISK_COLORS[level].label}</p>
                                <p className={`font-medium ${RISK_COLORS[level].text}`}>
                                  {campaign.risk_distribution[level]}%
                                </p>
                              </div>
                            ))}
                          </div>
                          
                          {/* Trend vs previous */}
                          {index > 0 && (
                            <div className="hidden lg:block">
                              {campaign.avg_score > history[index - 1]?.avg_score ? (
                                <TrendingUp className="h-5 w-5 text-green-400" />
                              ) : campaign.avg_score < history[index - 1]?.avg_score ? (
                                <TrendingDown className="h-5 w-5 text-red-400" />
                              ) : (
                                <Minus className="h-5 w-5 text-slate-400" />
                              )}
                            </div>
                          )}
                          
                          <ChevronRight className={`h-5 w-5 ${isSelected ? 'text-purple-400' : 'text-slate-600'}`} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Create Pulse Button */}
        <div className="mt-8 text-center">
          <Button 
            onClick={() => navigate('/dashboard/empresa/campanhas?action=pulse')}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Zap className="h-4 w-4 mr-2" />
            Criar Campanha de Pulso
          </Button>
        </div>
      </div>
    </div>
  );
}

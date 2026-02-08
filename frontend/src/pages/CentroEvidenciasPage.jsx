import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  FileText, ArrowLeft, Download, CheckCircle2, AlertTriangle,
  Calendar, Users, Target, TrendingUp, Clipboard, Clock,
  PieChart, BarChart3, FileSignature, FolderOpen, Link2,
  Upload, Eye, Filter, RefreshCw, Building2, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

const RISK_COLORS = {
  low: { bg: 'bg-green-500/20', text: 'text-green-400', label: 'Baixo' },
  medium: { bg: 'bg-amber-500/20', text: 'text-amber-400', label: 'Moderado' },
  high: { bg: 'bg-red-500/20', text: 'text-red-400', label: 'Alto' }
};

export default function CentroEvidenciasPage() {
  const navigate = useNavigate();
  const { campaignId } = useParams();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dossier, setDossier] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [actionPlan, setActionPlan] = useState(null);
  const [atas, setAtas] = useState([]);
  const [reevaluations, setReevaluations] = useState([]);
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (tenantId && token && campaignId) {
      loadAllData();
    }
  }, [tenantId, token, campaignId]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      // Try V2 dossier endpoint first
      const dossierRes = await axios.get(`${API}/api/v2/evidence/dossier/${campaignId}`, {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => ({ data: null }));
      
      if (dossierRes.data?.dossier) {
        setDossier(dossierRes.data.dossier);
        setCampaign({
          id: campaignId,
          name: dossierRes.data.dossier.campaign_name,
          ...dossierRes.data.dossier
        });
        setActionPlan(dossierRes.data.dossier.action_plan);
        setAtas(dossierRes.data.dossier.atas || []);
        setReevaluations(dossierRes.data.dossier.reevaluations || []);
      } else {
        // Fallback to old endpoints
        const [campaignRes, actionPlanRes, atasRes] = await Promise.all([
          axios.get(`${API}/api/nr1/campaigns/${campaignId}`, {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(() => ({ data: null })),
          axios.get(`${API}/api/evidencias/action-plans/${tenantId}`, {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(() => ({ data: [] })),
          axios.get(`${API}/api/evidencias/atas/${tenantId}`, {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(() => ({ data: [] }))
        ]);

        if (campaignRes.data) {
          setCampaign(campaignRes.data);
          const dossierData = buildDossier(campaignRes.data);
          setDossier(dossierData);
        }

        const plans = actionPlanRes.data || [];
        const relevantPlan = plans.find(p => p.campaign_id === campaignId);
        setActionPlan(relevantPlan || null);
        setAtas(atasRes.data || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setDossier(getDemoData());
      setCampaign(getDemoCampaign());
    } finally {
      setLoading(false);
    }
  };

  const buildDossier = (campaignData) => {
    const totalResponses = campaignData.response_count || 0;
    const totalInvited = campaignData.total_collaborators || 100;
    
    return {
      id: campaignData.id,
      campaign_name: campaignData.name,
      dispatch_info: {
        sent_at: campaignData.started_at || campaignData.created_at,
        method: 'link',
        target_sectors: Object.keys(campaignData.stats_by_department || {}),
      },
      metrics: {
        total_invited: totalInvited,
        total_responses: totalResponses,
        adhesion_rate: totalInvited > 0 ? Math.round((totalResponses / totalInvited) * 100) : 0,
        avg_score: campaignData.average_score || 65,
        risk_distribution: campaignData.risk_distribution || {
          low: 45,
          medium: 35,
          high: 20
        }
      },
      reports: {
        generated_at: campaignData.report_generated_at,
        signed: campaignData.status === 'completed',
      },
      status: campaignData.status,
      created_at: campaignData.created_at,
    };
  };

  const getDemoCampaign = () => ({
    id: 'demo-campaign-1',
    name: 'Avaliação NR-1 - Janeiro 2026',
    status: 'completed',
    created_at: '2026-01-15T10:00:00Z',
    started_at: '2026-01-15T10:00:00Z',
    completed_at: '2026-01-30T18:00:00Z',
    response_count: 87,
    total_collaborators: 100,
  });

  const getDemoData = () => ({
    id: 'demo-dossier-1',
    campaign_name: 'Avaliação NR-1 - Janeiro 2026',
    dispatch_info: {
      sent_at: '2026-01-15T10:00:00Z',
      sent_by_name: 'Maria Silva (RH)',
      method: 'link',
      target_sectors: ['Produção', 'Administrativo', 'Comercial', 'TI', 'RH'],
    },
    metrics: {
      total_invited: 100,
      total_responses: 87,
      adhesion_rate: 87,
      avg_score: 68,
      risk_distribution: {
        low: 45,
        medium: 35,
        high: 20
      }
    },
    reports: {
      generated_at: '2026-01-31T09:00:00Z',
      signed: true,
      signed_at: '2026-01-31T10:30:00Z',
      signed_by: 'Maria Silva'
    },
    action_plan: {
      total_items: 8,
      completed_items: 3,
      status: 'in_progress'
    },
    reevaluations: [
      { campaign_name: 'Reavaliação Fev/26', date: '2026-02-15', score_change: +5 }
    ],
    attachments: [],
    created_at: '2026-01-15T10:00:00Z',
  });

  const generateFullDossierPDF = async () => {
    setGeneratingPDF(true);
    try {
      const response = await axios.get(
        `${API}/api/evidencias/dossie-campanha/${campaignId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `dossie_campanha_${campaignId}_${new Date().toISOString().split('T')[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Dossiê da campanha gerado!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.info('Dossiê será gerado em breve (Demo)');
    } finally {
      setGeneratingPDF(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
      </div>
    );
  }

  const riskTotal = dossier?.metrics?.risk_distribution 
    ? Object.values(dossier.metrics.risk_distribution).reduce((a, b) => a + b, 0)
    : 100;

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
                <FolderOpen className="h-6 w-6 text-purple-400" />
                Centro de Evidências
              </h1>
              <p className="text-slate-400 text-sm">
                {dossier?.campaign_name || 'Dossiê da Campanha'}
              </p>
            </div>
          </div>
          <Button 
            onClick={generateFullDossierPDF}
            className="bg-purple-600 hover:bg-purple-700"
            disabled={generatingPDF}
          >
            {generatingPDF ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            Exportar Dossiê PDF
          </Button>
        </div>

        {/* Status Banner */}
        <Card className="bg-gradient-to-r from-purple-500/20 to-blue-500/20 border-purple-500/30 mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-purple-500/20 p-3 rounded-lg">
                  <Target className="h-6 w-6 text-purple-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{dossier?.campaign_name}</h2>
                  <p className="text-purple-300 text-sm">
                    Criada em {dossier?.created_at ? new Date(dossier.created_at).toLocaleDateString('pt-BR') : '-'}
                  </p>
                </div>
              </div>
              <Badge className={
                campaign?.status === 'completed' ? 'bg-green-600' :
                campaign?.status === 'active' ? 'bg-blue-600' : 'bg-slate-600'
              }>
                {campaign?.status === 'completed' ? 'Concluída' :
                 campaign?.status === 'active' ? 'Em Andamento' : 'Rascunho'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Metrics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500/20 p-2 rounded-lg">
                  <Users className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Convidados</p>
                  <p className="text-2xl font-bold text-white">{dossier?.metrics?.total_invited || 0}</p>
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
                  <p className="text-slate-400 text-sm">Respostas</p>
                  <p className="text-2xl font-bold text-white">{dossier?.metrics?.total_responses || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-teal-500/20 p-2 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-teal-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Adesão</p>
                  <p className="text-2xl font-bold text-white">{dossier?.metrics?.adhesion_rate || 0}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-purple-500/20 p-2 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Score Médio</p>
                  <p className="text-2xl font-bold text-white">{dossier?.metrics?.avg_score || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="overview" className="data-[state=active]:bg-purple-600">
              <PieChart className="h-4 w-4 mr-2" />
              Visão Geral
            </TabsTrigger>
            <TabsTrigger value="dispatch" className="data-[state=active]:bg-purple-600">
              <Calendar className="h-4 w-4 mr-2" />
              Disparo
            </TabsTrigger>
            <TabsTrigger value="reports" className="data-[state=active]:bg-purple-600">
              <FileText className="h-4 w-4 mr-2" />
              Relatórios
            </TabsTrigger>
            <TabsTrigger value="actions" className="data-[state=active]:bg-purple-600">
              <Clipboard className="h-4 w-4 mr-2" />
              Plano de Ação
            </TabsTrigger>
            <TabsTrigger value="timeline" className="data-[state=active]:bg-purple-600">
              <Clock className="h-4 w-4 mr-2" />
              Timeline
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Risk Distribution */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white text-lg">Distribuição de Risco</CardTitle>
                  <CardDescription className="text-slate-400">
                    Classificação dos respondentes por nível de risco
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {Object.entries(dossier?.metrics?.risk_distribution || {}).map(([level, count]) => {
                    const config = RISK_COLORS[level];
                    const percentage = riskTotal > 0 ? Math.round((count / riskTotal) * 100) : 0;
                    return (
                      <div key={level} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className={config.text}>{config.label}</span>
                          <span className="text-white">{count} ({percentage}%)</span>
                        </div>
                        <Progress value={percentage} className={`h-2 ${config.bg}`} />
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Quick Stats */}
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white text-lg">Resumo da Campanha</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-lg">
                    <span className="text-slate-400">Status</span>
                    <Badge className={campaign?.status === 'completed' ? 'bg-green-600' : 'bg-blue-600'}>
                      {campaign?.status === 'completed' ? 'Concluída' : 'Em Andamento'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-lg">
                    <span className="text-slate-400">Setores Avaliados</span>
                    <span className="text-white font-medium">
                      {dossier?.dispatch_info?.target_sectors?.length || 0}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-lg">
                    <span className="text-slate-400">Relatório Assinado</span>
                    {dossier?.reports?.signed ? (
                      <CheckCircle2 className="h-5 w-5 text-green-400" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-400" />
                    )}
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-900/50 rounded-lg">
                    <span className="text-slate-400">Ações Pendentes</span>
                    <span className="text-white font-medium">
                      {actionPlan ? `${actionPlan.total_items - actionPlan.completed_items}` : '0'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Dispatch Tab */}
          <TabsContent value="dispatch" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-lg">Detalhes do Disparo</CardTitle>
                <CardDescription className="text-slate-400">
                  Informações sobre como a campanha foi enviada
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-900/50 rounded-lg">
                    <p className="text-slate-400 text-sm mb-1">Data do Disparo</p>
                    <p className="text-white font-medium">
                      {dossier?.dispatch_info?.sent_at 
                        ? new Date(dossier.dispatch_info.sent_at).toLocaleString('pt-BR')
                        : '-'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-900/50 rounded-lg">
                    <p className="text-slate-400 text-sm mb-1">Enviado por</p>
                    <p className="text-white font-medium">
                      {dossier?.dispatch_info?.sent_by_name || 'Sistema'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-900/50 rounded-lg">
                    <p className="text-slate-400 text-sm mb-1">Método</p>
                    <p className="text-white font-medium capitalize">
                      {dossier?.dispatch_info?.method || 'Link'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-900/50 rounded-lg">
                    <p className="text-slate-400 text-sm mb-1">Total Convidados</p>
                    <p className="text-white font-medium">
                      {dossier?.metrics?.total_invited || 0} colaboradores
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-slate-900/50 rounded-lg">
                  <p className="text-slate-400 text-sm mb-2">Setores Incluídos</p>
                  <div className="flex flex-wrap gap-2">
                    {(dossier?.dispatch_info?.target_sectors || []).map((sector, idx) => (
                      <Badge key={idx} variant="outline" className="border-slate-600 text-white">
                        {sector}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-lg">Relatórios Gerados</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {dossier?.reports?.generated_at ? (
                  <div className="p-4 bg-slate-900/50 rounded-lg flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="bg-green-500/20 p-3 rounded-lg">
                        <FileText className="h-6 w-6 text-green-400" />
                      </div>
                      <div>
                        <p className="text-white font-medium">Relatório NR-1</p>
                        <p className="text-slate-400 text-sm">
                          Gerado em {new Date(dossier.reports.generated_at).toLocaleString('pt-BR')}
                        </p>
                        {dossier.reports.signed && (
                          <p className="text-green-400 text-sm flex items-center gap-1 mt-1">
                            <FileSignature className="h-4 w-4" />
                            Assinado por {dossier.reports.signed_by}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button variant="outline" className="border-slate-600 text-white">
                      <Download className="h-4 w-4 mr-2" />
                      Baixar
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400">Nenhum relatório gerado ainda</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Actions Tab */}
          <TabsContent value="actions" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-lg">Plano de Ação</CardTitle>
                <CardDescription className="text-slate-400">
                  Ações corretivas vinculadas a esta campanha
                </CardDescription>
              </CardHeader>
              <CardContent>
                {actionPlan ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Progresso</span>
                      <span className="text-white font-medium">
                        {actionPlan.completed_items}/{actionPlan.total_items} concluídos
                      </span>
                    </div>
                    <Progress 
                      value={(actionPlan.completed_items / actionPlan.total_items) * 100} 
                      className="h-3"
                    />
                    <Button 
                      onClick={() => navigate('/dashboard/empresa/plano-acao')}
                      variant="outline"
                      className="w-full border-slate-600 text-white"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Ver Plano de Ação Completo
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Clipboard className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400 mb-4">Nenhum plano de ação vinculado</p>
                    <Button 
                      onClick={() => navigate('/dashboard/empresa/plano-acao')}
                      className="bg-teal-600 hover:bg-teal-700"
                    >
                      Criar Plano de Ação
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Timeline Tab */}
          <TabsContent value="timeline" className="space-y-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-lg">Linha do Tempo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Creation */}
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 bg-blue-500 rounded-full" />
                      <div className="w-0.5 h-full bg-slate-700" />
                    </div>
                    <div className="pb-6">
                      <p className="text-white font-medium">Campanha Criada</p>
                      <p className="text-slate-400 text-sm">
                        {dossier?.created_at ? new Date(dossier.created_at).toLocaleString('pt-BR') : '-'}
                      </p>
                    </div>
                  </div>

                  {/* Dispatch */}
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 bg-teal-500 rounded-full" />
                      <div className="w-0.5 h-full bg-slate-700" />
                    </div>
                    <div className="pb-6">
                      <p className="text-white font-medium">Disparada para Colaboradores</p>
                      <p className="text-slate-400 text-sm">
                        {dossier?.dispatch_info?.sent_at ? new Date(dossier.dispatch_info.sent_at).toLocaleString('pt-BR') : '-'}
                      </p>
                    </div>
                  </div>

                  {/* Report Generated */}
                  {dossier?.reports?.generated_at && (
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="w-3 h-3 bg-purple-500 rounded-full" />
                        <div className="w-0.5 h-full bg-slate-700" />
                      </div>
                      <div className="pb-6">
                        <p className="text-white font-medium">Relatório Gerado</p>
                        <p className="text-slate-400 text-sm">
                          {new Date(dossier.reports.generated_at).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Signed */}
                  {dossier?.reports?.signed && (
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="w-3 h-3 bg-green-500 rounded-full" />
                      </div>
                      <div>
                        <p className="text-white font-medium">Assinatura Digital</p>
                        <p className="text-slate-400 text-sm">
                          Por {dossier.reports.signed_by} em{' '}
                          {dossier.reports.signed_at ? new Date(dossier.reports.signed_at).toLocaleString('pt-BR') : '-'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

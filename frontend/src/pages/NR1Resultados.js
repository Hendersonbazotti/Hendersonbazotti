import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { 
  BarChart3, Users, AlertTriangle, CheckCircle2, XCircle,
  Download, Building2, Clock, ChevronDown, ChevronUp,
  Target, FileText, TrendingUp, Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const API = process.env.REACT_APP_BACKEND_URL;

function NR1Resultados() {
  const { campaignId } = useParams();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState(null);
  const [expandedGroup, setExpandedGroup] = useState(null);

  useEffect(() => {
    fetchResults();
  }, [campaignId]);

  const fetchResults = async () => {
    try {
      const res = await axios.get(`${API}/api/nr1/campaigns/${campaignId}/results`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setResults(res.data);
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao carregar resultados');
    } finally {
      setLoading(false);
    }
  };

  const getRiskConfig = (level) => {
    const configs = {
      low: { 
        label: 'BAIXO', 
        color: 'text-green-600', 
        bg: 'bg-green-100',
        border: 'border-green-200',
        icon: CheckCircle2 
      },
      medium: { 
        label: 'MÉDIO', 
        color: 'text-yellow-600', 
        bg: 'bg-yellow-100',
        border: 'border-yellow-200',
        icon: AlertTriangle 
      },
      high: { 
        label: 'ALTO', 
        color: 'text-red-600', 
        bg: 'bg-red-100',
        border: 'border-red-200',
        icon: XCircle 
      }
    };
    return configs[level] || configs.low;
  };

  const generatePDF = async () => {
    // For now, open a printable version
    toast.info('Gerando PDF...');
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-lg font-semibold">Resultados não disponíveis</h2>
            <p className="text-slate-500 mt-2">Não foi possível carregar os resultados.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const companyRisk = getRiskConfig(results.company_aggregate?.risk_level);
  const CompanyRiskIcon = companyRisk.icon;

  return (
    <div className="min-h-screen bg-slate-50 print:bg-white">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/empresa/nr1/campanhas" className="text-slate-500 hover:text-slate-700">
                ← Voltar
              </Link>
              <h1 className="text-xl font-bold text-slate-900">
                Resultados: {results.campaign?.name}
              </h1>
            </div>
            <Button onClick={generatePDF}>
              <Download className="w-4 h-4 mr-2" />
              Gerar PDF
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Company Overview */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Resultado Geral da Empresa
            </CardTitle>
            <CardDescription>
              {results.campaign?.name} • {results.total_responses} respostas coletadas
            </CardDescription>
          </CardHeader>
          <CardContent>
            {results.company_aggregate?.sufficient ? (
              <div className="grid md:grid-cols-3 gap-6">
                {/* Risk Level */}
                <div className={`p-6 rounded-xl ${companyRisk.bg} ${companyRisk.border} border-2`}>
                  <div className="flex items-center gap-3 mb-2">
                    <CompanyRiskIcon className={`w-8 h-8 ${companyRisk.color}`} />
                    <div>
                      <p className="text-sm text-slate-600">Nível de Risco</p>
                      <p className={`text-2xl font-bold ${companyRisk.color}`}>
                        {companyRisk.label}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 mt-2">
                    Score médio: {results.company_aggregate.avg_percentage.toFixed(1)}%
                  </p>
                </div>

                {/* Distribution */}
                <div className="p-6 rounded-xl bg-slate-100 border border-slate-200">
                  <p className="text-sm text-slate-600 mb-3">Distribuição das Respostas</p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm flex-1">Baixo</span>
                      <span className="font-medium">{results.company_aggregate.distribution_percent.low}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <span className="text-sm flex-1">Médio</span>
                      <span className="font-medium">{results.company_aggregate.distribution_percent.medium}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-sm flex-1">Alto</span>
                      <span className="font-medium">{results.company_aggregate.distribution_percent.high}%</span>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="p-6 rounded-xl bg-slate-100 border border-slate-200">
                  <p className="text-sm text-slate-600 mb-3">Estatísticas</p>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">Total de Respostas</span>
                      <span className="font-bold text-lg">{results.total_responses}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">Grupos Analisados</span>
                      <span className="font-bold text-lg">
                        {results.by_department_shift?.filter(g => g.sufficient).length || 0}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-800">Respostas Insuficientes</h3>
                <p className="text-slate-600 mt-2">
                  São necessárias pelo menos 5 respostas para gerar o relatório agregado.
                  <br />
                  Atualmente: {results.total_responses} respostas.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results by Department + Shift (Ranking) */}
        {results.company_aggregate?.sufficient && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Ranking por Grupo (Setor + Turno)
              </CardTitle>
              <CardDescription>
                Ordenado do mais crítico para o menos crítico
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {results.by_department_shift?.map((group, idx) => {
                  const risk = getRiskConfig(group.risk_level);
                  const RiskIcon = risk.icon;
                  
                  if (!group.sufficient) {
                    return (
                      <div key={idx} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center text-slate-500 text-sm font-medium">
                              {idx + 1}
                            </div>
                            <div>
                              <p className="font-medium text-slate-700">
                                {group.department_name} / {group.shift_name}
                              </p>
                              <p className="text-sm text-slate-500">{group.count} respostas</p>
                            </div>
                          </div>
                          <span className="text-sm text-slate-500 italic">
                            Respostas insuficientes (mín. 5)
                          </span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <Collapsible key={idx} open={expandedGroup === idx} onOpenChange={() => setExpandedGroup(expandedGroup === idx ? null : idx)}>
                      <CollapsibleTrigger className="w-full">
                        <div className={`p-4 rounded-lg border-2 ${risk.border} ${risk.bg} hover:shadow-md transition-shadow`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 ${risk.bg} rounded-full flex items-center justify-center ${risk.color} text-sm font-bold`}>
                                {idx + 1}
                              </div>
                              <div className="text-left">
                                <p className="font-medium text-slate-900">
                                  {group.department_name} / {group.shift_name}
                                </p>
                                <p className="text-sm text-slate-600">{group.count} respostas</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <div className="flex items-center gap-2">
                                  <RiskIcon className={`w-5 h-5 ${risk.color}`} />
                                  <span className={`font-bold ${risk.color}`}>{risk.label}</span>
                                </div>
                                <p className="text-sm text-slate-600">
                                  Score: {group.avg_percentage.toFixed(1)}%
                                </p>
                              </div>
                              {expandedGroup === idx ? (
                                <ChevronUp className="w-5 h-5 text-slate-400" />
                              ) : (
                                <ChevronDown className="w-5 h-5 text-slate-400" />
                              )}
                            </div>
                          </div>
                        </div>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="mt-2 p-4 bg-white rounded-lg border border-slate-200">
                          <h4 className="font-semibold text-slate-800 mb-3">Distribuição do Grupo</h4>
                          <div className="grid grid-cols-3 gap-4 mb-4">
                            <div className="text-center p-3 bg-green-50 rounded-lg">
                              <p className="text-2xl font-bold text-green-600">{group.distribution.low}</p>
                              <p className="text-sm text-green-700">Baixo</p>
                            </div>
                            <div className="text-center p-3 bg-yellow-50 rounded-lg">
                              <p className="text-2xl font-bold text-yellow-600">{group.distribution.medium}</p>
                              <p className="text-sm text-yellow-700">Médio</p>
                            </div>
                            <div className="text-center p-3 bg-red-50 rounded-lg">
                              <p className="text-2xl font-bold text-red-600">{group.distribution.high}</p>
                              <p className="text-sm text-red-700">Alto</p>
                            </div>
                          </div>
                          <Link to={`/empresa/nr1/plano-acao/${campaignId}/department/${group.department_id}`}>
                            <Button variant="outline" className="w-full">
                              <Target className="w-4 h-4 mr-2" />
                              Ver Plano de Ação do Grupo
                            </Button>
                          </Link>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Plan */}
        {results.action_plan && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                {results.action_plan.title}
              </CardTitle>
              <CardDescription>
                {results.action_plan.description}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {results.action_plan.actions.map((action, idx) => (
                  <div key={idx} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center text-teal-700 font-bold flex-shrink-0">
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">{action.action}</p>
                        <div className="flex flex-wrap gap-4 mt-2 text-sm">
                          <span className="text-slate-600">
                            <strong>Responsável:</strong> {action.responsible}
                          </span>
                          <span className="text-slate-600">
                            <strong>Prazo:</strong> {action.deadline}
                          </span>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">
                          <strong>Evidência:</strong> {action.evidence}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 bg-teal-50 rounded-lg border border-teal-200">
                <h4 className="font-semibold text-teal-800 mb-1">Próximo Passo Recomendado</h4>
                <p className="text-teal-700">{results.action_plan.next_step}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}

export default NR1Resultados;

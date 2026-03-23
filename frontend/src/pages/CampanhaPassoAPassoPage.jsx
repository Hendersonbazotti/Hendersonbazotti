import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import {
  ClipboardList, Play, Mail, Bell, CheckCircle, BarChart3,
  FileText, Send, Archive, Users, Building2, Shield, Clock,
  ChevronRight, ChevronDown, Eye, Download, Printer, ArrowLeft,
  Heart, TrendingUp, AlertTriangle, Target, Calendar, MessageSquare,
  UserCheck, FolderOpen, FileSignature, Brain, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import EmpresaSidebar from '@/components/EmpresaSidebar';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Dados da timeline
const TIMELINE_STEPS = [
  {
    id: 1,
    fase: "Planejamento",
    titulo: "Criação da Campanha",
    descricao: "Configuração da Avaliação Psicossocial NR-1 com questionário validado cientificamente",
    detalhes: [
      "10 perguntas categorizadas por fatores de risco",
      "Pesos atribuídos conforme criticidade",
      "Anonimato garantido por design técnico",
      "Período definido: 01 a 15 de março de 2026"
    ],
    icone: ClipboardList,
    cor: "bg-blue-500",
    status: "concluido"
  },
  {
    id: 2,
    fase: "Disparo",
    titulo: "Envio de Notificações",
    descricao: "Colaboradores notificados via múltiplos canais para máxima adesão",
    detalhes: [
      "210 emails personalizados enviados",
      "210 SMS com link direto do Portal",
      "Notificação push no Portal do Colaborador",
      "QR Code para acesso rápido pelo celular"
    ],
    icone: Mail,
    cor: "bg-teal-500",
    status: "concluido"
  },
  {
    id: 3,
    fase: "Coleta",
    titulo: "Respostas dos Colaboradores",
    descricao: "Questionários respondidos de forma anônima através do Portal do Colaborador",
    detalhes: [
      "200 respostas coletadas (95.2% participação)",
      "Tempo médio de resposta: 8 minutos",
      "100% de anonimato preservado",
      "Lembretes automáticos para não respondentes"
    ],
    icone: Users,
    cor: "bg-purple-500",
    status: "concluido"
  },
  {
    id: 4,
    fase: "Análise",
    titulo: "Processamento e Análise",
    descricao: "Algoritmo inteligente processa respostas e identifica padrões de risco",
    detalhes: [
      "Análise por setor e categoria de risco",
      "Identificação de 4 setores com risco ALTO",
      "Cruzamento de dados por dimensão psicossocial",
      "Geração automática de insights"
    ],
    icone: BarChart3,
    cor: "bg-amber-500",
    status: "concluido"
  },
  {
    id: 5,
    fase: "Ação",
    titulo: "Planos de Ação por Setor",
    descricao: "Geração de planos de ação personalizados baseados nos resultados específicos de cada setor",
    detalhes: [
      "4 ações prioritárias para setores de alto risco",
      "Sessão com psicólogo para setores críticos",
      "Prazos e responsáveis definidos",
      "Benefícios explicados para cada ação"
    ],
    icone: Target,
    cor: "bg-red-500",
    status: "concluido"
  },
  {
    id: 6,
    fase: "Assinatura",
    titulo: "Validação e Assinaturas",
    descricao: "Responsáveis assinam digitalmente os planos de ação com registro de data/hora",
    detalhes: [
      "Plano enviado ao Portal do responsável",
      "Assinatura digital com checkbox + timestamp",
      "Cópia enviada a todos do setor",
      "Confirmação de participação nas ações"
    ],
    icone: FileSignature,
    cor: "bg-indigo-500",
    status: "concluido"
  },
  {
    id: 7,
    fase: "Arquivamento",
    titulo: "Central de Evidências",
    descricao: "Todos os documentos arquivados automaticamente para auditoria e fiscalização",
    detalhes: [
      "Relatórios por setor",
      "Planos de ação assinados",
      "Atas de reunião",
      "Dossiê completo da campanha"
    ],
    icone: Archive,
    cor: "bg-emerald-500",
    status: "concluido"
  },
  {
    id: 8,
    fase: "Monitoramento",
    titulo: "Reavaliação e Pulso",
    descricao: "Periodicidade definida para acompanhamento contínuo do clima organizacional",
    detalhes: [
      "Próxima avaliação completa: Setembro 2026",
      "Pulsos trimestrais para monitoramento",
      "Alertas automáticos de variação de risco",
      "Dashboard de tendências em tempo real"
    ],
    icone: TrendingUp,
    cor: "bg-cyan-500",
    status: "agendado"
  }
];

export default function CampanhaPassoAPassoPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [expandedStep, setExpandedStep] = useState(null);
  const [campanha, setCampanha] = useState(null);
  const [resultados, setResultados] = useState([]);
  const [loading, setLoading] = useState(true);

  const empresaId = user?.empresa_id || user?.tenant_id;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      // Buscar campanha e resultados
      const [campanhasRes, resultadosRes] = await Promise.all([
        axios.get(`${API}/nr1/campanhas?empresa_id=${empresaId}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/campaign_results_setor?empresa_id=${empresaId}`, { headers }).catch(() => ({ data: [] }))
      ]);

      const campanhas = campanhasRes.data || [];
      if (campanhas.length > 0) {
        setCampanha(campanhas[0]);
      }
      
      setResultados(resultadosRes.data || []);
    } catch (error) {
      console.error('Erro:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleStep = (stepId) => {
    setExpandedStep(expandedStep === stepId ? null : stepId);
  };

  const getRiscoColor = (risco) => {
    switch(risco) {
      case 'alto': return 'bg-red-500';
      case 'medio': return 'bg-amber-500';
      case 'baixo': return 'bg-green-500';
      default: return 'bg-slate-500';
    }
  };

  const getRiscoBadge = (risco) => {
    switch(risco) {
      case 'alto': return <Badge className="bg-red-100 text-red-700">ALTO</Badge>;
      case 'medio': return <Badge className="bg-amber-100 text-amber-700">MÉDIO</Badge>;
      case 'baixo': return <Badge className="bg-green-100 text-green-700">BAIXO</Badge>;
      default: return null;
    }
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <EmpresaSidebar />
      
      <main className="flex-1 pl-64">
        {/* Hero Section */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-red-600/20 to-green-600/20" />
          
          <div className="relative px-8 py-12">
            <Button 
              variant="ghost" 
              onClick={() => navigate(-1)}
              className="text-white/70 hover:text-white mb-6"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>

            <div className="flex items-center gap-6 mb-8">
              {/* Logo LAR - Coração */}
              <div className="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center shadow-lg shadow-red-500/30">
                <Heart className="h-10 w-10 text-white fill-white" />
              </div>
              
              <div>
                <h1 className="text-4xl font-bold text-white mb-2">
                  Jornada NR-1 Completa
                </h1>
                <p className="text-xl text-white/70">
                  Cooperativa LAR - Avaliação Psicossocial Março 2026
                </p>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-4 gap-4 mb-8">
              <Card className="bg-white/10 border-white/20 backdrop-blur">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Users className="h-8 w-8 text-teal-400" />
                    <div>
                      <p className="text-2xl font-bold text-white">210</p>
                      <p className="text-white/60 text-sm">Colaboradores</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white/10 border-white/20 backdrop-blur">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-8 w-8 text-green-400" />
                    <div>
                      <p className="text-2xl font-bold text-white">95.2%</p>
                      <p className="text-white/60 text-sm">Participação</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white/10 border-white/20 backdrop-blur">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Building2 className="h-8 w-8 text-amber-400" />
                    <div>
                      <p className="text-2xl font-bold text-white">10</p>
                      <p className="text-white/60 text-sm">Setores</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white/10 border-white/20 backdrop-blur">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-8 w-8 text-red-400" />
                    <div>
                      <p className="text-2xl font-bold text-white">4</p>
                      <p className="text-white/60 text-sm">Setores Risco Alto</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Timeline Section */}
        <div className="px-8 py-6">
          <div className="flex items-center gap-3 mb-6">
            <Sparkles className="h-6 w-6 text-amber-400" />
            <h2 className="text-2xl font-bold text-white">Passo a Passo da Campanha</h2>
          </div>

          <div className="relative">
            {/* Linha vertical conectora */}
            <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-500 via-purple-500 to-emerald-500" />

            <div className="space-y-4">
              {TIMELINE_STEPS.map((step, index) => {
                const Icon = step.icone;
                const isExpanded = expandedStep === step.id;
                
                return (
                  <div key={step.id} className="relative pl-20">
                    {/* Círculo do ícone */}
                    <div className={`absolute left-4 w-8 h-8 rounded-full ${step.cor} flex items-center justify-center shadow-lg z-10`}>
                      <Icon className="h-4 w-4 text-white" />
                    </div>

                    {/* Card do passo */}
                    <Card 
                      className={`bg-slate-800/50 border-slate-700 hover:border-slate-600 transition-all cursor-pointer ${isExpanded ? 'ring-2 ring-teal-500' : ''}`}
                      onClick={() => toggleStep(step.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <Badge variant="outline" className="text-slate-400 border-slate-600">
                              {step.fase}
                            </Badge>
                            <div>
                              <h3 className="text-lg font-semibold text-white">{step.titulo}</h3>
                              <p className="text-slate-400 text-sm">{step.descricao}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            {step.status === 'concluido' && (
                              <Badge className="bg-green-500/20 text-green-400">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Concluído
                              </Badge>
                            )}
                            {step.status === 'agendado' && (
                              <Badge className="bg-blue-500/20 text-blue-400">
                                <Clock className="h-3 w-3 mr-1" />
                                Agendado
                              </Badge>
                            )}
                            {isExpanded ? (
                              <ChevronDown className="h-5 w-5 text-slate-400" />
                            ) : (
                              <ChevronRight className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                        </div>

                        {/* Detalhes expandidos */}
                        {isExpanded && (
                          <div className="mt-4 pt-4 border-t border-slate-700">
                            <ul className="space-y-2">
                              {step.detalhes.map((detalhe, idx) => (
                                <li key={idx} className="flex items-start gap-2 text-slate-300">
                                  <CheckCircle className="h-4 w-4 text-teal-400 mt-0.5 flex-shrink-0" />
                                  <span>{detalhe}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Resultados por Setor */}
        <div className="px-8 py-6">
          <div className="flex items-center gap-3 mb-6">
            <BarChart3 className="h-6 w-6 text-teal-400" />
            <h2 className="text-2xl font-bold text-white">Resultados por Setor</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Setores de Alto Risco */}
            <Card className="bg-red-500/10 border-red-500/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-red-400 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Setores de Alto Risco
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {['Tecnologia da Informação', 'Atendimento ao Cooperado', 'Logística e Transporte', 'Comercial e Vendas'].map((setor, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-red-500/10 rounded-lg">
                      <span className="text-white">{setor}</span>
                      <Badge className="bg-red-600">ALTO</Badge>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 bg-red-500/20 rounded-lg border border-red-500/30">
                  <p className="text-red-200 text-sm flex items-start gap-2">
                    <Brain className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <span><strong>Recomendação:</strong> Sessão com psicólogo organizacional para todo o setor em até 15 dias.</span>
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Distribuição Geral */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader className="pb-2">
                <CardTitle className="text-white flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-teal-400" />
                  Distribuição de Risco
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-red-400">Alto Risco</span>
                      <span className="text-white">4 setores (40%)</span>
                    </div>
                    <Progress value={40} className="h-3 bg-slate-700" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-amber-400">Médio Risco</span>
                      <span className="text-white">3 setores (30%)</span>
                    </div>
                    <Progress value={30} className="h-3 bg-slate-700" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-green-400">Baixo Risco</span>
                      <span className="text-white">3 setores (30%)</span>
                    </div>
                    <Progress value={30} className="h-3 bg-slate-700" />
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-2 text-center">
                  <div className="bg-red-500/20 p-3 rounded-lg">
                    <p className="text-2xl font-bold text-red-400">4</p>
                    <p className="text-xs text-red-300">Alto</p>
                  </div>
                  <div className="bg-amber-500/20 p-3 rounded-lg">
                    <p className="text-2xl font-bold text-amber-400">3</p>
                    <p className="text-xs text-amber-300">Médio</p>
                  </div>
                  <div className="bg-green-500/20 p-3 rounded-lg">
                    <p className="text-2xl font-bold text-green-400">3</p>
                    <p className="text-xs text-green-300">Baixo</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Anonimato e Periodicidade */}
        <div className="px-8 py-6 pb-12">
          <div className="grid grid-cols-2 gap-6">
            {/* Card Anonimato */}
            <Card className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border-indigo-500/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Shield className="h-5 w-5 text-indigo-400" />
                  Como Garantimos o Anonimato
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-indigo-400 mt-0.5" />
                  <div>
                    <p className="text-white font-medium">Separação de Dados</p>
                    <p className="text-slate-400 text-sm">Respostas são armazenadas separadamente da identificação do colaborador</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-indigo-400 mt-0.5" />
                  <div>
                    <p className="text-white font-medium">Agregação por Setor</p>
                    <p className="text-slate-400 text-sm">Resultados são exibidos apenas no nível do setor, nunca individual</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-indigo-400 mt-0.5" />
                  <div>
                    <p className="text-white font-medium">Mínimo de Respostas</p>
                    <p className="text-slate-400 text-sm">Setores com menos de 5 respostas não geram relatório individual</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-indigo-400 mt-0.5" />
                  <div>
                    <p className="text-white font-medium">Criptografia</p>
                    <p className="text-slate-400 text-sm">Dados criptografados em trânsito e em repouso</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Card Periodicidade */}
            <Card className="bg-gradient-to-br from-teal-500/20 to-cyan-500/20 border-teal-500/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-teal-400" />
                  Tabela de Periodicidade
                </CardTitle>
              </CardHeader>
              <CardContent>
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-600">
                      <th className="text-left py-2 text-slate-400 text-sm">Tipo</th>
                      <th className="text-left py-2 text-slate-400 text-sm">Frequência</th>
                      <th className="text-left py-2 text-slate-400 text-sm">Próxima</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-700">
                      <td className="py-3 text-white">Avaliação Completa</td>
                      <td className="py-3 text-slate-300">Semestral</td>
                      <td className="py-3">
                        <Badge className="bg-teal-600">Set/2026</Badge>
                      </td>
                    </tr>
                    <tr className="border-b border-slate-700">
                      <td className="py-3 text-white">Pulso Rápido</td>
                      <td className="py-3 text-slate-300">Trimestral</td>
                      <td className="py-3">
                        <Badge className="bg-cyan-600">Jun/2026</Badge>
                      </td>
                    </tr>
                    <tr className="border-b border-slate-700">
                      <td className="py-3 text-white">Setores Alto Risco</td>
                      <td className="py-3 text-slate-300">Mensal</td>
                      <td className="py-3">
                        <Badge className="bg-amber-600">Abr/2026</Badge>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 text-white">Monitoramento</td>
                      <td className="py-3 text-slate-300">Contínuo</td>
                      <td className="py-3">
                        <Badge className="bg-green-600">Ativo</Badge>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Footer com CTAs */}
        <div className="px-8 py-8 bg-slate-800/50 border-t border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-white mb-2">
                Documentação Completa Disponível
              </h3>
              <p className="text-slate-400">
                Todos os documentos desta campanha estão arquivados na Central de Evidências
              </p>
            </div>
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="border-slate-600 text-slate-300 hover:bg-slate-700"
                onClick={() => navigate('/dashboard/empresa/evidencias')}
              >
                <FolderOpen className="h-4 w-4 mr-2" />
                Central de Evidências
              </Button>
              <Button 
                className="bg-red-600 hover:bg-red-700"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4 mr-2" />
                Imprimir Relatório
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

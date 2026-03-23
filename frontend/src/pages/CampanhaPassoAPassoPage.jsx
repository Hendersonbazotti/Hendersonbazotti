import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import {
  ClipboardList, Play, Mail, Bell, CheckCircle, BarChart3,
  FileText, Send, Archive, Users, Building2, Shield, Clock,
  ChevronRight, ChevronDown, Eye, Download, Printer, ArrowLeft,
  Heart, TrendingUp, AlertTriangle, Target, Calendar, MessageSquare,
  UserCheck, FolderOpen, FileSignature, Brain, Sparkles, Award,
  PieChart, Activity, Zap, Lock, RefreshCw, Phone, Hash, BookOpen,
  Lightbulb, ThumbsUp, AlertCircle, MapPin, Briefcase, GraduationCap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import EmpresaSidebar from '@/components/EmpresaSidebar';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Dados dos setores com resultados
const SETORES_RESULTADOS = [
  { nome: "Tecnologia da Informação", risco: "alto", score: 2.1, colaboradores: 18, respostas: 17, dimensoes_criticas: ["Carga de Trabalho", "Equilíbrio Vida-Trabalho"] },
  { nome: "Atendimento ao Cooperado", risco: "alto", score: 2.3, colaboradores: 30, respostas: 29, dimensoes_criticas: ["Estresse", "Suporte da Liderança"] },
  { nome: "Logística e Transporte", risco: "alto", score: 2.4, colaboradores: 25, respostas: 24, dimensoes_criticas: ["Carga de Trabalho", "Autonomia"] },
  { nome: "Comercial e Vendas", risco: "alto", score: 2.5, colaboradores: 22, respostas: 21, dimensoes_criticas: ["Pressão por Metas", "Reconhecimento"] },
  { nome: "Administrativo", risco: "medio", score: 3.1, colaboradores: 25, respostas: 24, dimensoes_criticas: ["Comunicação"] },
  { nome: "Recursos Humanos", risco: "medio", score: 3.2, colaboradores: 15, respostas: 15, dimensoes_criticas: ["Carga de Trabalho"] },
  { nome: "Produção Industrial", risco: "medio", score: 3.3, colaboradores: 35, respostas: 33, dimensoes_criticas: ["Ambiente Físico"] },
  { nome: "Financeiro", risco: "baixo", score: 3.8, colaboradores: 20, respostas: 19, dimensoes_criticas: [] },
  { nome: "Controle de Qualidade", risco: "baixo", score: 4.0, colaboradores: 12, respostas: 12, dimensoes_criticas: [] },
  { nome: "Marketing", risco: "baixo", score: 4.2, colaboradores: 8, respostas: 8, dimensoes_criticas: [] },
];

// Ações recomendadas por risco
const ACOES_POR_RISCO = {
  alto: [
    { titulo: "Sessão de Escuta Psicológica Coletiva", prazo: "15 dias", prioridade: "alta", beneficio: "Identificação precoce de casos críticos e encaminhamento especializado" },
    { titulo: "Revisão de Distribuição de Tarefas", prazo: "20 dias", prioridade: "alta", beneficio: "Redução da sobrecarga e melhoria da produtividade sustentável" },
    { titulo: "Treinamento de Liderança Humanizada", prazo: "45 dias", prioridade: "alta", beneficio: "Líderes mais preparados e ambiente psicologicamente seguro" },
    { titulo: "Canal de Apoio Psicológico", prazo: "30 dias", prioridade: "alta", beneficio: "Suporte imediato em momentos de crise" },
  ],
  medio: [
    { titulo: "Programa de Pausas Programadas", prazo: "7 dias", prioridade: "media", beneficio: "Recuperação cognitiva e redução de fadiga" },
    { titulo: "Rodas de Conversa Mensais", prazo: "30 dias", prioridade: "media", beneficio: "Fortalecimento de vínculos e identificação proativa" },
    { titulo: "Reuniões de Alinhamento Semanal", prazo: "7 dias", prioridade: "media", beneficio: "Clareza sobre expectativas e maior autonomia" },
    { titulo: "Programa de Reconhecimento", prazo: "30 dias", prioridade: "media", beneficio: "Aumento da motivação e retenção" },
  ],
  baixo: [
    { titulo: "Monitoramento Preventivo", prazo: "90 dias", prioridade: "baixa", beneficio: "Sustentabilidade das boas práticas" },
    { titulo: "Reconhecimento das Boas Práticas", prazo: "15 dias", prioridade: "baixa", beneficio: "Reforço positivo e motivação" },
  ]
};

export default function CampanhaPassoAPassoPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [expandedSections, setExpandedSections] = useState({});
  const [loading, setLoading] = useState(false);

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const getRiscoStyle = (risco) => {
    switch(risco) {
      case 'alto': return { bg: 'bg-red-500', bgLight: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30' };
      case 'medio': return { bg: 'bg-amber-500', bgLight: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' };
      case 'baixo': return { bg: 'bg-green-500', bgLight: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30' };
      default: return { bg: 'bg-slate-500', bgLight: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/30' };
    }
  };

  const setoresAlto = SETORES_RESULTADOS.filter(s => s.risco === 'alto');
  const setoresMedio = SETORES_RESULTADOS.filter(s => s.risco === 'medio');
  const setoresBaixo = SETORES_RESULTADOS.filter(s => s.risco === 'baixo');

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <EmpresaSidebar />
      
      <main className="flex-1 pl-64 pb-20">
        {/* ============================================ */}
        {/* HERO SECTION */}
        {/* ============================================ */}
        <div className="relative overflow-hidden bg-gradient-to-r from-red-900/30 via-slate-900 to-green-900/30">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-red-500/10 via-transparent to-transparent" />
          
          <div className="relative px-8 py-10">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/dashboard/empresa')}
              className="text-white/70 hover:text-white mb-6"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar ao Dashboard
            </Button>

            <div className="flex items-start gap-8">
              {/* Logo LAR */}
              <div className="flex-shrink-0">
                <div className="w-24 h-24 bg-gradient-to-br from-red-500 to-red-700 rounded-2xl flex items-center justify-center shadow-2xl shadow-red-500/30 transform rotate-3">
                  <Heart className="h-14 w-14 text-white fill-white" />
                </div>
              </div>
              
              <div className="flex-1">
                <Badge className="bg-teal-500/20 text-teal-300 mb-3">DEMONSTRAÇÃO COMPLETA</Badge>
                <h1 className="text-5xl font-bold text-white mb-3">
                  Jornada NR-1 Completa
                </h1>
                <p className="text-xl text-white/70 mb-4">
                  Cooperativa LAR Agroindustrial • Medianeira/PR
                </p>
                <p className="text-white/50 max-w-2xl">
                  Avaliação Psicossocial NR-1 realizada em Março de 2026, abrangendo todos os setores 
                  da cooperativa com 95.2% de participação dos colaboradores.
                </p>
              </div>

              {/* Stats rápidos */}
              <div className="flex-shrink-0">
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-white/5 backdrop-blur rounded-xl p-4 text-center">
                    <p className="text-3xl font-bold text-white">210</p>
                    <p className="text-white/50 text-sm">Colaboradores</p>
                  </div>
                  <div className="bg-white/5 backdrop-blur rounded-xl p-4 text-center">
                    <p className="text-3xl font-bold text-teal-400">95.2%</p>
                    <p className="text-white/50 text-sm">Participação</p>
                  </div>
                  <div className="bg-white/5 backdrop-blur rounded-xl p-4 text-center">
                    <p className="text-3xl font-bold text-white">10</p>
                    <p className="text-white/50 text-sm">Setores</p>
                  </div>
                  <div className="bg-white/5 backdrop-blur rounded-xl p-4 text-center">
                    <p className="text-3xl font-bold text-red-400">4</p>
                    <p className="text-white/50 text-sm">Risco Alto</p>
                  </div>
                </div>
                <Button 
                  onClick={() => navigate('/dashboard/empresa/arquivo-campanhas')}
                  className="w-full bg-gradient-to-r from-teal-500 to-green-500 hover:from-teal-600 hover:to-green-600 text-white shadow-lg"
                  data-testid="baixar-dossie-btn"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Baixar Dossiê Completo
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="px-8 py-8 space-y-12">
          
          {/* ============================================ */}
          {/* SEÇÃO 1: TIMELINE DO PROCESSO */}
          {/* ============================================ */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Linha do Tempo da Campanha</h2>
                <p className="text-slate-400">8 etapas do início ao arquivamento</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4">
              {[
                { fase: "1. Criação", icone: ClipboardList, cor: "blue", desc: "Configuração da campanha e questionário NR-1" },
                { fase: "2. Disparo", icone: Mail, cor: "teal", desc: "210 emails + SMS enviados aos colaboradores" },
                { fase: "3. Coleta", icone: Users, cor: "purple", desc: "200 respostas em 15 dias (95.2%)" },
                { fase: "4. Análise", icone: BarChart3, cor: "amber", desc: "Processamento e identificação de riscos" },
                { fase: "5. Planos", icone: Target, cor: "red", desc: "34 ações distribuídas em 10 planos" },
                { fase: "6. Assinaturas", icone: FileSignature, cor: "indigo", desc: "Responsáveis assinam digitalmente" },
                { fase: "7. Arquivo", icone: Archive, cor: "emerald", desc: "26 documentos na Central de Evidências" },
                { fase: "8. Monitoramento", icone: Activity, cor: "cyan", desc: "Pulsos trimestrais agendados" },
              ].map((step, idx) => {
                const Icon = step.icone;
                return (
                  <Card key={idx} className={`bg-${step.cor}-500/10 border-${step.cor}-500/30 hover:bg-${step.cor}-500/20 transition-all`}>
                    <CardContent className="p-4">
                      <div className={`w-10 h-10 bg-${step.cor}-500 rounded-lg flex items-center justify-center mb-3`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <h3 className="font-semibold text-white mb-1">{step.fase}</h3>
                      <p className="text-slate-400 text-sm">{step.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* ============================================ */}
          {/* SEÇÃO 2: RESULTADOS POR SETOR - DETALHADO */}
          {/* ============================================ */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-red-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Resultados Detalhados por Setor</h2>
                <p className="text-slate-400">Análise completa de cada área da cooperativa</p>
              </div>
            </div>

            {/* SETORES DE ALTO RISCO */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                <h3 className="text-xl font-semibold text-red-400">Setores de Alto Risco - Ação Imediata</h3>
                <Badge className="bg-red-500 ml-2">REQUER SESSÃO COM PSICÓLOGO</Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                {setoresAlto.map((setor, idx) => (
                  <Card key={idx} className="bg-red-500/5 border-red-500/30">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h4 className="text-lg font-semibold text-white">{setor.nome}</h4>
                          <p className="text-red-400 text-sm">{setor.colaboradores} colaboradores • {setor.respostas} respostas</p>
                        </div>
                        <div className="text-right">
                          <Badge className="bg-red-600 text-lg px-3 py-1">ALTO</Badge>
                          <p className="text-red-300 text-sm mt-1">Score: {setor.score.toFixed(1)}</p>
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <p className="text-slate-400 text-sm mb-2">Dimensões Críticas:</p>
                        <div className="flex flex-wrap gap-2">
                          {setor.dimensoes_criticas.map((dim, i) => (
                            <Badge key={i} variant="outline" className="border-red-500/50 text-red-300">{dim}</Badge>
                          ))}
                        </div>
                      </div>

                      <div className="bg-red-500/10 rounded-lg p-3 border border-red-500/20">
                        <div className="flex items-start gap-2">
                          <Brain className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
                          <p className="text-red-200 text-sm">
                            <strong>Ação obrigatória:</strong> Sessão de escuta com psicólogo organizacional 
                            para todo o setor em até 15 dias.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* SETORES DE MÉDIO RISCO */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="h-5 w-5 text-amber-500" />
                <h3 className="text-xl font-semibold text-amber-400">Setores de Médio Risco - Monitoramento Intensificado</h3>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                {setoresMedio.map((setor, idx) => (
                  <Card key={idx} className="bg-amber-500/5 border-amber-500/30">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold text-white">{setor.nome}</h4>
                        <Badge className="bg-amber-600">MÉDIO</Badge>
                      </div>
                      <p className="text-amber-300 text-sm mb-2">{setor.colaboradores} colab. • Score: {setor.score.toFixed(1)}</p>
                      {setor.dimensoes_criticas.length > 0 && (
                        <Badge variant="outline" className="border-amber-500/50 text-amber-300 text-xs">
                          {setor.dimensoes_criticas[0]}
                        </Badge>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* SETORES DE BAIXO RISCO */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <h3 className="text-xl font-semibold text-green-400">Setores de Baixo Risco - Manutenção Preventiva</h3>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                {setoresBaixo.map((setor, idx) => (
                  <Card key={idx} className="bg-green-500/5 border-green-500/30">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-white">{setor.nome}</h4>
                        <Badge className="bg-green-600">BAIXO</Badge>
                      </div>
                      <p className="text-green-300 text-sm">{setor.colaboradores} colab. • Score: {setor.score.toFixed(1)}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* ============================================ */}
          {/* SEÇÃO 3: PLANOS DE AÇÃO INTELIGENTES */}
          {/* ============================================ */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
                <Lightbulb className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Planos de Ação Inteligentes</h2>
                <p className="text-slate-400">Ações automaticamente atribuídas pela biblioteca baseadas nas respostas</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {/* Ações Alto Risco */}
              <Card className="bg-red-500/5 border-red-500/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-red-400 flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5" />
                    Alto Risco (4 setores)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {ACOES_POR_RISCO.alto.map((acao, idx) => (
                    <div key={idx} className="bg-red-500/10 rounded-lg p-3">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-white text-sm">{acao.titulo}</h4>
                        <Badge className="bg-red-600 text-xs">{acao.prazo}</Badge>
                      </div>
                      <p className="text-red-200/70 text-xs">{acao.beneficio}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Ações Médio Risco */}
              <Card className="bg-amber-500/5 border-amber-500/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-amber-400 flex items-center gap-2">
                    <AlertCircle className="h-5 w-5" />
                    Médio Risco (3 setores)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {ACOES_POR_RISCO.medio.map((acao, idx) => (
                    <div key={idx} className="bg-amber-500/10 rounded-lg p-3">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-white text-sm">{acao.titulo}</h4>
                        <Badge className="bg-amber-600 text-xs">{acao.prazo}</Badge>
                      </div>
                      <p className="text-amber-200/70 text-xs">{acao.beneficio}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Ações Baixo Risco */}
              <Card className="bg-green-500/5 border-green-500/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-green-400 flex items-center gap-2">
                    <CheckCircle className="h-5 w-5" />
                    Baixo Risco (3 setores)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {ACOES_POR_RISCO.baixo.map((acao, idx) => (
                    <div key={idx} className="bg-green-500/10 rounded-lg p-3">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-white text-sm">{acao.titulo}</h4>
                        <Badge className="bg-green-600 text-xs">{acao.prazo}</Badge>
                      </div>
                      <p className="text-green-200/70 text-xs">{acao.beneficio}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </section>

          {/* ============================================ */}
          {/* SEÇÃO 4: FLUXO DE ASSINATURAS */}
          {/* ============================================ */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center">
                <FileSignature className="h-5 w-5 text-indigo-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Fluxo de Assinaturas e Confirmações</h2>
                <p className="text-slate-400">Rastreabilidade completa com data, hora e IP</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <Card className="bg-indigo-500/10 border-indigo-500/30">
                <CardContent className="p-4 text-center">
                  <Send className="h-8 w-8 text-indigo-400 mx-auto mb-3" />
                  <h4 className="font-semibold text-white mb-2">1. Envio ao Responsável</h4>
                  <p className="text-slate-400 text-sm">Plano de ação enviado ao Portal do responsável do setor</p>
                </CardContent>
              </Card>
              
              <Card className="bg-indigo-500/10 border-indigo-500/30">
                <CardContent className="p-4 text-center">
                  <FileSignature className="h-8 w-8 text-indigo-400 mx-auto mb-3" />
                  <h4 className="font-semibold text-white mb-2">2. Assinatura Digital</h4>
                  <p className="text-slate-400 text-sm">Checkbox + data/hora + IP registrados automaticamente</p>
                </CardContent>
              </Card>
              
              <Card className="bg-indigo-500/10 border-indigo-500/30">
                <CardContent className="p-4 text-center">
                  <Users className="h-8 w-8 text-indigo-400 mx-auto mb-3" />
                  <h4 className="font-semibold text-white mb-2">3. Cópia ao Setor</h4>
                  <p className="text-slate-400 text-sm">Documento enviado a todos os colaboradores do setor</p>
                </CardContent>
              </Card>
              
              <Card className="bg-indigo-500/10 border-indigo-500/30">
                <CardContent className="p-4 text-center">
                  <Archive className="h-8 w-8 text-indigo-400 mx-auto mb-3" />
                  <h4 className="font-semibold text-white mb-2">4. Arquivamento</h4>
                  <p className="text-slate-400 text-sm">Após 5 dias ou envio, vai para Central de Evidências</p>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* ============================================ */}
          {/* SEÇÃO 5: CENTRAL DE EVIDÊNCIAS */}
          {/* ============================================ */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                <FolderOpen className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Central de Evidências - Documentos Arquivados</h2>
                <p className="text-slate-400">26 documentos prontos para auditoria e fiscalização</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {/* Dossiê e Relatório Final */}
              <Card className="bg-emerald-500/10 border-emerald-500/30 row-span-2">
                <CardHeader>
                  <CardTitle className="text-emerald-400 flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    Documentos Principais
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-emerald-500/10 rounded-lg p-4 border border-emerald-500/20">
                    <div className="flex items-center gap-3 mb-2">
                      <FolderOpen className="h-6 w-6 text-emerald-400" />
                      <div>
                        <h4 className="font-semibold text-white">Dossiê Completo</h4>
                        <p className="text-emerald-300 text-sm">Todos os documentos consolidados</p>
                      </div>
                    </div>
                    <Badge className="bg-emerald-600">PDF Disponível</Badge>
                  </div>
                  
                  <div className="bg-emerald-500/10 rounded-lg p-4 border border-emerald-500/20">
                    <div className="flex items-center gap-3 mb-2">
                      <BarChart3 className="h-6 w-6 text-emerald-400" />
                      <div>
                        <h4 className="font-semibold text-white">Relatório Final</h4>
                        <p className="text-emerald-300 text-sm">Consolidado da cooperativa</p>
                      </div>
                    </div>
                    <Badge className="bg-emerald-600">Aprovado</Badge>
                  </div>
                  
                  <div className="bg-emerald-500/10 rounded-lg p-4 border border-emerald-500/20">
                    <div className="flex items-center gap-3 mb-2">
                      <Calendar className="h-6 w-6 text-emerald-400" />
                      <div>
                        <h4 className="font-semibold text-white">Plano de Periodicidade</h4>
                        <p className="text-emerald-300 text-sm">Cronograma de reavaliações</p>
                      </div>
                    </div>
                    <Badge className="bg-emerald-600">Ativo</Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Relatórios por Setor */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-400" />
                    Relatórios por Setor
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-blue-400 mb-2">10</div>
                  <p className="text-slate-400 text-sm">Um relatório detalhado para cada setor com análise de dimensões e recomendações</p>
                </CardContent>
              </Card>

              {/* Planos de Ação */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white flex items-center gap-2">
                    <Target className="h-5 w-5 text-purple-400" />
                    Planos de Ação
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-purple-400 mb-2">10</div>
                  <p className="text-slate-400 text-sm">Planos individualizados com ações da biblioteca e prazos definidos</p>
                </CardContent>
              </Card>

              {/* Atas de Reunião */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-amber-400" />
                    Atas de Reunião
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-amber-400 mb-2">3</div>
                  <p className="text-slate-400 text-sm">Atas assinadas digitalmente por todos os participantes</p>
                </CardContent>
              </Card>

              {/* Trilha de Evidências */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader className="pb-2">
                  <CardTitle className="text-white flex items-center gap-2">
                    <Activity className="h-5 w-5 text-cyan-400" />
                    Logs de Auditoria
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-cyan-400 mb-2">500+</div>
                  <p className="text-slate-400 text-sm">Registros de acessos, ações e eventos com timestamp</p>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* ============================================ */}
          {/* SEÇÃO 6: ANONIMATO */}
          {/* ============================================ */}
          <section>
            <Card className="bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10 border-indigo-500/30">
              <CardContent className="p-8">
                <div className="flex items-start gap-6">
                  <div className="w-16 h-16 bg-indigo-500/20 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <Shield className="h-8 w-8 text-indigo-400" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-white mb-4">Como Garantimos o Anonimato</h2>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          <Lock className="h-5 w-5 text-indigo-400 mt-0.5" />
                          <div>
                            <p className="text-white font-medium">Separação de Dados</p>
                            <p className="text-slate-400 text-sm">Respostas armazenadas separadamente da identificação</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <Users className="h-5 w-5 text-indigo-400 mt-0.5" />
                          <div>
                            <p className="text-white font-medium">Agregação por Setor</p>
                            <p className="text-slate-400 text-sm">Resultados exibidos apenas no nível do setor</p>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="flex items-start gap-3">
                          <Hash className="h-5 w-5 text-indigo-400 mt-0.5" />
                          <div>
                            <p className="text-white font-medium">Mínimo de 5 Respostas</p>
                            <p className="text-slate-400 text-sm">Setores pequenos não geram relatório individual</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <Shield className="h-5 w-5 text-indigo-400 mt-0.5" />
                          <div>
                            <p className="text-white font-medium">Criptografia End-to-End</p>
                            <p className="text-slate-400 text-sm">Dados criptografados em trânsito e repouso</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* ============================================ */}
          {/* SEÇÃO 7: PERIODICIDADE */}
          {/* ============================================ */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-cyan-500/20 rounded-xl flex items-center justify-center">
                <RefreshCw className="h-5 w-5 text-cyan-400" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Cronograma de Reavaliações</h2>
                <p className="text-slate-400">Monitoramento contínuo para prevenção</p>
              </div>
            </div>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-6">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-600">
                      <th className="text-left py-3 text-slate-400">Tipo de Avaliação</th>
                      <th className="text-left py-3 text-slate-400">Frequência</th>
                      <th className="text-left py-3 text-slate-400">Próxima Data</th>
                      <th className="text-left py-3 text-slate-400">Público</th>
                      <th className="text-left py-3 text-slate-400">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-700">
                      <td className="py-4 text-white font-medium">Avaliação Completa NR-1</td>
                      <td className="py-4 text-slate-300">Semestral</td>
                      <td className="py-4"><Badge className="bg-teal-600">Setembro 2026</Badge></td>
                      <td className="py-4 text-slate-300">Todos os setores</td>
                      <td className="py-4"><Badge variant="outline" className="border-blue-500 text-blue-400">Agendado</Badge></td>
                    </tr>
                    <tr className="border-b border-slate-700">
                      <td className="py-4 text-white font-medium">Pulso Rápido</td>
                      <td className="py-4 text-slate-300">Trimestral</td>
                      <td className="py-4"><Badge className="bg-cyan-600">Junho 2026</Badge></td>
                      <td className="py-4 text-slate-300">Amostra 30%</td>
                      <td className="py-4"><Badge variant="outline" className="border-blue-500 text-blue-400">Agendado</Badge></td>
                    </tr>
                    <tr className="border-b border-slate-700">
                      <td className="py-4 text-white font-medium">Monitoramento Alto Risco</td>
                      <td className="py-4 text-slate-300">Mensal</td>
                      <td className="py-4"><Badge className="bg-amber-600">Abril 2026</Badge></td>
                      <td className="py-4 text-slate-300">4 setores críticos</td>
                      <td className="py-4"><Badge variant="outline" className="border-amber-500 text-amber-400">Prioritário</Badge></td>
                    </tr>
                    <tr>
                      <td className="py-4 text-white font-medium">Dashboard em Tempo Real</td>
                      <td className="py-4 text-slate-300">Contínuo</td>
                      <td className="py-4"><Badge className="bg-green-600">Ativo</Badge></td>
                      <td className="py-4 text-slate-300">Gestores e RH</td>
                      <td className="py-4"><Badge variant="outline" className="border-green-500 text-green-400">Funcionando</Badge></td>
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </section>

          {/* ============================================ */}
          {/* SEÇÃO 8: RELATÓRIO FINAL */}
          {/* ============================================ */}
          <section>
            <Card className="bg-gradient-to-br from-slate-800 to-slate-900 border-slate-600">
              <CardContent className="p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-700 rounded-2xl flex items-center justify-center">
                    <Heart className="h-8 w-8 text-white fill-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">Relatório Final Consolidado</h2>
                    <p className="text-slate-400">Cooperativa LAR Agroindustrial • Março 2026</p>
                  </div>
                  <Badge className="ml-auto bg-green-600 text-lg px-4 py-2">APROVADO</Badge>
                </div>

                <div className="grid grid-cols-4 gap-6 mb-8">
                  <div className="text-center">
                    <p className="text-4xl font-bold text-white">210</p>
                    <p className="text-slate-400">Colaboradores</p>
                  </div>
                  <div className="text-center">
                    <p className="text-4xl font-bold text-teal-400">95.2%</p>
                    <p className="text-slate-400">Participação</p>
                  </div>
                  <div className="text-center">
                    <p className="text-4xl font-bold text-amber-400">3.2</p>
                    <p className="text-slate-400">Score Médio</p>
                  </div>
                  <div className="text-center">
                    <p className="text-4xl font-bold text-green-400">26</p>
                    <p className="text-slate-400">Documentos</p>
                  </div>
                </div>

                <div className="bg-slate-700/50 rounded-xl p-6 mb-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Conclusão Executiva</h3>
                  <p className="text-slate-300 leading-relaxed">
                    A Cooperativa LAR demonstra comprometimento genuíno com o bem-estar de seus colaboradores 
                    ao realizar esta avaliação psicossocial conforme NR-1. Os resultados identificaram 
                    <strong className="text-red-400"> 4 setores com risco alto</strong> que já estão recebendo 
                    atenção prioritária com sessões de escuta psicológica. As dimensões mais críticas 
                    (Carga de Trabalho e Equilíbrio Vida-Trabalho) estão sendo tratadas com ações específicas.
                    Recomenda-se a manutenção do programa de monitoramento contínuo e reavaliação semestral.
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-slate-400 text-sm">
                    <p>Aprovado por: <span className="text-white">Diretor de Recursos Humanos</span></p>
                    <p>Data: <span className="text-white">25/03/2026 às 14:30</span></p>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" className="border-slate-600 text-slate-300">
                      <Download className="h-4 w-4 mr-2" />
                      Baixar PDF
                    </Button>
                    <Button className="bg-red-600 hover:bg-red-700">
                      <Printer className="h-4 w-4 mr-2" />
                      Imprimir
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

        </div>

        {/* Footer CTA */}
        <div className="px-8 py-8 bg-slate-800/50 border-t border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-white mb-2">
                Esta é a força da plataforma NR-1 SOCIAL
              </h3>
              <p className="text-slate-400">
                Do questionário ao dossiê arquivado, tudo automatizado e rastreável.
              </p>
            </div>
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                className="border-slate-600 text-slate-300"
                onClick={() => navigate('/dashboard/empresa/evidencias')}
              >
                <FolderOpen className="h-4 w-4 mr-2" />
                Ver Central de Evidências
              </Button>
              <Button className="bg-teal-600 hover:bg-teal-700">
                <Phone className="h-4 w-4 mr-2" />
                Falar com Especialista
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Building2, Users, BarChart3, FileText, ClipboardList,
  CheckCircle2, AlertTriangle, TrendingUp, Phone, Calendar, Send,
  Play, ChevronRight, Download, Shield, Clock, Smartphone, Server,
  FileCheck, Scale, Award
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import TourGuide, { TourButton } from '@/components/TourGuide';

// Dados fictícios dos setores
const DEMO_SECTORS = [
  { name: 'Administrativo', total: 45, responded: 42, high: 8, medium: 18, low: 16 },
  { name: 'Produção', total: 85, responded: 78, high: 35, medium: 28, low: 15 },
  { name: 'Comercial', total: 32, responded: 30, high: 5, medium: 12, low: 13 },
  { name: 'Logística', total: 55, responded: 48, high: 22, medium: 18, low: 8 },
  { name: 'RH', total: 20, responded: 20, high: 2, medium: 8, low: 10 },
  { name: 'TI', total: 28, responded: 25, high: 6, medium: 10, low: 9 },
  { name: 'Financeiro', total: 22, responded: 21, high: 3, medium: 9, low: 9 },
  { name: 'Manutenção', total: 38, responded: 34, high: 18, medium: 10, low: 6 },
];

const DEMO_STEPS = [
  { id: 'campaign', title: 'Criar Campanha', icon: Play },
  { id: 'sending', title: 'Enviando', icon: Send },
  { id: 'responses', title: 'Respostas', icon: Users },
  { id: 'risks', title: 'Análise de Riscos', icon: BarChart3 },
  { id: 'evidence', title: 'Evidências', icon: FileCheck },
  { id: 'report', title: 'Relatório', icon: FileText },
  { id: 'action', title: 'Plano de Ação', icon: ClipboardList },
  { id: 'minutes', title: 'Ata', icon: Award },
  { id: 'schedule', title: 'Reavaliação', icon: Calendar },
  { id: 'notification', title: 'Notificação', icon: Smartphone },
  { id: 'final', title: 'Finalização', icon: Shield },
];

export default function DemoEmpresaPage() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState('campaign');
  const [progress, setProgress] = useState(0);
  const [responsesReceived, setResponsesReceived] = useState(0);
  const [showPhoneNotification, setShowPhoneNotification] = useState(false);
  const [showTour, setShowTour] = useState(false);

  const totalEmployees = DEMO_SECTORS.reduce((acc, s) => acc + s.total, 0);
  const totalResponded = DEMO_SECTORS.reduce((acc, s) => acc + s.responded, 0);

  // Simular progresso de envio
  useEffect(() => {
    if (currentStep === 'sending') {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => setCurrentStep('responses'), 500);
            return 100;
          }
          return prev + 2;
        });
      }, 100);
      return () => clearInterval(interval);
    }
  }, [currentStep]);

  // Simular recebimento de respostas
  useEffect(() => {
    if (currentStep === 'responses') {
      const interval = setInterval(() => {
        setResponsesReceived(prev => {
          if (prev >= totalResponded) {
            clearInterval(interval);
            setTimeout(() => setCurrentStep('risks'), 1500);
            return totalResponded;
          }
          return prev + Math.floor(Math.random() * 5) + 1;
        });
      }, 150);
      return () => clearInterval(interval);
    }
  }, [currentStep, totalResponded]);

  // Mostrar notificação no celular
  useEffect(() => {
    if (currentStep === 'notification') {
      setShowPhoneNotification(true);
      setTimeout(() => {
        setShowPhoneNotification(false);
        setCurrentStep('final');
      }, 5000);
    }
  }, [currentStep]);

  const handleStartCampaign = () => {
    setCurrentStep('sending');
    setProgress(0);
  };

  const handleNext = () => {
    const stepIndex = DEMO_STEPS.findIndex(s => s.id === currentStep);
    if (stepIndex < DEMO_STEPS.length - 1) {
      setCurrentStep(DEMO_STEPS[stepIndex + 1].id);
    }
  };

  const getRiskLevel = (sector) => {
    const highPercent = (sector.high / sector.responded) * 100;
    if (highPercent >= 50) return { level: 'alto', color: 'text-red-500', bg: 'bg-red-500/10' };
    if (highPercent >= 30) return { level: 'médio', color: 'text-amber-500', bg: 'bg-amber-500/10' };
    return { level: 'baixo', color: 'text-green-500', bg: 'bg-green-500/10' };
  };

  const renderStep = () => {
    switch (currentStep) {
      case 'campaign':
        return (
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Play className="w-10 h-10 text-teal-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-4">Iniciar Campanha de Avaliação</h2>
            <p className="text-slate-400 mb-8 max-w-md mx-auto">
              Esta simulação irá demonstrar todo o fluxo de uma campanha NR-1, 
              desde o envio até a geração do relatório final.
            </p>
            <div className="bg-slate-800 rounded-xl p-6 max-w-md mx-auto mb-8">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-400">Total de colaboradores:</span>
                <span className="text-white font-bold">{totalEmployees}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-400">Setores:</span>
                <span className="text-white font-bold">{DEMO_SECTORS.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Tipo:</span>
                <span className="text-teal-400 font-bold">Questionário Psicossocial NR-1</span>
              </div>
            </div>
            <Button onClick={handleStartCampaign} size="lg" className="bg-teal-600 hover:bg-teal-700">
              <Send className="w-5 h-5 mr-2" />
              Enviar Campanha
            </Button>
          </div>
        );

      case 'sending':
        return (
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
              <Smartphone className="w-10 h-10 text-blue-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-4">Enviando Questionários</h2>
            <p className="text-slate-400 mb-8">Conectando com os celulares dos colaboradores...</p>
            <div className="max-w-md mx-auto">
              <Progress value={progress} className="h-4 mb-4" />
              <p className="text-teal-400 font-mono text-lg">{progress}% enviado</p>
            </div>
          </div>
        );

      case 'responses':
        return (
          <div className="py-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Recebendo Respostas em Tempo Real</h2>
              <p className="text-slate-400">Os colaboradores estão respondendo o questionário</p>
            </div>
            <div className="max-w-2xl mx-auto">
              <div className="bg-slate-800 rounded-xl p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-slate-400">Respostas recebidas:</span>
                  <span className="text-3xl font-bold text-teal-400">
                    {Math.min(responsesReceived, totalResponded)} / {totalEmployees}
                  </span>
                </div>
                <Progress value={(responsesReceived / totalEmployees) * 100} className="h-3" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                {DEMO_SECTORS.map((sector, idx) => {
                  const sectorResponses = Math.min(
                    Math.floor((responsesReceived / totalResponded) * sector.responded),
                    sector.responded
                  );
                  return (
                    <div key={idx} className="bg-slate-800/50 rounded-lg p-3">
                      <div className="flex justify-between items-center">
                        <span className="text-white text-sm">{sector.name}</span>
                        <span className="text-teal-400 font-mono text-sm">
                          {sectorResponses}/{sector.total}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'risks':
        return (
          <div className="py-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Análise de Riscos por Setor</h2>
              <p className="text-slate-400">Classificação baseada nas respostas recebidas</p>
            </div>
            
            {/* Resumo geral */}
            <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto mb-8">
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-center">
                <AlertTriangle className="w-8 h-8 text-red-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-red-500">
                  {DEMO_SECTORS.reduce((acc, s) => acc + s.high, 0)}
                </p>
                <p className="text-slate-400 text-sm">Risco Alto</p>
              </div>
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-center">
                <TrendingUp className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-amber-500">
                  {DEMO_SECTORS.reduce((acc, s) => acc + s.medium, 0)}
                </p>
                <p className="text-slate-400 text-sm">Risco Médio</p>
              </div>
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
                <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <p className="text-2xl font-bold text-green-500">
                  {DEMO_SECTORS.reduce((acc, s) => acc + s.low, 0)}
                </p>
                <p className="text-slate-400 text-sm">Risco Baixo</p>
              </div>
            </div>

            {/* Detalhes por setor */}
            <div className="max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {DEMO_SECTORS.map((sector, idx) => {
                  const risk = getRiskLevel(sector);
                  return (
                    <div key={idx} className={`${risk.bg} border border-slate-700 rounded-xl p-4`}>
                      <div className="flex justify-between items-center mb-3">
                        <h3 className="text-white font-semibold">{sector.name}</h3>
                        <span className={`text-xs font-bold px-2 py-1 rounded ${risk.bg} ${risk.color}`}>
                          RISCO {risk.level.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-slate-400">Responderam:</span>
                        <span className="text-white font-mono">{sector.responded}/{sector.total}</span>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <div className="flex-1 bg-red-500/20 rounded p-2 text-center">
                          <p className="text-red-400 font-bold">{sector.high}</p>
                          <p className="text-xs text-slate-500">Alto</p>
                        </div>
                        <div className="flex-1 bg-amber-500/20 rounded p-2 text-center">
                          <p className="text-amber-400 font-bold">{sector.medium}</p>
                          <p className="text-xs text-slate-500">Médio</p>
                        </div>
                        <div className="flex-1 bg-green-500/20 rounded p-2 text-center">
                          <p className="text-green-400 font-bold">{sector.low}</p>
                          <p className="text-xs text-slate-500">Baixo</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="text-center mt-8">
              <Button onClick={handleNext} size="lg" className="bg-teal-600 hover:bg-teal-700">
                Ver Evidências e Trilhas
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </div>
        );

      case 'evidence':
        return (
          <div className="py-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Trilha de Evidências</h2>
              <p className="text-slate-400">Documentação completa para fiscalização</p>
            </div>
            <div className="max-w-2xl mx-auto space-y-4">
              {[
                { title: 'Convocação enviada', date: '15/02/2026 08:00', status: 'ok' },
                { title: 'Questionários enviados', date: '15/02/2026 08:05', status: 'ok' },
                { title: 'Prazo de resposta', date: '15/02/2026 - 22/02/2026', status: 'ok' },
                { title: 'Análise de riscos gerada', date: '22/02/2026 18:00', status: 'ok' },
                { title: 'Relatório consolidado', date: '22/02/2026 18:30', status: 'ok' },
              ].map((item, idx) => (
                <div key={idx} className="bg-slate-800 rounded-lg p-4 flex items-center gap-4">
                  <CheckCircle2 className="w-6 h-6 text-green-500" />
                  <div className="flex-1">
                    <p className="text-white">{item.title}</p>
                    <p className="text-slate-500 text-sm">{item.date}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="text-center mt-8">
              <Button onClick={handleNext} size="lg" className="bg-teal-600 hover:bg-teal-700">
                Ver Relatório e PDF
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </div>
        );

      case 'report':
        return (
          <div className="py-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Relatório Consolidado</h2>
              <p className="text-slate-400">Documento pronto para download</p>
            </div>
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-xl p-8 text-slate-900">
                <div className="text-center border-b pb-4 mb-4">
                  <h3 className="text-lg font-bold text-teal-600">RELATÓRIO DE AVALIAÇÃO PSICOSSOCIAL NR-1</h3>
                  <p className="text-sm text-slate-500">Empresa Demonstração Ltda - CNPJ: 00.000.000/0001-00</p>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className="text-slate-500">Período:</span> 15/02 a 22/02/2026</div>
                  <div><span className="text-slate-500">Participação:</span> {totalResponded}/{totalEmployees} ({Math.round(totalResponded/totalEmployees*100)}%)</div>
                  <div><span className="text-slate-500">Setores avaliados:</span> {DEMO_SECTORS.length}</div>
                  <div><span className="text-slate-500">Classificação geral:</span> <span className="text-amber-600 font-bold">RISCO MÉDIO</span></div>
                </div>
              </div>
              <div className="flex justify-center gap-4 mt-6">
                <Button variant="outline" className="border-slate-700 text-white">
                  <Download className="w-4 h-4 mr-2" />
                  Baixar PDF
                </Button>
                <Button onClick={handleNext} className="bg-teal-600 hover:bg-teal-700">
                  Seguir para Plano de Ação
                  <ChevronRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
            </div>
          </div>
        );

      case 'action':
        return (
          <div className="py-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Plano de Ação</h2>
              <p className="text-slate-400">Ações por setor com evidências</p>
            </div>
            <div className="max-w-3xl mx-auto space-y-4">
              {DEMO_SECTORS.filter(s => getRiskLevel(s).level !== 'baixo').slice(0, 4).map((sector, idx) => (
                <div key={idx} className="bg-slate-800 rounded-xl p-4">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-white font-semibold">{sector.name}</h3>
                    <span className={`text-xs px-2 py-1 rounded ${getRiskLevel(sector).bg} ${getRiskLevel(sector).color}`}>
                      {getRiskLevel(sector).level.toUpperCase()}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-slate-300">Reunião de conscientização</span>
                      <span className="text-slate-500 ml-auto">Evidência: Ata assinada</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-slate-300">Encaminhamento para psicólogo</span>
                      <span className="text-slate-500 ml-auto">Evidência: Relatório</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="text-center mt-8">
              <Button onClick={handleNext} size="lg" className="bg-teal-600 hover:bg-teal-700">
                Próximo: Ata de Reunião
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </div>
        );

      case 'minutes':
        return (
          <div className="py-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Ata de Reunião</h2>
              <p className="text-slate-400">Ações cumpridas e assinatura digital</p>
            </div>
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-xl p-6 text-slate-900">
                <h3 className="text-center font-bold mb-4">ATA DE REUNIÃO - COMITÊ DE SAÚDE OCUPACIONAL</h3>
                <p className="text-sm mb-4">Data: 25/02/2026 | Local: Sala de Reuniões</p>
                <div className="border-t pt-4">
                  <p className="font-semibold mb-2">Ações deliberadas:</p>
                  <ul className="list-disc pl-5 text-sm space-y-1">
                    <li>Implementação de pausas ativas nos setores de risco alto</li>
                    <li>Agendamento de sessões com psicólogo para colaboradores indicados</li>
                    <li>Treinamento de gestores sobre gestão de conflitos</li>
                    <li>Reavaliação em 90 dias</li>
                  </ul>
                </div>
                <div className="mt-6 pt-4 border-t flex justify-center">
                  <div className="text-center">
                    <div className="w-32 h-16 border-2 border-dashed border-slate-300 rounded flex items-center justify-center mb-2">
                      <span className="text-xs text-slate-400">Assinatura Digital</span>
                    </div>
                    <p className="text-xs text-slate-500">Assinado em tablet</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-center mt-8">
              <Button onClick={handleNext} size="lg" className="bg-teal-600 hover:bg-teal-700">
                Próximo: Reavaliação e Pulso
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </div>
        );

      case 'schedule':
        return (
          <div className="py-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Reavaliação e Pulso</h2>
              <p className="text-slate-400">Agendamento de acompanhamento contínuo</p>
            </div>
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-6">
                <div className="flex items-center gap-4 mb-4">
                  <Calendar className="w-10 h-10 text-teal-400" />
                  <div>
                    <h3 className="text-white font-semibold">Reavaliação Completa</h3>
                    <p className="text-teal-400">Agendada para 25/05/2026 (90 dias)</p>
                  </div>
                </div>
              </div>
              <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-6">
                <div className="flex items-center gap-4 mb-4">
                  <TrendingUp className="w-10 h-10 text-purple-400" />
                  <div>
                    <h3 className="text-white font-semibold">Pulso Mensal</h3>
                    <p className="text-purple-400">Próximo em 15/03/2026</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="text-center mt-8">
              <Button onClick={handleNext} size="lg" className="bg-teal-600 hover:bg-teal-700">
                Enviar Notificação aos Colaboradores
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </div>
        );

      case 'notification':
        return (
          <div className="py-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-white mb-2">Notificação aos Colaboradores</h2>
              <p className="text-slate-400">Enviando para setores de risco alto e médio</p>
            </div>
            
            {/* Simulação de celular */}
            <div className="flex justify-center">
              <div className="w-72 h-[500px] bg-slate-800 rounded-[40px] p-3 border-4 border-slate-700 relative">
                <div className="w-full h-full bg-white rounded-[32px] overflow-hidden">
                  {/* Barra de status */}
                  <div className="h-6 bg-slate-900 flex items-center justify-center">
                    <div className="w-20 h-4 bg-slate-800 rounded-full"></div>
                  </div>
                  
                  {/* Conteúdo da notificação */}
                  <div className={`p-4 transition-all duration-500 ${showPhoneNotification ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}`}>
                    <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 shadow-lg">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-8 h-8 bg-teal-500 rounded-lg flex items-center justify-center">
                          <Shield className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-semibold text-teal-800 text-sm">NR-1 SOCIAL</span>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        Olá! Identificamos que seu setor precisa de atenção especial. 
                        Você tem direito a <strong>2 sessões mensais</strong> com psicólogo 
                        no plano de telemedicina da empresa.
                      </p>
                      <p className="text-sm text-slate-600 mt-3">
                        Agende pelo app ou pelo WhatsApp:
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-teal-600 font-semibold">
                        <Phone className="w-4 h-4" />
                        <span>49 9 99142474</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'final':
        return (
          <div className="py-8">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-green-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Documentação Completa!</h2>
              <p className="text-slate-400">Pronta para fiscalização e advogado</p>
            </div>
            
            <div className="max-w-3xl mx-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                  { icon: FileText, title: 'Relatório', status: 'Assinado' },
                  { icon: ClipboardList, title: 'Dossiê', status: 'Assinado' },
                  { icon: Award, title: 'Ata', status: 'Assinada' },
                  { icon: FileCheck, title: 'Plano de Ação', status: 'Assinado' },
                ].map((doc, idx) => (
                  <div key={idx} className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
                    <doc.icon className="w-8 h-8 text-green-400 mx-auto mb-2" />
                    <p className="text-white font-medium text-sm">{doc.title}</p>
                    <p className="text-green-400 text-xs">{doc.status}</p>
                  </div>
                ))}
              </div>

              <div className="bg-slate-800 rounded-xl p-6 text-center">
                <Server className="w-12 h-12 text-teal-400 mx-auto mb-4" />
                <h3 className="text-white font-semibold mb-2">Armazenado no Servidor</h3>
                <p className="text-teal-400">Disponível para envio à fiscalização e advogado</p>
              </div>
            </div>

            <div className="text-center mt-8">
              <Button 
                onClick={() => navigate('/credenciais-teste')} 
                size="lg" 
                variant="outline"
                className="border-slate-700 text-white"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Voltar para Demonstrações
              </Button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigate('/credenciais-teste')}
                className="text-slate-400 hover:text-white"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-400" />
                <span className="text-white font-semibold">Demonstração - Dashboard Empresa</span>
              </div>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-full px-3 py-1">
              <span className="text-amber-400 text-sm">Modo Demonstração</span>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="bg-slate-800/50 border-b border-slate-700 overflow-x-auto">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center gap-2 min-w-max">
            {DEMO_STEPS.map((step, idx) => {
              const isActive = step.id === currentStep;
              const isPast = DEMO_STEPS.findIndex(s => s.id === currentStep) > idx;
              return (
                <div key={step.id} className="flex items-center">
                  <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs ${
                    isActive ? 'bg-teal-500 text-white' : 
                    isPast ? 'bg-green-500/20 text-green-400' : 
                    'bg-slate-700 text-slate-400'
                  }`}>
                    {isPast ? <CheckCircle2 className="w-3 h-3" /> : <step.icon className="w-3 h-3" />}
                    <span className="hidden sm:inline">{step.title}</span>
                  </div>
                  {idx < DEMO_STEPS.length - 1 && (
                    <ChevronRight className={`w-4 h-4 mx-1 ${isPast ? 'text-green-500' : 'text-slate-600'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {renderStep()}
      </main>

      {/* Tour Guide */}
      <TourGuide 
        isActive={showTour} 
        onClose={() => setShowTour(false)}
        currentDemoStep={currentStep}
      />
      
      {/* Tour Button - only show on first step */}
      {currentStep === 'campaign' && !showTour && (
        <TourButton onClick={() => setShowTour(true)} />
      )}
    </div>
  );
}

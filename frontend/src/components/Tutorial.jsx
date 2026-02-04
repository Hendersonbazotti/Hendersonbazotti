import React, { useState, useEffect } from 'react';
import { 
  X, ChevronLeft, ChevronRight, Play, Pause, HelpCircle, 
  CheckCircle2, Circle, BookOpen, Lightbulb, ArrowRight,
  Building2, Users, FileText, Shield, BarChart3, CreditCard,
  Settings, Bell, ClipboardList, Heart, Brain, Calendar
} from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent } from './ui/dialog';
import { Badge } from './ui/badge';

// Tutorial content for each dashboard type
export const TUTORIAL_CONTENT = {
  empresa: {
    title: 'Painel da Empresa (RH)',
    description: 'Aprenda a usar o painel de RH para gerenciar campanhas NR-1, colaboradores e evidências.',
    icon: Building2,
    color: 'teal',
    steps: [
      {
        title: 'Bem-vindo ao Painel da Empresa!',
        content: 'Este é seu centro de controle para conformidade NR-1 e gestão de saúde ocupacional. Aqui você gerencia campanhas de avaliação psicossocial, colaboradores e evidências para auditoria.',
        highlight: 'O painel mostra seu status de assinatura, plano ativo e módulos disponíveis.',
        icon: Building2,
      },
      {
        title: 'Campanhas NR-1',
        content: 'Crie e gerencie campanhas de avaliação psicossocial. Cada campanha gera um token único que pode ser distribuído via QR Code, WhatsApp ou link direto.',
        highlight: 'Acesse pelo menu lateral: "Avaliações NR-1" → "Campanhas"',
        tips: [
          'Defina setores e turnos antes de criar campanhas',
          'Use o QR Code para aplicação em totens/kiosk',
          'Acompanhe respostas em tempo real no dashboard'
        ],
        icon: FileText,
      },
      {
        title: 'Gestão de Colaboradores',
        content: 'Cadastre seus colaboradores para telemedicina. Você pode importar via planilha Excel ou cadastrar manualmente.',
        highlight: 'Menu: "Telemedicina" → "Colaboradores"',
        tips: [
          'Dados obrigatórios: nome, CPF, setor',
          'Use importação em massa para agilizar',
          'Finalize cadastros para ativar acesso médico'
        ],
        icon: Users,
      },
      {
        title: 'Políticas & Comunicados',
        content: 'Crie políticas internas e acompanhe o aceite de cada colaborador. Gera evidência auditável para compliance.',
        highlight: 'Menu: "Evidências RH" → "Políticas & Comunicados"',
        tips: [
          'Defina prazos para aceite',
          'Exporte relatório de aceites pendentes',
          'Use para comunicados obrigatórios'
        ],
        icon: FileText,
      },
      {
        title: 'Plano de Ação',
        content: 'Gerencie ações corretivas identificadas nas campanhas NR-1. Acompanhe prazos e evidências de conclusão.',
        highlight: 'Menu: "Evidências RH" → "Plano de Ação"',
        tips: [
          'Priorize ações de alto risco',
          'Anexe evidências ao concluir',
          'Use filtros por status e prioridade'
        ],
        icon: ClipboardList,
      },
      {
        title: 'Eventos & Presença Digital',
        content: 'Registre treinamentos, SIPATs e reuniões com lista de presença digital via QR Code.',
        highlight: 'Menu: "Evidências RH" → "Eventos & Presença"',
        tips: [
          'Gere QR Code para check-in no local',
          'Anexe ata após encerramento',
          'Exporte lista de presenças em CSV'
        ],
        icon: Calendar,
      },
      {
        title: 'Setores em Alto Risco',
        content: 'Monitore setores identificados com risco psicossocial elevado. Gerencie encaminhamentos para telepsicologia.',
        highlight: 'Menu: "Evidências RH" → "Setores Alto Risco"',
        tips: [
          'Encaminhe colaboradores para acompanhamento',
          'Acompanhe status das consultas',
          'Gere relatório mensal de telepsicologia'
        ],
        icon: Brain,
      },
      {
        title: 'Relatório de Telepsicologia',
        content: 'Visualize o relatório consolidado de atendimentos de telepsicologia por mês.',
        highlight: 'Menu: "Evidências RH" → "Relatório Telepsico"',
        tips: [
          'Veja estatísticas por setor',
          'Acompanhe evolução mensal',
          'Use para apresentar resultados à diretoria'
        ],
        icon: BarChart3,
      },
    ]
  },
  
  ouvidoria: {
    title: 'Painel da Ouvidoria',
    description: 'Gerencie denúncias do Canal de Denúncias com confidencialidade e rastreabilidade.',
    icon: Shield,
    color: 'red',
    steps: [
      {
        title: 'Canal de Denúncias',
        content: 'Você é responsável por receber e tratar denúncias anônimas ou identificadas. Todas as ações são registradas em log de auditoria.',
        highlight: 'Confidencialidade é fundamental. Nunca compartilhe informações fora do sistema.',
        icon: Shield,
      },
      {
        title: 'Lista de Denúncias',
        content: 'Veja todas as denúncias recebidas com filtros por status, urgência e categoria.',
        highlight: 'Denúncias com complementos não lidos aparecem com indicador vermelho.',
        tips: [
          'Priorize denúncias de alta urgência',
          'Use filtros para organizar sua fila',
          'Clique em uma denúncia para ver detalhes'
        ],
        icon: FileText,
      },
      {
        title: 'Tratamento de Denúncias',
        content: 'Ao selecionar uma denúncia, você pode: alterar status, enviar mensagens ao denunciante ou adicionar notas internas.',
        highlight: 'Notas internas NÃO são visíveis ao denunciante.',
        tips: [
          'Recebida → Em Análise → Em Apuração → Concluída',
          'Use notas internas para documentar investigação',
          'Responda ao denunciante para solicitar informações'
        ],
        icon: ClipboardList,
      },
      {
        title: 'Auditoria e Compliance',
        content: 'Todas as ações são registradas automaticamente: mudanças de status, mensagens enviadas, quem fez e quando.',
        highlight: 'O log de auditoria garante rastreabilidade para compliance.',
        tips: [
          'Veja o histórico completo na aba "Log de Auditoria"',
          'Registros incluem IP e data/hora',
          'Útil para auditorias internas e externas'
        ],
        icon: Shield,
      },
    ]
  },
  
  colaborador: {
    title: 'Portal do Colaborador',
    description: 'Acesse políticas pendentes, eventos e consultas de telepsicologia.',
    icon: Users,
    color: 'green',
    steps: [
      {
        title: 'Seu Portal',
        content: 'Aqui você encontra políticas que precisam do seu aceite, eventos para participar e consultas agendadas.',
        highlight: 'Verifique regularmente se há políticas pendentes de aceite.',
        icon: Users,
      },
      {
        title: 'Políticas Pendentes',
        content: 'Leia atentamente cada política e clique em "Li e Aceito" para registrar sua ciência.',
        highlight: 'O prazo para aceite está indicado em cada política.',
        tips: [
          'Leia o conteúdo completo antes de aceitar',
          'Seu aceite fica registrado com data e hora',
          'Políticas expiradas podem gerar alertas ao RH'
        ],
        icon: FileText,
      },
      {
        title: 'Consultas de Telepsicologia',
        content: 'Se você foi encaminhado para acompanhamento psicológico, suas consultas aparecem aqui.',
        highlight: 'Informações são confidenciais e apenas você e o profissional têm acesso.',
        tips: [
          'Aguarde o link de teleconsulta',
          'Acesse no horário agendado',
          'Tudo é coberto pelo plano da empresa'
        ],
        icon: Heart,
      },
    ]
  },
  
  admin: {
    title: 'Painel Administrativo',
    description: 'Visão geral da plataforma: métricas, parceiros, empresas e configurações.',
    icon: BarChart3,
    color: 'blue',
    steps: [
      {
        title: 'Dashboard Administrativo',
        content: 'Visão consolidada de toda a plataforma: representantes, contabilidades, empresas e receita.',
        highlight: 'Use os cards coloridos para monitorar status das empresas.',
        icon: BarChart3,
      },
      {
        title: 'Métricas e Rankings',
        content: 'Acompanhe performance de parceiros com rankings de representantes e contabilidades.',
        highlight: 'Rankings ajudam a identificar top performers e oportunidades.',
        tips: [
          'Representantes: total de contabilidades e receita gerada',
          'Contabilidades: total de empresas e receita estimada',
          'Use para bonificações e reconhecimento'
        ],
        icon: BarChart3,
      },
      {
        title: 'CRM e Pipeline',
        content: 'Gerencie leads desde o primeiro contato até a conversão em cliente.',
        highlight: 'Acesse pelo menu: "CRM / Pipeline"',
        tips: [
          'Kanban visual por estágio',
          'Crie tasks de follow-up',
          'Acompanhe histórico de interações'
        ],
        icon: Users,
      },
      {
        title: 'Automações',
        content: 'Configure sequências de e-mail automáticas para nutrição de leads.',
        highlight: 'Acesse pelo menu: "Automação"',
        tips: [
          'Follow-up automático em 3 e 7 dias',
          'Cupons de desconto para conversão',
          'Monitore taxa de abertura e cliques'
        ],
        icon: Bell,
      },
      {
        title: 'Self-Service',
        content: 'Acompanhe empresas que se cadastraram pelo fluxo self-service.',
        highlight: 'Acesse pelo menu: "Self-Service"',
        tips: [
          'Confirme pagamentos de setup',
          'Ative empresas após cadastro de colaboradores',
          'Baixe arquivos TXT para integração médica'
        ],
        icon: Building2,
      },
    ]
  },
  
  contabilidade: {
    title: 'Painel da Contabilidade',
    description: 'Gerencie suas indicações, comissões e materiais de vendas.',
    icon: Building2,
    color: 'purple',
    steps: [
      {
        title: 'Seu Painel de Parceiro',
        content: 'Aqui você acompanha suas indicações, comissões e tem acesso a materiais exclusivos.',
        highlight: 'Seu link de indicação gera comissão de 30% recorrente!',
        icon: Building2,
      },
      {
        title: 'Link de Indicação',
        content: 'Seu link único está no topo do painel. Cada empresa que se cadastrar por ele será vinculada a você.',
        highlight: 'Copie e compartilhe com seus clientes!',
        tips: [
          'Use em e-mails e mensagens',
          'Inclua na assinatura do e-mail',
          'O rastreamento é automático'
        ],
        icon: Users,
      },
      {
        title: 'Empresas Indicadas',
        content: 'Veja todas as empresas que você indicou com status de pagamento e comissão.',
        highlight: 'Tab "Empresas" mostra status de cada indicação.',
        tips: [
          'Verde: Ativa (gerando comissão)',
          'Amarelo: Inadimplente',
          'Vermelho: Bloqueada'
        ],
        icon: Building2,
      },
      {
        title: 'Simulador de Ganhos',
        content: 'Calcule seu potencial de comissão baseado nas empresas indicadas.',
        highlight: 'Tab "Simulador" ou botão "Simular Ganhos"',
        tips: [
          'Ajuste número de empresas',
          'Veja projeção mensal e anual',
          'Inclua telemedicina para mais ganhos'
        ],
        icon: BarChart3,
      },
      {
        title: 'Comissões e Resgate',
        content: 'Acompanhe seu saldo disponível e solicite resgates.',
        highlight: 'Tab "Comissões" mostra ledger completo.',
        tips: [
          'Cadastre dados bancários primeiro',
          'Resgate mínimo: R$ 100',
          'Prazo: até 5 dias úteis'
        ],
        icon: CreditCard,
      },
      {
        title: 'Kit do Parceiro',
        content: 'Acesse materiais de vendas: PDFs, scripts, templates e roteiros.',
        highlight: 'Tab "Kit" com materiais exclusivos.',
        tips: [
          'Scripts de WhatsApp prontos',
          'Templates de e-mail',
          'Roteiros de abordagem'
        ],
        icon: FileText,
      },
    ]
  },
  
  representante: {
    title: 'Painel do Representante',
    description: 'Gerencie sua rede de contabilidades, comissões e materiais.',
    icon: Users,
    color: 'blue',
    steps: [
      {
        title: 'Seu Painel de Representante',
        content: 'Aqui você acompanha sua rede de contabilidades e empresas, comissões e materiais.',
        highlight: 'Comissão de 20% recorrente + R$ 400 de bônus por contabilidade!',
        icon: Users,
      },
      {
        title: 'Link de Indicação',
        content: 'Compartilhe seu link com contabilidades parceiras. Elas receberão 30% e você 20%!',
        highlight: 'Modelo ganha-ganha: você e a contabilidade ganham.',
        tips: [
          'Foque em contabilidades com muitos clientes',
          'Ofereça suporte na primeira venda',
          'Acompanhe ativações'
        ],
        icon: Users,
      },
      {
        title: 'Rede de Empresas',
        content: 'Veja todas as empresas da sua rede (via contabilidades) com status e comissão.',
        highlight: 'Tab "Empresas" mostra sua carteira.',
        tips: [
          'Ownership mostra prazo de comissão',
          'Converted = comissão permanente',
          'Active = ainda no período de ownership'
        ],
        icon: Building2,
      },
      {
        title: 'Simulador e Comissões',
        content: 'Calcule ganhos e acompanhe seu ledger de comissões.',
        highlight: 'Tabs "Simulador" e "Comissões"',
        tips: [
          'Simule com base em contabilidades',
          'Acompanhe pagamentos recebidos',
          'Solicite resgate quando quiser'
        ],
        icon: CreditCard,
      },
      {
        title: 'Kit do Representante',
        content: 'Materiais exclusivos para prospecção de contabilidades e empresas.',
        highlight: 'Tab "Kit" com abordagens específicas.',
        tips: [
          'Scripts para contabilidades',
          'Abordagem para empresas diretas',
          'Estratégia 80/20'
        ],
        icon: FileText,
      },
    ]
  },
};

// Tutorial Modal Component
export function TutorialModal({ isOpen, onClose, dashboardType = 'empresa' }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const tutorial = TUTORIAL_CONTENT[dashboardType] || TUTORIAL_CONTENT.empresa;
  const steps = tutorial.steps;
  const totalSteps = steps.length;
  
  useEffect(() => {
    let interval;
    if (isPlaying && currentStep < totalSteps - 1) {
      interval = setInterval(() => {
        setCurrentStep(prev => {
          if (prev >= totalSteps - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 8000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, currentStep, totalSteps]);
  
  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep(currentStep + 1);
    }
  };
  
  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  const handleStepClick = (index) => {
    setCurrentStep(index);
    setIsPlaying(false);
  };
  
  const currentStepData = steps[currentStep];
  const StepIcon = currentStepData?.icon || HelpCircle;
  const TutorialIcon = tutorial.icon;
  
  const colorClasses = {
    teal: 'bg-teal-500 text-teal-500 border-teal-500',
    red: 'bg-red-500 text-red-500 border-red-500',
    green: 'bg-green-500 text-green-500 border-green-500',
    blue: 'bg-blue-500 text-blue-500 border-blue-500',
    purple: 'bg-purple-500 text-purple-500 border-purple-500',
  };
  
  const color = colorClasses[tutorial.color] || colorClasses.teal;
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-slate-800 border-slate-700 max-w-3xl max-h-[85vh] overflow-hidden p-0">
        {/* Header */}
        <div className={`px-6 py-4 border-b border-slate-700 bg-gradient-to-r from-slate-800 to-slate-900`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${color.split(' ')[0]}/20`}>
                <TutorialIcon className={`h-6 w-6 ${color.split(' ')[1]}`} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-slate-400" />
                  Tutorial: {tutorial.title}
                </h2>
                <p className="text-sm text-slate-400">{tutorial.description}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} className="text-slate-400 hover:text-white">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
        
        {/* Progress Steps */}
        <div className="px-6 py-3 border-b border-slate-700/50 bg-slate-900/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {steps.map((step, idx) => (
                <button
                  key={idx}
                  onClick={() => handleStepClick(idx)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
                    idx === currentStep 
                      ? `${color.split(' ')[0]} text-white` 
                      : idx < currentStep
                        ? 'bg-slate-700 text-slate-300'
                        : 'bg-slate-800 text-slate-500 hover:bg-slate-700'
                  }`}
                >
                  {idx < currentStep ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Circle className="h-3 w-3" />
                  )}
                  {idx + 1}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 ml-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsPlaying(!isPlaying)}
                className="text-slate-400 hover:text-white"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>
              <span className="text-xs text-slate-500">
                {currentStep + 1}/{totalSteps}
              </span>
            </div>
          </div>
        </div>
        
        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[50vh]">
          <div className="flex items-start gap-4 mb-6">
            <div className={`p-3 rounded-xl ${color.split(' ')[0]}/20 shrink-0`}>
              <StepIcon className={`h-8 w-8 ${color.split(' ')[1]}`} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white mb-2">
                {currentStepData.title}
              </h3>
              <p className="text-slate-300 leading-relaxed">
                {currentStepData.content}
              </p>
            </div>
          </div>
          
          {/* Highlight Box */}
          {currentStepData.highlight && (
            <div className={`p-4 rounded-xl border ${color.split(' ')[2]}/30 bg-slate-900/50 mb-6`}>
              <div className="flex items-start gap-3">
                <Lightbulb className={`h-5 w-5 ${color.split(' ')[1]} shrink-0 mt-0.5`} />
                <p className={`text-sm ${color.split(' ')[1]}`}>
                  {currentStepData.highlight}
                </p>
              </div>
            </div>
          )}
          
          {/* Tips */}
          {currentStepData.tips && currentStepData.tips.length > 0 && (
            <div className="bg-slate-900/30 rounded-xl p-4">
              <h4 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-400" />
                Dicas Importantes
              </h4>
              <ul className="space-y-2">
                {currentStepData.tips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-slate-400">
                    <ArrowRight className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        
        {/* Footer Navigation */}
        <div className="px-6 py-4 border-t border-slate-700 bg-slate-900/50 flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={currentStep === 0}
            className="border-slate-600 text-slate-300 hover:bg-slate-700"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Anterior
          </Button>
          
          <div className="flex items-center gap-1">
            {steps.map((_, idx) => (
              <div
                key={idx}
                className={`w-2 h-2 rounded-full transition-all ${
                  idx === currentStep 
                    ? color.split(' ')[0]
                    : 'bg-slate-700'
                }`}
              />
            ))}
          </div>
          
          {currentStep < totalSteps - 1 ? (
            <Button
              onClick={handleNext}
              className={`${color.split(' ')[0]} hover:opacity-90`}
            >
              Próximo
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            <Button
              onClick={onClose}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Concluir
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Tutorial Button Component
export function TutorialButton({ dashboardType = 'empresa', variant = 'default', className = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const tutorial = TUTORIAL_CONTENT[dashboardType] || TUTORIAL_CONTENT.empresa;
  const TutorialIcon = tutorial.icon;
  
  const colorClasses = {
    teal: 'bg-teal-600 hover:bg-teal-700 text-white',
    red: 'bg-red-600 hover:bg-red-700 text-white',
    green: 'bg-green-600 hover:bg-green-700 text-white',
    blue: 'bg-blue-600 hover:bg-blue-700 text-white',
    purple: 'bg-purple-600 hover:bg-purple-700 text-white',
  };
  
  const color = colorClasses[tutorial.color] || colorClasses.teal;
  
  if (variant === 'minimal') {
    return (
      <>
        <button
          onClick={() => setIsOpen(true)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all hover:bg-slate-700 text-slate-400 hover:text-white ${className}`}
          data-testid={`tutorial-btn-${dashboardType}`}
        >
          <HelpCircle className="h-4 w-4" />
          Tutorial
        </button>
        <TutorialModal isOpen={isOpen} onClose={() => setIsOpen(false)} dashboardType={dashboardType} />
      </>
    );
  }
  
  if (variant === 'icon') {
    return (
      <>
        <button
          onClick={() => setIsOpen(true)}
          className={`p-2 rounded-lg transition-all hover:bg-slate-700 text-slate-400 hover:text-white ${className}`}
          title="Abrir Tutorial"
          data-testid={`tutorial-btn-${dashboardType}`}
        >
          <HelpCircle className="h-5 w-5" />
        </button>
        <TutorialModal isOpen={isOpen} onClose={() => setIsOpen(false)} dashboardType={dashboardType} />
      </>
    );
  }
  
  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        className={`${color} ${className}`}
        data-testid={`tutorial-btn-${dashboardType}`}
      >
        <BookOpen className="h-4 w-4 mr-2" />
        Tutorial
      </Button>
      <TutorialModal isOpen={isOpen} onClose={() => setIsOpen(false)} dashboardType={dashboardType} />
    </>
  );
}

export default TutorialButton;

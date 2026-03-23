import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, HelpCircle, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Configuração dos passos do tour
const TOUR_STEPS = [
  {
    id: 'welcome',
    title: 'Bem-vindo ao Tour Guiado!',
    content: 'Vamos mostrar como funciona uma campanha completa de avaliação psicossocial NR-1. Você verá todo o fluxo, desde o envio até a geração do dossiê final.',
    position: 'center',
    highlight: null
  },
  {
    id: 'progress-bar',
    title: 'Barra de Progresso',
    content: 'Aqui você acompanha todas as etapas da campanha. São 11 passos desde a criação até a finalização com documentos assinados.',
    position: 'bottom',
    highlight: 'progress-steps'
  },
  {
    id: 'start-campaign',
    title: 'Iniciar Campanha',
    content: 'Clique em "Enviar Campanha" para disparar os questionários para todos os colaboradores via SMS ou WhatsApp.',
    position: 'bottom',
    highlight: 'start-button'
  },
  {
    id: 'sectors',
    title: 'Dados por Setor',
    content: 'Os 8 setores da empresa são monitorados separadamente. Você vê quantos responderam e o nível de risco de cada área.',
    position: 'top',
    highlight: 'sectors-info'
  },
  {
    id: 'real-time',
    title: 'Respostas em Tempo Real',
    content: 'Durante a campanha, as respostas chegam em tempo real. Você acompanha a adesão de cada setor ao vivo.',
    position: 'center',
    highlight: null
  },
  {
    id: 'risks',
    title: 'Análise de Riscos',
    content: 'O sistema classifica automaticamente os riscos: Alto (vermelho), Médio (amarelo) e Baixo (verde). Setores críticos são priorizados.',
    position: 'center',
    highlight: null
  },
  {
    id: 'documents',
    title: 'Documentação Automática',
    content: 'Relatório, Plano de Ação, Ata de Reunião e Dossiê são gerados automaticamente. Todos com assinatura digital e validade jurídica.',
    position: 'center',
    highlight: null
  },
  {
    id: 'notification',
    title: 'Notificação aos Colaboradores',
    content: 'Colaboradores de setores de risco recebem notificação sobre telemedicina com psicólogo disponível 24h.',
    position: 'center',
    highlight: null
  },
  {
    id: 'final',
    title: 'Pronto para Fiscalização!',
    content: 'Ao final, você tem um dossiê completo pronto para enviar à fiscalização ou ao advogado. Tudo armazenado no servidor com backup.',
    position: 'center',
    highlight: null
  }
];

export default function TourGuide({ isActive, onClose, currentDemoStep }) {
  const [tourStep, setTourStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isActive) {
      setIsVisible(true);
      setTourStep(0);
    }
  }, [isActive]);

  const handleNext = () => {
    if (tourStep < TOUR_STEPS.length - 1) {
      setTourStep(tourStep + 1);
    } else {
      handleClose();
    }
  };

  const handlePrev = () => {
    if (tourStep > 0) {
      setTourStep(tourStep - 1);
    }
  };

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => onClose(), 300);
  };

  if (!isActive) return null;

  const step = TOUR_STEPS[tourStep];
  const isLastStep = tourStep === TOUR_STEPS.length - 1;
  const isFirstStep = tourStep === 0;

  return (
    <>
      {/* Overlay escuro */}
      <div 
        className={`fixed inset-0 bg-black/60 z-50 transition-opacity duration-300 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
        onClick={handleClose}
      />
      
      {/* Card do Tour */}
      <div 
        className={`fixed z-50 transition-all duration-300 ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'} ${
          step.position === 'center' ? 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2' :
          step.position === 'bottom' ? 'top-32 left-1/2 -translate-x-1/2' :
          'bottom-32 left-1/2 -translate-x-1/2'
        }`}
      >
        <div className="bg-slate-800 border border-teal-500/50 rounded-2xl shadow-2xl shadow-teal-500/20 w-[420px] max-w-[90vw]">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-700">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-teal-500/20 rounded-lg flex items-center justify-center">
                <Lightbulb className="w-4 h-4 text-teal-400" />
              </div>
              <span className="text-teal-400 text-sm font-medium">Tour Guiado</span>
            </div>
            <button 
              onClick={handleClose}
              className="text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          {/* Content */}
          <div className="p-6">
            <h3 className="text-xl font-bold text-white mb-3">{step.title}</h3>
            <p className="text-slate-300 leading-relaxed">{step.content}</p>
          </div>
          
          {/* Footer */}
          <div className="flex items-center justify-between p-4 border-t border-slate-700 bg-slate-800/50 rounded-b-2xl">
            {/* Progress dots */}
            <div className="flex gap-1.5">
              {TOUR_STEPS.map((_, idx) => (
                <div 
                  key={idx}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    idx === tourStep ? 'bg-teal-400' : 
                    idx < tourStep ? 'bg-teal-400/50' : 'bg-slate-600'
                  }`}
                />
              ))}
            </div>
            
            {/* Navigation */}
            <div className="flex gap-2">
              {!isFirstStep && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handlePrev}
                  className="border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Anterior
                </Button>
              )}
              <Button 
                size="sm" 
                onClick={handleNext}
                className="bg-teal-600 hover:bg-teal-700 text-white"
              >
                {isLastStep ? 'Iniciar Demo' : 'Próximo'}
                {!isLastStep && <ChevronRight className="w-4 h-4 ml-1" />}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// Componente botão flutuante para iniciar tour
export function TourButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-24 right-6 z-40 flex items-center gap-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white px-4 py-3 rounded-full shadow-lg shadow-teal-500/30 transition-all hover:scale-105 group"
      data-testid="tour-button"
    >
      <HelpCircle className="w-5 h-5" />
      <span className="font-medium">Tour Guiado</span>
      <span className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full animate-pulse" />
    </button>
  );
}

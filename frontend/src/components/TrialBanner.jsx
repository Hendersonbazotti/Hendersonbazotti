import React from 'react';
import { AlertTriangle, Clock, CreditCard, Lock, Phone, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

const WHATSAPP_SPECIALIST = '5549999142474';
const TRIAL_DAYS = 15;
const ACTIVATION_FEE = 297.00;

// Limites do Piloto
const TRIAL_LIMITS = {
  funcionarios: 20,
  campanhas: 1,
  reavaliacoes: 1,
  pulsos: 1
};

export function TrialBanner({ daysLeft, onPayClick, limits }) {
  const isExpired = daysLeft <= 0;
  const isUrgent = daysLeft <= 3;

  const openWhatsApp = () => {
    window.open(
      `https://wa.me/${WHATSAPP_SPECIALIST}?text=Olá! Preciso de ajuda com o pagamento da taxa de ativação da minha empresa na plataforma NR-1 SOCIAL.`,
      '_blank'
    );
  };

  if (isExpired) {
    return (
      <div className="bg-red-500 text-white px-4 py-3" data-testid="trial-banner-expired">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5" />
            <div>
              <p className="font-semibold">Período de teste expirado</p>
              <p className="text-sm text-red-100">
                Seu acesso foi bloqueado. Efetue o pagamento da taxa de ativação (R$ {ACTIVATION_FEE.toFixed(2)}) para continuar usando a plataforma.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={openWhatsApp}
              variant="outline"
              size="sm"
              className="border-white text-white hover:bg-white/20"
            >
              <Phone className="w-4 h-4 mr-2" />
              Falar com Especialista
            </Button>
            <Button
              onClick={onPayClick}
              size="sm"
              className="bg-white text-red-600 hover:bg-red-50"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Pagar Ativação
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`${isUrgent ? 'bg-amber-500' : 'bg-blue-500'} text-white px-4 py-3`}
      data-testid="trial-banner"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          {isUrgent ? (
            <AlertTriangle className="w-5 h-5" />
          ) : (
            <Sparkles className="w-5 h-5" />
          )}
          <div>
            <p className="font-semibold">
              {isUrgent ? 'Atenção!' : 'Modo Piloto'} - {daysLeft} {daysLeft === 1 ? 'dia restante' : 'dias restantes'}
            </p>
            <p className={`text-sm ${isUrgent ? 'text-amber-100' : 'text-blue-100'}`}>
              {isUrgent 
                ? `Seu período de teste está acabando. Pague a taxa de ativação (R$ ${ACTIVATION_FEE.toFixed(2)}) para não perder o acesso.`
                : `Limite: ${TRIAL_LIMITS.funcionarios} funcionários, ${TRIAL_LIMITS.campanhas} campanha, ${TRIAL_LIMITS.reavaliacoes} reavaliação, ${TRIAL_LIMITS.pulsos} pulso`
              }
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={openWhatsApp}
            variant="outline"
            size="sm"
            className="border-white text-white hover:bg-white/20"
          >
            <Phone className="w-4 h-4 mr-2" />
            Dúvidas
          </Button>
          <Button
            onClick={onPayClick}
            size="sm"
            className={`${isUrgent ? 'bg-white text-amber-600 hover:bg-amber-50' : 'bg-white text-blue-600 hover:bg-blue-50'}`}
          >
            <CreditCard className="w-4 h-4 mr-2" />
            Pagar Ativação
          </Button>
        </div>
      </div>
    </div>
  );
}

export function TrialBlockOverlay({ children, isBlocked, message }) {
  if (!isBlocked) {
    return children;
  }

  return (
    <div className="relative">
      <div className="pointer-events-none opacity-50">
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
        <div className="bg-white rounded-xl p-6 shadow-2xl max-w-md text-center">
          <Lock className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            Funcionalidade Bloqueada
          </h3>
          <p className="text-slate-600 text-sm">
            {message || 'Esta funcionalidade estará disponível após o pagamento da taxa de ativação.'}
          </p>
        </div>
      </div>
    </div>
  );
}

export function TrialReadOnlyNotice() {
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6" data-testid="trial-readonly-notice">
      <div className="flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-amber-800">Modo Piloto ({TRIAL_DAYS} dias)</p>
          <p className="text-sm text-amber-700 mt-1">
            Durante o período de teste, você pode cadastrar até {TRIAL_LIMITS.funcionarios} funcionários, 
            fazer {TRIAL_LIMITS.campanhas} campanha, {TRIAL_LIMITS.reavaliacoes} reavaliação e {TRIAL_LIMITS.pulsos} pulso. 
            Para liberar o acesso completo, efetue o pagamento da taxa de ativação de R$ {ACTIVATION_FEE.toFixed(2)}.
          </p>
        </div>
      </div>
    </div>
  );
}

export function TrialLimitReached({ type, current, max, onUpgrade }) {
  const messages = {
    funcionarios: `Você atingiu o limite de ${max} funcionários no modo piloto.`,
    campanhas: `Você atingiu o limite de ${max} campanha(s) no modo piloto.`,
    reavaliacoes: `Você atingiu o limite de ${max} reavaliação(ões) no modo piloto.`,
    pulsos: `Você atingiu o limite de ${max} pulso(s) no modo piloto.`
  };

  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4" data-testid="trial-limit-notice">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="font-medium text-red-800">Limite do Piloto Atingido</p>
          <p className="text-sm text-red-700 mt-1">
            {messages[type] || 'Você atingiu um limite do modo piloto.'} 
            Para continuar, pague a taxa de ativação.
          </p>
          {onUpgrade && (
            <Button
              onClick={onUpgrade}
              size="sm"
              className="mt-3 bg-red-600 hover:bg-red-700 text-white"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Pagar Ativação (R$ {ACTIVATION_FEE.toFixed(2)})
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default TrialBanner;

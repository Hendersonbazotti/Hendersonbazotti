import React from 'react';
import { AlertTriangle, Clock, CreditCard, Lock, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';

const WHATSAPP_SPECIALIST = '5549999142474';

export function TrialBanner({ daysLeft, onPayClick }) {
  const isExpired = daysLeft <= 0;
  const isUrgent = daysLeft <= 2;

  const openWhatsApp = () => {
    window.open(
      `https://wa.me/${WHATSAPP_SPECIALIST}?text=Olá! Preciso de ajuda com o pagamento do setup da minha empresa na plataforma NR-1 SOCIAL.`,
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
                Seu acesso foi limitado. Efetue o pagamento do setup para continuar usando a plataforma.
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
              Pagar Agora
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
            <Clock className="w-5 h-5" />
          )}
          <div>
            <p className="font-semibold">
              {isUrgent ? 'Atenção!' : 'Período de Teste'} - {daysLeft} {daysLeft === 1 ? 'dia restante' : 'dias restantes'}
            </p>
            <p className={`text-sm ${isUrgent ? 'text-amber-100' : 'text-blue-100'}`}>
              {isUrgent 
                ? 'Seu período de teste está acabando. Efetue o pagamento para não perder o acesso.'
                : 'Você está em modo de visualização. Cadastros serão liberados após o pagamento do setup.'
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
            Pagar Setup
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
            {message || 'Esta funcionalidade estará disponível após o pagamento do setup.'}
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
        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-amber-800">Modo de Visualização</p>
          <p className="text-sm text-amber-700 mt-1">
            Durante o período de teste, você pode visualizar todas as funcionalidades da plataforma, 
            mas não pode cadastrar ou editar informações. Para liberar o acesso completo, 
            efetue o pagamento da taxa de setup.
          </p>
        </div>
      </div>
    </div>
  );
}

export default TrialBanner;

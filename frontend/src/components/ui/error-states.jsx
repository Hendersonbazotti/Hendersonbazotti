import React from 'react';
import { WifiOff, RefreshCw, AlertTriangle, ServerCrash } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Componente para exibir quando há erro de conexão
export function ConnectionError({ onRetry, type = 'network' }) {
  const configs = {
    network: {
      icon: WifiOff,
      title: 'Sem conexão',
      description: 'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.',
      color: 'text-amber-500'
    },
    server: {
      icon: ServerCrash,
      title: 'Servidor indisponível',
      description: 'O servidor está temporariamente indisponível. Tente novamente em alguns segundos.',
      color: 'text-red-500'
    },
    timeout: {
      icon: AlertTriangle,
      title: 'Tempo esgotado',
      description: 'A requisição demorou muito. Sua conexão pode estar lenta.',
      color: 'text-orange-500'
    }
  };

  const config = configs[type] || configs.network;
  const Icon = config.icon;

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className={`w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4`}>
        <Icon className={`w-8 h-8 ${config.color}`} />
      </div>
      <h3 className="text-lg font-medium text-slate-900 mb-2">{config.title}</h3>
      <p className="text-sm text-slate-500 max-w-xs mb-6">{config.description}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Tentar novamente
        </Button>
      )}
    </div>
  );
}

// Componente para exibir lista vazia
export function EmptyState({ icon: Icon, title, description, action, actionLabel }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      {Icon && (
        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
          <Icon className="w-8 h-8 text-slate-300" />
        </div>
      )}
      <h3 className="text-lg font-medium text-slate-900 mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-slate-500 max-w-xs mb-6">{description}</p>
      )}
      {action && actionLabel && (
        <Button onClick={action} className="gap-2">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

// Hook para gerenciar estado de erro
export function useErrorState() {
  const [error, setError] = React.useState(null);

  const handleError = (err) => {
    if (err.code === 'ERR_NETWORK' || err.message === 'Network Error') {
      setError('network');
    } else if (err.code === 'ECONNABORTED') {
      setError('timeout');
    } else if (err.response?.status >= 500) {
      setError('server');
    } else {
      setError(null);
    }
  };

  const clearError = () => setError(null);

  return { error, handleError, clearError };
}

export default ConnectionError;

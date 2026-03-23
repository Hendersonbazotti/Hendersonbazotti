import React from 'react';
import { WifiOff, RefreshCw, AlertTriangle, Clock, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Componente de erro de conexão - exibido quando o backend está indisponível
 * 
 * Cenários:
 * - Backend "dormindo" no ambiente de preview (ambiente de desenvolvimento)
 * - Erro de rede temporário
 * - Timeout de conexão
 * 
 * Este componente substitui páginas em branco e fornece feedback claro ao usuário
 */
export default function ErroConexao({ 
  onRetry, 
  isRetrying = false,
  showHomeButton = true,
  variant = 'page' // 'page' | 'card' | 'inline'
}) {
  
  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      // Fallback: recarregar a página
      window.location.reload();
    }
  };

  const handleGoHome = () => {
    window.location.href = '/portal-colaborador';
  };

  // Variante inline (para dentro de cards)
  if (variant === 'inline') {
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4 text-center" data-testid="erro-conexao-inline">
        <WifiOff className="w-10 h-10 text-slate-400 mb-3" />
        <p className="text-slate-600 text-sm mb-3">
          Não foi possível carregar os dados
        </p>
        <Button 
          variant="outline" 
          size="sm"
          onClick={handleRetry}
          disabled={isRetrying}
        >
          {isRetrying ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Tentando...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar novamente
            </>
          )}
        </Button>
      </div>
    );
  }

  // Variante card (para substituir cards específicos)
  if (variant === 'card') {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 text-center" data-testid="erro-conexao-card">
        <div className="w-12 h-12 mx-auto mb-4 bg-amber-100 rounded-full flex items-center justify-center">
          <WifiOff className="w-6 h-6 text-amber-600" />
        </div>
        <h3 className="font-medium text-slate-800 mb-2">Conexão indisponível</h3>
        <p className="text-sm text-slate-600 mb-4">
          O servidor está temporariamente inacessível.
          <br />Aguarde alguns segundos e tente novamente.
        </p>
        <Button 
          variant="outline"
          onClick={handleRetry}
          disabled={isRetrying}
        >
          {isRetrying ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Reconectando...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar novamente
            </>
          )}
        </Button>
      </div>
    );
  }

  // Variante page (tela cheia)
  return (
    <div 
      className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4"
      data-testid="erro-conexao-page"
    >
      <div className="max-w-md w-full text-center">
        {/* Ícone animado */}
        <div className="relative mb-6">
          <div className="w-24 h-24 mx-auto bg-amber-100 rounded-full flex items-center justify-center animate-pulse">
            <WifiOff className="w-12 h-12 text-amber-600" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
        </div>

        {/* Título e mensagem */}
        <h1 className="text-2xl font-bold text-slate-800 mb-3">
          Servidor Indisponível
        </h1>
        <p className="text-slate-600 mb-6 leading-relaxed">
          O servidor está temporariamente fora do ar. 
          Isso pode acontecer em ambientes de teste quando o sistema está em repouso.
        </p>

        {/* Dica */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-left">
          <div className="flex gap-3">
            <Clock className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-blue-800 mb-1">
                O que fazer?
              </p>
              <p className="text-sm text-blue-700">
                Aguarde alguns segundos e clique em "Tentar novamente". 
                O servidor geralmente retorna em até 30 segundos.
              </p>
            </div>
          </div>
        </div>

        {/* Botões de ação */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button 
            size="lg"
            onClick={handleRetry}
            disabled={isRetrying}
            className="bg-teal-600 hover:bg-teal-700"
          >
            {isRetrying ? (
              <>
                <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                Reconectando...
              </>
            ) : (
              <>
                <RefreshCw className="w-5 h-5 mr-2" />
                Tentar novamente
              </>
            )}
          </Button>
          
          {showHomeButton && (
            <Button 
              size="lg"
              variant="outline"
              onClick={handleGoHome}
            >
              <Home className="w-5 h-5 mr-2" />
              Voltar ao início
            </Button>
          )}
        </div>

        {/* Rodapé informativo */}
        <p className="text-xs text-slate-400 mt-8">
          Se o problema persistir, entre em contato com o suporte.
        </p>
      </div>
    </div>
  );
}

/**
 * Hook para usar em componentes que fazem chamadas de API
 * Retorna true se o erro é de conexão (deve mostrar ErroConexao)
 */
export function isConnectionError(error) {
  if (!error) return false;
  
  // Erro de rede (servidor indisponível)
  if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
    return true;
  }
  
  // Timeout
  if (error.code === 'ECONNABORTED') {
    return true;
  }
  
  // Erros de servidor (5xx)
  if (error.response?.status >= 500) {
    return true;
  }
  
  return false;
}

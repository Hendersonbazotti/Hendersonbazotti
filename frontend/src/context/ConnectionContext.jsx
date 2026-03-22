import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import axios from 'axios';

/**
 * Context para gerenciar estado de conexão global
 * 
 * Funcionalidades:
 * - Detectar erros de conexão automaticamente via interceptor do Axios
 * - Fornecer estado global de conexão para toda a aplicação
 * - Permitir retry manual com feedback
 * - Auto-recuperar quando a conexão é restabelecida
 */

const ConnectionContext = createContext(null);

const API = process.env.REACT_APP_BACKEND_URL;

export function ConnectionProvider({ children }) {
  // Estado de conexão
  const [connectionError, setConnectionError] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [errorCount, setErrorCount] = useState(0);

  // Função para verificar se o backend está disponível
  const checkConnection = useCallback(async () => {
    try {
      // Tenta fazer uma requisição simples ao health check
      await axios.get(`${API}/api/health`, { timeout: 10000 });
      return true;
    } catch (error) {
      return false;
    }
  }, []);

  // Função para tentar reconectar
  const retry = useCallback(async () => {
    setIsRetrying(true);
    
    // Aguardar um pouco antes de tentar
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const isOnline = await checkConnection();
    
    if (isOnline) {
      setConnectionError(false);
      setErrorCount(0);
      // Recarregar a página para limpar estados inconsistentes
      window.location.reload();
    } else {
      setErrorCount(prev => prev + 1);
    }
    
    setIsRetrying(false);
    return isOnline;
  }, [checkConnection]);

  // Função para marcar erro de conexão
  const setError = useCallback(() => {
    setConnectionError(true);
    setErrorCount(prev => prev + 1);
  }, []);

  // Função para limpar erro
  const clearError = useCallback(() => {
    setConnectionError(false);
    setErrorCount(0);
  }, []);

  // Configurar interceptor do Axios para detectar erros de conexão
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => {
        // Se recebeu resposta com sucesso, conexão está OK
        if (connectionError) {
          setConnectionError(false);
          setErrorCount(0);
        }
        return response;
      },
      (error) => {
        // Detectar erros de conexão
        const isConnectionError = 
          error.code === 'ERR_NETWORK' || 
          error.message === 'Network Error' ||
          error.code === 'ECONNABORTED' ||
          (!error.response && error.request);

        if (isConnectionError) {
          console.warn('[Connection] Erro de conexão detectado:', error.message);
          // Só marca como erro global se não for uma chamada isolada que já trata o erro
          if (!error.config?.skipConnectionError) {
            setConnectionError(true);
            setErrorCount(prev => prev + 1);
          }
        }

        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, [connectionError]);

  // Auto-retry após erros (com backoff)
  useEffect(() => {
    if (!connectionError || isRetrying) return;

    // Não fazer auto-retry se já tentou muitas vezes
    if (errorCount > 3) return;

    const backoffTime = Math.min(5000 * Math.pow(2, errorCount - 1), 30000);
    
    const timer = setTimeout(async () => {
      const isOnline = await checkConnection();
      if (isOnline) {
        setConnectionError(false);
        setErrorCount(0);
      }
    }, backoffTime);

    return () => clearTimeout(timer);
  }, [connectionError, errorCount, isRetrying, checkConnection]);

  return (
    <ConnectionContext.Provider value={{
      connectionError,
      isRetrying,
      errorCount,
      retry,
      setError,
      clearError,
      checkConnection
    }}>
      {children}
    </ConnectionContext.Provider>
  );
}

export function useConnection() {
  const context = useContext(ConnectionContext);
  if (!context) {
    throw new Error('useConnection must be used within ConnectionProvider');
  }
  return context;
}

// HOC para adicionar tratamento de erro de conexão a componentes
export function withConnectionError(Component) {
  return function WrappedComponent(props) {
    const { connectionError } = useConnection();
    
    if (connectionError) {
      // Importar dinamicamente para evitar circular dependency
      const ErroConexao = require('@/components/ErroConexao').default;
      return <ErroConexao />;
    }
    
    return <Component {...props} />;
  };
}

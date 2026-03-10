import axios from 'axios';
import { toast } from 'sonner';

// Configuração do axios com interceptors para tratamento de erros

const api = axios.create({
  baseURL: process.env.REACT_APP_BACKEND_URL,
  timeout: 30000, // 30 segundos
});

// Interceptor de resposta para tratar erros globalmente
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Erro de rede (backend indisponível)
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      toast.error('Servidor temporariamente indisponível. Tente novamente em alguns segundos.', {
        duration: 5000,
        id: 'network-error' // Evita toasts duplicados
      });
    }
    // Timeout
    else if (error.code === 'ECONNABORTED') {
      toast.error('A requisição demorou muito. Verifique sua conexão.', {
        duration: 5000,
        id: 'timeout-error'
      });
    }
    // Erro 500 (erro interno do servidor)
    else if (error.response?.status >= 500) {
      toast.error('Erro interno do servidor. Nossa equipe foi notificada.', {
        duration: 5000,
        id: 'server-error'
      });
    }
    // Erro 401 (não autorizado)
    else if (error.response?.status === 401) {
      toast.error('Sessão expirada. Faça login novamente.', {
        duration: 5000,
        id: 'auth-error'
      });
      // Pode adicionar redirecionamento para login aqui
    }
    // Erro 403 (proibido)
    else if (error.response?.status === 403) {
      toast.error('Você não tem permissão para esta ação.', {
        duration: 5000,
        id: 'forbidden-error'
      });
    }
    
    return Promise.reject(error);
  }
);

// Interceptor de requisição (opcional - para adicionar headers)
api.interceptors.request.use(
  (config) => {
    // Adicionar token se existir
    const token = localStorage.getItem('portal_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;

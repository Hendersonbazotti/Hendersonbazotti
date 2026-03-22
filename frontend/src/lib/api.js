import axios from 'axios';
import { toast } from 'sonner';

// Configuração do axios com interceptors para tratamento de erros

const api = axios.create({
  baseURL: process.env.REACT_APP_BACKEND_URL,
  timeout: 30000, // 30 segundos
});

// Flag para modo demo - será setada pelo AuthContext
let isDemoMode = false;

// Função para setar o modo demo
export const setDemoMode = (isDemo) => {
  isDemoMode = isDemo;
};

// Métodos HTTP que modificam dados
const WRITE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

// Rotas permitidas mesmo em modo demo (ex: login, leads)
const DEMO_ALLOWED_ROUTES = [
  '/api/auth/login',
  '/api/auth/me',
  '/api/demo/leads',
  '/api/demo/',
];

// Verificar se a rota é permitida em modo demo
const isRouteAllowedInDemo = (url) => {
  return DEMO_ALLOWED_ROUTES.some(route => url.includes(route));
};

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

// Interceptor de requisição
api.interceptors.request.use(
  (config) => {
    // Adicionar token se existir
    const token = localStorage.getItem('portal_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Bloquear requisições de escrita em modo demo
    if (isDemoMode && WRITE_METHODS.includes(config.method?.toUpperCase())) {
      const url = config.url || '';
      
      // Verificar se a rota é permitida em modo demo
      if (!isRouteAllowedInDemo(url)) {
        toast.info('Ação não disponível no modo demonstração', {
          description: 'Este é um ambiente apenas para visualização. Entre em contato para acesso completo.',
          duration: 4000,
          id: 'demo-blocked'
        });
        
        // Rejeitar a requisição
        return Promise.reject(new Error('DEMO_MODE_BLOCKED'));
      }
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;

/**
 * Axios Global Configuration
 * Configura interceptors globais para o axios
 * Inclui bloqueio de ações em modo demo
 */

import axios from 'axios';
import { toast } from 'sonner';

// Flag para modo demo - será setada externamente
let isDemoMode = false;

// Métodos HTTP que modificam dados
const WRITE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

// Rotas permitidas mesmo em modo demo
const DEMO_ALLOWED_ROUTES = [
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/me',
  '/api/demo/leads',
  '/api/demo/',
];

// Verificar se a rota é permitida em modo demo
const isRouteAllowedInDemo = (url) => {
  if (!url) return false;
  return DEMO_ALLOWED_ROUTES.some(route => url.includes(route));
};

// Função para setar o modo demo
export const setDemoMode = (isDemo) => {
  isDemoMode = isDemo;
  console.log('[AXIOS] Demo mode set to:', isDemo);
};

// Função para verificar se está em modo demo
export const isDemoModeActive = () => isDemoMode;

// Interceptor de requisição para bloquear ações em modo demo
const demoRequestInterceptor = axios.interceptors.request.use(
  (config) => {
    // Verificar se é uma requisição de escrita em modo demo
    if (isDemoMode && WRITE_METHODS.includes(config.method?.toUpperCase())) {
      const url = config.url || '';
      
      // Verificar se a rota é permitida em modo demo
      if (!isRouteAllowedInDemo(url)) {
        console.log('[AXIOS] Blocked demo request:', config.method, url);
        
        toast.info('Ação não disponível no modo demonstração', {
          description: 'Este é um ambiente apenas para visualização. Entre em contato para acesso completo.',
          duration: 4000,
          id: 'demo-blocked'
        });
        
        // Rejeitar a requisição criando um erro customizado
        const error = new Error('DEMO_MODE_BLOCKED');
        error.config = config;
        error.isAxiosError = true;
        error.response = {
          status: 403,
          statusText: 'Demo Mode',
          data: { detail: 'Ação bloqueada no modo demonstração' }
        };
        
        return Promise.reject(error);
      }
    }
    
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor de resposta para tratar erros do modo demo
const demoResponseInterceptor = axios.interceptors.response.use(
  (response) => response,
  (error) => {
    // Se for erro de demo mode, não propagar como erro de rede
    if (error.message === 'DEMO_MODE_BLOCKED') {
      return Promise.reject(error);
    }
    return Promise.reject(error);
  }
);

// Exportar funções para remover interceptors se necessário
export const removeInterceptors = () => {
  axios.interceptors.request.eject(demoRequestInterceptor);
  axios.interceptors.response.eject(demoResponseInterceptor);
};

// Log de inicialização
console.log('[AXIOS] Demo mode interceptors configured');

export default { setDemoMode, isDemoModeActive, removeInterceptors };

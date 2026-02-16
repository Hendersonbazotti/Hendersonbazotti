/**
 * ApiErrorHandler - EPIC B
 * Utilitário para tratamento padronizado de erros de API
 * 
 * Categorias:
 * (A) ERRO DE VALIDAÇÃO (422) - Campos faltando/CPF inválido - mostra no formulário
 * (B) ERRO DE NEGÓCIO (400/409) - CPF duplicado, regra de negócio - mostra toast/alerta
 * (C) ERRO DE SISTEMA (500/timeout) - Mostra tela de erro com retry
 */

import { toast } from 'sonner';

/**
 * Extrai mensagens de erro de uma resposta de API
 */
export const extractErrorMessages = (error) => {
  const response = error?.response;
  const status = response?.status;
  const data = response?.data;

  // Erro de validação (422) - FastAPI retorna array de erros
  if (status === 422 && data?.detail) {
    if (Array.isArray(data.detail)) {
      return {
        type: 'validation',
        fields: data.detail.map(err => ({
          field: err.loc?.slice(-1)[0] || 'campo',
          message: err.msg || 'Campo inválido'
        })),
        summary: 'Por favor, corrija os campos destacados'
      };
    }
  }

  // Erro de negócio (400/409) - CPF duplicado, etc
  if (status === 400 || status === 409) {
    return {
      type: 'business',
      message: data?.detail || data?.message || 'Erro na operação',
      code: data?.code
    };
  }

  // Erro de autenticação (401)
  if (status === 401) {
    return {
      type: 'auth',
      message: 'Sessão expirada. Faça login novamente.',
      shouldRedirect: true
    };
  }

  // Erro de permissão (403)
  if (status === 403) {
    return {
      type: 'permission',
      message: data?.detail || 'Você não tem permissão para esta ação'
    };
  }

  // Erro de não encontrado (404)
  if (status === 404) {
    return {
      type: 'notfound',
      message: data?.detail || 'Recurso não encontrado'
    };
  }

  // Erro de sistema (500+) ou timeout
  if (status >= 500 || error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
    return {
      type: 'system',
      message: 'Erro no servidor. Tente novamente em alguns instantes.',
      errorId: `SYS-${Date.now()}`,
      canRetry: true
    };
  }

  // Network error
  if (error.code === 'ERR_NETWORK' || !response) {
    return {
      type: 'network',
      message: 'Erro de conexão. Verifique sua internet.',
      canRetry: true
    };
  }

  // Erro desconhecido
  return {
    type: 'unknown',
    message: data?.detail || error.message || 'Erro desconhecido',
    errorId: `UNK-${Date.now()}`
  };
};

/**
 * Mostra erro de forma padronizada usando toast
 */
export const showApiError = (error, options = {}) => {
  const errorInfo = extractErrorMessages(error);
  
  switch (errorInfo.type) {
    case 'validation':
      // Para erros de validação, retornar os erros para o formulário tratar
      if (options.onValidationError) {
        options.onValidationError(errorInfo.fields);
      } else {
        // Fallback: mostrar toast com resumo
        toast.error(errorInfo.summary, {
          description: errorInfo.fields.map(f => `${f.field}: ${f.message}`).join(', ')
        });
      }
      break;
      
    case 'business':
      toast.error(errorInfo.message);
      break;
      
    case 'auth':
      toast.error(errorInfo.message);
      if (errorInfo.shouldRedirect && options.onAuthError) {
        options.onAuthError();
      }
      break;
      
    case 'permission':
      toast.error(errorInfo.message);
      break;
      
    case 'notfound':
      toast.error(errorInfo.message);
      break;
      
    case 'system':
    case 'network':
      if (options.onSystemError) {
        options.onSystemError(errorInfo);
      } else {
        toast.error(errorInfo.message, {
          action: errorInfo.canRetry && options.onRetry ? {
            label: 'Tentar novamente',
            onClick: options.onRetry
          } : undefined
        });
      }
      break;
      
    default:
      toast.error(errorInfo.message);
  }
  
  return errorInfo;
};

/**
 * HOC para adicionar tratamento de erro a funções async
 */
export const withErrorHandling = (asyncFn, options = {}) => {
  return async (...args) => {
    try {
      return await asyncFn(...args);
    } catch (error) {
      const errorInfo = showApiError(error, options);
      if (options.rethrow) {
        throw error;
      }
      return { error: true, errorInfo };
    }
  };
};

/**
 * Validação de CPF
 */
export const validateCPF = (cpf) => {
  if (!cpf) return { valid: false, message: 'CPF é obrigatório' };
  
  // Remove caracteres não numéricos
  const cleanCPF = cpf.replace(/\D/g, '');
  
  // Verifica tamanho
  if (cleanCPF.length !== 11) {
    return { valid: false, message: 'CPF deve ter 11 dígitos' };
  }
  
  // Verifica se todos os dígitos são iguais
  if (/^(\d)\1+$/.test(cleanCPF)) {
    return { valid: false, message: 'CPF inválido' };
  }
  
  // Validação dos dígitos verificadores
  let sum = 0;
  let remainder;
  
  for (let i = 1; i <= 9; i++) {
    sum += parseInt(cleanCPF.substring(i - 1, i)) * (11 - i);
  }
  
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cleanCPF.substring(9, 10))) {
    return { valid: false, message: 'CPF inválido' };
  }
  
  sum = 0;
  for (let i = 1; i <= 10; i++) {
    sum += parseInt(cleanCPF.substring(i - 1, i)) * (12 - i);
  }
  
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== parseInt(cleanCPF.substring(10, 11))) {
    return { valid: false, message: 'CPF inválido' };
  }
  
  return { valid: true, formatted: cleanCPF.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') };
};

/**
 * Formata CPF para exibição
 */
export const formatCPF = (cpf) => {
  if (!cpf) return '';
  const clean = cpf.replace(/\D/g, '');
  return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
};

export default {
  extractErrorMessages,
  showApiError,
  withErrorHandling,
  validateCPF,
  formatCPF
};

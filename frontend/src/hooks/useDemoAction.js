/**
 * useDemoAction Hook
 * Hook para facilitar o bloqueio de ações no modo demo
 * Retorna uma função wrapper que verifica o modo demo antes de executar
 */

import { useCallback } from 'react';
import { useDemoMode } from '@/context/DemoModeContext';
import { toast } from 'sonner';

/**
 * Hook para criar ações protegidas no modo demo
 * @returns {Object} Objeto com funções utilitárias para modo demo
 */
export function useDemoAction() {
  const { isDemo, showBlockedFeedback } = useDemoMode();

  /**
   * Wrapper para ações - executa apenas se não estiver em modo demo
   * @param {Function} action - Ação a ser executada
   * @param {string} actionName - Nome da ação para feedback
   * @returns {Function} Função wrapper
   */
  const wrapAction = useCallback((action, actionName = 'Esta ação') => {
    return (...args) => {
      if (isDemo) {
        showBlockedFeedback(actionName);
        return false;
      }
      return action(...args);
    };
  }, [isDemo, showBlockedFeedback]);

  /**
   * Verifica se deve bloquear a ação e mostra feedback
   * @param {string} actionName - Nome da ação
   * @returns {boolean} true se bloqueado, false se permitido
   */
  const blockAction = useCallback((actionName = 'Esta ação') => {
    if (isDemo) {
      showBlockedFeedback(actionName);
      return true;
    }
    return false;
  }, [isDemo, showBlockedFeedback]);

  /**
   * Mostra toast de bloqueio simples (sem modal)
   * @param {string} actionName - Nome da ação
   */
  const showBlockToast = useCallback((actionName = 'Esta ação') => {
    if (isDemo) {
      toast.info(`${actionName} não disponível no modo demonstração`, {
        description: 'Este é um ambiente apenas para visualização',
        duration: 3000
      });
      return true;
    }
    return false;
  }, [isDemo]);

  return {
    isDemo,
    wrapAction,
    blockAction,
    showBlockToast
  };
}

export default useDemoAction;

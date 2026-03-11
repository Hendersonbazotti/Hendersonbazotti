/**
 * Demo Mode Context
 * Gerencia o estado de demonstração da aplicação
 * Permite navegação livre mas bloqueia todas as ações de modificação
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useAuth } from './AuthContext';

const DemoModeContext = createContext();

// Lista de ações bloqueadas no modo demo
const BLOCKED_ACTIONS = [
  'create', 'edit', 'update', 'delete', 'remove',
  'upload', 'download', 'export', 'import',
  'approve', 'reject', 'sign', 'publish',
  'send', 'dispatch', 'submit',
  'activate', 'deactivate', 'block', 'unblock',
  'save', 'configure', 'change'
];

export function DemoModeProvider({ children }) {
  const { user } = useAuth();
  
  // Verificar se está em modo demo
  const isDemo = user?.is_demo === true;
  
  // Estado para o card de captação
  const [showCaptureCard, setShowCaptureCard] = useState(false);
  const [captureCardClosed, setCaptureCardClosed] = useState(false);
  const [lastCardTime, setLastCardTime] = useState(0);
  
  // Estado para modal de bloqueio
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockedActionMessage, setBlockedActionMessage] = useState('');
  
  // Configurações do card de captação
  const INITIAL_DELAY = 30000; // 30 segundos para primeira aparição
  const REAPPEAR_DELAY = 300000; // 5 minutos entre aparições
  
  // Lógica do card de captação
  useEffect(() => {
    if (!isDemo) return;
    
    // Timer para primeira aparição
    const initialTimer = setTimeout(() => {
      if (!captureCardClosed) {
        setShowCaptureCard(true);
        setLastCardTime(Date.now());
      }
    }, INITIAL_DELAY);
    
    return () => clearTimeout(initialTimer);
  }, [isDemo, captureCardClosed]);
  
  // Reaparição do card após fechar
  useEffect(() => {
    if (!isDemo || !captureCardClosed) return;
    
    const reappearTimer = setTimeout(() => {
      setCaptureCardClosed(false);
      setShowCaptureCard(true);
      setLastCardTime(Date.now());
    }, REAPPEAR_DELAY);
    
    return () => clearTimeout(reappearTimer);
  }, [isDemo, captureCardClosed]);
  
  // Função para fechar o card de captação
  const closeCaptureCard = useCallback(() => {
    setShowCaptureCard(false);
    setCaptureCardClosed(true);
  }, []);
  
  // Função para verificar se uma ação está bloqueada
  const isActionBlocked = useCallback((action) => {
    if (!isDemo) return false;
    return BLOCKED_ACTIONS.some(blocked => 
      action.toLowerCase().includes(blocked.toLowerCase())
    );
  }, [isDemo]);
  
  // Função para mostrar feedback de bloqueio
  const showBlockedFeedback = useCallback((action = 'Esta ação') => {
    if (!isDemo) return false;
    
    setBlockedActionMessage(`${action} não está disponível no modo demonstração. Este é um ambiente apenas para visualização.`);
    setShowBlockModal(true);
    return true;
  }, [isDemo]);
  
  // Função para tentar executar ação (retorna false se bloqueada)
  const tryAction = useCallback((action, actionName) => {
    if (!isDemo) {
      // Não está em modo demo, executar normalmente
      if (typeof action === 'function') {
        action();
      }
      return true;
    }
    
    // Modo demo - bloquear e mostrar feedback
    showBlockedFeedback(actionName);
    return false;
  }, [isDemo, showBlockedFeedback]);
  
  // Fechar modal de bloqueio
  const closeBlockModal = useCallback(() => {
    setShowBlockModal(false);
    setBlockedActionMessage('');
  }, []);
  
  return (
    <DemoModeContext.Provider value={{
      isDemo,
      showCaptureCard,
      closeCaptureCard,
      showBlockModal,
      blockedActionMessage,
      closeBlockModal,
      isActionBlocked,
      showBlockedFeedback,
      tryAction
    }}>
      {children}
    </DemoModeContext.Provider>
  );
}

export function useDemoMode() {
  const context = useContext(DemoModeContext);
  if (!context) {
    // Retornar valores padrão se não estiver dentro do provider
    return {
      isDemo: false,
      showCaptureCard: false,
      closeCaptureCard: () => {},
      showBlockModal: false,
      blockedActionMessage: '',
      closeBlockModal: () => {},
      isActionBlocked: () => false,
      showBlockedFeedback: () => false,
      tryAction: (action) => { if (typeof action === 'function') action(); return true; }
    };
  }
  return context;
}

export default DemoModeContext;

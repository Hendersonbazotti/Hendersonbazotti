/**
 * Demo Mode Wrapper
 * Componente que envolve a aplicação quando em modo demo
 * Adiciona card de captação, barra informativa e modais de bloqueio
 */

import React from 'react';
import { useDemoMode } from '@/context/DemoModeContext';
import DemoCaptureCard from './DemoCaptureCard';
import DemoBlockModal from './DemoBlockModal';
import DemoInfoBar from './DemoInfoBar';

export default function DemoModeWrapper({ children }) {
  const {
    isDemo,
    showCaptureCard,
    closeCaptureCard,
    showBlockModal,
    blockedActionMessage,
    closeBlockModal
  } = useDemoMode();

  // Se não estiver em modo demo, apenas renderiza os children
  if (!isDemo) {
    return <>{children}</>;
  }

  return (
    <>
      {children}
      
      {/* Card de Captação Flutuante */}
      {showCaptureCard && (
        <DemoCaptureCard onClose={closeCaptureCard} />
      )}
      
      {/* Modal de Ação Bloqueada */}
      <DemoBlockModal 
        isOpen={showBlockModal}
        onClose={closeBlockModal}
        message={blockedActionMessage}
      />
      
      {/* Barra Informativa Inferior */}
      <DemoInfoBar />
    </>
  );
}

/**
 * DemoButton
 * Botão que bloqueia ações no modo demo
 * Substitui o Button padrão quando ações precisam ser bloqueadas
 */

import React from 'react';
import { Button } from '@/components/ui/button';
import { useDemoMode } from '@/context/DemoModeContext';
import { Lock } from 'lucide-react';

/**
 * Botão com proteção de modo demo
 * @param {Object} props - Props do Button padrão + actionName
 * @param {string} props.actionName - Nome da ação para feedback (ex: "Adicionar colaborador")
 * @param {boolean} props.blockInDemo - Se true, bloqueia no modo demo (default: true)
 */
export default function DemoButton({ 
  children, 
  onClick, 
  actionName = 'Esta ação',
  blockInDemo = true,
  ...props 
}) {
  const { isDemo, showBlockedFeedback } = useDemoMode();

  const handleClick = (e) => {
    if (isDemo && blockInDemo) {
      e.preventDefault();
      e.stopPropagation();
      showBlockedFeedback(actionName);
      return;
    }
    
    if (onClick) {
      onClick(e);
    }
  };

  // Em modo demo, mostrar indicador visual sutil
  const buttonContent = isDemo && blockInDemo ? (
    <span className="flex items-center gap-2">
      {children}
      <Lock className="h-3 w-3 opacity-50" />
    </span>
  ) : children;

  return (
    <Button 
      {...props} 
      onClick={handleClick}
      title={isDemo && blockInDemo ? `${actionName} (modo demonstração)` : undefined}
    >
      {buttonContent}
    </Button>
  );
}

/**
 * Demo Badge
 * Badge visual que aparece no topo indicando modo demonstração
 */

import React from 'react';
import { Eye, Phone } from 'lucide-react';
import { useDemoMode } from '@/context/DemoModeContext';
import { Button } from '@/components/ui/button';

export default function DemoBadge() {
  const { isDemo } = useDemoMode();

  if (!isDemo) return null;

  const handleContact = () => {
    window.open('https://wa.me/5511999999999?text=Olá! Gostaria de saber mais sobre a plataforma NR-1 Social.', '_blank');
  };

  return (
    <div 
      className="fixed top-0 left-64 right-0 z-50 bg-gradient-to-r from-blue-600 to-teal-600 text-white py-2 px-4 flex items-center justify-between shadow-lg"
      data-testid="demo-badge"
    >
      <div className="flex items-center gap-2">
        <Eye className="h-4 w-4" />
        <span className="text-sm font-medium">
          Você está no <strong>Modo Demonstração</strong> — navegue livremente para conhecer a plataforma
        </span>
      </div>
      
      <Button
        size="sm"
        variant="secondary"
        onClick={handleContact}
        className="bg-white/20 hover:bg-white/30 text-white border-0 h-7 text-xs"
      >
        <Phone className="h-3 w-3 mr-1" />
        Falar com Especialista
      </Button>
    </div>
  );
}

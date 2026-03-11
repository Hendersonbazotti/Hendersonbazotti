/**
 * Demo Block Modal
 * Modal elegante exibido quando usuário tenta realizar ação bloqueada no modo demo
 */

import React from 'react';
import { Eye, Lock, Phone, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function DemoBlockModal({ isOpen, onClose, message }) {
  const handleContact = () => {
    // Abrir WhatsApp ou outra forma de contato
    window.open('https://wa.me/5511999999999?text=Olá! Gostaria de saber mais sobre a plataforma NR-1 Social.', '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="demo-block-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-slate-900">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Eye className="h-5 w-5 text-blue-600" />
            </div>
            Modo Demonstração
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Mensagem */}
          <div className="flex items-start gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <Lock className="h-5 w-5 text-slate-400 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-slate-600 leading-relaxed">
              {message || 'Esta ação não está disponível no modo demonstração. Este é um ambiente apenas para visualização.'}
            </p>
          </div>

          {/* Info */}
          <div className="bg-gradient-to-r from-teal-50 to-blue-50 rounded-xl p-4 border border-teal-100">
            <p className="text-sm text-slate-700 leading-relaxed">
              <strong className="text-teal-700">Você está explorando a plataforma NR-1 Social!</strong>
              <br />
              <span className="text-slate-600">
                Navegue livremente por todas as páginas e conheça nossas funcionalidades. 
                Para ter acesso completo, entre em contato conosco.
              </span>
            </p>
          </div>

          {/* Ações */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              data-testid="demo-modal-continue"
            >
              Continuar Navegando
            </Button>
            <Button
              onClick={handleContact}
              className="flex-1 bg-teal-600 hover:bg-teal-700"
              data-testid="demo-modal-contact"
            >
              <Phone className="h-4 w-4 mr-2" />
              Falar com Especialista
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

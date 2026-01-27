import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, ArrowRight, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';

function ContabilidadeObrigado() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white flex flex-col" data-testid="obrigado-page">
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-sm border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-teal-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-slate-900">CONTABILIDADE NR-1</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="max-w-xl text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-8">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          
          <h1 className="text-4xl font-bold text-slate-900 mb-4">
            Perfeito — material enviado.
          </h1>
          
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200 mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Mail className="w-6 h-6 text-teal-600" />
              <span className="text-lg font-medium text-slate-900">Verifique seu e-mail</span>
            </div>
            
            <p className="text-slate-600 leading-relaxed">
              Enviamos o <strong className="text-slate-900">Kit do Parceiro Contábil</strong> para o seu e-mail.
              <br /><br />
              Ele contém o passo a passo e o material pronto para você orientar seus clientes 
              com clareza, sem improviso e com evidências organizadas.
            </p>
          </div>
          
          <div className="space-y-4">
            <p className="text-sm text-slate-500">
              Não recebeu? Verifique sua caixa de spam ou entre em contato conosco.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/">
                <Button variant="outline" className="px-6">
                  Voltar para Home
                </Button>
              </Link>
              <Link to="/login">
                <Button className="bg-teal-600 hover:bg-teal-700 px-6">
                  Acessar Plataforma
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-8">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-sm text-slate-500">
            © 2026 Contabilidade NR-1. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default ContabilidadeObrigado;

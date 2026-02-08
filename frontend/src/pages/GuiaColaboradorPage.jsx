import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GuiaColaborador } from '@/components/GuiaColaborador';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

function GuiaColaboradorPage() {
  return (
    <div className="min-h-screen bg-slate-50" data-testid="guia-colaborador-page">
      <PublicNavbar />
      
      <div className="pt-24 pb-16 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Back button */}
          <div className="mb-6">
            <Link to="/">
              <Button variant="ghost" className="text-slate-600 hover:text-slate-900">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
            </Link>
          </div>

          {/* Page header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900 mb-2">
              Como Usar a Telemedicina
            </h1>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Guia completo para colaboradores sobre como acessar e utilizar 
              o serviço de telemedicina NR-1 SOCIAL oferecido pela sua empresa.
            </p>
          </div>

          {/* Guide Component */}
          <GuiaColaborador 
            companyName="Sua Empresa" 
            showSendInstructions={false} 
          />

          {/* CTA Section */}
          <div className="mt-8 text-center">
            <p className="text-slate-600 mb-4">
              Sua empresa ainda não oferece telemedicina?
            </p>
            <Link to="/registrar">
              <Button className="bg-teal-600 hover:bg-teal-700 text-white">
                Cadastre sua Empresa
              </Button>
            </Link>
          </div>
        </div>
      </div>
      
      <PublicFooter />
    </div>
  );
}

export default GuiaColaboradorPage;

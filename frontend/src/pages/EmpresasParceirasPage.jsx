import React from 'react';
import { Link } from 'react-router-dom';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { 
  Building2, Handshake, ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';

function EmpresasParceirasPage() {
  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="empresas-parceiras-page">
      <PublicNavbar />
      
      {/* Hero Section */}
      <section className="pt-24 pb-12 bg-gradient-to-b from-slate-800 to-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-teal-500/20 text-teal-400 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Handshake className="h-4 w-4" />
              Rede de Parceiros NR-1 SOCIAL
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Empresas Parceiras
            </h1>
            <p className="text-xl text-slate-300 max-w-2xl mx-auto mb-8">
              Encontre empresas especializadas em conformidade NR-1 e saúde ocupacional 
              perto de você. Todas as empresas listadas são parceiras certificadas.
            </p>
            
            {/* Botão Quero Ser Parceiro */}
            <Link to="/cadastro-parceiro">
              <Button 
                size="lg" 
                className="bg-teal-500 hover:bg-teal-600 text-white font-semibold px-8 py-6 text-lg"
                data-testid="quero-ser-parceiro-btn"
              >
                <Building2 className="h-5 w-5 mr-2" />
                Quero Ser Parceiro
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-16 bg-gradient-to-r from-teal-600 to-teal-500">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">Sua empresa oferece serviços de RH ou Saúde Ocupacional?</h2>
          <p className="text-lg text-teal-100 mb-6">
            Faça parte da rede de parceiros NR-1 SOCIAL e amplie sua visibilidade no mercado.
          </p>
          
          {/* Segmentos de Parceiros */}
          <div className="flex flex-wrap justify-center gap-3 mb-8">
            {[
              'Consultoria de SST',
              'Consultoria de RH',
              'Treinamento Corporativo',
              'Seguros Empresariais',
              'Medicina Ocupacional',
              'Engenheiros Segurança do Trabalho',
              'Profissionais Autônomos de Consultoria',
              'Contabilidade e Assessoria Contábil',
              'Advocacia Trabalhista',
              'Recursos Humanos e DP',
              'Tecnologia e Software',
              'Bem-estar e Saúde Mental',
              'Nutrição e Ergonomia',
              'Psicologia Organizacional'
            ].map((segmento, index) => (
              <span 
                key={index}
                className="bg-white/20 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-medium border border-white/30"
              >
                {segmento}
              </span>
            ))}
          </div>

          <Link to="/cadastro-parceiro">
            <Button size="lg" className="bg-white text-teal-600 hover:bg-slate-100 font-semibold px-8">
              Cadastrar Minha Empresa
              <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default EmpresasParceirasPage;

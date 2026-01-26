import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Users, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

function Parceiros() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-slate-900" data-testid="logo-link">
              CONTABILIDADE OFICIAL NR-1
            </Link>
            <div className="hidden md:flex items-center space-x-8">
              <Link to="/" className="text-slate-600 hover:text-slate-900 transition-colors">Home</Link>
              <Link to="/planos" className="text-slate-600 hover:text-slate-900 transition-colors">Planos</Link>
              <Link to="/parceiros" className="text-slate-900 font-semibold">Parceiros</Link>
              <Link to="/contato" className="text-slate-600 hover:text-slate-900 transition-colors">Contato</Link>
              <Link to="/login">
                <Button variant="outline" data-testid="nav-login-btn">Login</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8" data-testid="parceiros-hero">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-4" data-testid="parceiros-title">
              Seja um Parceiro
            </h1>
            <p className="text-lg text-slate-600 max-w-3xl mx-auto" data-testid="parceiros-subtitle">
              Contabilidades parceiras expandem seus serviços e aumentam sua receita mensal com nossa plataforma completa de NR-1.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-16">
            <img
              src="https://images.unsplash.com/photo-1517048676732-d65bc937f952"
              alt="Business partnership handshake"
              className="rounded-lg shadow-lg w-full"
              data-testid="parceiros-image"
            />
            <div className="flex flex-col justify-center">
              <h2 className="text-3xl font-semibold text-slate-900 mb-6">Por que se tornar parceiro?</h2>
              <ul className="space-y-4">
                <li className="flex gap-4">
                  <Building2 className="h-6 w-6 text-blue-600 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-1">Expanda Seus Serviços</h3>
                    <p className="text-slate-600">Ofereça gestão completa de NR-1 para seus clientes sem esforço adicional.</p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <TrendingUp className="h-6 w-6 text-blue-600 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-1">Aumente sua Receita</h3>
                    <p className="text-slate-600">Receba comissões recorrentes por cada empresa ativa na plataforma.</p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <Users className="h-6 w-6 text-blue-600 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-1">Suporte Completo</h3>
                    <p className="text-slate-600">Nossa equipe ajuda você a integrar e gerenciar sua carteira de clientes.</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50" data-testid="parceiros-benefits">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-semibold text-slate-900 mb-12 text-center">Benefícios para Contabilidades</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-lg border border-slate-200">
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Plataforma White Label</h3>
              <p className="text-slate-600">
                Use nossa plataforma com sua marca e ofereça como serviço premium aos seus clientes.
              </p>
            </div>
            <div className="bg-white p-8 rounded-lg border border-slate-200">
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Treinamento Incluso</h3>
              <p className="text-slate-600">
                Acesso completo a materiais de treinamento e onboarding para sua equipe.
              </p>
            </div>
            <div className="bg-white p-8 rounded-lg border border-slate-200">
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Dashboard Exclusivo</h3>
              <p className="text-slate-600">
                Visualize toda sua carteira, comissões e métricas em tempo real.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8" data-testid="parceiros-cta">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-semibold text-slate-900 mb-6">
            Pronto para Crescer com a Gente?
          </h2>
          <p className="text-lg text-slate-600 mb-8">
            Entre em contato e descubra como podemos ajudar sua contabilidade a expandir.
          </p>
          <Link to="/contato">
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="parceiros-cta-btn">
              Falar com Especialista
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-sm text-slate-600">© 2025 CONTABILIDADE OFICIAL NR-1. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}

export default Parceiros;

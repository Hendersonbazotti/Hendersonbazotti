import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

function Planos() {
  const planos = [
    {
      name: 'Starter',
      price: 'R$ 299',
      period: '/mês',
      description: 'Para contabilidades iniciando',
      features: [
        'Até 30 empresas clientes',
        'Avaliações NR-1 ilimitadas',
        'Relatórios em PDF',
        'Treinamentos completos',
        'Suporte por email'
      ]
    },
    {
      name: 'Professional',
      price: 'R$ 599',
      period: '/mês',
      description: 'Ideal para médias contabilidades',
      features: [
        'Até 100 empresas clientes',
        'Avaliações NR-1 ilimitadas',
        'Relatórios em PDF',
        'Treinamentos completos',
        'Dashboards avançados',
        'Suporte prioritário'
      ],
      popular: true
    },
    {
      name: 'Enterprise',
      price: 'R$ 1.299',
      period: '/mês',
      description: 'Para grandes carteiras',
      features: [
        'Empresas ilimitadas',
        'Avaliações NR-1 ilimitadas',
        'Relatórios em PDF',
        'Treinamentos completos',
        'Dashboards avançados',
        'API de integração',
        'Suporte dedicado 24/7'
      ]
    }
  ];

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
              <Link to="/planos" className="text-slate-900 font-semibold">Planos</Link>
              <Link to="/parceiros" className="text-slate-600 hover:text-slate-900 transition-colors">Parceiros</Link>
              <Link to="/contato" className="text-slate-600 hover:text-slate-900 transition-colors">Contato</Link>
              <Link to="/login">
                <Button variant="outline" data-testid="nav-login-btn">Login</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Planos Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8" data-testid="planos-section">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-4" data-testid="planos-title">
              Planos e Preços
            </h1>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto" data-testid="planos-subtitle">
              Escolha o plano ideal para o tamanho da sua carteira de empresas clientes.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {planos.map((plano, index) => (
              <div
                key={index}
                className={`bg-white rounded-lg border p-8 hover:shadow-lg transition-shadow ${
                  plano.popular ? 'border-blue-600 shadow-md relative' : 'border-slate-200'
                }`}
                data-testid={`plano-card-${index}`}
              >
                {plano.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-blue-600 text-white px-4 py-1 rounded-full text-sm font-semibold">
                      Mais Popular
                    </span>
                  </div>
                )}
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-semibold text-slate-900 mb-2">{plano.name}</h3>
                  <p className="text-sm text-slate-600 mb-4">{plano.description}</p>
                  <div className="flex items-baseline justify-center">
                    <span className="text-4xl font-bold text-slate-900">{plano.price}</span>
                    <span className="text-slate-600 ml-2">{plano.period}</span>
                  </div>
                </div>
                <ul className="space-y-3 mb-8">
                  {plano.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-slate-600">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/contato">
                  <Button
                    className={`w-full ${
                      plano.popular
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                    data-testid={`plano-btn-${index}`}
                  >
                    Escolher Plano
                  </Button>
                </Link>
              </div>
            ))}
          </div>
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

export default Planos;

import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Building2, Users, Shield, ArrowRight, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';

function Planos() {
  const planos = [
    {
      name: 'Start',
      price: 'R$ 199',
      period: '/mês',
      employees: 'Até 30 colaboradores',
      description: 'Ideal para pequenas empresas',
      features: [
        'Avaliações NR-1 ilimitadas',
        'Relatórios PDF automáticos',
        'Planos de ação automáticos',
        'Treinamentos para gestores',
        'Treinamentos para colaboradores',
        'Suporte por email',
        'Modo Kiosk (QR Code)'
      ],
      color: 'slate'
    },
    {
      name: 'Pro',
      price: 'R$ 399',
      period: '/mês',
      employees: '31 a 150 colaboradores',
      description: 'Para empresas em crescimento',
      features: [
        'Tudo do plano Start',
        'Dashboard avançado',
        'Histórico completo de avaliações',
        'Filtros por setor e turno',
        'Exportação de dados',
        'Suporte prioritário',
        'Onboarding personalizado'
      ],
      popular: true,
      color: 'blue'
    },
    {
      name: 'Premium',
      price: 'R$ 799',
      period: '/mês',
      employees: '151 a 500 colaboradores',
      description: 'Para médias e grandes empresas',
      features: [
        'Tudo do plano Pro',
        'Múltiplos setores',
        'Relatórios consolidados',
        'Análise de tendências',
        'API de integração',
        'Suporte dedicado',
        'Treinamento presencial (1x)'
      ],
      color: 'purple'
    },
    {
      name: 'Enterprise',
      price: 'Sob Consulta',
      period: '',
      employees: 'Mais de 500 colaboradores',
      description: 'Solução personalizada',
      features: [
        'Tudo do plano Premium',
        'Customização completa',
        'Múltiplas unidades/filiais',
        'SLA garantido',
        'Gerente de sucesso dedicado',
        'Integrações personalizadas',
        'Treinamentos in-company'
      ],
      color: 'slate'
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="border-b border-slate-200 sticky top-0 bg-white/95 backdrop-blur-sm z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-slate-900" data-testid="logo-link">
              CONTABILIDADE OFICIAL NR-1
            </Link>
            <div className="hidden md:flex items-center space-x-8">
              <Link to="/" className="text-slate-600 hover:text-slate-900 transition-colors">Home</Link>
              <Link to="/planos" className="text-blue-600 font-semibold">Planos para Empresas</Link>
              <Link to="/parceiros" className="text-slate-600 hover:text-slate-900 transition-colors">Seja Parceiro</Link>
              <Link to="/contato" className="text-slate-600 hover:text-slate-900 transition-colors">Contato</Link>
              <Link to="/login">
                <Button variant="outline" data-testid="nav-login-btn">Login</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Header Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 to-slate-50" data-testid="planos-header">
        <div className="max-w-7xl mx-auto text-center">
          <span className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-1 rounded-full text-sm font-semibold mb-4">
            <Briefcase className="h-4 w-4" />
            PARA EMPRESAS
          </span>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-4" data-testid="planos-title">
            Planos e Preços
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto" data-testid="planos-subtitle">
            Escolha o plano ideal para o tamanho da sua empresa. 
            Todos incluem avaliações NR-1 ilimitadas e relatórios automáticos.
          </p>
        </div>
      </section>

      {/* Planos Grid */}
      <section className="py-16 px-4 sm:px-6 lg:px-8" data-testid="planos-section">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {planos.map((plano, index) => (
              <div
                key={index}
                className={`bg-white rounded-2xl border-2 p-6 hover:shadow-xl transition-all relative ${
                  plano.popular ? 'border-blue-500 shadow-lg scale-105' : 'border-slate-200'
                }`}
                data-testid={`plano-card-${index}`}
              >
                {plano.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-blue-600 text-white px-4 py-1 rounded-full text-sm font-semibold shadow-md">
                      Mais Popular
                    </span>
                  </div>
                )}
                
                <div className="text-center mb-6 pt-2">
                  <h3 className="text-2xl font-bold text-slate-900 mb-1">{plano.name}</h3>
                  <p className="text-sm text-slate-500 mb-4">{plano.description}</p>
                  
                  <div className="bg-slate-50 rounded-lg py-3 px-4 mb-4">
                    <div className="flex items-center justify-center gap-1">
                      <Users className="h-4 w-4 text-slate-500" />
                      <span className="text-sm font-medium text-slate-700">{plano.employees}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-baseline justify-center">
                    <span className={`text-4xl font-bold ${plano.popular ? 'text-blue-600' : 'text-slate-900'}`}>
                      {plano.price}
                    </span>
                    {plano.period && (
                      <span className="text-slate-500 ml-1">{plano.period}</span>
                    )}
                  </div>
                </div>
                
                <ul className="space-y-3 mb-6">
                  {plano.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-slate-600">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                <Link to="/registrar-empresa">
                  <Button
                    className={`w-full ${
                      plano.popular
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                    data-testid={`plano-btn-${index}`}
                  >
                    {plano.price === 'Sob Consulta' ? 'Falar com Vendas' : 'Contratar Agora'}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50" data-testid="comparison-section">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center">
            Todos os Planos Incluem
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200">
              <Shield className="h-10 w-10 text-blue-600 mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Conformidade NR-1</h3>
              <p className="text-slate-600 text-sm">
                Questionários baseados nas exigências da NR-1 psicossocial atualizada.
              </p>
            </div>
            <div className="bg-white p-6 rounded-xl border border-slate-200">
              <Users className="h-10 w-10 text-blue-600 mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Avaliações Anônimas</h3>
              <p className="text-slate-600 text-sm">
                Colaboradores respondem sem identificação, garantindo respostas honestas.
              </p>
            </div>
            <div className="bg-white p-6 rounded-xl border border-slate-200">
              <Building2 className="h-10 w-10 text-blue-600 mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Modo Kiosk</h3>
              <p className="text-slate-600 text-sm">
                QR Code e link público para aplicar avaliações em computadores compartilhados.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8" data-testid="faq-section">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center">Perguntas Frequentes</h2>
          
          <div className="space-y-6">
            <div className="bg-slate-50 rounded-xl p-6">
              <h3 className="font-semibold text-slate-900 mb-2">Posso mudar de plano depois?</h3>
              <p className="text-slate-600">
                Sim! Você pode fazer upgrade ou downgrade a qualquer momento. 
                A diferença é calculada proporcionalmente.
              </p>
            </div>
            
            <div className="bg-slate-50 rounded-xl p-6">
              <h3 className="font-semibold text-slate-900 mb-2">O que conta como "colaborador"?</h3>
              <p className="text-slate-600">
                Colaboradores são todas as pessoas que podem responder às avaliações NR-1: 
                funcionários CLT, terceirizados, estagiários, etc.
              </p>
            </div>
            
            <div className="bg-slate-50 rounded-xl p-6">
              <h3 className="font-semibold text-slate-900 mb-2">Minha contabilidade pode indicar?</h3>
              <p className="text-slate-600">
                Sim! Se sua contabilidade é parceira, você pode ser indicado por ela e ela 
                receberá uma comissão. O preço para você é o mesmo.
              </p>
            </div>
            
            <div className="bg-slate-50 rounded-xl p-6">
              <h3 className="font-semibold text-slate-900 mb-2">Como funciona o pagamento?</h3>
              <p className="text-slate-600">
                Cobrança mensal via PIX, boleto ou cartão. Você pode cancelar a qualquer momento.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-blue-600" data-testid="cta-section">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Pronto para Começar?
          </h2>
          <p className="text-lg text-blue-100 mb-8">
            Coloque sua empresa em conformidade com a NR-1 hoje mesmo.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/registrar-empresa">
              <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50" data-testid="cta-contratar-btn">
                Contratar Agora
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link to="/contato">
              <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-blue-600" data-testid="cta-contato-btn">
                Falar com Vendas
              </Button>
            </Link>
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

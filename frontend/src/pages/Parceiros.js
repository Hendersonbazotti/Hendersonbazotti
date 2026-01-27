import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Users, TrendingUp, Handshake, CheckCircle2, ArrowRight, DollarSign, BarChart3, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';

function Parceiros() {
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
              <Link to="/planos" className="text-slate-600 hover:text-slate-900 transition-colors">Planos para Empresas</Link>
              <Link to="/parceiros" className="text-green-600 font-semibold">Seja Parceiro</Link>
              <Link to="/contato" className="text-slate-600 hover:text-slate-900 transition-colors">Contato</Link>
              <Link to="/login">
                <Button variant="outline" data-testid="nav-login-btn">Login</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-green-50 to-slate-50" data-testid="parceiros-hero">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <span className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-4 py-1 rounded-full text-sm font-semibold mb-4">
                <Handshake className="h-4 w-4" />
                PARA CONTABILIDADES
              </span>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-6" data-testid="parceiros-title">
                Programa de Parceiros
              </h1>
              <p className="text-lg text-slate-600 mb-8" data-testid="parceiros-subtitle">
                Indique seus clientes para a plataforma NR-1 e receba <strong className="text-green-600">30% de comissão recorrente</strong> por cada empresa ativa. 
                Sem mensalidade, sem risco, só ganhos.
              </p>
              
              <div className="bg-white rounded-2xl border-2 border-green-200 p-6 mb-8">
                <div className="flex items-center gap-4 mb-4">
                  <div className="bg-green-100 p-3 rounded-full">
                    <DollarSign className="h-8 w-8 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Sua comissão por empresa</p>
                    <p className="text-3xl font-bold text-green-600">30% Recorrente</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600">
                  Exemplo: Se uma empresa paga R$ 399/mês, você recebe <strong>R$ 119,70/mês</strong> enquanto ela for cliente.
                </p>
              </div>

              <Link to="/contato">
                <Button size="lg" className="bg-green-600 hover:bg-green-700 text-white" data-testid="parceiros-cta-btn">
                  Quero Ser Parceiro
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="relative">
              <img
                src="https://images.pexels.com/photos/7681091/pexels-photo-7681091.jpeg"
                alt="Contador em escritório moderno"
                className="rounded-2xl shadow-2xl w-full"
                data-testid="parceiros-image"
              />
              <div className="absolute -bottom-6 -right-6 bg-white p-6 rounded-xl shadow-lg border border-slate-100">
                <div className="flex items-center gap-3">
                  <Wallet className="h-10 w-10 text-green-500" />
                  <div>
                    <p className="text-sm text-slate-500">Saque mensal</p>
                    <p className="text-xl font-bold text-slate-900">Direto na conta</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Como Funciona */}
      <section className="py-16 px-4 sm:px-6 lg:px-8" data-testid="como-funciona-section">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 mb-12 text-center">Como Funciona a Parceria</h2>
          
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-green-600">1</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Cadastre-se</h3>
              <p className="text-sm text-slate-600">
                Faça seu cadastro como contabilidade parceira. É grátis e sem mensalidade.
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-green-600">2</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Indique Clientes</h3>
              <p className="text-sm text-slate-600">
                Receba seu link exclusivo e indique empresas para a plataforma NR-1.
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-green-600">3</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Acompanhe</h3>
              <p className="text-sm text-slate-600">
                Veja sua carteira de indicados e comissões em tempo real no dashboard.
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-green-600">4</span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2">Receba</h3>
              <p className="text-sm text-slate-600">
                Solicite o saque das comissões acumuladas a qualquer momento.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefícios */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50" data-testid="beneficios-section">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 mb-12 text-center">
            Vantagens para Contabilidades Parceiras
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-xl border border-slate-200 hover:shadow-lg transition-shadow">
              <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Sem Mensalidade</h3>
              <p className="text-slate-600">
                Você não paga nada para ser parceiro. Zero risco, só oportunidade de ganho.
              </p>
            </div>
            
            <div className="bg-white p-8 rounded-xl border border-slate-200 hover:shadow-lg transition-shadow">
              <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Comissão Recorrente</h3>
              <p className="text-slate-600">
                30% de tudo que cada empresa paga, todo mês, enquanto ela for cliente.
              </p>
            </div>
            
            <div className="bg-white p-8 rounded-xl border border-slate-200 hover:shadow-lg transition-shadow">
              <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Dashboard Exclusivo</h3>
              <p className="text-slate-600">
                Acompanhe todas as empresas indicadas, status de pagamento e comissões em tempo real.
              </p>
            </div>
            
            <div className="bg-white p-8 rounded-xl border border-slate-200 hover:shadow-lg transition-shadow">
              <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Building2 className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Agregue Valor</h3>
              <p className="text-slate-600">
                Ofereça conformidade NR-1 como diferencial para seus clientes sem trabalho adicional.
              </p>
            </div>
            
            <div className="bg-white p-8 rounded-xl border border-slate-200 hover:shadow-lg transition-shadow">
              <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Suporte Dedicado</h3>
              <p className="text-slate-600">
                Nossa equipe ajuda você a apresentar a solução e fechar com seus clientes.
              </p>
            </div>
            
            <div className="bg-white p-8 rounded-xl border border-slate-200 hover:shadow-lg transition-shadow">
              <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Wallet className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">Saque Flexível</h3>
              <p className="text-slate-600">
                Solicite o saque das suas comissões quando quiser, direto na sua conta.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Simulação de Ganhos */}
      <section className="py-16 px-4 sm:px-6 lg:px-8" data-testid="simulacao-section">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center">
            Simule Seus Ganhos
          </h2>
          
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-8 border border-green-200">
            <div className="grid md:grid-cols-3 gap-8 text-center">
              <div>
                <p className="text-sm text-slate-600 mb-2">Se você indicar</p>
                <p className="text-4xl font-bold text-slate-900">5 empresas</p>
                <p className="text-sm text-slate-500">plano Pro (R$ 399/mês)</p>
              </div>
              <div className="flex items-center justify-center">
                <ArrowRight className="h-8 w-8 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-slate-600 mb-2">Você recebe</p>
                <p className="text-4xl font-bold text-green-600">R$ 598,50</p>
                <p className="text-sm text-slate-500">por mês, todo mês</p>
              </div>
            </div>
            
            <div className="mt-8 pt-8 border-t border-green-200">
              <div className="grid md:grid-cols-3 gap-4 text-sm">
                <div className="bg-white rounded-lg p-4 text-center">
                  <p className="text-slate-600">10 empresas Start</p>
                  <p className="font-bold text-green-600">R$ 597/mês</p>
                </div>
                <div className="bg-white rounded-lg p-4 text-center">
                  <p className="text-slate-600">10 empresas Pro</p>
                  <p className="font-bold text-green-600">R$ 1.197/mês</p>
                </div>
                <div className="bg-white rounded-lg p-4 text-center">
                  <p className="text-slate-600">10 empresas Premium</p>
                  <p className="font-bold text-green-600">R$ 2.397/mês</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50" data-testid="faq-section">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center">Dúvidas Frequentes</h2>
          
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 border border-slate-200">
              <h3 className="font-semibold text-slate-900 mb-2">Preciso pagar algo para ser parceiro?</h3>
              <p className="text-slate-600">
                Não! A parceria é 100% gratuita. Você só ganha, nunca paga.
              </p>
            </div>
            
            <div className="bg-white rounded-xl p-6 border border-slate-200">
              <h3 className="font-semibold text-slate-900 mb-2">Como funciona a comissão de 30%?</h3>
              <p className="text-slate-600">
                Toda vez que uma empresa indicada por você paga a mensalidade, 
                30% desse valor é creditado na sua conta de comissões.
              </p>
            </div>
            
            <div className="bg-white rounded-xl p-6 border border-slate-200">
              <h3 className="font-semibold text-slate-900 mb-2">A comissão é só no primeiro mês?</h3>
              <p className="text-slate-600">
                Não! A comissão é <strong>recorrente</strong>. Você recebe 30% todo mês 
                enquanto a empresa continuar como cliente ativa.
              </p>
            </div>
            
            <div className="bg-white rounded-xl p-6 border border-slate-200">
              <h3 className="font-semibold text-slate-900 mb-2">Como eu recebo minhas comissões?</h3>
              <p className="text-slate-600">
                Você pode solicitar o saque a qualquer momento pelo dashboard. 
                O pagamento é feito via PIX ou transferência bancária.
              </p>
            </div>
            
            <div className="bg-white rounded-xl p-6 border border-slate-200">
              <h3 className="font-semibold text-slate-900 mb-2">Posso acompanhar minhas indicações?</h3>
              <p className="text-slate-600">
                Sim! Você tem acesso a um dashboard exclusivo onde vê todas as empresas 
                indicadas, status de pagamento e comissões acumuladas.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-green-600" data-testid="cta-section">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Comece a Ganhar Hoje
          </h2>
          <p className="text-lg text-green-100 mb-8">
            Cadastre-se como parceiro e comece a indicar seus clientes. 
            Sem mensalidade, sem risco.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/contato">
              <Button size="lg" className="bg-white text-green-600 hover:bg-green-50" data-testid="cta-cadastro-btn">
                <Handshake className="mr-2 h-5 w-5" />
                Quero Ser Parceiro
              </Button>
            </Link>
            <Link to="/planos">
              <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-green-600" data-testid="cta-planos-btn">
                Ver Planos para Empresas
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

export default Parceiros;

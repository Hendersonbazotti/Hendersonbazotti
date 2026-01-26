import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, FileText, Users, BarChart3, CheckCircle2, Building2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

function LandingPage() {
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
              <Link to="/" className="text-slate-600 hover:text-slate-900 transition-colors" data-testid="nav-home">Home</Link>
              <Link to="/planos" className="text-slate-600 hover:text-slate-900 transition-colors" data-testid="nav-planos">Planos</Link>
              <Link to="/parceiros" className="text-slate-600 hover:text-slate-900 transition-colors" data-testid="nav-parceiros">Parceiros</Link>
              <Link to="/contato" className="text-slate-600 hover:text-slate-900 transition-colors" data-testid="nav-contato">Contato</Link>
              <Link to="/login">
                <Button variant="outline" data-testid="nav-login-btn">Login</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8" data-testid="hero-section">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight text-slate-900 mb-6" data-testid="hero-title">
                Contabilidade Oficial NR-1
              </h1>
              <p className="text-lg leading-relaxed text-slate-600 mb-8" data-testid="hero-subtitle">
                Portal de evidências + relatórios automáticos + treinamentos prontos para sua carteira de empresas
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/contato">
                  <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="hero-cta-demo">
                    Agendar Demo
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/registrar-empresa">
                  <Button size="lg" variant="outline" data-testid="hero-cta-access">
                    Quero Acesso
                  </Button>
                </Link>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative"
            >
              <img
                src="https://images.pexels.com/photos/7654132/pexels-photo-7654132.jpeg"
                alt="Professional accounting team in modern office"
                className="rounded-lg shadow-xl w-full"
                data-testid="hero-image"
              />
              <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-lg shadow-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-8 w-8 text-green-500" />
                  <div>
                    <p className="text-sm text-slate-500">NR-1 Compliance</p>
                    <p className="text-xl font-bold text-slate-900">100%</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50" data-testid="problem-section">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 mb-4" data-testid="problem-title">
              O Problema
            </h2>
            <p className="text-lg leading-relaxed text-slate-600 max-w-3xl mx-auto" data-testid="problem-description">
              Contabilidades precisam gerenciar evidências de NR-1 psicossocial para dezenas de empresas clientes, treinar gestores e colaboradores, e manter histórico completo - tudo de forma manual e demorada.
            </p>
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8" data-testid="solution-section">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 mb-4" data-testid="solution-title">
              A Solução
            </h2>
            <p className="text-lg leading-relaxed text-slate-600 max-w-3xl mx-auto" data-testid="solution-description">
              Plataforma completa que centraliza gestão de empresas, gera avaliações NR-1, oferece treinamentos prontos e exporta relatórios em PDF automaticamente.
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50" data-testid="features-section">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 mb-12 text-center" data-testid="features-title">
            Como Funciona
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white p-8 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
              data-testid="feature-card-1"
            >
              <ShieldCheck className="h-12 w-12 text-blue-600 mb-4" />
              <h3 className="text-2xl font-semibold tracking-tight text-slate-900 mb-3">Avaliações NR-1</h3>
              <p className="text-base leading-relaxed text-slate-600">
                Crie e gerencie avaliações psicossociais para todas as empresas da sua carteira com facilidade.
              </p>
            </motion.div>
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white p-8 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
              data-testid="feature-card-2"
            >
              <FileText className="h-12 w-12 text-blue-600 mb-4" />
              <h3 className="text-2xl font-semibold tracking-tight text-slate-900 mb-3">Relatórios em PDF</h3>
              <p className="text-base leading-relaxed text-slate-600">
                Gere relatórios profissionais automaticamente com histórico completo e evidências documentadas.
              </p>
            </motion.div>
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white p-8 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
              data-testid="feature-card-3"
            >
              <Users className="h-12 w-12 text-blue-600 mb-4" />
              <h3 className="text-2xl font-semibold tracking-tight text-slate-900 mb-3">Treinamentos</h3>
              <p className="text-base leading-relaxed text-slate-600">
                Trilhas completas para gestores e colaboradores com controle de conclusão e certificados.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8" data-testid="benefits-section">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 mb-12 text-center" data-testid="benefits-title">
            Benefícios
          </h2>
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="flex gap-4" data-testid="benefit-item-1">
              <CheckCircle2 className="h-6 w-6 text-green-500 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Economize Tempo</h3>
                <p className="text-slate-600">Reduza em 80% o tempo gasto com gestão manual de evidências e treinamentos.</p>
              </div>
            </div>
            <div className="flex gap-4" data-testid="benefit-item-2">
              <CheckCircle2 className="h-6 w-6 text-green-500 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Conformidade Garantida</h3>
                <p className="text-slate-600">Mantenha todas as empresas em conformidade com a NR-1 atualizada.</p>
              </div>
            </div>
            <div className="flex gap-4" data-testid="benefit-item-3">
              <CheckCircle2 className="h-6 w-6 text-green-500 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Dashboards Inteligentes</h3>
                <p className="text-slate-600">Visualize métricas e comissões em tempo real para toda a carteira.</p>
              </div>
            </div>
            <div className="flex gap-4" data-testid="benefit-item-4">
              <CheckCircle2 className="h-6 w-6 text-green-500 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-slate-900 mb-2">Escalável</h3>
                <p className="text-slate-600">Gerencie de 10 a 1000+ empresas clientes na mesma plataforma.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-900" data-testid="cta-section">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-white mb-6" data-testid="cta-title">
            Pronto para Transformar sua Contabilidade?
          </h2>
          <p className="text-lg text-slate-300 mb-8" data-testid="cta-description">
            Agende uma demonstração gratuita e veja como podemos ajudar sua carteira de empresas.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/contato">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="cta-demo-btn">
                Agendar Demo Grátis
              </Button>
            </Link>
            <Link to="/planos">
              <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-slate-900" data-testid="cta-planos-btn">
                Ver Planos
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-50 py-12 px-4 sm:px-6 lg:px-8" data-testid="footer">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h3 className="font-bold text-slate-900 mb-4">CONTABILIDADE OFICIAL NR-1</h3>
              <p className="text-sm text-slate-600">Plataforma completa para gestão de evidências NR-1.</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Produto</h4>
              <ul className="space-y-2">
                <li><Link to="/planos" className="text-sm text-slate-600 hover:text-slate-900">Planos</Link></li>
                <li><Link to="/parceiros" className="text-sm text-slate-600 hover:text-slate-900">Parceiros</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Empresa</h4>
              <ul className="space-y-2">
                <li><Link to="/contato" className="text-sm text-slate-600 hover:text-slate-900">Contato</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Acesso</h4>
              <ul className="space-y-2">
                <li><Link to="/login" className="text-sm text-slate-600 hover:text-slate-900">Login</Link></li>
                <li><Link to="/registrar-empresa" className="text-sm text-slate-600 hover:text-slate-900">Registrar Empresa</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-slate-200 text-center">
            <p className="text-sm text-slate-600">© 2025 CONTABILIDADE OFICIAL NR-1. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;

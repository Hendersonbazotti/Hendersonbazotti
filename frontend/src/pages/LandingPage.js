import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, FileText, Users, BarChart3, CheckCircle2, Building2, ArrowRight, Handshake, Briefcase, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';

const VIDEO_URL = 'https://customer-assets.emergentagent.com/job_39b12a79-4dd9-4861-9178-8d8f87440b14/artifacts/ee1lsl3m_NR-1_SOCIAL__Cuidado_e_Risco.mp4';

function LandingPage() {
  const [showVideo, setShowVideo] = useState(false);
  
  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="border-b border-slate-200 sticky top-0 bg-white/95 backdrop-blur-sm z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
              <img src="/logo-landing.png" alt="NR-1 SOCIAL" className="h-8 w-auto" />
            </Link>
            <div className="hidden md:flex items-center space-x-8">
              <Link to="/" className="text-slate-600 hover:text-slate-900 transition-colors" data-testid="nav-home">Home</Link>
              <Link to="/planos" className="text-slate-600 hover:text-slate-900 transition-colors" data-testid="nav-planos">Planos</Link>
              <Link to="/parceiros" className="text-slate-600 hover:text-slate-900 transition-colors" data-testid="nav-parceiros">Seja Parceiro</Link>
              <Link to="/contato" className="text-slate-600 hover:text-slate-900 transition-colors" data-testid="nav-contato">Contato</Link>
              <Link to="/criar-conta">
                <Button variant="outline" data-testid="nav-criar-conta-btn">Criar Conta</Button>
              </Link>
              <Link to="/login">
                <Button className="bg-teal-600 hover:bg-teal-700 text-white" data-testid="nav-login-btn">Login</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-slate-50 to-blue-50" data-testid="hero-section">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-tight text-slate-900 mb-6" data-testid="hero-title">
                NR-1 Psicossocial Simplificada
              </h1>
              <p className="text-lg leading-relaxed text-slate-600 mb-8" data-testid="hero-subtitle">
                Plataforma completa para sua empresa estar em conformidade com a NR-1. 
                Avaliações, treinamentos e relatórios automáticos - tudo em um só lugar.
              </p>
              
              {/* Dual CTA - Empresa e Contabilidade */}
              <div className="space-y-4">
                <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Escolha seu perfil:</p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Link to="/planos">
                    <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto" data-testid="hero-cta-empresa">
                      <Briefcase className="mr-2 h-5 w-5" />
                      Sou EMPRESA
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/parceiros">
                    <Button size="lg" variant="outline" className="border-2 border-green-600 text-green-700 hover:bg-green-50 w-full sm:w-auto" data-testid="hero-cta-contabilidade">
                      <Handshake className="mr-2 h-5 w-5" />
                      Sou CONTABILIDADE
                    </Button>
                  </Link>
                </div>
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
                alt="Equipe profissional em escritório moderno"
                className="rounded-2xl shadow-2xl w-full"
                data-testid="hero-image"
              />
              <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-xl shadow-lg border border-slate-100">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-10 w-10 text-green-500" />
                  <div>
                    <p className="text-sm text-slate-500">Conformidade NR-1</p>
                    <p className="text-2xl font-bold text-slate-900">100%</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Quem Somos Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8" data-testid="about-section">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 mb-4">
              A NR-1 Exige Ação. Nós Facilitamos.
            </h2>
            <p className="text-lg leading-relaxed text-slate-600 max-w-3xl mx-auto">
              A nova NR-1 obriga empresas a mapearem riscos psicossociais. Nossa plataforma automatiza 
              todo o processo: avaliações anônimas, relatórios profissionais e planos de ação prontos.
            </p>
          </div>
        </div>
      </section>

      {/* Video de Apresentação Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-900" data-testid="video-section">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-white mb-4">
            Vídeo de Apresentação
          </h2>
          <p className="text-lg text-slate-400 mb-8 max-w-2xl mx-auto">
            Entenda em poucos minutos como a NR-1 SOCIAL pode transformar a gestão de saúde ocupacional da sua empresa
          </p>
          
          {!showVideo ? (
            <button
              onClick={() => setShowVideo(true)}
              className="relative group cursor-pointer mx-auto block"
              data-testid="video-play-button"
            >
              <div className="relative w-full max-w-3xl aspect-video bg-gradient-to-br from-slate-800 to-slate-700 rounded-2xl overflow-hidden border-2 border-slate-600 group-hover:border-teal-500 transition-all shadow-2xl mx-auto">
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-24 h-24 bg-teal-500 rounded-full flex items-center justify-center group-hover:scale-110 group-hover:bg-teal-400 transition-all shadow-lg shadow-teal-500/30">
                    <Play className="w-12 h-12 text-white ml-2" fill="white" />
                  </div>
                </div>
                <div className="absolute bottom-6 left-6 right-6 text-left">
                  <p className="text-white font-bold text-xl">NR-1 SOCIAL: Cuidado e Risco</p>
                  <p className="text-slate-300 text-sm">Clique para assistir</p>
                </div>
              </div>
            </button>
          ) : (
            <div className="w-full max-w-4xl mx-auto">
              <video
                controls
                autoPlay
                className="w-full rounded-2xl shadow-2xl border-2 border-slate-700"
                src={VIDEO_URL}
              >
                Seu navegador não suporta vídeos.
              </video>
              <button
                onClick={() => setShowVideo(false)}
                className="mt-4 text-slate-400 hover:text-white text-sm"
              >
                Fechar vídeo
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Para Empresas Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-blue-50" data-testid="empresas-section">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <span className="inline-block bg-blue-100 text-blue-700 px-4 py-1 rounded-full text-sm font-semibold mb-4">
                PARA EMPRESAS
              </span>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 mb-6">
                Sua Empresa em Conformidade
              </h2>
              <p className="text-lg text-slate-600 mb-6">
                Contrate diretamente e tenha acesso completo à plataforma. Aplique avaliações, 
                treine colaboradores e gere relatórios - tudo automatizado.
              </p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-slate-700">Avaliações NR-1 ilimitadas</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-slate-700">Relatórios PDF automáticos</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-slate-700">Treinamentos para gestores e colaboradores</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-slate-700">Planos de ação automáticos</span>
                </li>
              </ul>
              <Link to="/planos">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="empresas-cta-btn">
                  Ver Planos e Preços
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="relative">
              <img
                src="https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg"
                alt="Equipe de empresa em reunião"
                className="rounded-2xl shadow-xl w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Para Contabilidades Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-green-50" data-testid="contabilidades-section">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1 relative">
              <img
                src="https://images.pexels.com/photos/7681091/pexels-photo-7681091.jpeg"
                alt="Contador em escritório"
                className="rounded-2xl shadow-xl w-full"
              />
            </div>
            <div className="order-1 md:order-2">
              <span className="inline-block bg-green-100 text-green-700 px-4 py-1 rounded-full text-sm font-semibold mb-4">
                PARA CONTABILIDADES
              </span>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 mb-6">
                Parceria que Gera Receita
              </h2>
              <p className="text-lg text-slate-600 mb-6">
                Indique seus clientes para a plataforma e receba <strong>20% de comissão recorrente</strong> 
                por cada empresa ativa. Sem mensalidade, sem risco.
              </p>
              <ul className="space-y-3 mb-8">
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-slate-700">Sem mensalidade para contabilidade</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-slate-700">20% de comissão recorrente mensal</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-slate-700">Dashboard para acompanhar carteira</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-slate-700">Saque mensal das comissões</span>
                </li>
              </ul>
              <Link to="/parceiros">
                <Button size="lg" className="bg-green-600 hover:bg-green-700 text-white" data-testid="contabilidades-cta-btn">
                  Quero Ser Parceiro
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8" data-testid="features-section">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 mb-12 text-center" data-testid="features-title">
            Como Funciona
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm hover:shadow-lg transition-all"
              data-testid="feature-card-1"
            >
              <div className="bg-blue-100 w-14 h-14 rounded-xl flex items-center justify-center mb-6">
                <ShieldCheck className="h-7 w-7 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-slate-900 mb-3">1. Avaliações NR-1</h3>
              <p className="text-base leading-relaxed text-slate-600">
                Colaboradores respondem questionários anônimos via link ou QR Code. 
                Sistema calcula riscos automaticamente.
              </p>
            </motion.div>
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm hover:shadow-lg transition-all"
              data-testid="feature-card-2"
            >
              <div className="bg-blue-100 w-14 h-14 rounded-xl flex items-center justify-center mb-6">
                <FileText className="h-7 w-7 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-slate-900 mb-3">2. Relatórios Automáticos</h3>
              <p className="text-base leading-relaxed text-slate-600">
                PDFs profissionais gerados automaticamente com pontuação, 
                classificação de risco e histórico completo.
              </p>
            </motion.div>
            <motion.div
              whileHover={{ y: -5 }}
              className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm hover:shadow-lg transition-all"
              data-testid="feature-card-3"
            >
              <div className="bg-blue-100 w-14 h-14 rounded-xl flex items-center justify-center mb-6">
                <Users className="h-7 w-7 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-slate-900 mb-3">3. Planos de Ação</h3>
              <p className="text-base leading-relaxed text-slate-600">
                Baseado no nível de risco, a plataforma gera planos de ação 
                com recomendações práticas e prazos.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50" data-testid="trust-section">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-3xl font-semibold text-slate-900 mb-8">Segurança e Conformidade</h2>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="p-6">
              <p className="text-4xl font-bold text-blue-600 mb-2">100%</p>
              <p className="text-slate-600">Conformidade NR-1</p>
            </div>
            <div className="p-6">
              <p className="text-4xl font-bold text-blue-600 mb-2">LGPD</p>
              <p className="text-slate-600">Dados Protegidos</p>
            </div>
            <div className="p-6">
              <p className="text-4xl font-bold text-blue-600 mb-2">24/7</p>
              <p className="text-slate-600">Disponibilidade</p>
            </div>
            <div className="p-6">
              <p className="text-4xl font-bold text-blue-600 mb-2">SSL</p>
              <p className="text-slate-600">Criptografia Total</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-900" data-testid="cta-section">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-white mb-6" data-testid="cta-title">
            Comece Hoje Mesmo
          </h2>
          <p className="text-lg text-slate-300 mb-8" data-testid="cta-description">
            Escolha seu perfil e dê o próximo passo para a conformidade NR-1.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/planos">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="cta-empresa-btn">
                <Briefcase className="mr-2 h-5 w-5" />
                Sou Empresa - Ver Planos
              </Button>
            </Link>
            <Link to="/parceiros">
              <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-slate-900" data-testid="cta-parceiro-btn">
                <Handshake className="mr-2 h-5 w-5" />
                Sou Contabilidade - Ser Parceiro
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
              <h3 className="font-bold text-slate-900 mb-4">NR-1 SOCIAL</h3>
              <p className="text-sm text-slate-600">Plataforma completa para gestão de NR-1 Psicossocial.</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Para Empresas</h4>
              <ul className="space-y-2">
                <li><Link to="/planos" className="text-sm text-slate-600 hover:text-slate-900">Planos e Preços</Link></li>
                <li><Link to="/empresa/cadastro" className="text-sm text-slate-600 hover:text-slate-900">Contratar Agora</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Para Contabilidades</h4>
              <ul className="space-y-2">
                <li><Link to="/parceiros" className="text-sm text-slate-600 hover:text-slate-900">Programa de Parceiros</Link></li>
                <li><Link to="/contato" className="text-sm text-slate-600 hover:text-slate-900">Falar com Especialista</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Acesso</h4>
              <ul className="space-y-2">
                <li><Link to="/login" className="text-sm text-slate-600 hover:text-slate-900">Login</Link></li>
                <li><Link to="/contato" className="text-sm text-slate-600 hover:text-slate-900">Contato</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-4">Vídeo</h4>
              <a 
                href={VIDEO_URL} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-teal-600 hover:text-teal-700"
              >
                <Play className="w-4 h-4" />
                Assistir Apresentação
              </a>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-slate-200 text-center">
            <p className="text-sm text-slate-600">© 2026 NR-1 SOCIAL. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;

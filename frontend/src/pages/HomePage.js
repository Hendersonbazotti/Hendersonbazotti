import React from 'react';
import { Link } from 'react-router-dom';
import { 
  CheckCircle2, Shield, BarChart3, FileText, Users, Clock, 
  ArrowRight, Phone, Building2, Briefcase, Play, Target,
  TrendingUp, Award, Zap, Eye
} from 'lucide-react';
import { Button } from '@/components/ui/button';

function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="home-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 sticky top-0 z-50 bg-slate-900/90 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              CONTABILIDADE NR-1
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/nr1-psicossocial" className="text-slate-300 hover:text-white transition-colors text-sm">
                NR-1 Psicossocial
              </Link>
              <Link to="/telemedicina" className="text-slate-300 hover:text-white transition-colors text-sm">
                Telemedicina
              </Link>
              <Link to="/planos" className="text-slate-300 hover:text-white transition-colors text-sm">
                Planos
              </Link>
              <Link to="/para-contabilidades" className="text-slate-300 hover:text-white transition-colors text-sm">
                Contabilidades
              </Link>
              <Link to="/demo" className="text-teal-400 hover:text-teal-300 transition-colors text-sm font-medium">
                Ver Demo
              </Link>
            </nav>
            <div className="flex items-center gap-3">
              <Link to="/quero-contato">
                <Button variant="ghost" className="text-slate-300 hover:text-white hidden sm:flex">
                  Contato
                </Button>
              </Link>
              <Link to="/login">
                <Button className="bg-teal-500 hover:bg-teal-600 text-white">
                  Acesso
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-20 pb-24 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/10 border border-teal-500/20 rounded-full text-teal-400 text-sm font-medium mb-8">
            <Zap className="w-4 h-4" />
            Obrigatorio a partir de Mai/2025
          </div>
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
            NR-1 Psicossocial 2026<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-cyan-400">
              Evidencias para PGR + Gestao em tempo real
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto mb-10">
            Aplique avaliacoes anonimas, gere relatorios automaticos e mantenha sua empresa 
            em conformidade com a NR-1 atualizada. Tudo em uma unica plataforma.
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap justify-center gap-4 mb-16">
            <Link to="/demo">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8" data-testid="cta-demo">
                <Play className="w-5 h-5 mr-2" />
                Ver Demo
              </Button>
            </Link>
            <Link to="/planos">
              <Button size="lg" variant="outline" className="text-white border-slate-600 hover:bg-slate-800" data-testid="cta-planos">
                Ver Planos
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button size="lg" variant="ghost" className="text-slate-300 hover:text-white" data-testid="cta-contato">
                <Phone className="w-5 h-5 mr-2" />
                Falar com Especialista
              </Button>
            </Link>
          </div>

          {/* Secondary CTAs */}
          <div className="flex flex-wrap justify-center gap-6 text-sm">
            <Link to="/para-contabilidades" className="text-slate-400 hover:text-teal-400 flex items-center gap-2 transition-colors">
              <Briefcase className="w-4 h-4" />
              Sou Contabilidade
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/seja-representante" className="text-slate-400 hover:text-teal-400 flex items-center gap-2 transition-colors">
              <Users className="w-4 h-4" />
              Sou Representante
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Cards Section */}
      <section className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">
              Como funciona na pratica
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Da aplicacao ao relatorio final em 4 etapas simples
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Card 1: Aplicacao */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6 hover:border-teal-500/50 transition-colors group">
              <div className="w-14 h-14 bg-teal-500/20 rounded-xl flex items-center justify-center mb-5 group-hover:bg-teal-500/30 transition-colors">
                <Users className="w-7 h-7 text-teal-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">1. Aplicacao</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Questionario anonimo via QR Code, WhatsApp ou link. Colaboradores respondem em 3 minutos, sem login.
              </p>
            </div>

            {/* Card 2: Dashboard */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6 hover:border-blue-500/50 transition-colors group">
              <div className="w-14 h-14 bg-blue-500/20 rounded-xl flex items-center justify-center mb-5 group-hover:bg-blue-500/30 transition-colors">
                <BarChart3 className="w-7 h-7 text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">2. Dashboard</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Acompanhe respostas em tempo real. Veja riscos por setor, turno e cargo com ranking automatico.
              </p>
            </div>

            {/* Card 3: Relatorio */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6 hover:border-purple-500/50 transition-colors group">
              <div className="w-14 h-14 bg-purple-500/20 rounded-xl flex items-center justify-center mb-5 group-hover:bg-purple-500/30 transition-colors">
                <FileText className="w-7 h-7 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">3. Relatorio</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                PDF padronizado com classificacao de risco e plano de acao automatico. Pronto para auditoria.
              </p>
            </div>

            {/* Card 4: Evidencias */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6 hover:border-green-500/50 transition-colors group">
              <div className="w-14 h-14 bg-green-500/20 rounded-xl flex items-center justify-center mb-5 group-hover:bg-green-500/30 transition-colors">
                <Shield className="w-7 h-7 text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">4. Evidencias</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Trilha completa de auditoria. Historico de campanhas, logs de acoes e documentos para fiscalizacao.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl font-bold text-white mb-6">
                Por que escolher nossa plataforma?
              </h2>
              <div className="space-y-5">
                {[
                  { icon: Clock, title: "Aplicacao rapida", desc: "Questionario de 3 minutos, sem necessidade de login ou cadastro do colaborador" },
                  { icon: Eye, title: "100% Anonimo", desc: "Conformidade total com LGPD. Dados agregados, sem identificacao individual" },
                  { icon: Target, title: "Segmentacao inteligente", desc: "Resultados por setor, turno e cargo. Identifique grupos de risco" },
                  { icon: TrendingUp, title: "Plano de acao automatico", desc: "Acoes recomendadas baseadas no nivel de risco de cada grupo" },
                  { icon: Award, title: "Evidencias para PGR", desc: "Documentacao completa para o Programa de Gerenciamento de Riscos" }
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-teal-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                      <item.icon className="w-5 h-5 text-teal-400" />
                    </div>
                    <div>
                      <h4 className="text-white font-medium mb-1">{item.title}</h4>
                      <p className="text-slate-400 text-sm">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-br from-teal-500/10 to-blue-500/10 border border-teal-500/20 rounded-2xl p-8">
              <div className="text-center mb-8">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-500/20 rounded-full text-teal-400 text-sm mb-4">
                  <CheckCircle2 className="w-4 h-4" />
                  Conformidade garantida
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">
                  NR-1 Atualizada 2025
                </h3>
                <p className="text-slate-400 text-sm">
                  Obrigatorio para todas as empresas com funcionarios CLT
                </p>
              </div>
              
              <div className="space-y-4">
                {[
                  "Avaliacao de riscos psicossociais",
                  "Integracao com PGR",
                  "Documentacao para fiscalizacao",
                  "Treinamentos para gestores",
                  "Suporte especializado"
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-teal-400 flex-shrink-0" />
                    <span className="text-slate-300">{item}</span>
                  </div>
                ))}
              </div>

              <div className="mt-8 text-center">
                <Link to="/demo">
                  <Button className="bg-teal-500 hover:bg-teal-600 text-white w-full">
                    Ver Demonstracao Completa
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-teal-500/10 to-blue-500/10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Pronto para garantir conformidade?
          </h2>
          <p className="text-slate-300 mb-8 text-lg">
            Comece agora e tenha sua empresa em dia com a NR-1 em poucos minutos.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/planos">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8">
                Ver Planos e Precos
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button size="lg" variant="outline" className="text-white border-slate-600 hover:bg-slate-800">
                Falar com Especialista
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="text-white font-bold mb-4">CONTABILIDADE NR-1</h4>
              <p className="text-slate-400 text-sm">
                Plataforma completa para gestao de riscos psicossociais conforme NR-1.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Produto</h4>
              <div className="space-y-2">
                <Link to="/nr1-psicossocial" className="block text-slate-400 hover:text-white text-sm">NR-1 Psicossocial</Link>
                <Link to="/telemedicina" className="block text-slate-400 hover:text-white text-sm">Telemedicina</Link>
                <Link to="/planos" className="block text-slate-400 hover:text-white text-sm">Planos</Link>
                <Link to="/demo" className="block text-slate-400 hover:text-white text-sm">Demo</Link>
              </div>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Parceiros</h4>
              <div className="space-y-2">
                <Link to="/para-contabilidades" className="block text-slate-400 hover:text-white text-sm">Para Contabilidades</Link>
                <Link to="/seja-representante" className="block text-slate-400 hover:text-white text-sm">Seja Representante</Link>
              </div>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Contato</h4>
              <div className="space-y-2">
                <Link to="/quero-contato" className="block text-slate-400 hover:text-white text-sm">Fale Conosco</Link>
                <Link to="/login" className="block text-slate-400 hover:text-white text-sm">Acessar Plataforma</Link>
              </div>
            </div>
          </div>
          <div className="border-t border-slate-700/50 pt-8 text-center text-slate-500 text-sm">
            &copy; {new Date().getFullYear()} CONTABILIDADE NR-1. Todos os direitos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;

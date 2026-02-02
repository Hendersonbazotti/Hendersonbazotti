import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, FileText, Users, BarChart3, CheckCircle2, Building2,
  ArrowRight, Play, ClipboardCheck, AlertTriangle, Target, Sparkles,
  History, Lock, Award, Eye, Calendar, Download
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import VejaPainelSection from '@/components/VejaPainelSection';

function NR1PaginaB2B() {
  const oqueFaz = [
    { icon: ClipboardCheck, texto: 'Campanhas de avaliação psicossocial via link ou QR Code' },
    { icon: Lock, texto: 'Respostas anônimas com regra de privacidade (k-anonimato)' },
    { icon: Eye, texto: 'Dashboard em tempo real com taxa de resposta' },
    { icon: BarChart3, texto: 'Ranking de riscos por setor, cargo e turno' },
    { icon: Target, texto: 'Plano de ação automático com responsáveis e prazos' },
    { icon: History, texto: 'Trilha de evidências de todas as ações' },
    { icon: Download, texto: 'Exportação de dossiê PDF para auditoria' },
  ];

  const porqueUtil = [
    { icon: Shield, texto: 'Demonstra que a empresa monitora riscos psicossociais' },
    { icon: FileText, texto: 'Organiza evidências para fiscalização ou processos' },
    { icon: AlertTriangle, texto: 'Identifica áreas críticas antes que virem problemas maiores' },
    { icon: ClipboardCheck, texto: 'Facilita a gestão de ações corretivas' },
    { icon: Calendar, texto: 'Cria histórico auditável de campanhas e decisões' },
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="nr1-b2b-page">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900/30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-500/10 via-transparent to-transparent" />
        
        {/* Decorative elements */}
        <div className="absolute top-32 left-10 w-72 h-72 bg-blue-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 mb-8">
              <Shield className="h-4 w-4 text-blue-400" />
              <span className="text-sm text-blue-300 font-medium">Gerenciamento de Riscos Ocupacionais</span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Conformidade NR-1
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                Riscos Psicossociais
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-300 mb-6 max-w-3xl mx-auto">
              A NR-1 exige gerenciamento de riscos ocupacionais, incluindo os <span className="text-blue-400 font-medium">riscos psicossociais</span>. 
              Nossa plataforma organiza campanhas, resultados e evidências em um processo auditável.
            </p>

            <p className="text-base text-slate-400 mb-10 max-w-2xl mx-auto">
              Crie campanhas de avaliação, acompanhe resultados em tempo real e gere dossiês completos 
              para demonstrar diligência em caso de fiscalização.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Link to="/demo?focus=nr1">
                <Button size="lg" className="bg-blue-500 hover:bg-blue-600 text-white px-8 py-6 text-lg rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all">
                  <Play className="mr-2 h-5 w-5" />
                  Ver Demonstração
                </Button>
              </Link>
              <Link to="/registrar">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800 px-8 py-6 text-lg rounded-xl">
                  Cadastrar Empresa
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap justify-center gap-6 text-slate-400 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span>Conforme NR-1 2024</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-blue-500" />
                <span>K-anonimato garantido</span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-purple-500" />
                <span>Dossiê para auditoria</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* O que a plataforma faz */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              O que a plataforma faz
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Todas as ferramentas que você precisa para gerenciar riscos psicossociais
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
            {oqueFaz.map((item, i) => (
              <div key={i} className="group flex items-start gap-4 bg-slate-800/50 backdrop-blur rounded-xl p-5 border border-slate-700 hover:border-blue-500/50 transition-all">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                  <item.icon className="h-5 w-5 text-blue-400" />
                </div>
                <span className="text-slate-300 text-sm leading-relaxed pt-2">{item.texto}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Por que é útil */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Por que isso é útil para a empresa
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Benefícios práticos de ter um processo organizado e auditável
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {porqueUtil.map((item, i) => (
              <div key={i} className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6 hover:border-blue-500/30 transition-colors">
                <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-4">
                  <item.icon className="h-6 w-6 text-blue-400" />
                </div>
                <p className="text-slate-300">{item.texto}</p>
              </div>
            ))}
          </div>
          
          <p className="text-center text-slate-500 text-sm mt-10 max-w-2xl mx-auto bg-slate-800/30 rounded-xl p-4 border border-slate-700/50">
            <strong className="text-slate-400">Nota:</strong> A plataforma oferece um processo auditável com evidências organizadas. 
            Isso demonstra diligência, mas não substitui assessoria jurídica específica.
          </p>
        </div>
      </section>

      {/* Para quem é */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Para quem é ideal
            </h2>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-blue-400" />
                </div>
                <h3 className="text-xl font-semibold text-white">Microempresas (até 10)</h3>
              </div>
              <ul className="space-y-3 text-slate-400">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Resultados agregados da empresa</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Sem recorte por setor (privacidade)</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Plano de ação geral</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Dossiê simplificado</span>
                </li>
              </ul>
            </div>
            
            <div className="bg-gradient-to-br from-slate-800/80 to-blue-900/30 backdrop-blur border border-blue-500/30 rounded-2xl p-8 shadow-lg shadow-blue-500/5">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <Users className="h-6 w-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white">PMEs (50+ colaboradores)</h3>
                  <span className="text-xs text-blue-400 font-medium">RECOMENDADO</span>
                </div>
              </div>
              <ul className="space-y-3 text-slate-300">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Heatmap por setor e cargo</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Ranking de áreas críticas</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Planos de ação segmentados</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Dossiê completo para auditoria</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Veja o painel por dentro */}
      <VejaPainelSection 
        accentColor="blue"
        ctaLink="/demo?focus=nr1"
        ctaText="Ver Demo Interativa"
        screenshots={[
          {
            src: '/screenshots/dashboard-campanhas.svg',
            alt: 'Dashboard de Campanhas NR-1',
            title: 'Dashboard de Campanhas',
            description: 'Crie e gerencie campanhas de avaliação psicossocial. Acompanhe status, token de acesso e taxa de participação em tempo real.'
          },
          {
            src: '/screenshots/dashboard-resultados.svg',
            alt: 'Ranking de Riscos por Setor',
            title: 'Ranking de Áreas Críticas',
            description: 'Visualize quais setores, cargos e turnos apresentam maior risco. Priorize suas ações com base em dados reais.'
          },
          {
            src: '/screenshots/dashboard-plano-acao.svg',
            alt: 'Plano de Ação Automático',
            title: 'Plano de Ação Integrado',
            description: 'Receba recomendações automáticas baseadas no nível de risco, com responsáveis e prazos sugeridos.'
          }
        ]}
      />

      {/* CTA Final */}
      <section className="py-20 bg-gradient-to-br from-blue-600 via-blue-700 to-purple-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-20 h-20 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-8">
            <Shield className="h-10 w-10" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Organize sua conformidade NR-1
          </h2>
          <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto">
            Campanhas, resultados e evidências em um só lugar. Comece hoje mesmo.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-4">
            <Link to="/registrar">
              <Button size="lg" className="bg-white text-blue-700 hover:bg-blue-50 px-8 py-6 text-lg rounded-xl shadow-xl">
                Cadastrar Empresa
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/so-nr1">
              <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 px-8 py-6 text-lg rounded-xl">
                Quero Apenas NR-1
              </Button>
            </Link>
            <Link to="/demo?focus=nr1">
              <Button size="lg" variant="ghost" className="text-blue-100 hover:text-white hover:bg-white/10 px-8 py-6 text-lg rounded-xl">
                <Play className="mr-2 h-5 w-5" />
                Ver Demonstração
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default NR1PaginaB2B;

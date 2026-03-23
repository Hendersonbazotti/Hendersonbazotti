import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Calendar, RefreshCw, CheckCircle2, ArrowRight, Play,
  Clock, Target, FileText, AlertCircle, TrendingUp, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import VejaPainelSection from '@/components/VejaPainelSection';

function PeriodicidadePage() {
  const ciclos = [
    {
      nome: 'Baseline',
      desc: 'Primeira avaliação para mapear a situação atual',
      quando: 'Ao iniciar o uso da plataforma',
      cor: 'from-blue-500/20 to-blue-600/10',
      borderCor: 'border-blue-500/30',
      textCor: 'text-blue-400',
      icon: Target
    },
    {
      nome: 'Pulso',
      desc: 'Monitoramento periódico para acompanhar evolução',
      quando: 'A cada 3-6 meses (ou conforme necessidade)',
      cor: 'from-teal-500/20 to-teal-600/10',
      borderCor: 'border-teal-500/30',
      textCor: 'text-teal-400',
      icon: RefreshCw
    },
    {
      nome: 'Pós-Ação',
      desc: 'Reavaliar após implementar melhorias',
      quando: 'Após executar plano de ação',
      cor: 'from-green-500/20 to-green-600/10',
      borderCor: 'border-green-500/30',
      textCor: 'text-green-400',
      icon: TrendingUp
    },
  ];

  const gatilhos = [
    { icon: Clock, texto: 'Após 90-180 dias da última campanha' },
    { icon: AlertCircle, texto: 'Mudança significativa na equipe (demissões, contratações)' },
    { icon: RefreshCw, texto: 'Reestruturação de setores ou cargos' },
    { icon: CheckCircle2, texto: 'Após implementar ações corretivas' },
    { icon: FileText, texto: 'Antes de auditorias ou fiscalizações' },
    { icon: AlertCircle, texto: 'Eventos críticos (acidentes, denúncias)' },
  ];

  const registrado = [
    'Data de início e fim de cada campanha',
    'Tipo de campanha (baseline, pulso, pós-ação)',
    'Taxa de participação por grupo',
    'Resultados e comparativo com ciclos anteriores',
    'Plano de ação gerado e ações executadas',
    'Assinatura digital de fechamento',
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="periodicidade-page">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-amber-900/30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent" />
        
        {/* Decorative elements */}
        <div className="absolute top-32 left-10 w-72 h-72 bg-amber-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 mb-8">
              <Calendar className="h-4 w-4 text-amber-400" />
              <span className="text-sm text-amber-300 font-medium">Ciclos de Avaliação</span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Periodicidade e Ciclos
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400">
                de Reavaliação
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-300 mb-4 max-w-3xl mx-auto">
              <span className="text-amber-400 font-medium">Baseline → Pulso → Pós-Ação</span>
            </p>

            <p className="text-base text-slate-400 mb-10 max-w-2xl mx-auto">
              Entenda quando e como reavaliar sua equipe para manter um acompanhamento 
              contínuo dos riscos psicossociais e demonstrar diligência.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Link to="/demo?focus=ciclos">
                <Button size="lg" className="bg-amber-500 hover:bg-amber-600 text-white px-8 py-6 text-lg rounded-xl shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 transition-all">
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
                <Target className="h-5 w-5 text-blue-500" />
                <span>Baseline</span>
              </div>
              <div className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5 text-teal-500" />
                <span>Pulso</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-500" />
                <span>Pós-Ação</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ciclo recomendado */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Ciclo recomendado
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Três tipos de campanha para diferentes momentos
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {ciclos.map((c, i) => (
              <div key={i} className={`bg-gradient-to-br ${c.cor} backdrop-blur rounded-2xl p-6 border ${c.borderCor}`}>
                <div className="w-12 h-12 bg-slate-800/50 rounded-xl flex items-center justify-center mb-4">
                  <c.icon className={`h-6 w-6 ${c.textCor}`} />
                </div>
                <h3 className={`font-bold text-xl mb-2 ${c.textCor}`}>{c.nome}</h3>
                <p className="text-slate-300 mb-4">{c.desc}</p>
                <p className="text-sm text-slate-400 flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  {c.quando}
                </p>
              </div>
            ))}
          </div>

          {/* Fluxo visual */}
          <div className="mt-14 max-w-3xl mx-auto">
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
              <p className="text-center text-slate-400 text-sm mb-4">Fluxo contínuo de avaliação</p>
              <div className="flex items-center justify-center gap-3 text-sm font-medium flex-wrap">
                <span className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg border border-blue-500/30">Baseline</span>
                <ArrowRight className="h-5 w-5 text-slate-600" />
                <span className="px-4 py-2 bg-teal-500/20 text-teal-400 rounded-lg border border-teal-500/30">Pulso</span>
                <ArrowRight className="h-5 w-5 text-slate-600" />
                <span className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg border border-green-500/30">Pós-Ação</span>
                <ArrowRight className="h-5 w-5 text-slate-600" />
                <span className="px-4 py-2 bg-teal-500/20 text-teal-400 rounded-lg border border-teal-500/30">Pulso</span>
                <span className="text-slate-500">→ ...</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quando reavaliar */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Quando reavaliar
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Gatilhos comuns que indicam necessidade de nova campanha
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl mx-auto">
            {gatilhos.map((item, i) => (
              <div key={i} className="group flex items-start gap-4 bg-slate-800/50 backdrop-blur rounded-xl p-5 border border-slate-700 hover:border-amber-500/50 transition-all">
                <div className="w-10 h-10 bg-amber-500/10 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                  <item.icon className="h-5 w-5 text-amber-400" />
                </div>
                <span className="text-slate-300 text-sm pt-2">{item.texto}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* O que fica registrado */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="bg-gradient-to-br from-slate-800/80 to-amber-900/20 backdrop-blur border border-amber-500/20 rounded-2xl p-8 lg:p-10">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-14 h-14 bg-amber-500/20 rounded-xl flex items-center justify-center">
                  <FileText className="h-7 w-7 text-amber-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">O que fica registrado no ciclo</h2>
                  <p className="text-slate-400 text-sm">Evidências de cada campanha</p>
                </div>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4">
                {registrado.map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-300">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Veja o painel por dentro */}
      <VejaPainelSection 
        accentColor="amber"
        ctaLink="/demo?focus=ciclos"
        ctaText="Ver Demonstração de Ciclos"
        screenshots={[
          {
            src: '/screenshots/dashboard-ciclos.svg',
            alt: 'Histórico de campanhas',
            title: 'Histórico de Campanhas',
            description: 'Visualize todas as campanhas realizadas com data, tipo (baseline/pulso/pós-ação) e resultados.'
          },
          {
            src: '/screenshots/dashboard-resultados.svg',
            alt: 'Comparativo entre ciclos',
            title: 'Comparativo Entre Ciclos',
            description: 'Acompanhe a evolução dos indicadores ao longo do tempo com gráficos comparativos.'
          },
          {
            src: '/screenshots/dashboard-campanhas.svg',
            alt: 'Criação de campanhas',
            title: 'Nova Campanha',
            description: 'Crie facilmente uma nova campanha de baseline, pulso ou pós-ação com configurações flexíveis.'
          }
        ]}
      />

      {/* CTA Final */}
      <section className="py-20 bg-gradient-to-br from-amber-600 via-amber-700 to-orange-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-20 h-20 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-8">
            <Calendar className="h-10 w-10" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Mantenha o acompanhamento contínuo
          </h2>
          <p className="text-xl text-amber-100 mb-10 max-w-2xl mx-auto">
            Baseline, Pulso, Pós-Ação. Ciclos organizados demonstram diligência.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-4">
            <Link to="/registrar">
              <Button size="lg" className="bg-white text-amber-700 hover:bg-amber-50 px-8 py-6 text-lg rounded-xl shadow-xl">
                Cadastrar Empresa
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/demo?focus=ciclos">
              <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 px-8 py-6 text-lg rounded-xl">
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

export default PeriodicidadePage;

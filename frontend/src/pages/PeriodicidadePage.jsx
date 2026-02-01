import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Calendar, RefreshCw, CheckCircle2, ArrowRight, Play,
  Clock, Target, FileText, AlertCircle, TrendingUp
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
      cor: 'bg-blue-500/10 text-blue-400 border-blue-500/30'
    },
    {
      nome: 'Pulso',
      desc: 'Monitoramento periódico para acompanhar evolução',
      quando: 'A cada 3-6 meses (ou conforme necessidade)',
      cor: 'bg-teal-500/10 text-teal-400 border-teal-500/30'
    },
    {
      nome: 'Pós-Ação',
      desc: 'Reavaliar após implementar melhorias',
      quando: 'Após executar plano de ação',
      cor: 'bg-green-500/10 text-green-400 border-green-500/30'
    },
  ];

  const gatilhos = [
    'Após 90-180 dias da última campanha',
    'Mudança significativa na equipe (demissões, contratações)',
    'Reestruturação de setores ou cargos',
    'Após implementar ações corretivas',
    'Antes de auditorias ou fiscalizações',
    'Eventos críticos (acidentes, denúncias)',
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

      {/* Hero */}
      <section className="pt-24 pb-16 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500/10 text-amber-400 rounded-full text-sm font-medium mb-6">
              <Calendar className="h-4 w-4" />
              Ciclos de Avaliação
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Periodicidade, Reavaliações e Ciclos
            </h1>
            <p className="text-xl text-slate-300 mb-4">
              <strong className="text-amber-400">Baseline → Pulso → Pós-Ação</strong>
            </p>
            <p className="text-lg text-slate-400 mb-8">
              Entenda quando e como reavaliar sua equipe para manter um acompanhamento 
              contínuo dos riscos psicossociais.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/demo?focus=ciclos">
                <Button size="lg" className="bg-amber-600 hover:bg-amber-700">
                  <Play className="mr-2 h-5 w-5" />
                  Ver Demonstração
                </Button>
              </Link>
              <Link to="/quero-contato">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
                  Criar Conta
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Ciclo recomendado */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            Ciclo recomendado
          </h2>
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {ciclos.map((c, i) => (
              <div key={i} className={`rounded-xl p-6 border-2 ${c.cor}`}>
                <div className="flex items-center gap-2 mb-3">
                  {i === 0 && <Target className="h-5 w-5" />}
                  {i === 1 && <RefreshCw className="h-5 w-5" />}
                  {i === 2 && <TrendingUp className="h-5 w-5" />}
                  <h3 className="font-bold text-lg">{c.nome}</h3>
                </div>
                <p className="text-slate-300 mb-3">{c.desc}</p>
                <p className="text-sm opacity-80">
                  <Clock className="h-4 w-4 inline mr-1" />
                  {c.quando}
                </p>
              </div>
            ))}
          </div>

          {/* Fluxo visual */}
          <div className="mt-12 max-w-2xl mx-auto">
            <div className="flex items-center justify-center gap-4 text-sm font-medium flex-wrap">
              <span className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg">Baseline</span>
              <ArrowRight className="h-5 w-5 text-slate-600" />
              <span className="px-4 py-2 bg-teal-500/20 text-teal-400 rounded-lg">Pulso</span>
              <ArrowRight className="h-5 w-5 text-slate-600" />
              <span className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg">Pós-Ação</span>
              <ArrowRight className="h-5 w-5 text-slate-600" />
              <span className="px-4 py-2 bg-teal-500/20 text-teal-400 rounded-lg">Pulso</span>
              <span className="text-slate-600">...</span>
            </div>
          </div>
        </div>
      </section>

      {/* Quando reavaliar */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            Quando reavaliar (gatilhos comuns)
          </h2>
          <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {gatilhos.map((item, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-slate-800/50 border border-slate-700 rounded-lg">
                <AlertCircle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
                <span className="text-slate-300">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* O que fica registrado */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            O que fica registrado no ciclo
          </h2>
          <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {registrado.map((item, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
                <span className="text-slate-300">{item}</span>
              </div>
            ))}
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
            description: 'Compare resultados entre campanhas para acompanhar a evolução dos indicadores ao longo do tempo.'
          },
          {
            src: '/screenshots/dashboard-plano-acao.svg',
            alt: 'Calendário de reavaliações',
            title: 'Próximas Reavaliações',
            description: 'O sistema sugere quando realizar a próxima campanha com base no último resultado e tempo decorrido.'
          }
        ]}
      />

      {/* CTA */}
      <section className="py-16 bg-amber-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Calendar className="h-12 w-12 mx-auto mb-6 text-amber-200" />
          <h2 className="text-3xl font-bold text-white mb-4">
            Mantenha o acompanhamento contínuo
          </h2>
          <p className="text-xl text-amber-100 mb-8">
            Ciclos organizados, histórico completo
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/demo?focus=ciclos">
              <Button size="lg" variant="secondary" className="text-amber-700">
                Ver Demonstração
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button size="lg" variant="outline" className="border-amber-400 text-white hover:bg-amber-700">
                Criar Conta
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

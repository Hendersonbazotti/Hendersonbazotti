import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, FileText, Users, BarChart3, CheckCircle2, Building2,
  ArrowRight, Play, ClipboardCheck, AlertTriangle, Target
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import VejaPainelSection from '@/components/VejaPainelSection';

function NR1PaginaB2B() {
  const oqueFaz = [
    'Campanhas de avaliação psicossocial via link ou QR Code',
    'Respostas anônimas com regra de privacidade (k-anonimato)',
    'Dashboard em tempo real com taxa de resposta',
    'Ranking de riscos por setor, cargo e turno',
    'Plano de ação automático com responsáveis e prazos',
    'Trilha de evidências de todas as ações',
    'Exportação de dossiê PDF para auditoria',
  ];

  const porqueUtil = [
    'Demonstra que a empresa monitora riscos psicossociais',
    'Organiza evidências para fiscalização ou processos',
    'Identifica áreas críticas antes que virem problemas maiores',
    'Facilita a gestão de ações corretivas',
    'Cria histórico auditável de campanhas e decisões',
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="nr1-b2b-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="pt-24 pb-16 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 text-blue-400 rounded-full text-sm font-medium mb-6">
              <Shield className="h-4 w-4" />
              Gerenciamento de Riscos
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Conformidade NR-1 (Psicossocial) com Campanhas e Evidências
            </h1>
            <p className="text-xl text-slate-300 mb-8">
              A NR-1 exige gerenciamento de riscos ocupacionais, incluindo os psicossociais. 
              Nossa plataforma organiza campanhas, resultados e evidências em um processo auditável.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/demo?focus=nr1">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
                  <Play className="mr-2 h-5 w-5" />
                  Ver Demonstração
                </Button>
              </Link>
              <Link to="/so-nr1">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
                  Quero Apenas NR-1
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* O que a plataforma faz */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            O que a plataforma faz
          </h2>
          <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {oqueFaz.map((item, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-blue-400 mt-0.5 flex-shrink-0" />
                <span className="text-slate-300">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Por que é útil */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            Por que isso é útil para a empresa
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {porqueUtil.map((item, i) => (
              <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <Target className="h-6 w-6 text-blue-400 mb-3" />
                <p className="text-slate-300">{item}</p>
              </div>
            ))}
          </div>
          <p className="text-center text-slate-500 text-sm mt-8 max-w-2xl mx-auto">
            <strong>Nota:</strong> A plataforma oferece um processo auditável com evidências organizadas. 
            Isso demonstra diligência, mas não substitui assessoria jurídica específica.
          </p>
        </div>
      </section>

      {/* Para quem é */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            Para quem é
          </h2>
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-8">
              <Building2 className="h-8 w-8 text-blue-400 mb-4" />
              <h3 className="text-xl font-semibold text-white mb-4">Microempresas (até 10)</h3>
              <ul className="space-y-2 text-slate-400">
                <li>• Resultados agregados da empresa</li>
                <li>• Sem recorte por setor (privacidade)</li>
                <li>• Plano de ação geral</li>
                <li>• Dossiê simplificado</li>
              </ul>
            </div>
            <div className="bg-blue-500/10 border-2 border-blue-500/30 rounded-xl p-8">
              <Users className="h-8 w-8 text-blue-400 mb-4" />
              <h3 className="text-xl font-semibold text-white mb-4">PMEs (50+ colaboradores)</h3>
              <ul className="space-y-2 text-slate-300">
                <li>• Heatmap por setor e cargo</li>
                <li>• Ranking de áreas críticas</li>
                <li>• Planos de ação segmentados</li>
                <li>• Dossiê completo para auditoria</li>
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

      {/* CTA */}
      <section className="py-16 bg-blue-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Shield className="h-12 w-12 mx-auto mb-6 text-blue-200" />
          <h2 className="text-3xl font-bold text-white mb-4">
            Organize sua conformidade NR-1
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Campanhas, resultados e evidências em um só lugar
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/demo?focus=nr1">
              <Button size="lg" variant="secondary" className="text-blue-700">
                Ver Demonstração
              </Button>
            </Link>
            <Link to="/so-nr1">
              <Button size="lg" variant="outline" className="border-blue-400 text-white hover:bg-blue-700">
                Solicitar Proposta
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

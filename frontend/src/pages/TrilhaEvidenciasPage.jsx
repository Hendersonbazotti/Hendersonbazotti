import React from 'react';
import { Link } from 'react-router-dom';
import { 
  History, FileText, CheckCircle2, ArrowRight, Play, Download,
  Calendar, User, ClipboardCheck, Shield, Eye
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import VejaPainelSection from '@/components/VejaPainelSection';

function TrilhaEvidenciasPage() {
  const evidencias = [
    'Data e hora de criação de cada campanha',
    'Configuração da campanha (setores, cargos, turnos)',
    'Taxa de participação e respostas por grupo',
    'Resultados consolidados e ranking de riscos',
    'Plano de ação com responsáveis e prazos',
    'Registro de cada ação concluída (quem, quando)',
    'Assinatura digital do ciclo pelo responsável',
    'Anexos e documentos complementares',
  ];

  const passos = [
    { num: 1, titulo: 'Crie a campanha', desc: 'Sistema registra data, configuração e responsável' },
    { num: 2, titulo: 'Colete respostas', desc: 'Taxa de participação registrada em tempo real' },
    { num: 3, titulo: 'Gere o plano de ação', desc: 'Responsáveis e prazos vinculados ao resultado' },
    { num: 4, titulo: 'Execute as ações', desc: 'Marque como concluído com data e responsável' },
    { num: 5, titulo: 'Assine o ciclo', desc: 'Assinatura digital fecha o ciclo de evidências' },
  ];

  const pdfConteudo = [
    'Identificação da empresa e período',
    'Metodologia e questionário aplicado',
    'Taxa de participação geral e por grupo',
    'Resultados e classificação de risco',
    'Plano de ação com status de cada item',
    'Histórico de ações e responsáveis',
    'Assinatura digital e data de fechamento',
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="trilha-evidencias-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="pt-24 pb-16 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/10 text-teal-400 rounded-full text-sm font-medium mb-6">
              <History className="h-4 w-4" />
              Registro Completo
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Trilha de Evidências: O que Prova Execução e Acompanhamento
            </h1>
            <p className="text-xl text-slate-300 mb-8">
              Cada ação no sistema é registrada com data, hora e responsável. 
              Tudo exportável em PDF para apresentar em auditorias ou fiscalizações.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/demo?focus=evidencias">
                <Button size="lg" className="bg-teal-600 hover:bg-teal-700">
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

      {/* O que entra como evidência */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            O que entra como evidência
          </h2>
          <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {evidencias.map((item, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-teal-500/10 border border-teal-500/30 rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-teal-400 mt-0.5 flex-shrink-0" />
                <span className="text-slate-300">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Como funciona no painel */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            Como funciona no painel
          </h2>
          <div className="grid md:grid-cols-5 gap-4 max-w-5xl mx-auto">
            {passos.map((p) => (
              <div key={p.num} className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 text-center">
                <div className="w-10 h-10 bg-teal-600 rounded-full flex items-center justify-center text-white font-bold mx-auto mb-3">
                  {p.num}
                </div>
                <h3 className="font-semibold text-white mb-2 text-sm">{p.titulo}</h3>
                <p className="text-slate-400 text-xs">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* O que o PDF mostra */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="bg-gradient-to-br from-slate-700 to-slate-800 rounded-2xl p-8 lg:p-12 text-white border border-slate-600">
              <div className="flex items-center gap-3 mb-6">
                <Download className="h-8 w-8 text-teal-400" />
                <h2 className="text-2xl font-bold">O que o PDF/Dossiê mostra</h2>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {pdfConteudo.map((item, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <FileText className="h-4 w-4 text-teal-400 mt-1 flex-shrink-0" />
                    <span className="text-slate-300">{item}</span>
                  </div>
                ))}
              </div>
              <p className="text-slate-400 text-sm mt-6">
                O dossiê pode ser anexado ao PGR ou apresentado em auditorias e fiscalizações 
                como demonstração de que a empresa mantém um processo de gerenciamento de riscos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Veja o painel por dentro */}
      <VejaPainelSection 
        accentColor="teal"
        ctaLink="/demo?focus=evidencias"
        ctaText="Ver Demonstração"
        screenshots={[
          {
            src: '/screenshots/dashboard-evidencias.svg',
            alt: 'Linha do tempo de evidências',
            title: 'Linha do Tempo Completa',
            description: 'Cada ação registrada com data, hora e responsável. Histórico completo para apresentar em auditorias.'
          },
          {
            src: '/screenshots/dashboard-resultados.svg',
            alt: 'Geração de PDF',
            title: 'Dossiê PDF Completo',
            description: 'Exporte relatórios em PDF com todas as evidências: campanhas, resultados, ações executadas e assinaturas.'
          },
          {
            src: '/screenshots/dashboard-campanhas.svg',
            alt: 'Logs de auditoria',
            title: 'Trilha de Auditoria',
            description: 'Registro detalhado de todas as ações no sistema: criação, edição, exportação e fechamento de ciclos.'
          }
        ]}
      />

      {/* CTA */}
      <section className="py-16 bg-teal-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <History className="h-12 w-12 mx-auto mb-6 text-teal-200" />
          <h2 className="text-3xl font-bold text-white mb-4">
            Organize suas evidências
          </h2>
          <p className="text-xl text-teal-100 mb-8">
            Tudo registrado, tudo exportável
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/demo?focus=evidencias">
              <Button size="lg" variant="secondary" className="text-teal-700">
                Ver Demonstração
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button size="lg" variant="outline" className="border-teal-400 text-white hover:bg-teal-700">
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

export default TrilhaEvidenciasPage;

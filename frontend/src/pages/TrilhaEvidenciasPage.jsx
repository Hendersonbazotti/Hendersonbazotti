import React from 'react';
import { Link } from 'react-router-dom';
import { 
  History, FileText, CheckCircle2, ArrowRight, Play, Download,
  Calendar, User, ClipboardCheck, Shield, Eye, Sparkles, Lock, Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import VejaPainelSection from '@/components/VejaPainelSection';

function TrilhaEvidenciasPage() {
  const evidencias = [
    { icon: Calendar, texto: 'Data e hora de criação de cada campanha' },
    { icon: ClipboardCheck, texto: 'Configuração da campanha (setores, cargos, turnos)' },
    { icon: User, texto: 'Taxa de participação e respostas por grupo' },
    { icon: Eye, texto: 'Resultados consolidados e ranking de riscos' },
    { icon: FileText, texto: 'Plano de ação com responsáveis e prazos' },
    { icon: CheckCircle2, texto: 'Registro de cada ação concluída (quem, quando)' },
    { icon: Lock, texto: 'Assinatura digital do ciclo pelo responsável' },
    { icon: Download, texto: 'Anexos e documentos complementares' },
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

      {/* Hero Section */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900/30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-teal-500/10 via-transparent to-transparent" />
        
        {/* Decorative elements */}
        <div className="absolute top-32 left-10 w-72 h-72 bg-teal-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-500/10 border border-teal-500/20 mb-8">
              <History className="h-4 w-4 text-teal-400" />
              <span className="text-sm text-teal-300 font-medium">Registro Completo e Auditável</span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Trilha de Evidências
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-400">
                Prova de Execução
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-300 mb-6 max-w-3xl mx-auto">
              Cada ação no sistema é registrada com <span className="text-teal-400 font-medium">data, hora e responsável</span>. 
              Tudo exportável em PDF para apresentar em auditorias ou fiscalizações.
            </p>

            <p className="text-base text-slate-400 mb-10 max-w-2xl mx-auto">
              Demonstre diligência com um histórico completo de campanhas, resultados, 
              planos de ação e assinaturas digitais.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Link to="/demo?focus=evidencias">
                <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8 py-6 text-lg rounded-xl shadow-lg shadow-teal-500/25 hover:shadow-teal-500/40 transition-all">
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
                <Clock className="h-5 w-5 text-teal-500" />
                <span>Registro em tempo real</span>
              </div>
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-emerald-500" />
                <span>Assinatura digital</span>
              </div>
              <div className="flex items-center gap-2">
                <Download className="h-5 w-5 text-blue-500" />
                <span>Exportação PDF</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* O que entra como evidência */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              O que entra como evidência
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Todas as ações relevantes são registradas automaticamente
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-6xl mx-auto">
            {evidencias.map((item, i) => (
              <div key={i} className="group flex items-start gap-3 bg-slate-800/50 backdrop-blur rounded-xl p-5 border border-slate-700 hover:border-teal-500/50 transition-all">
                <div className="w-10 h-10 bg-teal-500/10 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                  <item.icon className="h-5 w-5 text-teal-400" />
                </div>
                <span className="text-slate-300 text-sm pt-2">{item.texto}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Como funciona no painel */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Como funciona no painel
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Um processo simples que garante registro completo
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-4 max-w-6xl mx-auto">
            {passos.map((p) => (
              <div key={p.num} className="relative bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-5 text-center">
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-10 h-10 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center text-white font-bold shadow-lg shadow-teal-500/30">
                  {p.num}
                </div>
                <div className="pt-4">
                  <h3 className="font-semibold text-white mb-2 text-sm">{p.titulo}</h3>
                  <p className="text-slate-400 text-xs">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* O que o PDF mostra */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="bg-gradient-to-br from-slate-800/80 to-teal-900/20 backdrop-blur rounded-2xl p-8 lg:p-12 text-white border border-teal-500/20">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-14 h-14 bg-teal-500/20 rounded-xl flex items-center justify-center">
                  <Download className="h-7 w-7 text-teal-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold">O que o PDF/Dossiê mostra</h2>
                  <p className="text-slate-400 text-sm">Documento completo para auditoria</p>
                </div>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4 mb-6">
                {pdfConteudo.map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-teal-400 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-300">{item}</span>
                  </div>
                ))}
              </div>
              
              <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700">
                <p className="text-slate-400 text-sm">
                  <span className="text-teal-400 font-medium">Dica:</span> O dossiê pode ser anexado ao PGR ou apresentado em auditorias e fiscalizações 
                  como demonstração de que a empresa mantém um processo de gerenciamento de riscos.
                </p>
              </div>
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

      {/* CTA Final */}
      <section className="py-20 bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-20 h-20 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-8">
            <History className="h-10 w-10" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Organize suas evidências
          </h2>
          <p className="text-xl text-teal-100 mb-10 max-w-2xl mx-auto">
            Tudo registrado, tudo exportável. Demonstre diligência em auditorias.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-4">
            <Link to="/registrar">
              <Button size="lg" className="bg-white text-teal-700 hover:bg-teal-50 px-8 py-6 text-lg rounded-xl shadow-xl">
                Cadastrar Empresa
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/demo?focus=evidencias">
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

export default TrilhaEvidenciasPage;

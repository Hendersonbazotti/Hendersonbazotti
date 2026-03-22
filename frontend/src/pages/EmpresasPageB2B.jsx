import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Stethoscope, Shield, FileText, Users, BarChart3, CheckCircle2,
  ArrowRight, Play, ClipboardCheck, History, Building2,
  Lock, Calendar, Phone, Heart, Clock, Sparkles, Award,
  ChevronDown, ChevronUp, Star, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const VIDEO_URL = 'https://customer-assets.emergentagent.com/job_39b12a79-4dd9-4861-9178-8d8f87440b14/artifacts/ee1lsl3m_NR-1_SOCIAL__Cuidado_e_Risco.mp4';

function EmpresasPageB2B() {
  const [openFaq, setOpenFaq] = useState(null);
  const [showVideo, setShowVideo] = useState(false);

  const passos = [
    { num: 1, titulo: 'Cadastre a estrutura', desc: 'Setores, cargos, turnos e colaboradores' },
    { num: 2, titulo: 'Crie a campanha NR-1', desc: 'Baseline, pulso ou pós-ação' },
    { num: 3, titulo: 'Envie o link ou QR', desc: 'Colaboradores respondem anonimamente' },
    { num: 4, titulo: 'Acompanhe em tempo real', desc: 'Dashboard com taxa de resposta e riscos' },
    { num: 5, titulo: 'Gere o plano de ação', desc: 'Responsáveis, prazos e acompanhamento' },
    { num: 6, titulo: 'Exporte o dossiê', desc: 'Evidências, assinaturas e PDF para auditoria' },
  ];

  const beneficios = [
    { icon: Stethoscope, titulo: 'Telemedicina 24/7', desc: 'Clínico geral + pediatria para colaboradores e familiares' },
    { icon: Shield, titulo: 'Conformidade NR-1', desc: 'Campanhas de riscos psicossociais via link ou QR Code' },
    { icon: ClipboardCheck, titulo: 'Plano de Ação', desc: 'Responsáveis, prazos e acompanhamento estruturado' },
    { icon: History, titulo: 'Trilha de Evidências', desc: 'Registro de todas as ações com data e responsável' },
    { icon: FileText, titulo: 'Dossiê Exportável', desc: 'PDF completo para auditoria e fiscalização' },
    { icon: Lock, titulo: 'Privacidade Garantida', desc: 'Anonimato com k-anonimato (N mínimo por grupo)' },
  ];

  const destaques = [
    { icon: Clock, texto: 'Atendimento 24 horas' },
    { icon: Users, texto: '+1.400 médicos' },
    { icon: Heart, texto: 'Pediatra sempre disponível' },
    { icon: Award, texto: 'Receita digital válida' },
  ];

  const faqItems = [
    { q: 'A plataforma garante blindagem jurídica?', a: 'A plataforma oferece um processo auditável com evidências organizadas. Isso demonstra que a empresa adotou medidas de gerenciamento de riscos psicossociais, mas não substitui assessoria jurídica específica.' },
    { q: 'Como funciona o anonimato dos colaboradores?', a: 'Aplicamos regra de privacidade (k-anonimato): só mostramos resultados por setor/cargo quando há no mínimo 5 respostas no grupo. Grupos menores aparecem apenas no agregado geral.' },
    { q: 'Posso contratar apenas o módulo NR-1?', a: 'Sim! Temos uma opção específica para quem precisa apenas da conformidade NR-1, sem a telemedicina. Acesse a página "Quero apenas NR-1" para solicitar uma proposta.' },
    { q: 'Quais tipos de campanha posso criar?', a: 'Baseline (primeira avaliação), Pulso (monitoramento periódico) e Pós-Ação (após implementar melhorias). Você pode criar quantas campanhas precisar.' },
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="empresas-b2b-page">
      <PublicNavbar />

      {/* Hero Section - Full Width Professional */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900/30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-teal-500/10 via-transparent to-transparent" />
        
        {/* Decorative elements */}
        <div className="absolute top-32 left-10 w-72 h-72 bg-teal-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-500/10 border border-teal-500/20 mb-8">
              <Sparkles className="h-4 w-4 text-teal-400" />
              <span className="text-sm text-teal-300 font-medium">Telemedicina + Conformidade NR-1 em uma só plataforma</span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Cuide dos seus colaboradores.
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-blue-400">
                Proteja sua empresa.
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-300 mb-8 max-w-2xl mx-auto">
              Telemedicina 24/7 com mais de 1.400 médicos e plataforma completa de conformidade NR-1 
              para riscos psicossociais. Tudo em um só lugar.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Link to="/registrar">
                <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8 py-6 text-lg rounded-xl shadow-lg shadow-teal-500/25 hover:shadow-teal-500/40 transition-all">
                  Cadastrar Minha Empresa
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/demo">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800 px-8 py-6 text-lg rounded-xl">
                  <Play className="mr-2 h-5 w-5" />
                  Ver Demonstração
                </Button>
              </Link>
            </div>

            {/* Highlights */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
              {destaques.map((d, i) => (
                <div key={i} className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
                  <d.icon className="h-5 w-5 text-teal-400" />
                  <span className="text-sm text-slate-300">{d.texto}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="py-6 bg-slate-800/50 border-y border-slate-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap justify-center items-center gap-8 text-slate-400 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              <span>Conforme NR-1 2024</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-500" />
              <span>LGPD Compliant</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-purple-500" />
              <span>Dados criptografados</span>
            </div>
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-yellow-500" />
              <span>+500 empresas atendidas</span>
            </div>
          </div>
        </div>
      </section>

      {/* Seção de Vídeo */}
      <section className="py-16 bg-gradient-to-b from-slate-900 to-slate-800" data-testid="video-section">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Vídeo de Apresentação
          </h2>
          <p className="text-lg text-slate-400 mb-8 max-w-2xl mx-auto">
            Entenda em poucos minutos como a NR-1 SOCIAL pode transformar a gestão de saúde ocupacional da sua empresa
          </p>
          
          {!showVideo ? (
            <button
              onClick={() => setShowVideo(true)}
              className="relative group cursor-pointer mx-auto block w-full max-w-3xl"
              data-testid="video-play-button"
            >
              <div 
                className="relative w-full rounded-2xl overflow-hidden border-2 border-slate-700 group-hover:border-teal-500 transition-all shadow-2xl"
                style={{ paddingBottom: '56.25%' }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-teal-900/50 via-slate-800 to-slate-900" />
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
                className="mt-4 text-slate-400 hover:text-white text-sm flex items-center gap-2 mx-auto"
              >
                <X className="w-4 h-4" /> Fechar vídeo
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Benefícios */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Tudo o que sua empresa precisa
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Telemedicina + Conformidade NR-1 integrados para facilitar a gestão e proteger sua empresa
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {beneficios.map((b, i) => (
              <div key={i} className="group bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700 hover:border-teal-500/50 transition-all hover:shadow-lg hover:shadow-teal-500/5">
                <div className="w-14 h-14 bg-gradient-to-br from-teal-500/20 to-blue-500/20 rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                  <b.icon className="h-7 w-7 text-teal-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">{b.titulo}</h3>
                <p className="text-slate-400">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Como Funciona */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Como funciona na prática
            </h2>
            <p className="text-lg text-slate-400">
              Do cadastro ao dossiê em 6 passos simples
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {passos.map((p) => (
              <div key={p.num} className="relative bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
                <div className="absolute -top-4 -left-2 w-12 h-12 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-teal-500/30">
                  {p.num}
                </div>
                <div className="pt-4">
                  <h3 className="text-lg font-semibold text-white mb-2">{p.titulo}</h3>
                  <p className="text-slate-400">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Páginas em Destaque */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Explore nossos recursos
            </h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <Link to="/trilha-evidencias" className="group bg-gradient-to-br from-teal-600 to-teal-700 rounded-2xl p-8 text-white hover:shadow-xl hover:shadow-teal-500/20 transition-all hover:-translate-y-1">
              <History className="h-10 w-10 mb-5" />
              <h3 className="text-xl font-semibold mb-3">Trilha de Evidências</h3>
              <p className="text-teal-100 mb-5">Saiba como cada ação é registrada e como exportar o dossiê completo para auditoria.</p>
              <span className="flex items-center text-sm font-medium group-hover:gap-2 transition-all">
                Saiba mais <ArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>

            <Link to="/privacidade-lgpd" className="group bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-8 text-white hover:shadow-xl hover:shadow-blue-500/20 transition-all hover:-translate-y-1">
              <Lock className="h-10 w-10 mb-5" />
              <h3 className="text-xl font-semibold mb-3">Privacidade & LGPD</h3>
              <p className="text-blue-100 mb-5">Como garantimos o anonimato dos colaboradores com k-anonimato e conformidade total.</p>
              <span className="flex items-center text-sm font-medium group-hover:gap-2 transition-all">
                Saiba mais <ArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>

            <Link to="/periodicidade" className="group bg-gradient-to-br from-purple-600 to-purple-700 rounded-2xl p-8 text-white hover:shadow-xl hover:shadow-purple-500/20 transition-all hover:-translate-y-1">
              <Calendar className="h-10 w-10 mb-5" />
              <h3 className="text-xl font-semibold mb-3">Periodicidade & Ciclos</h3>
              <p className="text-purple-100 mb-5">Baseline, pulso e pós-ação: quando e como reavaliar sua equipe de forma estratégica.</p>
              <span className="flex items-center text-sm font-medium group-hover:gap-2 transition-all">
                Saiba mais <ArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Para quem é ideal */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Para quais empresas é ideal?
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-8 border border-slate-700">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-teal-500/20 rounded-xl flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-teal-400" />
                </div>
                <h3 className="text-xl font-semibold text-white">Microempresas (até 10)</h3>
              </div>
              <ul className="space-y-4 text-slate-300">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Precisa de conformidade com custo acessível</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Quer benefício de telemedicina para reter talentos</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Resultados agregados (sem recorte por setor)</span>
                </li>
              </ul>
            </div>

            <div className="bg-gradient-to-br from-slate-800/80 to-teal-900/30 backdrop-blur rounded-2xl p-8 border border-teal-500/30 shadow-lg shadow-teal-500/5">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <Users className="h-6 w-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white">PMEs (50+ colaboradores)</h3>
                  <span className="text-xs text-teal-400 font-medium">RECOMENDADO</span>
                </div>
              </div>
              <ul className="space-y-4 text-slate-300">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Dashboard com heatmap por setor e cargo</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Planos de ação segmentados por área</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Dossiê completo para auditorias complexas</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Demonstração */}
      <section className="py-20 bg-gradient-to-br from-teal-600 via-teal-700 to-blue-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-20 h-20 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-8">
            <Play className="h-10 w-10" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Veja o painel funcionando
          </h2>
          <p className="text-xl text-teal-100 mb-10 max-w-2xl mx-auto">
            Demonstração interativa com dados fictícios para você explorar todas as funcionalidades antes de contratar
          </p>
          <Link to="/demo">
            <Button size="lg" className="bg-white text-teal-700 hover:bg-teal-50 px-8 py-6 text-lg rounded-xl shadow-xl">
              <Play className="mr-2 h-5 w-5" />
              Ver Demonstração Completa
            </Button>
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Perguntas Frequentes
            </h2>
          </div>

          <div className="space-y-4">
            {faqItems.map((item, i) => (
              <div key={i} className="border border-slate-700 rounded-xl overflow-hidden">
                <button
                  className="w-full px-6 py-5 text-left flex items-center justify-between bg-slate-800/50 hover:bg-slate-800 transition-colors"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className="font-medium text-white pr-4">{item.q}</span>
                  {openFaq === i ? (
                    <ChevronUp className="h-5 w-5 text-teal-400 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-slate-400 flex-shrink-0" />
                  )}
                </button>
                {openFaq === i && (
                  <div className="px-6 py-5 bg-slate-800 border-t border-slate-700">
                    <p className="text-slate-300 leading-relaxed">{item.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 bg-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Pronto para começar?
          </h2>
          <p className="text-xl text-slate-300 mb-10">
            Telemedicina + Conformidade NR-1 integrados em uma única plataforma
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-4">
            <Link to="/registrar">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600 px-8 py-6 text-lg rounded-xl">
                Cadastrar Empresa
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-700 px-8 py-6 text-lg rounded-xl">
                <Phone className="mr-2 h-5 w-5" />
                Falar com Especialista
              </Button>
            </Link>
            <Link to="/so-nr1">
              <Button size="lg" variant="ghost" className="text-slate-300 hover:text-white px-8 py-6 text-lg">
                Quero Apenas NR-1
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default EmpresasPageB2B;

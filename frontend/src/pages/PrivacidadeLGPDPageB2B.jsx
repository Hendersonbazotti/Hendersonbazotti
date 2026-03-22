import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Lock, Shield, Users, Eye, CheckCircle2, ArrowRight, Play,
  EyeOff, FileText, AlertTriangle, Sparkles, UserX, Database
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import VejaPainelSection from '@/components/VejaPainelSection';

function PrivacidadeLGPDPageB2B() {
  const comoProtegemos = [
    { icon: EyeOff, texto: 'Respostas são anônimas — não vinculamos resposta a colaborador' },
    { icon: Users, texto: 'Regra de N mínimo: só mostramos resultados por grupo se houver pelo menos 5 respostas' },
    { icon: Shield, texto: 'Grupos com menos de 5 respostas aparecem apenas no agregado geral' },
    { icon: Database, texto: 'Nenhum dado sensível é coletado ou armazenado' },
    { icon: UserX, texto: 'Colaborador não precisa se identificar para responder' },
    { icon: Lock, texto: 'RH nunca vê respostas individuais' },
  ];

  const porqueImportante = [
    { icon: CheckCircle2, texto: 'Colaboradores respondem com honestidade quando sabem que é anônimo' },
    { icon: Eye, texto: 'A empresa obtém dados reais sobre clima e riscos' },
    { icon: Shield, texto: 'Conformidade com LGPD e boas práticas de privacidade' },
    { icon: Users, texto: 'Confiança dos colaboradores no processo' },
    { icon: FileText, texto: 'Resultados mais precisos e acionáveis' },
  ];

  const transparencia = [
    'Total de respostas por grupo (sem identificação)',
    'Percentuais e médias agregadas',
    'Classificação de risco por área (se N ≥ 5)',
    'Plano de ação baseado em dados agregados',
    'Histórico de campanhas e ciclos',
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="privacidade-lgpd-page">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-purple-900/30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-500/10 via-transparent to-transparent" />
        
        {/* Decorative elements */}
        <div className="absolute top-32 left-10 w-72 h-72 bg-purple-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-pink-500/5 rounded-full blur-3xl" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 mb-8">
              <Lock className="h-4 w-4 text-purple-400" />
              <span className="text-sm text-purple-300 font-medium">Privacidade & Conformidade</span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Privacidade e LGPD
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                Na Prática
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-300 mb-6 max-w-3xl mx-auto">
              Entenda como garantimos que as respostas dos colaboradores permaneçam <span className="text-purple-400 font-medium">100% anônimas</span> 
              e como aplicamos regras de privacidade para proteger grupos pequenos.
            </p>

            <p className="text-base text-slate-400 mb-10 max-w-2xl mx-auto">
              Utilizamos k-anonimato para garantir que nenhum colaborador seja identificado, 
              mesmo indiretamente, através dos resultados.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Link to="/demo?focus=privacidade">
                <Button size="lg" className="bg-purple-500 hover:bg-purple-600 text-white px-8 py-6 text-lg rounded-xl shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all">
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
                <Lock className="h-5 w-5 text-purple-500" />
                <span>100% Anônimo</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-pink-500" />
                <span>LGPD Compliant</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-500" />
                <span>K-anonimato</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Como protegemos */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Como protegemos o anonimato
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Múltiplas camadas de proteção para garantir privacidade total
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl mx-auto">
            {comoProtegemos.map((item, i) => (
              <div key={i} className="group flex items-start gap-4 bg-slate-800/50 backdrop-blur rounded-xl p-5 border border-slate-700 hover:border-purple-500/50 transition-all">
                <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                  <item.icon className="h-5 w-5 text-purple-400" />
                </div>
                <span className="text-slate-300 text-sm pt-2">{item.texto}</span>
              </div>
            ))}
          </div>

          {/* Destaque k-anonimato */}
          <div className="mt-10 max-w-3xl mx-auto">
            <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 rounded-2xl p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="h-6 w-6 text-yellow-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-2 text-lg">
                    Regra de N mínimo (k-anonimato)
                  </h3>
                  <p className="text-slate-300">
                    Se um setor, cargo ou turno tem menos de 5 respostas, os resultados daquele 
                    grupo específico ficam ocultos. Isso evita que seja possível inferir quem 
                    respondeu o quê. Os dados ainda contam no resultado geral da empresa.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Por que é importante */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Por que isso é importante
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Privacidade gera confiança, confiança gera dados reais
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {porqueImportante.map((item, i) => (
              <div key={i} className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-6 hover:border-purple-500/30 transition-colors">
                <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center mb-4">
                  <item.icon className="h-6 w-6 text-purple-400" />
                </div>
                <p className="text-slate-300">{item.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transparência no relatório */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="bg-gradient-to-br from-slate-800/80 to-purple-900/20 backdrop-blur border border-purple-500/20 rounded-2xl p-8 lg:p-10">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-14 h-14 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <Eye className="h-7 w-7 text-purple-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">O que sempre aparece no relatório</h2>
                  <p className="text-slate-400 text-sm">Transparência com privacidade</p>
                </div>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4 mb-6">
                {transparencia.map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-400 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-300">{item}</span>
                  </div>
                ))}
              </div>
              
              <div className="bg-slate-900/50 rounded-xl p-4 border border-slate-700">
                <p className="text-slate-400 text-sm">
                  <span className="text-purple-400 font-medium">Resultado:</span> O RH tem visibilidade do que precisa para agir, sem comprometer a privacidade individual dos colaboradores.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Veja o painel por dentro */}
      <VejaPainelSection 
        accentColor="purple"
        ctaLink="/demo?focus=privacidade"
        ctaText="Ver Como Funciona"
        screenshots={[
          {
            src: '/screenshots/dashboard-privacidade.svg',
            alt: 'Configuração de privacidade',
            title: 'Configuração de N Mínimo',
            description: 'Defina quantas respostas são necessárias para exibir resultados por grupo. Padrão: 5 respostas.'
          },
          {
            src: '/screenshots/dashboard-resultados.svg',
            alt: 'Resultado agregado',
            title: 'Resultados Agregados',
            description: 'Quando um grupo tem menos respostas que o N mínimo, os dados são incluídos apenas no resultado geral.'
          },
          {
            src: '/screenshots/dashboard-campanhas.svg',
            alt: 'Modo microempresa',
            title: 'Modo Microempresa',
            description: 'Para empresas com até 10 colaboradores, o sistema sugere automaticamente o modo agregado.'
          }
        ]}
      />

      {/* CTA Final */}
      <section className="py-20 bg-gradient-to-br from-purple-600 via-purple-700 to-pink-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-20 h-20 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-8">
            <Lock className="h-10 w-10" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Privacidade de verdade
          </h2>
          <p className="text-xl text-purple-100 mb-10 max-w-2xl mx-auto">
            Respostas anônimas, resultados confiáveis. Conformidade com LGPD garantida.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-4">
            <Link to="/registrar">
              <Button size="lg" className="bg-white text-purple-700 hover:bg-purple-50 px-8 py-6 text-lg rounded-xl shadow-xl">
                Cadastrar Empresa
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/demo?focus=privacidade">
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

export default PrivacidadeLGPDPageB2B;

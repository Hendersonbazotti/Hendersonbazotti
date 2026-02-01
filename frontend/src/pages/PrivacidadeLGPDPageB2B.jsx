import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Lock, Shield, Users, Eye, CheckCircle2, ArrowRight, Play,
  EyeOff, FileText, AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import VejaPainelSection from '@/components/VejaPainelSection';

function PrivacidadeLGPDPageB2B() {
  const comoProtegemos = [
    'Respostas são anônimas — não vinculamos resposta a colaborador',
    'Regra de N mínimo: só mostramos resultados por grupo se houver pelo menos 5 respostas',
    'Grupos com menos de 5 respostas aparecem apenas no agregado geral',
    'Nenhum dado sensível é coletado ou armazenado',
    'Colaborador não precisa se identificar para responder',
    'RH nunca vê respostas individuais',
  ];

  const porqueImportante = [
    'Colaboradores respondem com honestidade quando sabem que é anônimo',
    'A empresa obtém dados reais sobre clima e riscos',
    'Conformidade com LGPD e boas práticas de privacidade',
    'Confiança dos colaboradores no processo',
    'Resultados mais precisos e acionáveis',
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

      {/* Hero */}
      <section className="pt-24 pb-16 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/10 text-purple-400 rounded-full text-sm font-medium mb-6">
              <Lock className="h-4 w-4" />
              Privacidade
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Privacidade, Anonimato e LGPD (na prática)
            </h1>
            <p className="text-xl text-slate-300 mb-8">
              Entenda como garantimos que as respostas dos colaboradores permaneçam anônimas 
              e como aplicamos regras de privacidade para proteger grupos pequenos.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/demo?focus=privacidade">
                <Button size="lg" className="bg-purple-600 hover:bg-purple-700">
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

      {/* Como protegemos */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            Como protegemos o anonimato
          </h2>
          <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {comoProtegemos.map((item, i) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                <EyeOff className="h-5 w-5 text-purple-400 mt-0.5 flex-shrink-0" />
                <span className="text-slate-300">{item}</span>
              </div>
            ))}
          </div>

          {/* Destaque k-anonimato */}
          <div className="mt-8 max-w-2xl mx-auto bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-6 w-6 text-yellow-400 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-white mb-2">
                  Regra de N mínimo (k-anonimato)
                </h3>
                <p className="text-slate-300 text-sm">
                  Se um setor, cargo ou turno tem menos de 5 respostas, os resultados daquele 
                  grupo específico ficam ocultos. Isso evita que seja possível inferir quem 
                  respondeu o quê. Os dados ainda contam no resultado geral da empresa.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Por que é importante */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">
            Por que isso é importante
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {porqueImportante.map((item, i) => (
              <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <Shield className="h-6 w-6 text-purple-400 mb-3" />
                <p className="text-slate-300">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transparência no relatório */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-white mb-8 text-center">
              O que sempre aparece no relatório
            </h2>
            <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8">
              <div className="flex items-center gap-2 mb-6">
                <Eye className="h-6 w-6 text-purple-400" />
                <span className="font-semibold text-white">Transparência com privacidade</span>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {transparencia.map((item, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-400 mt-1 flex-shrink-0" />
                    <span className="text-slate-300">{item}</span>
                  </div>
                ))}
              </div>
              <p className="text-slate-500 text-sm mt-6">
                O RH tem visibilidade do que precisa para agir, sem comprometer a privacidade individual.
              </p>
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

      {/* CTA */}
      <section className="py-16 bg-purple-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Lock className="h-12 w-12 mx-auto mb-6 text-purple-200" />
          <h2 className="text-3xl font-bold text-white mb-4">
            Privacidade de verdade
          </h2>
          <p className="text-xl text-purple-100 mb-8">
            Respostas anônimas, resultados confiáveis
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/demo?focus=privacidade">
              <Button size="lg" variant="secondary" className="text-purple-700">
                Ver Demonstração
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button size="lg" variant="outline" className="border-purple-400 text-white hover:bg-purple-700">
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

export default PrivacidadeLGPDPageB2B;

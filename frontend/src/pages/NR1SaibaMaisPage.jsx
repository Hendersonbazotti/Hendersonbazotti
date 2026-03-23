import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, AlertTriangle, Building2, Users, ClipboardCheck,
  FileText, CheckCircle2, ArrowRight, Phone, Play, Calculator,
  Brain, Heart, Clock, Target, BookOpen, Lock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

function NR1SaibaMaisPage() {
  const riscosExemplos = [
    'Excesso de demanda e metas irrealistas',
    'Falta de controle e autonomia no trabalho',
    'Conflitos, assédio e comunicação agressiva',
    'Baixo apoio da liderança',
    'Jornadas e turnos que desorganizam o descanso',
    'Insegurança e ambiente hostil'
  ];

  const deveresEmpresa = [
    'Identificar e avaliar riscos (incluindo psicossociais quando aplicável)',
    'Consultar trabalhadores (ex.: pesquisa por link no celular)',
    'Planejar e executar ações preventivas/corretivas (plano de ação)',
    'Acompanhar se as ações funcionaram (eficácia / risco residual)',
    'Registrar evidências e manter documentos organizados para inspeção',
    'Disponibilizar informações e orientar equipes e lideranças'
  ];

  const papelColaborador = [
    'Participar das consultas e pesquisas quando solicitadas',
    'Sinalizar dificuldades e situações de risco pelos canais disponíveis',
    'Cumprir orientações e treinamentos de segurança e conduta',
    'Colaborar para um ambiente respeitoso e seguro'
  ];

  const passosConformidade = [
    { num: 1, titulo: 'Configurar estrutura', desc: 'Setores, cargos e turnos da empresa' },
    { num: 2, titulo: 'Aplicar diagnóstico', desc: 'Campanha psicossocial (baseline)' },
    { num: 3, titulo: 'Gerar relatório', desc: 'Identificar e priorizar riscos' },
    { num: 4, titulo: 'Plano de ação', desc: 'Responsáveis, prazos e evidências' },
    { num: 5, titulo: 'Reavaliar', desc: 'Pulso pós-ação e histórico contínuo' }
  ];

  const entregasDrLine = [
    'Campanhas NR-1 com envio por link e QR Code',
    'Respostas anônimas com resultados por setor',
    'Relatórios PDF padronizados com taxa de adesão',
    'Plano de ação com responsáveis, prazos e anexos',
    'Evidências e validação com assinatura digital',
    'Dossiê exportável para auditoria e fiscalização'
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="nr1-saiba-mais-page">
      <PublicNavbar />

      {/* HERO */}
      <section className="pt-24 pb-16 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-teal-500/10 border border-teal-500/30 rounded-full px-4 py-2 mb-6">
              <Shield className="w-5 h-5 text-teal-400" />
              <span className="text-teal-400 font-medium">Conformidade NR-1</span>
            </div>
            
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
              NR-1: o que sua empresa precisa fazer na prática
            </h1>
            
            <p className="text-xl text-slate-300 max-w-3xl mx-auto mb-8">
              A NR-1 exige gestão de riscos ocupacionais — incluindo riscos psicossociais — 
              com plano de ação, acompanhamento e registros organizados.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/demo?tab=nr1">
                <Button size="lg" className="bg-teal-600 hover:bg-teal-700 text-white w-full sm:w-auto">
                  <Play className="w-5 h-5 mr-2" />
                  Ver demonstração NR-1
                </Button>
              </Link>
              <Link to="/quero-contato">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800 w-full sm:w-auto">
                  <Phone className="w-5 h-5 mr-2" />
                  Falar com especialista
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* O que é a NR-1 */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="bg-teal-500/20 p-3 rounded-xl flex-shrink-0">
              <BookOpen className="w-8 h-8 text-teal-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">O que é a NR-1?</h2>
              <p className="text-slate-300 leading-relaxed">
                A NR-1 é a norma que estrutura o <strong className="text-white">Gerenciamento de Riscos Ocupacionais (GRO)</strong>. 
                Ela determina que as empresas façam avaliação de riscos, implementem medidas preventivas, 
                acompanhem resultados e mantenham registro documental. O objetivo é reduzir adoecimento, 
                acidentes, conflitos internos e riscos legais para a organização.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Riscos Psicossociais */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="bg-amber-500/20 p-3 rounded-xl flex-shrink-0">
              <Brain className="w-8 h-8 text-amber-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">O que são riscos psicossociais?</h2>
              <p className="text-slate-300 mb-6">
                Riscos psicossociais são fatores do trabalho que podem afetar a saúde mental e o bem-estar, 
                como pressão excessiva, assédio, falta de apoio e jornadas desorganizadas.
              </p>
              
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <p className="text-sm text-slate-400 uppercase tracking-wider mb-4">Exemplos comuns:</p>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {riscosExemplos.map((risco, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-1" />
                      <span className="text-slate-300 text-sm">{risco}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Deveres da Empresa */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="bg-blue-500/20 p-3 rounded-xl flex-shrink-0">
              <Building2 className="w-8 h-8 text-blue-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">O que é dever da empresa</h2>
              
              <ul className="space-y-3">
                {deveresEmpresa.map((dever, idx) => (
                  <li key={idx} className="flex items-start gap-3 bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                    <CheckCircle2 className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-300">{dever}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Papel do Colaborador */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="bg-green-500/20 p-3 rounded-xl flex-shrink-0">
              <Users className="w-8 h-8 text-green-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">O papel do colaborador</h2>
              
              <ul className="space-y-3">
                {papelColaborador.map((papel, idx) => (
                  <li key={idx} className="flex items-start gap-3 bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                    <Heart className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-300">{papel}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Como Cumprir - 5 Passos */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-white mb-2">Como cumprir com organização e evidências</h2>
            <p className="text-slate-400">5 passos para conformidade NR-1</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {passosConformidade.map((passo, idx) => (
              <div key={idx} className="relative">
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-center h-full">
                  <div className="w-10 h-10 bg-teal-500 rounded-full flex items-center justify-center text-white font-bold mx-auto mb-3">
                    {passo.num}
                  </div>
                  <h3 className="text-white font-semibold mb-1 text-sm">{passo.titulo}</h3>
                  <p className="text-slate-400 text-xs">{passo.desc}</p>
                </div>
                {idx < 4 && (
                  <div className="hidden md:block absolute top-1/2 -right-2 transform -translate-y-1/2 z-10">
                    <ArrowRight className="w-4 h-4 text-teal-500" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Por que o Digital Ajuda */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="bg-purple-500/20 p-3 rounded-xl flex-shrink-0">
              <Lock className="w-8 h-8 text-purple-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">Por que o digital ajuda na fiscalização</h2>
              <div className="space-y-4 text-slate-300">
                <p>
                  A fiscalização pode solicitar comprovação de gestão e registros a qualquer momento. 
                  Ter relatórios, plano de ação e evidências centralizados em um sistema facilita a auditoria 
                  e demonstra comprometimento com a conformidade.
                </p>
                <p>
                  O importante é demonstrar <strong className="text-white">processo contínuo</strong>: 
                  diagnóstico → ação → evidência → reavaliação.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* O que a NR-1 SOCIAL Entrega */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start gap-4 mb-6">
            <div className="bg-teal-500/20 p-3 rounded-xl flex-shrink-0">
              <Target className="w-8 h-8 text-teal-400" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white mb-4">O que a plataforma NR-1 SOCIAL entrega</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {entregasDrLine.map((entrega, idx) => (
                  <div key={idx} className="flex items-start gap-3 bg-teal-500/10 border border-teal-500/30 rounded-lg p-4">
                    <CheckCircle2 className="w-5 h-5 text-teal-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-300 text-sm">{entrega}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-teal-600/20 to-teal-500/10 border border-teal-500/30 rounded-2xl p-8 md:p-12 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">Quer ver funcionando?</h2>
            <p className="text-slate-300 mb-8 max-w-xl mx-auto">
              Veja como a plataforma NR-1 SOCIAL organiza todo o processo de conformidade NR-1 
              da sua empresa em um único lugar.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/demo?tab=nr1">
                <Button size="lg" className="bg-teal-600 hover:bg-teal-700 text-white w-full sm:w-auto">
                  <Play className="w-5 h-5 mr-2" />
                  Ver demonstração NR-1
                </Button>
              </Link>
              <Link to="/precos">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800 w-full sm:w-auto">
                  <Calculator className="w-5 h-5 mr-2" />
                  Simular preço
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800 w-full sm:w-auto">
                  Criar conta / Acesso
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Aviso Legal */}
      <section className="pb-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-slate-500 text-sm">
            Conteúdo informativo. A empresa deve adaptar o plano às suas rotinas e contexto específico.
          </p>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default NR1SaibaMaisPage;

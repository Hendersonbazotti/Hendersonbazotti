import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Stethoscope, Shield, FileText, Users, BarChart3, CheckCircle2,
  ArrowRight, Play, ClipboardCheck, History, Building2, Calculator,
  Lock, Calendar, Download, Eye, MessageSquare, Phone, Zap,
  Target, TrendingUp, HelpCircle, ChevronDown, ChevronUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

function EmpresasPageB2B() {
  const [colaboradores, setColaboradores] = useState(10);
  const [openFaq, setOpenFaq] = useState(null);

  const calcularPreco = (num) => Math.max(149.50, num * 29.90);
  const valorMensal = calcularPreco(colaboradores);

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

  const faqItems = [
    { q: 'Como funciona o mínimo de R$ 149,50?', a: 'O valor mínimo mensal é R$ 149,50, equivalente a até 5 colaboradores. A partir de 6 colaboradores, o valor é calculado multiplicando R$ 29,90 pelo número total.' },
    { q: 'A plataforma garante blindagem jurídica?', a: 'A plataforma oferece um processo auditável com evidências organizadas. Isso demonstra que a empresa adotou medidas de gerenciamento de riscos psicossociais, mas não substitui assessoria jurídica específica.' },
    { q: 'Como funciona o anonimato dos colaboradores?', a: 'Aplicamos regra de privacidade (k-anonimato): só mostramos resultados por setor/cargo quando há no mínimo 5 respostas no grupo. Grupos menores aparecem apenas no agregado geral.' },
    { q: 'Posso contratar apenas o módulo NR-1?', a: 'Sim! Temos uma opção específica para quem precisa apenas da conformidade NR-1, sem a telemedicina. Acesse a página "Quero apenas NR-1" para solicitar uma proposta.' },
    { q: 'Quais tipos de campanha posso criar?', a: 'Baseline (primeira avaliação), Pulso (monitoramento periódico) e Pós-Ação (após implementar melhorias). Você pode criar quantas campanhas precisar.' },
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="empresas-b2b-page">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="pt-24 pb-16 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-4xl lg:text-5xl font-bold text-white leading-tight mb-6">
                Dr. Line Telemedicina Empresarial + Conformidade NR-1
              </h1>
              <p className="text-xl text-slate-300 mb-4">
                Benefícios para os colaboradores. Segurança e evidências para a empresa.
              </p>
              
              {/* Preço Âncora */}
              <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700 mb-6">
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-4xl font-bold text-teal-400">R$ 29,90</span>
                  <span className="text-slate-400">por colaborador/mês</span>
                </div>
                <p className="text-sm text-slate-500">
                  Mínimo mensal: R$ 149,50 (até 5 colaboradores)
                </p>
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap gap-3">
                <a href="#simulador">
                  <Button size="lg" className="bg-teal-600 hover:bg-teal-700">
                    <Calculator className="mr-2 h-5 w-5" />
                    Simular Preço
                  </Button>
                </a>
                <Link to="/quero-contato">
                  <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
                    Solicitar Acesso
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>
              <div className="flex flex-wrap gap-3 mt-3">
                <Link to="/so-nr1">
                  <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white">
                    Quero apenas NR-1 (receber proposta)
                  </Button>
                </Link>
                <Link to="/demo">
                  <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white">
                    <Play className="mr-1 h-4 w-4" />
                    Ver demonstração do painel
                  </Button>
                </Link>
              </div>
            </div>

            {/* Simulador */}
            <div id="simulador" className="bg-slate-800/50 backdrop-blur rounded-2xl p-8 border border-slate-700">
              <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
                <Calculator className="h-6 w-6 text-teal-400" />
                Simulador de Preço
              </h3>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Número de colaboradores
                </label>
                <Input
                  type="number"
                  min="5"
                  max="500"
                  value={colaboradores}
                  onChange={(e) => {
                    const val = Math.max(5, Math.min(500, parseInt(e.target.value) || 5));
                    setColaboradores(val);
                  }}
                  className="text-2xl font-semibold text-center h-14 bg-slate-700 border-slate-600 text-white"
                />
                <input
                  type="range"
                  min="5"
                  max="500"
                  step={1}
                  value={colaboradores}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    console.log('Slider:', val);
                    setColaboradores(val);
                  }}
                  className="w-full mt-3 h-3 rounded-lg appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, #14b8a6 0%, #14b8a6 ${((colaboradores - 5) / 495) * 100}%, #475569 ${((colaboradores - 5) / 495) * 100}%, #475569 100%)`
                  }}
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1">
                  <span>5</span>
                  <span>100</span>
                  <span>250</span>
                  <span>500</span>
                </div>
              </div>

              <div className="bg-teal-500/10 border-2 border-teal-500/50 rounded-xl p-6 text-center">
                <p className="text-sm text-slate-400 mb-2">Valor mensal estimado</p>
                <p className="text-4xl font-bold text-teal-400">
                  R$ {valorMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  {colaboradores <= 5 
                    ? 'Valor mínimo (até 5 colaboradores)' 
                    : `${colaboradores} colaboradores × R$ 29,90`
                  }
                </p>
              </div>

              <Link to="/quero-contato" className="block mt-6">
                <Button className="w-full bg-teal-600 hover:bg-teal-700" size="lg">
                  Solicitar Acesso
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Benefícios */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Tudo o que sua empresa precisa em um só lugar
            </h2>
            <p className="text-lg text-slate-400">
              Telemedicina + Conformidade NR-1 integrados para facilitar a gestão
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {beneficios.map((b, i) => (
              <div key={i} className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700 hover:border-teal-500/50 transition-colors">
                <div className="w-12 h-12 bg-teal-500/20 rounded-lg flex items-center justify-center mb-4">
                  <b.icon className="h-6 w-6 text-teal-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{b.titulo}</h3>
                <p className="text-slate-400">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Como Funciona */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Como funciona na prática
            </h2>
            <p className="text-lg text-slate-400">
              Do cadastro ao dossiê em 6 passos simples
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {passos.map((p) => (
              <div key={p.num} className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
                <div className="w-10 h-10 bg-teal-600 rounded-full flex items-center justify-center text-white font-bold mb-4">
                  {p.num}
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{p.titulo}</h3>
                <p className="text-slate-400">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Páginas em Destaque */}
      <section className="py-16 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-6">
            <Link to="/trilha-evidencias" className="group bg-gradient-to-br from-teal-600 to-teal-700 rounded-xl p-6 text-white hover:shadow-lg hover:shadow-teal-500/20 transition-all">
              <History className="h-8 w-8 mb-4" />
              <h3 className="text-xl font-semibold mb-2">Trilha de Evidências</h3>
              <p className="text-teal-100 mb-4">Saiba como cada ação é registrada e como exportar o dossiê completo.</p>
              <span className="flex items-center text-sm font-medium group-hover:underline">
                Saiba mais <ArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>

            <Link to="/privacidade-lgpd" className="group bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl p-6 text-white hover:shadow-lg hover:shadow-blue-500/20 transition-all">
              <Lock className="h-8 w-8 mb-4" />
              <h3 className="text-xl font-semibold mb-2">Privacidade & LGPD</h3>
              <p className="text-blue-100 mb-4">Como garantimos o anonimato dos colaboradores com k-anonimato.</p>
              <span className="flex items-center text-sm font-medium group-hover:underline">
                Saiba mais <ArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>

            <Link to="/periodicidade" className="group bg-gradient-to-br from-purple-600 to-purple-700 rounded-xl p-6 text-white hover:shadow-lg hover:shadow-purple-500/20 transition-all">
              <Calendar className="h-8 w-8 mb-4" />
              <h3 className="text-xl font-semibold mb-2">Periodicidade & Ciclos</h3>
              <p className="text-purple-100 mb-4">Baseline, pulso e pós-ação: quando e como reavaliar sua equipe.</p>
              <span className="flex items-center text-sm font-medium group-hover:underline">
                Saiba mais <ArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Para quem é ideal */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Para quais empresas é ideal?
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-slate-800/50 backdrop-blur rounded-xl p-8 border border-slate-700">
              <div className="flex items-center gap-3 mb-4">
                <Building2 className="h-8 w-8 text-teal-400" />
                <h3 className="text-xl font-semibold text-white">Microempresas (até 10)</h3>
              </div>
              <ul className="space-y-3 text-slate-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Precisa de conformidade com custo acessível</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Quer benefício de telemedicina para reter talentos</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Resultados agregados (sem recorte por setor)</span>
                </li>
              </ul>
            </div>

            <div className="bg-slate-800/50 backdrop-blur rounded-xl p-8 border border-teal-500/50">
              <div className="flex items-center gap-3 mb-4">
                <Users className="h-8 w-8 text-blue-400" />
                <h3 className="text-xl font-semibold text-white">PMEs (50+ colaboradores)</h3>
              </div>
              <ul className="space-y-3 text-slate-300">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Dashboard com heatmap por setor e cargo</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Planos de ação segmentados por área</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>Dossiê completo para auditorias complexas</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Demonstração */}
      <section className="py-16 bg-gradient-to-br from-teal-600 to-blue-700 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Play className="h-16 w-16 mx-auto mb-6 opacity-80" />
          <h2 className="text-3xl font-bold mb-4">
            Veja o painel funcionando
          </h2>
          <p className="text-xl text-teal-100 mb-8">
            Demonstração interativa com dados fictícios para você explorar todas as funcionalidades
          </p>
          <Link to="/demo">
            <Button size="lg" variant="secondary" className="text-teal-700">
              <Play className="mr-2 h-5 w-5" />
              Ver Demonstração do Painel
            </Button>
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Perguntas Frequentes
            </h2>
          </div>

          <div className="space-y-4">
            {faqItems.map((item, i) => (
              <div key={i} className="border border-slate-700 rounded-lg overflow-hidden">
                <button
                  className="w-full px-6 py-4 text-left flex items-center justify-between bg-slate-800/50 hover:bg-slate-800 transition-colors"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className="font-medium text-white">{item.q}</span>
                  {openFaq === i ? (
                    <ChevronUp className="h-5 w-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-slate-400" />
                  )}
                </button>
                {openFaq === i && (
                  <div className="px-6 py-4 bg-slate-800 border-t border-slate-700">
                    <p className="text-slate-300">{item.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-16 bg-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Comece agora com R$ 29,90 por colaborador
          </h2>
          <p className="text-xl text-slate-300 mb-8">
            Mínimo R$ 149,50/mês (até 5 colaboradores) • Telemedicina + Conformidade NR-1
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/quero-contato">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600">
                Solicitar Acesso
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/so-nr1">
              <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-700">
                Quero Apenas NR-1
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button size="lg" variant="ghost" className="text-slate-300 hover:text-white">
                <Phone className="mr-2 h-5 w-5" />
                Falar com Especialista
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

import React from 'react';
import { Link } from 'react-router-dom';
import { 
  CheckCircle2, Phone, Users, Building2, Zap, Shield,
  MessageSquare, Clock, FileText, BarChart3, Award,
  AlertTriangle, XCircle, Skull, Scale, Gavel
} from 'lucide-react';
import { Button } from '@/components/ui/button';

function PlanosPage() {
  const planos = [
    {
      faixa: "1-50",
      nome: "Starter",
      preco: "R$ 199",
      unidade: "/mes",
      minimo: "Ate 50 colaboradores",
      destaque: false,
      recursos: [
        "Avaliacoes ilimitadas",
        "Dashboard em tempo real",
        "Relatorios PDF",
        "1 campanha por mes",
        "Suporte por email"
      ],
      sla: "48h resposta"
    },
    {
      faixa: "51-200",
      nome: "Professional",
      preco: "R$ 349",
      unidade: "/mes",
      minimo: "51 a 200 colaboradores",
      destaque: true,
      recursos: [
        "Tudo do Starter +",
        "Campanhas ilimitadas",
        "Segmentacao por setor/turno",
        "Planos de acao automaticos",
        "Treinamentos inclusos",
        "Suporte prioritario"
      ],
      sla: "24h resposta"
    },
    {
      faixa: "201-300",
      nome: "Business",
      preco: "R$ 549",
      unidade: "/mes",
      minimo: "201 a 300 colaboradores",
      destaque: false,
      recursos: [
        "Tudo do Professional +",
        "Multi-unidades/filiais",
        "Exportacao de dados",
        "API de integracao",
        "Gerente de conta dedicado"
      ],
      sla: "12h resposta"
    },
    {
      faixa: "301-1000",
      nome: "Enterprise",
      preco: "R$ 849",
      unidade: "/mes",
      minimo: "301 a 1000 colaboradores",
      destaque: false,
      recursos: [
        "Tudo do Business +",
        "SSO/SAML",
        "Customizacao de relatorios",
        "Consultoria trimestral",
        "SLA garantido em contrato"
      ],
      sla: "4h resposta"
    },
    {
      faixa: "1000+",
      nome: "Corporate",
      preco: "Sob consulta",
      unidade: "",
      minimo: "",
      destaque: false,
      recursos: [
        "Tudo do Enterprise +",
        "Ambiente dedicado",
        "Integracao ERP/RH",
        "Treinamento in-company",
        "Equipe exclusiva de suporte"
      ],
      sla: "SLA personalizado"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="planos-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 sticky top-0 z-50 bg-slate-900/90 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              CONTABILIDADE NR-1
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/nr1-psicossocial" className="text-slate-300 hover:text-white transition-colors text-sm">
                NR-1 Psicossocial
              </Link>
              <Link to="/telemedicina" className="text-slate-300 hover:text-white transition-colors text-sm">
                Telemedicina
              </Link>
              <a href="#" className="text-teal-400 text-sm font-medium">
                Planos
              </a>
              <Link to="/demo" className="text-slate-300 hover:text-white transition-colors text-sm">
                Demo
              </Link>
            </nav>
            <Link to="/login">
              <Button className="bg-teal-500 hover:bg-teal-600 text-white">
                Acesso
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* ALERTA URGENTE 1 - TOPO */}
      <section className="bg-red-900/90 border-b-4 border-red-500 py-6 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <AlertTriangle className="w-12 h-12 text-red-400 animate-pulse" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white mb-2 flex items-center gap-2">
                <Gavel className="w-6 h-6" />
                ATENÇÃO DONO DE EMPRESA!
              </h2>
              <p className="text-red-200 text-lg leading-relaxed">
                A partir de <span className="font-black text-yellow-400 text-xl">MAIO DE 2026</span>, a NR-1 Psicossocial entra em vigor. 
                Toda empresa com <span className="font-black text-white">pelo menos 1 colaborador CLT</span> precisa estar adequada.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Hero */}
      <section className="pt-16 pb-8 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">
            Planos e Precos
          </h1>
          <p className="text-lg text-slate-300 max-w-2xl mx-auto">
            Quanto maior sua empresa, menor o custo por colaborador. 
            Escolha o plano ideal para seu tamanho.
          </p>
        </div>
      </section>

      {/* ALERTA IMPACTANTE 2 - CAIXA GRANDE */}
      <section className="py-8 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="bg-gradient-to-br from-red-950 via-red-900 to-slate-900 border-4 border-red-600 rounded-3xl p-8 shadow-2xl shadow-red-500/20">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-red-600 rounded-full mb-4 animate-bounce">
                <Skull className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl font-black text-white mb-2">
                PARE E PENSE!
              </h2>
            </div>
            
            <div className="bg-black/50 rounded-2xl p-6 border-2 border-red-500/50">
              <p className="text-red-100 text-xl leading-relaxed text-center font-bold uppercase tracking-wide">
                NÃO SERÁ A FISCALIZAÇÃO QUE SAIRÁ MAIS CARO.
              </p>
              <p className="text-yellow-400 text-2xl leading-relaxed text-center font-black mt-4 uppercase">
                SERÁ APENAS UMA AÇÃO TRABALHISTA ALEGANDO INCAPACITAÇÃO MENTAL PARA TRABALHAR
              </p>
              <p className="text-white text-xl leading-relaxed text-center font-bold mt-4 uppercase">
                E QUE ISSO ACONTECEU NO PERÍODO EM QUE O COLABORADOR ESTAVA NA SUA EMPRESA.
              </p>
            </div>

            <div className="mt-6 bg-yellow-500/20 border-2 border-yellow-500/50 rounded-xl p-6">
              <p className="text-yellow-300 text-xl leading-relaxed text-center font-bold uppercase">
                COMO NÃO TERÁ DOCUMENTOS QUE COMPROVEM O ACOMPANHAMENTO PSICOSSOCIAL DO COLABORADOR,
              </p>
              <p className="text-white text-3xl leading-relaxed text-center font-black mt-4">
                SUA EMPRESA JÁ PERDEU A AÇÃO!
              </p>
              <p className="text-red-400 text-xl leading-relaxed text-center font-bold mt-4 uppercase">
                E TERÁ QUE PAGAR O QUE FOI PEDIDO + DESPESAS MÉDICAS + TEMPO DE AFASTAMENTO.
              </p>
            </div>

            <div className="mt-8 text-center">
              <Link to="/quero-contato">
                <Button size="lg" className="bg-green-600 hover:bg-green-700 text-white text-lg px-8 py-6 h-auto font-bold animate-pulse">
                  QUERO PROTEGER MINHA EMPRESA AGORA
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Table */}
      <section className="py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
            {planos.map((plano, idx) => (
              <div 
                key={idx}
                className={`rounded-2xl p-6 flex flex-col ${
                  plano.destaque 
                    ? 'bg-gradient-to-b from-teal-500/20 to-teal-500/5 border-2 border-teal-500/50 relative' 
                    : 'bg-slate-800/50 border border-slate-700'
                }`}
              >
                {plano.destaque && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-teal-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                      MAIS POPULAR
                    </span>
                  </div>
                )}

                {/* Header */}
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-1 px-3 py-1 bg-slate-700/50 rounded-full text-slate-300 text-xs mb-3">
                    <Users className="w-3 h-3" />
                    {plano.faixa} colaboradores
                  </div>
                  <h3 className="text-xl font-bold text-white">{plano.nome}</h3>
                </div>

                {/* Preco */}
                <div className="text-center mb-6">
                  <div className="text-3xl font-bold text-white">
                    {plano.preco}
                  </div>
                  {plano.unidade && (
                    <div className="text-slate-400 text-sm">{plano.unidade}</div>
                  )}
                  {plano.minimo && (
                    <div className="text-teal-400 text-xs mt-1">{plano.minimo}</div>
                  )}
                </div>

                {/* Recursos */}
                <div className="flex-1 mb-6">
                  <ul className="space-y-3">
                    {plano.recursos.map((recurso, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-teal-400 flex-shrink-0 mt-0.5" />
                        <span className="text-slate-300">{recurso}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* SLA */}
                <div className="text-center mb-4">
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="w-3 h-3" />
                    SLA: {plano.sla}
                  </span>
                </div>

                {/* CTA */}
                <Link to="/quero-contato" className="block">
                  <Button 
                    className={`w-full ${
                      plano.destaque 
                        ? 'bg-teal-500 hover:bg-teal-600 text-white' 
                        : 'bg-slate-700 hover:bg-slate-600 text-white'
                    }`}
                  >
                    {plano.preco === "Sob consulta" ? "Falar com Vendas" : "Contratar Agora"}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* O que esta incluso */}
      <section className="py-16 px-4 bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-white mb-4">
              O que esta incluso em todos os planos
            </h2>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              { icon: FileText, title: "Relatorios PDF", desc: "Documentacao completa para PGR e fiscalizacao" },
              { icon: Shield, title: "LGPD Compliant", desc: "Dados anonimos e seguros" },
              { icon: BarChart3, title: "Dashboard", desc: "Visualizacao em tempo real" },
              { icon: MessageSquare, title: "Suporte", desc: "Equipe especializada" }
            ].map((item, idx) => (
              <div key={idx} className="text-center">
                <div className="w-12 h-12 bg-teal-500/20 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <item.icon className="w-6 h-6 text-teal-400" />
                </div>
                <h4 className="text-white font-medium mb-1">{item.title}</h4>
                <p className="text-slate-400 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ALERTA 3 - CONSEQUÊNCIAS */}
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="bg-gradient-to-r from-orange-950 to-red-950 border-2 border-orange-500 rounded-2xl p-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-shrink-0">
                <div className="w-24 h-24 bg-orange-600/30 rounded-full flex items-center justify-center">
                  <Scale className="w-12 h-12 text-orange-400" />
                </div>
              </div>
              <div className="flex-1 text-center md:text-left">
                <h3 className="text-2xl font-black text-white mb-4 uppercase">
                  Você sabia que um processo trabalhista por danos psicológicos pode custar:
                </h3>
                <div className="grid md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-black/40 rounded-xl p-4 border border-orange-500/30">
                    <p className="text-orange-400 text-3xl font-black">R$ 50.000+</p>
                    <p className="text-slate-300 text-sm">Indenização por danos morais</p>
                  </div>
                  <div className="bg-black/40 rounded-xl p-4 border border-orange-500/30">
                    <p className="text-orange-400 text-3xl font-black">R$ 100.000+</p>
                    <p className="text-slate-300 text-sm">Pensão vitalícia</p>
                  </div>
                  <div className="bg-black/40 rounded-xl p-4 border border-orange-500/30">
                    <p className="text-orange-400 text-3xl font-black">R$ 200.000+</p>
                    <p className="text-slate-300 text-sm">Tratamentos médicos</p>
                  </div>
                </div>
                <p className="text-yellow-400 text-xl font-bold uppercase">
                  Compare: A partir de R$ 199/mês você documenta e se protege legalmente!
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Adicional: Telemedicina */}
      <section className="py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-rose-500/10 to-teal-500/10 border border-rose-500/20 rounded-2xl p-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-rose-500/20 rounded-full text-rose-400 text-xs font-medium mb-3">
                  <Zap className="w-3 h-3" />
                  ADICIONAL
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">
                  Telemedicina
                </h3>
                <p className="text-slate-300 mb-4">
                  Adicione atendimento medico 24h para seus colaboradores. 
                  Reduza faltas e aumente o bem-estar da equipe.
                </p>
                <p className="text-2xl font-bold text-white">
                  + R$ 24,50<span className="text-base font-normal text-slate-400">/colaborador/mês</span>
                </p>
              </div>
              <Link to="/telemedicina">
                <Button variant="outline" className="text-white border-slate-600 hover:bg-slate-800">
                  Saiba Mais
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Pricing */}
      <section className="py-16 px-4 bg-slate-800/30">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-white mb-4">
              Duvidas sobre planos
            </h2>
          </div>

          <div className="space-y-4">
            {[
              {
                q: "Posso trocar de plano depois?",
                a: "Sim! Voce pode fazer upgrade ou downgrade a qualquer momento. O valor sera ajustado proporcionalmente."
              },
              {
                q: "Existe contrato de fidelidade?",
                a: "Nao. Todos os planos sao mensais, sem multa de cancelamento. Voce pode cancelar quando quiser."
              },
              {
                q: "Como funciona o pagamento?",
                a: "Aceitamos PIX, boleto e cartao de credito. O pagamento e mensal, com vencimento no mesmo dia da contratacao."
              },
              {
                q: "Tem desconto para pagamento anual?",
                a: "Sim! Pagamento anual tem 20% de desconto. Entre em contato para mais detalhes."
              }
            ].map((item, idx) => (
              <div key={idx} className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
                <h3 className="text-white font-medium mb-2">{item.q}</h3>
                <p className="text-slate-400 text-sm">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ainda tem duvidas?
          </h2>
          <p className="text-slate-300 mb-8">
            Fale com nossa equipe e encontre o plano ideal para sua empresa.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/quero-contato">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white">
                <Phone className="w-5 h-5 mr-2" />
                Falar com Especialista
              </Button>
            </Link>
            <Link to="/demo">
              <Button size="lg" variant="outline" className="text-white border-slate-600 hover:bg-slate-800">
                Ver Demo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 py-8 px-4">
        <div className="max-w-7xl mx-auto text-center text-slate-500 text-sm">
          <Link to="/" className="text-slate-400 hover:text-white">Voltar para Home</Link>
          <span className="mx-4">|</span>
          &copy; {new Date().getFullYear()} CONTABILIDADE NR-1
        </div>
      </footer>
    </div>
  );
}

export default PlanosPage;

import React from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, Scale, AlertTriangle, CheckCircle2, FileText, 
  Shield, BarChart3, Phone, Play, BookOpen, Target, Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';

function LeiNR1Page() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="lei-nr1-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 sticky top-0 z-50 bg-slate-900/95 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/portal-sesi" className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors">
              <ArrowLeft className="w-5 h-5" />
              Voltar
            </Link>
            <span className="text-xl font-bold text-white">
              Lei NR-1
            </span>
            <a href="[LINK_WHATSAPP]">
              <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white">
                <Phone className="w-4 h-4 mr-2" />
                WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-16 pb-12 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/10 border border-teal-500/20 rounded-full text-teal-400 text-sm font-medium mb-6">
            <Scale className="w-4 h-4" />
            Resumo Profissional
          </div>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6">
            Lei NR-1 (GRO/PGR) e Riscos Psicossociais
          </h1>
          <p className="text-xl text-slate-300">
            Resumo prático para empresas — o que mudou, o que precisa comprovar e como se adequar.
          </p>
        </div>
      </section>

      {/* Conteúdo Principal */}
      <section className="py-12 px-4">
        <div className="max-w-4xl mx-auto">
          
          {/* BLOCO 1 - O que é a NR-1 */}
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-teal-500/20 rounded-xl flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-teal-400" />
              </div>
              <h2 className="text-2xl font-bold text-white">O que é a NR-1</h2>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
              <p className="text-lg text-slate-300 leading-relaxed">
                A <span className="text-white font-semibold">NR-1 (Norma Regulamentadora nº 1)</span> estabelece as diretrizes gerais de Segurança e Saúde no Trabalho (SST) e exige que todas as empresas implementem o <span className="text-teal-400 font-semibold">Gerenciamento de Riscos Ocupacionais (GRO)</span>, que inclui a elaboração do <span className="text-teal-400 font-semibold">Programa de Gerenciamento de Riscos (PGR)</span>.
              </p>
              <p className="text-lg text-slate-300 leading-relaxed mt-4">
                Na prática, isso significa que a empresa precisa identificar, avaliar e controlar os riscos ocupacionais — físicos, químicos, biológicos, ergonômicos e, cada vez mais relevante, os <span className="text-white font-semibold">riscos psicossociais</span>.
              </p>
            </div>
          </div>

          {/* BLOCO 2 - Por que riscos psicossociais viraram prioridade */}
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-yellow-400" />
              </div>
              <h2 className="text-2xl font-bold text-white">Por que riscos psicossociais viraram prioridade</h2>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
              <p className="text-lg text-slate-300 leading-relaxed mb-6">
                Os <span className="text-white font-semibold">riscos psicossociais</span> são fatores do ambiente de trabalho que podem afetar a saúde mental e o bem-estar dos colaboradores. Entre os principais estão:
              </p>
              <div className="grid md:grid-cols-2 gap-4 mb-6">
                {[
                  "Estresse crônico e sobrecarga de trabalho",
                  "Assédio moral e sexual",
                  "Pressão excessiva por metas",
                  "Conflitos interpessoais",
                  "Falta de autonomia e reconhecimento",
                  "Insegurança no emprego"
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3 bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-4">
                    <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-300">{item}</span>
                  </div>
                ))}
              </div>
              <p className="text-lg text-slate-300 leading-relaxed">
                Esses fatores impactam diretamente a <span className="text-white font-semibold">saúde, produtividade e engajamento</span> dos colaboradores — e precisam ser identificados, monitorados e tratados com <span className="text-teal-400 font-semibold">evidências documentadas</span>.
              </p>
            </div>
          </div>

          {/* BLOCO 3 - O que a fiscalização costuma exigir */}
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                <Shield className="w-6 h-6 text-red-400" />
              </div>
              <h2 className="text-2xl font-bold text-white">O que a fiscalização costuma exigir na prática</h2>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
              <p className="text-lg text-slate-300 leading-relaxed mb-6">
                Quando um auditor fiscal ou uma ação trabalhista questiona a empresa sobre riscos psicossociais, geralmente são exigidos:
              </p>
              <div className="space-y-4">
                {[
                  {
                    icon: BarChart3,
                    title: "Evidência de avaliação/monitoramento",
                    desc: "Comprovação de que a empresa avaliou os riscos psicossociais de forma estruturada, com método e critério."
                  },
                  {
                    icon: Target,
                    title: "Ações tomadas (planos e treinamentos)",
                    desc: "Documentação das medidas implementadas: planos de ação, treinamentos, mudanças de processo."
                  },
                  {
                    icon: Clock,
                    title: "Registro e histórico (rastreabilidade)",
                    desc: "Trilha de auditoria com datas, responsáveis e evolução das ações ao longo do tempo."
                  },
                  {
                    icon: FileText,
                    title: "Relatório consolidado com critério e método",
                    desc: "PDF ou documento formal com resultados, análises e recomendações — pronto para apresentar."
                  }
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start gap-4 bg-red-500/5 border border-red-500/20 rounded-xl p-5">
                    <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                      <item.icon className="w-5 h-5 text-red-400" />
                    </div>
                    <div>
                      <h4 className="text-white font-semibold mb-1">{item.title}</h4>
                      <p className="text-slate-400 text-sm">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* BLOCO 4 - Como o Portal resolve */}
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-teal-500/20 rounded-xl flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-teal-400" />
              </div>
              <h2 className="text-2xl font-bold text-white">Como o Portal NR-1 resolve</h2>
            </div>
            <div className="bg-gradient-to-br from-teal-500/10 to-teal-500/5 border border-teal-500/30 rounded-2xl p-8">
              <p className="text-lg text-slate-300 leading-relaxed mb-6">
                O Portal foi criado para transformar a conformidade com NR-1 em uma <span className="text-teal-400 font-semibold">rotina simples e escalável</span>:
              </p>
              <div className="grid md:grid-cols-2 gap-4">
                {[
                  { icon: CheckCircle2, text: "Coleta simples e escalável (WhatsApp, QR Code, Link)" },
                  { icon: BarChart3, text: "Painel em tempo real por setor/cargo" },
                  { icon: AlertTriangle, text: "Alertas automáticos de baixa adesão" },
                  { icon: Shield, text: "Trilha de auditoria e evidências" },
                  { icon: FileText, text: "Relatório PDF automático para compliance" },
                  { icon: Target, text: "Plano de ação recomendado" }
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-teal-500/10 border border-teal-500/20 rounded-lg p-4">
                    <item.icon className="w-5 h-5 text-teal-400 flex-shrink-0" />
                    <span className="text-slate-300">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* BLOCO 5 - Aviso importante */}
          <div className="mb-12">
            <div className="bg-slate-800/80 border border-slate-600 rounded-2xl p-8">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Scale className="w-5 h-5 text-slate-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-2">Aviso Importante</h3>
                  <p className="text-slate-400 leading-relaxed">
                    Este material é um <span className="text-white">resumo informativo</span> e não constitui assessoria jurídica. 
                    A empresa deve alinhar com seu departamento jurídico e de SST para adequações específicas à sua realidade e ao seu segmento.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8 border-t border-slate-700">
            <Link to="/portal-sesi">
              <Button size="lg" variant="outline" className="text-white border-slate-600 hover:bg-slate-800 px-8">
                <ArrowLeft className="w-5 h-5 mr-2" />
                Voltar para a Página Principal
              </Button>
            </Link>
            <a href="[LINK_WHATSAPP]">
              <Button size="lg" className="bg-green-600 hover:bg-green-700 text-white px-8">
                <Phone className="w-5 h-5 mr-2" />
                Falar no WhatsApp
              </Button>
            </a>
            <a href="[LINK_DEMO]">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8">
                <Play className="w-5 h-5 mr-2" />
                Agendar Demonstração
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="py-8 px-4 border-t border-slate-700 mt-12">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-slate-500 text-sm">
            © 2026 Portal NR-1 SESI/FIEP. Plataforma de apoio à gestão e evidências. Não substitui assessoria jurídica.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default LeiNR1Page;

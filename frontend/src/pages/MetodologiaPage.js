import React from 'react';
import { Link } from 'react-router-dom';
import { 
  BookOpen, ClipboardList, BarChart3, Grid3X3, Target, FileText,
  Users, QrCode, Building2, Layers, AlertTriangle, CheckCircle2,
  ArrowRight, ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function MetodologiaPage() {
  const steps = [
    {
      number: "01",
      icon: ClipboardList,
      title: "O que Avaliamos",
      color: "blue",
      content: (
        <div className="space-y-3">
          <p className="text-slate-300">
            Avaliamos fatores de risco psicossocial no ambiente de trabalho, organizados em categorias reconhecidas:
          </p>
          <ul className="space-y-2">
            {[
              "Demanda de trabalho — carga, pressão, prazos",
              "Controle e autonomia — poder de decisão sobre tarefas",
              "Suporte social — apoio de colegas e gestores",
              "Relacionamentos — conflitos, assédio, respeito",
              "Clareza de papel — expectativas e responsabilidades",
              "Mudanças organizacionais — estabilidade, comunicação"
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-slate-400 text-sm">
                <CheckCircle2 className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )
    },
    {
      number: "02",
      icon: QrCode,
      title: "Como Coletamos",
      color: "purple",
      content: (
        <div className="space-y-3">
          <p className="text-slate-300">
            Campanhas flexíveis adaptadas à realidade de cada empresa:
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { icon: QrCode, text: "QR Code para aplicação presencial" },
              { icon: Users, text: "Link por WhatsApp/Email" },
              { icon: Building2, text: "Segmentação por setor/cargo/turno" },
              { icon: CheckCircle2, text: "Anonimização configurável" }
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 p-2 bg-slate-700/30 rounded-lg">
                <item.icon className="w-4 h-4 text-purple-400" />
                <span className="text-slate-400 text-sm">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      )
    },
    {
      number: "03",
      icon: Layers,
      title: "Como Consolidamos",
      color: "teal",
      content: (
        <div className="space-y-3">
          <p className="text-slate-300">
            Resultados agregados por diferentes dimensões para análise completa:
          </p>
          <div className="flex flex-wrap gap-2">
            {["Por Setor", "Por Cargo", "Por Turno", "Por Unidade", "Geral da Empresa"].map((item, i) => (
              <span key={i} className="px-3 py-1 bg-teal-500/20 text-teal-400 rounded-full text-sm">
                {item}
              </span>
            ))}
          </div>
          <p className="text-slate-400 text-sm">
            Mínimo de respostas por grupo para garantir anonimato e significância estatística.
          </p>
        </div>
      )
    },
    {
      number: "04",
      icon: Grid3X3,
      title: "Matriz de Risco",
      color: "amber",
      content: (
        <div className="space-y-3">
          <p className="text-slate-300">
            Classificação baseada em probabilidade × severidade:
          </p>
          <div className="grid grid-cols-3 gap-2 max-w-xs">
            <div className="p-3 bg-green-500/20 rounded-lg text-center">
              <span className="text-green-400 font-bold">Baixo</span>
              <p className="text-xs text-slate-400">0-40</p>
            </div>
            <div className="p-3 bg-amber-500/20 rounded-lg text-center">
              <span className="text-amber-400 font-bold">Médio</span>
              <p className="text-xs text-slate-400">41-70</p>
            </div>
            <div className="p-3 bg-red-500/20 rounded-lg text-center">
              <span className="text-red-400 font-bold">Alto</span>
              <p className="text-xs text-slate-400">71-100</p>
            </div>
          </div>
          <p className="text-slate-400 text-sm">
            <AlertTriangle className="w-4 h-4 inline mr-1 text-amber-400" />
            Regras configuráveis e auditáveis conforme necessidade da empresa.
          </p>
        </div>
      )
    },
    {
      number: "05",
      icon: Target,
      title: "Plano de Ação",
      color: "green",
      content: (
        <div className="space-y-3">
          <p className="text-slate-300">
            Recomendações automáticas baseadas no nível de risco identificado:
          </p>
          <div className="space-y-2">
            <div className="p-3 bg-green-500/10 border-l-4 border-green-500 rounded-r-lg">
              <p className="text-green-400 font-medium">Risco Baixo</p>
              <p className="text-slate-400 text-sm">Manter práticas, monitoramento contínuo</p>
            </div>
            <div className="p-3 bg-amber-500/10 border-l-4 border-amber-500 rounded-r-lg">
              <p className="text-amber-400 font-medium">Risco Médio</p>
              <p className="text-slate-400 text-sm">Plano de melhoria, reavaliação em 60 dias</p>
            </div>
            <div className="p-3 bg-red-500/10 border-l-4 border-red-500 rounded-r-lg">
              <p className="text-red-400 font-medium">Risco Alto</p>
              <p className="text-slate-400 text-sm">Intervenção imediata, reavaliação em 30 dias</p>
            </div>
          </div>
        </div>
      )
    },
    {
      number: "06",
      icon: FileText,
      title: "Evidência para NR-1/PGR",
      color: "slate",
      content: (
        <div className="space-y-3">
          <p className="text-slate-300">
            Transformamos os resultados em documentação auditável:
          </p>
          <ul className="space-y-2">
            {[
              "Relatório PDF com período, participação e resultados",
              "Matriz de risco por setor/cargo",
              "Plano de ação sugerido com prazos",
              "Logs de campanha (rastreabilidade)",
              "Export completo para anexar ao PGR"
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-slate-400 text-sm">
                <CheckCircle2 className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )
    }
  ];

  const colors = {
    blue: "from-blue-500/20 to-blue-600/10 border-blue-500/30",
    purple: "from-purple-500/20 to-purple-600/10 border-purple-500/30",
    teal: "from-teal-500/20 to-teal-600/10 border-teal-500/30",
    amber: "from-amber-500/20 to-amber-600/10 border-amber-500/30",
    green: "from-green-500/20 to-green-600/10 border-green-500/30",
    slate: "from-slate-500/20 to-slate-600/10 border-slate-500/30"
  };

  const iconColors = {
    blue: "bg-blue-500/20 text-blue-400",
    purple: "bg-purple-500/20 text-purple-400",
    teal: "bg-teal-500/20 text-teal-400",
    amber: "bg-amber-500/20 text-amber-400",
    green: "bg-green-500/20 text-green-400",
    slate: "bg-slate-500/20 text-slate-400"
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="metodologia-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/90 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              CONTABILIDADE OFICIAL NR-1
            </Link>
            <div className="flex items-center gap-4">
              <Link to="/login">
                <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                  Entrar
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        {/* Hero */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-500/20 rounded-2xl mb-6">
            <BookOpen className="w-10 h-10 text-blue-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Nossa Metodologia
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            Como avaliamos riscos psicossociais e transformamos dados em ações práticas e evidências.
          </p>
        </div>

        {/* Steps */}
        <div className="space-y-6">
          {steps.map((step, i) => (
            <Card 
              key={i} 
              className={`bg-gradient-to-br ${colors[step.color]} border overflow-hidden`}
            >
              <CardHeader>
                <div className="flex items-center gap-4">
                  <span className="text-4xl font-bold text-white/20">{step.number}</span>
                  <div className={`p-3 rounded-xl ${iconColors[step.color]}`}>
                    <step.icon className="w-6 h-6" />
                  </div>
                  <CardTitle className="text-white text-xl">{step.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                {step.content}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-12 bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30 rounded-2xl p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">
            Quer ver um exemplo real de relatório?
          </h2>
          <p className="text-slate-400 mb-6">
            Baixe nosso relatório exemplo e veja como fica o documento final para o PGR.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/relatorio-exemplo-pgr">
              <Button className="bg-blue-600 hover:bg-blue-700 h-12 px-6" data-testid="btn-relatorio">
                Ver Relatório Exemplo
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link to="/evidencias">
              <Button variant="outline" className="border-slate-500 text-white hover:bg-slate-700 h-12 px-6">
                Ver Rastreabilidade
              </Button>
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>CONTABILIDADE OFICIAL NR-1 — Gestão de Riscos Psicossociais</p>
          <div className="flex items-center justify-center gap-6 mt-4">
            <Link to="/lgpd-seguranca" className="text-teal-400 hover:underline">LGPD & Segurança</Link>
            <Link to="/evidencias" className="text-teal-400 hover:underline">Evidências</Link>
            <Link to="/planos" className="text-teal-400 hover:underline">Planos</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default MetodologiaPage;

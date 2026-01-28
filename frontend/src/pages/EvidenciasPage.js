import React from 'react';
import { Link } from 'react-router-dom';
import { 
  FileSearch, History, ClipboardCheck, Package, ArrowRight,
  Calendar, Users, BarChart3, FileText, Clock, CheckCircle2,
  Shield, Download, Eye
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function EvidenciasPage() {
  const evidenceTypes = [
    {
      icon: Calendar,
      title: "Logs de Campanha",
      description: "Registro completo do ciclo de vida de cada avaliação",
      items: [
        "Data/hora de criação da campanha",
        "Período de coleta (início e fim)",
        "Convites enviados e taxa de resposta",
        "Data/hora de encerramento",
        "Usuário responsável por cada ação"
      ],
      color: "blue"
    },
    {
      icon: History,
      title: "Versões de Relatório",
      description: "Histórico completo de todos os relatórios gerados",
      items: [
        "Versão do relatório (v1.0, v1.1, etc.)",
        "Data/hora de geração",
        "Hash de integridade (SHA-256)",
        "Comparativo entre versões",
        "Usuário que solicitou geração"
      ],
      color: "purple"
    },
    {
      icon: ClipboardCheck,
      title: "Aceites e Auditoria",
      description: "Trilha de auditoria para conformidade",
      items: [
        "Aceite de LGPD por participante",
        "Aceite de contratos e aditivos",
        "IP e timestamp de cada aceite",
        "Logs de acesso ao sistema",
        "Alterações em configurações"
      ],
      color: "teal"
    },
    {
      icon: Package,
      title: "Pacote de Evidências",
      description: "Export completo para anexar ao PGR",
      items: [
        "Relatório consolidado (PDF)",
        "Matriz de risco por setor/cargo",
        "Plano de ação com responsáveis",
        "Logs de rastreabilidade",
        "Declaração de metodologia"
      ],
      color: "amber"
    }
  ];

  const colors = {
    blue: { bg: "bg-blue-500/20", border: "border-blue-500/30", text: "text-blue-400" },
    purple: { bg: "bg-purple-500/20", border: "border-purple-500/30", text: "text-purple-400" },
    teal: { bg: "bg-teal-500/20", border: "border-teal-500/30", text: "text-teal-400" },
    amber: { bg: "bg-amber-500/20", border: "border-amber-500/30", text: "text-amber-400" }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="evidencias-page">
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
          <div className="inline-flex items-center justify-center w-20 h-20 bg-purple-500/20 rounded-2xl mb-6">
            <FileSearch className="w-10 h-10 text-purple-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Evidências & Rastreabilidade
          </h1>
          <p className="text-xl text-slate-400 max-w-2xl mx-auto">
            Documentação completa para auditorias e conformidade com NR-1/PGR.
          </p>
        </div>

        {/* Info Banner */}
        <Card className="bg-gradient-to-r from-green-600/20 to-emerald-600/20 border-green-500/30 mb-10">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-green-500/20 rounded-xl">
                <Shield className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  Por que evidências são importantes?
                </h3>
                <p className="text-slate-300 text-sm">
                  A NR-1 exige que as empresas mantenham registros documentados das avaliações de risco e 
                  das medidas de controle implementadas. Nosso sistema gera automaticamente todas as 
                  evidências necessárias para demonstrar conformidade em auditorias.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Evidence Types */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {evidenceTypes.map((type, i) => (
            <Card 
              key={i} 
              className={`bg-slate-800/50 ${colors[type.color].border} border`}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${colors[type.color].bg}`}>
                    <type.icon className={`w-5 h-5 ${colors[type.color].text}`} />
                  </div>
                  <div>
                    <CardTitle className="text-white text-lg">{type.title}</CardTitle>
                    <CardDescription className="text-slate-400 text-sm">
                      {type.description}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {type.items.map((item, j) => (
                    <li key={j} className="flex items-start gap-2 text-slate-400 text-sm">
                      <CheckCircle2 className={`w-4 h-4 ${colors[type.color].text} mt-0.5 shrink-0`} />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Example Timeline */}
        <Card className="bg-slate-800/50 border-slate-700 mb-10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-slate-400" />
              Exemplo de Trilha de Auditoria
            </CardTitle>
            <CardDescription className="text-slate-400">
              Cada ação no sistema é registrada com timestamp e responsável
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { time: "01/01/2026 09:00", action: "Campanha criada", user: "maria.silva@empresa.com", type: "create" },
                { time: "01/01/2026 09:15", action: "127 convites enviados via WhatsApp", user: "sistema", type: "send" },
                { time: "15/01/2026 18:00", action: "Campanha encerrada automaticamente", user: "sistema", type: "close" },
                { time: "15/01/2026 18:05", action: "Relatório v1.0 gerado", user: "maria.silva@empresa.com", type: "report" },
                { time: "16/01/2026 10:30", action: "Relatório baixado para PGR", user: "maria.silva@empresa.com", type: "download" },
              ].map((log, i) => (
                <div key={i} className="flex items-start gap-4 p-3 bg-slate-700/30 rounded-lg">
                  <div className="text-xs text-slate-500 w-32 shrink-0 font-mono">
                    {log.time}
                  </div>
                  <div className="flex-1">
                    <p className="text-white text-sm">{log.action}</p>
                    <p className="text-slate-500 text-xs">{log.user}</p>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs ${
                    log.type === 'create' ? 'bg-green-500/20 text-green-400' :
                    log.type === 'send' ? 'bg-blue-500/20 text-blue-400' :
                    log.type === 'close' ? 'bg-amber-500/20 text-amber-400' :
                    log.type === 'report' ? 'bg-purple-500/20 text-purple-400' :
                    'bg-slate-500/20 text-slate-400'
                  }`}>
                    {log.type === 'create' ? 'Criação' :
                     log.type === 'send' ? 'Envio' :
                     log.type === 'close' ? 'Encerramento' :
                     log.type === 'report' ? 'Relatório' : 'Download'}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-2xl p-8 text-center">
          <h2 className="text-2xl font-bold text-white mb-4">
            Veja como fica o relatório final
          </h2>
          <p className="text-slate-400 mb-6 max-w-xl mx-auto">
            Baixe nosso relatório exemplo com dados fictícios e veja exatamente 
            o que você pode anexar ao seu PGR.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/relatorio-exemplo-pgr">
              <Button className="bg-purple-600 hover:bg-purple-700 h-12 px-6" data-testid="btn-relatorio">
                <Eye className="w-4 h-4 mr-2" />
                Ver Relatório Exemplo
              </Button>
            </Link>
            <Link to="/metodologia">
              <Button variant="outline" className="border-slate-500 text-white hover:bg-slate-700 h-12 px-6">
                Ver Metodologia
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
            <Link to="/metodologia" className="text-teal-400 hover:underline">Metodologia</Link>
            <Link to="/planos" className="text-teal-400 hover:underline">Planos</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default EvidenciasPage;

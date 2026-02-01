import React from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, Download, Building2, Calendar, Users, BarChart3,
  AlertTriangle, CheckCircle2, Target, Clock, ArrowRight,
  TrendingUp, TrendingDown, Minus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from '@/components/ui/progress';

const API = process.env.REACT_APP_BACKEND_URL;

function RelatorioExemploPGRPage() {
  const handleDownloadPDF = () => {
    window.open(`${API}/api/public/relatorio-exemplo-pdf`, '_blank');
  };

  // Dados fictícios do exemplo
  const empresa = {
    nome: "Empresa Exemplo LTDA",
    cnpj: "00.000.000/0001-00",
    periodo: "01/01/2026 a 15/01/2026",
    responsavel: "Maria Silva"
  };

  const participacao = {
    total: 150,
    respostas: 127,
    taxa: 84.7
  };

  const resultadoGeral = {
    risco: "Médio",
    score: 58,
    cor: "amber"
  };

  const distribuicao = [
    { nivel: "Baixo", qtd: 38, pct: 30, cor: "green" },
    { nivel: "Médio", qtd: 71, pct: 56, cor: "amber" },
    { nivel: "Alto", qtd: 18, pct: 14, cor: "red" }
  ];

  const setores = [
    { nome: "Administrativo", risco: "Baixo", score: 35, acao: "Monitoramento", cor: "green" },
    { nome: "Operacional", risco: "Alto", score: 72, acao: "Intervenção imediata", cor: "red" },
    { nome: "Comercial", risco: "Médio", score: 55, acao: "Plano de melhoria", cor: "amber" }
  ];

  const colors = {
    green: { bg: "bg-green-500/20", text: "text-green-400", border: "border-green-500" },
    amber: { bg: "bg-amber-500/20", text: "text-amber-400", border: "border-amber-500" },
    red: { bg: "bg-red-500/20", text: "text-red-400", border: "border-red-500" }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="relatorio-exemplo-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/90 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              CONTABILIDADE OFICIAL NR-1
            </Link>
            <div className="flex items-center gap-4">
              <Button 
                onClick={handleDownloadPDF}
                className="bg-teal-600 hover:bg-teal-700"
                data-testid="btn-download-pdf"
              >
                <Download className="w-4 h-4 mr-2" />
                Baixar PDF
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Warning Banner */}
        <div className="bg-amber-500/20 border border-amber-500/30 rounded-lg p-4 mb-8 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <p className="text-amber-300 text-sm">
            <strong>DOCUMENTO EXEMPLO</strong> — Este relatório contém dados fictícios para demonstração. 
            Os relatórios reais são gerados a partir das avaliações da sua empresa.
          </p>
        </div>

        {/* Documento Preview */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header do documento */}
          <div className="bg-gradient-to-r from-teal-600 to-cyan-600 p-6 text-white">
            <div className="flex items-center gap-3 mb-4">
              <FileText className="w-8 h-8" />
              <div>
                <h1 className="text-xl font-bold">RELATÓRIO DE AVALIAÇÃO PSICOSSOCIAL NR-1</h1>
                <p className="text-teal-100 text-sm">Anexo para Programa de Gerenciamento de Riscos (PGR)</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Seção 1: Identificação */}
            <section>
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-200 pb-2">
                <Building2 className="w-5 h-5 text-teal-600" />
                1. Identificação
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500">Empresa</p>
                  <p className="font-medium text-slate-800">{empresa.nome}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">CNPJ</p>
                  <p className="font-medium text-slate-800">{empresa.cnpj}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Período da Campanha</p>
                  <p className="font-medium text-slate-800">{empresa.periodo}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Responsável RH</p>
                  <p className="font-medium text-slate-800">{empresa.responsavel}</p>
                </div>
              </div>
            </section>

            {/* Seção 2: Participação */}
            <section>
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-200 pb-2">
                <Users className="w-5 h-5 text-teal-600" />
                2. Participação
              </h2>
              <div className="grid md:grid-cols-3 gap-4 mb-4">
                <div className="bg-slate-50 p-4 rounded-lg text-center">
                  <p className="text-3xl font-bold text-slate-800">{participacao.total}</p>
                  <p className="text-sm text-slate-500">Colaboradores elegíveis</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg text-center">
                  <p className="text-3xl font-bold text-teal-600">{participacao.respostas}</p>
                  <p className="text-sm text-slate-500">Respostas recebidas</p>
                </div>
                <div className="bg-teal-50 p-4 rounded-lg text-center">
                  <p className="text-3xl font-bold text-teal-600">{participacao.taxa}%</p>
                  <p className="text-sm text-slate-500">Taxa de participação</p>
                </div>
              </div>
              <Progress value={participacao.taxa} className="h-2" />
            </section>

            {/* Seção 3: Resultado Geral */}
            <section>
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-200 pb-2">
                <BarChart3 className="w-5 h-5 text-teal-600" />
                3. Resultado Geral
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div className={`p-6 rounded-lg border-2 ${colors[resultadoGeral.cor].border} ${colors[resultadoGeral.cor].bg}`}>
                  <p className="text-sm text-slate-600 mb-1">Nível de Risco Geral</p>
                  <p className={`text-3xl font-bold ${colors[resultadoGeral.cor].text}`}>
                    {resultadoGeral.risco.toUpperCase()}
                  </p>
                </div>
                <div className="p-6 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-sm text-slate-600 mb-1">Score Médio</p>
                  <p className="text-3xl font-bold text-slate-800">{resultadoGeral.score}/100</p>
                </div>
              </div>

              {/* Distribuição de risco */}
              <div className="mt-4">
                <p className="text-sm font-medium text-slate-600 mb-3">Distribuição por Nível de Risco</p>
                <div className="grid grid-cols-3 gap-3">
                  {distribuicao.map((d, i) => (
                    <div key={i} className={`p-3 rounded-lg ${colors[d.cor].bg} text-center`}>
                      <p className={`text-xl font-bold ${colors[d.cor].text}`}>{d.pct}%</p>
                      <p className="text-sm text-slate-600">{d.nivel}</p>
                      <p className="text-xs text-slate-500">({d.qtd} pessoas)</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Seção 4: Resultado por Setor */}
            <section>
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-200 pb-2">
                <Target className="w-5 h-5 text-teal-600" />
                4. Resultado por Setor
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="text-left p-3 text-sm font-semibold text-slate-600">Setor</th>
                      <th className="text-center p-3 text-sm font-semibold text-slate-600">Risco</th>
                      <th className="text-center p-3 text-sm font-semibold text-slate-600">Score</th>
                      <th className="text-left p-3 text-sm font-semibold text-slate-600">Ação Prioritária</th>
                    </tr>
                  </thead>
                  <tbody>
                    {setores.map((s, i) => (
                      <tr key={i} className="border-b border-slate-100">
                        <td className="p-3 font-medium text-slate-800">{s.nome}</td>
                        <td className="p-3 text-center">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${colors[s.cor].bg} ${colors[s.cor].text}`}>
                            {s.risco}
                          </span>
                        </td>
                        <td className="p-3 text-center font-medium text-slate-800">{s.score}/100</td>
                        <td className="p-3 text-slate-600 text-sm">{s.acao}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Seção 5: Plano de Ação */}
            <section>
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-200 pb-2">
                <CheckCircle2 className="w-5 h-5 text-teal-600" />
                5. Plano de Ação Sugerido
              </h2>
              <div className="space-y-4">
                <div className="border-l-4 border-red-500 bg-red-50 p-4 rounded-r-lg">
                  <h4 className="font-bold text-red-700">Setor Operacional (Risco Alto)</h4>
                  <ul className="mt-2 space-y-1 text-sm text-slate-600">
                    <li>• Realizar reuniões de feedback com gestores imediatamente</li>
                    <li>• Avaliar carga de trabalho e redistribuição de tarefas</li>
                    <li>• Implementar canal de escuta ativa</li>
                    <li>• Agendar reavaliação em 30 dias</li>
                  </ul>
                </div>
                <div className="border-l-4 border-amber-500 bg-amber-50 p-4 rounded-r-lg">
                  <h4 className="font-bold text-amber-700">Setor Comercial (Risco Médio)</h4>
                  <ul className="mt-2 space-y-1 text-sm text-slate-600">
                    <li>• Promover treinamentos de gestão de tempo</li>
                    <li>• Revisar metas e pressão por resultados</li>
                    <li>• Agendar reavaliação em 60 dias</li>
                  </ul>
                </div>
                <div className="border-l-4 border-green-500 bg-green-50 p-4 rounded-r-lg">
                  <h4 className="font-bold text-green-700">Setor Administrativo (Risco Baixo)</h4>
                  <ul className="mt-2 space-y-1 text-sm text-slate-600">
                    <li>• Manter práticas atuais</li>
                    <li>• Monitoramento contínuo</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Seção 6: Evidências */}
            <section>
              <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b border-slate-200 pb-2">
                <Clock className="w-5 h-5 text-teal-600" />
                6. Evidências Geradas
              </h2>
              <div className="bg-slate-50 p-4 rounded-lg space-y-2 text-sm">
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span className="text-slate-600">Log de criação da campanha:</span>
                  <span className="font-mono text-slate-800">01/01/2026 09:00</span>
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span className="text-slate-600">Log de encerramento:</span>
                  <span className="font-mono text-slate-800">15/01/2026 18:00</span>
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span className="text-slate-600">Registros de resposta (anonimizados):</span>
                  <span className="font-mono text-slate-800">127</span>
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span className="text-slate-600">Versão do relatório:</span>
                  <span className="font-mono text-slate-800">v1.0</span>
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <span className="text-slate-600">Hash de integridade:</span>
                  <span className="font-mono text-slate-800 text-xs">sha256:a1b2c3d4e5...</span>
                </p>
              </div>
            </section>
          </div>

          {/* Footer do documento */}
          <div className="bg-slate-100 p-4 text-center border-t border-slate-200">
            <p className="text-sm text-slate-500">
              CONTABILIDADE OFICIAL NR-1 — Gestão de Riscos Psicossociais
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Documento gerado automaticamente pelo sistema
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-8 text-center">
          <Button 
            onClick={handleDownloadPDF}
            className="bg-teal-600 hover:bg-teal-700 h-12 px-8"
            data-testid="btn-download-bottom"
          >
            <Download className="w-5 h-5 mr-2" />
            Baixar Relatório Exemplo (PDF)
          </Button>
          <p className="text-slate-400 text-sm mt-4">
            Este é um exemplo com dados fictícios. 
            <Link to="/quero-contato" className="text-teal-400 hover:underline ml-1">
              Contrate agora
            </Link>
            {' '}e gere relatórios reais da sua empresa.
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>CONTABILIDADE OFICIAL NR-1 — Gestão de Riscos Psicossociais</p>
          <div className="flex items-center justify-center gap-6 mt-4">
            <Link to="/lgpd-seguranca" className="text-teal-400 hover:underline">LGPD & Segurança</Link>
            <Link to="/metodologia" className="text-teal-400 hover:underline">Metodologia</Link>
            <Link to="/evidencias" className="text-teal-400 hover:underline">Evidências</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default RelatorioExemploPGRPage;

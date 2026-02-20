import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lightbulb, FileText, Users, Brain, Clock, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { NR1Logo } from '@/components/NR1Logo';

// Ações mocadas - serão preenchidas posteriormente
const ACOES_MOCK = [
  {
    id: 1,
    titulo: "Programa de Pausas Ativas",
    categoria: "Bem-estar Físico",
    descricao: "Implementação de pausas programadas para exercícios de alongamento e relaxamento durante o expediente.",
    duracao: "15 min/dia",
    participantes: "Todos os colaboradores",
    eficacia: "Alta",
    custo: "Baixo"
  },
  {
    id: 2,
    titulo: "Rodas de Conversa sobre Saúde Mental",
    categoria: "Saúde Mental",
    descricao: "Encontros semanais para discussão de temas relacionados à saúde mental e bem-estar emocional.",
    duracao: "1h/semana",
    participantes: "Grupos de 10-15 pessoas",
    eficacia: "Alta",
    custo: "Baixo"
  },
  {
    id: 3,
    titulo: "Treinamento de Gestão de Estresse",
    categoria: "Capacitação",
    descricao: "Curso para desenvolvimento de habilidades de gerenciamento do estresse e pressão no trabalho.",
    duracao: "8h",
    participantes: "Gestores e líderes",
    eficacia: "Muito Alta",
    custo: "Médio"
  },
  {
    id: 4,
    titulo: "Canal de Escuta Anônimo",
    categoria: "Comunicação",
    descricao: "Criação de canal para que colaboradores possam reportar problemas de forma anônima e segura.",
    duracao: "Permanente",
    participantes: "Todos os colaboradores",
    eficacia: "Alta",
    custo: "Baixo"
  },
  {
    id: 5,
    titulo: "Programa de Reconhecimento",
    categoria: "Motivação",
    descricao: "Sistema de reconhecimento e valorização de colaboradores com bom desempenho e atitudes positivas.",
    duracao: "Mensal",
    participantes: "Todos os colaboradores",
    eficacia: "Alta",
    custo: "Médio"
  },
  {
    id: 6,
    titulo: "Flexibilização de Horários",
    categoria: "Qualidade de Vida",
    descricao: "Implementação de horários flexíveis para melhor equilíbrio entre vida pessoal e profissional.",
    duracao: "Permanente",
    participantes: "Elegíveis por função",
    eficacia: "Muito Alta",
    custo: "Baixo"
  }
];

const getEficaciaBadge = (eficacia) => {
  switch (eficacia) {
    case 'Muito Alta':
      return <Badge className="bg-green-600">{eficacia}</Badge>;
    case 'Alta':
      return <Badge className="bg-teal-600">{eficacia}</Badge>;
    case 'Média':
      return <Badge className="bg-amber-600">{eficacia}</Badge>;
    default:
      return <Badge className="bg-slate-600">{eficacia}</Badge>;
  }
};

const getCustoBadge = (custo) => {
  switch (custo) {
    case 'Baixo':
      return <Badge variant="outline" className="border-green-500 text-green-400">{custo}</Badge>;
    case 'Médio':
      return <Badge variant="outline" className="border-amber-500 text-amber-400">{custo}</Badge>;
    case 'Alto':
      return <Badge variant="outline" className="border-red-500 text-red-400">{custo}</Badge>;
    default:
      return <Badge variant="outline" className="border-slate-500 text-slate-400">{custo}</Badge>;
  }
};

export default function BibliotecaAcoes() {
  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="biblioteca-acoes">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Lightbulb className="h-6 w-6 text-amber-400" />
                Biblioteca de Ações
              </h1>
              <p className="text-slate-400 text-sm">Ações recomendadas para melhoria do clima organizacional</p>
            </div>
          </div>
          <NR1Logo size="sm" />
        </div>
      </header>

      {/* Info Banner */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
          <Clock className="h-5 w-5 text-amber-400 mt-0.5" />
          <div>
            <p className="text-amber-400 font-medium">Conteúdo em desenvolvimento</p>
            <p className="text-slate-300 text-sm">
              Estamos preparando uma biblioteca completa de ações baseadas em evidências científicas. 
              Em breve você terá acesso a centenas de ações categorizadas e com métricas de eficácia.
            </p>
          </div>
        </div>
      </div>

      {/* Ações Grid */}
      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ACOES_MOCK.map((acao) => (
            <Card key={acao.id} className="bg-slate-800 border-slate-700 hover:border-teal-500/50 transition-colors">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <Badge className="bg-slate-700 mb-2">{acao.categoria}</Badge>
                    <CardTitle className="text-white text-lg">{acao.titulo}</CardTitle>
                  </div>
                </div>
                <CardDescription className="text-slate-400">
                  {acao.descricao}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Duração
                    </span>
                    <span className="text-white">{acao.duracao}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Participantes
                    </span>
                    <span className="text-white">{acao.participantes}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 flex items-center gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Eficácia
                    </span>
                    {getEficaciaBadge(acao.eficacia)}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400 flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Custo
                    </span>
                    {getCustoBadge(acao.custo)}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}

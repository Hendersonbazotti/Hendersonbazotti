import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  CheckCircle2, AlertTriangle, XCircle, ArrowRight, ArrowLeft, 
  FileText, Building2, Briefcase, Target, Shield, ClipboardCheck,
  Users, TrendingUp, Play, RotateCcw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

// Questions for NR-1 Psychosocial Assessment
const QUESTIONS = [
  { id: 1, text: "Com que frequência você sente pressão excessiva por prazos no trabalho?" },
  { id: 2, text: "Você consegue equilibrar suas responsabilidades profissionais e pessoais?" },
  { id: 3, text: "Com que frequência você se sente emocionalmente esgotado após o trabalho?" },
  { id: 4, text: "Você sente que tem autonomia para tomar decisões no seu trabalho?" },
  { id: 5, text: "Como você avalia o relacionamento com seus colegas de trabalho?" },
  { id: 6, text: "Você recebe feedback construtivo sobre seu desempenho?" },
  { id: 7, text: "Com que frequência você trabalha além do horário regular?" },
  { id: 8, text: "Você sente que seu trabalho é reconhecido e valorizado?" },
  { id: 9, text: "Com que frequência você se sente ansioso em relação ao trabalho?" },
  { id: 10, text: "Você tem clareza sobre suas responsabilidades e expectativas?" },
  { id: 11, text: "Como você avalia o ambiente físico do seu local de trabalho?" },
  { id: 12, text: "Você sente que pode expressar suas opiniões no trabalho?" },
  { id: 13, text: "Com que frequência você tem dificuldades para dormir por preocupações do trabalho?" },
  { id: 14, text: "Você sente que tem oportunidades de crescimento profissional?" },
  { id: 15, text: "Como você avalia o suporte da liderança em situações difíceis?" }
];

const OPTIONS = [
  { value: 0, label: "Nunca", color: "bg-green-100 text-green-700 border-green-300" },
  { value: 1, label: "Raramente", color: "bg-green-50 text-green-600 border-green-200" },
  { value: 2, label: "Às vezes", color: "bg-yellow-100 text-yellow-700 border-yellow-300" },
  { value: 3, label: "Frequentemente", color: "bg-orange-100 text-orange-700 border-orange-300" },
  { value: 4, label: "Sempre", color: "bg-red-100 text-red-700 border-red-300" }
];

// Questions where lower score is worse (inverted)
const INVERTED_QUESTIONS = [2, 4, 5, 6, 8, 10, 11, 12, 14, 15];

const ACTION_PLANS = {
  low: {
    title: "Plano de Ação - Risco BAIXO",
    description: "Parabéns! O ambiente apresenta bons indicadores psicossociais. Foco em manutenção e monitoramento.",
    actions: [
      "Manter canais de comunicação abertos entre equipes e liderança",
      "Realizar pesquisas de clima semestralmente para acompanhamento",
      "Incentivar práticas de bem-estar e qualidade de vida",
      "Documentar e celebrar boas práticas existentes",
      "Promover treinamentos preventivos sobre saúde mental"
    ]
  },
  medium: {
    title: "Plano de Ação - Risco MÉDIO",
    description: "Atenção! Existem pontos de melhoria que precisam ser endereçados para evitar agravamento.",
    actions: [
      "Revisar distribuição de carga de trabalho e prazos",
      "Implementar programa de feedback estruturado",
      "Avaliar necessidade de flexibilização de horários",
      "Criar espaços de escuta ativa com a liderança",
      "Realizar treinamento sobre gestão de estresse para gestores",
      "Estabelecer política clara de horas extras",
      "Implementar programa de reconhecimento profissional"
    ]
  },
  high: {
    title: "Plano de Ação - Risco ALTO",
    description: "Urgente! O ambiente apresenta riscos significativos que exigem intervenção imediata.",
    actions: [
      "Realizar diagnóstico aprofundado com especialista em saúde ocupacional",
      "Implementar programa de apoio psicológico aos colaboradores",
      "Revisar urgentemente estrutura de trabalho e metas",
      "Treinar liderança em gestão humanizada e saúde mental",
      "Criar comitê de saúde mental com reuniões quinzenais",
      "Estabelecer canal confidencial para denúncias de assédio",
      "Contratar consultoria especializada em clima organizacional",
      "Revisar políticas de RH (férias, banco de horas, promoções)",
      "Implementar programa de qualidade de vida obrigatório"
    ]
  }
};

function DemoPage() {
  const [stage, setStage] = useState('intro'); // intro, questions, result
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  const calculateResult = () => {
    let totalScore = 0;
    QUESTIONS.forEach((q, idx) => {
      const answer = answers[q.id] || 0;
      if (INVERTED_QUESTIONS.includes(q.id)) {
        totalScore += (4 - answer); // Invert score
      } else {
        totalScore += answer;
      }
    });
    
    const maxScore = QUESTIONS.length * 4;
    const percentage = (totalScore / maxScore) * 100;
    
    if (percentage <= 33) return 'low';
    if (percentage <= 66) return 'medium';
    return 'high';
  };

  const handleAnswer = (value) => {
    setAnswers({ ...answers, [QUESTIONS[currentQuestion].id]: value });
    if (currentQuestion < QUESTIONS.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setStage('result');
    }
  };

  const restartDemo = () => {
    setStage('intro');
    setCurrentQuestion(0);
    setAnswers({});
    setShowPdfPreview(false);
  };

  const result = stage === 'result' ? calculateResult() : null;
  const progress = ((currentQuestion + 1) / QUESTIONS.length) * 100;

  // Intro Screen
  if (stage === 'intro') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800" data-testid="demo-page">
        {/* Header */}
        <header className="border-b border-slate-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Link to="/" className="text-xl font-bold text-white">
                CONTABILIDADE NR-1
              </Link>
              <Link to="/login">
                <Button variant="outline" className="text-white border-slate-600 hover:bg-slate-700">
                  Acesso
                </Button>
              </Link>
            </div>
          </div>
        </header>

        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/20 text-teal-300 rounded-full text-sm font-medium mb-8">
            <Play className="w-4 h-4" />
            Demo Interativa (2 minutos)
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6">
            Experimente a Avaliação NR-1 Psicossocial
          </h1>
          
          <p className="text-xl text-slate-300 mb-8 max-w-2xl mx-auto">
            Responda 15 perguntas rápidas e veja na prática como funciona a classificação automática, 
            o plano de ação e o relatório PDF.
          </p>

          <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-8 mb-10 max-w-xl mx-auto">
            <h3 className="text-lg font-semibold text-white mb-4">O que você vai ver:</h3>
            <ul className="text-left space-y-3">
              {[
                "15 perguntas do questionário psicossocial",
                "Classificação automática (Baixo / Médio / Alto)",
                "Plano de ação pronto para o nível identificado",
                "Exemplo de PDF padronizado"
              ].map((item, idx) => (
                <li key={idx} className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-teal-400 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <Button 
            onClick={() => setStage('questions')}
            size="lg"
            className="bg-teal-500 hover:bg-teal-600 text-white px-10 py-6 text-lg"
            data-testid="start-demo-btn"
          >
            Iniciar Demo
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>

          <p className="text-slate-500 text-sm mt-6">
            Esta é uma demonstração. Nenhum dado é salvo.
          </p>
        </div>
      </div>
    );
  }

  // Questions Screen
  if (stage === 'questions') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white" data-testid="demo-questions">
        {/* Header */}
        <header className="border-b border-slate-200 bg-white sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Link to="/" className="text-xl font-bold text-slate-900">
                CONTABILIDADE NR-1
              </Link>
              <div className="flex items-center gap-4">
                <span className="text-sm text-slate-500">Demo</span>
                <Button variant="ghost" onClick={restartDemo} size="sm">
                  <RotateCcw className="w-4 h-4 mr-1" />
                  Reiniciar
                </Button>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-2xl mx-auto px-4 py-12">
          {/* Progress */}
          <div className="mb-8">
            <div className="flex justify-between text-sm text-slate-600 mb-2">
              <span>Pergunta {currentQuestion + 1} de {QUESTIONS.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Question Card */}
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-8">
              {QUESTIONS[currentQuestion].text}
            </h2>

            <div className="space-y-3">
              {OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleAnswer(option.value)}
                  className={`w-full p-4 rounded-xl border-2 text-left transition-all hover:scale-[1.02] ${option.color} hover:shadow-md`}
                  data-testid={`option-${option.value}`}
                >
                  <span className="font-medium">{option.label}</span>
                </button>
              ))}
            </div>

            {currentQuestion > 0 && (
              <button
                onClick={() => setCurrentQuestion(currentQuestion - 1)}
                className="mt-6 text-slate-500 hover:text-slate-700 flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Result Screen
  const riskConfig = {
    low: { 
      color: 'green', 
      icon: CheckCircle2, 
      label: 'BAIXO',
      bgGradient: 'from-green-500 to-emerald-600'
    },
    medium: { 
      color: 'yellow', 
      icon: AlertTriangle, 
      label: 'MÉDIO',
      bgGradient: 'from-yellow-500 to-orange-500'
    },
    high: { 
      color: 'red', 
      icon: XCircle, 
      label: 'ALTO',
      bgGradient: 'from-red-500 to-rose-600'
    }
  };

  const config = riskConfig[result];
  const Icon = config.icon;
  const plan = ACTION_PLANS[result];

  return (
    <div className="min-h-screen bg-slate-50" data-testid="demo-result">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-slate-900">
              CONTABILIDADE NR-1
            </Link>
            <Button variant="ghost" onClick={restartDemo} size="sm">
              <RotateCcw className="w-4 h-4 mr-1" />
              Refazer Demo
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Result Card */}
        <div className={`bg-gradient-to-r ${config.bgGradient} rounded-2xl p-8 text-white text-center mb-8`}>
          <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Icon className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Resultado da Avaliação</h1>
          <p className="text-xl opacity-90 mb-4">Nível de Risco Psicossocial</p>
          <div className="inline-block bg-white/20 px-6 py-3 rounded-full">
            <span className="text-3xl font-bold">{config.label}</span>
          </div>
        </div>

        {/* Action Plan */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8 mb-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">{plan.title}</h2>
          <p className="text-slate-600 mb-6">{plan.description}</p>

          <h3 className="text-lg font-semibold text-slate-800 mb-4">Ações Recomendadas:</h3>
          <ul className="space-y-3">
            {plan.actions.map((action, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 bg-${config.color}-100`}>
                  <span className={`text-xs font-bold text-${config.color}-600`}>{idx + 1}</span>
                </div>
                <span className="text-slate-700">{action}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* PDF Preview Button */}
        <div className="bg-slate-100 rounded-2xl p-6 mb-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <FileText className="w-8 h-8 text-slate-600" />
              <div>
                <h3 className="font-semibold text-slate-900">Relatório PDF</h3>
                <p className="text-sm text-slate-600">Veja como fica o documento gerado automaticamente</p>
              </div>
            </div>
            <Button 
              onClick={() => setShowPdfPreview(true)}
              variant="outline"
              data-testid="view-pdf-btn"
            >
              Ver Exemplo de PDF
            </Button>
          </div>
        </div>

        {/* CTAs */}
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl p-8 text-center">
          <h3 className="text-2xl font-bold text-white mb-4">
            Gostou? Acesse a plataforma completa.
          </h3>
          <p className="text-slate-300 mb-6">
            Com histórico, múltiplas avaliações, treinamentos e gestão centralizada.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/empresas">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white">
                <Building2 className="mr-2 h-5 w-5" />
                Sou Empresa
              </Button>
            </Link>
            <Link to="/contabilidade-estrategica">
              <Button size="lg" variant="outline" className="text-white border-slate-600 hover:bg-slate-700">
                <Briefcase className="mr-2 h-5 w-5" />
                Sou Contabilidade
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* PDF Preview Modal */}
      {showPdfPreview && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setShowPdfPreview(false)}>
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {/* PDF Header */}
            <div className="bg-slate-800 text-white p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-xl font-bold">RELATÓRIO DE AVALIAÇÃO NR-1 PSICOSSOCIAL</h1>
                  <p className="text-slate-300 mt-1">Documento gerado automaticamente pela plataforma</p>
                </div>
                <button onClick={() => setShowPdfPreview(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>
            </div>

            {/* PDF Content */}
            <div className="p-8 space-y-6">
              {/* Company Info */}
              <div className="border-b pb-4">
                <h2 className="font-bold text-slate-800 mb-2">DADOS DA EMPRESA</h2>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <p><span className="text-slate-500">Empresa:</span> Empresa Demonstração Ltda</p>
                  <p><span className="text-slate-500">CNPJ:</span> 00.000.000/0001-00</p>
                  <p><span className="text-slate-500">Data:</span> {new Date().toLocaleDateString('pt-BR')}</p>
                  <p><span className="text-slate-500">Responsável:</span> Avaliação Demo</p>
                </div>
              </div>

              {/* Result */}
              <div className={`p-4 rounded-lg bg-${config.color}-50 border border-${config.color}-200`}>
                <h2 className="font-bold text-slate-800 mb-2">RESULTADO DA AVALIAÇÃO</h2>
                <div className="flex items-center gap-3">
                  <Icon className={`w-8 h-8 text-${config.color}-600`} />
                  <div>
                    <p className={`text-2xl font-bold text-${config.color}-700`}>Risco {config.label}</p>
                    <p className="text-sm text-slate-600">Baseado em {QUESTIONS.length} critérios avaliados</p>
                  </div>
                </div>
              </div>

              {/* Action Plan Summary */}
              <div>
                <h2 className="font-bold text-slate-800 mb-3">PLANO DE AÇÃO RECOMENDADO</h2>
                <p className="text-sm text-slate-600 mb-3">{plan.description}</p>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  {plan.actions.slice(0, 5).map((action, idx) => (
                    <li key={idx} className="text-slate-700">{action}</li>
                  ))}
                </ol>
              </div>

              {/* Footer */}
              <div className="border-t pt-4 text-center text-xs text-slate-500">
                <p>Este documento foi gerado automaticamente pela plataforma Contabilidade NR-1.</p>
                <p>As recomendações devem ser adaptadas à realidade da empresa.</p>
              </div>
            </div>

            <div className="border-t p-4 bg-slate-50 text-center">
              <Button onClick={() => setShowPdfPreview(false)}>
                Fechar Preview
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DemoPage;

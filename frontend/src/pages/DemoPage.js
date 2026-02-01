import React, { useState, useEffect, Component } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  CheckCircle2, AlertTriangle, XCircle, ArrowRight, ArrowLeft, 
  FileText, Building2, Briefcase, Users, TrendingUp, Play, 
  MessageSquare, QrCode, Link2, BarChart3, Shield, Download,
  Clock, Target, Eye, ChevronRight, Phone, Calendar, RefreshCw,
  Layers, Lock, History, Clipboard
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

// Configurações dos modos de demonstração contextual
const DEMO_FOCUS_CONFIG = {
  nr1: {
    title: "Campanha NR-1 + Resultados",
    subtitle: "Avaliação Psicossocial Completa",
    color: "blue",
    icon: BarChart3,
    banner: "Foco: Campanha → Resultados → PDF de Relatório",
    observar: [
      "Como o RH configura e dispara uma campanha de avaliação",
      "Dashboard de riscos por setor, cargo e turno em tempo real",
      "Geração automática do Relatório NR-1 Psicossocial em PDF"
    ],
    defaultStep: 1,
    pdfLabel: "Relatório NR-1 Completo"
  },
  evidencias: {
    title: "Trilha de Evidências",
    subtitle: "Plano de Ação e Dossiê",
    color: "teal",
    icon: Clipboard,
    banner: "Foco: Plano de Ação + Evidências + Validação/Assinatura + Export",
    observar: [
      "Plano de ação gerado automaticamente com responsáveis e prazos",
      "Anexação de evidências com validação interna e assinatura",
      "Exportação do dossiê completo para auditorias"
    ],
    defaultStep: 5,
    pdfLabel: "Dossiê de Evidências"
  },
  privacidade: {
    title: "Privacidade e Anonimato",
    subtitle: "Regras de k-Anonimato",
    color: "purple",
    icon: Lock,
    banner: "Foco: Regras de N mínimo + Recortes Ocultados + Transparência no PDF",
    observar: [
      "Configuração de N_MIN (mínimo de respostas por grupo)",
      "Recortes com menos respostas aparecem ocultos automaticamente",
      "Transparência: o PDF indica quais grupos foram ocultados"
    ],
    defaultStep: 4,
    pdfLabel: "Nota Técnica de Privacidade"
  },
  ciclos: {
    title: "Ciclos de Avaliação",
    subtitle: "Baseline → Pulso → Pós-Ação",
    color: "amber",
    icon: History,
    banner: "Foco: Linha do Tempo com 3 campanhas fictícias e comparação visual",
    observar: [
      "Visualização de múltiplos ciclos de avaliação (histórico)",
      "Comparação entre Baseline, Pulso e Pós-Ação",
      "Relatório Comparativo mostrando evolução dos indicadores"
    ],
    defaultStep: 5,
    pdfLabel: "Relatório Comparativo de Ciclos"
  }
};

// Error Boundary para capturar erros de renderização
class DemoErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Demo Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center p-4">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Ops! Algo deu errado</h2>
            <p className="text-slate-400 mb-6">Por favor, recarregue a página</p>
            <Button 
              onClick={() => window.location.reload()} 
              className="bg-teal-500 hover:bg-teal-600"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Recarregar Página
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============ DADOS FICTÍCIOS DA CAMPANHA ============
const DEMO_CAMPAIGN = {
  name: "Avaliação NR-1 - Janeiro/2025",
  startDate: "06/01/2025",
  endDate: "20/01/2025",
  status: "Em andamento",
  totalEmployees: 127,
  totalResponses: 89,
  responseRate: 70.1,
  sectors: [
    { id: 1, name: "Administrativo", employees: 32, responses: 28, responseRate: 87.5 },
    { id: 2, name: "Operacional", employees: 65, responses: 41, responseRate: 63.1 },
    { id: 3, name: "Comercial", employees: 30, responses: 20, responseRate: 66.7 }
  ],
  roles: [
    { id: 1, name: "Analista", employees: 45, responses: 38 },
    { id: 2, name: "Operador", employees: 52, responses: 31 },
    { id: 3, name: "Supervisor", employees: 30, responses: 20 }
  ]
};

const DEMO_RESULTS = {
  company: {
    score: 42,
    risk: "medium",
    responses: 89,
    sufficient: true
  },
  bySector: [
    { name: "Operacional", score: 58, risk: "high", responses: 41, sufficient: true },
    { name: "Comercial", score: 45, risk: "medium", responses: 20, sufficient: true },
    { name: "Administrativo", score: 28, risk: "low", responses: 28, sufficient: true }
  ],
  byRole: [
    { name: "Operador", score: 61, risk: "high", responses: 31, sufficient: true },
    { name: "Supervisor", score: 44, risk: "medium", responses: 20, sufficient: true },
    { name: "Analista", score: 25, risk: "low", responses: 38, sufficient: true }
  ]
};

const ACTION_PLANS = {
  low: {
    title: "Plano de Acao - Risco BAIXO",
    color: "green",
    actions: [
      "Manter canais de comunicacao abertos entre equipes e lideranca",
      "Realizar pesquisas de clima semestralmente para acompanhamento",
      "Incentivar praticas de bem-estar e qualidade de vida",
      "Documentar e celebrar boas praticas existentes"
    ]
  },
  medium: {
    title: "Plano de Acao - Risco MEDIO",
    color: "yellow",
    actions: [
      "Revisar distribuicao de carga de trabalho e prazos",
      "Implementar programa de feedback estruturado",
      "Avaliar necessidade de flexibilizacao de horarios",
      "Criar espacos de escuta ativa com a lideranca",
      "Realizar treinamento sobre gestao de estresse para gestores"
    ]
  },
  high: {
    title: "Plano de Acao - Risco ALTO",
    color: "red",
    actions: [
      "Realizar diagnostico aprofundado com especialista em saude ocupacional",
      "Implementar programa de apoio psicologico aos colaboradores",
      "Revisar urgentemente estrutura de trabalho e metas",
      "Treinar lideranca em gestao humanizada e saude mental",
      "Criar comite de saude mental com reunioes quinzenais",
      "Contratar consultoria especializada em clima organizacional"
    ]
  }
};

// ============ COMPONENTES DO MENU LATERAL ============
const DEMO_STEPS = [
  { id: 1, title: "Visao Geral", icon: Eye, description: "O que e a plataforma" },
  { id: 2, title: "Como o RH Aplica", icon: MessageSquare, description: "WhatsApp, QR, Link" },
  { id: 3, title: "Tempo Real", icon: Clock, description: "Taxa de respostas" },
  { id: 4, title: "Dashboard de Riscos", icon: BarChart3, description: "Por setor e cargo" },
  { id: 5, title: "Evidencias e Trilha", icon: Shield, description: "Historico completo" },
  { id: 6, title: "Relatorio PDF", icon: FileText, description: "Exemplo baixavel" }
];

function DemoPage() {
  const [searchParams] = useSearchParams();
  const focus = searchParams.get('focus'); // nr1, evidencias, privacidade, ciclos
  const focusConfig = focus ? DEMO_FOCUS_CONFIG[focus] : null;
  
  const [currentStep, setCurrentStep] = useState(focusConfig?.defaultStep || 1);
  const [demoMode, setDemoMode] = useState(focus ? 'pme' : null); // Auto-select PME when focus is set

  // Se tiver focus, pula a tela de seleção
  useEffect(() => {
    if (focus && DEMO_FOCUS_CONFIG[focus]) {
      setDemoMode('pme');
      setCurrentStep(DEMO_FOCUS_CONFIG[focus].defaultStep);
    }
  }, [focus]);

  const getRiskColor = (risk) => {
    switch(risk) {
      case 'low': return 'text-green-600 bg-green-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'high': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getRiskLabel = (risk) => {
    switch(risk) {
      case 'low': return 'Baixo';
      case 'medium': return 'Medio';
      case 'high': return 'Alto';
      default: return 'N/A';
    }
  };

  const getRiskIcon = (risk) => {
    switch(risk) {
      case 'low': return CheckCircle2;
      case 'medium': return AlertTriangle;
      case 'high': return XCircle;
      default: return AlertTriangle;
    }
  };

  // ============ TELA INICIAL - ESCOLHA DO CENÁRIO ============
  if (!demoMode) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800">
        {/* Header */}
        <header className="border-b border-slate-800/50 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <Link to="/empresas" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">DL</span>
              </div>
              <span className="text-lg font-bold text-white">Dr. Line</span>
            </Link>
            <div className="flex items-center gap-3">
              <Link to="/precos">
                <Button variant="ghost" className="text-slate-300 hover:text-white">Preços</Button>
              </Link>
              <Link to="/quero-contato">
                <Button className="bg-teal-600 hover:bg-teal-700">Criar Conta</Button>
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-12">
          {/* Título */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-white mb-4">
              Demonstração do Painel
            </h1>
            <p className="text-xl text-slate-300 mb-2">
              Dr. Line Telemedicina Empresarial + Conformidade NR-1
            </p>
          </div>

          {/* Card de Aviso - Demonstração Ilustrativa */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-6 mb-10">
            <div className="flex items-start gap-4">
              <AlertTriangle className="h-6 w-6 text-amber-400 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">
                  Demonstração ilustrativa
                </h3>
                <p className="text-slate-300 text-sm mb-3">
                  Esta é uma demonstração com dados fictícios para mostrar as funcionalidades do painel. 
                  A plataforma real aplica <strong className="text-amber-400">regra de privacidade (k-anonimato)</strong>: 
                  só mostramos resultados por setor, cargo ou turno quando há pelo menos 5 respostas no grupo.
                </p>
                <p className="text-slate-400 text-sm">
                  Grupos com menos de 5 respostas aparecem apenas no resultado agregado da empresa, 
                  garantindo que não seja possível identificar quem respondeu o quê.
                </p>
              </div>
            </div>
          </div>

          {/* Escolha do Cenário */}
          <h2 className="text-2xl font-bold text-white text-center mb-8">
            Escolha o tamanho da empresa para ver a demonstração
          </h2>

          <div className="grid md:grid-cols-2 gap-6 mb-12">
            {/* Microempresa */}
            <button
              onClick={() => setDemoMode('micro')}
              className="group bg-slate-800/50 border border-slate-700 hover:border-teal-500 rounded-2xl p-8 text-left transition-all hover:shadow-lg hover:shadow-teal-500/10"
              data-testid="demo-microempresa-btn"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-teal-500/20 rounded-xl flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-teal-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Microempresa</h3>
                  <p className="text-slate-400 text-sm">Até 10 colaboradores</p>
                </div>
              </div>
              <ul className="space-y-2 text-slate-300 text-sm mb-6">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span>Resultados agregados da empresa</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span>Recortes por setor ficam ocultos (privacidade)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span>Plano de ação geral + dossiê simplificado</span>
                </li>
              </ul>
              <div className="flex items-center text-teal-400 font-medium group-hover:gap-2 transition-all">
                Ver Demo Microempresa <ArrowRight className="h-4 w-4 ml-2" />
              </div>
            </button>

            {/* PME */}
            <button
              onClick={() => setDemoMode('pme')}
              className="group bg-slate-800/50 border border-slate-700 hover:border-blue-500 rounded-2xl p-8 text-left transition-all hover:shadow-lg hover:shadow-blue-500/10"
              data-testid="demo-pme-btn"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <Users className="h-6 w-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">PME</h3>
                  <p className="text-slate-400 text-sm">50+ colaboradores</p>
                </div>
              </div>
              <ul className="space-y-2 text-slate-300 text-sm mb-6">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span>Heatmap por setor, cargo e turno</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span>Planos de ação segmentados por área</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                  <span>Dossiê completo para auditorias</span>
                </li>
              </ul>
              <div className="flex items-center text-blue-400 font-medium group-hover:gap-2 transition-all">
                Ver Demo PME <ArrowRight className="h-4 w-4 ml-2" />
              </div>
            </button>
          </div>

          {/* Seção Telemedicina */}
          <div className="bg-gradient-to-br from-rose-500/10 to-pink-500/10 border border-rose-500/30 rounded-xl p-8 mb-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-rose-500/20 rounded-lg flex items-center justify-center">
                <Target className="h-5 w-5 text-rose-400" />
              </div>
              <h3 className="text-xl font-bold text-white">Telemedicina Empresarial integrada</h3>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3 text-slate-300 text-sm">
                <p><strong className="text-white">Como funciona:</strong></p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-rose-400">1.</span>
                    <span>RH cadastra colaboradores no módulo interno</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-400">2.</span>
                    <span>Sistema envia e-mail automático com acesso à telemedicina</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-400">3.</span>
                    <span>Colaborador usa consultas 24/7 ilimitadas</span>
                  </li>
                </ul>
              </div>
              <div className="space-y-3 text-slate-300 text-sm">
                <p><strong className="text-white">Familiares:</strong></p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-rose-400 mt-0.5 flex-shrink-0" />
                    <span>R$ 29,90/mês por familiar adicional</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-rose-400 mt-0.5 flex-shrink-0" />
                    <span>Colaborador solicita inclusão + aceite digital</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-rose-400 mt-0.5 flex-shrink-0" />
                    <span>RH controla desconto em folha</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Mini FAQ */}
          <div className="bg-slate-800/50 rounded-xl p-8">
            <h3 className="text-xl font-bold text-white mb-6">Perguntas Frequentes</h3>
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-white mb-1">Os dados da demo são reais?</h4>
                <p className="text-slate-400 text-sm">Não. Todos os dados mostrados são fictícios para fins de demonstração.</p>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-1">O que é k-anonimato?</h4>
                <p className="text-slate-400 text-sm">É a regra que oculta resultados de grupos com menos de 5 respostas, garantindo anonimato.</p>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-1">Posso testar com minha empresa?</h4>
                <p className="text-slate-400 text-sm">Sim! Crie uma conta e faça uma campanha piloto. Os primeiros 7 dias são grátis.</p>
              </div>
            </div>
          </div>

          {/* CTAs */}
          <div className="flex justify-center gap-4 mt-10">
            <Link to="/precos">
              <Button size="lg" className="bg-teal-600 hover:bg-teal-700">
                <Target className="mr-2 h-5 w-5" />
                Simular Preço
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
                <Phone className="mr-2 h-5 w-5" />
                Falar com Especialista
              </Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ============ STEP 1: VISAO GERAL ============
  const renderStep1 = () => (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/20 text-teal-400 rounded-full text-sm font-medium mb-4">
          <Play className="w-4 h-4" />
          Tour Interativo
        </div>
        <h2 className="text-3xl font-bold text-white mb-4">
          Bem-vindo a Plataforma NR-1 Psicossocial
        </h2>
        <p className="text-slate-300 max-w-2xl mx-auto">
          Uma solucao completa para empresas gerenciarem avaliacoes de riscos psicossociais, 
          em conformidade com a NR-1 atualizada.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
          <div className="w-12 h-12 bg-teal-500/20 rounded-lg flex items-center justify-center mb-4">
            <Users className="w-6 h-6 text-teal-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">Avaliacao Anonima</h3>
          <p className="text-slate-400 text-sm">
            Colaboradores respondem de forma anonima, garantindo respostas honestas e conformidade com a LGPD.
          </p>
        </div>

        <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
          <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center mb-4">
            <BarChart3 className="w-6 h-6 text-blue-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">Dashboards em Tempo Real</h3>
          <p className="text-slate-400 text-sm">
            Acompanhe taxas de resposta e resultados agregados por setor, turno e cargo.
          </p>
        </div>

        <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
          <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center mb-4">
            <FileText className="w-6 h-6 text-purple-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-2">Relatorios PDF</h3>
          <p className="text-slate-400 text-sm">
            Gere evidencias documentais automaticamente para auditorias e fiscalizacoes.
          </p>
        </div>
      </div>

      <div className="bg-gradient-to-r from-teal-500/10 to-blue-500/10 rounded-xl p-6 border border-teal-500/20">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Target className="w-5 h-5 text-teal-400" />
          O que voce vera nesta demo:
        </h3>
        <div className="grid md:grid-cols-2 gap-4">
          {[
            "Como o RH configura e aplica questionarios",
            "Acompanhamento em tempo real das respostas",
            "Dashboard com classificacao de risco por grupo",
            "Planos de acao automaticos",
            "Trilha de evidencias para auditoria",
            "Exemplo de relatorio PDF completo"
          ].map((item, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-teal-400 flex-shrink-0" />
              <span className="text-slate-300 text-sm">{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ============ STEP 2: COMO O RH APLICA ============
  const renderStep2 = () => (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white mb-4">
          3 Formas de Aplicar o Questionario
        </h2>
        <p className="text-slate-300">
          O RH escolhe a melhor forma de alcançar todos os colaboradores
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* WhatsApp */}
        <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700 hover:border-green-500/50 transition-colors">
          <div className="w-14 h-14 bg-green-500/20 rounded-xl flex items-center justify-center mb-4">
            <MessageSquare className="w-7 h-7 text-green-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-3">WhatsApp</h3>
          <p className="text-slate-400 text-sm mb-4">
            Envie o link diretamente para grupos ou individuos via WhatsApp corporativo.
          </p>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-xs text-slate-500 mb-2">Exemplo de mensagem:</p>
            <p className="text-sm text-slate-300 italic">
              "Ola! Participe da avaliacao de bem-estar da empresa. E anonimo e leva 3 minutos: [link]"
            </p>
          </div>
        </div>

        {/* QR Code */}
        <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700 hover:border-blue-500/50 transition-colors">
          <div className="w-14 h-14 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4">
            <QrCode className="w-7 h-7 text-blue-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-3">QR Code / Kiosk</h3>
          <p className="text-slate-400 text-sm mb-4">
            Imprima QR Codes ou configure totens em areas comuns para acesso rapido.
          </p>
          <div className="bg-slate-900/50 rounded-lg p-4 flex items-center justify-center">
            <div className="w-24 h-24 bg-white rounded-lg flex items-center justify-center">
              <QrCode className="w-16 h-16 text-slate-800" />
            </div>
          </div>
        </div>

        {/* Link Direto */}
        <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700 hover:border-purple-500/50 transition-colors">
          <div className="w-14 h-14 bg-purple-500/20 rounded-xl flex items-center justify-center mb-4">
            <Link2 className="w-7 h-7 text-purple-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-3">Link Pre-Segmentado</h3>
          <p className="text-slate-400 text-sm mb-4">
            Gere links especificos por setor ou turno para facilitar a segmentacao.
          </p>
          <div className="bg-slate-900/50 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Administrativo:</span>
              <code className="text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded">/survey?setor=adm</code>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Operacional:</span>
              <code className="text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded">/survey?setor=op</code>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4">Campanha Ativa (Exemplo)</h3>
        <div className="grid md:grid-cols-4 gap-4">
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-xs text-slate-500 mb-1">Nome da Campanha</p>
            <p className="text-white font-medium">{DEMO_CAMPAIGN.name}</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-xs text-slate-500 mb-1">Periodo</p>
            <p className="text-white font-medium">{DEMO_CAMPAIGN.startDate} - {DEMO_CAMPAIGN.endDate}</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-xs text-slate-500 mb-1">Status</p>
            <span className="inline-flex items-center gap-1 text-green-400 font-medium">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              {DEMO_CAMPAIGN.status}
            </span>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-4">
            <p className="text-xs text-slate-500 mb-1">Total Colaboradores</p>
            <p className="text-white font-medium">{DEMO_CAMPAIGN.totalEmployees}</p>
          </div>
        </div>
      </div>
    </div>
  );

  // ============ STEP 3: TEMPO REAL ============
  const renderStep3 = () => (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white mb-4">
          Acompanhamento em Tempo Real
        </h2>
        <p className="text-slate-300">
          Veja quantos colaboradores ja responderam e identifique setores com baixa adesao
        </p>
      </div>

      {/* Card principal de taxa */}
      <div className="bg-gradient-to-r from-teal-500/20 to-blue-500/20 rounded-xl p-8 border border-teal-500/30">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <p className="text-slate-400 text-sm mb-1">Taxa de Resposta Geral</p>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-bold text-white">{DEMO_CAMPAIGN.responseRate}%</span>
              <span className="text-teal-400">+12% esta semana</span>
            </div>
            <p className="text-slate-400 mt-2">
              {DEMO_CAMPAIGN.totalResponses} de {DEMO_CAMPAIGN.totalEmployees} colaboradores
            </p>
          </div>
          <div className="w-full md:w-64">
            <Progress value={DEMO_CAMPAIGN.responseRate} className="h-4 bg-slate-700" />
          </div>
        </div>
      </div>

      {/* Taxa por setor */}
      <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-slate-400" />
          Taxa de Resposta por Setor
        </h3>
        <div className="space-y-4">
          {DEMO_CAMPAIGN.sectors.map((sector) => (
            <div key={sector.id} className="bg-slate-900/50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white font-medium">{sector.name}</span>
                <span className="text-slate-400 text-sm">
                  {sector.responses}/{sector.employees} colaboradores
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Progress value={sector.responseRate} className="h-2 flex-1 bg-slate-700" />
                <span className={`text-sm font-medium ${sector.responseRate >= 80 ? 'text-green-400' : sector.responseRate >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {sector.responseRate.toFixed(1)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Alerta de baixa adesao */}
      <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-yellow-400 font-medium">Atencao: Setor Operacional com baixa adesao</p>
          <p className="text-slate-400 text-sm mt-1">
            Considere enviar lembretes via WhatsApp ou disponibilizar totens no refeitorio.
          </p>
        </div>
      </div>
    </div>
  );

  // ============ STEP 4: DASHBOARD DE RISCOS ============
  const renderStep4 = () => (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white mb-4">
          Dashboard de Riscos Psicossociais
        </h2>
        <p className="text-slate-300">
          Visao agregada por setor e cargo - privacidade garantida com minimo de 5 respostas
        </p>
      </div>

      {/* Resultado geral da empresa */}
      <div className={`rounded-xl p-6 border ${DEMO_RESULTS.company.risk === 'medium' ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-slate-800/50 border-slate-700'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-sm mb-1">Classificacao Geral da Empresa</p>
            <div className="flex items-center gap-3">
              {React.createElement(getRiskIcon(DEMO_RESULTS.company.risk), {
                className: `w-8 h-8 ${DEMO_RESULTS.company.risk === 'low' ? 'text-green-500' : DEMO_RESULTS.company.risk === 'medium' ? 'text-yellow-500' : 'text-red-500'}`
              })}
              <span className="text-3xl font-bold text-white">
                Risco {getRiskLabel(DEMO_RESULTS.company.risk)}
              </span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-slate-400 text-sm">Score medio</p>
            <p className="text-2xl font-bold text-white">{DEMO_RESULTS.company.score}%</p>
          </div>
        </div>
      </div>

      {/* Ranking por setor */}
      <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-slate-400" />
          Ranking por Setor (do mais critico)
        </h3>
        <div className="space-y-3">
          {DEMO_RESULTS.bySector.map((sector, idx) => {
            const RiskIcon = getRiskIcon(sector.risk);
            return (
              <div key={idx} className="bg-slate-900/50 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-slate-500 font-mono text-sm">#{idx + 1}</span>
                  <div>
                    <p className="text-white font-medium">{sector.name}</p>
                    <p className="text-slate-400 text-xs">{sector.responses} respostas</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-white font-medium">{sector.score}%</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 ${getRiskColor(sector.risk)}`}>
                    <RiskIcon className="w-4 h-4" />
                    {getRiskLabel(sector.risk)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ranking por cargo */}
      <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-slate-400" />
          Ranking por Cargo (do mais critico)
        </h3>
        <div className="space-y-3">
          {DEMO_RESULTS.byRole.map((role, idx) => {
            const RiskIcon = getRiskIcon(role.risk);
            return (
              <div key={idx} className="bg-slate-900/50 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-slate-500 font-mono text-sm">#{idx + 1}</span>
                  <div>
                    <p className="text-white font-medium">{role.name}</p>
                    <p className="text-slate-400 text-xs">{role.responses} respostas</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-white font-medium">{role.score}%</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 ${getRiskColor(role.risk)}`}>
                    <RiskIcon className="w-4 h-4" />
                    {getRiskLabel(role.risk)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Plano de acao do grupo mais critico */}
      <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
          <XCircle className="w-5 h-5 text-red-500" />
          Plano de Acao - Setor Operacional (Risco Alto)
        </h3>
        <ul className="space-y-2">
          {ACTION_PLANS.high.actions.slice(0, 4).map((action, idx) => (
            <li key={idx} className="flex items-start gap-2 text-slate-300 text-sm">
              <span className="text-red-400 mt-1">•</span>
              {action}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  // ============ STEP 5: EVIDENCIAS E TRILHA ============
  const renderStep5 = () => (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white mb-4">
          Evidencias e Trilha de Auditoria
        </h2>
        <p className="text-slate-300">
          Historico completo de todas as acoes para fiscalizacao e compliance
        </p>
      </div>

      {/* Timeline de eventos */}
      <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-slate-400" />
          Historico de Eventos
        </h3>
        <div className="space-y-4">
          {[
            { date: "15/01/2025 14:32", event: "Relatorio PDF gerado", user: "Maria Silva (RH)", type: "pdf" },
            { date: "15/01/2025 10:15", event: "89a resposta registrada", user: "Sistema", type: "response" },
            { date: "14/01/2025 16:45", event: "Lembrete enviado via WhatsApp", user: "Joao Santos (RH)", type: "reminder" },
            { date: "10/01/2025 09:00", event: "Campanha iniciada", user: "Maria Silva (RH)", type: "start" },
            { date: "06/01/2025 11:30", event: "Campanha criada: Janeiro/2025", user: "Maria Silva (RH)", type: "create" },
            { date: "05/01/2025 15:00", event: "Estrutura de setores configurada", user: "Maria Silva (RH)", type: "config" }
          ].map((item, idx) => (
            <div key={idx} className="flex items-start gap-4 p-3 bg-slate-900/50 rounded-lg">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                item.type === 'pdf' ? 'bg-purple-500/20' :
                item.type === 'response' ? 'bg-green-500/20' :
                item.type === 'reminder' ? 'bg-blue-500/20' :
                item.type === 'start' ? 'bg-teal-500/20' :
                'bg-slate-500/20'
              }`}>
                {item.type === 'pdf' && <FileText className="w-5 h-5 text-purple-400" />}
                {item.type === 'response' && <CheckCircle2 className="w-5 h-5 text-green-400" />}
                {item.type === 'reminder' && <MessageSquare className="w-5 h-5 text-blue-400" />}
                {item.type === 'start' && <Play className="w-5 h-5 text-teal-400" />}
                {item.type === 'create' && <Calendar className="w-5 h-5 text-slate-400" />}
                {item.type === 'config' && <Building2 className="w-5 h-5 text-slate-400" />}
              </div>
              <div className="flex-1">
                <p className="text-white font-medium">{item.event}</p>
                <p className="text-slate-400 text-sm">{item.user}</p>
              </div>
              <span className="text-slate-500 text-xs">{item.date}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Documentos gerados */}
      <div className="bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-slate-400" />
          Documentos Gerados
        </h3>
        <div className="space-y-3">
          {[
            { name: "Relatorio_NR1_Janeiro2025_Empresa.pdf", date: "15/01/2025", size: "245 KB" },
            { name: "Relatorio_NR1_Janeiro2025_Operacional.pdf", date: "15/01/2025", size: "198 KB" },
            { name: "Relatorio_NR1_Dezembro2024_Empresa.pdf", date: "20/12/2024", size: "234 KB" }
          ].map((doc, idx) => (
            <div key={idx} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
              <div className="flex items-center gap-3">
                <FileText className="w-8 h-8 text-red-400" />
                <div>
                  <p className="text-white text-sm font-medium">{doc.name}</p>
                  <p className="text-slate-500 text-xs">{doc.date} - {doc.size}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white">
                <Download className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Info sobre conformidade */}
      <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-4 flex items-start gap-3">
        <Shield className="w-5 h-5 text-teal-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-teal-400 font-medium">Conformidade com NR-1 e LGPD</p>
          <p className="text-slate-400 text-sm mt-1">
            Todos os dados sao anonimos e agregados. Historico completo de acoes para apresentar em fiscalizacoes.
          </p>
        </div>
      </div>
    </div>
  );

  // ============ STEP 6: RELATORIO PDF ============
  const renderStep6 = () => (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-white mb-4">
          Relatorio PDF para Evidencia
        </h2>
        <p className="text-slate-300">
          Documento padronizado pronto para auditorias e fiscalizacoes
        </p>
      </div>

      {/* Preview do PDF */}
      <div className="bg-white rounded-xl overflow-hidden shadow-2xl max-w-3xl mx-auto">
        {/* Header do PDF */}
        <div className="bg-slate-800 text-white p-6">
          <h1 className="text-xl font-bold">RELATORIO DE AVALIACAO NR-1 PSICOSSOCIAL</h1>
          <p className="text-slate-300 mt-1">Documento gerado automaticamente pela plataforma</p>
        </div>

        {/* Conteudo do PDF */}
        <div className="p-8 space-y-6">
          {/* Dados da empresa */}
          <div className="border-b pb-4">
            <h2 className="font-bold text-slate-800 mb-2">DADOS DA EMPRESA</h2>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <p><span className="text-slate-500">Empresa:</span> <span className="text-slate-800">Empresa Demonstracao Ltda</span></p>
              <p><span className="text-slate-500">CNPJ:</span> <span className="text-slate-800">00.000.000/0001-00</span></p>
              <p><span className="text-slate-500">Periodo:</span> <span className="text-slate-800">Janeiro/2025</span></p>
              <p><span className="text-slate-500">Responsavel:</span> <span className="text-slate-800">Maria Silva</span></p>
            </div>
          </div>

          {/* Resultado */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h2 className="font-bold text-slate-800 mb-2">RESULTADO DA AVALIACAO</h2>
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-yellow-600" />
              <div>
                <p className="text-2xl font-bold text-yellow-700">Risco MEDIO</p>
                <p className="text-sm text-slate-600">Baseado em 89 respostas validas (70.1% de adesao)</p>
              </div>
            </div>
          </div>

          {/* Resumo por setor */}
          <div>
            <h2 className="font-bold text-slate-800 mb-3">RESULTADO POR SETOR</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 text-slate-600">Setor</th>
                  <th className="text-center py-2 text-slate-600">Respostas</th>
                  <th className="text-center py-2 text-slate-600">Score</th>
                  <th className="text-right py-2 text-slate-600">Classificacao</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-2 text-slate-800">Operacional</td>
                  <td className="text-center text-slate-600">41</td>
                  <td className="text-center text-slate-600">58%</td>
                  <td className="text-right"><span className="text-red-600 font-medium">Alto</span></td>
                </tr>
                <tr className="border-b">
                  <td className="py-2 text-slate-800">Comercial</td>
                  <td className="text-center text-slate-600">20</td>
                  <td className="text-center text-slate-600">45%</td>
                  <td className="text-right"><span className="text-yellow-600 font-medium">Medio</span></td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-800">Administrativo</td>
                  <td className="text-center text-slate-600">28</td>
                  <td className="text-center text-slate-600">28%</td>
                  <td className="text-right"><span className="text-green-600 font-medium">Baixo</span></td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Plano de acao */}
          <div>
            <h2 className="font-bold text-slate-800 mb-3">PLANO DE ACAO RECOMENDADO</h2>
            <ol className="list-decimal list-inside space-y-1 text-sm text-slate-700">
              <li>Revisar distribuicao de carga de trabalho e prazos</li>
              <li>Implementar programa de feedback estruturado</li>
              <li>Avaliar necessidade de flexibilizacao de horarios</li>
              <li>Criar espacos de escuta ativa com a lideranca</li>
              <li>Realizar treinamento sobre gestao de estresse</li>
            </ol>
          </div>

          {/* Rodape */}
          <div className="border-t pt-4 text-center text-xs text-slate-500">
            <p>Este documento foi gerado automaticamente pela plataforma CONTABILIDADE OFICIAL NR-1.</p>
            <p>Data de geracao: 15/01/2025 14:32 - Valido como evidencia de conformidade.</p>
          </div>
        </div>
      </div>

      {/* Botao de download */}
      <div className="text-center">
        <a 
          href="/api/demo/pdf-exemplo"
          download="Relatorio_NR1_Exemplo.pdf"
          className="inline-flex"
        >
          <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white" data-testid="download-pdf-btn">
            <Download className="mr-2 h-5 w-5" />
            Baixar PDF de Exemplo
          </Button>
        </a>
      </div>
    </div>
  );

  // ============ RENDERIZACAO DO STEP ATUAL ============
  const renderCurrentStep = () => {
    switch(currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      case 5: return renderStep5();
      case 6: return renderStep6();
      default: return renderStep1();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800" data-testid="demo-page">
      {/* Header */}
      <header className="border-b border-slate-700 sticky top-0 z-50 bg-slate-900/90 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Link to="/empresas" className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">DL</span>
                </div>
                <span className="text-lg font-bold text-white">Dr. Line</span>
              </Link>
              <span className="text-slate-600">|</span>
              <button 
                onClick={() => setDemoMode(null)}
                className="text-sm text-slate-400 hover:text-white flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </button>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-400 hidden sm:block">
                Demo {demoMode === 'micro' ? 'Microempresa' : 'PME (50+)'}
              </span>
              <Link to="/login">
                <Button variant="outline" className="text-white border-slate-600 hover:bg-slate-700">
                  Acesso
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Menu Lateral */}
        <aside className="w-64 lg:w-72 min-h-[calc(100vh-64px)] bg-slate-900/50 border-r border-slate-700 p-4 hidden md:block">
          <div className="sticky top-20">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 px-3">
              Tour em 6 Passos
            </h3>
            <nav className="space-y-1">
              {DEMO_STEPS.map((step) => {
                const StepIcon = step.icon;
                const isActive = currentStep === step.id;
                const isCompleted = currentStep > step.id;
                
                return (
                  <button
                    key={step.id}
                    onClick={() => setCurrentStep(step.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all text-left ${
                      isActive 
                        ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30' 
                        : isCompleted
                          ? 'text-slate-300 hover:bg-slate-800/50'
                          : 'text-slate-400 hover:bg-slate-800/50'
                    }`}
                    data-testid={`demo-step-${step.id}`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      isActive ? 'bg-teal-500/30' : isCompleted ? 'bg-green-500/20' : 'bg-slate-700'
                    }`}>
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-green-400" />
                      ) : (
                        <StepIcon className={`w-4 h-4 ${isActive ? 'text-teal-400' : 'text-slate-500'}`} />
                      )}
                    </div>
                    <div>
                      <p className={`text-sm font-medium ${isActive ? 'text-teal-400' : ''}`}>
                        {step.id}. {step.title}
                      </p>
                      <p className="text-xs text-slate-500">{step.description}</p>
                    </div>
                  </button>
                );
              })}
            </nav>

            {/* CTAs no menu */}
            <div className="mt-8 space-y-2 px-3">
              <Link to="/planos" className="block">
                <Button variant="outline" size="sm" className="w-full text-white border-slate-600 hover:bg-slate-700" data-testid="demo-ver-planos">
                  Ver Planos
                </Button>
              </Link>
              <Link to="/contato" className="block">
                <Button variant="ghost" size="sm" className="w-full text-slate-400 hover:text-white" data-testid="demo-falar-especialista">
                  <Phone className="w-4 h-4 mr-2" />
                  Falar com Especialista
                </Button>
              </Link>
            </div>
          </div>
        </aside>

        {/* Conteudo Principal */}
        <main className="flex-1 p-6 lg:p-10">
          <div className="max-w-4xl mx-auto">
            {/* Banner Contextual quando vem de outra página */}
            {focusConfig && (
              <div className={`mb-6 p-6 rounded-xl border bg-${focusConfig.color}-500/10 border-${focusConfig.color}-500/30`}
                   style={{
                     backgroundColor: focusConfig.color === 'blue' ? 'rgba(59, 130, 246, 0.1)' :
                                     focusConfig.color === 'teal' ? 'rgba(20, 184, 166, 0.1)' :
                                     focusConfig.color === 'purple' ? 'rgba(168, 85, 247, 0.1)' :
                                     'rgba(245, 158, 11, 0.1)',
                     borderColor: focusConfig.color === 'blue' ? 'rgba(59, 130, 246, 0.3)' :
                                 focusConfig.color === 'teal' ? 'rgba(20, 184, 166, 0.3)' :
                                 focusConfig.color === 'purple' ? 'rgba(168, 85, 247, 0.3)' :
                                 'rgba(245, 158, 11, 0.3)'
                   }}>
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0`}
                       style={{
                         backgroundColor: focusConfig.color === 'blue' ? 'rgba(59, 130, 246, 0.2)' :
                                         focusConfig.color === 'teal' ? 'rgba(20, 184, 166, 0.2)' :
                                         focusConfig.color === 'purple' ? 'rgba(168, 85, 247, 0.2)' :
                                         'rgba(245, 158, 11, 0.2)'
                       }}>
                    <focusConfig.icon className={`w-6 h-6`} 
                                      style={{
                                        color: focusConfig.color === 'blue' ? '#60a5fa' :
                                               focusConfig.color === 'teal' ? '#2dd4bf' :
                                               focusConfig.color === 'purple' ? '#c084fc' :
                                               '#fbbf24'
                                      }} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs uppercase tracking-wider font-semibold"
                            style={{
                              color: focusConfig.color === 'blue' ? '#60a5fa' :
                                     focusConfig.color === 'teal' ? '#2dd4bf' :
                                     focusConfig.color === 'purple' ? '#c084fc' :
                                     '#fbbf24'
                            }}>
                        Demonstração
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-1">{focusConfig.title}</h3>
                    <p className="text-slate-300 text-sm mb-4">{focusConfig.banner}</p>
                    
                    <div className="bg-slate-800/50 rounded-lg p-4">
                      <p className="text-xs uppercase tracking-wider text-slate-500 mb-2 font-semibold">O que observar aqui:</p>
                      <ul className="space-y-2">
                        {focusConfig.observar.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-slate-300">
                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" 
                                         style={{
                                           color: focusConfig.color === 'blue' ? '#60a5fa' :
                                                  focusConfig.color === 'teal' ? '#2dd4bf' :
                                                  focusConfig.color === 'purple' ? '#c084fc' :
                                                  '#fbbf24'
                                         }} />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Mobile: Step indicator */}
            <div className="md:hidden mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-slate-400">Passo {currentStep} de 6</span>
                <span className="text-sm text-teal-400">{DEMO_STEPS[currentStep - 1].title}</span>
              </div>
              <Progress value={(currentStep / 6) * 100} className="h-1 bg-slate-700" />
            </div>

            {/* Conteudo do step */}
            <div key={`step-${currentStep}`}>
              {renderCurrentStep()}
            </div>

            {/* Navegacao inferior */}
            <div className="mt-10 flex items-center justify-between border-t border-slate-700 pt-6">
              <Button
                variant="ghost"
                onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
                disabled={currentStep === 1}
                className="text-slate-400 hover:text-white disabled:opacity-30"
                data-testid="demo-prev-btn"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Anterior
              </Button>

              {currentStep < 6 ? (
                <Button
                  onClick={() => setCurrentStep(currentStep + 1)}
                  className="bg-teal-500 hover:bg-teal-600 text-white"
                  data-testid="demo-next-btn"
                >
                  Proximo
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <div className="flex gap-3">
                  <Link to="/empresas">
                    <Button className="bg-teal-500 hover:bg-teal-600 text-white" data-testid="demo-sou-empresa">
                      <Building2 className="w-4 h-4 mr-2" />
                      Sou Empresa
                    </Button>
                  </Link>
                  <Link to="/contabilidade-estrategica">
                    <Button variant="outline" className="text-white border-slate-600 hover:bg-slate-700" data-testid="demo-sou-contabilidade">
                      <Briefcase className="w-4 h-4 mr-2" />
                      Sou Contabilidade
                    </Button>
                  </Link>
                </div>
              )}
            </div>

            {/* Links adicionais no final */}
            {currentStep === 6 && (
              <div className="mt-6 text-center space-x-4">
                <Link to="/parceiros" className="text-teal-400 hover:text-teal-300 text-sm" data-testid="demo-seja-representante">
                  Seja um Representante
                </Link>
                <span className="text-slate-600">|</span>
                <Link to="/contato" className="text-slate-400 hover:text-white text-sm">
                  Falar com Especialista
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

// Exportar com Error Boundary
function DemoPageWithErrorBoundary() {
  return (
    <DemoErrorBoundary>
      <DemoPage />
    </DemoErrorBoundary>
  );
}

export default DemoPageWithErrorBoundary;

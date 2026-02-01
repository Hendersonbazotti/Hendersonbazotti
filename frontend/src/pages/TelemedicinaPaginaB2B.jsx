import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Stethoscope, Clock, Users, Heart, Baby, CheckCircle2,
  ArrowRight, Phone, Shield, Smartphone, Mail, Calculator,
  Video, FileText, MapPin, Calendar, Download, Upload,
  CreditCard, UserPlus, ClipboardList, MessageSquare, Globe,
  Activity, Lock, History, Zap, ChevronRight, Star
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

function TelemedicinaPaginaB2B() {
  // Benefícios para o colaborador
  const beneficiosColaborador = [
    {
      icon: Clock,
      titulo: "Atendimento 24/7",
      desc: "Consultas disponíveis 24 horas por dia, 7 dias por semana, incluindo feriados. Sem necessidade de agendamento prévio."
    },
    {
      icon: Stethoscope,
      titulo: "Clínico Geral e Pediatria",
      desc: "Médicos clínicos gerais e pediatras prontos para atender você e seus filhos, com orientação completa e conduta médica."
    },
    {
      icon: Globe,
      titulo: "Acesso de Qualquer Lugar",
      desc: "Use de qualquer cidade do Brasil. Basta ter acesso à internet no celular ou computador."
    },
    {
      icon: Video,
      titulo: "Atendimento por Vídeo",
      desc: "Consulta por videochamada com médico real. Você conversa, tira dúvidas e recebe orientações personalizadas."
    },
    {
      icon: FileText,
      titulo: "Receita Digital e Exames",
      desc: "Quando clinicamente indicado, o médico pode emitir receita digital válida em farmácias e/ou pedido de exames laboratoriais."
    },
    {
      icon: History,
      titulo: "Reconsulta e Acompanhamento",
      desc: "Após exames, você pode retornar ao médico para mostrar resultados e continuar o acompanhamento."
    },
    {
      icon: Zap,
      titulo: "Praticidade Total",
      desc: "Sem deslocamento, sem falta no trabalho, sem filas. Atendimento rápido e objetivo direto do seu celular."
    },
    {
      icon: Lock,
      titulo: "Segurança e Privacidade",
      desc: "Registro completo do atendimento na sua conta pessoal. Histórico médico seguro e disponível para você."
    }
  ];

  // Timeline de como funciona
  const comoFunciona = [
    {
      num: 1,
      titulo: "Acesse sua área",
      desc: "Entre no app ou site com seu login e senha fornecidos pelo RH da sua empresa."
    },
    {
      num: 2,
      titulo: "Escolha o atendimento",
      desc: "Selecione 'Clínico Geral' ou 'Pediatria' conforme sua necessidade."
    },
    {
      num: 3,
      titulo: "Entre na fila",
      desc: "Clique em 'Solicitar Atendimento' e aguarde o médico entrar na chamada (tempo médio: 5-15 min)."
    },
    {
      num: 4,
      titulo: "Converse com o médico",
      desc: "Videochamada direta com médico que vai ouvir suas queixas e orientar a conduta."
    },
    {
      num: 5,
      titulo: "Receba orientações",
      desc: "Se necessário: receita digital, pedido de exames, atestado ou orientações específicas."
    },
    {
      num: 6,
      titulo: "Histórico disponível",
      desc: "Todas as consultas ficam registradas. Você pode anexar exames para reconsulta."
    }
  ];

  // Para o RH
  const paraRH = [
    {
      icon: Upload,
      titulo: "Cadastro Simples",
      desc: "Cadastre colaboradores manualmente ou importe em massa via CSV com nome, CPF, e-mail e telefone."
    },
    {
      icon: Smartphone,
      titulo: "Botão 'Enviar para Telemedicina'",
      desc: "Um clique para enviar o colaborador ao sistema. Status acompanhado: pendente → enviado → ativo → erro."
    },
    {
      icon: Mail,
      titulo: "E-mail Automático",
      desc: "Colaborador recebe e-mail com link de acesso, login e instruções para criar senha."
    },
    {
      icon: ClipboardList,
      titulo: "Relatório de Ativos",
      desc: "Veja quantos colaboradores estão ativos por competência (mês/ano) sem dados clínicos."
    },
    {
      icon: Download,
      titulo: "Exportação para Auditoria",
      desc: "Exporte lista de colaboradores enviados com data/hora em CSV para controle interno."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-900" data-testid="telemedicina-b2b-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="pt-24 pb-20 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-rose-500/10 text-rose-400 rounded-full text-sm font-medium mb-6">
              <Heart className="h-4 w-4 fill-rose-400" />
              Benefício Corporativo de Saúde
            </div>
            <h1 className="text-4xl lg:text-6xl font-bold text-white mb-6 leading-tight">
              Dr. Line Telemedicina<br />
              Empresarial 24/7
            </h1>
            <p className="text-xl lg:text-2xl text-slate-300 mb-4 max-w-3xl mx-auto">
              Clínico geral e pediatria 24h, atendimento por vídeo, sem agendamento 
              e com acesso rápido no celular.
            </p>
            <p className="text-lg text-slate-400 mb-8 max-w-2xl mx-auto">
              Um benefício de saúde que seus colaboradores vão usar de verdade. 
              Consultas ilimitadas, receitas digitais e acompanhamento médico.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/precos">
                <Button size="lg" className="bg-rose-600 hover:bg-rose-700 text-lg px-8 py-6">
                  <Calculator className="mr-2 h-5 w-5" />
                  Simular Preço
                </Button>
              </Link>
              <Link to="/quero-contato">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800 text-lg px-8 py-6">
                  Criar Conta e Começar
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/quero-contato">
                <Button size="lg" variant="ghost" className="text-slate-300 hover:text-white text-lg px-8 py-6">
                  <Phone className="mr-2 h-5 w-5" />
                  Falar com Especialista
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Seção 1: Benefícios para o Colaborador */}
      <section className="py-20 bg-slate-800/30" id="beneficios">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-500/10 text-green-400 rounded-full text-sm font-medium mb-4">
              <Star className="h-4 w-4" />
              Para o Colaborador
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Benefícios do Atendimento
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-lg">
              Tudo o que você precisa para cuidar da sua saúde e da sua família, 
              sem sair de casa e sem pagar nada além do que a empresa já oferece.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {beneficiosColaborador.map((item, i) => (
              <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 hover:border-rose-500/50 transition-colors">
                <div className="w-12 h-12 bg-rose-500/10 rounded-lg flex items-center justify-center mb-4">
                  <item.icon className="h-6 w-6 text-rose-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{item.titulo}</h3>
                <p className="text-slate-400 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Seção 2: Como Funciona na Prática */}
      <section className="py-20 bg-slate-900" id="como-funciona">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 text-blue-400 rounded-full text-sm font-medium mb-4">
              <Activity className="h-4 w-4" />
              Passo a Passo
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Como Funciona na Prática
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-lg">
              Da solicitação à receita digital, em poucos minutos.
            </p>
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="relative">
              {/* Linha vertical */}
              <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-rose-500 via-blue-500 to-green-500 hidden md:block"></div>
              
              <div className="space-y-8">
                {comoFunciona.map((step, i) => (
                  <div key={i} className="flex gap-6 items-start">
                    <div className="relative z-10 flex-shrink-0">
                      <div className="w-16 h-16 bg-slate-800 border-2 border-rose-500/50 rounded-full flex items-center justify-center">
                        <span className="text-2xl font-bold text-rose-400">{step.num}</span>
                      </div>
                    </div>
                    <div className="flex-1 bg-slate-800/50 border border-slate-700 rounded-xl p-6 mt-2">
                      <h3 className="text-xl font-semibold text-white mb-2">{step.titulo}</h3>
                      <p className="text-slate-400">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Seção 3: Para o RH */}
      <section className="py-20 bg-slate-800/30" id="para-rh">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/10 text-teal-400 rounded-full text-sm font-medium mb-4">
              <Users className="h-4 w-4" />
              Para o RH
            </div>
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Ativação e Gestão Simples
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto text-lg">
              Cadastre colaboradores, envie para a telemedicina e acompanhe os ativos 
              diretamente no seu painel.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {paraRH.map((item, i) => (
              <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <div className="w-12 h-12 bg-teal-500/10 rounded-lg flex items-center justify-center mb-4">
                  <item.icon className="h-6 w-6 text-teal-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{item.titulo}</h3>
                <p className="text-slate-400 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Fluxo visual */}
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-8">
            <h3 className="text-xl font-bold text-white mb-6 text-center">Fluxo de Ativação</h3>
            <div className="flex flex-wrap justify-center items-center gap-4">
              <div className="flex items-center gap-2 bg-slate-700/50 px-4 py-2 rounded-lg">
                <UserPlus className="h-5 w-5 text-teal-400" />
                <span className="text-white text-sm">Cadastrar</span>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-500" />
              <div className="flex items-center gap-2 bg-slate-700/50 px-4 py-2 rounded-lg">
                <Smartphone className="h-5 w-5 text-blue-400" />
                <span className="text-white text-sm">Enviar</span>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-500" />
              <div className="flex items-center gap-2 bg-yellow-500/20 px-4 py-2 rounded-lg">
                <Clock className="h-5 w-5 text-yellow-400" />
                <span className="text-yellow-300 text-sm">Pendente</span>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-500" />
              <div className="flex items-center gap-2 bg-green-500/20 px-4 py-2 rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-green-400" />
                <span className="text-green-300 text-sm">Ativo</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Seção 4: Familiares R$ 29,90 */}
      <section className="py-20 bg-gradient-to-b from-slate-900 to-slate-800" id="familiares">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="bg-gradient-to-r from-rose-500/10 to-purple-500/10 border border-rose-500/30 rounded-2xl p-8 lg:p-12">
              <div className="flex flex-col lg:flex-row gap-8 items-center">
                <div className="flex-1">
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-rose-500/20 text-rose-400 rounded-full text-sm font-medium mb-4">
                    <Heart className="h-4 w-4" />
                    Opcional
                  </div>
                  <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
                    Familiares por R$ 29,90/mês
                  </h2>
                  <p className="text-slate-300 mb-6 text-lg">
                    O colaborador pode incluir cônjuge, filhos e dependentes diretos 
                    com desconto em folha. Mais saúde para a família inteira.
                  </p>
                  
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-400 mt-0.5" />
                      <div>
                        <span className="text-white font-medium">Solicitação pelo colaborador</span>
                        <p className="text-slate-400 text-sm">O colaborador solicita adesão de familiares pelo seu painel</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-400 mt-0.5" />
                      <div>
                        <span className="text-white font-medium">Aprovação pelo RH</span>
                        <p className="text-slate-400 text-sm">RH aprova/reprova e registra aceite com data/hora</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-400 mt-0.5" />
                      <div>
                        <span className="text-white font-medium">Desconto em folha</span>
                        <p className="text-slate-400 text-sm">R$ 29,90 por familiar/mês, com export por competência</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-400 mt-0.5" />
                      <div>
                        <span className="text-white font-medium">Histórico completo</span>
                        <p className="text-slate-400 text-sm">Registro de todas as adesões para auditoria</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex-shrink-0">
                  <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 text-center">
                    <p className="text-slate-400 text-sm mb-1">Apenas</p>
                    <div className="flex items-baseline justify-center gap-1">
                      <span className="text-4xl font-bold text-white">R$ 29</span>
                      <span className="text-xl text-slate-400">,90</span>
                    </div>
                    <p className="text-slate-400 text-sm">por familiar/mês</p>
                    <p className="text-rose-400 text-xs mt-2">Desconto em folha</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Seção 5: CTA Final */}
      <section className="py-20 bg-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Comece Hoje
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto mb-8 text-lg">
              Ofereça um benefício de saúde que seus colaboradores vão usar de verdade.
              Configuração rápida, uso imediato.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/precos">
                <Button size="lg" className="bg-rose-600 hover:bg-rose-700 text-lg px-8 py-6">
                  <Calculator className="mr-2 h-5 w-5" />
                  Simular Preço
                </Button>
              </Link>
              <Link to="/quero-contato">
                <Button size="lg" className="bg-teal-600 hover:bg-teal-700 text-lg px-8 py-6">
                  Criar Conta e Começar
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link to="/quero-contato">
                <Button size="lg" variant="outline" className="border-slate-600 text-white hover:bg-slate-800 text-lg px-8 py-6">
                  <Phone className="mr-2 h-5 w-5" />
                  Falar com Especialista
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ rápido */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-white mb-8 text-center">Perguntas Frequentes</h2>
          <div className="space-y-4">
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-white font-semibold mb-2">O atendimento é realmente 24 horas?</h3>
              <p className="text-slate-400">Sim. Você pode solicitar consulta a qualquer hora do dia ou da noite, incluindo fins de semana e feriados.</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-white font-semibold mb-2">O médico pode passar receita?</h3>
              <p className="text-slate-400">Sim. Quando clinicamente indicado, o médico emite receita digital válida em todas as farmácias do Brasil.</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-white font-semibold mb-2">Meus filhos podem ser atendidos?</h3>
              <p className="text-slate-400">Sim. Temos pediatras disponíveis 24h. Dependentes cobertos pelo plano também têm acesso.</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
              <h3 className="text-white font-semibold mb-2">O RH vê meus dados médicos?</h3>
              <p className="text-slate-400">Não. O RH só vê dados administrativos (quem está ativo). Seus dados clínicos são sigilosos e ficam apenas na sua conta.</p>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default TelemedicinaPaginaB2B;

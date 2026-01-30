import React from 'react';
import { Link } from 'react-router-dom';
import { 
  CheckCircle2, Shield, BarChart3, FileText, Users, Clock, 
  ArrowRight, Phone, Building2, Play, Target, TrendingUp, 
  Award, Zap, Eye, AlertTriangle, Video, MessageSquare,
  UserCheck, MapPin, Briefcase, Heart, BookOpen, Scale
} from 'lucide-react';
import { Button } from '@/components/ui/button';

function PortalSESIFIEP() {
  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="portal-sesi-page">
      {/* Header/Menu */}
      <header className="border-b border-slate-700/50 sticky top-0 z-50 bg-slate-900/95 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <span className="text-xl font-bold text-white">
              Portal NR-1 SESI/FIEP
            </span>
            <nav className="hidden lg:flex items-center gap-4 text-sm">
              <button onClick={() => scrollToSection('visao-geral')} className="text-slate-300 hover:text-white transition-colors">Visão Geral</button>
              <button onClick={() => scrollToSection('como-funciona')} className="text-slate-300 hover:text-white transition-colors">Como Funciona</button>
              <button onClick={() => scrollToSection('plataforma')} className="text-slate-300 hover:text-white transition-colors">Plataforma</button>
              <button onClick={() => scrollToSection('telemedicina')} className="text-slate-300 hover:text-white transition-colors">Telemedicina</button>
              <button onClick={() => scrollToSection('planos')} className="text-slate-300 hover:text-white transition-colors">Planos</button>
              <button onClick={() => scrollToSection('parcerias')} className="text-slate-300 hover:text-white transition-colors">Parcerias</button>
              <button onClick={() => scrollToSection('demo')} className="text-slate-300 hover:text-white transition-colors">Demonstração</button>
              <Link to="/lei-nr1" className="text-teal-400 hover:text-teal-300 transition-colors">Lei NR-1</Link>
            </nav>
            <a href="[LINK_WHATSAPP]">
              <Button className="bg-green-600 hover:bg-green-700 text-white">
                <Phone className="w-4 h-4 mr-2" />
                WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section id="visao-geral" className="pt-20 pb-24 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/10 border border-teal-500/20 rounded-full text-teal-400 text-sm font-medium mb-8">
            <Award className="w-4 h-4" />
            Parceria SESI/FIEP + Contabilidades
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
            Portal NR-1 SESI/FIEP: conformidade psicossocial + telemedicina, com indicador em tempo real e relatório pronto para auditoria.
          </h1>
          
          <p className="text-xl text-slate-300 max-w-4xl mx-auto mb-8 leading-relaxed">
            A contabilidade só indica. O SESI/FIEP ganha um produto-vitrine para abrir portas e vender treinamentos. A empresa cliente recebe um sistema completo com evidências, trilha de auditoria e telemedicina 24h.
          </p>

          {/* 3 Bullets */}
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-12">
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
              <BarChart3 className="w-8 h-8 text-teal-400 mb-3 mx-auto" />
              <p className="text-slate-300">Painel em tempo real por setor e cargo (privacidade com mínimo de respostas)</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
              <FileText className="w-8 h-8 text-teal-400 mb-3 mx-auto" />
              <p className="text-slate-300">Relatório PDF automático + evidências e trilha de auditoria</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
              <Heart className="w-8 h-8 text-teal-400 mb-3 mx-auto" />
              <p className="text-slate-300">Telemedicina 24h para reduzir afastamentos e perdas de produtividade</p>
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href="[LINK_DEMO]">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8">
                <Play className="w-5 h-5 mr-2" />
                Quero uma Demonstração
              </Button>
            </a>
            <a href="[LINK_WHATSAPP]">
              <Button size="lg" variant="outline" className="text-white border-green-500 hover:bg-green-500/10 px-8">
                <MessageSquare className="w-5 h-5 mr-2" />
                Falar no WhatsApp
              </Button>
            </a>
            <Link to="/lei-nr1">
              <Button size="lg" variant="outline" className="text-white border-slate-600 hover:bg-slate-800 px-8">
                <Scale className="w-5 h-5 mr-2" />
                Ver a Lei NR-1
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* SEÇÃO 1 - O PROBLEMA */}
      <section className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-full text-red-400 text-sm font-medium mb-4">
              <AlertTriangle className="w-4 h-4" />
              O Problema
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              NR-1 exige evidências. E o RH fica perdido.
            </h2>
          </div>

          <div className="space-y-6 text-lg text-slate-300 leading-relaxed">
            <p>
              A NR-1 exige gestão de riscos ocupacionais e, na prática, as empresas precisam <span className="text-white font-semibold">evidenciar ações</span> — principalmente quando falamos de riscos psicossociais como estresse, sobrecarga, assédio e conflitos internos.
            </p>
            <p>
              O problema real é <span className="text-teal-400 font-semibold">"fazer acontecer"</span>: conseguir adesão dos colaboradores, organizar por setor e cargo, gerar evidências, manter histórico e entregar um PDF confiável para fiscalização.
            </p>
            <p>
              E o RH costuma ficar perdido com dados soltos, sem painel por setor, sem trilha de auditoria e sem um plano de ação estruturado.
            </p>
          </div>

          <div className="mt-10 p-6 bg-teal-500/10 border border-teal-500/30 rounded-2xl">
            <p className="text-xl text-teal-300 text-center font-medium">
              "Por isso criamos um portal que transforma NR-1 em rotina: coleta simples, painel por setor, alerta automático e relatório pronto."
            </p>
          </div>
        </div>
      </section>

      {/* SEÇÃO 2 - COMO FUNCIONA */}
      <section id="como-funciona" className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Um projeto por cidade, com operação simples e escalável.
            </h2>
            <p className="text-slate-400 text-lg">O modelo "Conta Cidade SESI/FIEP"</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                step: 1,
                icon: MapPin,
                title: "Agente Local Cadastra",
                desc: "Um agente local (projeto da cidade) visita e cadastra contabilidades parceiras no sistema, criando conta, selo e link/código de indicação."
              },
              {
                step: 2,
                icon: Building2,
                title: "Contabilidade Indica",
                desc: "A contabilidade indica empresas (por link, QR ou código). Ela não precisa operar o portal — apenas indicar e ganhar comissão."
              },
              {
                step: 3,
                icon: UserCheck,
                title: "Gestor Jovem Implanta",
                desc: "O SESI/FIEP local seleciona e treina um 'Gestor Jovem' para apoiar implantação e fechamento — e ofertar treinamentos do SESI."
              },
              {
                step: 4,
                icon: Zap,
                title: "Empresa Configura",
                desc: "A empresa indicada entra, define setores/cargos e dispara a campanha de avaliação via WhatsApp, QR Code ou e-mail."
              },
              {
                step: 5,
                icon: BarChart3,
                title: "RH Acompanha",
                desc: "O RH acompanha taxa de resposta em tempo real e já vê ranking de risco por setor e cargo, com alertas automáticos."
              },
              {
                step: 6,
                icon: FileText,
                title: "Relatório Pronto",
                desc: "Ao final, o portal gera relatório PDF + evidências e trilha de auditoria, com plano de ação recomendado."
              }
            ].map((item) => (
              <div key={item.step} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-teal-500/20 rounded-full flex items-center justify-center">
                    <span className="text-teal-400 font-bold">{item.step}</span>
                  </div>
                  <item.icon className="w-6 h-6 text-teal-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
                <p className="text-slate-400 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 p-6 bg-yellow-500/10 border border-yellow-500/30 rounded-2xl text-center">
            <p className="text-xl text-yellow-300 font-medium">
              "O SESI entra com força: vira porta de entrada na empresa e ainda ganha a chance de vender treinamentos e programas locais."
            </p>
          </div>
        </div>
      </section>

      {/* SEÇÃO 3 - PLATAFORMA POR DENTRO */}
      <section id="plataforma" className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Uma plataforma que o RH entende em 2 minutos.
            </h2>
            <p className="text-slate-400 text-lg">Tour em 6 passos: Visão Geral → Como o RH aplica → Tempo Real → Painel de Riscos → Evidências e Trilha → Relatório PDF</p>
          </div>

          {/* IMAGEM 1 - Taxa de Resposta */}
          <div className="mb-12">
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden">
              <img 
                src="https://customer-assets.emergentagent.com/job_nr1-platform/artifacts/2ihc7eoo_PAIR_01_02.png" 
                alt="Tempo real por setor: taxa de resposta e alerta automático para baixa adesão"
                className="w-full"
              />
            </div>
            <p className="text-center text-slate-400 mt-4 text-sm">
              Tempo real por setor: taxa de resposta e alerta automático para baixa adesão.
            </p>
          </div>

          {/* IMAGEM 2 - Dashboard de Riscos */}
          <div className="mb-12">
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden">
              <img 
                src="https://customer-assets.emergentagent.com/job_nr1-platform/artifacts/lp7utowh_PAIR_03_04.png" 
                alt="Dashboard de Riscos Psicossociais: visão por setor/cargo e plano de ação recomendado"
                className="w-full"
              />
            </div>
            <p className="text-center text-slate-400 mt-4 text-sm">
              Dashboard de Riscos Psicossociais: visão por setor/cargo e plano de ação recomendado.
            </p>
          </div>

          {/* IMAGEM 3 - Evidências e Trilha */}
          <div className="mb-12">
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden">
              <img 
                src="https://customer-assets.emergentagent.com/job_nr1-platform/artifacts/lka0ml00_PAIR_05_06.png" 
                alt="Evidências + trilha de auditoria e relatório PDF pronto para fiscalização e compliance"
                className="w-full"
              />
            </div>
            <p className="text-center text-slate-400 mt-4 text-sm">
              Evidências + trilha de auditoria e relatório PDF pronto para fiscalização e compliance.
            </p>
          </div>

          {/* O que a plataforma entrega */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-12">
            {[
              { icon: MessageSquare, title: "Aplicação Flexível", desc: "WhatsApp, QR Code ou Link" },
              { icon: BarChart3, title: "Dashboard em Tempo Real", desc: "Por setor, cargo e turno" },
              { icon: Target, title: "Plano de Ação", desc: "Recomendações automáticas" },
              { icon: Shield, title: "Trilha de Auditoria", desc: "Histórico completo" },
              { icon: FileText, title: "Relatório PDF", desc: "Pronto para compliance" },
              { icon: BookOpen, title: "Treinamentos", desc: "24 vídeos inclusos" },
              { icon: Eye, title: "Privacidade", desc: "Mínimo de respostas por recorte" },
              { icon: Clock, title: "Suporte", desc: "Equipe especializada" }
            ].map((item, idx) => (
              <div key={idx} className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-4 text-center">
                <item.icon className="w-6 h-6 text-teal-400 mx-auto mb-2" />
                <h4 className="text-white font-medium text-sm">{item.title}</h4>
                <p className="text-slate-500 text-xs">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SEÇÃO 4 - TELEMEDICINA */}
      <section id="telemedicina" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-rose-500/10 border border-rose-500/20 rounded-full text-rose-400 text-sm font-medium mb-4">
              <Heart className="w-4 h-4" />
              Benefício Corporativo
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Telemedicina 24h como benefício corporativo (opcional, mas estratégico).
            </h2>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 items-center mb-12">
            <div className="space-y-6 text-lg text-slate-300">
              <p>
                <span className="text-white font-semibold">Reduz perda de produtividade</span> — menos filas, menos deslocamento, menos horas perdidas em UPAs e consultórios.
              </p>
              <p>
                <span className="text-white font-semibold">Atendimento 24h, 7 dias por semana</span> — consultas por vídeo em minutos, prescrição digital, atestados válidos e orientação para urgências.
              </p>
              <p>
                <span className="text-white font-semibold">Benefício que engaja</span> — ajuda a empresa a cuidar do colaborador de verdade e melhora clima organizacional.
              </p>
              
              <div className="pt-4">
                <a href="[LINK_WHATSAPP]">
                  <Button size="lg" className="bg-rose-500 hover:bg-rose-600 text-white">
                    <Heart className="w-5 h-5 mr-2" />
                    Quero incluir Telemedicina
                  </Button>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Video, title: "Consultas por Vídeo", desc: "Em minutos" },
                { icon: FileText, title: "Prescrição Digital", desc: "Receita válida" },
                { icon: CheckCircle2, title: "Atestados", desc: "Aceitos legalmente" },
                { icon: Phone, title: "Orientação 24h", desc: "Emergências" }
              ].map((item, idx) => (
                <div key={idx} className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 text-center">
                  <item.icon className="w-8 h-8 text-rose-400 mx-auto mb-2" />
                  <h4 className="text-white font-medium">{item.title}</h4>
                  <p className="text-rose-300 text-sm">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* IMAGEM 4 - Telemedicina + Planos */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden">
            <img 
              src="https://customer-assets.emergentagent.com/job_nr1-platform/artifacts/fuzlzn09_PAIR_07_08.png" 
              alt="Telemedicina 24h + escolha de plano por tamanho da empresa"
              className="w-full"
            />
          </div>
          <p className="text-center text-slate-400 mt-4 text-sm">
            Telemedicina 24h + escolha de plano por tamanho da empresa.
          </p>
        </div>
      </section>

      {/* SEÇÃO 5 - PLANOS E PREÇOS */}
      <section id="planos" className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Planos por tamanho de empresa
            </h2>
            <p className="text-slate-400 text-lg">Quanto maior, menor o custo por colaborador.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {[
              { faixa: "1 a 50", nome: "Iniciante", preco: "R$ 199", colaboradores: "Até 50 colaboradores" },
              { faixa: "51 a 200", nome: "Profissional", preco: "R$ 349", colaboradores: "51 a 200 colaboradores", destaque: true },
              { faixa: "201 a 300", nome: "Negócios", preco: "R$ 549", colaboradores: "201 a 300 colaboradores" }
            ].map((plano, idx) => (
              <div 
                key={idx}
                className={`rounded-2xl p-8 text-center ${
                  plano.destaque 
                    ? 'bg-gradient-to-b from-teal-500/20 to-teal-500/5 border-2 border-teal-500/50' 
                    : 'bg-slate-800/50 border border-slate-700'
                }`}
              >
                {plano.destaque && (
                  <span className="inline-block bg-teal-500 text-white text-xs font-bold px-3 py-1 rounded-full mb-4">
                    MAIS POPULAR
                  </span>
                )}
                <div className="text-slate-400 text-sm mb-2">{plano.faixa} colaboradores</div>
                <h3 className="text-xl font-bold text-white mb-4">{plano.nome}</h3>
                <div className="text-4xl font-bold text-white mb-2">{plano.preco}</div>
                <div className="text-slate-400 text-sm mb-6">/mês</div>
                <p className="text-teal-400 text-sm">{plano.colaboradores}</p>
              </div>
            ))}
          </div>

          <p className="text-center text-slate-400">
            <span className="text-white font-medium">Acima de 300 colaboradores:</span> sob consulta (multiunidades, integrações e projeto dedicado).
          </p>
        </div>
      </section>

      {/* SEÇÃO 6 - PARCERIAS E COMISSIONAMENTO */}
      <section id="parcerias" className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-full text-green-400 text-sm font-medium mb-4">
              <TrendingUp className="w-4 h-4" />
              Programa de Parceiros
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Modelo de parceria agressivo: 35% de comissionamento total.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-12">
            <div className="bg-gradient-to-br from-blue-500/10 to-blue-500/5 border border-blue-500/30 rounded-2xl p-6 text-center">
              <Building2 className="w-12 h-12 text-blue-400 mx-auto mb-4" />
              <div className="text-4xl font-bold text-blue-400 mb-2">15%</div>
              <h3 className="text-lg font-semibold text-white mb-2">Contabilidade Parceira</h3>
              <p className="text-slate-400 text-sm">Comissão recorrente por indicação. Só indica, não opera.</p>
            </div>
            <div className="bg-gradient-to-br from-yellow-500/10 to-yellow-500/5 border border-yellow-500/30 rounded-2xl p-6 text-center">
              <Award className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
              <div className="text-4xl font-bold text-yellow-400 mb-2">10%</div>
              <h3 className="text-lg font-semibold text-white mb-2">SESI/FIEP Local</h3>
              <p className="text-slate-400 text-sm">Por abrir portas e governança do projeto na cidade.</p>
            </div>
            <div className="bg-gradient-to-br from-green-500/10 to-green-500/5 border border-green-500/30 rounded-2xl p-6 text-center">
              <UserCheck className="w-12 h-12 text-green-400 mx-auto mb-4" />
              <div className="text-4xl font-bold text-green-400 mb-2">10%</div>
              <h3 className="text-lg font-semibold text-white mb-2">Gestor Jovem</h3>
              <p className="text-slate-400 text-sm">Treinado pelo SESI local. Implantação e fechamento.</p>
            </div>
          </div>

          <div className="bg-gradient-to-r from-teal-500/10 to-green-500/10 border border-teal-500/30 rounded-2xl p-8 mb-8">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Zap className="w-6 h-6 text-yellow-400" />
              BÔNUS DE ATIVAÇÃO
            </h3>
            <p className="text-slate-300 text-lg">
              A <span className="text-teal-400 font-semibold">primeira mensalidade da PRIMEIRA empresa</span> indicada por cada contabilidade pode ser usada como incentivo de ativação (ex.: para o Gestor Jovem), <span className="text-white font-semibold">uma única vez por contabilidade</span>.
            </p>
          </div>

          <div className="text-center p-6 bg-slate-800/50 border border-slate-700 rounded-2xl">
            <p className="text-xl text-slate-300">
              <span className="text-white font-bold">Resultado:</span> a contabilidade indica, o SESI entra junto e o projeto roda com rapidez. <span className="text-teal-400 font-semibold">Todo mundo ganha</span> e a empresa recebe conformidade real.
            </p>
          </div>
        </div>
      </section>

      {/* SEÇÃO 7 - SELOS */}
      <section className="py-16 px-4 bg-slate-800/30">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              Selos oficiais dentro do portal
            </h2>
            <p className="text-slate-400">Prova social e autoridade para facilitar fechamentos</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 text-center">
              <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Building2 className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">Contabilidade NR-1</h3>
              <p className="text-slate-400 text-sm">Parceira Oficial</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 text-center">
              <div className="w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Award className="w-8 h-8 text-yellow-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">SESI/FIEP</h3>
              <p className="text-slate-400 text-sm">Parceiro Institucional Local</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 text-center">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <UserCheck className="w-8 h-8 text-green-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">Gestor Jovem</h3>
              <p className="text-slate-400 text-sm">Implantador Treinado</p>
            </div>
          </div>
        </div>
      </section>

      {/* SEÇÃO 8 - DEMONSTRAÇÃO */}
      <section id="demo" className="py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Quer ver funcionando em 5 minutos?
          </h2>
          <p className="text-xl text-slate-300 mb-10">
            Você vai ver o painel em tempo real, ranking por setor/cargo, trilha de auditoria e o PDF pronto.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href="[LINK_DEMO]">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8">
                <Play className="w-5 h-5 mr-2" />
                Agendar Demonstração
              </Button>
            </a>
            <a href="[LINK_ACESSO]">
              <Button size="lg" variant="outline" className="text-white border-slate-600 hover:bg-slate-800 px-8">
                Acesso
              </Button>
            </a>
            <a href="[LINK_WHATSAPP]">
              <Button size="lg" className="bg-green-600 hover:bg-green-700 text-white px-8">
                <MessageSquare className="w-5 h-5 mr-2" />
                WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* SEÇÃO 9 - FAQ */}
      <section className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
              Perguntas Frequentes
            </h2>
          </div>

          <div className="space-y-4">
            {[
              { q: "Precisa instalar app?", a: "Não. Tudo funciona pela web, no navegador do celular ou computador." },
              { q: "Como garante privacidade?", a: "Os dados só aparecem quando há um mínimo de respostas por recorte (setor/cargo), garantindo anonimato." },
              { q: "Dá para separar por setor/cargo/turno?", a: "Sim. A empresa configura setores, cargos e turnos. Os resultados aparecem separados." },
              { q: "O relatório sai automático?", a: "Sim. O PDF é gerado automaticamente com todos os dados, gráficos e plano de ação." },
              { q: "A contabilidade precisa operar o portal?", a: "Não. Ela só indica a empresa e ganha comissão. A operação fica com a empresa e/ou Gestor Jovem." },
              { q: "Telemedicina é obrigatória?", a: "Não. É um benefício opcional que pode ser adicionado ao plano." }
            ].map((item, idx) => (
              <div key={idx} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <h3 className="text-white font-semibold mb-2">{item.q}</h3>
                <p className="text-slate-400">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RODAPÉ */}
      <footer className="py-12 px-4 border-t border-slate-700">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="text-white font-bold mb-4">Portal NR-1 SESI/FIEP</h3>
              <p className="text-slate-400 text-sm">
                Plataforma de apoio à gestão e evidências. Não substitui assessoria jurídica ou de SST.
              </p>
            </div>
            <div>
              <h3 className="text-white font-bold mb-4">Contato</h3>
              <p className="text-slate-400 text-sm">[Cidade/UF]</p>
              <a href="[LINK_WHATSAPP]" className="text-teal-400 hover:text-teal-300 text-sm">WhatsApp</a>
            </div>
            <div>
              <h3 className="text-white font-bold mb-4">Links</h3>
              <div className="space-y-2">
                <Link to="/lei-nr1" className="block text-teal-400 hover:text-teal-300 text-sm">Ver Lei NR-1</Link>
                <a href="[LINK_DEMO]" className="block text-slate-400 hover:text-white text-sm">Demonstração</a>
                <a href="[LINK_ACESSO]" className="block text-slate-400 hover:text-white text-sm">Acesso</a>
              </div>
            </div>
          </div>
          <div className="text-center text-slate-500 text-sm border-t border-slate-800 pt-8">
            © 2026 Portal NR-1 SESI/FIEP. Todos os direitos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default PortalSESIFIEP;

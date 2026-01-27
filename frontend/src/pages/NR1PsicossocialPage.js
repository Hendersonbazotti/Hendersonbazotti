import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, FileText, BarChart3, Users, CheckCircle2, AlertTriangle,
  ArrowRight, Play, Phone, ClipboardList, Target, Eye, Clock,
  Building2, TrendingUp, Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';

function NR1PsicossocialPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="nr1-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 sticky top-0 z-50 bg-slate-900/90 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              CONTABILIDADE NR-1
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <a href="#" className="text-teal-400 text-sm font-medium">
                NR-1 Psicossocial
              </a>
              <Link to="/telemedicina" className="text-slate-300 hover:text-white transition-colors text-sm">
                Telemedicina
              </Link>
              <Link to="/planos" className="text-slate-300 hover:text-white transition-colors text-sm">
                Planos
              </Link>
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

      {/* Hero */}
      <section className="pt-20 pb-16 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-500/10 border border-yellow-500/20 rounded-full text-yellow-400 text-sm font-medium mb-6">
            <AlertTriangle className="w-4 h-4" />
            Obrigatorio a partir de Mai/2025
          </div>
          
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6 leading-tight">
            NR-1 Psicossocial:<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-cyan-400">
              O que sua empresa precisa fazer
            </span>
          </h1>
          
          <p className="text-lg text-slate-300 max-w-3xl mx-auto mb-10">
            A NR-1 atualizada exige que empresas avaliem e gerenciem riscos psicossociais 
            no ambiente de trabalho. Entenda o processo e veja como nos ajudamos.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/demo">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white">
                <Play className="w-5 h-5 mr-2" />
                Ver Demo Interativa
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button size="lg" variant="outline" className="text-white border-slate-600 hover:bg-slate-800">
                <Phone className="w-5 h-5 mr-2" />
                Falar com Especialista
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* O que a empresa precisa fazer */}
      <section className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">
              O que sua empresa precisa fazer
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Processo em 5 etapas para conformidade com a NR-1 atualizada
            </p>
          </div>

          <div className="space-y-6">
            {[
              {
                step: "1",
                title: "Identificar fatores de risco",
                desc: "Mapear situacoes que podem gerar estresse, assedio, sobrecarga ou conflitos no ambiente de trabalho.",
                icon: Target,
                color: "teal"
              },
              {
                step: "2",
                title: "Avaliar os riscos",
                desc: "Aplicar questionarios anonimos para medir a percepcao dos colaboradores sobre os fatores identificados.",
                icon: ClipboardList,
                color: "blue"
              },
              {
                step: "3",
                title: "Classificar por nivel",
                desc: "Categorizar os riscos em baixo, medio ou alto com base nos resultados da avaliacao.",
                icon: BarChart3,
                color: "purple"
              },
              {
                step: "4",
                title: "Implementar acoes",
                desc: "Executar plano de acao com medidas de prevencao e controle proporcionais ao nivel de risco.",
                icon: TrendingUp,
                color: "orange"
              },
              {
                step: "5",
                title: "Documentar e monitorar",
                desc: "Manter registros para o PGR e realizar avaliacoes periodicas para acompanhar a evolucao.",
                icon: FileText,
                color: "green"
              }
            ].map((item, idx) => (
              <div key={idx} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 flex items-start gap-6">
                <div className={`w-14 h-14 bg-${item.color}-500/20 rounded-xl flex items-center justify-center flex-shrink-0`}>
                  <span className="text-2xl font-bold text-teal-400">{item.step}</span>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-white mb-2">{item.title}</h3>
                  <p className="text-slate-400">{item.desc}</p>
                </div>
                <item.icon className="w-8 h-8 text-slate-600 flex-shrink-0 hidden md:block" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Como aplicamos */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">
              Como aplicamos na sua empresa
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Nossa plataforma automatiza todo o processo de avaliacao e geracao de evidencias
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Campanha */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 hover:border-teal-500/50 transition-colors">
              <div className="w-12 h-12 bg-teal-500/20 rounded-lg flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-teal-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Campanha de Avaliacao</h3>
              <p className="text-slate-400 text-sm">
                Crie rodadas de avaliacao com prazo definido. 
                Distribua via QR Code, WhatsApp ou links segmentados por setor.
              </p>
            </div>

            {/* Questionario */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 hover:border-blue-500/50 transition-colors">
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center mb-4">
                <ClipboardList className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Questionario Validado</h3>
              <p className="text-slate-400 text-sm">
                15 perguntas baseadas em metodologia cientifica. 
                Colaborador responde em 3 minutos, sem identificacao.
              </p>
            </div>

            {/* Dashboard */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 hover:border-purple-500/50 transition-colors">
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Dashboard Tempo Real</h3>
              <p className="text-slate-400 text-sm">
                Acompanhe taxa de resposta e resultados por setor, turno e cargo. 
                Identifique grupos de risco.
              </p>
            </div>

            {/* Relatorio */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 hover:border-orange-500/50 transition-colors">
              <div className="w-12 h-12 bg-orange-500/20 rounded-lg flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-orange-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Relatorio Automatico</h3>
              <p className="text-slate-400 text-sm">
                PDF padronizado com classificacao de risco, graficos e 
                plano de acao. Pronto para fiscalizacao.
              </p>
            </div>

            {/* Evidencias */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 hover:border-green-500/50 transition-colors">
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Evidencias para PGR</h3>
              <p className="text-slate-400 text-sm">
                Trilha completa de auditoria. Historico de campanhas, 
                logs de acoes e documentos arquivados.
              </p>
            </div>

            {/* Privacidade */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 hover:border-cyan-500/50 transition-colors">
              <div className="w-12 h-12 bg-cyan-500/20 rounded-lg flex items-center justify-center mb-4">
                <Eye className="w-6 h-6 text-cyan-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Privacidade Garantida</h3>
              <p className="text-slate-400 text-sm">
                100% anonimo e conforme LGPD. Grupos com menos de 5 
                respostas sao ocultados automaticamente.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Perguntas Frequentes
            </h2>
          </div>

          <div className="space-y-4">
            {[
              {
                q: "Quais empresas precisam fazer a avaliacao NR-1?",
                a: "Todas as empresas com funcionarios CLT estao obrigadas a avaliar riscos psicossociais a partir de maio de 2025."
              },
              {
                q: "O questionario precisa identificar o colaborador?",
                a: "Nao. A NR-1 permite avaliacao anonima, e essa e a melhor pratica para obter respostas honestas. Nossa plataforma garante anonimato total."
              },
              {
                q: "Qual a frequencia das avaliacoes?",
                a: "Recomendamos avaliacoes semestrais ou anuais. Em setores de alto risco, avaliacoes trimestrais podem ser necessarias."
              },
              {
                q: "O relatorio serve como evidencia para fiscalizacao?",
                a: "Sim. Nosso relatorio PDF inclui todos os elementos exigidos pela NR-1 e pode ser apresentado em auditorias e fiscalizacoes."
              }
            ].map((item, idx) => (
              <div key={idx} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <h3 className="text-white font-semibold mb-2">{item.q}</h3>
                <p className="text-slate-400 text-sm">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Comece agora a adequar sua empresa
          </h2>
          <p className="text-slate-300 mb-8 text-lg">
            Veja como funciona na pratica ou fale com nossa equipe.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/demo">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8">
                <Play className="w-5 h-5 mr-2" />
                Ver Demo Interativa
              </Button>
            </Link>
            <Link to="/quero-contato">
              <Button size="lg" variant="outline" className="text-white border-slate-600 hover:bg-slate-800">
                <Phone className="w-5 h-5 mr-2" />
                Falar com Especialista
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

export default NR1PsicossocialPage;

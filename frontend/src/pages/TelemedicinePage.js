import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Heart, Clock, Phone, Shield, CheckCircle2, Users, 
  Stethoscope, Video, Calendar, ArrowRight, Smartphone,
  Building2, TrendingDown, Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';

function TelemedicinePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="telemedicina-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 sticky top-0 z-50 bg-slate-900/90 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              CONTABILIDADE NR-1
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/nr1-psicossocial" className="text-slate-300 hover:text-white transition-colors text-sm">
                NR-1 Psicossocial
              </Link>
              <a href="#" className="text-teal-400 text-sm font-medium">
                Telemedicina
              </a>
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
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-rose-500/10 border border-rose-500/20 rounded-full text-rose-400 text-sm font-medium mb-6">
                <Heart className="w-4 h-4" />
                Saude Ocupacional
              </div>
              
              <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6 leading-tight">
                Telemedicina para sua empresa
              </h1>
              
              <p className="text-lg text-slate-300 mb-8">
                Reduza perdas de produtividade com acesso rapido a medicos. 
                Atendimento 24h, sem filas, direto do celular do colaborador.
              </p>

              <div className="flex flex-wrap gap-4">
                <Link to="/quero-contato">
                  <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white">
                    <Phone className="w-5 h-5 mr-2" />
                    Quero Saber Mais
                  </Button>
                </Link>
                <Link to="/planos">
                  <Button size="lg" variant="outline" className="text-white border-slate-600 hover:bg-slate-800">
                    Ver Planos
                  </Button>
                </Link>
              </div>
            </div>

            <div className="bg-gradient-to-br from-rose-500/10 to-teal-500/10 border border-rose-500/20 rounded-2xl p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 bg-rose-500/20 rounded-xl flex items-center justify-center">
                  <Stethoscope className="w-8 h-8 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Atendimento 24h</h3>
                  <p className="text-slate-400">7 dias por semana</p>
                </div>
              </div>
              <div className="space-y-4">
                {[
                  "Consultas por video em minutos",
                  "Prescricao digital de medicamentos",
                  "Atestados medicos validos",
                  "Orientacao para emergencias"
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-teal-400 flex-shrink-0" />
                    <span className="text-slate-300">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits for Companies */}
      <section className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">
              Beneficios para sua empresa
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Invista na saude dos colaboradores e reduza custos operacionais
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Benefit 1 */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-green-500/20 rounded-xl flex items-center justify-center mx-auto mb-6">
                <TrendingDown className="w-8 h-8 text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Reduza perda de dia</h3>
              <p className="text-slate-400">
                Colaborador resolve problema de saude sem sair de casa. 
                Menos faltas, mais produtividade.
              </p>
            </div>

            {/* Benefit 2 */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-blue-500/20 rounded-xl flex items-center justify-center mx-auto mb-6">
                <Clock className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Acesso rapido</h3>
              <p className="text-slate-400">
                Atendimento em minutos, nao em dias. 
                Sem filas de espera, sem deslocamento.
              </p>
            </div>

            {/* Benefit 3 */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-purple-500/20 rounded-xl flex items-center justify-center mx-auto mb-6">
                <Shield className="w-8 h-8 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Orientacao profissional</h3>
              <p className="text-slate-400">
                Medicos qualificados orientam sobre quando ir ao PS 
                e quando tratar em casa. Evita gastos desnecessarios.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">
              Como funciona
            </h2>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              { icon: Smartphone, title: "1. Acesse o app", desc: "Colaborador baixa o app ou acessa pelo navegador" },
              { icon: Calendar, title: "2. Escolha horario", desc: "Consulta imediata ou agendada para o melhor momento" },
              { icon: Video, title: "3. Videochamada", desc: "Conversa com medico por video em ambiente seguro" },
              { icon: CheckCircle2, title: "4. Resolucao", desc: "Receba prescricao, atestado ou orientacao digital" }
            ].map((step, idx) => (
              <div key={idx} className="relative">
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 text-center h-full">
                  <div className="w-12 h-12 bg-teal-500/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <step.icon className="w-6 h-6 text-teal-400" />
                  </div>
                  <h3 className="text-white font-semibold mb-2">{step.title}</h3>
                  <p className="text-slate-400 text-sm">{step.desc}</p>
                </div>
                {idx < 3 && (
                  <div className="hidden md:block absolute top-1/2 -right-3 transform -translate-y-1/2">
                    <ArrowRight className="w-6 h-6 text-slate-600" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 px-4 bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-4xl font-bold text-teal-400 mb-2">24h</p>
              <p className="text-slate-400 text-sm">Disponivel sempre</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-teal-400 mb-2">&lt;5min</p>
              <p className="text-slate-400 text-sm">Tempo de espera</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-teal-400 mb-2">70%</p>
              <p className="text-slate-400 text-sm">Casos resolvidos online</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-teal-400 mb-2">R$24,50</p>
              <p className="text-slate-400 text-sm">Por colaborador/mês</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Quer oferecer telemedicina para sua equipe?
          </h2>
          <p className="text-slate-300 mb-8 text-lg">
            Fale com nossa equipe e descubra como implementar em sua empresa.
          </p>
          <Link to="/quero-contato">
            <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8">
              <Phone className="w-5 h-5 mr-2" />
              Falar com Especialista
            </Button>
          </Link>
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

export default TelemedicinePage;

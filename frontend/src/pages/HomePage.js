import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, FileText, Users, BarChart3, CheckCircle2, Building2, 
  ArrowRight, Play, ClipboardCheck, History, GraduationCap,
  Target, Briefcase, ChevronRight, Eye, Download, Lock
} from 'lucide-react';
import { Button } from '@/components/ui/button';

function HomePage() {
  return (
    <div className="min-h-screen bg-white" data-testid="home-page">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-slate-100 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="text-xl font-bold text-slate-900">
              CONTABILIDADE NR-1
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/" className="text-sm text-teal-600 font-medium">Home</Link>
              <Link to="/contabilidade-estrategica" className="text-sm text-slate-600 hover:text-slate-900">Contabilidade Estratégica</Link>
              <Link to="/empresas" className="text-sm text-slate-600 hover:text-slate-900">Empresas</Link>
              <Link to="/demo" className="text-sm text-slate-600 hover:text-slate-900">Demo</Link>
              <Link to="/login">
                <Button size="sm">Acesso</Button>
              </Link>
            </nav>
            {/* Mobile menu button */}
            <div className="md:hidden">
              <Link to="/login">
                <Button size="sm">Acesso</Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-28 pb-20 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/20 text-teal-300 rounded-full text-sm font-medium mb-8">
              <Shield className="w-4 h-4" />
              Plataforma NR-1 Psicossocial
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              NR-1 Psicossocial com evidência e plano de ação pronto — 
              <span className="text-teal-400"> tudo centralizado em um portal.</span>
            </h1>
            
            <p className="text-xl text-slate-300 mb-10 max-w-3xl mx-auto leading-relaxed">
              Avaliações guiadas + classificação automática + planos de ação por nível + 
              PDFs + histórico por empresa + treinamentos prontos.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/demo">
                <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8">
                  <Play className="mr-2 h-5 w-5" />
                  Ver Demo (2 minutos)
                </Button>
              </Link>
              <Link to="/contabilidade-estrategica">
                <Button size="lg" variant="outline" className="text-white border-slate-500 hover:bg-slate-800 px-8">
                  <Briefcase className="mr-2 h-5 w-5" />
                  Sou Contabilidade
                </Button>
              </Link>
              <Link to="/empresas">
                <Button size="lg" variant="outline" className="text-white border-slate-500 hover:bg-slate-800 px-8">
                  <Building2 className="mr-2 h-5 w-5" />
                  Sou Empresa
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* O que muda na prática */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              O que muda na prática
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              O maior risco não é "não saber da norma" — é não ter rotina, evidências e histórico organizados.
            </p>
          </div>
          
          <div className="bg-gradient-to-r from-slate-50 to-teal-50 rounded-2xl p-8 border border-slate-200">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <h3 className="text-xl font-semibold text-slate-900 mb-4">Sem o Portal:</h3>
                <ul className="space-y-3">
                  {[
                    "Avaliações soltas em planilhas",
                    "Sem histórico organizado por data",
                    "Plano de ação improvisado",
                    "Dificuldade para provar conformidade"
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-slate-600">
                      <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xl font-semibold text-slate-900 mb-4">Com o Portal:</h3>
                <ul className="space-y-3">
                  {[
                    "Método padronizado e guiado",
                    "Histórico completo por empresa/data",
                    "Plano de ação pronto por nível",
                    "Evidências em PDF para fiscalização"
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-slate-700">
                      <CheckCircle2 className="w-5 h-5 text-teal-500" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* O que você recebe - 6 Cards */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              O que você recebe
            </h2>
            <p className="text-lg text-slate-600">
              Tudo o que sua empresa precisa para estar em conformidade com a NR-1.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: ClipboardCheck,
                title: "Questionário NR-1 Psicossocial",
                desc: "15 perguntas validadas para avaliação completa",
                color: "teal"
              },
              {
                icon: BarChart3,
                title: "Classificação Automática",
                desc: "Sistema calcula Baixo / Médio / Alto automaticamente",
                color: "blue"
              },
              {
                icon: Target,
                title: "Plano de Ação Pronto",
                desc: "Recomendações específicas por nível de risco",
                color: "purple"
              },
              {
                icon: FileText,
                title: "PDF Padrão + Histórico",
                desc: "Relatórios profissionais gerados e arquivados por data",
                color: "red"
              },
              {
                icon: Shield,
                title: "Portal de Evidências",
                desc: "Checklists, vistorias e histórico centralizado",
                color: "orange"
              },
              {
                icon: GraduationCap,
                title: "Treinamentos Prontos",
                desc: "Trilhas para Gestores e Colaboradores (acesso restrito)",
                color: "green"
              }
            ].map((item, idx) => {
              const colors = {
                teal: "bg-teal-100 text-teal-600",
                blue: "bg-blue-100 text-blue-600",
                purple: "bg-purple-100 text-purple-600",
                red: "bg-red-100 text-red-600",
                orange: "bg-orange-100 text-orange-600",
                green: "bg-green-100 text-green-600"
              };
              return (
                <div key={idx} className="bg-white p-6 rounded-xl border border-slate-200 hover:border-teal-300 hover:shadow-lg transition-all">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${colors[item.color]}`}>
                    <item.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-slate-600 text-sm">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Prova Visual - Screenshots */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Veja como funciona na prática
            </h2>
            <p className="text-lg text-slate-600">
              Conheça as principais telas do portal.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Dashboard */}
            <div className="group">
              <div className="bg-slate-100 rounded-xl p-4 mb-3 overflow-hidden">
                <div className="bg-white rounded-lg shadow-lg overflow-hidden transform group-hover:scale-[1.02] transition-transform">
                  <div className="bg-slate-800 text-white text-xs p-2 flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    </div>
                    <span>Dashboard</span>
                  </div>
                  <div className="p-4">
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      <div className="bg-green-100 p-2 rounded text-center">
                        <p className="text-xs text-green-600">Status</p>
                        <p className="text-sm font-bold text-green-700">ATIVA</p>
                      </div>
                      <div className="bg-blue-100 p-2 rounded text-center">
                        <p className="text-xs text-blue-600">Avaliações</p>
                        <p className="text-sm font-bold text-blue-700">12</p>
                      </div>
                      <div className="bg-purple-100 p-2 rounded text-center">
                        <p className="text-xs text-purple-600">Colab.</p>
                        <p className="text-sm font-bold text-purple-700">45</p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-2 bg-slate-200 rounded w-full"></div>
                      <div className="h-2 bg-slate-200 rounded w-3/4"></div>
                    </div>
                  </div>
                </div>
              </div>
              <h4 className="font-semibold text-slate-900 text-center">Dashboard da Empresa</h4>
              <p className="text-sm text-slate-500 text-center">Visão geral e acessos rápidos</p>
            </div>

            {/* Resultado */}
            <div className="group">
              <div className="bg-slate-100 rounded-xl p-4 mb-3 overflow-hidden">
                <div className="bg-white rounded-lg shadow-lg overflow-hidden transform group-hover:scale-[1.02] transition-transform">
                  <div className="bg-slate-800 text-white text-xs p-2 flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    </div>
                    <span>Resultado</span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-center gap-3 mb-3">
                      <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                        <BarChart3 className="w-6 h-6 text-yellow-600" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Nível de Risco</p>
                        <p className="text-xl font-bold text-yellow-600">MÉDIO</p>
                      </div>
                    </div>
                    <div className="h-2 bg-yellow-200 rounded-full">
                      <div className="h-2 bg-yellow-500 rounded-full w-1/2"></div>
                    </div>
                  </div>
                </div>
              </div>
              <h4 className="font-semibold text-slate-900 text-center">Classificação de Risco</h4>
              <p className="text-sm text-slate-500 text-center">Baixo, Médio ou Alto automaticamente</p>
            </div>

            {/* Plano de Ação */}
            <div className="group">
              <div className="bg-slate-100 rounded-xl p-4 mb-3 overflow-hidden">
                <div className="bg-white rounded-lg shadow-lg overflow-hidden transform group-hover:scale-[1.02] transition-transform">
                  <div className="bg-slate-800 text-white text-xs p-2 flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    </div>
                    <span>Plano de Ação</span>
                  </div>
                  <div className="p-4">
                    <ul className="space-y-2 text-xs">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <span>Revisar carga de trabalho</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <span>Programa de feedback</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 rounded-full border-slate-300"></div>
                        <span>Treinar liderança</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
              <h4 className="font-semibold text-slate-900 text-center">Plano de Ação</h4>
              <p className="text-sm text-slate-500 text-center">Recomendações prontas por nível</p>
            </div>

            {/* PDF */}
            <div className="group">
              <div className="bg-slate-100 rounded-xl p-4 mb-3 overflow-hidden">
                <div className="bg-white rounded-lg shadow-lg overflow-hidden transform group-hover:scale-[1.02] transition-transform">
                  <div className="bg-slate-800 text-white text-xs p-2 flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    </div>
                    <span>Relatório PDF</span>
                  </div>
                  <div className="p-4 flex items-center justify-center">
                    <div className="text-center">
                      <FileText className="w-10 h-10 text-red-500 mx-auto mb-2" />
                      <p className="text-xs text-slate-600">Relatório_NR1_2026.pdf</p>
                      <Button size="sm" variant="outline" className="mt-2">
                        <Download className="w-3 h-3 mr-1" />
                        Baixar
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
              <h4 className="font-semibold text-slate-900 text-center">Gerar PDF</h4>
              <p className="text-sm text-slate-500 text-center">Relatórios padronizados</p>
            </div>

            {/* Treinamentos */}
            <div className="group">
              <div className="bg-slate-100 rounded-xl p-4 mb-3 overflow-hidden">
                <div className="bg-white rounded-lg shadow-lg overflow-hidden transform group-hover:scale-[1.02] transition-transform">
                  <div className="bg-slate-800 text-white text-xs p-2 flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    </div>
                    <span>Treinamentos</span>
                  </div>
                  <div className="p-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 p-2 bg-purple-50 rounded">
                        <GraduationCap className="w-4 h-4 text-purple-600" />
                        <span className="text-xs">Trilha Gestores</span>
                      </div>
                      <div className="flex items-center gap-2 p-2 bg-blue-50 rounded">
                        <Users className="w-4 h-4 text-blue-600" />
                        <span className="text-xs">Trilha Colaboradores</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <h4 className="font-semibold text-slate-900 text-center">Treinamentos</h4>
              <p className="text-sm text-slate-500 text-center">Conteúdo pronto para aplicar</p>
            </div>

            {/* Histórico */}
            <div className="group">
              <div className="bg-slate-100 rounded-xl p-4 mb-3 overflow-hidden">
                <div className="bg-white rounded-lg shadow-lg overflow-hidden transform group-hover:scale-[1.02] transition-transform">
                  <div className="bg-slate-800 text-white text-xs p-2 flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    </div>
                    <span>Histórico</span>
                  </div>
                  <div className="p-4">
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between items-center p-2 bg-slate-50 rounded">
                        <span>Jan/2026</span>
                        <span className="text-green-600 font-medium">Baixo</span>
                      </div>
                      <div className="flex justify-between items-center p-2 bg-slate-50 rounded">
                        <span>Jul/2025</span>
                        <span className="text-yellow-600 font-medium">Médio</span>
                      </div>
                      <div className="flex justify-between items-center p-2 bg-slate-50 rounded">
                        <span>Jan/2025</span>
                        <span className="text-yellow-600 font-medium">Médio</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <h4 className="font-semibold text-slate-900 text-center">Histórico</h4>
              <p className="text-sm text-slate-500 text-center">Todas as avaliações salvas</p>
            </div>
          </div>
        </div>
      </section>

      {/* Como Funciona - 4 Passos */}
      <section className="py-20 bg-slate-900 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">
              Como Funciona
            </h2>
            <p className="text-lg text-slate-300">
              Um fluxo simples para manter sua empresa em conformidade.
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              {
                step: "1",
                title: "Acesse o Portal",
                desc: "Empresa acessa e aplica a avaliação NR-1"
              },
              {
                step: "2",
                title: "Sistema Classifica",
                desc: "Classificação automática + plano de ação pronto"
              },
              {
                step: "3",
                title: "Gera PDF",
                desc: "Relatório padronizado + histórico salvo por data"
              },
              {
                step: "4",
                title: "Mantenha Rotina",
                desc: "RH repete quando necessário, mantendo evidências"
              }
            ].map((item, idx) => (
              <div key={idx} className="text-center">
                <div className="w-16 h-16 bg-teal-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-slate-400 text-sm">{item.desc}</p>
                {idx < 3 && (
                  <ChevronRight className="w-6 h-6 text-slate-600 mx-auto mt-4 hidden md:block rotate-0 md:rotate-0" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 bg-gradient-to-r from-teal-600 to-teal-700 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">
            Pronto para começar?
          </h2>
          <p className="text-xl text-teal-100 mb-8">
            Experimente a demo ou escolha seu perfil para saber mais.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/demo">
              <Button size="lg" className="bg-white text-teal-700 hover:bg-teal-50 px-8">
                <Play className="mr-2 h-5 w-5" />
                Ver Demo Interativa
              </Button>
            </Link>
            <Link to="/empresas">
              <Button size="lg" variant="outline" className="text-white border-white/50 hover:bg-teal-600 px-8">
                <Building2 className="mr-2 h-5 w-5" />
                Sou Empresa
              </Button>
            </Link>
            <Link to="/contabilidade-estrategica">
              <Button size="lg" variant="outline" className="text-white border-white/50 hover:bg-teal-600 px-8">
                <Briefcase className="mr-2 h-5 w-5" />
                Sou Contabilidade
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <h3 className="font-bold text-lg mb-4">CONTABILIDADE NR-1</h3>
              <p className="text-slate-400 text-sm">
                Plataforma completa para conformidade NR-1 Psicossocial.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Navegação</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/" className="hover:text-white">Home</Link></li>
                <li><Link to="/demo" className="hover:text-white">Demo</Link></li>
                <li><Link to="/empresas" className="hover:text-white">Para Empresas</Link></li>
                <li><Link to="/contabilidade-estrategica" className="hover:text-white">Para Contabilidades</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Recursos</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/demo" className="hover:text-white">Avaliação Demo</Link></li>
                <li><Link to="/contato" className="hover:text-white">Contato</Link></li>
                <li><Link to="/login" className="hover:text-white">Acesso ao Portal</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Contato</h4>
              <p className="text-sm text-slate-400">
                Dúvidas? Entre em contato conosco.
              </p>
              <Link to="/contato">
                <Button variant="outline" size="sm" className="mt-3 text-white border-slate-600 hover:bg-slate-800">
                  Fale Conosco
                </Button>
              </Link>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-8 text-center text-sm text-slate-500">
            © 2026 Contabilidade NR-1. Todos os direitos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;

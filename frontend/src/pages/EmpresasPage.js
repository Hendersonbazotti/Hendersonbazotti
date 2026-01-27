import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Shield, FileText, Users, BarChart3, CheckCircle2, Building2, 
  ArrowRight, Play, ClipboardCheck, History, GraduationCap,
  Target, TrendingUp, Lock, Calendar, Download, Eye
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const API = process.env.REACT_APP_BACKEND_URL;

function EmpresasPage() {
  const [formData, setFormData] = useState({
    empresa: '',
    responsavel: '',
    email: '',
    telefone: ''
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API}/api/leads/empresa`, formData);
      setSubmitted(true);
      toast.success('Cadastro recebido! Entraremos em contato.');
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao enviar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white" data-testid="empresas-page">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-slate-100 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="text-xl font-bold text-slate-900">
              CONTABILIDADE NR-1
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/" className="text-sm text-slate-600 hover:text-slate-900">Home</Link>
              <Link to="/contabilidade-estrategica" className="text-sm text-slate-600 hover:text-slate-900">Contabilidade Estratégica</Link>
              <Link to="/empresas" className="text-sm text-teal-600 font-medium">Empresas</Link>
              <Link to="/demo" className="text-sm text-slate-600 hover:text-slate-900">Demo</Link>
              <Link to="/login">
                <Button size="sm">Acesso</Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 bg-gradient-to-b from-blue-50 to-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium mb-6">
                <Building2 className="w-4 h-4" />
                Para RH, DP e Diretoria
              </div>
              
              <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 leading-tight mb-6">
                Portal NR-1 com histórico, relatórios e plano de ação pronto — 
                <span className="text-blue-600"> para o RH executar com segurança.</span>
              </h1>
              
              <p className="text-lg text-slate-600 mb-8">
                Aplique avaliações quando quiser, gere PDFs e mantenha evidências organizadas 
                por empresa e por data. Tudo centralizado em um único portal.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/demo">
                  <Button size="lg" className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto">
                    <Play className="mr-2 h-5 w-5" />
                    Ver Demo (2 min)
                  </Button>
                </Link>
                <Button 
                  size="lg" 
                  variant="outline"
                  onClick={() => document.getElementById('cadastro')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Quero Acesso
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="relative">
              <img 
                src="https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&w=800"
                alt="Equipe de RH em reunião"
                className="rounded-2xl shadow-2xl"
              />
              <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl shadow-lg border">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Conformidade NR-1</p>
                    <p className="text-sm text-slate-500">Evidências organizadas</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* O que aparece no Dashboard */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              O que aparece no Dashboard da Empresa
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Uma visão clara do status de conformidade, acessos rápidos e controle total.
            </p>
          </div>

          {/* Dashboard Mockup */}
          <div className="bg-slate-100 rounded-2xl p-6 md:p-10 mb-12">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              {/* Dashboard Header */}
              <div className="bg-slate-800 text-white p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Dashboard - Empresa Exemplo Ltda</span>
                  <span className="text-sm text-slate-400">Última atualização: hoje</span>
                </div>
              </div>
              
              {/* Dashboard Content */}
              <div className="p-6">
                {/* Status Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <p className="text-sm text-green-600 font-medium">Status</p>
                    <p className="text-xl font-bold text-green-700">ATIVA</p>
                  </div>
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-600 font-medium">Avaliações</p>
                    <p className="text-xl font-bold text-blue-700">12</p>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                    <p className="text-sm text-purple-600 font-medium">Colaboradores</p>
                    <p className="text-xl font-bold text-purple-700">45</p>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                    <p className="text-sm text-orange-600 font-medium">Última Avaliação</p>
                    <p className="text-xl font-bold text-orange-700">Jan/26</p>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="border rounded-lg p-4 hover:border-blue-300 transition-colors">
                    <ClipboardCheck className="w-8 h-8 text-blue-600 mb-2" />
                    <h4 className="font-semibold text-slate-900">Nova Avaliação NR-1</h4>
                    <p className="text-sm text-slate-500">Aplicar questionário</p>
                  </div>
                  <div className="border rounded-lg p-4 hover:border-blue-300 transition-colors">
                    <GraduationCap className="w-8 h-8 text-purple-600 mb-2" />
                    <h4 className="font-semibold text-slate-900">Treinamentos</h4>
                    <p className="text-sm text-slate-500">Gestores e Colaboradores</p>
                  </div>
                  <div className="border rounded-lg p-4 hover:border-blue-300 transition-colors">
                    <History className="w-8 h-8 text-green-600 mb-2" />
                    <h4 className="font-semibold text-slate-900">Histórico</h4>
                    <p className="text-sm text-slate-500">PDFs e registros</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Feature Screenshots */}
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-slate-100 rounded-xl p-4 mb-4">
                <div className="bg-white rounded-lg p-4 shadow">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-sm font-medium">Risco BAIXO</span>
                  </div>
                  <div className="h-2 bg-green-200 rounded-full">
                    <div className="h-2 bg-green-500 rounded-full w-1/4"></div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">Pontuação: 12/60</p>
                </div>
              </div>
              <h4 className="font-semibold text-slate-900">Resultado com Classificação</h4>
              <p className="text-sm text-slate-500">Baixo, Médio ou Alto automaticamente</p>
            </div>

            <div className="text-center">
              <div className="bg-slate-100 rounded-xl p-4 mb-4">
                <div className="bg-white rounded-lg p-4 shadow">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-5 h-5 text-red-500" />
                    <span className="text-sm font-medium">Relatório PDF</span>
                  </div>
                  <div className="space-y-2">
                    <div className="h-2 bg-slate-200 rounded w-full"></div>
                    <div className="h-2 bg-slate-200 rounded w-3/4"></div>
                    <div className="h-2 bg-slate-200 rounded w-1/2"></div>
                  </div>
                  <Button size="sm" className="mt-3 w-full" variant="outline">
                    <Download className="w-3 h-3 mr-1" />
                    Baixar
                  </Button>
                </div>
              </div>
              <h4 className="font-semibold text-slate-900">PDFs Padronizados</h4>
              <p className="text-sm text-slate-500">Gerados automaticamente</p>
            </div>

            <div className="text-center">
              <div className="bg-slate-100 rounded-xl p-4 mb-4">
                <div className="bg-white rounded-lg p-4 shadow">
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="w-5 h-5 text-blue-500" />
                    <span className="text-sm font-medium">Plano de Ação</span>
                  </div>
                  <ul className="text-left text-xs space-y-1">
                    <li className="flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-green-500" />
                      Revisar carga de trabalho
                    </li>
                    <li className="flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-green-500" />
                      Programa de feedback
                    </li>
                    <li className="flex items-center gap-1">
                      <div className="w-3 h-3 border rounded-full"></div>
                      Treinar liderança
                    </li>
                  </ul>
                </div>
              </div>
              <h4 className="font-semibold text-slate-900">Plano de Ação Pronto</h4>
              <p className="text-sm text-slate-500">Por nível de risco identificado</p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Por que usar o Portal NR-1
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: ClipboardCheck, title: "Avaliação Guiada", desc: "Questionário pronto com 15 perguntas validadas" },
              { icon: BarChart3, title: "Classificação Automática", desc: "Sistema calcula o nível de risco automaticamente" },
              { icon: Target, title: "Plano de Ação", desc: "Recomendações prontas para cada nível" },
              { icon: FileText, title: "PDFs Padronizados", desc: "Relatórios profissionais gerados em segundos" },
              { icon: History, title: "Histórico Completo", desc: "Todas as avaliações salvas por data" },
              { icon: GraduationCap, title: "Treinamentos", desc: "Conteúdo pronto para gestores e colaboradores" }
            ].map((item, idx) => (
              <div key={idx} className="bg-white p-6 rounded-xl border border-slate-200 hover:border-blue-300 transition-colors">
                <item.icon className="w-10 h-10 text-blue-600 mb-4" />
                <h3 className="text-lg font-semibold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo CTA */}
      <section className="py-16 bg-blue-600">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Veja funcionando em 2 minutos
          </h2>
          <p className="text-blue-100 mb-8 text-lg">
            Experimente a demo interativa e veja como funciona a avaliação, 
            classificação e plano de ação.
          </p>
          <Link to="/demo">
            <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50">
              <Play className="mr-2 h-5 w-5" />
              Acessar Demo Interativa
            </Button>
          </Link>
        </div>
      </section>

      {/* Contact Form */}
      <section className="py-20 bg-white" id="cadastro">
        <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Quero Acesso ao Portal
            </h2>
            <p className="text-lg text-slate-600">
              Preencha seus dados e nossa equipe entrará em contato para liberar seu acesso.
            </p>
          </div>

          {submitted ? (
            <div className="bg-green-50 border border-green-200 rounded-xl p-8 text-center">
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-green-800 mb-2">Cadastro Recebido!</h3>
              <p className="text-green-700">
                Nossa equipe entrará em contato em breve para liberar seu acesso.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-slate-50 p-8 rounded-2xl border border-slate-200">
              <div className="space-y-5">
                <div>
                  <Label htmlFor="empresa">Nome da Empresa *</Label>
                  <Input
                    id="empresa"
                    value={formData.empresa}
                    onChange={(e) => setFormData({...formData, empresa: e.target.value})}
                    placeholder="Razão Social"
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="responsavel">Responsável (RH/DP) *</Label>
                  <Input
                    id="responsavel"
                    value={formData.responsavel}
                    onChange={(e) => setFormData({...formData, responsavel: e.target.value})}
                    placeholder="Seu nome"
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="email">E-mail *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="email@empresa.com.br"
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="telefone">Telefone/WhatsApp</Label>
                  <Input
                    id="telefone"
                    value={formData.telefone}
                    onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                    placeholder="(11) 99999-9999"
                    className="mt-1"
                  />
                </div>
                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={loading}>
                  {loading ? 'Enviando...' : 'Solicitar Acesso'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-xl font-bold">CONTABILIDADE NR-1</div>
            <div className="flex items-center gap-6 text-sm text-slate-400">
              <Link to="/" className="hover:text-white">Home</Link>
              <Link to="/contabilidade-estrategica" className="hover:text-white">Contabilidade</Link>
              <Link to="/empresas" className="hover:text-white">Empresas</Link>
              <Link to="/demo" className="hover:text-white">Demo</Link>
              <Link to="/contato" className="hover:text-white">Contato</Link>
            </div>
            <p className="text-sm text-slate-500">© 2026 Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default EmpresasPage;

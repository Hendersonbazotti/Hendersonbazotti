import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  FileText, GraduationCap, ClipboardCheck, Building2, Users, 
  ChevronRight, CheckCircle2, AlertTriangle, ArrowRight, 
  Mail, Send, Shield, TrendingUp, Target, Play, Briefcase, History
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

const API = process.env.REACT_APP_BACKEND_URL;

function ContabilidadeEstrategica() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nome_contabilidade: '',
    cnpj: '',
    cidade: '',
    uf: '',
    responsavel: '',
    email: '',
    whatsapp: '',
    aceite_comunicacoes: false
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.aceite_comunicacoes) {
      toast.error('Você precisa concordar em receber o material');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/api/leads/contabilidade-parceira`, formData);
      setSubmitted(true);
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao enviar cadastro. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const scrollToForm = () => {
    document.getElementById('cadastro-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white" data-testid="contabilidade-estrategica-page">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-slate-100 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="text-xl font-bold text-slate-900">
              CONTABILIDADE NR-1
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/" className="text-sm text-slate-600 hover:text-slate-900">Home</Link>
              <Link to="/contabilidade-estrategica" className="text-sm text-teal-600 font-medium">Contabilidade Estratégica</Link>
              <Link to="/empresas" className="text-sm text-slate-600 hover:text-slate-900">Empresas</Link>
              <Link to="/demo" className="text-sm text-slate-600 hover:text-slate-900">Demo</Link>
              <Link to="/login">
                <Button size="sm">Acesso</Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 bg-gradient-to-b from-teal-50 to-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-100 text-teal-700 rounded-full text-sm font-medium mb-8">
            <Briefcase className="w-4 h-4" />
            Para Contabilidades
          </div>
          
          <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 leading-tight mb-6">
            Contabilidade estratégica entrega{' '}
            <span className="text-teal-600">solução</span> — não só alerta.
          </h1>
          
          <p className="text-lg text-slate-600 max-w-3xl mx-auto mb-10 leading-relaxed">
            Você orienta seus clientes com método e evidência: 
            <strong className="text-slate-800"> portal + relatórios automáticos + treinamentos prontos</strong>.
            Sem improviso. Sem ruído com o cliente.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              onClick={scrollToForm}
              size="lg" 
              className="bg-teal-600 hover:bg-teal-700 text-white px-8"
            >
              Quero receber o Kit do Parceiro
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Link to="/demo">
              <Button size="lg" variant="outline">
                <Play className="mr-2 h-5 w-5" />
                Ver Demo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* O cenário NR-1 */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-6">
            O cenário NR-1 na prática
          </h2>
          <p className="text-lg text-slate-600 leading-relaxed">
            Empresas estão sendo pressionadas a demonstrar que fazem gestão mínima e contínua de riscos 
            psicossociais e rotinas internas ligadas à conformidade.
            Na prática, <strong className="text-slate-800">o que mais gera problema não é "não saber da norma"</strong> — 
            é não ter evidências organizadas, histórico e um caminho simples para executar.
          </p>
        </div>
      </section>

      {/* O que acontece quando só informa */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-6">
            O que acontece quando a contabilidade só informa e o cliente fica perdido
          </h2>
          
          <p className="text-lg text-slate-600 mb-8">
            Você já viu esse filme: o cliente é alertado, mas não sabe por onde começar.
          </p>
          
          <div className="space-y-4 mb-10">
            {[
              { icon: AlertTriangle, color: "red", title: "O cliente fica vulnerável", desc: "Por falta de organização e evidências documentadas." },
              { icon: AlertTriangle, color: "yellow", title: "Responsabilidade vira 'zona cinzenta'", desc: "E a contabilidade é cobrada depois, mesmo sem ter culpa." },
              { icon: AlertTriangle, color: "orange", title: "O cliente compra soluções desconexas", desc: "Sem método, e não mantém rotina de conformidade." }
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-4 bg-white p-5 rounded-xl border border-slate-200">
                <div className={`w-10 h-10 bg-${item.color}-100 rounded-full flex items-center justify-center flex-shrink-0`}>
                  <item.icon className={`w-5 h-5 text-${item.color}-600`} />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 mb-1">{item.title}</h4>
                  <p className="text-slate-600">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
          
          <div className="bg-teal-50 border-l-4 border-teal-500 p-6 rounded-r-xl">
            <p className="text-teal-900 font-medium text-lg">
              Contabilidade estratégica não abandona o cliente com um "aviso". 
              Ela encaminha uma <strong>solução prática e estruturada</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* A solução pronta */}
      <section className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              A solução pronta para você recomendar
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Um portal que centraliza o básico bem feito: aplicação guiada, evidências em PDF, 
              histórico por empresa e treinamentos prontos.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100 hover:border-teal-200 transition-colors">
              <div className="w-14 h-14 bg-teal-100 rounded-xl flex items-center justify-center mb-6">
                <FileText className="w-7 h-7 text-teal-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Evidências e relatórios automáticos</h3>
              <p className="text-slate-600">
                Geração de relatórios em PDF e histórico organizado por empresa e por data.
              </p>
            </div>
            
            <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100 hover:border-teal-200 transition-colors">
              <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center mb-6">
                <History className="w-7 h-7 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Método e histórico</h3>
              <p className="text-slate-600">
                A empresa ganha um caminho claro: aplicar, registrar, acompanhar e manter evidência.
              </p>
            </div>
            
            <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100 hover:border-teal-200 transition-colors">
              <div className="w-14 h-14 bg-purple-100 rounded-xl flex items-center justify-center mb-6">
                <GraduationCap className="w-7 h-7 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Treinamentos prontos</h3>
              <p className="text-slate-600">
                Trilhas completas para gestores e colaboradores, com acesso restrito a assinantes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Fluxo simples */}
      <section className="py-16 bg-slate-900 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">
              Fluxo simples para você
            </h2>
            <p className="text-xl text-slate-300">
              Você não vira "operacional". Você vira referência.
            </p>
          </div>
          
          <div className="space-y-6">
            {[
              { num: "1", text: "Você se cadastra e recebe o Kit do Parceiro por e-mail (material pronto)" },
              { num: "2", text: "Você encaminha o material aos seus clientes e orienta: 'usem esta solução'" },
              { num: "3", text: "A empresa cliente faz o cadastro e ativa o acesso" },
              { num: "4", text: "Você acompanha o uso e a evolução como contabilidade estratégica" }
            ].map((step, idx) => (
              <div key={idx} className="flex items-center gap-6">
                <div className="w-14 h-14 bg-teal-500 rounded-full flex items-center justify-center flex-shrink-0 text-xl font-bold">
                  {step.num}
                </div>
                <p className="text-lg text-slate-200">{step.text}</p>
              </div>
            ))}
          </div>
          
          <div className="mt-12 bg-slate-800 p-6 rounded-xl text-center">
            <p className="text-lg text-slate-300">
              Você não precisa executar pelo cliente. Você precisa indicar uma solução confiável e completa.
            </p>
          </div>
        </div>
      </section>

      {/* Formulário */}
      <section className="py-20 bg-gradient-to-b from-white to-teal-50" id="cadastro-form">
        <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Receba o Kit do Parceiro
            </h2>
            <p className="text-lg text-slate-600">
              Preencha o cadastro para receber por e-mail o kit com: apresentação, 
              passo a passo e materiais prontos para orientar sua carteira.
            </p>
          </div>
          
          {submitted ? (
            <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Perfeito — material enviado.</h3>
              <p className="text-slate-600 mb-6">
                Enviamos o Kit do Parceiro Contábil para o seu e-mail.
                Ele contém o passo a passo e o material pronto para você orientar seus clientes 
                com clareza, sem improviso e com evidências organizadas.
              </p>
              <div className="flex items-center justify-center gap-4">
                <Link to="/">
                  <Button variant="outline">Voltar para Home</Button>
                </Link>
                <Link to="/demo">
                  <Button className="bg-teal-600 hover:bg-teal-700">Ver Demo</Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200">
              <div className="space-y-5">
                <div>
                  <Label htmlFor="nome_contabilidade">Nome da contabilidade *</Label>
                  <Input
                    id="nome_contabilidade"
                    value={formData.nome_contabilidade}
                    onChange={(e) => setFormData({...formData, nome_contabilidade: e.target.value})}
                    placeholder="Ex: Contabilidade Silva & Associados"
                    required
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <Label htmlFor="cnpj">CNPJ *</Label>
                  <Input
                    id="cnpj"
                    value={formData.cnpj}
                    onChange={(e) => setFormData({...formData, cnpj: e.target.value})}
                    placeholder="00.000.000/0001-00"
                    required
                    className="mt-1"
                  />
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2">
                    <Label htmlFor="cidade">Cidade *</Label>
                    <Input
                      id="cidade"
                      value={formData.cidade}
                      onChange={(e) => setFormData({...formData, cidade: e.target.value})}
                      placeholder="São Paulo"
                      required
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="uf">UF *</Label>
                    <Input
                      id="uf"
                      value={formData.uf}
                      onChange={(e) => setFormData({...formData, uf: e.target.value.toUpperCase()})}
                      placeholder="SP"
                      maxLength={2}
                      required
                      className="mt-1"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="responsavel">Responsável *</Label>
                  <Input
                    id="responsavel"
                    value={formData.responsavel}
                    onChange={(e) => setFormData({...formData, responsavel: e.target.value})}
                    placeholder="Nome do responsável"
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
                    placeholder="contato@contabilidade.com.br"
                    required
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <Label htmlFor="whatsapp">WhatsApp *</Label>
                  <Input
                    id="whatsapp"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData({...formData, whatsapp: e.target.value})}
                    placeholder="(11) 99999-9999"
                    required
                    className="mt-1"
                  />
                </div>
                
                <div className="flex items-start gap-3 pt-2">
                  <Checkbox
                    id="aceite"
                    checked={formData.aceite_comunicacoes}
                    onCheckedChange={(checked) => setFormData({...formData, aceite_comunicacoes: checked})}
                    className="mt-1"
                  />
                  <label htmlFor="aceite" className="text-sm text-slate-600 cursor-pointer">
                    Concordo em receber o material digital e comunicações sobre o programa
                  </label>
                </div>
                
                <Button 
                  type="submit" 
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white py-6 text-lg"
                  disabled={loading}
                >
                  {loading ? 'Enviando...' : 'Receber Kit do Parceiro'}
                  <Send className="ml-2 h-5 w-5" />
                </Button>
                
                <p className="text-center text-sm text-slate-500">
                  Você recebe o material em poucos minutos no e-mail. Sem compromisso.
                </p>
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

export default ContabilidadeEstrategica;

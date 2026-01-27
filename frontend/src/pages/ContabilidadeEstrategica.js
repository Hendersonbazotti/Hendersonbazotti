import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  FileText, GraduationCap, ClipboardCheck, Building2, Users, 
  ChevronRight, CheckCircle2, AlertTriangle, ArrowRight, 
  Mail, Phone, MapPin, Send, Shield, TrendingUp, Target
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.aceite_comunicacoes) {
      toast.error('Você precisa concordar em receber o material');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/api/leads/contabilidade-parceira`, formData);
      navigate('/parceiros/contabilidade/obrigado');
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

  const scrollToComoFunciona = () => {
    document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white" data-testid="contabilidade-estrategica-page">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-slate-100 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-teal-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-slate-900">CONTABILIDADE NR-1</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/" className="text-sm text-slate-600 hover:text-slate-900">Home</Link>
              <Link to="/planos" className="text-sm text-slate-600 hover:text-slate-900">Planos</Link>
              <Link to="/login" className="text-sm text-slate-600 hover:text-slate-900">Entrar</Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-50 text-teal-700 rounded-full text-sm font-medium mb-8">
            <Target className="w-4 h-4" />
            Programa para Contabilidades Parceiras
          </div>
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 leading-tight mb-6">
            Contabilidade estratégica entrega{' '}
            <span className="text-teal-600">solução</span> — não só alerta.
          </h1>
          
          <p className="text-lg sm:text-xl text-slate-600 max-w-3xl mx-auto mb-10 leading-relaxed">
            O Programa Contabilidade Oficial NR-1 foi criado para você orientar seus clientes com clareza e evidência: 
            <strong className="text-slate-800"> plataforma + relatórios automáticos + treinamentos prontos</strong>.
            <br /><br />
            Você se posiciona como referência, reduz ruído com o cliente e evita que ele "fique perdido" procurando soluções por conta própria.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              onClick={scrollToForm}
              size="lg" 
              className="bg-teal-600 hover:bg-teal-700 text-white px-8 py-6 text-lg"
              data-testid="hero-cta-kit"
            >
              Quero receber o Kit do Parceiro
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <button 
              onClick={scrollToComoFunciona}
              className="text-slate-600 hover:text-teal-600 font-medium flex items-center gap-1"
            >
              Ver como funciona
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Seção 1 - O cenário */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-6">
            O que muda na prática com a NR-1
          </h2>
          <div className="prose prose-lg text-slate-600">
            <p>
              Empresas estão sendo pressionadas a demonstrar que fazem gestão mínima e contínua de riscos 
              psicossociais e rotinas internas ligadas à conformidade.
            </p>
            <p>
              Na prática, <strong className="text-slate-800">o que mais gera problema não é "não saber da norma"</strong> — 
              é não ter evidências organizadas, histórico e um caminho simples para executar.
            </p>
          </div>
        </div>
      </section>

      {/* Seção 2 - A dor do cliente */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-6">
            O que acontece quando a contabilidade só informa e o cliente corre atrás
          </h2>
          
          <p className="text-lg text-slate-600 mb-8">
            Você já viu esse filme: o cliente é alertado, mas não sabe por onde começar.
            <br />Aí surgem <strong className="text-slate-800">três efeitos ruins</strong>:
          </p>
          
          <div className="space-y-4 mb-10">
            <div className="flex items-start gap-4 bg-white p-5 rounded-xl border border-slate-200">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">O cliente fica vulnerável</h4>
                <p className="text-slate-600">Por falta de organização e evidências documentadas.</p>
              </div>
            </div>
            
            <div className="flex items-start gap-4 bg-white p-5 rounded-xl border border-slate-200">
              <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">Responsabilidade vira "zona cinzenta"</h4>
                <p className="text-slate-600">E a contabilidade é cobrada depois, mesmo sem ter culpa.</p>
              </div>
            </div>
            
            <div className="flex items-start gap-4 bg-white p-5 rounded-xl border border-slate-200">
              <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">O cliente compra soluções desconexas</h4>
                <p className="text-slate-600">Sem método, e não mantém rotina de conformidade.</p>
              </div>
            </div>
          </div>
          
          <div className="bg-teal-50 border-l-4 border-teal-500 p-6 rounded-r-xl">
            <p className="text-teal-900 font-medium text-lg">
              Contabilidade estratégica não abandona o cliente com um "aviso". 
              <br />Ela encaminha uma <strong>solução prática e estruturada</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Seção 3 - A solução */}
      <section className="py-20 bg-white" id="como-funciona">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              A Contabilidade Oficial NR-1: um programa pronto para você recomendar
            </h2>
            <p className="text-lg text-slate-600 max-w-3xl mx-auto">
              Um portal que centraliza o básico bem feito: aplicação guiada, evidências em PDF, 
              histórico por empresa e treinamentos prontos para gestores e colaboradores.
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
                <GraduationCap className="w-7 h-7 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Treinamentos prontos para aplicar</h3>
              <p className="text-slate-600">
                Trilhas completas para gestores e colaboradores, com acesso restrito a assinantes.
              </p>
            </div>
            
            <div className="bg-slate-50 p-8 rounded-2xl border border-slate-100 hover:border-teal-200 transition-colors">
              <div className="w-14 h-14 bg-purple-100 rounded-xl flex items-center justify-center mb-6">
                <ClipboardCheck className="w-7 h-7 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Rotina simples, sem improviso</h3>
              <p className="text-slate-600">
                A empresa ganha um caminho claro: aplicar, registrar, acompanhar e manter evidência.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Seção 4 - O que está incluso */}
      <section className="py-20 bg-slate-900 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold mb-10 text-center">
            O que está incluso no programa
          </h2>
          
          <div className="space-y-4">
            {[
              {
                title: 'Módulo NR-1 Psicossocial',
                desc: 'Questionário + classificação + recomendações + PDF'
              },
              {
                title: 'Módulo Evidências/Vistorias',
                desc: 'Checklists prontos + PDF + histórico'
              },
              {
                title: 'Treinamentos prontos',
                desc: 'Trilha para gestores e trilha para colaboradores (acesso restrito)'
              },
              {
                title: 'Histórico e rastreabilidade',
                desc: 'Registros por empresa, por data e por responsável'
              },
              {
                title: 'Ambiente corporativo',
                desc: 'Acesso por login, com controle de acesso e organização'
              }
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-4 bg-slate-800/50 p-5 rounded-xl">
                <CheckCircle2 className="w-6 h-6 text-teal-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-white">{item.title}</h4>
                  <p className="text-slate-300 text-sm">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Seção 5 - Como funciona para a contabilidade */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Como funciona para a contabilidade (na prática)
            </h2>
            <p className="text-xl text-teal-600 font-medium">
              Você não vira "operacional". Você vira referência.
            </p>
          </div>
          
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-slate-200 hidden md:block"></div>
            
            <div className="space-y-8">
              {[
                { num: '1', text: 'Você se cadastra e recebe o Kit do Parceiro por e-mail (material pronto)' },
                { num: '2', text: 'Você encaminha o material aos seus clientes e orienta: "usem esta solução"' },
                { num: '3', text: 'A empresa cliente faz o cadastro e ativa o acesso' },
                { num: '4', text: 'O cliente recebe orientação rápida para começar e manter rotina' },
                { num: '5', text: 'Você acompanha o uso e a evolução como contabilidade estratégica' }
              ].map((step, idx) => (
                <div key={idx} className="flex items-start gap-6">
                  <div className="w-16 h-16 bg-teal-600 rounded-full flex items-center justify-center flex-shrink-0 text-white font-bold text-xl relative z-10">
                    {step.num}
                  </div>
                  <div className="pt-4">
                    <p className="text-lg text-slate-700">{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-12 bg-gradient-to-r from-teal-50 to-blue-50 p-8 rounded-2xl border border-teal-100">
            <p className="text-lg text-slate-800 text-center font-medium">
              Você não precisa executar pelo cliente. Você precisa indicar uma solução confiável e completa 
              — e isso <strong className="text-teal-700">muda seu posicionamento</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Seção 6 - Para quem é */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-10 text-center">
            Para quem é ideal
          </h2>
          
          <div className="grid sm:grid-cols-2 gap-6">
            {[
              {
                icon: Building2,
                title: 'Contabilidades com carteira de empresas com CLT',
                color: 'teal'
              },
              {
                icon: Users,
                title: 'Departamentos pessoais (DP) e eSocial terceirizados',
                color: 'blue'
              },
              {
                icon: TrendingUp,
                title: 'Escritórios que querem elevar o padrão consultivo e reduzir retrabalho',
                color: 'purple'
              },
              {
                icon: Target,
                title: 'Contabilidades que querem ser "a referência" quando o cliente pergunta: "o que eu faço agora?"',
                color: 'orange'
              }
            ].map((item, idx) => {
              const colors = {
                teal: 'bg-teal-100 text-teal-600',
                blue: 'bg-blue-100 text-blue-600',
                purple: 'bg-purple-100 text-purple-600',
                orange: 'bg-orange-100 text-orange-600'
              };
              return (
                <div key={idx} className="bg-white p-6 rounded-xl border border-slate-200 flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${colors[item.color]}`}>
                    <item.icon className="w-6 h-6" />
                  </div>
                  <p className="text-slate-700 font-medium pt-2">{item.title}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Seção 7 - Formulário */}
      <section className="py-20 bg-gradient-to-b from-white to-teal-50" id="cadastro-form">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">
              Receba o Kit do Parceiro
            </h2>
            <p className="text-lg text-slate-600">
              Preencha o cadastro para receber por e-mail o kit com: apresentação, 
              passo a passo e materiais prontos para orientar sua carteira.
            </p>
          </div>
          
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
                data-testid="submit-kit-btn"
              >
                {loading ? 'Enviando...' : 'Quero receber o Kit do Parceiro'}
                <Send className="ml-2 h-5 w-5" />
              </Button>
              
              <p className="text-center text-sm text-slate-500">
                Você recebe o material em poucos minutos no e-mail. Sem compromisso.
              </p>
            </div>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-teal-600 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold">CONTABILIDADE NR-1</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-slate-400">
              <Link to="/" className="hover:text-white">Home</Link>
              <Link to="/planos" className="hover:text-white">Planos</Link>
              <Link to="/parceiros" className="hover:text-white">Parceiros</Link>
              <Link to="/contato" className="hover:text-white">Contato</Link>
            </div>
            <p className="text-sm text-slate-500">
              © 2026 Contabilidade NR-1. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default ContabilidadeEstrategica;

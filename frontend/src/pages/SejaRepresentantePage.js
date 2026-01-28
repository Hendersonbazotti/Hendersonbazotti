import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, TrendingUp, Wallet, Award, CheckCircle2, Phone,
  Send, Loader2, Building2, Target, DollarSign, BarChart3,
  Briefcase, Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

function SejaRepresentantePage() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    whatsapp: '',
    cidade: '',
    uf: '',
    experiencia: '',
    mensagem: ''
  });

  const ufs = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
    'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
    'SP', 'SE', 'TO'
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.nome || !formData.email || !formData.whatsapp) {
      toast.error('Preencha os campos obrigatorios');
      return;
    }

    setLoading(true);
    try {
      // Criar representante pendente
      await axios.post(`${API}/api/leads/representante`, {
        nome: formData.nome,
        email: formData.email,
        whatsapp: formData.whatsapp,
        cidade: formData.cidade,
        uf: formData.uf,
        experiencia: formData.experiencia,
        mensagem: formData.mensagem,
        status: 'pendente',
        origem: 'site_seja_representante'
      });

      setSubmitted(true);
      toast.success('Cadastro enviado com sucesso!');
    } catch (error) {
      console.error('Erro ao enviar:', error);
      toast.error('Erro ao enviar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-8">
            <CheckCircle2 className="w-16 h-16 text-blue-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">Cadastro recebido!</h1>
            <p className="text-slate-300 mb-6">
              Analisaremos seu perfil e entraremos em contato em ate 48 horas. 
              Voce recebera um email com o link para aceitar o contrato de representante.
            </p>
            <div className="bg-slate-800/50 rounded-lg p-4 mb-6 text-left">
              <p className="text-slate-400 text-sm mb-2">Proximos passos:</p>
              <ol className="text-slate-300 text-sm space-y-2">
                <li>1. Aguarde nosso email de aprovacao</li>
                <li>2. Aceite o contrato de representante</li>
                <li>3. Receba seu kit de vendas</li>
                <li>4. Comece a indicar contabilidades</li>
              </ol>
            </div>
            <Link to="/">
              <Button variant="outline" className="text-white border-slate-600 hover:bg-slate-700">
                Voltar ao Inicio
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="seja-representante-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 sticky top-0 z-50 bg-slate-900/90 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              CONTABILIDADE NR-1
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/para-contabilidades" className="text-slate-300 hover:text-white transition-colors text-sm">
                Para Contabilidades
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
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-sm font-medium mb-6">
                <Users className="w-4 h-4" />
                Programa de Representantes
              </div>
              
              <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6 leading-tight">
                Seja um Representante Comercial
              </h1>
              
              <p className="text-lg text-slate-300 mb-8">
                Prospecte escritorios de contabilidade e ganhe comissao recorrente 
                sobre todas as empresas que eles indicarem.
              </p>

              <div className="flex items-center gap-8 mb-8">
                <div>
                  <p className="text-3xl font-bold text-blue-400">20%</p>
                  <p className="text-slate-400 text-sm">comissao recorrente</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-yellow-400">R$400</p>
                  <p className="text-slate-400 text-sm">bonus 1a ativacao</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-teal-400">R$0</p>
                  <p className="text-slate-400 text-sm">investimento inicial</p>
                </div>
              </div>
            </div>

            {/* Form */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
              <h2 className="text-xl font-bold text-white mb-6">Quero ser representante</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Nome completo *</label>
                  <input
                    type="text"
                    name="nome"
                    value={formData.nome}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    placeholder="Seu nome"
                    data-testid="input-nome-rep"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      placeholder="seu@email.com"
                      data-testid="input-email-rep"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">WhatsApp *</label>
                    <input
                      type="tel"
                      name="whatsapp"
                      value={formData.whatsapp}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      placeholder="(11) 99999-9999"
                      data-testid="input-whatsapp-rep"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Cidade</label>
                    <input
                      type="text"
                      name="cidade"
                      value={formData.cidade}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                      placeholder="Sua cidade"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">UF</label>
                    <select
                      name="uf"
                      value={formData.uf}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="">Selecione</option>
                      {ufs.map(uf => <option key={uf} value={uf}>{uf}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Experiencia em vendas</label>
                  <select
                    name="experiencia"
                    value={formData.experiencia}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Selecione</option>
                    <option value="iniciante">Estou comecando</option>
                    <option value="1-3">1 a 3 anos</option>
                    <option value="3-5">3 a 5 anos</option>
                    <option value="5+">Mais de 5 anos</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Por que quer ser representante?</label>
                  <textarea
                    name="mensagem"
                    value={formData.mensagem}
                    onChange={handleChange}
                    rows={3}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                    placeholder="Conte um pouco sobre voce..."
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-500 hover:bg-blue-600 text-white py-6"
                  data-testid="submit-representante"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 mr-2" />
                      Enviar Cadastro
                    </>
                  )}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Como funciona</h2>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              { icon: Target, title: "1. Prospecte", desc: "Identifique escritorios de contabilidade na sua regiao" },
              { icon: Briefcase, title: "2. Apresente", desc: "Mostre como a parceria gera receita recorrente para o escritorio" },
              { icon: Building2, title: "3. Cadastre", desc: "O escritorio se torna parceiro e indica empresas clientes" },
              { icon: Wallet, title: "4. Receba", desc: "Ganhe 20% sobre toda receita gerada pelos escritorios que voce trouxe" }
            ].map((step, idx) => (
              <div key={idx} className="text-center">
                <div className="w-14 h-14 bg-blue-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <step.icon className="w-7 h-7 text-blue-400" />
                </div>
                <h3 className="text-white font-semibold mb-2">{step.title}</h3>
                <p className="text-slate-400 text-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Beneficios */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: DollarSign, title: "Comissao recorrente", desc: "20% sobre toda receita gerada pelos escritorios que voce indicar, todo mes" },
              { icon: BarChart3, title: "Dashboard exclusivo", desc: "Acompanhe seus escritorios, empresas ativas e comissoes em tempo real" },
              { icon: Award, title: "Sem limite de ganhos", desc: "Quanto mais escritorios voce trouxer, mais voce ganha. Sem teto" },
              { icon: Shield, title: "Kit de vendas completo", desc: "Materiais, apresentacoes e scripts para facilitar suas vendas" },
              { icon: Users, title: "Suporte dedicado", desc: "Equipe comercial para ajudar em negociacoes complexas" },
              { icon: TrendingUp, title: "Crescimento continuo", desc: "Comissao recorrente conforme regras do programa e empresas ativas atribuidas" }
            ].map((item, idx) => (
              <div key={idx} className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <item.icon className="w-8 h-8 text-blue-400 mb-4" />
                <h3 className="text-white font-semibold mb-2">{item.title}</h3>
                <p className="text-slate-400 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 py-8 px-4">
        <div className="max-w-7xl mx-auto text-center text-slate-500 text-sm">
          <Link to="/" className="text-slate-400 hover:text-white">Voltar para Home</Link>
          <span className="mx-4">|</span>
          <Link to="/para-contabilidades" className="text-slate-400 hover:text-white">Sou Contabilidade</Link>
          <span className="mx-4">|</span>
          &copy; {new Date().getFullYear()} CONTABILIDADE NR-1
        </div>
      </footer>
    </div>
  );
}

export default SejaRepresentantePage;

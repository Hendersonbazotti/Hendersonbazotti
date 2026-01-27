import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Briefcase, TrendingUp, Wallet, Award, CheckCircle2, Phone,
  Send, Loader2, Building2, Target, DollarSign, BarChart3,
  Users, Shield, FileText, Clock, Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

function ParaContabilidadesPage() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    whatsapp: '',
    escritorio: '',
    cnpj: '',
    cidade: '',
    uf: '',
    clientes: '',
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
    
    if (!formData.nome || !formData.email || !formData.whatsapp || !formData.escritorio) {
      toast.error('Preencha os campos obrigatorios');
      return;
    }

    setLoading(true);
    try {
      // Criar contabilidade pendente
      await axios.post(`${API}/api/leads/contabilidade-parceira`, {
        nome_responsavel: formData.nome,
        email: formData.email,
        whatsapp: formData.whatsapp,
        nome_escritorio: formData.escritorio,
        cnpj: formData.cnpj,
        cidade: formData.cidade,
        uf: formData.uf,
        qtd_clientes: formData.clientes,
        mensagem: formData.mensagem,
        status: 'pendente',
        origem: 'site_para_contabilidades'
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
          <div className="bg-teal-500/10 border border-teal-500/30 rounded-2xl p-8">
            <CheckCircle2 className="w-16 h-16 text-teal-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">Cadastro recebido!</h1>
            <p className="text-slate-300 mb-6">
              Entraremos em contato em ate 24 horas para apresentar o programa 
              e enviar o link para aceitar o contrato de parceria.
            </p>
            <div className="bg-slate-800/50 rounded-lg p-4 mb-6 text-left">
              <p className="text-slate-400 text-sm mb-2">O que voce vai receber:</p>
              <ul className="text-slate-300 text-sm space-y-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  Kit do Parceiro completo
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  Acesso ao painel de comissoes
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  Link exclusivo para indicacoes
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  Materiais de vendas
                </li>
              </ul>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/demo">
                <Button className="bg-teal-500 hover:bg-teal-600 text-white w-full sm:w-auto">
                  Ver Demo do Produto
                </Button>
              </Link>
              <Link to="/">
                <Button variant="outline" className="text-white border-slate-600 hover:bg-slate-700 w-full sm:w-auto">
                  Voltar ao Inicio
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="para-contabilidades-page">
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
              <Link to="/planos" className="text-slate-300 hover:text-white transition-colors text-sm">
                Planos
              </Link>
              <Link to="/seja-representante" className="text-slate-300 hover:text-white transition-colors text-sm">
                Seja Representante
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
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/10 border border-teal-500/20 rounded-full text-teal-400 text-sm font-medium mb-6">
                <Briefcase className="w-4 h-4" />
                Programa de Parceiros
              </div>
              
              <h1 className="text-4xl sm:text-5xl font-bold text-white mb-6 leading-tight">
                Contabilidade estrategica entrega solucao
              </h1>
              
              <p className="text-lg text-slate-300 mb-8">
                Seus clientes precisam se adequar a NR-1 atualizada. 
                Ofereca a solucao completa e ganhe comissao recorrente sobre cada empresa ativa.
              </p>

              <div className="flex items-center gap-8 mb-8">
                <div>
                  <p className="text-3xl font-bold text-teal-400">30%</p>
                  <p className="text-slate-400 text-sm">comissao NR-1</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-rose-400">10%</p>
                  <p className="text-slate-400 text-sm">comissao Telemedicina</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-blue-400">R$0</p>
                  <p className="text-slate-400 text-sm">mensalidade</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <Link to="/demo">
                  <Button variant="outline" className="text-white border-slate-600 hover:bg-slate-800">
                    Ver Demo do Produto
                  </Button>
                </Link>
              </div>
            </div>

            {/* Form */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
              <h2 className="text-xl font-bold text-white mb-2">Quero ser parceiro</h2>
              <p className="text-slate-400 text-sm mb-6">Receba o Kit do Parceiro gratuitamente</p>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Nome do responsavel *</label>
                  <input
                    type="text"
                    name="nome"
                    value={formData.nome}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    placeholder="Seu nome"
                    data-testid="input-nome-cont"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Nome do escritorio *</label>
                  <input
                    type="text"
                    name="escritorio"
                    value={formData.escritorio}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    placeholder="Escritorio Contabil XYZ"
                    data-testid="input-escritorio"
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
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                      placeholder="contato@escritorio.com"
                      data-testid="input-email-cont"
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
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                      placeholder="(11) 99999-9999"
                      data-testid="input-whatsapp-cont"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">CNPJ</label>
                  <input
                    type="text"
                    name="cnpj"
                    value={formData.cnpj}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    placeholder="00.000.000/0001-00"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Cidade</label>
                    <input
                      type="text"
                      name="cidade"
                      value={formData.cidade}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                      placeholder="Sua cidade"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">UF</label>
                    <select
                      name="uf"
                      value={formData.uf}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
                    >
                      <option value="">Selecione</option>
                      {ufs.map(uf => <option key={uf} value={uf}>{uf}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Quantos clientes empresa seu escritorio atende?</label>
                  <select
                    name="clientes"
                    value={formData.clientes}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="">Selecione</option>
                    <option value="1-20">1 a 20 clientes</option>
                    <option value="21-50">21 a 50 clientes</option>
                    <option value="51-100">51 a 100 clientes</option>
                    <option value="100+">Mais de 100 clientes</option>
                  </select>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-teal-500 hover:bg-teal-600 text-white py-6"
                  data-testid="submit-contabilidade"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 mr-2" />
                      Receber Kit do Parceiro
                    </>
                  )}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Por que ser parceiro */}
      <section className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Por que ser parceiro</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-teal-500/20 rounded-xl flex items-center justify-center mx-auto mb-6">
                <DollarSign className="w-8 h-8 text-teal-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Receita recorrente</h3>
              <p className="text-slate-400">
                30% de comissao sobre NR-1 e 10% sobre Telemedicina. 
                Enquanto o cliente estiver ativo, voce recebe.
              </p>
            </div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-blue-500/20 rounded-xl flex items-center justify-center mx-auto mb-6">
                <BarChart3 className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Painel exclusivo</h3>
              <p className="text-slate-400">
                Dashboard para acompanhar sua carteira de clientes, 
                comissoes e solicitar saques mensais.
              </p>
            </div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-purple-500/20 rounded-xl flex items-center justify-center mx-auto mb-6">
                <Award className="w-8 h-8 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">Posicionamento consultivo</h3>
              <p className="text-slate-400">
                Deixe de ser so contador. Entregue solucao completa 
                para seus clientes e fidelize a carteira.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Como vender */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">Como vender para seus clientes</h2>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              { icon: Target, title: "1. Identifique", desc: "Clientes com funcionarios CLT precisam da NR-1" },
              { icon: FileText, title: "2. Apresente", desc: "Use nossos materiais para mostrar a obrigatoriedade" },
              { icon: Zap, title: "3. Cadastre", desc: "Cliente se cadastra pelo seu link exclusivo" },
              { icon: Wallet, title: "4. Receba", desc: "Comissao creditada automaticamente todo mes" }
            ].map((step, idx) => (
              <div key={idx} className="text-center">
                <div className="w-14 h-14 bg-teal-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <step.icon className="w-7 h-7 text-teal-400" />
                </div>
                <h3 className="text-white font-semibold mb-2">{step.title}</h3>
                <p className="text-slate-400 text-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* O que esta incluso */}
      <section className="py-16 px-4 bg-slate-800/30">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-teal-500/10 to-blue-500/10 border border-teal-500/20 rounded-2xl p-8">
            <h3 className="text-2xl font-bold text-white mb-6 text-center">O que voce recebe como parceiro</h3>
            <div className="grid md:grid-cols-2 gap-4">
              {[
                "Kit do Parceiro com materiais de vendas",
                "Apresentacao comercial personalizavel",
                "Link exclusivo de indicacao",
                "Painel de acompanhamento de clientes",
                "Relatorios de comissoes",
                "Suporte prioritario da equipe comercial",
                "Treinamento sobre NR-1 Psicossocial",
                "Saque mensal sem burocracia"
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-teal-400 flex-shrink-0" />
                  <span className="text-slate-300">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 py-8 px-4">
        <div className="max-w-7xl mx-auto text-center text-slate-500 text-sm">
          <Link to="/" className="text-slate-400 hover:text-white">Voltar para Home</Link>
          <span className="mx-4">|</span>
          <Link to="/seja-representante" className="text-slate-400 hover:text-white">Seja Representante</Link>
          <span className="mx-4">|</span>
          &copy; {new Date().getFullYear()} CONTABILIDADE NR-1
        </div>
      </footer>
    </div>
  );
}

export default ParaContabilidadesPage;

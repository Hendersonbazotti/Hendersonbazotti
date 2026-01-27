import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Phone, Mail, Building2, Users, MapPin, MessageSquare,
  CheckCircle2, Send, Loader2, Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

function QueroContatoPage() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    whatsapp: '',
    empresa: '',
    cnpj: '',
    cidade: '',
    uf: '',
    colaboradores: '',
    interesse: '',
    mensagem: ''
  });

  const interesses = [
    { value: 'nr1', label: 'NR-1 Psicossocial' },
    { value: 'telemedicina', label: 'Telemedicina' },
    { value: 'ambos', label: 'NR-1 + Telemedicina' },
    { value: 'demonstracao', label: 'Apenas uma demonstracao' },
    { value: 'duvida', label: 'Tenho uma duvida' },
    { value: 'outro', label: 'Outro assunto' }
  ];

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
    
    if (!formData.nome || !formData.email || !formData.whatsapp || !formData.empresa) {
      toast.error('Preencha os campos obrigatorios');
      return;
    }

    setLoading(true);
    try {
      // Criar lead no CRM
      await axios.post(`${API}/api/leads/empresa`, {
        responsavel: formData.nome,
        email: formData.email,
        whatsapp: formData.whatsapp,
        empresa: formData.empresa,
        cnpj: formData.cnpj,
        cidade: formData.cidade,
        uf: formData.uf,
        colaboradores: formData.colaboradores,
        interesse: formData.interesse,
        mensagem: formData.mensagem,
        origem: 'site_quero_contato'
      });

      setSubmitted(true);
      toast.success('Mensagem enviada com sucesso!');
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
          <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-8">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">Recebemos sua mensagem!</h1>
            <p className="text-slate-300 mb-6">
              Nossa equipe entrara em contato em ate 24 horas uteis pelo WhatsApp ou email informado.
            </p>
            <div className="bg-slate-800/50 rounded-lg p-4 mb-6 text-left">
              <p className="text-slate-400 text-sm mb-2">Enviamos um email para:</p>
              <p className="text-white font-medium">{formData.email}</p>
              <p className="text-slate-400 text-xs mt-2">
                Verifique sua caixa de entrada e spam.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/demo">
                <Button className="bg-teal-500 hover:bg-teal-600 text-white w-full sm:w-auto">
                  Ver Demo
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
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="contato-page">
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

      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid lg:grid-cols-2 gap-12">
          {/* Info */}
          <div>
            <h1 className="text-4xl font-bold text-white mb-4">
              Fale com nossa equipe
            </h1>
            <p className="text-lg text-slate-300 mb-8">
              Preencha o formulario e entraremos em contato para entender 
              sua necessidade e apresentar a melhor solucao.
            </p>

            <div className="space-y-6 mb-8">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-teal-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Phone className="w-5 h-5 text-teal-400" />
                </div>
                <div>
                  <h3 className="text-white font-medium">Resposta rapida</h3>
                  <p className="text-slate-400 text-sm">Retorno em ate 24h uteis via WhatsApp ou email</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-white font-medium">Atendimento personalizado</h3>
                  <p className="text-slate-400 text-sm">Especialistas em NR-1 e saude ocupacional</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Shield className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-white font-medium">Seus dados seguros</h3>
                  <p className="text-slate-400 text-sm">Conformidade total com LGPD</p>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
              <h3 className="text-white font-semibold mb-4">Outras formas de contato</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-slate-300">
                  <Mail className="w-5 h-5 text-slate-400" />
                  <span>contato@contabilidadenr1.com.br</span>
                </div>
                <div className="flex items-center gap-3 text-slate-300">
                  <MessageSquare className="w-5 h-5 text-slate-400" />
                  <span>WhatsApp: (11) 99999-9999</span>
                </div>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Nome */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Nome completo *
                </label>
                <input
                  type="text"
                  name="nome"
                  value={formData.nome}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                  placeholder="Seu nome"
                  data-testid="input-nome"
                />
              </div>

              {/* Email e WhatsApp */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    Email corporativo *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    placeholder="email@empresa.com"
                    data-testid="input-email"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    WhatsApp *
                  </label>
                  <input
                    type="tel"
                    name="whatsapp"
                    value={formData.whatsapp}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    placeholder="(11) 99999-9999"
                    data-testid="input-whatsapp"
                  />
                </div>
              </div>

              {/* Empresa e CNPJ */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    Nome da empresa *
                  </label>
                  <input
                    type="text"
                    name="empresa"
                    value={formData.empresa}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    placeholder="Empresa LTDA"
                    data-testid="input-empresa"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    CNPJ
                  </label>
                  <input
                    type="text"
                    name="cnpj"
                    value={formData.cnpj}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    placeholder="00.000.000/0001-00"
                    data-testid="input-cnpj"
                  />
                </div>
              </div>

              {/* Cidade e UF */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    Cidade
                  </label>
                  <input
                    type="text"
                    name="cidade"
                    value={formData.cidade}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    placeholder="Sao Paulo"
                    data-testid="input-cidade"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    UF
                  </label>
                  <select
                    name="uf"
                    value={formData.uf}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
                    data-testid="input-uf"
                  >
                    <option value="">Selecione</option>
                    {ufs.map(uf => (
                      <option key={uf} value={uf}>{uf}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Colaboradores e Interesse */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    N de colaboradores
                  </label>
                  <select
                    name="colaboradores"
                    value={formData.colaboradores}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
                    data-testid="input-colaboradores"
                  >
                    <option value="">Selecione</option>
                    <option value="1-50">1 a 50</option>
                    <option value="51-100">51 a 100</option>
                    <option value="101-300">101 a 300</option>
                    <option value="301-1000">301 a 1000</option>
                    <option value="1000+">Mais de 1000</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    Interesse principal
                  </label>
                  <select
                    name="interesse"
                    value={formData.interesse}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
                    data-testid="input-interesse"
                  >
                    <option value="">Selecione</option>
                    {interesses.map(i => (
                      <option key={i.value} value={i.value}>{i.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Mensagem */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Mensagem (opcional)
                </label>
                <textarea
                  name="mensagem"
                  value={formData.mensagem}
                  onChange={handleChange}
                  rows={4}
                  className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 resize-none"
                  placeholder="Conte um pouco sobre sua necessidade..."
                  data-testid="input-mensagem"
                />
              </div>

              {/* LGPD Notice */}
              <div className="text-xs text-slate-500">
                Ao enviar, voce concorda com nossa{' '}
                <a href="#" className="text-teal-400 hover:underline">Politica de Privacidade</a>.
                Enviaremos um email para confirmar seu consentimento (LGPD).
              </div>

              {/* Submit */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-teal-500 hover:bg-teal-600 text-white py-6 text-lg"
                data-testid="submit-contato"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5 mr-2" />
                    Enviar Mensagem
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>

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

export default QueroContatoPage;

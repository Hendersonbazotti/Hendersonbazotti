import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  Phone, Mail, Building2, Users, MapPin, MessageSquare,
  CheckCircle2, Send, Loader2, Shield, Calendar, Clock,
  Video, FileText, Headphones, User, ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import axios from 'axios';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

function QueroContatoPage() {
  const [searchParams] = useSearchParams();
  const utmSource = searchParams.get('utm_source') || '';
  const utmCampaign = searchParams.get('utm_campaign') || '';
  const utmContent = searchParams.get('utm_content') || '';
  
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
    melhor_horario: '',
    mensagem: ''
  });

  const interesses = [
    { value: 'diagnostico', label: 'Diagnóstico da minha empresa' },
    { value: 'adequacao', label: 'Adequação à NR-1 Psicossocial' },
    { value: 'plataforma', label: 'Conhecer a plataforma' },
    { value: 'telemedicina', label: 'Telemedicina' },
    { value: 'parceria', label: 'Ser parceiro (Contabilidade/Representante)' },
    { value: 'demonstracao', label: 'Agendar demonstração' },
    { value: 'outro', label: 'Outro assunto' }
  ];

  const horarios = [
    { value: 'manha', label: 'Manhã (8h - 12h)' },
    { value: 'tarde', label: 'Tarde (13h - 18h)' },
    { value: 'noite', label: 'Noite (18h - 20h)' },
    { value: 'qualquer', label: 'Qualquer horário' }
  ];

  const ufs = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
    'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
    'SP', 'SE', 'TO'
  ];

  const faixasColaboradores = [
    { value: '1-50', label: '1 a 50' },
    { value: '51-200', label: '51 a 200' },
    { value: '201-300', label: '201 a 300' },
    { value: '301-1000', label: '301 a 1000' },
    { value: '1000+', label: 'Mais de 1000' }
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.nome || !formData.email || !formData.whatsapp) {
      toast.error('Preencha os campos obrigatórios');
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
        melhor_horario: formData.melhor_horario,
        mensagem: formData.mensagem,
        origem: utmSource ? `${utmSource}_${utmCampaign}` : 'site_quero_contato',
        utm_source: utmSource,
        utm_campaign: utmCampaign,
        utm_content: utmContent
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

  const benefits = [
    {
      icon: Video,
      title: 'Reunião de 15 minutos',
      description: 'Diagnóstico rápido e personalizado'
    },
    {
      icon: FileText,
      title: 'Análise gratuita',
      description: 'Avaliamos sua situação atual'
    },
    {
      icon: Headphones,
      title: 'Sem compromisso',
      description: 'Tire dúvidas sem pressão'
    }
  ];

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4" data-testid="contato-success">
        <div className="max-w-lg w-full">
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-green-500/20 rounded-full mb-6">
              <CheckCircle2 className="w-10 h-10 text-green-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-3">Recebemos seu contato!</h1>
            <p className="text-slate-400 mb-6">
              Um especialista entrará em contato em até <strong className="text-white">24 horas úteis</strong> pelo WhatsApp ou email informado.
            </p>
            
            <div className="bg-teal-500/10 border border-teal-500/30 rounded-lg p-4 mb-6 text-left">
              <p className="text-teal-400 font-medium mb-2">Enquanto isso, você pode:</p>
              <ul className="text-slate-300 text-sm space-y-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  Baixar nosso Planner de Adequação NR-1
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  Fazer o Diagnóstico Rápido da sua empresa
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  Conhecer nossa metodologia
                </li>
              </ul>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <Link to="/planner-nr1" className="flex-1">
                <Button className="w-full bg-teal-600 hover:bg-teal-700 text-white">
                  Baixar Planner
                </Button>
              </Link>
              <Link to="/diagnostico-rapido" className="flex-1">
                <Button variant="outline" className="w-full border-slate-600 text-slate-300 hover:bg-slate-700">
                  Fazer Diagnóstico
                </Button>
              </Link>
            </div>
            
            <div className="mt-6 pt-6 border-t border-slate-700">
              <Link to="/">
                <Button variant="ghost" className="text-slate-400 hover:text-white">
                  Voltar para o início
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="quero-contato-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 sticky top-0 z-50 bg-slate-900/90 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              Dr. Line
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/planner-nr1" className="text-slate-300 hover:text-white transition-colors text-sm">
                Planner NR-1
              </Link>
              <Link to="/diagnostico-rapido" className="text-slate-300 hover:text-white transition-colors text-sm">
                Diagnóstico
              </Link>
              <Link to="/metodologia" className="text-slate-300 hover:text-white transition-colors text-sm">
                Metodologia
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

      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Left - Info */}
          <div>
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-500/20 rounded-full text-teal-400 text-sm mb-6">
              <Calendar className="w-4 h-4" />
              Agendamento Gratuito
            </div>

            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
              Fale com um<br />
              <span className="text-teal-400">Especialista NR-1</span>
            </h1>
            
            <p className="text-xl text-slate-400 mb-8">
              Tire suas dúvidas sobre a adequação à NR-1 Psicossocial e descubra como podemos ajudar sua empresa.
            </p>

            {/* Benefits */}
            <div className="space-y-4 mb-8">
              {benefits.map((benefit, idx) => (
                <div key={idx} className="flex items-start gap-4 p-4 bg-slate-800/50 rounded-lg border border-slate-700/50">
                  <div className="p-2 bg-teal-500/20 rounded-lg">
                    <benefit.icon className="w-5 h-5 text-teal-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{benefit.title}</h3>
                    <p className="text-slate-400 text-sm">{benefit.description}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Trust badges */}
            <div className="flex items-center gap-6 text-slate-500 text-sm mb-8">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                <span>100% Gratuito</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>15 minutos</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>Sem compromisso</span>
              </div>
            </div>

            {/* What we'll discuss */}
            <div className="p-6 bg-slate-800/30 rounded-xl border border-slate-700/50">
              <h3 className="font-semibold text-white mb-4">O que vamos conversar:</h3>
              <ul className="space-y-3 text-slate-300 text-sm">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 mt-0.5 flex-shrink-0" />
                  <span>Entender o cenário atual da sua empresa</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 mt-0.5 flex-shrink-0" />
                  <span>Identificar gaps na adequação à NR-1</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 mt-0.5 flex-shrink-0" />
                  <span>Mostrar como nossa plataforma pode ajudar</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 mt-0.5 flex-shrink-0" />
                  <span>Responder todas as suas dúvidas</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right - Form */}
          <div className="lg:sticky lg:top-24">
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 md:p-8" data-testid="contato-form-card">
              <h2 className="text-xl font-bold text-white mb-2">Solicitar Contato</h2>
              <p className="text-slate-400 text-sm mb-6">Preencha o formulário e entraremos em contato</p>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Nome */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Nome completo *</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      name="nome"
                      value={formData.nome}
                      onChange={handleChange}
                      required
                      className="w-full pl-10 px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                      placeholder="Seu nome"
                      data-testid="input-nome"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Email corporativo *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full pl-10 px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                      placeholder="email@empresa.com"
                      data-testid="input-email"
                    />
                  </div>
                </div>

                {/* WhatsApp */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">WhatsApp *</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="tel"
                      name="whatsapp"
                      value={formData.whatsapp}
                      onChange={handleChange}
                      required
                      className="w-full pl-10 px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                      placeholder="(11) 99999-9999"
                      data-testid="input-whatsapp"
                    />
                  </div>
                </div>

                {/* Empresa */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Empresa</label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      name="empresa"
                      value={formData.empresa}
                      onChange={handleChange}
                      className="w-full pl-10 px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                      placeholder="Nome da empresa"
                      data-testid="input-empresa"
                    />
                  </div>
                </div>

                {/* Colaboradores e Cidade */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Colaboradores</label>
                    <select
                      name="colaboradores"
                      value={formData.colaboradores}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
                    >
                      <option value="">Selecione...</option>
                      {faixasColaboradores.map(f => (
                        <option key={f.value} value={f.value}>{f.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">UF</label>
                    <select
                      name="uf"
                      value={formData.uf}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
                    >
                      <option value="">UF</option>
                      {ufs.map(uf => (
                        <option key={uf} value={uf}>{uf}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Interesse */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Principal interesse</label>
                  <select
                    name="interesse"
                    value={formData.interesse}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
                    data-testid="select-interesse"
                  >
                    <option value="">Selecione...</option>
                    {interesses.map(i => (
                      <option key={i.value} value={i.value}>{i.label}</option>
                    ))}
                  </select>
                </div>

                {/* Melhor horário */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Melhor horário</label>
                  <select
                    name="melhor_horario"
                    value={formData.melhor_horario}
                    onChange={handleChange}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="">Selecione...</option>
                    {horarios.map(h => (
                      <option key={h.value} value={h.value}>{h.label}</option>
                    ))}
                  </select>
                </div>

                {/* Mensagem */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Mensagem <span className="text-slate-500">(opcional)</span></label>
                  <textarea
                    name="mensagem"
                    value={formData.mensagem}
                    onChange={handleChange}
                    rows="3"
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 resize-none"
                    placeholder="Conte um pouco sobre sua necessidade..."
                    data-testid="input-mensagem"
                  />
                </div>

                {/* Submit */}
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white h-12 text-lg"
                  data-testid="submit-contato-btn"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 mr-2" />
                      Solicitar Contato
                    </>
                  )}
                </Button>

                <p className="text-slate-500 text-xs text-center">
                  Ao enviar, você concorda com nossa{' '}
                  <Link to="/lgpd-seguranca" className="text-teal-400 hover:underline">
                    Política de Privacidade
                  </Link>
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 mt-12">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-500 text-sm">
              © 2026 Dr. Line
            </p>
            <div className="flex items-center gap-6">
              <Link to="/lgpd-seguranca" className="text-slate-400 hover:text-white text-sm">
                LGPD & Segurança
              </Link>
              <Link to="/metodologia" className="text-slate-400 hover:text-white text-sm">
                Metodologia
              </Link>
              <Link to="/planner-nr1" className="text-slate-400 hover:text-white text-sm">
                Planner NR-1
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default QueroContatoPage;

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, TrendingUp, CheckCircle2, ArrowRight, Target,
  Loader2, Briefcase, MapPin, Sparkles, Award, Star,
  Rocket, BarChart3, FileText, Headphones, ChevronDown, ChevronUp,
  DollarSign, Building2, Calendar, Zap
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import axios from 'axios';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

function SejaRepresentantePageB2B() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    whatsapp: '',
    cpf: '',
    cidade_uf: '',
    experiencia: '',
    mensagem: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nome || !formData.email || !formData.whatsapp) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/api/leads/representante`, {
        nome: formData.nome,
        email: formData.email,
        whatsapp: formData.whatsapp,
        cpf: formData.cpf,
        cidade_uf: formData.cidade_uf,
        experiencia: formData.experiencia,
        mensagem: formData.mensagem,
        status: 'pendente',
        origem: 'site_seja_representante'
      });
      setSubmitted(true);
      toast.success('Cadastro enviado com sucesso!');
    } catch (error) {
      console.error('Erro:', error);
      toast.error('Erro ao enviar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const oQueVende = [
    { icon: Briefcase, texto: 'NR-1 SOCIAL Telemedicina Empresarial 24/7' },
    { icon: FileText, texto: 'Módulo de Conformidade NR-1 (riscos psicossociais)' },
    { icon: Zap, texto: 'Plano completo: telemedicina + NR-1 integrados' },
    { icon: Target, texto: 'Opção "Só NR-1" para quem não quer telemedicina' },
  ];

  const passos = [
    { 
      num: 1, 
      titulo: 'Cadastre-se e receba treinamento',
      desc: 'Conheça o produto em detalhes e receba materiais de apoio'
    },
    { 
      num: 2, 
      titulo: 'Prospecte empresas na sua região',
      desc: 'Identifique oportunidades em empresas e parceiros'
    },
    { 
      num: 3, 
      titulo: 'Apresente a solução',
      desc: 'Use nossos materiais prontos para demonstrar o valor'
    },
    { 
      num: 4, 
      titulo: 'Cliente contrata pela plataforma',
      desc: 'Processo simples com seu código de indicação'
    },
    { 
      num: 5, 
      titulo: 'Acompanhe suas vendas',
      desc: 'Portal exclusivo para visualizar sua carteira e resultados'
    },
  ];

  const ondeVender = [
    'Empresas com 10+ colaboradores',
    'Escritórios de contabilidade',
    'Associações comerciais e sindicatos',
    'Consultorias de RH e SST',
    'Redes de franquias',
  ];

  const beneficios = [
    { icon: Rocket, texto: 'Produto de alta demanda (saúde + NR-1)' },
    { icon: Star, texto: 'Materiais prontos para apresentação' },
    { icon: BarChart3, texto: 'Portal para acompanhar suas vendas' },
    { icon: Headphones, texto: 'Suporte e treinamento contínuo' },
    { icon: Calendar, texto: 'Flexibilidade total de horários' },
    { icon: TrendingUp, texto: 'Potencial de crescimento com carteira recorrente' },
  ];

  const requisitos = [
    'Perfil comercial e proativo',
    'Disponibilidade para prospecção ativa',
    'Conhecimento básico do mercado B2B',
    'Boa comunicação verbal e escrita',
    'CNPJ ou MEI (para formalização)',
  ];

  const faqItems = [
    { 
      q: 'Preciso ter experiência em vendas?', 
      a: 'Experiência prévia é um diferencial, mas não é obrigatória. Oferecemos treinamento completo sobre o produto e técnicas de abordagem.' 
    },
    { 
      q: 'Tenho exclusividade de região?', 
      a: 'Trabalhamos com territórios flexíveis. Após aprovação, discutimos a melhor estratégia para sua área de atuação.' 
    },
    { 
      q: 'Quanto tempo leva para começar?', 
      a: 'Após aprovação do cadastro, você recebe o treinamento em até 5 dias úteis e já pode começar a prospectar.' 
    },
  ];

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/30 rounded-2xl p-10">
            <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-blue-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Cadastro Recebido!</h2>
            <p className="text-slate-300 mb-8">
              Vamos analisar seu perfil e entrar em contato em até <span className="text-blue-400 font-medium">48h úteis</span>.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/login">
                <Button variant="outline" className="border-slate-600 text-white hover:bg-slate-800 w-full sm:w-auto">
                  Acessar Portal
                </Button>
              </Link>
              <Link to="/empresas">
                <Button className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto">
                  Voltar ao Início
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900" data-testid="seja-representante-page">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900/30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-500/10 via-transparent to-transparent" />
        
        {/* Decorative elements */}
        <div className="absolute top-32 left-10 w-72 h-72 bg-blue-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 mb-8">
              <Users className="h-4 w-4 text-blue-400" />
              <span className="text-sm text-blue-300 font-medium">Oportunidade Comercial</span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Seja um Representante
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                NR-1 SOCIAL
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-300 mb-6 max-w-3xl mx-auto">
              Venda <span className="text-blue-400 font-medium">Telemedicina Empresarial + Conformidade NR-1</span> para empresas da sua região. Uma solução com alta demanda e recorrência.
            </p>

            <p className="text-base text-slate-400 mb-10 max-w-2xl mx-auto">
              Aproveite a oportunidade de trabalhar com um produto inovador, receber treinamento completo e ter suporte contínuo para desenvolver sua carteira de clientes.
            </p>

            {/* CTA */}
            <div className="flex flex-col items-center gap-3">
              <a href="#formulario">
                <Button size="lg" className="bg-blue-500 hover:bg-blue-600 text-white px-10 py-6 text-lg rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all">
                  Quero ser Representante
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </a>
              <span className="text-sm text-slate-500">Preencha o formulário e receba o Kit do Representante.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="py-6 bg-slate-800/50 border-y border-slate-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap justify-center items-center gap-8 text-slate-400 text-sm">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-500" />
              <span>Treinamento completo</span>
            </div>
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-yellow-500" />
              <span>Materiais prontos</span>
            </div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-purple-500" />
              <span>Portal de acompanhamento</span>
            </div>
            <div className="flex items-center gap-2">
              <Headphones className="h-5 w-5 text-green-500" />
              <span>Suporte dedicado</span>
            </div>
          </div>
        </div>
      </section>

      {/* O que você vende */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              O que você vende
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Soluções de alta demanda que resolvem problemas reais das empresas
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {oQueVende.map((item, i) => (
              <div key={i} className="flex items-start gap-4 bg-slate-800/50 backdrop-blur rounded-xl p-6 border border-slate-700 hover:border-blue-500/50 transition-all">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <item.icon className="h-6 w-6 text-blue-400" />
                </div>
                <span className="text-slate-300 pt-2">{item.texto}</span>
              </div>
            ))}
          </div>

          {/* Preço âncora */}
          <div className="max-w-md mx-auto mt-12">
            <div className="bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-2xl p-6 border border-blue-500/20 text-center">
              <p className="text-slate-400 mb-2">Preço para empresas</p>
              <div className="flex items-baseline justify-center gap-2 mb-2">
                <span className="text-4xl font-bold text-blue-400">R$ 29,90</span>
                <span className="text-slate-400">por colaborador/mês</span>
              </div>
              <p className="text-slate-500 text-sm">Mínimo mensal: R$ 149,50 (até 5 colaboradores)</p>
            </div>
          </div>
        </div>
      </section>

      {/* Como Funciona */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Como funciona
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Um processo simples para você começar a vender rapidamente
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {passos.map((p, index) => (
              <div key={p.num} className={`relative bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700 ${index === 4 ? 'lg:col-start-2' : ''}`}>
                <div className="absolute -top-4 -left-2 w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-blue-500/30">
                  {p.num}
                </div>
                <div className="pt-4">
                  <h3 className="text-lg font-semibold text-white mb-2">{p.titulo}</h3>
                  <p className="text-slate-400 text-sm">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Onde Vender + Benefícios */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 max-w-6xl mx-auto">
            {/* Onde Vender */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <MapPin className="h-6 w-6 text-blue-400" />
                Onde vender
              </h2>
              <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
                <div className="space-y-4">
                  {ondeVender.map((item, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Target className="h-4 w-4 text-blue-400" />
                      </div>
                      <span className="text-slate-300">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Requisitos */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-green-400" />
                Requisitos
              </h2>
              <div className="bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700">
                <div className="space-y-4">
                  {requisitos.map((item, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                        <CheckCircle2 className="h-4 w-4 text-green-400" />
                      </div>
                      <span className="text-slate-300">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefícios */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Benefícios para Representantes
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Tudo o que você precisa para ter sucesso nas vendas
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
            {beneficios.map((b, i) => (
              <div key={i} className="group flex items-start gap-4 bg-slate-800/50 backdrop-blur rounded-xl p-5 border border-slate-700 hover:border-blue-500/50 transition-all">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                  <b.icon className="h-5 w-5 text-blue-400" />
                </div>
                <span className="text-slate-300 text-sm leading-relaxed">{b.texto}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bloco de Confiança */}
      <section className="py-16 bg-gradient-to-br from-blue-600 via-blue-700 to-purple-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Award className="h-8 w-8" />
          </div>
          <h3 className="text-2xl sm:text-3xl font-bold mb-4">
            NR-1 SOCIAL — Telemedicina Empresarial + Conformidade NR-1
          </h3>
          <p className="text-lg text-blue-100 max-w-2xl mx-auto">
            Um produto inovador com alta demanda no mercado. Junte-se à nossa equipe de representantes e ajude empresas a cuidar de seus colaboradores.
          </p>
        </div>
      </section>

      {/* Formulário */}
      <section id="formulario" className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-start max-w-6xl mx-auto">
            {/* Lado esquerdo - Info */}
            <div>
              <h2 className="text-3xl font-bold text-white mb-6">
                Faça parte da nossa equipe
              </h2>
              <p className="text-slate-300 mb-8">
                Preencha o formulário ao lado para receber o <span className="text-blue-400 font-medium">Kit do Representante</span> com treinamento e materiais para começar a vender.
              </p>

              {/* Mini benefícios */}
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-slate-300">Treinamento completo sobre o produto</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-slate-300">Materiais de apresentação profissionais</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-slate-300">Código exclusivo de indicação</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-slate-300">Portal para acompanhar suas vendas</span>
                </div>
              </div>
            </div>

            {/* Lado direito - Formulário */}
            <div>
              <div className="bg-slate-800/80 backdrop-blur rounded-2xl p-8 border border-slate-700">
                <h3 className="text-xl font-bold text-white mb-6">Quero ser Representante</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label className="text-slate-300">Nome Completo *</Label>
                    <Input
                      value={formData.nome}
                      onChange={(e) => setFormData({...formData, nome: e.target.value})}
                      placeholder="Seu nome completo"
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      required
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-300">E-mail *</Label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        placeholder="seu@email.com"
                        className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">WhatsApp *</Label>
                      <Input
                        value={formData.whatsapp}
                        onChange={(e) => setFormData({...formData, whatsapp: e.target.value})}
                        placeholder="(00) 00000-0000"
                        className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-300">CPF ou CNPJ</Label>
                      <Input
                        value={formData.cpf}
                        onChange={(e) => setFormData({...formData, cpf: e.target.value})}
                        placeholder="000.000.000-00"
                        className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">Cidade/UF</Label>
                      <Input
                        value={formData.cidade_uf}
                        onChange={(e) => setFormData({...formData, cidade_uf: e.target.value})}
                        placeholder="Ex: São Paulo/SP"
                        className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-slate-300">Experiência comercial</Label>
                    <Input
                      value={formData.experiencia}
                      onChange={(e) => setFormData({...formData, experiencia: e.target.value})}
                      placeholder="Ex: 5 anos em vendas B2B"
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Por que quer ser representante?</Label>
                    <Textarea
                      value={formData.mensagem}
                      onChange={(e) => setFormData({...formData, mensagem: e.target.value})}
                      placeholder="Conte um pouco sobre você e sua motivação..."
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      rows={3}
                    />
                  </div>
                  <div className="flex flex-col gap-3 pt-4">
                    <Button 
                      type="submit" 
                      className="w-full bg-blue-600 hover:bg-blue-700 py-6 text-lg rounded-xl"
                      disabled={loading}
                    >
                      {loading ? (
                        <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Enviando...</>
                      ) : (
                        <>Quero ser Representante <ArrowRight className="ml-2 h-5 w-5" /></>
                      )}
                    </Button>
                    <Link to="/login" className="w-full">
                      <Button type="button" variant="outline" className="w-full border-slate-600 text-white hover:bg-slate-700">
                        Já sou representante - Acessar portal
                      </Button>
                    </Link>
                  </div>
                </form>
              </div>

              {/* Disclaimer */}
              <p className="text-slate-500 text-xs mt-4 text-center">
                Os resultados dependem do esforço e dedicação de cada representante. 
                Condições completas são informadas após aprovação.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Perguntas Frequentes
            </h2>
          </div>

          <div className="space-y-4">
            {faqItems.map((item, i) => (
              <div key={i} className="border border-slate-700 rounded-xl overflow-hidden">
                <button
                  className="w-full px-6 py-5 text-left flex items-center justify-between bg-slate-800/50 hover:bg-slate-800 transition-colors"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className="font-medium text-white pr-4">{item.q}</span>
                  {openFaq === i ? (
                    <ChevronUp className="h-5 w-5 text-blue-400 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-slate-400 flex-shrink-0" />
                  )}
                </button>
                {openFaq === i && (
                  <div className="px-6 py-5 bg-slate-800 border-t border-slate-700">
                    <p className="text-slate-300 leading-relaxed">{item.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Pronto para começar?
          </h2>
          <p className="text-xl text-slate-300 mb-10">
            Junte-se à equipe de representantes NR-1 SOCIAL e venda uma solução de alta demanda
          </p>
          <a href="#formulario">
            <Button size="lg" className="bg-blue-500 hover:bg-blue-600 px-10 py-6 text-lg rounded-xl shadow-lg shadow-blue-500/25">
              Quero ser Representante
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </a>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default SejaRepresentantePageB2B;

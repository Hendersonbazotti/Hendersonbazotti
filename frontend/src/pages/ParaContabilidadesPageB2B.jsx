import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Handshake, TrendingUp, CheckCircle2, ArrowRight, Users,
  Send, Loader2, Sparkles, Target, Award, BarChart3,
  FileText, Link2, Headphones, Building2, ChevronDown, ChevronUp,
  Rocket, Shield, Heart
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

function ParaContabilidadesPageB2B() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    whatsapp: '',
    empresa: '',
    cnpj: '',
    cidade_uf: '',
    clientes: '',
    mensagem: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nome || !formData.email || !formData.whatsapp || !formData.empresa) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/api/leads/contabilidade-parceira`, {
        nome_responsavel: formData.nome,
        email: formData.email,
        whatsapp: formData.whatsapp,
        nome_escritorio: formData.empresa,
        cnpj: formData.cnpj,
        cidade: formData.cidade_uf,
        qtd_clientes: formData.clientes,
        mensagem: formData.mensagem,
        status: 'pendente',
        origem: 'site_programa_parceiros'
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

  const passos = [
    { 
      num: 1, 
      titulo: 'Preencha o formulário e receba o Kit do Parceiro',
      desc: 'Materiais prontos para apresentar o benefício de forma clara e profissional.'
    },
    { 
      num: 2, 
      titulo: 'Compartilhe seu link exclusivo de indicação',
      desc: 'Você terá um link exclusivo para direcionar empresas interessadas.'
    },
    { 
      num: 3, 
      titulo: 'A empresa ativa diretamente pela plataforma',
      desc: 'Processo simples, rápido e padronizado para facilitar a decisão.'
    },
    { 
      num: 4, 
      titulo: 'Acompanhe suas indicações no Portal do Parceiro',
      desc: 'Visualize status, ativações, histórico e evolução da sua carteira indicada.'
    },
    { 
      num: 5, 
      titulo: 'Suporte e acompanhamento contínuo',
      desc: 'Você conta com orientação e apoio para melhorar conversão e fortalecer seu posicionamento.'
    },
  ];

  const beneficios = [
    { icon: Rocket, texto: 'Diferencial competitivo imediato no seu mercado' },
    { icon: Heart, texto: 'Benefício exclusivo para sua base de clientes (mais valor sem complicação)' },
    { icon: Users, texto: 'Aumento de retenção e fidelização: mais motivos para o cliente permanecer com você' },
    { icon: Sparkles, texto: 'Inovação no mix de serviços: agregue saúde e conformidade ao seu portfólio' },
    { icon: FileText, texto: 'Materiais prontos (textos, apresentações e mensagens) para divulgação' },
    { icon: Link2, texto: 'Link exclusivo de indicação para facilitar o acompanhamento' },
    { icon: BarChart3, texto: 'Portal do Parceiro com visão clara de status e evolução das indicações' },
    { icon: Headphones, texto: 'Suporte dedicado para dúvidas, posicionamento e boas práticas' },
    { icon: Shield, texto: 'Entrega e operação com a NR-1 SOCIAL: você não precisa montar estrutura' },
  ];

  const paraQuem = [
    'Oferecer benefícios exclusivos para sua base de clientes',
    'Criar vantagem competitiva real no mercado',
    'Aumentar retenção e valor percebido',
    'Reforçar autoridade e confiança com um serviço útil e moderno',
    'Expandir o portfólio com uma solução de alta demanda (saúde e NR-1)',
  ];

  const faqItems = [
    { 
      q: 'Preciso ter estrutura ou equipe para operar?', 
      a: 'Não. A NR-1 SOCIAL realiza a operação e entrega do serviço. Você foca apenas na indicação.' 
    },
    { 
      q: 'Posso divulgar para qualquer empresa?', 
      a: 'Sim. O programa é aberto para parceiros que desejam ampliar valor e oferecer um benefício real aos seus clientes.' 
    },
    { 
      q: 'Recebo materiais para apresentar a solução?', 
      a: 'Sim. Após o cadastro, você recebe o Kit do Parceiro com conteúdos prontos para apresentação e divulgação.' 
    },
  ];

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <div className="bg-gradient-to-br from-teal-500/10 to-blue-500/10 border border-teal-500/30 rounded-2xl p-10">
            <div className="w-20 h-20 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-teal-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Cadastro Recebido!</h2>
            <p className="text-slate-300 mb-8">
              Nossa equipe entrará em contato em até 24h úteis com o <span className="text-teal-400 font-medium">Kit do Parceiro</span>.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/login">
                <Button variant="outline" className="border-slate-600 text-white hover:bg-slate-800 w-full sm:w-auto">
                  Acessar Portal
                </Button>
              </Link>
              <Link to="/empresas">
                <Button className="bg-teal-600 hover:bg-teal-700 w-full sm:w-auto">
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
    <div className="min-h-screen bg-slate-900" data-testid="programa-parceiros-page">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900/30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-teal-500/10 via-transparent to-transparent" />
        
        {/* Decorative elements */}
        <div className="absolute top-32 left-10 w-72 h-72 bg-teal-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-500/10 border border-teal-500/20 mb-8">
              <Handshake className="h-4 w-4 text-teal-400" />
              <span className="text-sm text-teal-300 font-medium">Programa de Parceiros</span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Programa de Parceiros
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-blue-400">
                NR-1 SOCIAL
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-300 mb-6 max-w-3xl mx-auto">
              Amplie o valor que você entrega aos seus clientes oferecendo <span className="text-teal-400 font-medium">Telemedicina Empresarial + Conformidade NR-1</span> como um benefício estratégico — com suporte, materiais prontos e acompanhamento centralizado.
            </p>

            <p className="text-base text-slate-400 mb-10 max-w-2xl mx-auto">
              Se você quer diferenciar sua marca, aumentar retenção, fortalecer relacionamento e inovar seu mix de serviços, o Programa de Parceiros foi feito para você. Você indica empresas interessadas e a NR-1 SOCIAL cuida do atendimento, ativação e entrega do serviço.
            </p>

            {/* CTA */}
            <div className="flex flex-col items-center gap-3">
              <a href="#formulario">
                <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-10 py-6 text-lg rounded-xl shadow-lg shadow-teal-500/25 hover:shadow-teal-500/40 transition-all">
                  Quero ser Parceiro
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </a>
              <span className="text-sm text-slate-500">Preencha o formulário e receba o Kit do Parceiro.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="py-6 bg-slate-800/50 border-y border-slate-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap justify-center items-center gap-8 text-slate-400 text-sm">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-teal-500" />
              <span>Kit do Parceiro completo</span>
            </div>
            <div className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-blue-500" />
              <span>Link exclusivo de indicação</span>
            </div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-purple-500" />
              <span>Portal para acompanhamento</span>
            </div>
            <div className="flex items-center gap-2">
              <Headphones className="h-5 w-5 text-green-500" />
              <span>Suporte dedicado</span>
            </div>
          </div>
        </div>
      </section>

      {/* Como Funciona */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Como funciona
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Um processo simples e transparente para você começar a agregar valor
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {passos.map((p, index) => (
              <div key={p.num} className={`relative bg-slate-800/50 backdrop-blur rounded-2xl p-6 border border-slate-700 ${index === 4 ? 'lg:col-start-2' : ''}`}>
                <div className="absolute -top-4 -left-2 w-12 h-12 bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-teal-500/30">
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

      {/* Para quem é o Programa */}
      <section className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Para quem é o Programa
              </h2>
              <p className="text-lg text-slate-400">
                O Programa de Parceiros é ideal para negócios e profissionais que desejam:
              </p>
            </div>

            <div className="bg-gradient-to-br from-slate-800/80 to-teal-900/20 backdrop-blur rounded-2xl p-8 border border-slate-700">
              <div className="grid sm:grid-cols-2 gap-4">
                {paraQuem.map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-teal-500/20 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Target className="h-4 w-4 text-teal-400" />
                    </div>
                    <span className="text-slate-300">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefícios para Parceiros */}
      <section className="py-20 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Benefícios para Parceiros
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Tudo o que você precisa para agregar valor e se destacar no mercado
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
            {beneficios.map((b, i) => (
              <div key={i} className="group flex items-start gap-4 bg-slate-800/50 backdrop-blur rounded-xl p-5 border border-slate-700 hover:border-teal-500/50 transition-all">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-500/20 to-blue-500/20 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                  <b.icon className="h-5 w-5 text-teal-400" />
                </div>
                <span className="text-slate-300 text-sm leading-relaxed">{b.texto}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bloco de Confiança */}
      <section className="py-16 bg-gradient-to-br from-teal-600 via-teal-700 to-blue-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Award className="h-8 w-8" />
          </div>
          <h3 className="text-2xl sm:text-3xl font-bold mb-4">
            NR-1 SOCIAL — Telemedicina Empresarial + Conformidade NR-1
          </h3>
          <p className="text-lg text-teal-100 max-w-2xl mx-auto">
            Uma solução completa para empresas que buscam praticidade, cuidado com colaboradores e alinhamento com exigências atuais.
          </p>
        </div>
      </section>

      {/* Formulário */}
      <section id="formulario" className="py-20 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-start max-w-6xl mx-auto">
            {/* Lado esquerdo - Info */}
            <div>
              <h2 className="text-3xl font-bold text-white mb-6">
                Faça parte do Programa de Parceiros
              </h2>
              <p className="text-slate-300 mb-8">
                Preencha o formulário ao lado para receber o <span className="text-teal-400 font-medium">Kit do Parceiro</span> com todos os materiais necessários para começar a indicar empresas.
              </p>

              {/* Mini benefícios */}
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-slate-300">Materiais prontos para apresentação</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-slate-300">Link exclusivo de indicação</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-slate-300">Acesso ao Portal do Parceiro</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-slate-300">Suporte dedicado e acompanhamento</span>
                </div>
              </div>
            </div>

            {/* Lado direito - Formulário */}
            <div>
              <div className="bg-slate-800/80 backdrop-blur rounded-2xl p-8 border border-slate-700">
                <h3 className="text-xl font-bold text-white mb-6">Quero ser Parceiro</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label className="text-slate-300">Nome do Responsável *</Label>
                    <Input
                      value={formData.nome}
                      onChange={(e) => setFormData({...formData, nome: e.target.value})}
                      placeholder="Seu nome completo"
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Nome da Empresa *</Label>
                    <Input
                      value={formData.empresa}
                      onChange={(e) => setFormData({...formData, empresa: e.target.value})}
                      placeholder="Nome da sua empresa"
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
                      <Label className="text-slate-300">CNPJ</Label>
                      <Input
                        value={formData.cnpj}
                        onChange={(e) => setFormData({...formData, cnpj: e.target.value})}
                        placeholder="00.000.000/0000-00"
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
                    <Label className="text-slate-300">Quantos clientes atende?</Label>
                    <Input
                      value={formData.clientes}
                      onChange={(e) => setFormData({...formData, clientes: e.target.value})}
                      placeholder="Ex: 50"
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Mensagem (opcional)</Label>
                    <Textarea
                      value={formData.mensagem}
                      onChange={(e) => setFormData({...formData, mensagem: e.target.value})}
                      placeholder="Alguma dúvida ou informação adicional?"
                      className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      rows={3}
                    />
                  </div>
                  <div className="flex flex-col gap-3 pt-4">
                    <Button 
                      type="submit" 
                      className="w-full bg-teal-600 hover:bg-teal-700 py-6 text-lg rounded-xl"
                      disabled={loading}
                    >
                      {loading ? (
                        <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Enviando...</>
                      ) : (
                        <>Quero ser Parceiro <ArrowRight className="ml-2 h-5 w-5" /></>
                      )}
                    </Button>
                    <Link to="/login" className="w-full">
                      <Button type="button" variant="outline" className="w-full border-slate-600 text-white hover:bg-slate-700">
                        Já sou parceiro - Acessar portal
                      </Button>
                    </Link>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-slate-900">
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
                    <ChevronUp className="h-5 w-5 text-teal-400 flex-shrink-0" />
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
      <section className="py-20 bg-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Pronto para oferecer um benefício moderno?
          </h2>
          <p className="text-xl text-slate-300 mb-10">
            Aumente o valor percebido do seu negócio com o Programa de Parceiros NR-1 SOCIAL
          </p>
          <a href="#formulario">
            <Button size="lg" className="bg-teal-500 hover:bg-teal-600 px-10 py-6 text-lg rounded-xl shadow-lg shadow-teal-500/25">
              Quero ser Parceiro
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </a>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default ParaContabilidadesPageB2B;

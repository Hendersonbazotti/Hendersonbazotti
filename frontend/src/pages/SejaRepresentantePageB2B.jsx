import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, TrendingUp, CheckCircle2, ArrowRight, Target,
  Building2, DollarSign, Loader2, Briefcase, MapPin
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import axios from 'axios';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

function SejaRepresentantePageB2B() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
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
    'Dr. Line Telemedicina Empresarial 24/7',
    'Módulo de Conformidade NR-1 (riscos psicossociais)',
    'Plano completo: telemedicina + NR-1 integrados',
    'Opção "Só NR-1" para quem não quer telemedicina',
  ];

  const passos = [
    { num: 1, texto: 'Cadastre-se e receba treinamento sobre o produto' },
    { num: 2, texto: 'Prospecte empresas e contabilidades na sua região' },
    { num: 3, texto: 'Apresente a solução usando nossos materiais' },
    { num: 4, texto: 'Cliente contrata pela plataforma com seu código' },
    { num: 5, texto: 'Acompanhe e receba comissões mensais' },
  ];

  const ondeVender = [
    'Empresas com 10+ colaboradores',
    'Escritórios de contabilidade',
    'Associações comerciais e sindicatos',
    'Consultorias de RH e SST',
    'Redes de franquias',
  ];

  const requisitos = [
    'Perfil comercial e proativo',
    'Disponibilidade para prospecção ativa',
    'Conhecimento básico do mercado B2B',
    'Boa comunicação verbal e escrita',
    'CNPJ ou MEI (para emissão de NF)',
  ];

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-8">
            <CheckCircle2 className="w-16 h-16 text-blue-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Cadastro Recebido!</h2>
            <p className="text-slate-300 mb-6">
              Vamos analisar seu perfil e entrar em contato em até 48h úteis.
            </p>
            <Link to="/empresas">
              <Button className="bg-blue-600 hover:bg-blue-700">
                Voltar ao Início
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900" data-testid="seja-representante-page">
      {/* Header simples */}
      <header className="border-b border-slate-800 py-4">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between">
          <Link to="/empresas" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">DL</span>
            </div>
            <span className="text-lg font-bold text-white">Dr. Line</span>
          </Link>
          <Link to="/login">
            <Button variant="ghost" className="text-slate-300 hover:text-white">
              Acesso ao Portal
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="py-16 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 text-blue-400 rounded-full text-sm font-medium mb-6">
              <Users className="h-4 w-4" />
              Oportunidade Comercial
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Programa de Representantes Comerciais
            </h1>
            <p className="text-xl text-slate-300 mb-8">
              Venda Dr. Line Telemedicina Empresarial + Conformidade NR-1 para empresas e contabilidades. 
              Ganhe comissão recorrente sobre toda a sua carteira.
            </p>
          </div>
        </div>
      </section>

      {/* Conteúdo */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Lado esquerdo - Info */}
            <div className="space-y-12">
              {/* O que vende */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">O que você vende</h2>
                <div className="space-y-2">
                  {oQueVende.map((item, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-blue-400 mt-0.5 flex-shrink-0" />
                      <span className="text-slate-300">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Preço âncora */}
              <div className="bg-slate-800 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-3">Preço para empresas</h3>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-3xl font-bold text-blue-400">R$ 29,90</span>
                  <span className="text-slate-400">por colaborador/mês</span>
                </div>
                <p className="text-slate-400 text-sm">
                  Mínimo mensal: R$ 149,50 (até 5 colaboradores)
                </p>
              </div>

              {/* Como trabalha */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">Como funciona</h2>
                <div className="space-y-4">
                  {passos.map((p) => (
                    <div key={p.num} className="flex items-start gap-4">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {p.num}
                      </div>
                      <p className="text-slate-300 pt-1">{p.texto}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Onde vender */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">Onde vender</h2>
                <div className="grid sm:grid-cols-2 gap-2">
                  {ondeVender.map((item, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Target className="h-5 w-5 text-blue-400 mt-0.5 flex-shrink-0" />
                      <span className="text-slate-300 text-sm">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Requisitos */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">Requisitos</h2>
                <div className="space-y-2">
                  {requisitos.map((item, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-400 mt-0.5 flex-shrink-0" />
                      <span className="text-slate-300 text-sm">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Lado direito - Formulário */}
            <div>
              <div className="bg-slate-800 rounded-2xl p-8">
                <h2 className="text-xl font-bold text-white mb-6">Quero ser representante</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label className="text-slate-300">Nome Completo *</Label>
                    <Input
                      value={formData.nome}
                      onChange={(e) => setFormData({...formData, nome: e.target.value})}
                      placeholder="Seu nome completo"
                      className="bg-slate-700 border-slate-600 text-white"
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
                        className="bg-slate-700 border-slate-600 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">WhatsApp *</Label>
                      <Input
                        value={formData.whatsapp}
                        onChange={(e) => setFormData({...formData, whatsapp: e.target.value})}
                        placeholder="(00) 00000-0000"
                        className="bg-slate-700 border-slate-600 text-white"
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
                        className="bg-slate-700 border-slate-600 text-white"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">Cidade/UF</Label>
                      <Input
                        value={formData.cidade_uf}
                        onChange={(e) => setFormData({...formData, cidade_uf: e.target.value})}
                        placeholder="Ex: São Paulo/SP"
                        className="bg-slate-700 border-slate-600 text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-slate-300">Experiência comercial</Label>
                    <Input
                      value={formData.experiencia}
                      onChange={(e) => setFormData({...formData, experiencia: e.target.value})}
                      placeholder="Ex: 5 anos em vendas B2B"
                      className="bg-slate-700 border-slate-600 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Por que quer ser representante?</Label>
                    <Textarea
                      value={formData.mensagem}
                      onChange={(e) => setFormData({...formData, mensagem: e.target.value})}
                      placeholder="Conte um pouco sobre você e sua motivação..."
                      className="bg-slate-700 border-slate-600 text-white"
                      rows={3}
                    />
                  </div>
                  <div className="pt-4">
                    <Button 
                      type="submit" 
                      className="w-full bg-blue-600 hover:bg-blue-700"
                      disabled={loading}
                    >
                      {loading ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...</>
                      ) : (
                        <>Enviar Cadastro <ArrowRight className="ml-2 h-4 w-4" /></>
                      )}
                    </Button>
                  </div>
                </form>
              </div>

              {/* Disclaimer */}
              <p className="text-slate-500 text-xs mt-4 text-center">
                Não garantimos ganhos mínimos. Os resultados dependem do esforço e dedicação de cada representante. 
                Percentuais de comissão são informados após aprovação.
              </p>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default SejaRepresentantePageB2B;

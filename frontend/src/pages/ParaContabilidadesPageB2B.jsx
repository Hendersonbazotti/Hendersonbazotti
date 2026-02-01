import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Briefcase, TrendingUp, CheckCircle2, ArrowRight, Users,
  Building2, DollarSign, Send, Loader2, Phone, Mail
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import axios from 'axios';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

function ParaContabilidadesPageB2B() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    whatsapp: '',
    escritorio: '',
    cnpj: '',
    cidade_uf: '',
    clientes: '',
    mensagem: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nome || !formData.email || !formData.whatsapp || !formData.escritorio) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/api/leads/contabilidade-parceira`, {
        nome_responsavel: formData.nome,
        email: formData.email,
        whatsapp: formData.whatsapp,
        nome_escritorio: formData.escritorio,
        cnpj: formData.cnpj,
        cidade: formData.cidade_uf,
        qtd_clientes: formData.clientes,
        mensagem: formData.mensagem,
        status: 'pendente',
        origem: 'site_para_contabilidades'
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
    { num: 1, texto: 'Preencha o formulário e receba o Kit do Parceiro' },
    { num: 2, texto: 'Indique empresas clientes usando seu link exclusivo' },
    { num: 3, texto: 'A empresa contrata diretamente pela plataforma' },
    { num: 4, texto: 'Você acompanha comissões no portal do parceiro' },
    { num: 5, texto: 'Receba pagamentos mensais via PIX ou transferência' },
  ];

  const beneficios = [
    'Sem mensalidade ou taxa de adesão',
    'Comissão recorrente sobre cada cliente indicado',
    'Material de apoio para prospecção',
    'Link de indicação exclusivo e rastreável',
    'Portal do Parceiro para acompanhar carteira',
    'Suporte dedicado para parceiros',
  ];

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <div className="bg-teal-500/10 border border-teal-500/30 rounded-2xl p-8">
            <CheckCircle2 className="w-16 h-16 text-teal-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Cadastro Recebido!</h2>
            <p className="text-slate-300 mb-6">
              Nossa equipe entrará em contato em até 24h úteis com o Kit do Parceiro.
            </p>
            <div className="flex gap-3 justify-center">
              <Link to="/login">
                <Button variant="outline" className="border-slate-600 text-white">
                  Acessar Portal
                </Button>
              </Link>
              <Link to="/empresas">
                <Button className="bg-teal-600 hover:bg-teal-700">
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
    <div className="min-h-screen bg-slate-900" data-testid="para-contabilidades-page">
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
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/10 text-teal-400 rounded-full text-sm font-medium mb-6">
              <Briefcase className="h-4 w-4" />
              Programa de Parcerias
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6">
              Programa de Parcerias para Contabilidades
            </h1>
            <p className="text-xl text-slate-300 mb-8">
              Seja um canal de indicação para Dr. Line Telemedicina Empresarial + Conformidade NR-1. 
              Indique empresas clientes e receba comissão recorrente.
            </p>
          </div>
        </div>
      </section>

      {/* Conteúdo */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Lado esquerdo - Info */}
            <div>
              {/* O que é */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold text-white mb-4">O que é</h2>
                <p className="text-slate-300">
                  Programa de indicação para escritórios de contabilidade que desejam oferecer 
                  Dr. Line Telemedicina Empresarial + Conformidade NR-1 para seus clientes. 
                  Você indica, nós vendemos e entregamos. Você recebe comissão recorrente.
                </p>
              </div>

              {/* Preço âncora */}
              <div className="bg-slate-800 rounded-xl p-6 mb-12">
                <h3 className="text-lg font-semibold text-white mb-3">Preço para empresas</h3>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-3xl font-bold text-teal-400">R$ 29,90</span>
                  <span className="text-slate-400">por colaborador/mês</span>
                </div>
                <p className="text-slate-400 text-sm">
                  Mínimo mensal: R$ 149,50 (até 5 colaboradores)
                </p>
              </div>

              {/* Como funciona */}
              <div className="mb-12">
                <h2 className="text-2xl font-bold text-white mb-6">Como funciona</h2>
                <div className="space-y-4">
                  {passos.map((p) => (
                    <div key={p.num} className="flex items-start gap-4">
                      <div className="w-8 h-8 bg-teal-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {p.num}
                      </div>
                      <p className="text-slate-300 pt-1">{p.texto}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Benefícios */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">Benefícios para contabilidades</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {beneficios.map((b, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-teal-400 mt-0.5 flex-shrink-0" />
                      <span className="text-slate-300 text-sm">{b}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Lado direito - Formulário */}
            <div>
              <div className="bg-slate-800 rounded-2xl p-8">
                <h2 className="text-xl font-bold text-white mb-6">Quero ser parceiro</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label className="text-slate-300">Nome do Responsável *</Label>
                    <Input
                      value={formData.nome}
                      onChange={(e) => setFormData({...formData, nome: e.target.value})}
                      placeholder="Seu nome completo"
                      className="bg-slate-700 border-slate-600 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Nome do Escritório *</Label>
                    <Input
                      value={formData.escritorio}
                      onChange={(e) => setFormData({...formData, escritorio: e.target.value})}
                      placeholder="Nome do escritório"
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
                      <Label className="text-slate-300">CNPJ</Label>
                      <Input
                        value={formData.cnpj}
                        onChange={(e) => setFormData({...formData, cnpj: e.target.value})}
                        placeholder="00.000.000/0000-00"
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
                    <Label className="text-slate-300">Quantos clientes atende?</Label>
                    <Input
                      value={formData.clientes}
                      onChange={(e) => setFormData({...formData, clientes: e.target.value})}
                      placeholder="Ex: 50"
                      className="bg-slate-700 border-slate-600 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Mensagem (opcional)</Label>
                    <Textarea
                      value={formData.mensagem}
                      onChange={(e) => setFormData({...formData, mensagem: e.target.value})}
                      placeholder="Alguma dúvida ou informação adicional?"
                      className="bg-slate-700 border-slate-600 text-white"
                      rows={3}
                    />
                  </div>
                  <div className="flex flex-col gap-3 pt-4">
                    <Button 
                      type="submit" 
                      className="w-full bg-teal-600 hover:bg-teal-700"
                      disabled={loading}
                    >
                      {loading ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...</>
                      ) : (
                        <>Quero ser parceiro <ArrowRight className="ml-2 h-4 w-4" /></>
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

              {/* Disclaimer */}
              <p className="text-slate-500 text-xs mt-4 text-center">
                Os percentuais de comissão e condições são informados após aprovação do cadastro. 
                Valores e regras podem variar conforme volume e região.
              </p>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default ParaContabilidadesPageB2B;

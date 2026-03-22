import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Shield, FileText, CheckCircle2, ArrowRight, Calendar, Building2,
  User, Mail, Phone, MapPin, Users, Briefcase, MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

function SoNR1Page() {
  const [formData, setFormData] = useState({
    empresa: '',
    cnpj: '',
    nome: '',
    email: '',
    whatsapp: '',
    colaboradores: '',
    cidade_uf: '',
    segmento: '',
    observacoes: ''
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const segmentos = [
    'Indústria',
    'Comércio',
    'Serviços',
    'Construção Civil',
    'Saúde',
    'Educação',
    'Tecnologia',
    'Logística/Transporte',
    'Agronegócio',
    'Outro'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API}/api/leads/empresa`, {
        empresa: formData.empresa,
        responsavel: formData.nome,
        email: formData.email,
        whatsapp: formData.whatsapp,
        cnpj: formData.cnpj,
        cidade: formData.cidade_uf.split('/')[0] || formData.cidade_uf,
        uf: formData.cidade_uf.split('/')[1] || '',
        colaboradores: formData.colaboradores,
        interesse: 'so_nr1',
        mensagem: formData.observacoes,
        origem: 'pagina_so_nr1'
      });
      setSubmitted(true);
      toast.success('Solicitação enviada! Entraremos em contato em breve.');
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao enviar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-900" data-testid="so-nr1-page">
        <PublicNavbar />
        <div className="pt-24 pb-16">
          <div className="max-w-2xl mx-auto px-4 text-center">
            <div className="w-20 h-20 bg-green-500/20 border border-green-500/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="h-10 w-10 text-green-400" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-4">
              Solicitação Recebida!
            </h1>
            <p className="text-lg text-slate-300 mb-8">
              Nossa equipe analisará sua solicitação e entrará em contato em até 24 horas úteis 
              com uma proposta personalizada para conformidade NR-1.
            </p>
            <div className="flex justify-center gap-4">
              <Link to="/demo">
                <Button variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
                  Ver Demonstração
                </Button>
              </Link>
              <Link to="/empresas">
                <Button className="bg-teal-600 hover:bg-teal-700">
                  Voltar para Início
                </Button>
              </Link>
            </div>
          </div>
        </div>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900" data-testid="so-nr1-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="pt-24 pb-12 bg-gradient-to-b from-slate-900 to-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 text-blue-400 rounded-full text-sm font-medium mb-6">
              <Shield className="h-4 w-4" />
              Apenas Conformidade NR-1
            </div>
            <h1 className="text-4xl font-bold text-white mb-4">
              Quero Apenas NR-1
            </h1>
            <p className="text-xl text-slate-300">
              Precisa apenas do módulo de conformidade NR-1 (riscos psicossociais), 
              sem a telemedicina? Solicite uma proposta personalizada.
            </p>
          </div>
        </div>
      </section>

      {/* Conteúdo */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* O que está incluso */}
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">
                O que está incluso no módulo NR-1
              </h2>
              <ul className="space-y-4">
                {[
                  'Campanhas de avaliação psicossocial via link ou QR Code',
                  'Dashboard em tempo real com taxa de resposta',
                  'Ranking de riscos por setor, cargo e turno',
                  'Plano de ação automático com responsáveis e prazos',
                  'Trilha de evidências com registro de todas as ações',
                  'Exportação de dossiê PDF para auditoria',
                  'Regra de privacidade k-anonimato (N mínimo)',
                  'Ciclos: baseline, pulso e pós-ação',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-400 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-300">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 p-6 bg-slate-800/50 border border-slate-700 rounded-xl">
                <h3 className="font-semibold text-white mb-3">
                  Por que solicitar proposta?
                </h3>
                <p className="text-slate-400 text-sm">
                  O preço do módulo NR-1 isolado depende do número de colaboradores e da 
                  frequência de campanhas. Nossa equipe vai analisar sua necessidade e 
                  enviar uma proposta com o melhor custo-benefício.
                </p>
              </div>

              <div className="mt-6 flex gap-4">
                <Link to="/demo">
                  <Button variant="outline" className="border-slate-600 text-white hover:bg-slate-800">
                    Ver Demonstração
                  </Button>
                </Link>
                <Link to="/nr1-saiba-mais">
                  <Button variant="ghost" className="text-slate-400 hover:text-white">
                    Saiba mais sobre NR-1
                  </Button>
                </Link>
              </div>
            </div>

            {/* Formulário */}
            <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
              <h2 className="text-xl font-bold text-white mb-6">
                Solicitar Proposta
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-300">Empresa *</Label>
                    <Input
                      id="empresa"
                      value={formData.empresa}
                      onChange={(e) => setFormData({...formData, empresa: e.target.value})}
                      placeholder="Nome da empresa"
                      className="bg-slate-700 border-slate-600 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">CNPJ</Label>
                    <Input
                      id="cnpj"
                      value={formData.cnpj}
                      onChange={(e) => setFormData({...formData, cnpj: e.target.value})}
                      placeholder="00.000.000/0000-00"
                      className="bg-slate-700 border-slate-600 text-white"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-300">Seu Nome *</Label>
                    <Input
                      id="nome"
                      value={formData.nome}
                      onChange={(e) => setFormData({...formData, nome: e.target.value})}
                      placeholder="Nome completo"
                      className="bg-slate-700 border-slate-600 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">E-mail *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      placeholder="seu@email.com"
                      className="bg-slate-700 border-slate-600 text-white"
                      required
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-300">WhatsApp *</Label>
                    <Input
                      id="whatsapp"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({...formData, whatsapp: e.target.value})}
                      placeholder="(00) 00000-0000"
                      className="bg-slate-700 border-slate-600 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Nº Colaboradores *</Label>
                    <Input
                      id="colaboradores"
                      type="number"
                      value={formData.colaboradores}
                      onChange={(e) => setFormData({...formData, colaboradores: e.target.value})}
                      placeholder="Ex: 50"
                      className="bg-slate-700 border-slate-600 text-white"
                      required
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-300">Cidade/UF *</Label>
                    <Input
                      id="cidade_uf"
                      value={formData.cidade_uf}
                      onChange={(e) => setFormData({...formData, cidade_uf: e.target.value})}
                      placeholder="Ex: São Paulo/SP"
                      className="bg-slate-700 border-slate-600 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300">Segmento</Label>
                    <Select
                      value={formData.segmento}
                      onValueChange={(value) => setFormData({...formData, segmento: value})}
                    >
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {segmentos.map((seg) => (
                          <SelectItem key={seg} value={seg}>{seg}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label className="text-slate-300">Observações</Label>
                  <Textarea
                    id="observacoes"
                    value={formData.observacoes}
                    onChange={(e) => setFormData({...formData, observacoes: e.target.value})}
                    placeholder="Descreva sua necessidade, dúvidas ou informações adicionais..."
                    className="bg-slate-700 border-slate-600 text-white"
                    rows={3}
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <Button 
                    type="submit" 
                    className="flex-1 bg-teal-600 hover:bg-teal-700"
                    disabled={loading}
                  >
                    {loading ? 'Enviando...' : 'Receber Proposta'}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                  <Link to="/quero-contato" className="flex-1">
                    <Button type="button" variant="outline" className="w-full border-slate-600 text-white hover:bg-slate-800">
                      <Calendar className="mr-2 h-4 w-4" />
                      Agendar Demonstração
                    </Button>
                  </Link>
                </div>

                <p className="text-xs text-slate-500 text-center pt-2">
                  Ao enviar, você concorda com nossa política de privacidade.
                </p>
              </form>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default SoNR1Page;

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  FileText, Download, CheckCircle2, Calendar, ClipboardCheck,
  Target, Shield, ChevronRight, Building2, Users, ArrowRight,
  Loader2, CheckCircle, AlertCircle, Phone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

function PlannerNR1Page() {
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    whatsapp: '',
    perfil: '',
    empresa: '',
    cidade: '',
    uf: '',
    aceite_lgpd: false
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    if (!formData.nome || !formData.email || !formData.whatsapp || !formData.perfil) {
      setError('Por favor, preencha todos os campos obrigatórios.');
      setLoading(false);
      return;
    }

    if (!formData.aceite_lgpd) {
      setError('Você precisa aceitar os termos de comunicação para baixar o Planner.');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post(`${API}/api/leads/planner`, formData);
      setSuccess(true);
      setDownloadUrl(response.data.download_url);
      
      // Auto-download after 1 second
      setTimeout(() => {
        window.open(response.data.download_url, '_blank');
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Erro ao enviar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const benefits = [
    {
      icon: Calendar,
      title: 'Cronograma completo',
      description: 'Passo a passo até maio/2026 com marcos importantes'
    },
    {
      icon: ClipboardCheck,
      title: 'Checklists de evidências',
      description: 'O que o auditor vai exigir no PGR'
    },
    {
      icon: Target,
      title: 'Modelo de plano de ação',
      description: 'Template pronto para implementar'
    }
  ];

  const estados = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
    'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
    'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
  ];

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4" data-testid="planner-success">
        <Card className="bg-slate-800/50 border-slate-700 max-w-lg w-full">
          <CardContent className="pt-8 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-green-500/20 rounded-full mb-6">
              <CheckCircle className="w-10 h-10 text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Pronto, {formData.nome.split(' ')[0]}!</h2>
            <p className="text-slate-400 mb-6">
              Enviamos o Planner para <span className="text-teal-400">{formData.email}</span>.<br />
              O download vai começar automaticamente.
            </p>
            
            <Button
              onClick={() => window.open(downloadUrl, '_blank')}
              className="bg-teal-600 hover:bg-teal-700 text-white mb-4 w-full"
              data-testid="download-planner-btn"
            >
              <Download className="w-4 h-4 mr-2" />
              Baixar Planner Agora
            </Button>
            
            <div className="p-4 bg-slate-700/30 rounded-lg text-left">
              <p className="text-slate-400 text-sm mb-2">
                <strong className="text-white">Próximos passos:</strong>
              </p>
              <ul className="text-slate-400 text-sm space-y-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  Confira o cronograma no PDF
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  Veja os checklists de preparação
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  Quer acelerar? Fale conosco
                </li>
              </ul>
            </div>
            
            <div className="mt-6 pt-6 border-t border-slate-700">
              <Link to="/quero-contato?utm_source=planner&utm_campaign=download_success">
                <Button variant="outline" className="border-teal-500 text-teal-400 hover:bg-teal-500/10 w-full">
                  Falar com Especialista
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="planner-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/90 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              Dr. Line
            </Link>
            <div className="flex items-center gap-4">
              <Link to="/login">
                <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                  Entrar
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Left Column - Benefits */}
          <div>
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-teal-500/20 rounded-full text-teal-400 text-sm mb-6">
              <FileText className="w-4 h-4" />
              Download Gratuito
            </div>

            {/* Headline */}
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
              Planner de Adequação à<br />
              <span className="text-teal-400">NR-1 Psicossocial</span> (2026)
            </h1>
            
            <p className="text-xl text-slate-400 mb-8">
              Um passo a passo visual para sua empresa sair do zero até o relatório de evidências.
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
            <div className="flex items-center gap-6 text-slate-500 text-sm">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                <span>100% Gratuito</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>+500 empresas</span>
              </div>
            </div>

            {/* Preview image placeholder */}
            <div className="mt-8 p-6 bg-slate-800/30 rounded-xl border border-slate-700/50">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-20 bg-gradient-to-br from-teal-500/30 to-teal-600/30 rounded-lg flex items-center justify-center">
                  <FileText className="w-8 h-8 text-teal-400" />
                </div>
                <div>
                  <p className="font-semibold text-white">planner-nr1-2026.pdf</p>
                  <p className="text-slate-500 text-sm">6 páginas • ~2 MB</p>
                </div>
              </div>
              <div className="text-slate-500 text-sm">
                <p className="mb-2"><strong className="text-slate-300">Conteúdo:</strong></p>
                <ul className="space-y-1">
                  <li>✓ Cronograma até maio/2026</li>
                  <li>✓ Checklist de diagnóstico</li>
                  <li>✓ Guia de aplicação da campanha</li>
                  <li>✓ Como ler o dashboard de riscos</li>
                  <li>✓ Modelo de plano de ação</li>
                  <li>✓ Lista de evidências para auditoria</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Right Column - Form */}
          <div className="lg:sticky lg:top-24">
            <Card className="bg-slate-800/50 border-slate-700" data-testid="planner-form-card">
              <CardHeader>
                <CardTitle className="text-white text-xl">Baixar Planner Grátis</CardTitle>
                <CardDescription className="text-slate-400">
                  Preencha para receber o PDF no seu email
                </CardDescription>
              </CardHeader>
              <CardContent>
                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg mb-4 text-red-400 text-sm" data-testid="form-error">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Nome */}
                  <div>
                    <Label className="text-slate-300">Nome completo *</Label>
                    <Input
                      name="nome"
                      value={formData.nome}
                      onChange={handleChange}
                      placeholder="Seu nome"
                      className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
                      required
                      data-testid="input-nome"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <Label className="text-slate-300">Email corporativo *</Label>
                    <Input
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="email@empresa.com"
                      className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
                      required
                      data-testid="input-email"
                    />
                  </div>

                  {/* WhatsApp */}
                  <div>
                    <Label className="text-slate-300">WhatsApp *</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        name="whatsapp"
                        value={formData.whatsapp}
                        onChange={handleChange}
                        placeholder="(11) 99999-9999"
                        className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500 pl-10"
                        required
                        data-testid="input-whatsapp"
                      />
                    </div>
                  </div>

                  {/* Perfil */}
                  <div>
                    <Label className="text-slate-300">Qual seu perfil? *</Label>
                    <Select
                      value={formData.perfil}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, perfil: value }))}
                    >
                      <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white" data-testid="select-perfil">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-700">
                        <SelectItem value="empresa" className="text-white hover:bg-slate-700">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4" />
                            Empresa (RH/SST)
                          </div>
                        </SelectItem>
                        <SelectItem value="contabilidade" className="text-white hover:bg-slate-700">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4" />
                            Contabilidade
                          </div>
                        </SelectItem>
                        <SelectItem value="representante" className="text-white hover:bg-slate-700">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4" />
                            Representante
                          </div>
                        </SelectItem>
                        <SelectItem value="outro" className="text-white hover:bg-slate-700">
                          Outro
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Empresa (opcional) */}
                  <div>
                    <Label className="text-slate-300">Empresa <span className="text-slate-500">(opcional)</span></Label>
                    <Input
                      name="empresa"
                      value={formData.empresa}
                      onChange={handleChange}
                      placeholder="Nome da empresa"
                      className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
                      data-testid="input-empresa"
                    />
                  </div>

                  {/* Cidade/UF (opcional) */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <Label className="text-slate-300">Cidade <span className="text-slate-500">(opcional)</span></Label>
                      <Input
                        name="cidade"
                        value={formData.cidade}
                        onChange={handleChange}
                        placeholder="Sua cidade"
                        className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">UF</Label>
                      <Select
                        value={formData.uf}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, uf: value }))}
                      >
                        <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                          <SelectValue placeholder="UF" />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-slate-700 max-h-48">
                          {estados.map(uf => (
                            <SelectItem key={uf} value={uf} className="text-white hover:bg-slate-700">
                              {uf}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* LGPD Checkbox */}
                  <div className="flex items-start gap-3 p-3 bg-slate-700/30 rounded-lg">
                    <Checkbox
                      id="aceite_lgpd"
                      checked={formData.aceite_lgpd}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, aceite_lgpd: checked }))}
                      className="mt-0.5 border-slate-500 data-[state=checked]:bg-teal-500 data-[state=checked]:border-teal-500"
                      data-testid="checkbox-lgpd"
                    />
                    <Label htmlFor="aceite_lgpd" className="text-slate-400 text-sm leading-relaxed cursor-pointer">
                      Autorizo o contato por email e WhatsApp e concordo em receber conteúdos sobre NR-1 e adequação psicossocial. *
                    </Label>
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white h-12 text-lg"
                    data-testid="submit-planner-btn"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <Download className="w-5 h-5 mr-2" />
                        Quero o Planner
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
              </CardContent>
            </Card>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="mt-20">
          <h2 className="text-2xl font-bold text-white text-center mb-8">Perguntas Frequentes</h2>
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <Card className="bg-slate-800/30 border-slate-700/50">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-white mb-2">O que é a NR-1 Psicossocial?</h3>
                <p className="text-slate-400 text-sm">
                  A atualização da NR-1 inclui riscos psicossociais no PGR. Empresas devem avaliar e documentar fatores como estresse, assédio e carga de trabalho até maio/2026.
                </p>
              </CardContent>
            </Card>
            <Card className="bg-slate-800/30 border-slate-700/50">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-white mb-2">O Planner é realmente gratuito?</h3>
                <p className="text-slate-400 text-sm">
                  Sim, 100% gratuito. É nossa contribuição para ajudar empresas a entenderem o que precisam fazer para se adequar.
                </p>
              </CardContent>
            </Card>
            <Card className="bg-slate-800/30 border-slate-700/50">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-white mb-2">Qual o prazo para adequação?</h3>
                <p className="text-slate-400 text-sm">
                  A fiscalização começa em maio/2026. Recomendamos iniciar o processo até janeiro para ter tempo de aplicar avaliações e implementar ações.
                </p>
              </CardContent>
            </Card>
            <Card className="bg-slate-800/30 border-slate-700/50">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-white mb-2">Vou receber outros emails?</h3>
                <p className="text-slate-400 text-sm">
                  Se você marcar o aceite, enviaremos uma sequência curta de emails educativos sobre como implementar a NR-1. Pode cancelar a qualquer momento.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 mt-20">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-500 text-sm">
              © 2026 Dr. Line. Todos os direitos reservados.
            </p>
            <div className="flex items-center gap-6">
              <Link to="/lgpd-seguranca" className="text-slate-400 hover:text-white text-sm">
                LGPD & Segurança
              </Link>
              <Link to="/metodologia" className="text-slate-400 hover:text-white text-sm">
                Metodologia
              </Link>
              <Link to="/quero-contato" className="text-slate-400 hover:text-white text-sm">
                Contato
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default PlannerNR1Page;

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  Users, User, Mail, Phone, MapPin, FileText, Eye, EyeOff, Loader2, 
  CheckCircle, DollarSign, ArrowLeft, TrendingUp, Gift
} from 'lucide-react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

const ESTADOS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
  'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
  'SP', 'SE', 'TO'
];

const COMO_CONHECEU_OPTIONS = [
  'Indicação de amigo/conhecido',
  'Redes sociais',
  'Google',
  'LinkedIn',
  'Evento/feira',
  'Outro'
];

function CadastroRepresentantePage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const [formData, setFormData] = useState({
    nome: '',
    cpf: '',
    email: '',
    telefone: '',
    cidade: '',
    estado: '',
    experiencia_vendas: '',
    como_conheceu: '',
    senha: '',
    confirmarSenha: ''
  });

  const formatCPF = (value) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})/, '$1-$2')
      .substring(0, 14);
  };

  const formatPhone = (value) => {
    return value
      .replace(/\D/g, '')
      .replace(/^(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2')
      .substring(0, 15);
  };

  const handleChange = (field, value) => {
    if (field === 'cpf') {
      value = formatCPF(value);
    } else if (field === 'telefone') {
      value = formatPhone(value);
    }
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateStep1 = () => {
    if (!formData.nome || !formData.cpf || !formData.email || !formData.telefone) {
      toast.error('Preencha todos os campos obrigatórios');
      return false;
    }
    if (formData.cpf.length < 14) {
      toast.error('CPF inválido');
      return false;
    }
    if (!formData.email.includes('@')) {
      toast.error('Email inválido');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.cidade || !formData.estado) {
      toast.error('Preencha cidade e estado');
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!formData.senha || formData.senha.length < 6) {
      toast.error('Senha deve ter no mínimo 6 caracteres');
      return false;
    }
    if (!/[A-Z]/.test(formData.senha)) {
      toast.error('Senha deve ter pelo menos uma letra maiúscula');
      return false;
    }
    if (!/[a-z]/.test(formData.senha)) {
      toast.error('Senha deve ter pelo menos uma letra minúscula');
      return false;
    }
    if (!/[0-9]/.test(formData.senha)) {
      toast.error('Senha deve ter pelo menos um número');
      return false;
    }
    if (formData.senha !== formData.confirmarSenha) {
      toast.error('As senhas não coincidem');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateStep3()) return;
    
    setLoading(true);
    try {
      const payload = {
        nome: formData.nome,
        cpf: formData.cpf.replace(/\D/g, ''),
        email: formData.email,
        telefone: formData.telefone,
        cidade: formData.cidade,
        estado: formData.estado,
        experiencia_vendas: formData.experiencia_vendas || null,
        como_conheceu: formData.como_conheceu || null,
        senha: formData.senha
      };
      
      await axios.post(`${API}/api/representantes/public/cadastro`, payload);
      setSuccess(true);
    } catch (error) {
      console.error('Erro no cadastro:', error);
      toast.error(error.response?.data?.detail || 'Erro ao realizar cadastro. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-slate-900">
        <PublicNavbar />
        <div className="max-w-2xl mx-auto px-4 py-20">
          <Card className="bg-slate-800 border-slate-700 text-center">
            <CardContent className="pt-12 pb-12">
              <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="h-10 w-10 text-green-400" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-4">
                Cadastro Realizado com Sucesso!
              </h1>
              <p className="text-slate-400 mb-8 max-w-md mx-auto">
                Seu cadastro foi enviado para análise. Em até 48 horas você receberá um email 
                com a confirmação da aprovação e instruções de acesso ao seu painel de representante.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={() => navigate('/')} variant="outline" className="border-slate-600">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar ao Início
                </Button>
                <Button onClick={() => navigate('/login')} className="bg-indigo-600 hover:bg-indigo-700">
                  Ir para Login
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900" data-testid="cadastro-representante-page">
      <PublicNavbar />
      
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-indigo-500/20 text-indigo-400 px-4 py-2 rounded-full text-sm mb-4">
            <Users className="h-4 w-4" />
            Programa de Representantes
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Seja um Representante NR-1 SOCIAL
          </h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Ganhe comissões recrutando empresas para nosso programa de parceiros
            e vendendo diretamente para empresas clientes.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Formulário */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <User className="h-5 w-5 text-indigo-400" />
                Formulário de Cadastro
              </CardTitle>
              <CardDescription>
                Passo {step} de 3 - {step === 1 ? 'Dados Pessoais' : step === 2 ? 'Localização' : 'Criar Senha'}
              </CardDescription>
              {/* Progress */}
              <div className="flex gap-2 mt-4">
                {[1, 2, 3].map(s => (
                  <div 
                    key={s}
                    className={`h-2 flex-1 rounded-full ${s <= step ? 'bg-indigo-500' : 'bg-slate-700'}`}
                  />
                ))}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {step === 1 && (
                <>
                  <div>
                    <Label className="text-slate-200">Nome Completo *</Label>
                    <Input
                      value={formData.nome}
                      onChange={(e) => handleChange('nome', e.target.value)}
                      placeholder="Seu nome completo"
                      className="bg-slate-900 border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-200">CPF *</Label>
                    <Input
                      value={formData.cpf}
                      onChange={(e) => handleChange('cpf', e.target.value)}
                      placeholder="000.000.000-00"
                      className="bg-slate-900 border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-200">Email *</Label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder="seu@email.com"
                      className="bg-slate-900 border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-200">WhatsApp/Celular *</Label>
                    <Input
                      value={formData.telefone}
                      onChange={(e) => handleChange('telefone', e.target.value)}
                      placeholder="(00) 00000-0000"
                      className="bg-slate-900 border-slate-700 text-white"
                    />
                  </div>
                  <Button 
                    onClick={() => validateStep1() && setStep(2)}
                    className="w-full bg-indigo-600 hover:bg-indigo-700"
                  >
                    Continuar
                  </Button>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-200">Cidade *</Label>
                      <Input
                        value={formData.cidade}
                        onChange={(e) => handleChange('cidade', e.target.value)}
                        placeholder="Sua cidade"
                        className="bg-slate-900 border-slate-700 text-white"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-200">Estado *</Label>
                      <Select value={formData.estado} onValueChange={(v) => handleChange('estado', v)}>
                        <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                          <SelectValue placeholder="UF" />
                        </SelectTrigger>
                        <SelectContent>
                          {ESTADOS_BRASIL.map(uf => (
                            <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label className="text-slate-200">Experiência em Vendas (opcional)</Label>
                    <Textarea
                      value={formData.experiencia_vendas}
                      onChange={(e) => handleChange('experiencia_vendas', e.target.value)}
                      placeholder="Conte um pouco sobre sua experiência com vendas..."
                      className="bg-slate-900 border-slate-700 text-white"
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label className="text-slate-200">Como conheceu a NR-1 SOCIAL?</Label>
                    <Select value={formData.como_conheceu} onValueChange={(v) => handleChange('como_conheceu', v)}>
                      <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {COMO_CONHECEU_OPTIONS.map(opt => (
                          <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-4">
                    <Button 
                      onClick={() => setStep(1)}
                      variant="outline"
                      className="flex-1 border-slate-600"
                    >
                      Voltar
                    </Button>
                    <Button 
                      onClick={() => validateStep2() && setStep(3)}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                    >
                      Continuar
                    </Button>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div>
                    <Label className="text-slate-200">Criar Senha *</Label>
                    <div className="relative">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        value={formData.senha}
                        onChange={(e) => handleChange('senha', e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="bg-slate-900 border-slate-700 text-white pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      Deve conter: 1 maiúscula, 1 minúscula e 1 número
                    </p>
                  </div>
                  <div>
                    <Label className="text-slate-200">Confirmar Senha *</Label>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.confirmarSenha}
                      onChange={(e) => handleChange('confirmarSenha', e.target.value)}
                      placeholder="Digite a senha novamente"
                      className="bg-slate-900 border-slate-700 text-white"
                    />
                  </div>
                  <div className="flex gap-4">
                    <Button 
                      onClick={() => setStep(2)}
                      variant="outline"
                      className="flex-1 border-slate-600"
                    >
                      Voltar
                    </Button>
                    <Button 
                      onClick={handleSubmit}
                      disabled={loading}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Enviando...
                        </>
                      ) : (
                        'Finalizar Cadastro'
                      )}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Benefícios */}
          <div className="space-y-6">
            <Card className="bg-gradient-to-br from-indigo-900/50 to-purple-900/30 border-indigo-500/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-yellow-400" />
                  Modelo de Comissões
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="bg-teal-500/20 p-2 rounded-lg">
                      <Users className="h-5 w-5 text-teal-400" />
                    </div>
                    <div>
                      <p className="font-semibold text-white">Indicação de Parceiros</p>
                      <p className="text-sm text-slate-400">Recrute empresas para serem parceiras</p>
                    </div>
                  </div>
                  <ul className="text-sm text-slate-300 space-y-1 ml-12">
                    <li className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-teal-400" />
                      <span><strong className="text-teal-400">15%</strong> sobre a carteira do parceiro</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Gift className="h-4 w-4 text-yellow-400" />
                      <span><strong className="text-yellow-400">R$200</strong> por empresa ativada</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="bg-green-500/20 p-2 rounded-lg">
                      <DollarSign className="h-5 w-5 text-green-400" />
                    </div>
                    <div>
                      <p className="font-semibold text-white">Venda Direta</p>
                      <p className="text-sm text-slate-400">Venda direto ao cliente final</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-300 ml-12">
                    <strong className="text-green-400">25%</strong> de comissão recorrente sobre 
                    R$29,90 por funcionário/mês
                  </p>
                </div>

                <div className="bg-yellow-500/10 border border-yellow-500/30 p-4 rounded-lg">
                  <p className="text-yellow-300 text-sm">
                    <strong>Pagamento:</strong> Suas comissões são creditadas via PIX todo dia 10!
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-lg">Por que ser um Representante?</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 text-slate-300">
                  <li className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 mt-0.5" />
                    <span>Trabalhe de forma autônoma e flexível</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 mt-0.5" />
                    <span>Comissões recorrentes enquanto os clientes estiverem ativos</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 mt-0.5" />
                    <span>Material de marketing e treinamento gratuito</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 mt-0.5" />
                    <span>Dashboard completo para acompanhar seus resultados</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-400 mt-0.5" />
                    <span>Produto com alta demanda (NR-1 obrigatória até maio/2026)</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <p className="text-center text-sm text-slate-500">
              Já é representante?{' '}
              <Link to="/login" className="text-indigo-400 hover:text-indigo-300">
                Fazer login
              </Link>
            </p>
          </div>
        </div>
      </div>

      <PublicFooter />
    </div>
  );
}

export default CadastroRepresentantePage;

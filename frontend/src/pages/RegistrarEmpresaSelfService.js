import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Building2, Users, CreditCard, Loader2, ArrowRight, 
  FileText, Calculator, Shield, Clock, Phone, CheckCircle2,
  Eye, EyeOff, MessageCircle, Download, Printer, AlertTriangle, BookOpen, Play, Gift
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import axios from 'axios';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

// Constantes de preço
const PRICE_PER_EMPLOYEE = 29.90;
const MINIMUM_EMPLOYEES = 20;
const MAXIMUM_EMPLOYEES = 500;
const ACTIVATION_FEE = 297.00;
const TRIAL_DAYS = 15;
const WHATSAPP_SPECIALIST = '5549999142474';

// Limites do Piloto (Trial)
const TRIAL_LIMITS = {
  funcionarios: 20,
  campanhas: 1,
  reavaliacoes: 1,
  pulsos: 1
};

// NR-1 SOCIAL Company Data
const DR_LINE = {
  razao_social: 'NR-1 SOCIAL TELEMEDICINA LTDA',
  cnpj: '63.836.511/0001-68',
  endereco: 'Rua Pedro Américo, 640, APT 237, Bloco B',
  bairro: 'Capão Raso',
  cidade: 'Curitiba',
  uf: 'PR',
  cep: '81110-010',
  representantes: ['Henderson Bazotti', 'Evandro Rogerio Roman']
};

// Utility: Format CNPJ
const formatCNPJ = (value) => {
  const numbers = value.replace(/\D/g, '').slice(0, 14);
  return numbers
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
};

// Utility: Format phone
const formatPhone = (value) => {
  const numbers = value.replace(/\D/g, '').slice(0, 11);
  if (numbers.length <= 10) {
    return numbers.replace(/(\d{2})(\d{4})(\d)/, '($1) $2-$3');
  }
  return numbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
};

// Validate password: 1 uppercase, 1 lowercase, 4 numbers
const validatePassword = (password) => {
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const numbers = password.match(/\d/g);
  const hasEnoughNumbers = numbers && numbers.length >= 4;
  return hasUppercase && hasLowercase && hasEnoughNumbers;
};

function RegistrarEmpresaSelfService() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const contractRef = useRef(null);
  const [step, setStep] = useState(1); // 1: cadastro, 2: contrato, 3: documento final
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [contractAccepted, setContractAccepted] = useState(false);
  const [registrationData, setRegistrationData] = useState(null);
  
  // Suporte a parceiro
  const parceiro_ref = searchParams.get('ref') || searchParams.get('parceiro') || '';
  const [parceiroInfo, setParceiroInfo] = useState(null);
  
  // Buscar informações do parceiro
  useEffect(() => {
    const fetchParceiroInfo = async () => {
      if (parceiro_ref) {
        try {
          const response = await axios.get(`${API}/api/origem-info`, {
            params: { parceiro_ref }
          });
          if (response.data.parceiro) {
            setParceiroInfo(response.data.parceiro);
          }
        } catch (error) {
          console.error('Error fetching parceiro info:', error);
        }
      }
    };
    fetchParceiroInfo();
  }, [parceiro_ref]);
  
  const [formData, setFormData] = useState({
    cnpj: '',
    razao_social: '',
    nome_fantasia: '',
    email: '',
    whatsapp: '',
    cidade: '',
    uf: '',
    responsavel_nome: '',
    responsavel_cargo: '',
    responsavel_cpf: '',
    num_colaboradores: MINIMUM_EMPLOYEES,
    senha: '',
    confirmar_senha: ''
  });

  const [errors, setErrors] = useState({});

  // Calculate values
  const numColaboradores = formData.num_colaboradores;
  const monthlyValue = numColaboradores * PRICE_PER_EMPLOYEE;
  const annualValue = monthlyValue * 12;
  const minimumMonthly = MINIMUM_EMPLOYEES * PRICE_PER_EMPLOYEE; // R$ 598,00

  const handleChange = (e) => {
    const { name, value } = e.target;
    let formattedValue = value;
    
    if (name === 'cnpj') {
      formattedValue = formatCNPJ(value);
    } else if (name === 'whatsapp') {
      formattedValue = formatPhone(value);
    } else if (name === 'uf') {
      formattedValue = value.toUpperCase().slice(0, 2);
    } else if (name === 'responsavel_cpf') {
      // Format CPF
      const numbers = value.replace(/\D/g, '').slice(0, 11);
      formattedValue = numbers
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})/, '$1-$2');
    }

    setFormData(prev => ({ ...prev, [name]: formattedValue }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    // CNPJ - only format validation
    if (!formData.cnpj || formData.cnpj.replace(/\D/g, '').length !== 14) {
      newErrors.cnpj = 'CNPJ deve ter 14 dígitos';
    }
    
    if (!formData.razao_social.trim()) {
      newErrors.razao_social = 'Razão social obrigatória';
    }
    
    if (!formData.email || !formData.email.includes('@')) {
      newErrors.email = 'Email válido obrigatório';
    }
    
    if (!formData.whatsapp || formData.whatsapp.replace(/\D/g, '').length < 10) {
      newErrors.whatsapp = 'WhatsApp obrigatório';
    }
    
    if (!formData.cidade.trim()) {
      newErrors.cidade = 'Cidade obrigatória';
    }
    
    if (!formData.uf || formData.uf.length !== 2) {
      newErrors.uf = 'UF obrigatório';
    }
    
    if (!formData.responsavel_nome.trim()) {
      newErrors.responsavel_nome = 'Nome do responsável obrigatório';
    }
    
    if (!formData.responsavel_cpf || formData.responsavel_cpf.replace(/\D/g, '').length !== 11) {
      newErrors.responsavel_cpf = 'CPF do responsável obrigatório';
    }
    
    // Password validation
    if (!formData.senha) {
      newErrors.senha = 'Senha obrigatória';
    } else if (!validatePassword(formData.senha)) {
      newErrors.senha = 'Senha deve ter 1 maiúscula, 1 minúscula e 4 números';
    }
    
    if (formData.senha !== formData.confirmar_senha) {
      newErrors.confirmar_senha = 'Senhas não conferem';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmitForm = () => {
    if (validateForm()) {
      setStep(2); // Go to contract
    }
  };

  const handleAcceptContract = async () => {
    if (!contractAccepted) {
      toast.error('Você precisa aceitar o contrato para continuar');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/api/self-registration/create-with-contract`, {
        cnpj: formData.cnpj.replace(/\D/g, ''),
        razao_social: formData.razao_social,
        nome_fantasia: formData.nome_fantasia,
        email: formData.email.toLowerCase(),
        telefone: formData.whatsapp,
        cidade: formData.cidade,
        estado: formData.uf,
        responsavel_nome: formData.responsavel_nome,
        responsavel_email: formData.email.toLowerCase(),
        responsavel_telefone: formData.whatsapp,
        responsavel_cargo: formData.responsavel_cargo,
        employees_count: String(numColaboradores),
        plano: numColaboradores <= 30 ? 'Start' : numColaboradores <= 150 ? 'Pro' : numColaboradores <= 500 ? 'Premium' : 'Enterprise',
        valor_mensal: monthlyValue,
        valor_setup: ACTIVATION_FEE,
        aceite_contrato: true,
        aceite_lgpd: true,
        senha: formData.senha,
        // Rastreio de parceiro
        parceiro_ref: parceiro_ref || null,
        parceiro_id: parceiroInfo?.id || null
      });

      setRegistrationData(response.data);
      setStep(3); // Go to final document
      toast.success('Cadastro realizado com sucesso!');
    } catch (error) {
      console.error('Registration error:', error);
      toast.error(error.response?.data?.detail || 'Erro ao criar cadastro. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    navigate('/login');
  };

  const openWhatsApp = () => {
    window.open(`https://wa.me/${WHATSAPP_SPECIALIST}?text=Olá! Acabei de fazer o cadastro da minha empresa na plataforma NR-1 SOCIAL e gostaria de tirar algumas dúvidas.`, '_blank');
  };

  // ============ STEP 1: Registration Form ============
  const renderStep1 = () => (
    <div className="space-y-6">
      {/* Banner de 14 dias grátis - Quando vier de parceiro */}
      {parceiroInfo && (
        <div className="bg-gradient-to-r from-teal-600 to-emerald-600 rounded-xl p-5 text-white shadow-xl animate-fadeIn" data-testid="banner-trial-parceiro">
          <div className="flex items-center gap-4">
            <div className="bg-white/20 backdrop-blur rounded-full p-3 flex-shrink-0">
              <Gift className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded text-xs font-bold">
                  OFERTA ESPECIAL
                </span>
              </div>
              <h3 className="text-lg font-bold">14 dias grátis para sua empresa!</h3>
              <p className="text-sm text-teal-100">
                Indicado por <strong>{parceiroInfo.name}</strong> • Sem cartão de crédito
              </p>
            </div>
            <div className="bg-white/10 rounded-lg px-4 py-2 text-center flex-shrink-0">
              <span className="text-3xl font-bold">14</span>
              <p className="text-xs text-teal-100">dias grátis</p>
            </div>
          </div>
        </div>
      )}
      
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Building2 className="w-8 h-8 text-teal-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Cadastre sua Empresa</h2>
        <p className="text-slate-400">Preencha os dados para começar a usar a plataforma</p>
      </div>

      <div className="space-y-4">
        {/* CNPJ */}
        <div>
          <Label className="text-slate-300">CNPJ *</Label>
          <Input
            name="cnpj"
            value={formData.cnpj}
            onChange={handleChange}
            placeholder="00.000.000/0000-00"
            className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 ${errors.cnpj ? 'border-red-500' : ''}`}
            data-testid="reg-cnpj"
          />
          {errors.cnpj && <p className="text-red-400 text-sm mt-1">{errors.cnpj}</p>}
        </div>

        {/* Razão Social & Nome Fantasia */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-slate-300">Razão Social *</Label>
            <Input
              name="razao_social"
              value={formData.razao_social}
              onChange={handleChange}
              placeholder="Razão social da empresa"
              className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 ${errors.razao_social ? 'border-red-500' : ''}`}
              data-testid="reg-razao-social"
            />
            {errors.razao_social && <p className="text-red-400 text-sm mt-1">{errors.razao_social}</p>}
          </div>
          <div>
            <Label className="text-slate-300">Nome Fantasia</Label>
            <Input
              name="nome_fantasia"
              value={formData.nome_fantasia}
              onChange={handleChange}
              placeholder="Nome fantasia (opcional)"
              className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Email & WhatsApp */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-slate-300">Email *</Label>
            <Input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="contato@empresa.com"
              className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 ${errors.email ? 'border-red-500' : ''}`}
              data-testid="reg-email"
            />
            {errors.email && <p className="text-red-400 text-sm mt-1">{errors.email}</p>}
          </div>
          <div>
            <Label className="text-slate-300">WhatsApp *</Label>
            <Input
              name="whatsapp"
              value={formData.whatsapp}
              onChange={handleChange}
              placeholder="(00) 00000-0000"
              className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 ${errors.whatsapp ? 'border-red-500' : ''}`}
              data-testid="reg-whatsapp"
            />
            {errors.whatsapp && <p className="text-red-400 text-sm mt-1">{errors.whatsapp}</p>}
          </div>
        </div>

        {/* Cidade & UF */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <Label className="text-slate-300">Cidade *</Label>
            <Input
              name="cidade"
              value={formData.cidade}
              onChange={handleChange}
              placeholder="Cidade"
              className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 ${errors.cidade ? 'border-red-500' : ''}`}
            />
            {errors.cidade && <p className="text-red-400 text-sm mt-1">{errors.cidade}</p>}
          </div>
          <div>
            <Label className="text-slate-300">UF *</Label>
            <Input
              name="uf"
              value={formData.uf}
              onChange={handleChange}
              placeholder="UF"
              maxLength={2}
              className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 uppercase ${errors.uf ? 'border-red-500' : ''}`}
            />
            {errors.uf && <p className="text-red-400 text-sm mt-1">{errors.uf}</p>}
          </div>
        </div>

        {/* Responsável */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label className="text-slate-300">Nome do Responsável *</Label>
            <Input
              name="responsavel_nome"
              value={formData.responsavel_nome}
              onChange={handleChange}
              placeholder="Nome completo"
              className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 ${errors.responsavel_nome ? 'border-red-500' : ''}`}
              data-testid="reg-responsavel"
            />
            {errors.responsavel_nome && <p className="text-red-400 text-sm mt-1">{errors.responsavel_nome}</p>}
          </div>
          <div>
            <Label className="text-slate-300">Cargo</Label>
            <Input
              name="responsavel_cargo"
              value={formData.responsavel_cargo}
              onChange={handleChange}
              placeholder="Ex: Gerente de RH"
              className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
            />
          </div>
          <div>
            <Label className="text-slate-300">CPF do Responsável *</Label>
            <Input
              name="responsavel_cpf"
              value={formData.responsavel_cpf}
              onChange={handleChange}
              placeholder="000.000.000-00"
              className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 ${errors.responsavel_cpf ? 'border-red-500' : ''}`}
            />
            {errors.responsavel_cpf && <p className="text-red-400 text-sm mt-1">{errors.responsavel_cpf}</p>}
          </div>
        </div>

        {/* Número de Colaboradores - Simples */}
        <div>
          <Label className="text-slate-300">Número de Colaboradores *</Label>
          <div className="flex items-center gap-3 mt-1">
            <Input
              type="number"
              min={MINIMUM_EMPLOYEES}
              max={MAXIMUM_EMPLOYEES}
              value={numColaboradores}
              onChange={(e) => {
                const val = parseInt(e.target.value) || MINIMUM_EMPLOYEES;
                setFormData(prev => ({ ...prev, num_colaboradores: Math.max(MINIMUM_EMPLOYEES, Math.min(MAXIMUM_EMPLOYEES, val)) }));
              }}
              className="w-32 bg-slate-700 border-slate-600 text-white text-center text-lg"
              data-testid="reg-colaboradores"
            />
            <span className="text-slate-400">colaboradores (mínimo {MINIMUM_EMPLOYEES})</span>
          </div>
          <p className="text-sm text-slate-500 mt-2">
            Valor mensal: <span className="text-teal-400 font-semibold">R$ {monthlyValue.toFixed(2)}</span> ({numColaboradores} × R$ {PRICE_PER_EMPLOYEE.toFixed(2)})
          </p>
        </div>

        {/* Senha */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-slate-300">Senha de Acesso *</Label>
            <div className="relative">
              <Input
                name="senha"
                type={showPassword ? 'text' : 'password'}
                value={formData.senha}
                onChange={handleChange}
                placeholder="Ex: Abc1234"
                className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 pr-10 ${errors.senha ? 'border-red-500' : ''}`}
                data-testid="reg-senha"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.senha && <p className="text-red-400 text-sm mt-1">{errors.senha}</p>}
            <p className="text-slate-500 text-xs mt-1">1 maiúscula + 1 minúscula + 4 números</p>
          </div>
          <div>
            <Label className="text-slate-300">Confirmar Senha *</Label>
            <div className="relative">
              <Input
                name="confirmar_senha"
                type={showConfirmPassword ? 'text' : 'password'}
                value={formData.confirmar_senha}
                onChange={handleChange}
                placeholder="Repita a senha"
                className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 pr-10 ${errors.confirmar_senha ? 'border-red-500' : ''}`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.confirmar_senha && <p className="text-red-400 text-sm mt-1">{errors.confirmar_senha}</p>}
          </div>
        </div>

        {/* Activation Fee Info */}
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <CreditCard className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-amber-400 font-medium">Taxa de Ativação: R$ {ACTIVATION_FEE.toFixed(2)}</p>
              <p className="text-slate-400 text-sm mt-1">
                Após {TRIAL_DAYS} dias corridos de teste gratuito, o contrato entra em vigência com o pagamento 
                da taxa de ativação. O não pagamento implica no bloqueio do sistema e contrato sem validade.
              </p>
            </div>
          </div>
        </div>

        {/* Trial Info */}
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-blue-400 font-medium">Período de Teste: {TRIAL_DAYS} dias grátis (Piloto)</p>
              <p className="text-slate-400 text-sm mt-1">
                Durante o piloto você pode: cadastrar até {TRIAL_LIMITS.funcionarios} funcionários, 
                fazer {TRIAL_LIMITS.campanhas} campanha, {TRIAL_LIMITS.reavaliacoes} reavaliação e {TRIAL_LIMITS.pulsos} pulso.
              </p>
            </div>
          </div>
        </div>

        {/* WhatsApp Contact */}
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-3">
              <MessageCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-green-400 font-medium">Dúvidas?</p>
                <p className="text-slate-400 text-sm">Fale com um especialista</p>
              </div>
            </div>
            <Button
              onClick={openWhatsApp}
              variant="outline"
              size="sm"
              className="border-green-500 text-green-400 hover:bg-green-500/20"
            >
              <Phone className="w-4 h-4 mr-2" />
              WhatsApp
            </Button>
          </div>
        </div>
      </div>

      <Button
        onClick={handleSubmitForm}
        className="w-full bg-teal-600 hover:bg-teal-700 text-white py-6 text-lg"
        data-testid="reg-next-step"
      >
        Continuar para Contrato
        <ArrowRight className="w-5 h-5 ml-2" />
      </Button>
    </div>
  );

  // ============ STEP 2: Digital Contract ============
  const renderStep2 = () => {
    const today = new Date();
    const formattedDate = today.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

    return (
      <div className="space-y-6">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-blue-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Contrato de Prestação de Serviços</h2>
          <p className="text-slate-400">Leia e aceite o contrato para finalizar o cadastro</p>
        </div>

        {/* Contract Document */}
        <div ref={contractRef} className="bg-white text-slate-900 rounded-xl p-8 max-h-[500px] overflow-y-auto">
          <div className="text-center mb-6">
            <h3 className="text-xl font-bold">CONTRATO DE PRESTAÇÃO DE SERVIÇOS</h3>
            <h4 className="text-lg font-semibold text-slate-600">TELEMEDICINA E CONFORMIDADE NR-1</h4>
            <p className="text-sm text-slate-500 mt-2">Vigência: 12 meses</p>
          </div>

          <div className="space-y-4 text-sm leading-relaxed">
            <p><strong>CONTRATADA:</strong></p>
            <p className="pl-4">
              {DR_LINE.razao_social}, pessoa jurídica de direito privado, inscrita no CNPJ sob nº {DR_LINE.cnpj}, 
              com sede em {DR_LINE.endereco}, {DR_LINE.bairro}, {DR_LINE.cidade}/{DR_LINE.uf}, CEP {DR_LINE.cep}, 
              neste ato representada por seus administradores {DR_LINE.representantes.join(' e ')}.
            </p>

            <p><strong>CONTRATANTE:</strong></p>
            <p className="pl-4">
              {formData.razao_social || '[RAZÃO SOCIAL]'}, pessoa jurídica de direito privado, 
              inscrita no CNPJ sob nº {formData.cnpj || '[CNPJ]'}, 
              com sede em {formData.cidade || '[CIDADE]'}/{formData.uf || '[UF]'}, 
              neste ato representada por {formData.responsavel_nome || '[RESPONSÁVEL]'}, 
              CPF {formData.responsavel_cpf || '[CPF]'}, 
              {formData.responsavel_cargo ? `ocupando o cargo de ${formData.responsavel_cargo}` : 'representante legal'}.
            </p>

            <p><strong>CLÁUSULA PRIMEIRA - DO OBJETO</strong></p>
            <p className="pl-4">
              O presente contrato tem por objeto a prestação de serviços de telemedicina empresarial e 
              plataforma de conformidade NR-1 (riscos psicossociais) pela CONTRATADA à CONTRATANTE, 
              incluindo:
            </p>
            <ul className="pl-8 list-disc space-y-1">
              <li>Acesso ilimitado à telemedicina 24/7 para colaboradores</li>
              <li>Consultas por videochamada com mais de 1.400 médicos</li>
              <li>Receitas digitais com QR Code válido em farmácias</li>
              <li>Pediatra 24 horas disponível</li>
              <li>2 consultas mensais com psicólogo por colaborador</li>
              <li>Plataforma completa de gestão NR-1 Psicossocial</li>
              <li>Relatórios e evidências para PGR</li>
              <li>Suporte técnico e treinamento</li>
            </ul>

            <p><strong>CLÁUSULA SEGUNDA - DO VALOR E FORMA DE PAGAMENTO</strong></p>
            <p className="pl-4">
              2.1. <strong>Período de Teste (Piloto):</strong> A CONTRATANTE terá direito a {TRIAL_DAYS} (quinze) dias corridos 
              de teste gratuito, podendo cadastrar até {TRIAL_LIMITS.funcionarios} funcionários, realizar {TRIAL_LIMITS.campanhas} campanha, 
              {TRIAL_LIMITS.reavaliacoes} reavaliação e {TRIAL_LIMITS.pulsos} pulso.<br/><br/>
              2.2. <strong>Taxa de Ativação:</strong> R$ {ACTIVATION_FEE.toFixed(2)} (duzentos e noventa e sete reais), 
              a ser paga após o término do período de teste para entrada em vigência do contrato.<br/><br/>
              2.3. <strong>Valor mensal:</strong> R$ {monthlyValue.toFixed(2)} ({numColaboradores} colaboradores × R$ {PRICE_PER_EMPLOYEE.toFixed(2)}), 
              com valor mínimo de R$ {minimumMonthly.toFixed(2)} ({MINIMUM_EMPLOYEES} colaboradores), boleto com 40 dias de vencimento.<br/><br/>
              2.4. O valor mensal será reajustado proporcionalmente conforme entrada de novos colaboradores ou familiares.<br/><br/>
              2.5. Campanhas extras e funcionalidades adicionais serão cobradas separadamente mediante boleto específico.<br/><br/>
              2.6. <strong>O não pagamento da taxa de ativação após os {TRIAL_DAYS} dias corridos implica:</strong> bloqueio imediato 
              do acesso à plataforma e o presente contrato será considerado sem validade, não gerando obrigações entre as partes.
            </p>

            <p><strong>CLÁUSULA TERCEIRA - DO PRAZO</strong></p>
            <p className="pl-4">
              3.1. O presente contrato tem vigência de 12 (doze) meses a partir da confirmação do pagamento da taxa de ativação, 
              renovando-se automaticamente por igual período, salvo manifestação contrária de qualquer das partes 
              com antecedência mínima de 30 (trinta) dias.<br/><br/>
              3.2. O período de teste de {TRIAL_DAYS} dias não é contabilizado na vigência do contrato.
            </p>

            <p><strong>CLÁUSULA QUARTA - DAS OBRIGAÇÕES DA CONTRATANTE</strong></p>
            <ul className="pl-8 list-disc space-y-1">
              <li>Efetuar o pagamento da taxa de ativação em até {TRIAL_DAYS} dias corridos após o cadastro</li>
              <li>Fornecer a listagem de colaboradores em até 5 dias úteis após a confirmação do pagamento</li>
              <li>Manter os dados cadastrais atualizados</li>
              <li>Informar entrada e saída de colaboradores</li>
            </ul>

            <p><strong>CLÁUSULA QUINTA - DAS OBRIGAÇÕES DA CONTRATADA</strong></p>
            <ul className="pl-8 list-disc space-y-1">
              <li>Disponibilizar acesso à plataforma em até 5 dias úteis após recebimento da listagem</li>
              <li>Enviar credenciais de acesso aos colaboradores por email</li>
              <li>Manter o serviço de telemedicina disponível 24/7</li>
              <li>Fornecer suporte técnico em horário comercial</li>
            </ul>

            <p><strong>CLÁUSULA SEXTA - DA RESCISÃO</strong></p>
            <p className="pl-4">
              6.1. O não pagamento da taxa de ativação em {TRIAL_DAYS} dias corridos implica no bloqueio do acesso à plataforma 
              e o contrato será considerado sem validade.<br/>
              6.2. O não pagamento das mensalidades por período superior a 30 dias autoriza a suspensão dos serviços.
            </p>

            <p><strong>CLÁUSULA SÉTIMA - DO FORO</strong></p>
            <p className="pl-4">
              Fica eleito o foro da Comarca de Curitiba/PR para dirimir quaisquer dúvidas ou controvérsias 
              oriundas do presente contrato.
            </p>

            <p className="mt-6 text-center text-slate-500">
              {formData.cidade || 'Local'}, {formattedDate}
            </p>

            <div className="grid grid-cols-2 gap-8 mt-8 pt-8 border-t">
              <div className="text-center">
                <div className="border-b border-slate-400 pb-2 mb-2">
                  {DR_LINE.razao_social}
                </div>
                <p className="text-xs text-slate-500">CONTRATADA</p>
              </div>
              <div className="text-center">
                <div className="border-b border-slate-400 pb-2 mb-2">
                  {formData.razao_social || '[RAZÃO SOCIAL]'}
                </div>
                <p className="text-xs text-slate-500">CONTRATANTE</p>
              </div>
            </div>
          </div>
        </div>

        {/* Accept Contract Checkbox */}
        <div className="flex items-start space-x-3 bg-slate-800/50 border border-slate-700 rounded-xl p-4">
          <Checkbox
            id="accept-contract"
            checked={contractAccepted}
            onCheckedChange={setContractAccepted}
            className="mt-1 bg-white data-[state=checked]:bg-teal-500 data-[state=checked]:border-teal-500 border-2 border-slate-400"
          />
          <label htmlFor="accept-contract" className="text-slate-300 text-sm cursor-pointer">
            Li e aceito os termos do contrato de prestação de serviços. Declaro que as informações 
            fornecidas são verdadeiras e que tenho poderes para representar a empresa CONTRATANTE.
          </label>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <Button
            onClick={() => setStep(1)}
            variant="outline"
            className="flex-1 border-slate-600 text-white hover:bg-slate-700"
          >
            Voltar
          </Button>
          <Button
            onClick={handleAcceptContract}
            disabled={loading || !contractAccepted}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
            data-testid="reg-accept-contract"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                Aceitar e Cadastrar
                <CheckCircle2 className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      </div>
    );
  };

  // ============ STEP 3: Final Document ============
  const renderStep3 = () => {
    const trialEndDate = new Date();
    trialEndDate.setDate(trialEndDate.getDate() + TRIAL_DAYS);
    
    const monthlyDueDate = new Date();
    monthlyDueDate.setDate(monthlyDueDate.getDate() + 40);

    return (
      <div className="space-y-6">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Cadastro Realizado!</h2>
          <p className="text-slate-400">Seu período de teste de {TRIAL_DAYS} dias começou</p>
        </div>

        {/* Summary Document */}
        <div className="bg-white text-slate-900 rounded-xl p-6 space-y-4">
          <div className="text-center border-b pb-4">
            <h3 className="text-lg font-bold text-teal-600">NR-1 SOCIAL TELEMEDICINA</h3>
            <p className="text-sm text-slate-500">Resumo do Cadastro</p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-500">Empresa</p>
              <p className="font-semibold">{formData.razao_social}</p>
            </div>
            <div>
              <p className="text-slate-500">CNPJ</p>
              <p className="font-semibold">{formData.cnpj}</p>
            </div>
            <div>
              <p className="text-slate-500">Responsável</p>
              <p className="font-semibold">{formData.responsavel_nome}</p>
            </div>
            <div>
              <p className="text-slate-500">Email</p>
              <p className="font-semibold">{formData.email}</p>
            </div>
            <div>
              <p className="text-slate-500">Colaboradores</p>
              <p className="font-semibold">{numColaboradores}</p>
            </div>
            <div>
              <p className="text-slate-500">Localização</p>
              <p className="font-semibold">{formData.cidade}/{formData.uf}</p>
            </div>
          </div>

          {/* Trial Info Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <Clock className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-blue-800">Período de Teste (Piloto): {TRIAL_DAYS} dias grátis</p>
                <p className="text-blue-700 mt-1">
                  <strong>Limites do piloto:</strong> {TRIAL_LIMITS.funcionarios} funcionários, {TRIAL_LIMITS.campanhas} campanha, 
                  {TRIAL_LIMITS.reavaliacoes} reavaliação, {TRIAL_LIMITS.pulsos} pulso
                </p>
                <p className="text-blue-600 text-xs mt-1">Término: {trialEndDate.toLocaleDateString('pt-BR')}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-b py-4 space-y-2">
            <div className="flex justify-between">
              <span>Taxa de Ativação (após {TRIAL_DAYS} dias)</span>
              <span className="font-bold">R$ {ACTIVATION_FEE.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-teal-600">
              <span>Valor Mensal ({numColaboradores} × R$ {PRICE_PER_EMPLOYEE.toFixed(2)})</span>
              <span className="font-bold">R$ {monthlyValue.toFixed(2)}/mês</span>
            </div>
            <div className="flex justify-between text-slate-500 text-sm">
              <span>Valor mínimo ({MINIMUM_EMPLOYEES} funcionários)</span>
              <span>R$ {minimumMonthly.toFixed(2)}/mês</span>
            </div>
          </div>

          {/* Important Notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-amber-800">Importante</p>
                <p className="text-amber-700">
                  Após {TRIAL_DAYS} dias corridos, o contrato entra em vigência com o pagamento da 
                  <strong> taxa de ativação de R$ {ACTIVATION_FEE.toFixed(2)}</strong>. 
                  O não pagamento implica no bloqueio do sistema e o contrato será considerado sem validade.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* WhatsApp Contact */}
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-400 font-medium">Dúvidas durante o período de teste?</p>
              <p className="text-slate-400 text-sm">Fale com um especialista pelo WhatsApp</p>
            </div>
            <Button
              onClick={openWhatsApp}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Phone className="w-4 h-4 mr-2" />
              WhatsApp
            </Button>
          </div>
        </div>

        {/* Timeline */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
          <h4 className="text-white font-semibold mb-3">Próximos Passos</h4>
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-teal-500 flex items-center justify-center text-white text-xs font-bold">1</div>
              <div>
                <p className="text-white">Explore a plataforma no modo Piloto ({TRIAL_DAYS} dias)</p>
                <p className="text-slate-400 text-xs">Cadastre até {TRIAL_LIMITS.funcionarios} funcionários e faça {TRIAL_LIMITS.campanhas} campanha de teste</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-slate-600 flex items-center justify-center text-white text-xs font-bold">2</div>
              <div>
                <p className="text-slate-300">Após {TRIAL_DAYS} dias: pague a taxa de ativação (R$ {ACTIVATION_FEE.toFixed(2)})</p>
                <p className="text-slate-400 text-xs">O não pagamento bloqueia o sistema e invalida o contrato</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-slate-600 flex items-center justify-center text-white text-xs font-bold">3</div>
              <div>
                <p className="text-slate-300">Após pagamento: cadastre todos os colaboradores</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-slate-600 flex items-center justify-center text-white text-xs font-bold">4</div>
              <div>
                <p className="text-slate-300">Primeira cobrança mensal em 40 dias após ativação</p>
              </div>
            </div>
          </div>
        </div>

        {/* Guia do Colaborador */}
        <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-start gap-3">
              <BookOpen className="w-5 h-5 text-teal-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-teal-400 font-medium">Guia do Colaborador</p>
                <p className="text-slate-400 text-sm">Instruções de uso da telemedicina para enviar aos funcionários</p>
              </div>
            </div>
            <Link to="/guia-colaborador" target="_blank">
              <Button
                variant="outline"
                size="sm"
                className="border-teal-500 text-teal-400 hover:bg-teal-500/20"
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Ver Guia
              </Button>
            </Link>
          </div>
        </div>

        <Button
          onClick={handleFinish}
          className="w-full bg-teal-600 hover:bg-teal-700 text-white py-6 text-lg"
          data-testid="reg-finish"
        >
          Ir para Login
          <ArrowRight className="w-5 h-5 ml-2" />
        </Button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-900" data-testid="self-registration-page">
      <PublicNavbar />
      
      <div className="pt-24 pb-16 px-4">
        <div className="max-w-2xl mx-auto">
          {/* Demo Interativo Button */}
          <div className="flex justify-center mb-6">
            <Link
              to="/credenciais-teste"
              className="inline-flex items-center gap-2 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-2xl shadow-lg border border-gray-200 transition-all duration-200 text-sm"
              data-testid="demo-interativo-btn"
            >
              <Play className="w-4 h-4 fill-teal-500 text-teal-500" />
              <div className="flex flex-col items-start">
                <span className="font-medium">Demonstração Interativa</span>
                <span className="text-xs text-gray-500">Já foram mais de 2.800 tours virtuais</span>
              </div>
            </Link>
          </div>

          {/* Progress Indicator */}
          <div className="mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    step >= s ? 'bg-teal-500 text-white' : 'bg-slate-700 text-slate-400'
                  }`}>
                    {step > s ? <CheckCircle2 className="w-5 h-5" /> : s}
                  </div>
                  {s < 3 && (
                    <div className={`w-16 h-1 mx-2 ${step > s ? 'bg-teal-500' : 'bg-slate-700'}`} />
                  )}
                </div>
              ))}
            </div>
            <div className="text-center text-slate-400 text-sm">
              {step === 1 && 'Dados da Empresa'}
              {step === 2 && 'Contrato Digital'}
              {step === 3 && 'Confirmação'}
            </div>
          </div>

          {/* Form Card */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
          </div>

          {/* Already have account */}
          {step === 1 && (
            <div className="mt-6 text-center">
              <p className="text-slate-400 text-sm">
                Já tem uma conta?{' '}
                <Link to="/login" className="text-teal-400 hover:text-teal-300">
                  Fazer login
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
      
      <PublicFooter />
    </div>
  );
}

export default RegistrarEmpresaSelfService;

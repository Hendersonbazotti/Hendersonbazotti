import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Building2, Users, CreditCard, CheckCircle2, AlertTriangle,
  Loader2, ArrowRight, ArrowLeft, FileText, Phone, Mail,
  MapPin, Hash, Calculator, Shield, Clock, Download
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import axios from 'axios';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const API = process.env.REACT_APP_BACKEND_URL;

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

// Price calculation
const PRICE_PER_EMPLOYEE = 29.90;
const MINIMUM_EMPLOYEES = 5;
const SETUP_FEE = 499.00;

function RegistrarEmpresaSelfService() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: dados, 2: plano, 3: pagamento, 4: sucesso
  const [loading, setLoading] = useState(false);
  const [validatingCNPJ, setValidatingCNPJ] = useState(false);
  const [cnpjData, setCnpjData] = useState(null);
  const [paymentData, setPaymentData] = useState(null);
  
  const [formData, setFormData] = useState({
    cnpj: '',
    razao_social: '',
    nome_fantasia: '',
    email: '',
    telefone: '',
    whatsapp: '',
    cep: '',
    cidade: '',
    uf: '',
    endereco: '',
    responsavel_nome: '',
    responsavel_cargo: '',
    num_colaboradores: '',
    apenas_nr1: false
  });

  const [errors, setErrors] = useState({});

  // Calculate monthly value
  const numColaboradores = parseInt(formData.num_colaboradores) || 0;
  const monthlyValue = Math.max(MINIMUM_EMPLOYEES, numColaboradores) * PRICE_PER_EMPLOYEE;
  const isValidEmployeeCount = numColaboradores >= MINIMUM_EMPLOYEES;

  // Try to auto-fill CNPJ data (optional - doesn't block if fails)
  useEffect(() => {
    const cleanCNPJ = formData.cnpj.replace(/\D/g, '');
    if (cleanCNPJ.length === 14 && !cnpjData && !validatingCNPJ) {
      tryAutoFillCNPJ(cleanCNPJ);
    }
  }, [formData.cnpj]);

  const tryAutoFillCNPJ = async (cnpj) => {
    setValidatingCNPJ(true);
    try {
      // Try to fetch from ReceitaWS (free API) - OPTIONAL
      const response = await axios.get(`https://receitaws.com.br/v1/cnpj/${cnpj}`, {
        timeout: 3000
      });
      
      if (response.data.status === 'ERROR' || !response.data.nome) {
        // Just skip auto-fill, don't show error
        setCnpjData(null);
        setValidatingCNPJ(false);
        return;
      }

      setCnpjData(response.data);
      
      // Auto-fill form with CNPJ data
      setFormData(prev => ({
        ...prev,
        razao_social: response.data.nome || prev.razao_social,
        nome_fantasia: response.data.fantasia || prev.nome_fantasia,
        email: response.data.email || prev.email,
        telefone: response.data.telefone || prev.telefone,
        cep: response.data.cep?.replace(/\D/g, '') || prev.cep,
        cidade: response.data.municipio || prev.cidade,
        uf: response.data.uf || prev.uf,
        endereco: `${response.data.logradouro || ''}, ${response.data.numero || ''} - ${response.data.bairro || ''}`.trim()
      }));

      toast.success('Dados preenchidos automaticamente!');
    } catch (error) {
      console.error('CNPJ validation error:', error);
      // If API fails, just continue without auto-fill
      toast.info('Não foi possível validar o CNPJ automaticamente. Preencha os dados manualmente.');
    } finally {
      setValidatingCNPJ(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    let formattedValue = value;
    
    if (name === 'cnpj') {
      formattedValue = formatCNPJ(value);
      setCnpjData(null); // Reset CNPJ data when changing
    } else if (name === 'telefone' || name === 'whatsapp') {
      formattedValue = formatPhone(value);
    } else if (name === 'num_colaboradores') {
      formattedValue = value.replace(/\D/g, '');
    }

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : formattedValue
    }));

    // Clear error when field is edited
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validateStep1 = () => {
    const newErrors = {};
    
    if (!formData.cnpj || formData.cnpj.replace(/\D/g, '').length !== 14) {
      newErrors.cnpj = 'CNPJ inválido';
    }
    if (!formData.razao_social) newErrors.razao_social = 'Razão social obrigatória';
    if (!formData.email) newErrors.email = 'Email obrigatório';
    if (!formData.whatsapp) newErrors.whatsapp = 'WhatsApp obrigatório';
    if (!formData.responsavel_nome) newErrors.responsavel_nome = 'Nome do responsável obrigatório';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};
    
    if (!formData.num_colaboradores || parseInt(formData.num_colaboradores) < MINIMUM_EMPLOYEES) {
      newErrors.num_colaboradores = `Mínimo de ${MINIMUM_EMPLOYEES} colaboradores`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      handleSubmitRegistration();
    }
  };

  const handleSubmitRegistration = async () => {
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/api/self-registration/create`, {
        cnpj: formData.cnpj.replace(/\D/g, ''),
        razao_social: formData.razao_social,
        nome_fantasia: formData.nome_fantasia,
        email: formData.email,
        telefone: formData.telefone,
        whatsapp: formData.whatsapp,
        cep: formData.cep,
        cidade: formData.cidade,
        uf: formData.uf,
        endereco: formData.endereco,
        responsavel_nome: formData.responsavel_nome,
        responsavel_cargo: formData.responsavel_cargo,
        num_colaboradores: parseInt(formData.num_colaboradores),
        apenas_nr1: formData.apenas_nr1,
        monthly_value: monthlyValue,
        setup_fee: SETUP_FEE
      });

      setPaymentData(response.data);
      setStep(3);
      toast.success('Cadastro iniciado! Complete o pagamento.');
    } catch (error) {
      console.error('Registration error:', error);
      toast.error(error.response?.data?.detail || 'Erro ao criar cadastro. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  // Render Step 1: Company Data
  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Building2 className="w-8 h-8 text-teal-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Dados da Empresa</h2>
        <p className="text-slate-400">Preencha os dados para criar sua conta</p>
      </div>

      <div className="space-y-4">
        {/* CNPJ */}
        <div>
          <Label className="text-slate-300">CNPJ *</Label>
          <div className="relative">
            <Input
              name="cnpj"
              value={formData.cnpj}
              onChange={handleChange}
              placeholder="00.000.000/0000-00"
              className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 ${errors.cnpj ? 'border-red-500' : ''}`}
              data-testid="reg-cnpj"
            />
            {validatingCNPJ && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <Loader2 className="w-4 h-4 text-teal-400 animate-spin" />
              </div>
            )}
            {cnpjData && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <CheckCircle2 className="w-4 h-4 text-green-400" />
              </div>
            )}
          </div>
          {errors.cnpj && <p className="text-red-400 text-sm mt-1">{errors.cnpj}</p>}
        </div>

        {/* Razão Social */}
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

        {/* Nome Fantasia */}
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

        {/* Email e WhatsApp */}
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

        {/* Cidade e UF */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <Label className="text-slate-300">Cidade</Label>
            <Input
              name="cidade"
              value={formData.cidade}
              onChange={handleChange}
              placeholder="Cidade"
              className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
            />
          </div>
          <div>
            <Label className="text-slate-300">UF</Label>
            <Input
              name="uf"
              value={formData.uf}
              onChange={handleChange}
              placeholder="UF"
              maxLength={2}
              className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 uppercase"
            />
          </div>
        </div>

        {/* Responsável */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
        </div>
      </div>

      <Button
        onClick={handleNextStep}
        className="w-full bg-teal-600 hover:bg-teal-700 text-white"
        data-testid="reg-next-step1"
      >
        Próximo: Escolher Plano
        <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );

  // Render Step 2: Plan Selection
  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Users className="w-8 h-8 text-blue-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Defina seu Plano</h2>
        <p className="text-slate-400">Informe o número de colaboradores</p>
      </div>

      <div className="space-y-6">
        {/* Número de Colaboradores */}
        <div>
          <Label className="text-slate-300">Número de Colaboradores *</Label>
          <Input
            name="num_colaboradores"
            value={formData.num_colaboradores}
            onChange={handleChange}
            placeholder="Ex: 50"
            type="text"
            className={`mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 text-2xl text-center ${errors.num_colaboradores ? 'border-red-500' : ''}`}
            data-testid="reg-num-colaboradores"
          />
          {errors.num_colaboradores && <p className="text-red-400 text-sm mt-1">{errors.num_colaboradores}</p>}
          <p className="text-slate-500 text-sm mt-1">Mínimo: {MINIMUM_EMPLOYEES} colaboradores</p>
        </div>

        {/* Price Calculator */}
        {numColaboradores > 0 && (
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Calculator className="w-5 h-5 text-teal-400" />
              <h3 className="text-lg font-semibold text-white">Cálculo do Valor</h3>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between text-slate-300">
                <span>{Math.max(MINIMUM_EMPLOYEES, numColaboradores)} colaboradores × R$ {PRICE_PER_EMPLOYEE.toFixed(2)}</span>
                <span className="font-semibold">R$ {monthlyValue.toFixed(2)}/mês</span>
              </div>
              
              <div className="border-t border-slate-700 pt-3">
                <div className="flex justify-between text-slate-300">
                  <span>Taxa de Setup + Treinamento</span>
                  <span className="font-semibold">R$ {SETUP_FEE.toFixed(2)}</span>
                </div>
                <p className="text-slate-500 text-xs mt-1">Pagamento único na ativação</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-700">
              <div className="flex justify-between items-center">
                <span className="text-white font-semibold">Valor mensal estimado</span>
                <span className="text-2xl font-bold text-teal-400">R$ {monthlyValue.toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Option: Only NR-1 */}
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="apenas_nr1"
              checked={formData.apenas_nr1}
              onChange={handleChange}
              className="mt-1 w-5 h-5 rounded border-slate-600 bg-slate-700 text-purple-500"
            />
            <div>
              <p className="text-white font-medium">Quero apenas o sistema NR-1</p>
              <p className="text-slate-400 text-sm">
                Sem telemedicina integrada. Você receberá um PDF com os planos disponíveis após o cadastro.
              </p>
            </div>
          </label>
        </div>

        {/* Info Box */}
        <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-teal-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="text-white font-medium mb-1">O que está incluso:</p>
              <ul className="text-slate-300 space-y-1">
                <li>• Telemedicina 24/7 ilimitada para colaboradores</li>
                <li>• Plataforma completa NR-1 Psicossocial</li>
                <li>• Relatórios e evidências para PGR</li>
                <li>• Treinamento inicial + suporte</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <Button
          onClick={() => setStep(1)}
          variant="outline"
          className="flex-1 border-slate-600 text-white hover:bg-slate-700"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar
        </Button>
        <Button
          onClick={handleNextStep}
          disabled={loading || !isValidEmployeeCount}
          className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
          data-testid="reg-submit"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              Criar Conta
              <ArrowRight className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  );

  // Render Step 3: Payment
  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <CreditCard className="w-8 h-8 text-green-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Efetue o Pagamento</h2>
        <p className="text-slate-400">Taxa de setup + treinamento</p>
      </div>

      {paymentData && (
        <div className="space-y-6">
          {/* Payment Info Card */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
            <div className="text-center mb-6">
              <p className="text-slate-400 mb-2">Valor a pagar</p>
              <p className="text-4xl font-bold text-white">R$ {SETUP_FEE.toFixed(2)}</p>
              <p className="text-slate-500 text-sm mt-1">Setup + Treinamento (pagamento único)</p>
            </div>

            {/* Payment Methods */}
            <div className="space-y-4">
              {paymentData.pix_code && (
                <div className="bg-slate-900/50 rounded-lg p-4">
                  <p className="text-white font-medium mb-2">PIX Copia e Cola</p>
                  <div className="bg-slate-800 rounded p-3 break-all">
                    <code className="text-xs text-slate-300">{paymentData.pix_code}</code>
                  </div>
                  <Button
                    onClick={() => {
                      navigator.clipboard.writeText(paymentData.pix_code);
                      toast.success('Código PIX copiado!');
                    }}
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full border-slate-600 text-white"
                  >
                    Copiar código PIX
                  </Button>
                </div>
              )}

              {paymentData.boleto_url && (
                <a
                  href={paymentData.boleto_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button variant="outline" className="w-full border-slate-600 text-white hover:bg-slate-700">
                    <FileText className="w-4 h-4 mr-2" />
                    Ver Boleto
                  </Button>
                </a>
              )}
            </div>
          </div>

          {/* Warning */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-amber-400 font-medium">Prazo de pagamento: 7 dias</p>
                <p className="text-slate-400 text-sm">
                  Após o pagamento, entraremos em contato em até 5 dias úteis para agendar o treinamento.
                </p>
              </div>
            </div>
          </div>

          {/* Next Steps */}
          <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-4">
            <p className="text-white font-medium mb-3">Próximos passos após o pagamento:</p>
            <ol className="text-slate-300 text-sm space-y-2">
              <li className="flex items-start gap-2">
                <span className="bg-teal-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0">1</span>
                <span>Contato em até 5 dias úteis para treinamento</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-teal-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0">2</span>
                <span>15 dias para cadastrar colaboradores na plataforma</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-teal-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0">3</span>
                <span>10 dias úteis para liberação do acesso médico</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-teal-500 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs flex-shrink-0">4</span>
                <span>Primeira cobrança mensal 30 dias após liberação</span>
              </li>
            </ol>
          </div>

          <div className="text-center">
            <p className="text-slate-400 text-sm mb-4">
              Enviamos os dados de pagamento para <span className="text-white">{formData.email}</span>
            </p>
            <Button
              onClick={() => navigate('/login')}
              className="bg-teal-600 hover:bg-teal-700 text-white"
            >
              Ir para Login
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-900" data-testid="self-registration-page">
      <PublicNavbar />
      
      <div className="pt-24 pb-16 px-4">
        <div className="max-w-xl mx-auto">
          {/* Progress */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-slate-400 text-sm">Passo {step} de 3</span>
              <span className="text-teal-400 text-sm">
                {step === 1 && 'Dados da Empresa'}
                {step === 2 && 'Escolher Plano'}
                {step === 3 && 'Pagamento'}
              </span>
            </div>
            <Progress value={(step / 3) * 100} className="h-2 bg-slate-700" />
          </div>

          {/* Form Card */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
          </div>

          {/* Already have account */}
          <div className="mt-6 text-center">
            <p className="text-slate-400 text-sm">
              Já tem uma conta?{' '}
              <Link to="/login" className="text-teal-400 hover:text-teal-300">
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

export default RegistrarEmpresaSelfService;

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, CheckCircle2, Users, Shield, ArrowRight, Info } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Estados brasileiros
const ESTADOS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

// Faixas de colaboradores (alinhadas com planos)
const FAIXAS_COLABORADORES = [
  { value: '1-30', label: 'Até 30 colaboradores', plano: 'Start', preco: 'R$ 199/mês' },
  { value: '31-150', label: '31 a 150 colaboradores', plano: 'Pro', preco: 'R$ 399/mês' },
  { value: '151-500', label: '151 a 500 colaboradores', plano: 'Premium', preco: 'R$ 799/mês' },
  { value: '500+', label: 'Mais de 500 colaboradores', plano: 'Enterprise', preco: 'Sob consulta' }
];

function CadastroEmpresa() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [origemInfo, setOrigemInfo] = useState({ rep: null, cont: null, parceiro: null });
  
  // Capturar parâmetros de origem da URL (suporta tanto IDs quanto ref_codes)
  const rep_id = searchParams.get('rep_id') || searchParams.get('rep') || '';
  const cont_id = searchParams.get('cont_id') || searchParams.get('cont') || '';
  const rep_ref = searchParams.get('rep_ref') || '';
  const cont_ref = searchParams.get('cont_ref') || '';
  // Suporte ao código de parceiro (ref ou parceiro)
  const parceiro_ref = searchParams.get('ref') || searchParams.get('parceiro') || '';
  
  const [formData, setFormData] = useState({
    // Dados da empresa
    company_name: '',
    cnpj: '',
    city: '',
    state: '',
    employees_count: '',
    finance_email: '',
    // Dados do responsável (usuário)
    responsible_name: '',
    responsible_email: '',
    responsible_phone: '',
    password: '',
    // Rastreio
    rep_id: rep_id,
    cont_id: cont_id,
    parceiro_ref: parceiro_ref
  });

  // Buscar informações da origem (rep e/ou contabilidade e/ou parceiro)
  useEffect(() => {
    const fetchOrigemInfo = async () => {
      try {
        if (rep_id || cont_id || rep_ref || cont_ref || parceiro_ref) {
          const response = await axios.get(`${API}/origem-info`, {
            params: { rep_id, cont_id, rep_ref, cont_ref, parceiro_ref }
          });
          setOrigemInfo(response.data);
          
          // Se tiver ref_code, atualizar o formData com os IDs reais
          if (response.data.cont?.id && !cont_id) {
            setFormData(prev => ({ ...prev, cont_id: response.data.cont.id }));
          }
          if (response.data.rep?.id && !rep_id) {
            setFormData(prev => ({ ...prev, rep_id: response.data.rep.id }));
          }
          // Parceiro
          if (response.data.parceiro?.id) {
            setFormData(prev => ({ ...prev, parceiro_id: response.data.parceiro.id }));
          }
        }
      } catch (error) {
        console.error('Error fetching origem info:', error);
      }
    };
    fetchOrigemInfo();
  }, [rep_id, cont_id, rep_ref, cont_ref]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/empresas/cadastro-publico`, formData);
      toast.success('Empresa cadastrada com sucesso!');
      
      // Redirecionar para login
      navigate('/login', { 
        state: { 
          message: 'Cadastro realizado! Faça login para acessar sua conta.',
          email: formData.responsible_email
        }
      });
    } catch (error) {
      console.error('Registration error:', error);
      const message = error.response?.data?.detail || 'Erro ao cadastrar empresa. Tente novamente.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const selectedFaixa = FAIXAS_COLABORADORES.find(f => f.value === formData.employees_count);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-50" data-testid="cadastro-empresa-page">
      {/* Header */}
      <nav className="border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-slate-900" data-testid="logo-link">
              NR-1 SOCIAL
            </Link>
            <div className="flex items-center space-x-4">
              <Link to="/planos" className="text-slate-600 hover:text-slate-900 text-sm">
                Ver Planos
              </Link>
              <Link to="/login">
                <Button variant="outline" size="sm">Login</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Banner de 14 dias grátis - Quando vier de parceiro */}
        {(parceiro_ref || origemInfo.parceiro) && (
          <div className="bg-gradient-to-r from-teal-500 to-emerald-500 rounded-xl p-6 mb-8 text-white shadow-lg" data-testid="banner-trial">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium">
                    🎁 OFERTA ESPECIAL
                  </span>
                </div>
                <h2 className="text-2xl font-bold mb-1">14 dias grátis para sua empresa!</h2>
                <p className="text-teal-50">
                  Você foi indicado por <strong>{origemInfo.parceiro?.name || 'um parceiro autorizado'}</strong>.
                  Comece agora sem cartão de crédito!
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur rounded-lg p-4 text-center">
                <p className="text-xs uppercase tracking-wide text-teal-100">Trial</p>
                <p className="text-3xl font-bold">14</p>
                <p className="text-sm text-teal-100">dias grátis</p>
              </div>
            </div>
          </div>
        )}
        
        {/* Rastreio Badge - outros rastreios */}
        {!parceiro_ref && !origemInfo.parceiro && (rep_id || cont_id || rep_ref || cont_ref || origemInfo.cont || origemInfo.rep) && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-8 flex items-center gap-3" data-testid="rastreio-badge">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <div>
              <p className="text-sm font-medium text-green-800">Link rastreado detectado</p>
              <p className="text-xs text-green-600">
                {origemInfo.cont && `Indicado por: ${origemInfo.cont.name}`}
                {origemInfo.cont && origemInfo.rep && ' • '}
                {origemInfo.rep && `Representante: ${origemInfo.rep.name}`}
              </p>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-8">
          {/* Formulário */}
          <div className="md:col-span-2">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
              <div className="bg-blue-600 p-6 text-white">
                <h1 className="text-2xl font-bold flex items-center gap-3" data-testid="page-title">
                  <Building2 className="h-7 w-7" />
                  Cadastro de Empresa
                </h1>
                <p className="text-blue-100 mt-1">
                  Coloque sua empresa em conformidade com a NR-1
                </p>
              </div>

              {/* Progress Steps */}
              <div className="flex border-b border-slate-200">
                <button
                  onClick={() => setStep(1)}
                  className={`flex-1 py-3 text-center text-sm font-medium transition-colors ${
                    step === 1 ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  1. Dados da Empresa
                </button>
                <button
                  onClick={() => step > 1 && setStep(2)}
                  className={`flex-1 py-3 text-center text-sm font-medium transition-colors ${
                    step === 2 ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  2. Responsável
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6" data-testid="cadastro-form">
                {step === 1 && (
                  <div className="space-y-5">
                    <div>
                      <Label htmlFor="company_name">Razão Social / Nome da Empresa *</Label>
                      <Input
                        id="company_name"
                        name="company_name"
                        value={formData.company_name}
                        onChange={handleChange}
                        required
                        placeholder="Nome completo da empresa"
                        data-testid="company-name-input"
                      />
                    </div>

                    <div>
                      <Label htmlFor="cnpj">CNPJ *</Label>
                      <Input
                        id="cnpj"
                        name="cnpj"
                        value={formData.cnpj}
                        onChange={handleChange}
                        required
                        placeholder="00.000.000/0000-00"
                        data-testid="cnpj-input"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="city">Cidade *</Label>
                        <Input
                          id="city"
                          name="city"
                          value={formData.city}
                          onChange={handleChange}
                          required
                          placeholder="Cidade"
                          data-testid="city-input"
                        />
                      </div>
                      <div>
                        <Label htmlFor="state">Estado *</Label>
                        <select
                          id="state"
                          name="state"
                          value={formData.state}
                          onChange={handleChange}
                          required
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          data-testid="state-select"
                        >
                          <option value="">Selecione</option>
                          {ESTADOS.map(estado => (
                            <option key={estado} value={estado}>{estado}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="employees_count">Número de Colaboradores *</Label>
                      <select
                        id="employees_count"
                        name="employees_count"
                        value={formData.employees_count}
                        onChange={handleChange}
                        required
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        data-testid="employees-select"
                      >
                        <option value="">Selecione a faixa</option>
                        {FAIXAS_COLABORADORES.map(faixa => (
                          <option key={faixa.value} value={faixa.value}>
                            {faixa.label} - {faixa.preco}
                          </option>
                        ))}
                      </select>
                      {selectedFaixa && (
                        <p className="text-sm text-blue-600 mt-1">
                          Plano sugerido: <strong>{selectedFaixa.plano}</strong> - {selectedFaixa.preco}
                        </p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="finance_email">Email Financeiro (para cobranças)</Label>
                      <Input
                        id="finance_email"
                        name="finance_email"
                        type="email"
                        value={formData.finance_email}
                        onChange={handleChange}
                        placeholder="financeiro@empresa.com.br"
                        data-testid="finance-email-input"
                      />
                    </div>

                    <Button
                      type="button"
                      onClick={() => setStep(2)}
                      className="w-full bg-blue-600 hover:bg-blue-700"
                      disabled={!formData.company_name || !formData.cnpj || !formData.city || !formData.state || !formData.employees_count}
                      data-testid="next-step-btn"
                    >
                      Próximo: Dados do Responsável
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-5">
                    <div>
                      <Label htmlFor="responsible_name">Nome do Responsável *</Label>
                      <Input
                        id="responsible_name"
                        name="responsible_name"
                        value={formData.responsible_name}
                        onChange={handleChange}
                        required
                        placeholder="Nome completo"
                        data-testid="responsible-name-input"
                      />
                    </div>

                    <div>
                      <Label htmlFor="responsible_email">Email do Responsável *</Label>
                      <Input
                        id="responsible_email"
                        name="responsible_email"
                        type="email"
                        value={formData.responsible_email}
                        onChange={handleChange}
                        required
                        placeholder="responsavel@empresa.com.br"
                        data-testid="responsible-email-input"
                      />
                      <p className="text-xs text-slate-500 mt-1">Este será seu email de login</p>
                    </div>

                    <div>
                      <Label htmlFor="responsible_phone">Telefone</Label>
                      <Input
                        id="responsible_phone"
                        name="responsible_phone"
                        value={formData.responsible_phone}
                        onChange={handleChange}
                        placeholder="(00) 00000-0000"
                        data-testid="responsible-phone-input"
                      />
                    </div>

                    <div>
                      <Label htmlFor="password">Senha de Acesso *</Label>
                      <Input
                        id="password"
                        name="password"
                        type="password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        minLength={6}
                        placeholder="Mínimo 6 caracteres"
                        data-testid="password-input"
                      />
                    </div>

                    <div className="flex gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setStep(1)}
                        className="flex-1"
                      >
                        Voltar
                      </Button>
                      <Button
                        type="submit"
                        disabled={loading}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        data-testid="submit-btn"
                      >
                        {loading ? 'Cadastrando...' : 'Finalizar Cadastro'}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Hidden fields para rastreio */}
                <input type="hidden" name="rep_id" value={formData.rep_id} />
                <input type="hidden" name="cont_id" value={formData.cont_id} />
              </form>
            </div>
          </div>

          {/* Sidebar - Benefícios */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-600" />
                O que você ganha
              </h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Avaliações NR-1 ilimitadas</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Relatórios PDF automáticos</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Treinamentos para gestores</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Planos de ação automáticos</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                  <span className="text-sm text-slate-600">Modo Kiosk com QR Code</span>
                </li>
              </ul>
            </div>

            {selectedFaixa && (
              <div className="bg-blue-50 rounded-xl border border-blue-200 p-6">
                <h3 className="font-semibold text-blue-900 mb-2">Seu Plano</h3>
                <p className="text-3xl font-bold text-blue-600 mb-1">{selectedFaixa.plano}</p>
                <p className="text-lg text-blue-800">{selectedFaixa.preco}</p>
                <p className="text-sm text-blue-600 mt-2">{selectedFaixa.label}</p>
              </div>
            )}

            <div className="bg-slate-50 rounded-xl border border-slate-200 p-6">
              <div className="flex items-start gap-2">
                <Info className="h-5 w-5 text-slate-500 flex-shrink-0" />
                <div>
                  <p className="text-sm text-slate-600">
                    Após o cadastro, você receberá acesso ao portal para começar as avaliações NR-1 da sua empresa.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CadastroEmpresa;

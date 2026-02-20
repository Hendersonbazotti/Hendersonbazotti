import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Building2, Handshake, Users, ArrowLeft, CheckCircle2, Eye, EyeOff,
  Building, Scale, UserCircle, MessageSquare, Briefcase
} from 'lucide-react';
import axios from 'axios';
import { NR1Logo } from '@/components/NR1Logo';

const API = process.env.REACT_APP_BACKEND_URL;

// Password validation
const validatePassword = (password) => {
  const errors = [];
  if (password.length < 6) errors.push('Mínimo 6 caracteres');
  if (!/[A-Z]/.test(password)) errors.push('Uma letra maiúscula');
  if (!/[a-z]/.test(password)) errors.push('Uma letra minúscula');
  if (!/[0-9]/.test(password)) errors.push('Um número');
  return errors;
};

// Estrutura de núcleos e cadastros
const NUCLEOS = [
  {
    id: 'usuarios',
    titulo: 'Núcleo de Usuários',
    cor: 'teal',
    cadastros: [
      { 
        id: 'empresa', 
        label: 'Cadastro Empresa', 
        icon: Building2, 
        description: 'Para empresas que querem gerenciar NR-1',
        endpoint: '/api/empresas/register'
      }
    ]
  },
  {
    id: 'colaborativo',
    titulo: 'Núcleo Colaborativo',
    cor: 'emerald',
    cadastros: [
      { 
        id: 'parceiro', 
        label: 'Cadastro Parceiros', 
        icon: Handshake, 
        description: 'Para empresas parceiras e consultorias',
        endpoint: '/api/empresas-parceiras/public/cadastro'
      },
      { 
        id: 'representante', 
        label: 'Cadastro Representantes', 
        icon: Users, 
        description: 'Para representantes comerciais',
        endpoint: '/api/representantes/register'
      },
      { 
        id: 'contabilidade', 
        label: 'Cadastro Contabilidade', 
        icon: Building, 
        description: 'Para escritórios de contabilidade',
        endpoint: '/api/contabilidades/register'
      },
      { 
        id: 'colaborador', 
        label: 'Portal Colaborador', 
        icon: UserCircle, 
        description: 'Acesso ao portal de colaboradores',
        endpoint: '/api/portal/colaborador/register',
        disabled: true,
        disabledMessage: 'Acesso via empresa'
      }
    ]
  },
  {
    id: 'interno',
    titulo: 'Núcleo Interno',
    cor: 'amber',
    cadastros: [
      { 
        id: 'ouvidoria', 
        label: 'Ouvidoria', 
        icon: MessageSquare, 
        description: 'Canal de ouvidoria interna',
        endpoint: '/api/ouvidoria/register',
        disabled: true,
        disabledMessage: 'Acesso restrito'
      },
      { 
        id: 'advocacia', 
        label: 'Advocacia', 
        icon: Scale, 
        description: 'Para advogados trabalhistas',
        endpoint: '/api/advogados/register'
      }
    ]
  }
];

function CriarContaPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('empresa');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState([]);

  // Form states
  const [formData, setFormData] = useState({
    // Empresa
    razao_social: '',
    nome_fantasia: '',
    cnpj: '',
    email: '',
    telefone: '',
    responsavel_nome: '',
    responsavel_email: '',
    password: '',
    confirmPassword: '',
    // Parceiro
    nome_empresa: '',
    segmento: '',
    cidade: '',
    estado: '',
    descricao_servicos: '',
    responsavel_telefone: '',
    // Contabilidade
    nome_escritorio: '',
    crc: '',
    // Representante
    nome_completo: '',
    cpf: '',
    regiao: '',
    // Advogado
    oab: '',
    especialidade: ''
  });

  // Encontrar cadastro ativo
  const findActiveCadastro = () => {
    for (const nucleo of NUCLEOS) {
      const cadastro = nucleo.cadastros.find(c => c.id === activeTab);
      if (cadastro) return { ...cadastro, nucleo };
    }
    return null;
  };

  const activeCadastro = findActiveCadastro();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'password') {
      setPasswordErrors(validatePassword(value));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const errors = validatePassword(formData.password);
    if (errors.length > 0) {
      setPasswordErrors(errors);
      toast.error('Senha não atende aos requisitos');
      return;
    }
    
    if (formData.password !== formData.confirmPassword) {
      toast.error('Senhas não conferem');
      return;
    }
    
    if (!activeCadastro) {
      toast.error('Selecione um tipo de cadastro');
      return;
    }

    setLoading(true);
    
    try {
      let payload = {};
      
      switch (activeTab) {
        case 'empresa':
          payload = {
            razao_social: formData.razao_social,
            nome_fantasia: formData.nome_fantasia,
            cnpj: formData.cnpj,
            email: formData.email,
            telefone: formData.telefone,
            responsavel_nome: formData.responsavel_nome,
            responsavel_email: formData.responsavel_email || formData.email,
            password: formData.password
          };
          break;
        case 'parceiro':
          payload = {
            nome_empresa: formData.nome_empresa,
            razao_social: formData.razao_social || formData.nome_empresa,
            cnpj: formData.cnpj,
            email: formData.email,
            telefone: formData.telefone,
            cidade: formData.cidade,
            estado: formData.estado,
            segmento: formData.segmento || 'consultoria_sst',
            descricao_servicos: formData.descricao_servicos,
            responsavel_nome: formData.responsavel_nome,
            responsavel_email: formData.responsavel_email || formData.email,
            responsavel_telefone: formData.responsavel_telefone || formData.telefone,
            senha: formData.password
          };
          break;
        case 'contabilidade':
          payload = {
            nome_escritorio: formData.nome_escritorio,
            razao_social: formData.razao_social,
            cnpj: formData.cnpj,
            crc: formData.crc,
            email: formData.email,
            telefone: formData.telefone,
            responsavel_nome: formData.responsavel_nome,
            password: formData.password
          };
          break;
        case 'representante':
          payload = {
            nome_completo: formData.nome_completo,
            nome: formData.nome_completo,
            cpf: formData.cpf,
            email: formData.email,
            telefone: formData.telefone,
            regiao: formData.regiao,
            password: formData.password
          };
          break;
        case 'advocacia':
          payload = {
            nome: formData.nome_completo,
            email: formData.email,
            telefone: formData.telefone,
            oab: formData.oab,
            especialidade: formData.especialidade,
            password: formData.password
          };
          break;
        default:
          toast.error('Tipo de cadastro não suportado');
          setLoading(false);
          return;
      }
      
      const response = await axios.post(`${API}${activeCadastro.endpoint}`, payload);
      
      if (response.data) {
        toast.success('Cadastro realizado com sucesso!');
        navigate('/login');
      }
    } catch (error) {
      console.error('Registration error:', error);
      const errorMsg = error.response?.data?.detail || 'Erro ao realizar cadastro. Tente novamente.';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const getPasswordStrength = () => {
    const errors = validatePassword(formData.password);
    if (formData.password.length === 0) return { level: 0, text: '', color: '' };
    if (errors.length >= 3) return { level: 1, text: 'Fraca', color: 'bg-red-500' };
    if (errors.length >= 2) return { level: 2, text: 'Média', color: 'bg-yellow-500' };
    if (errors.length >= 1) return { level: 3, text: 'Boa', color: 'bg-blue-500' };
    return { level: 4, text: 'Forte', color: 'bg-green-500' };
  };

  const strength = getPasswordStrength();

  const getNucleoColor = (cor) => {
    const cores = {
      teal: { bg: 'bg-teal-500/10', border: 'border-teal-500/50', text: 'text-teal-400', header: 'text-teal-400' },
      emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/50', text: 'text-emerald-400', header: 'text-emerald-400' },
      amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/50', text: 'text-amber-400', header: 'text-amber-400' }
    };
    return cores[cor] || cores.teal;
  };

  return (
    <div className="min-h-screen bg-slate-900" data-testid="criar-conta-page">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center">
              <NR1Logo />
            </Link>
            <div className="flex items-center gap-4">
              <Link to="/login">
                <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-800">
                  Login
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>
      
      <div className="pt-8 pb-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Criar Conta</h1>
            <p className="text-slate-400">Selecione o tipo de cadastro</p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Sidebar com Núcleos */}
            <div className="lg:col-span-4 space-y-4">
              {NUCLEOS.map((nucleo) => {
                const colors = getNucleoColor(nucleo.cor);
                return (
                  <div key={nucleo.id} className="space-y-2">
                    <h3 className={`text-sm font-semibold uppercase tracking-wider px-2 ${colors.header}`}>
                      {nucleo.titulo}
                    </h3>
                    {nucleo.cadastros.map((cadastro) => {
                      const Icon = cadastro.icon;
                      const isActive = activeTab === cadastro.id;
                      const isDisabled = cadastro.disabled;
                      
                      return (
                        <button
                          key={cadastro.id}
                          onClick={() => !isDisabled && setActiveTab(cadastro.id)}
                          disabled={isDisabled}
                          className={`w-full text-left p-3 rounded-xl border transition-all ${
                            isDisabled 
                              ? 'bg-slate-800/30 border-slate-700/50 text-slate-500 cursor-not-allowed opacity-60'
                              : isActive
                                ? `${colors.bg} ${colors.border} text-white`
                                : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'
                          }`}
                          data-testid={`tab-${cadastro.id}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                              isDisabled ? 'bg-slate-700/50 text-slate-500' :
                              isActive ? `${colors.bg} ${colors.text}` : 'bg-slate-700 text-slate-400'
                            }`}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm truncate">{cadastro.label}</p>
                              <p className="text-xs text-slate-500 truncate">
                                {isDisabled ? cadastro.disabledMessage : cadastro.description}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
              
              <Link to="/login" className="block mt-4">
                <Button variant="ghost" className="w-full text-slate-400 hover:text-white">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar ao Login
                </Button>
              </Link>
            </div>

            {/* Formulário */}
            <div className="lg:col-span-8">
              <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 lg:p-8">
                {activeCadastro && (
                  <div className="flex items-center gap-3 mb-6">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getNucleoColor(activeCadastro.nucleo.cor).bg} ${getNucleoColor(activeCadastro.nucleo.cor).text}`}>
                      <activeCadastro.icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-white">{activeCadastro.label}</h2>
                      <p className="text-sm text-slate-400">{activeCadastro.description}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4" data-testid="register-form">
                  {/* EMPRESA FORM */}
                  {activeTab === 'empresa' && (
                    <>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">Razão Social *</Label>
                          <Input name="razao_social" value={formData.razao_social} onChange={handleChange} required placeholder="Razão social" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">Nome Fantasia</Label>
                          <Input name="nome_fantasia" value={formData.nome_fantasia} onChange={handleChange} placeholder="Nome fantasia" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">CNPJ *</Label>
                          <Input name="cnpj" value={formData.cnpj} onChange={handleChange} required placeholder="00.000.000/0000-00" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">Telefone *</Label>
                          <Input name="telefone" value={formData.telefone} onChange={handleChange} required placeholder="(00) 00000-0000" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                      <div>
                        <Label className="text-slate-300">Nome do Responsável *</Label>
                        <Input name="responsavel_nome" value={formData.responsavel_nome} onChange={handleChange} required placeholder="Nome completo" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                      </div>
                      <div>
                        <Label className="text-slate-300">E-mail *</Label>
                        <Input name="email" type="email" value={formData.email} onChange={handleChange} required placeholder="email@empresa.com" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                      </div>
                    </>
                  )}

                  {/* PARCEIRO FORM */}
                  {activeTab === 'parceiro' && (
                    <>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">Nome da Empresa *</Label>
                          <Input name="nome_empresa" value={formData.nome_empresa} onChange={handleChange} required placeholder="Nome da empresa parceira" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">CNPJ *</Label>
                          <Input name="cnpj" value={formData.cnpj} onChange={handleChange} required placeholder="00.000.000/0000-00" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">E-mail *</Label>
                          <Input name="email" type="email" value={formData.email} onChange={handleChange} required placeholder="email@empresa.com" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">Telefone *</Label>
                          <Input name="telefone" value={formData.telefone} onChange={handleChange} required placeholder="(00) 00000-0000" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">Cidade *</Label>
                          <Input name="cidade" value={formData.cidade} onChange={handleChange} required placeholder="Cidade" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">Estado *</Label>
                          <Input name="estado" value={formData.estado} onChange={handleChange} required placeholder="UF" maxLength={2} className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                      <div>
                        <Label className="text-slate-300">Segmento *</Label>
                        <select name="segmento" value={formData.segmento} onChange={handleChange} required className="w-full mt-1 p-2 bg-slate-700 border border-slate-600 rounded-md text-white">
                          <option value="">Selecione...</option>
                          <option value="consultoria_sst">Consultoria de SST</option>
                          <option value="consultoria_rh">Consultoria de RH</option>
                          <option value="treinamento_corporativo">Treinamento Corporativo</option>
                          <option value="medicina_ocupacional">Medicina Ocupacional</option>
                          <option value="engenheiro_seguranca">Eng. Segurança do Trabalho</option>
                          <option value="outros">Outros</option>
                        </select>
                      </div>
                      <div>
                        <Label className="text-slate-300">Nome do Responsável *</Label>
                        <Input name="responsavel_nome" value={formData.responsavel_nome} onChange={handleChange} required placeholder="Nome completo" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                      </div>
                    </>
                  )}

                  {/* CONTABILIDADE FORM */}
                  {activeTab === 'contabilidade' && (
                    <>
                      <div>
                        <Label className="text-slate-300">Nome do Escritório *</Label>
                        <Input name="nome_escritorio" value={formData.nome_escritorio} onChange={handleChange} required placeholder="Nome do escritório" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">CNPJ *</Label>
                          <Input name="cnpj" value={formData.cnpj} onChange={handleChange} required placeholder="00.000.000/0000-00" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">CRC</Label>
                          <Input name="crc" value={formData.crc} onChange={handleChange} placeholder="Número do CRC" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">E-mail *</Label>
                          <Input name="email" type="email" value={formData.email} onChange={handleChange} required placeholder="email@escritorio.com" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">Telefone *</Label>
                          <Input name="telefone" value={formData.telefone} onChange={handleChange} required placeholder="(00) 00000-0000" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                      <div>
                        <Label className="text-slate-300">Nome do Responsável *</Label>
                        <Input name="responsavel_nome" value={formData.responsavel_nome} onChange={handleChange} required placeholder="Nome completo" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                      </div>
                    </>
                  )}

                  {/* REPRESENTANTE FORM */}
                  {activeTab === 'representante' && (
                    <>
                      <div>
                        <Label className="text-slate-300">Nome Completo *</Label>
                        <Input name="nome_completo" value={formData.nome_completo} onChange={handleChange} required placeholder="Seu nome completo" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">CPF *</Label>
                          <Input name="cpf" value={formData.cpf} onChange={handleChange} required placeholder="000.000.000-00" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">Região de Atuação *</Label>
                          <Input name="regiao" value={formData.regiao} onChange={handleChange} required placeholder="Ex: São Paulo - Capital" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">E-mail *</Label>
                          <Input name="email" type="email" value={formData.email} onChange={handleChange} required placeholder="seu@email.com" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">Telefone *</Label>
                          <Input name="telefone" value={formData.telefone} onChange={handleChange} required placeholder="(00) 00000-0000" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                    </>
                  )}

                  {/* ADVOCACIA FORM */}
                  {activeTab === 'advocacia' && (
                    <>
                      <div>
                        <Label className="text-slate-300">Nome Completo *</Label>
                        <Input name="nome_completo" value={formData.nome_completo} onChange={handleChange} required placeholder="Seu nome completo" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">OAB *</Label>
                          <Input name="oab" value={formData.oab} onChange={handleChange} required placeholder="Número da OAB" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">Especialidade</Label>
                          <Input name="especialidade" value={formData.especialidade} onChange={handleChange} placeholder="Ex: Direito Trabalhista" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">E-mail *</Label>
                          <Input name="email" type="email" value={formData.email} onChange={handleChange} required placeholder="seu@email.com" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                        <div>
                          <Label className="text-slate-300">Telefone *</Label>
                          <Input name="telefone" value={formData.telefone} onChange={handleChange} required placeholder="(00) 00000-0000" className="mt-1 bg-slate-700 border-slate-600 text-white" />
                        </div>
                      </div>
                    </>
                  )}

                  {/* SENHA - comum a todos */}
                  {activeCadastro && !activeCadastro.disabled && (
                    <>
                      <div className="border-t border-slate-700 pt-4 mt-4">
                        <h3 className="text-white font-medium mb-4">Dados de Acesso</h3>
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-slate-300">Senha *</Label>
                            <div className="relative mt-1">
                              <Input
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                value={formData.password}
                                onChange={handleChange}
                                required
                                placeholder="Crie uma senha"
                                className="bg-slate-700 border-slate-600 text-white pr-10"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                              >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>
                            {/* Password strength */}
                            {formData.password && (
                              <div className="mt-2">
                                <div className="flex gap-1 h-1">
                                  {[1, 2, 3, 4].map((level) => (
                                    <div
                                      key={level}
                                      className={`flex-1 rounded-full ${level <= strength.level ? strength.color : 'bg-slate-600'}`}
                                    />
                                  ))}
                                </div>
                                <p className={`text-xs mt-1 ${strength.color.replace('bg-', 'text-')}`}>{strength.text}</p>
                              </div>
                            )}
                          </div>
                          <div>
                            <Label className="text-slate-300">Confirmar Senha *</Label>
                            <Input
                              name="confirmPassword"
                              type={showPassword ? 'text' : 'password'}
                              value={formData.confirmPassword}
                              onChange={handleChange}
                              required
                              placeholder="Confirme a senha"
                              className="mt-1 bg-slate-700 border-slate-600 text-white"
                            />
                          </div>
                        </div>
                        {passwordErrors.length > 0 && formData.password && (
                          <div className="mt-2 text-xs space-y-1">
                            {passwordErrors.map((err, i) => (
                              <p key={i} className="text-red-400 flex items-center gap-1">
                                <span>•</span> {err}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>

                      <Button
                        type="submit"
                        disabled={loading || passwordErrors.length > 0}
                        className="w-full bg-teal-600 hover:bg-teal-700 text-white py-3 mt-4"
                        data-testid="submit-btn"
                      >
                        {loading ? (
                          <span className="flex items-center gap-2">
                            <span className="animate-spin h-4 w-4 border-2 border-white/20 border-t-white rounded-full" />
                            Processando...
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4" />
                            Criar Conta
                          </span>
                        )}
                      </Button>
                    </>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CriarContaPage;

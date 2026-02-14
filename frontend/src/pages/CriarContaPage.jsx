import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, Handshake, Users, ArrowLeft, CheckCircle2, Eye, EyeOff } from 'lucide-react';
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
    // Parceiro (Contabilidade)
    nome_escritorio: '',
    crc: '',
    // Representante
    nome_completo: '',
    cpf: '',
    regiao: ''
  });

  const tabs = [
    { 
      id: 'empresa', 
      label: 'Cadastrar Empresa', 
      icon: Building2, 
      description: 'Para empresas que querem gerenciar NR-1'
    },
    { 
      id: 'parceiro', 
      label: 'Cadastrar Parceiro', 
      icon: Handshake, 
      description: 'Para contabilidades parceiras'
    },
    { 
      id: 'representante', 
      label: 'Cadastrar Representante', 
      icon: Users, 
      description: 'Para representantes comerciais'
    },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'password') {
      setPasswordErrors(validatePassword(value));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate password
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
    
    setLoading(true);
    
    try {
      let endpoint = '';
      let payload = {};
      
      if (activeTab === 'empresa') {
        endpoint = '/api/empresas/register';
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
      } else if (activeTab === 'parceiro') {
        endpoint = '/api/contabilidades/register';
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
      } else if (activeTab === 'representante') {
        endpoint = '/api/representantes/register';
        payload = {
          nome_completo: formData.nome_completo,
          cpf: formData.cpf,
          email: formData.email,
          telefone: formData.telefone,
          regiao: formData.regiao,
          password: formData.password
        };
      }
      
      const response = await axios.post(`${API}${endpoint}`, payload);
      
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

  const currentTab = tabs.find(t => t.id === activeTab);

  // Password strength indicator
  const getPasswordStrength = () => {
    const errors = validatePassword(formData.password);
    if (formData.password.length === 0) return { level: 0, text: '', color: '' };
    if (errors.length >= 3) return { level: 1, text: 'Fraca', color: 'bg-red-500' };
    if (errors.length >= 2) return { level: 2, text: 'Média', color: 'bg-yellow-500' };
    if (errors.length >= 1) return { level: 3, text: 'Boa', color: 'bg-blue-500' };
    return { level: 4, text: 'Forte', color: 'bg-green-500' };
  };

  const strength = getPasswordStrength();

  return (
    <div className="min-h-screen bg-slate-900" data-testid="criar-conta-page">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo-nr1-social.png" alt="NR-1 SOCIAL" className="h-8 w-auto" />
              <span className="text-xl font-bold text-white">NR-1 SOCIAL</span>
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
      
      <div className="pt-12 pb-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Criar Conta</h1>
            <p className="text-slate-400">Selecione o tipo de cadastro</p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Sidebar Tabs */}
            <div className="lg:col-span-4 space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      activeTab === tab.id
                        ? 'bg-teal-500/10 border-teal-500/50 text-white'
                        : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'
                    }`}
                    data-testid={`tab-${tab.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        activeTab === tab.id ? 'bg-teal-500/20 text-teal-400' : 'bg-slate-700 text-slate-400'
                      }`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold">{tab.label}</p>
                        <p className="text-xs text-slate-500">{tab.description}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
              
              <Link to="/login" className="block mt-4">
                <Button variant="ghost" className="w-full text-slate-400 hover:text-white">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar ao Login
                </Button>
              </Link>
            </div>

            {/* Registration Form */}
            <div className="lg:col-span-8">
              <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8">
                <div className="flex items-center gap-3 mb-6">
                  {currentTab && (
                    <>
                      <div className="w-12 h-12 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
                        <currentTab.icon className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold text-white">{currentTab.label}</h2>
                        <p className="text-sm text-slate-400">{currentTab.description}</p>
                      </div>
                    </>
                  )}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4" data-testid="register-form">
                  {/* EMPRESA FORM */}
                  {activeTab === 'empresa' && (
                    <>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">Razão Social *</Label>
                          <Input
                            name="razao_social"
                            value={formData.razao_social}
                            onChange={handleChange}
                            required
                            placeholder="Razão social da empresa"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                        <div>
                          <Label className="text-slate-300">Nome Fantasia</Label>
                          <Input
                            name="nome_fantasia"
                            value={formData.nome_fantasia}
                            onChange={handleChange}
                            placeholder="Nome fantasia"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">CNPJ *</Label>
                          <Input
                            name="cnpj"
                            value={formData.cnpj}
                            onChange={handleChange}
                            required
                            placeholder="00.000.000/0000-00"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                        <div>
                          <Label className="text-slate-300">Telefone *</Label>
                          <Input
                            name="telefone"
                            value={formData.telefone}
                            onChange={handleChange}
                            required
                            placeholder="(00) 00000-0000"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                      </div>
                      
                      <div>
                        <Label className="text-slate-300">Nome do Responsável *</Label>
                        <Input
                          name="responsavel_nome"
                          value={formData.responsavel_nome}
                          onChange={handleChange}
                          required
                          placeholder="Nome completo"
                          className="mt-1 bg-slate-700 border-slate-600 text-white"
                        />
                      </div>
                      
                      <div>
                        <Label className="text-slate-300">E-mail *</Label>
                        <Input
                          name="email"
                          type="email"
                          value={formData.email}
                          onChange={handleChange}
                          required
                          placeholder="email@empresa.com"
                          className="mt-1 bg-slate-700 border-slate-600 text-white"
                        />
                      </div>
                    </>
                  )}

                  {/* PARCEIRO FORM */}
                  {activeTab === 'parceiro' && (
                    <>
                      <div>
                        <Label className="text-slate-300">Nome do Escritório *</Label>
                        <Input
                          name="nome_escritorio"
                          value={formData.nome_escritorio}
                          onChange={handleChange}
                          required
                          placeholder="Nome do escritório de contabilidade"
                          className="mt-1 bg-slate-700 border-slate-600 text-white"
                        />
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">CNPJ *</Label>
                          <Input
                            name="cnpj"
                            value={formData.cnpj}
                            onChange={handleChange}
                            required
                            placeholder="00.000.000/0000-00"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                        <div>
                          <Label className="text-slate-300">CRC</Label>
                          <Input
                            name="crc"
                            value={formData.crc}
                            onChange={handleChange}
                            placeholder="Número do CRC"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">E-mail *</Label>
                          <Input
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            placeholder="email@escritorio.com"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                        <div>
                          <Label className="text-slate-300">Telefone *</Label>
                          <Input
                            name="telefone"
                            value={formData.telefone}
                            onChange={handleChange}
                            required
                            placeholder="(00) 00000-0000"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                      </div>
                      
                      <div>
                        <Label className="text-slate-300">Nome do Responsável *</Label>
                        <Input
                          name="responsavel_nome"
                          value={formData.responsavel_nome}
                          onChange={handleChange}
                          required
                          placeholder="Nome completo"
                          className="mt-1 bg-slate-700 border-slate-600 text-white"
                        />
                      </div>
                    </>
                  )}

                  {/* REPRESENTANTE FORM */}
                  {activeTab === 'representante' && (
                    <>
                      <div>
                        <Label className="text-slate-300">Nome Completo *</Label>
                        <Input
                          name="nome_completo"
                          value={formData.nome_completo}
                          onChange={handleChange}
                          required
                          placeholder="Seu nome completo"
                          className="mt-1 bg-slate-700 border-slate-600 text-white"
                        />
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">CPF *</Label>
                          <Input
                            name="cpf"
                            value={formData.cpf}
                            onChange={handleChange}
                            required
                            placeholder="000.000.000-00"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                        <div>
                          <Label className="text-slate-300">Região de Atuação *</Label>
                          <Input
                            name="regiao"
                            value={formData.regiao}
                            onChange={handleChange}
                            required
                            placeholder="Ex: São Paulo - Capital"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-slate-300">E-mail *</Label>
                          <Input
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            placeholder="seu@email.com"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                        <div>
                          <Label className="text-slate-300">Telefone *</Label>
                          <Input
                            name="telefone"
                            value={formData.telefone}
                            onChange={handleChange}
                            required
                            placeholder="(00) 00000-0000"
                            className="mt-1 bg-slate-700 border-slate-600 text-white"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* PASSWORD FIELDS - Common for all */}
                  <div className="pt-4 border-t border-slate-700">
                    <h3 className="text-white font-medium mb-4">Credenciais de Acesso</h3>
                    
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
                      
                      {/* Password strength bar */}
                      {formData.password && (
                        <div className="mt-2">
                          <div className="flex gap-1 mb-1">
                            {[1, 2, 3, 4].map((level) => (
                              <div
                                key={level}
                                className={`h-1 flex-1 rounded ${level <= strength.level ? strength.color : 'bg-slate-600'}`}
                              />
                            ))}
                          </div>
                          <p className="text-xs text-slate-400">Força: {strength.text}</p>
                        </div>
                      )}

                      {/* Password requirements */}
                      <div className="mt-2 grid grid-cols-2 gap-1">
                        {[
                          { text: 'Mínimo 6 caracteres', valid: formData.password.length >= 6 },
                          { text: 'Uma letra maiúscula', valid: /[A-Z]/.test(formData.password) },
                          { text: 'Uma letra minúscula', valid: /[a-z]/.test(formData.password) },
                          { text: 'Um número', valid: /[0-9]/.test(formData.password) }
                        ].map((req, i) => (
                          <p key={i} className={`text-xs flex items-center gap-1 ${req.valid ? 'text-green-400' : 'text-slate-500'}`}>
                            <CheckCircle2 className={`h-3 w-3 ${req.valid ? 'opacity-100' : 'opacity-30'}`} />
                            {req.text}
                          </p>
                        ))}
                      </div>
                    </div>
                    
                    <div className="mt-4">
                      <Label className="text-slate-300">Confirmar Senha *</Label>
                      <Input
                        name="confirmPassword"
                        type="password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                        placeholder="Repita a senha"
                        className="mt-1 bg-slate-700 border-slate-600 text-white"
                      />
                      {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                        <p className="text-xs text-red-400 mt-1">Senhas não conferem</p>
                      )}
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading || passwordErrors.length > 0 || formData.password !== formData.confirmPassword}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white mt-6"
                  >
                    {loading ? 'Criando conta...' : 'Criar Conta'}
                  </Button>
                </form>

                <div className="mt-6 pt-6 border-t border-slate-700 text-center">
                  <p className="text-sm text-slate-400">
                    Já tem uma conta?{' '}
                    <Link to="/login" className="text-teal-400 hover:text-teal-300 font-semibold">
                      Fazer Login
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="border-t border-slate-800 py-6">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm text-slate-500">
            © 2026 NR-1 SOCIAL. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default CriarContaPage;

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, Handshake, Users, Shield, Eye, EyeOff, User, Scale, Play, Crown, Star } from 'lucide-react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('empresa');
  const { login } = useAuth();
  const navigate = useNavigate();

  // Auto-detect panel type based on email domain
  const handleEmailChange = (e) => {
    const newEmail = e.target.value;
    setEmail(newEmail);
    
    // Auto-switch to admin panel for admin emails
    if (newEmail.endsWith('@nr1.social') && activeTab !== 'admin') {
      setActiveTab('admin');
    }
  };

  const tabs = [
    { 
      id: 'admin', 
      label: 'NR-1 SOCIAL', 
      icon: Crown, 
      description: 'Administração da plataforma',
      registerLink: null,
      registerText: 'Acesso exclusivo para administradores',
      registerLabel: null
    },
    { 
      id: 'empresa', 
      label: 'Painel Empresa', 
      icon: Building2, 
      description: 'Acesso para Admin, RH e Gestores',
      registerLink: '/registrar',
      registerText: 'Empresa ainda não está cadastrada?',
      registerLabel: 'Criar Conta'
    },
    { 
      id: 'empresa_parceira', 
      label: 'Painel Empresa Parceira', 
      icon: Handshake, 
      description: 'Consultorias, SST, RH, Contabilidades, Representantes',
      registerLink: '/parceiros',
      registerText: 'Quer ser parceiro e ganhar 25% de comissão?',
      registerLabel: 'Saiba Mais'
    },
    { 
      id: 'portal', 
      label: 'Portal do Colaborador', 
      icon: User, 
      description: 'Acesso do colaborador à telemedicina',
      registerLink: '/portal-colaborador',
      registerText: 'Colaborador? Crie sua conta no portal',
      registerLabel: 'Ir para Portal',
      isPortal: true
    },
    { 
      id: 'ouvidoria', 
      label: 'Painel Ouvidoria', 
      icon: Shield, 
      description: 'Acesso restrito para ouvidores',
      registerLink: null,
      registerText: 'Acesso exclusivo para ouvidores cadastrados pela empresa',
      registerLabel: null
    },
    { 
      id: 'advogado', 
      label: 'Painel Advogado', 
      icon: Scale, 
      description: 'Acesso para advogados e assessoria jurídica',
      registerLink: null,
      registerText: 'Acesso exclusivo para advogados vinculados',
      registerLabel: null
    },
    { 
      id: 'parceiro_oficial', 
      label: 'NR-1 Convite Parceiros Oficiais', 
      icon: Star, 
      description: 'Parceiros Oficiais por Convite',
      registerLink: '/cadastro-parceiro-oficial',
      registerText: 'Quer ser um Parceiro Oficial?',
      registerLabel: 'Criar Conta',
      isParceiroOficial: true
    },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Special handling for Parceiro Oficial
      if (activeTab === 'parceiro_oficial') {
        const response = await axios.post(`${API}/api/parceiros-oficiais-convite/login`, {
          email,
          senha: password
        });
        
        if (response.data.success) {
          localStorage.setItem('parceiro_oficial', JSON.stringify(response.data.parceiro));
          localStorage.setItem('parceiro_oficial_token', response.data.token);
          toast.success('Login realizado com sucesso!');
          navigate('/dashboard/parceiro-oficial', { replace: true });
          return;
        }
      }

      // Special handling for Portal do Colaborador
      if (activeTab === 'portal') {
        const response = await axios.post(`${API}/api/portal-colaborador/login`, {
          email,
          senha: password
        });
        
        if (response.data.success) {
          localStorage.setItem('portal_colaborador', JSON.stringify(response.data.colaborador));
          localStorage.setItem('portal_token', response.data.token);
          toast.success('Login realizado com sucesso!');
          
          // Check if must change password
          if (response.data.must_change_password) {
            toast.info('Você precisa alterar sua senha antes de continuar');
            localStorage.setItem('portal_must_change_password', 'true');
            localStorage.setItem('portal_temp_password', password);
            navigate('/portal-colaborador/alterar-senha', { replace: true });
          } else {
            navigate('/portal-colaborador/home', { replace: true });
          }
          return;
        }
      }

      // Map tab ID to panel name expected by backend
      const panelMap = {
        'empresa': 'empresa',
        'empresa_parceira': 'empresa_parceira',
        'contabilidade': 'parceiro',
        'representante': 'representante',
        'ouvidoria': 'ouvidoria',
        'advogado': 'advogado',
        'admin': 'admin'
      };
      
      const panel = panelMap[activeTab];
      const user = await login(email, password, panel);
      
      const userRole = user.role?.toLowerCase();
      
      // Determine target path based on role
      let targetPath = '/dashboard/empresa';
      if (userRole === 'admin' || userRole === 'superadmin' || userRole === 'super_admin') {
        targetPath = '/dashboard/admin';
      } else if (userRole === 'representante') {
        targetPath = '/dashboard/representante';
      } else if (userRole === 'contabilidade' || userRole === 'parceiro') {
        targetPath = '/dashboard/contabilidade';
      } else if (userRole === 'ouvidoria') {
        targetPath = '/dashboard/ouvidoria';
      } else if (userRole === 'advogado') {
        targetPath = '/dashboard/advogado';
      } else if (userRole === 'colaborador') {
        targetPath = '/dashboard/colaborador';
      } else if (userRole === 'empresa_parceira') {
        targetPath = '/dashboard/parceiro';
      } else if (['rh', 'empresa', 'admin_empresa', 'empresa_empresa'].includes(userRole)) {
        targetPath = '/dashboard/empresa';
      }
      
      toast.success('Login realizado com sucesso!');
      
      // Navigate immediately without setTimeout to prevent state changes
      navigate(targetPath, { replace: true });
    } catch (error) {
      console.error('Login error:', error);
      // Show specific error message from backend if available
      const errorMessage = error.response?.data?.detail || 'Credenciais inválidas. Verifique email e senha.';
      toast.error(errorMessage);
      setLoading(false);
    }
  };

  const currentTab = tabs.find(t => t.id === activeTab);

  return (
    <div className="min-h-screen bg-slate-900" data-testid="login-page">
      <PublicNavbar />
      
      <div className="pt-24 pb-16 px-4">
        <div className="max-w-5xl mx-auto">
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

          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Login</h1>
            <p className="text-slate-400">Selecione o painel e entre com suas credenciais</p>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Sidebar Tabs */}
            <div className="lg:col-span-4 flex flex-col space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => !loading && setActiveTab(tab.id)}
                    disabled={loading}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      activeTab === tab.id
                        ? 'bg-teal-500/10 border-teal-500/50 text-white'
                        : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'
                    } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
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
            </div>

            {/* Login Form */}
            <div className="lg:col-span-8 flex">
              <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 w-full flex flex-col">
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

                <form onSubmit={handleSubmit} className="space-y-6 flex-grow" data-testid="login-form">
                  <div>
                    <Label htmlFor="email" className="text-slate-300">E-mail</Label>
                    <Input
                      id="email"
                      type="email"
                      name="login_email_field"
                      value={email}
                      onChange={handleEmailChange}
                      required
                      placeholder="seu@email.com"
                      autoComplete="new-password"
                      className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      data-testid="login-email-input"
                    />
                  </div>

                  <div>
                    <Label htmlFor="password" className="text-slate-300">Senha</Label>
                    <div className="relative mt-1">
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        name="login_password_field"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        placeholder="••••••••"
                        autoComplete="new-password"
                        className="bg-slate-700 border-slate-600 text-white placeholder:text-slate-500 pr-10"
                        data-testid="login-password-input"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white"
                    data-testid="login-submit-btn"
                  >
                    {loading ? 'Entrando...' : 'Entrar'}
                  </Button>
                </form>

                {/* Links section */}
                <div className="mt-auto pt-6 border-t border-slate-700 space-y-4">
                  <div className="text-center">
                    <Link 
                      to="/redefinir-senha" 
                      className="text-sm text-teal-400 hover:text-teal-300"
                      data-testid="forgot-password-link"
                    >
                      Esqueci minha senha / Redefinir senha
                    </Link>
                  </div>
                  
                  {currentTab && (
                    <p className="text-sm text-slate-400 text-center">
                      {currentTab.registerText}{' '}
                      {currentTab.registerLink && (
                        <Link 
                          to={currentTab.registerLink} 
                          className="text-teal-400 hover:text-teal-300 font-semibold"
                          data-testid="login-register-link"
                        >
                          {currentTab.registerLabel}
                        </Link>
                      )}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <PublicFooter />
    </div>
  );
}

export default Login;

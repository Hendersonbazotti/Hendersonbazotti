import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, Handshake, Users, Shield, Settings, Eye, EyeOff } from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('empresa');
  const { login } = useAuth();
  const navigate = useNavigate();

  const tabs = [
    { 
      id: 'empresa', 
      label: 'Painel Empresa', 
      icon: Building2, 
      description: 'Acesso para Admin, RH e Gestores',
      registerLink: '/empresa/cadastro',
      registerText: 'Empresa ainda não está cadastrada?',
      registerLabel: 'Criar Conta'
    },
    { 
      id: 'contabilidade', 
      label: 'Painel Parceiro', 
      icon: Handshake, 
      description: 'Acesso para contabilidades parceiras',
      registerLink: '/parceiro/cadastro',
      registerText: 'Parceiro ainda não está cadastrado?',
      registerLabel: 'Criar Conta'
    },
    { 
      id: 'representante', 
      label: 'Painel Representante', 
      icon: Users, 
      description: 'Acesso para representantes comerciais',
      registerLink: '/representante/cadastro',
      registerText: 'Representante ainda não está cadastrado?',
      registerLabel: 'Criar Conta'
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
      id: 'admin', 
      label: 'Painel NR-1 SOCIAL', 
      icon: Settings, 
      description: 'Acesso administrativo da plataforma',
      registerLink: null,
      registerText: 'Acesso restrito à administração NR-1 SOCIAL',
      registerLabel: null
    },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const user = await login(email, password);
      
      // Validate if user has permission for selected panel
      const allowedPanels = {
        'empresa': ['empresa', 'rh', 'admin_empresa', 'colaborador'],
        'contabilidade': ['contabilidade', 'parceiro'],
        'representante': ['representante'],
        'ouvidoria': ['ouvidoria'],
        'admin': ['admin', 'superadmin']
      };
      
      const userRole = user.role?.toLowerCase();
      const selectedPanel = activeTab;
      
      // Check if user can access selected panel
      let canAccess = false;
      if (selectedPanel === 'empresa' && ['empresa', 'rh', 'admin', 'colaborador'].includes(userRole)) {
        canAccess = true;
      } else if (selectedPanel === 'contabilidade' && ['contabilidade', 'parceiro'].includes(userRole)) {
        canAccess = true;
      } else if (selectedPanel === 'representante' && userRole === 'representante') {
        canAccess = true;
      } else if (selectedPanel === 'ouvidoria' && userRole === 'ouvidoria') {
        canAccess = true;
      } else if (selectedPanel === 'admin' && ['admin', 'superadmin'].includes(userRole)) {
        canAccess = true;
      }
      
      if (!canAccess) {
        toast.error(`Usuário não tem permissão para acessar o ${tabs.find(t => t.id === selectedPanel)?.label}`);
        setLoading(false);
        return;
      }
      
      toast.success('Login realizado com sucesso!');
      
      // Redirect based on role
      setTimeout(() => {
        let targetPath = '/dashboard/empresa';
        if (userRole === 'admin' || userRole === 'superadmin') {
          targetPath = '/dashboard/admin';
        } else if (userRole === 'representante') {
          targetPath = '/dashboard/representante';
        } else if (userRole === 'contabilidade' || userRole === 'parceiro') {
          targetPath = '/dashboard/contabilidade';
        } else if (userRole === 'ouvidoria') {
          targetPath = '/dashboard/ouvidoria';
        } else if (userRole === 'colaborador') {
          targetPath = '/dashboard/colaborador';
        } else if (['rh', 'empresa'].includes(userRole)) {
          targetPath = '/dashboard/empresa';
        }
        
        window.location.href = targetPath;
      }, 100);
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Credenciais inválidas. Verifique email e senha.');
      setLoading(false);
    }
  };

  const currentTab = tabs.find(t => t.id === activeTab);

  return (
    <div className="min-h-screen bg-slate-900" data-testid="login-page">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo-nr1-social.png" alt="NR-1 SOCIAL" className="h-8 w-auto" />
              <span className="text-xl font-bold text-white">NR-1 SOCIAL</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link to="/criar-conta">
                <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-800">
                  Criar Conta
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>
      
      <div className="pt-12 pb-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Login</h1>
            <p className="text-slate-400">Selecione o painel e entre com suas credenciais</p>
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
            </div>

            {/* Login Form */}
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

                <form onSubmit={handleSubmit} className="space-y-6" data-testid="login-form">
                  <div>
                    <Label htmlFor="email" className="text-slate-300">E-mail</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="seu@email.com"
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
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        placeholder="••••••••"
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
                <div className="mt-6 pt-6 border-t border-slate-700 space-y-4">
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

export default Login;

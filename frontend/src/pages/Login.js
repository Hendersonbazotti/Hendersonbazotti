import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, Handshake, Users, Stethoscope, Shield } from 'lucide-react';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('empresa');
  const { login } = useAuth();
  const navigate = useNavigate();

  const tabs = [
    { id: 'empresa', label: 'Painel Empresa', icon: Building2, description: 'Acesso para RH e gestores' },
    { id: 'contabilidade', label: 'Painel Parceiro', icon: Handshake, description: 'Acesso para parceiros' },
    { id: 'representante', label: 'Painel Representante', icon: Users, description: 'Acesso para representantes comerciais' },
    { id: 'ouvidoria', label: 'Painel Ouvidoria', icon: Shield, description: 'Acesso para ouvidores' },
    { id: 'admin', label: 'Painel NR-1 SOCIAL', icon: Stethoscope, description: 'Acesso administrativo' },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const user = await login(email, password);
      toast.success('Login realizado com sucesso!');
      
      // Small delay to ensure state is updated
      setTimeout(() => {
        // Redirect based on role
        let targetPath = '/dashboard/empresa';
        if (user.role === 'admin') {
          targetPath = '/dashboard/admin';
        } else if (user.role === 'representante') {
          targetPath = '/dashboard/representante';
        } else if (user.role === 'contabilidade') {
          targetPath = '/dashboard/contabilidade';
        } else if (user.role === 'ouvidoria') {
          targetPath = '/dashboard/ouvidoria';
        } else if (user.role === 'colaborador') {
          targetPath = '/dashboard/colaborador';
        } else if (user.role === 'rh' || user.role === 'empresa') {
          targetPath = '/dashboard/empresa';
        }
        
        // Use window.location for more reliable redirect
        window.location.href = targetPath;
      }, 100);
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Credenciais inválidas. Tente novamente.');
      setLoading(false);
    }
  };

  const currentTab = tabs.find(t => t.id === activeTab);

  return (
    <div className="min-h-screen bg-slate-900" data-testid="login-page">
      <PublicNavbar />
      
      <div className="pt-24 pb-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Acessar Plataforma</h1>
            <p className="text-slate-400">Selecione o tipo de acesso e entre com suas credenciais</p>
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
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="mt-1 bg-slate-700 border-slate-600 text-white placeholder:text-slate-500"
                      data-testid="login-password-input"
                    />
                    <div className="text-right mt-1">
                      <Link 
                        to="/esqueci-senha" 
                        className="text-sm text-teal-400 hover:text-teal-300"
                        data-testid="forgot-password-link"
                      >
                        Esqueci minha senha
                      </Link>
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

                <div className="mt-6 pt-6 border-t border-slate-700">
                  <p className="text-sm text-slate-400 text-center">
                    Empresa ainda não cadastrada?{' '}
                    <Link to="/registrar" className="text-teal-400 hover:text-teal-300 font-semibold" data-testid="login-register-link">
                      Criar conta agora
                    </Link>
                  </p>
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

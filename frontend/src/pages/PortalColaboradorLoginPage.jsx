import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Building2, MapPin, Mail, Lock, User, Phone, Clock,
  LogIn, UserPlus, ArrowRight, Shield, Heart, CheckCircle2,
  AlertCircle, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import axios from 'axios';
import { NR1Logo } from '@/components/NR1Logo';

const API = process.env.REACT_APP_BACKEND_URL;

// Turnos disponíveis
const TURNOS = [
  'Manhã (06h - 14h)',
  'Tarde (14h - 22h)',
  'Noite (22h - 06h)',
  'Comercial (08h - 18h)',
  'Administrativo (09h - 18h)',
  'Flexível'
];

export default function PortalColaboradorLoginPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('login');
  const [loading, setLoading] = useState(false);
  
  // Login form
  const [loginData, setLoginData] = useState({
    empresa: '',
    cidade: '',
    email: '',
    senha: ''
  });
  
  // Cadastro form
  const [cadastroData, setCadastroData] = useState({
    nome_completo: '',
    celular: '',
    turno: '',
    empresa: '',
    cidade: '',
    email: '',
    senha: '',
    confirmar_senha: ''
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginData.empresa || !loginData.cidade || !loginData.email || !loginData.senha) {
      toast.error('Preencha todos os campos');
      return;
    }
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/api/portal-colaborador/login`, loginData);
      
      if (response.data.success) {
        // Salvar dados do colaborador no localStorage
        localStorage.setItem('portal_colaborador', JSON.stringify(response.data.colaborador));
        localStorage.setItem('portal_token', response.data.token);
        toast.success('Login realizado com sucesso!');
        navigate('/portal-colaborador/home');
      }
    } catch (error) {
      const msg = error.response?.data?.detail || 'Erro ao fazer login';
      if (msg.includes('pendente')) {
        toast.error('Seu cadastro ainda está pendente de aprovação pelo RH');
      } else if (msg.includes('não encontrado')) {
        toast.error('Colaborador não encontrado. Verifique os dados ou cadastre-se.');
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCadastro = async (e) => {
    e.preventDefault();
    
    // Validações
    if (!cadastroData.nome_completo || !cadastroData.celular || !cadastroData.turno ||
        !cadastroData.empresa || !cadastroData.cidade || !cadastroData.email || !cadastroData.senha) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    if (cadastroData.senha !== cadastroData.confirmar_senha) {
      toast.error('As senhas não coincidem');
      return;
    }
    
    if (cadastroData.senha.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres');
      return;
    }
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/api/portal-colaborador/cadastro`, cadastroData);
      
      if (response.data.success) {
        toast.success('Cadastro enviado com sucesso! Aguarde a aprovação do RH.');
        setActiveTab('login');
        setCadastroData({
          nome_completo: '',
          celular: '',
          turno: '',
          empresa: '',
          cidade: '',
          email: '',
          senha: '',
          confirmar_senha: ''
        });
      }
    } catch (error) {
      const msg = error.response?.data?.detail || 'Erro ao cadastrar';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/empresas" className="flex items-center gap-2">
            <img src="/logo-nr1-social.png" alt="NR-1 SOCIAL" className="h-8 w-auto" />
            <span className="text-lg font-bold text-white">NR-1 SOCIAL</span>
          </Link>
          <div className="text-slate-400 text-sm">
            Portal do Colaborador
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left - Info */}
          <div className="text-white space-y-6">
            <h1 className="text-4xl font-bold leading-tight">
              Portal do <span className="text-teal-400">Colaborador</span>
            </h1>
            <p className="text-xl text-slate-300">
              Acesse seu portal exclusivo para participar das avaliações de saúde ocupacional, 
              cadastrar familiares na telemedicina e muito mais.
            </p>
            
            <div className="space-y-4 pt-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-teal-500/20 rounded-lg">
                  <Shield className="w-5 h-5 text-teal-400" />
                </div>
                <div>
                  <h3 className="font-semibold">Avaliações NR-1</h3>
                  <p className="text-slate-400 text-sm">Participe das campanhas de saúde psicossocial da sua empresa</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="p-2 bg-rose-500/20 rounded-lg">
                  <Heart className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="font-semibold">Telemedicina para Família</h3>
                  <p className="text-slate-400 text-sm">Cadastre familiares com desconto em folha - Consultas 24h ilimitadas</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-500/20 rounded-lg">
                  <Clock className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h3 className="font-semibold">Atendimento 24/7</h3>
                  <p className="text-slate-400 text-sm">Consultas médicas ilimitadas, sem agendamento</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right - Form */}
          <Card className="bg-slate-800/50 border-slate-700 backdrop-blur-sm">
            <CardHeader className="text-center">
              <CardTitle className="text-white text-2xl">Acessar Portal</CardTitle>
              <CardDescription className="text-slate-400">
                Faça login ou cadastre-se para acessar
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="login" className="data-[state=active]:bg-teal-600">
                    <LogIn className="w-4 h-4 mr-2" />
                    Entrar
                  </TabsTrigger>
                  <TabsTrigger value="cadastro" className="data-[state=active]:bg-teal-600">
                    <UserPlus className="w-4 h-4 mr-2" />
                    Cadastrar
                  </TabsTrigger>
                </TabsList>

                {/* Login Tab */}
                <TabsContent value="login">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-slate-300">Nome da Empresa *</Label>
                        <div className="relative">
                          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            value={loginData.empresa}
                            onChange={(e) => setLoginData({...loginData, empresa: e.target.value})}
                            placeholder="Empresa Ltda"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="login-empresa"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-slate-300">Cidade *</Label>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            value={loginData.cidade}
                            onChange={(e) => setLoginData({...loginData, cidade: e.target.value})}
                            placeholder="São Paulo"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="login-cidade"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-slate-300">E-mail *</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input
                          type="email"
                          value={loginData.email}
                          onChange={(e) => setLoginData({...loginData, email: e.target.value})}
                          placeholder="seu@email.com"
                          className="pl-10 bg-slate-900 border-slate-600 text-white"
                          data-testid="login-email"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-slate-300">Senha *</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input
                          type="password"
                          value={loginData.senha}
                          onChange={(e) => setLoginData({...loginData, senha: e.target.value})}
                          placeholder="••••••••"
                          className="pl-10 bg-slate-900 border-slate-600 text-white"
                          data-testid="login-senha"
                        />
                      </div>
                    </div>
                    
                    <Button 
                      type="submit" 
                      className="w-full bg-teal-600 hover:bg-teal-700"
                      disabled={loading}
                      data-testid="login-btn"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <LogIn className="w-4 h-4 mr-2" />
                      )}
                      Entrar no Portal
                    </Button>
                  </form>
                </TabsContent>

                {/* Cadastro Tab */}
                <TabsContent value="cadastro">
                  <form onSubmit={handleCadastro} className="space-y-4">
                    <Alert className="bg-blue-500/10 border-blue-500/30">
                      <AlertCircle className="w-4 h-4 text-blue-400" />
                      <AlertDescription className="text-blue-300 text-sm">
                        Ao se cadastrar, você terá acesso às campanhas NR-1 e poderá cadastrar familiares na telemedicina com desconto em folha.
                      </AlertDescription>
                    </Alert>
                    
                    <div>
                      <Label className="text-slate-300">Nome Completo *</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input
                          value={cadastroData.nome_completo}
                          onChange={(e) => setCadastroData({...cadastroData, nome_completo: e.target.value})}
                          placeholder="João da Silva"
                          className="pl-10 bg-slate-900 border-slate-600 text-white"
                          data-testid="cadastro-nome"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-slate-300">Celular *</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            value={cadastroData.celular}
                            onChange={(e) => setCadastroData({...cadastroData, celular: e.target.value})}
                            placeholder="(11) 99999-8888"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="cadastro-celular"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-slate-300">Turno *</Label>
                        <Select 
                          value={cadastroData.turno} 
                          onValueChange={(v) => setCadastroData({...cadastroData, turno: v})}
                        >
                          <SelectTrigger className="bg-slate-900 border-slate-600 text-white" data-testid="cadastro-turno">
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            {TURNOS.map(t => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-slate-300">Nome da Empresa *</Label>
                        <div className="relative">
                          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            value={cadastroData.empresa}
                            onChange={(e) => setCadastroData({...cadastroData, empresa: e.target.value})}
                            placeholder="Empresa Ltda"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="cadastro-empresa"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-slate-300">Cidade *</Label>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            value={cadastroData.cidade}
                            onChange={(e) => setCadastroData({...cadastroData, cidade: e.target.value})}
                            placeholder="São Paulo"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="cadastro-cidade"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-slate-300">E-mail *</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input
                          type="email"
                          value={cadastroData.email}
                          onChange={(e) => setCadastroData({...cadastroData, email: e.target.value})}
                          placeholder="seu@email.com"
                          className="pl-10 bg-slate-900 border-slate-600 text-white"
                          data-testid="cadastro-email"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-slate-300">Senha *</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            type="password"
                            value={cadastroData.senha}
                            onChange={(e) => setCadastroData({...cadastroData, senha: e.target.value})}
                            placeholder="••••••••"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="cadastro-senha"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-slate-300">Confirmar Senha *</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            type="password"
                            value={cadastroData.confirmar_senha}
                            onChange={(e) => setCadastroData({...cadastroData, confirmar_senha: e.target.value})}
                            placeholder="••••••••"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="cadastro-confirmar-senha"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <Button 
                      type="submit" 
                      className="w-full bg-teal-600 hover:bg-teal-700"
                      disabled={loading}
                      data-testid="cadastro-btn"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <UserPlus className="w-4 h-4 mr-2" />
                      )}
                      Cadastrar e Aguardar Aprovação
                    </Button>
                    
                    <p className="text-slate-500 text-xs text-center">
                      Após o cadastro, o RH da sua empresa irá aprovar seu acesso.
                    </p>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto py-6 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>© 2026 NR-1 SOCIAL - Todos os direitos reservados</p>
          <p className="mt-1">
            <Link to="/privacidade-lgpd" className="hover:text-teal-400">Política de Privacidade</Link>
            {' • '}
            <Link to="/ajuda" className="hover:text-teal-400">Central de Ajuda</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}

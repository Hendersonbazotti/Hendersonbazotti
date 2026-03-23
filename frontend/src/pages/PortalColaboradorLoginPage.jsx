import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Building2, MapPin, Mail, Lock, User, Phone, Clock,
  LogIn, UserPlus, ArrowRight, Shield, Heart, CheckCircle2,
  AlertCircle, Loader2, Send, CreditCard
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
  
  // Solicitação de ativação form (sem senha!)
  const [solicitacaoData, setSolicitacaoData] = useState({
    empresa: '',
    cidade: '',
    nome_completo: '',
    cpf: '',
    whatsapp: '',
    email: ''
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginData.email || !loginData.senha) {
      toast.error('Preencha e-mail e senha');
      return;
    }
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/api/portal-colaborador/login`, {
        email: loginData.email,
        senha: loginData.senha,
        empresa: loginData.empresa || undefined,
        cidade: loginData.cidade || undefined
      });
      
      if (response.data.success) {
        // Salvar dados do colaborador no localStorage
        localStorage.setItem('portal_colaborador', JSON.stringify(response.data.colaborador));
        localStorage.setItem('portal_token', response.data.token);
        
        // Verificar se deve trocar senha
        if (response.data.must_change_password) {
          toast.info('Você precisa alterar sua senha antes de continuar');
          // Salvar flag e senha atual para a página de troca
          localStorage.setItem('portal_must_change_password', 'true');
          localStorage.setItem('portal_temp_password', loginData.senha);
          navigate('/portal-colaborador/alterar-senha');
        } else {
          toast.success('Login realizado com sucesso!');
          navigate('/portal-colaborador/home');
        }
      }
    } catch (error) {
      const msg = error.response?.data?.detail || 'Erro ao fazer login';
      if (msg.includes('pendente')) {
        toast.error('Seu cadastro ainda está pendente de aprovação pelo RH');
      } else if (msg.includes('não encontrado')) {
        toast.error('Colaborador não encontrado. Verifique o e-mail ou solicite ativação.');
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSolicitarAtivacao = async (e) => {
    e.preventDefault();
    
    // Validações
    if (!solicitacaoData.empresa || !solicitacaoData.cidade || !solicitacaoData.nome_completo ||
        !solicitacaoData.cpf || !solicitacaoData.whatsapp || !solicitacaoData.email) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    // Validar formato de email
    if (!solicitacaoData.email.includes('@')) {
      toast.error('E-mail inválido');
      return;
    }
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/api/portal-colaborador/solicitar-ativacao`, solicitacaoData);
      
      if (response.data.success) {
        toast.success('Solicitação enviada! Você receberá um e-mail com as instruções.');
        setActiveTab('login');
        setSolicitacaoData({
          empresa: '',
          cidade: '',
          nome_completo: '',
          cpf: '',
          whatsapp: '',
          email: ''
        });
      }
    } catch (error) {
      const msg = error.response?.data?.detail || 'Erro ao enviar solicitação';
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
          <Link to="/empresas" className="flex items-center">
            <NR1Logo />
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
                  <TabsTrigger value="solicitar" className="data-[state=active]:bg-amber-600">
                    <Send className="w-4 h-4 mr-2" />
                    Solicitar Ativação
                  </TabsTrigger>
                </TabsList>

                {/* Login Tab */}
                <TabsContent value="login">
                  <form onSubmit={handleLogin} className="space-y-4">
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

                    {/* Campos opcionais colapsados */}
                    <details className="text-slate-400 text-sm">
                      <summary className="cursor-pointer hover:text-teal-400 transition-colors">
                        Mais opções (se seu email existir em múltiplas empresas)
                      </summary>
                      <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t border-slate-700">
                        <div>
                          <Label className="text-slate-300 text-xs">Empresa</Label>
                          <div className="relative">
                            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <Input
                              value={loginData.empresa}
                              onChange={(e) => setLoginData({...loginData, empresa: e.target.value})}
                              placeholder="Opcional"
                              className="pl-10 bg-slate-900 border-slate-600 text-white text-sm"
                              data-testid="login-empresa"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-slate-300 text-xs">Cidade</Label>
                          <div className="relative">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <Input
                              value={loginData.cidade}
                              onChange={(e) => setLoginData({...loginData, cidade: e.target.value})}
                              placeholder="Opcional"
                              className="pl-10 bg-slate-900 border-slate-600 text-white text-sm"
                              data-testid="login-cidade"
                            />
                          </div>
                        </div>
                      </div>
                    </details>
                    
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

                {/* Solicitar Ativação Tab */}
                <TabsContent value="solicitar">
                  <form onSubmit={handleSolicitarAtivacao} className="space-y-4">
                    <Alert className="bg-amber-500/10 border-amber-500/30">
                      <AlertCircle className="w-4 h-4 text-amber-400" />
                      <AlertDescription className="text-amber-200 text-sm">
                        Se seus dados estiverem cadastrados no RH, você receberá por e-mail as credenciais para criar sua conta e acessar o Portal do Colaborador.
                        <br /><br />
                        Se os dados não baterem com o cadastro do RH, você receberá um e-mail informando que deve comparecer pessoalmente ao RH para confirmar sua identidade e atualizar seus dados antes de receber o convite.
                      </AlertDescription>
                    </Alert>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-slate-300">Nome da Empresa *</Label>
                        <div className="relative">
                          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            value={solicitacaoData.empresa}
                            onChange={(e) => setSolicitacaoData({...solicitacaoData, empresa: e.target.value})}
                            placeholder="Empresa Ltda"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="solicitacao-empresa"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-slate-300">Cidade *</Label>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            value={solicitacaoData.cidade}
                            onChange={(e) => setSolicitacaoData({...solicitacaoData, cidade: e.target.value})}
                            placeholder="São Paulo"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="solicitacao-cidade"
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-slate-300">Nome Completo *</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <Input
                          value={solicitacaoData.nome_completo}
                          onChange={(e) => setSolicitacaoData({...solicitacaoData, nome_completo: e.target.value})}
                          placeholder="João da Silva"
                          className="pl-10 bg-slate-900 border-slate-600 text-white"
                          data-testid="solicitacao-nome"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-slate-300">CPF *</Label>
                        <div className="relative">
                          <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            value={solicitacaoData.cpf}
                            onChange={(e) => setSolicitacaoData({...solicitacaoData, cpf: e.target.value})}
                            placeholder="000.000.000-00"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="solicitacao-cpf"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="text-slate-300">WhatsApp *</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <Input
                            value={solicitacaoData.whatsapp}
                            onChange={(e) => setSolicitacaoData({...solicitacaoData, whatsapp: e.target.value})}
                            placeholder="(11) 99999-8888"
                            className="pl-10 bg-slate-900 border-slate-600 text-white"
                            data-testid="solicitacao-whatsapp"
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
                          value={solicitacaoData.email}
                          onChange={(e) => setSolicitacaoData({...solicitacaoData, email: e.target.value})}
                          placeholder="seu@email.com"
                          className="pl-10 bg-slate-900 border-slate-600 text-white"
                          data-testid="solicitacao-email"
                        />
                      </div>
                    </div>
                    
                    <Button 
                      type="submit" 
                      className="w-full bg-amber-600 hover:bg-amber-700"
                      disabled={loading}
                      data-testid="solicitacao-btn"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <Send className="w-4 h-4 mr-2" />
                      )}
                      Enviar Solicitação
                    </Button>
                    
                    <p className="text-slate-500 text-xs text-center">
                      Você receberá um e-mail com as instruções em até 48 horas úteis.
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

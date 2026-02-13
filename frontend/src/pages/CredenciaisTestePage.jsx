import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Key, Copy, CheckCircle2, Shield, Building2, 
  Users, UserCog, Scale, MessageSquare, Lock, Eye, EyeOff,
  ExternalLink, Info, X, Sparkles, User
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const MASTER_PASSWORD = 'nr1social2024';

// Credenciais de teste (sem o Super Admin)
const TEST_CREDENTIALS = [
  {
    role: 'Empresa',
    icon: Building2,
    color: 'teal',
    description: 'Acesso ao painel da empresa contratante',
    credentials: [
      { email: 'empresa@teste.com', password: 'teste123', panel: 'Empresa' }
    ],
    features: ['Dashboard de riscos', 'Gestão de colaboradores', 'Relatórios NR-1', 'Ações automáticas'],
    loginUrl: '/login'
  },
  {
    role: 'Parceiro (Contabilidade)',
    icon: UserCog,
    color: 'amber',
    description: 'Acesso de parceiro contábil',
    credentials: [
      { email: 'contabilidade@teste.com', password: 'teste123', panel: 'Parceiro' }
    ],
    features: ['Clientes do escritório', 'Relatórios fiscais', 'Documentação', 'Gestão de clientes'],
    loginUrl: '/login'
  },
  {
    role: 'Representante',
    icon: Users,
    color: 'blue',
    description: 'Acesso de representante comercial',
    credentials: [
      { email: 'representante@teste.com', password: 'teste123', panel: 'Representante' }
    ],
    features: ['Clientes vinculados', 'Comissões', 'Indicações', 'Relatórios de vendas'],
    loginUrl: '/login'
  },
  {
    role: 'Ouvidoria',
    icon: MessageSquare,
    color: 'rose',
    description: 'Acesso ao canal de denúncias',
    credentials: [
      { email: 'ouvidoria@teste.com', password: 'teste123', panel: 'Ouvidoria' }
    ],
    features: ['Denúncias recebidas', 'Gestão de casos', 'Anonimato garantido', 'Relatórios'],
    loginUrl: '/login'
  },
  {
    role: 'Portal do Colaborador',
    icon: User,
    color: 'emerald',
    description: 'Acesso do colaborador à telemedicina e campanhas',
    credentials: [
      { email: 'joao.teste.portal@teste.com', password: 'senha123', panel: 'Portal Colaborador' }
    ],
    features: ['Telemedicina 24h', 'Responder campanhas', 'Certificados', 'Familiares'],
    loginUrl: '/portal-colaborador',
    extraInfo: 'Empresa: Teste Empresa | Cidade: Chapecó'
  },
  {
    role: 'Advogado',
    icon: Scale,
    color: 'purple',
    description: 'Acesso jurídico para advogados parceiros',
    credentials: [
      { email: 'advogado@teste.com', password: 'teste123', panel: 'Advogado' }
    ],
    features: ['Casos jurídicos', 'Documentação legal', 'Pareceres', 'Clientes'],
    loginUrl: '/login'
  }
];

// Limites do modo demonstração
const DEMO_LIMITS = {
  funcionarios: 20,
  campanhas: 3
};

export default function CredenciaisTestePage() {
  const navigate = useNavigate();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState({});
  const [copiedItem, setCopiedItem] = useState(null);
  const [showDemoModal, setShowDemoModal] = useState(false);

  const handleUnlock = (e) => {
    e.preventDefault();
    if (password === MASTER_PASSWORD) {
      setIsUnlocked(true);
      toast.success('Acesso liberado!');
    } else {
      toast.error('Senha incorreta');
    }
  };

  const copyToClipboard = (text, itemId) => {
    navigator.clipboard.writeText(text);
    setCopiedItem(itemId);
    toast.success('Copiado!');
    setTimeout(() => setCopiedItem(null), 2000);
  };

  const togglePasswordVisibility = (credId) => {
    setShowPasswords(prev => ({ ...prev, [credId]: !prev[credId] }));
  };

  const getColorClasses = (color) => {
    const colors = {
      teal: 'bg-teal-500/20 text-teal-400 border-teal-500/30',
      purple: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      blue: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      amber: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      rose: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
      emerald: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    };
    return colors[color] || colors.teal;
  };

  const getIconBgColor = (color) => {
    const colors = {
      teal: 'bg-teal-500/20',
      purple: 'bg-purple-500/20',
      blue: 'bg-blue-500/20',
      amber: 'bg-amber-500/20',
      rose: 'bg-rose-500/20',
      emerald: 'bg-emerald-500/20'
    };
    return colors[color] || colors.teal;
  };

  const getIconColor = (color) => {
    const colors = {
      teal: 'text-teal-400',
      purple: 'text-purple-400',
      blue: 'text-blue-400',
      amber: 'text-amber-400',
      rose: 'text-rose-400',
      emerald: 'text-emerald-400'
    };
    return colors[color] || colors.teal;
  };

  // Modal de Demonstração Fixo
  const DemoModal = () => (
    <div 
      className={`fixed left-0 top-0 h-full w-80 bg-slate-800 border-r border-slate-700 shadow-2xl z-50 transform transition-transform duration-300 ${showDemoModal ? 'translate-x-0' : '-translate-x-full'}`}
      data-testid="demo-modal"
    >
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span className="font-semibold text-white">Conheça o Sistema</span>
          </div>
          <button 
            onClick={() => setShowDemoModal(false)}
            className="text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content with scroll */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Info Banner */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
            <p className="text-amber-200 text-sm">
              <strong>Empresas de teste</strong> - Faça simulações sem compromisso!
            </p>
            <p className="text-amber-200/70 text-xs mt-1">
              Limite: {DEMO_LIMITS.funcionarios} funcionários, {DEMO_LIMITS.campanhas} campanhas
            </p>
          </div>

          {/* Credentials List */}
          {TEST_CREDENTIALS.map((item, idx) => (
            <div key={idx} className="bg-slate-900/50 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${getIconBgColor(item.color)}`}>
                  <item.icon className={`w-4 h-4 ${getIconColor(item.color)}`} />
                </div>
                <div>
                  <p className="text-white text-sm font-medium">{item.role}</p>
                  <Badge className={`${getColorClasses(item.color)} text-xs`}>
                    {item.credentials[0].panel}
                  </Badge>
                </div>
              </div>
              
              {item.extraInfo && (
                <p className="text-xs text-slate-400">{item.extraInfo}</p>
              )}
              
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between bg-slate-800 rounded px-2 py-1">
                  <span className="text-slate-400">Email:</span>
                  <div className="flex items-center gap-1">
                    <span className="text-white font-mono text-xs">{item.credentials[0].email}</span>
                    <button 
                      onClick={() => copyToClipboard(item.credentials[0].email, `modal-email-${idx}`)}
                      className="text-slate-400 hover:text-white"
                    >
                      {copiedItem === `modal-email-${idx}` ? (
                        <CheckCircle2 className="w-3 h-3 text-green-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between bg-slate-800 rounded px-2 py-1">
                  <span className="text-slate-400">Senha:</span>
                  <div className="flex items-center gap-1">
                    <span className="text-white font-mono text-xs">{item.credentials[0].password}</span>
                    <button 
                      onClick={() => copyToClipboard(item.credentials[0].password, `modal-pass-${idx}`)}
                      className="text-slate-400 hover:text-white"
                    >
                      {copiedItem === `modal-pass-${idx}` ? (
                        <CheckCircle2 className="w-3 h-3 text-green-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <Link to={item.loginUrl}>
                <Button size="sm" variant="outline" className="w-full text-xs border-slate-600 text-slate-300 hover:bg-slate-700">
                  <ExternalLink className="w-3 h-3 mr-1" />
                  Acessar {item.credentials[0].panel}
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // Tela de senha
  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        {/* Banner Fixo */}
        <button
          onClick={() => setShowDemoModal(true)}
          className="fixed left-0 top-1/2 -translate-y-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-4 rounded-r-xl shadow-lg z-40 hover:from-amber-600 hover:to-orange-600 transition-all"
          style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
          data-testid="demo-banner-btn"
        >
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Conheça o Sistema
          </span>
        </button>

        <DemoModal />

        <Card className="bg-slate-800 border-slate-700 w-full max-w-md">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="h-8 w-8 text-amber-400" />
            </div>
            <CardTitle className="text-white text-xl">Área Restrita</CardTitle>
            <CardDescription className="text-slate-400">
              Digite a senha para acessar as credenciais de teste
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="relative">
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite a senha..."
                  className="bg-slate-900 border-slate-700 text-white"
                  data-testid="password-input"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full bg-teal-600 hover:bg-teal-700"
                data-testid="unlock-btn"
              >
                <Key className="h-4 w-4 mr-2" />
                Desbloquear
              </Button>
              <Button 
                type="button"
                variant="ghost" 
                className="w-full text-slate-400"
                onClick={() => navigate(-1)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
            </form>
            
            <div className="mt-6 p-3 bg-slate-900/50 rounded-lg border border-slate-700">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-slate-500 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-slate-500">
                  Esta página contém credenciais de teste para demonstração da plataforma. 
                  O acesso é restrito a desenvolvedores e demonstradores autorizados.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Tela de credenciais (desbloqueada)
  return (
    <div className="min-h-screen bg-slate-900 p-4 lg:p-8">
      {/* Banner Fixo */}
      <button
        onClick={() => setShowDemoModal(true)}
        className="fixed left-0 top-1/2 -translate-y-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-3 py-4 rounded-r-xl shadow-lg z-40 hover:from-amber-600 hover:to-orange-600 transition-all"
        style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
        data-testid="demo-banner-btn"
      >
        <span className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          Conheça o Sistema
        </span>
      </button>

      <DemoModal />

      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button 
              onClick={() => navigate('/')}
              variant="ghost"
              className="text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Key className="h-6 w-6 text-amber-400" />
                Credenciais de Teste
              </h1>
              <p className="text-slate-400 text-sm">
                Use estas credenciais para testar a plataforma
              </p>
            </div>
          </div>
          <Button 
            onClick={() => navigate('/login')}
            className="bg-teal-600 hover:bg-teal-700"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Ir para Login
          </Button>
        </div>

        {/* Aviso - Demonstração */}
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 mb-8">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-amber-200 font-medium">Ambiente de Demonstração</p>
              <p className="text-amber-200/70 text-sm mt-1">
                Empresas de teste - você pode fazer simulações à vontade! 
                Limite: até {DEMO_LIMITS.funcionarios} funcionários e {DEMO_LIMITS.campanhas} campanhas por empresa de teste.
                Os dados podem ser resetados periodicamente.
              </p>
            </div>
          </div>
        </div>

        {/* Grid de Credenciais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {TEST_CREDENTIALS.map((item, idx) => (
            <Card key={idx} className="bg-slate-800 border-slate-700 hover:border-slate-600 transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${getIconBgColor(item.color)}`}>
                    <item.icon className={`h-6 w-6 ${getIconColor(item.color)}`} />
                  </div>
                  <div>
                    <CardTitle className="text-white text-lg">{item.role}</CardTitle>
                    <Badge className={`${getColorClasses(item.color)} text-xs mt-1`}>
                      {item.credentials[0].panel}
                    </Badge>
                  </div>
                </div>
                <CardDescription className="text-slate-400 text-sm mt-2">
                  {item.description}
                </CardDescription>
                {item.extraInfo && (
                  <p className="text-xs text-slate-500 mt-1">{item.extraInfo}</p>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {item.credentials.map((cred, credIdx) => {
                  const credId = `${idx}-${credIdx}`;
                  return (
                    <div key={credIdx} className="space-y-2">
                      {/* Email */}
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-900 rounded-lg px-3 py-2 text-sm">
                          <span className="text-slate-500 text-xs block">Email</span>
                          <span className="text-white font-mono">{cred.email}</span>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(cred.email, `email-${credId}`)}
                          className="text-slate-400 hover:text-white"
                        >
                          {copiedItem === `email-${credId}` ? (
                            <CheckCircle2 className="h-4 w-4 text-green-400" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      
                      {/* Senha */}
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-900 rounded-lg px-3 py-2 text-sm">
                          <span className="text-slate-500 text-xs block">Senha</span>
                          <span className="text-white font-mono">
                            {showPasswords[credId] ? cred.password : '••••••••'}
                          </span>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => togglePasswordVisibility(credId)}
                          className="text-slate-400 hover:text-white"
                        >
                          {showPasswords[credId] ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(cred.password, `pass-${credId}`)}
                          className="text-slate-400 hover:text-white"
                        >
                          {copiedItem === `pass-${credId}` ? (
                            <CheckCircle2 className="h-4 w-4 text-green-400" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}

                {/* Features */}
                <div className="pt-3 border-t border-slate-700">
                  <p className="text-slate-500 text-xs mb-2">Funcionalidades:</p>
                  <div className="flex flex-wrap gap-1">
                    {item.features.map((feat, fIdx) => (
                      <Badge key={fIdx} variant="outline" className="text-xs border-slate-600 text-slate-400">
                        {feat}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Login Button */}
                <Link to={item.loginUrl}>
                  <Button className="w-full bg-slate-700 hover:bg-slate-600 text-white mt-2">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Acessar {item.credentials[0].panel}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Key, Copy, CheckCircle2, Shield, Building2, 
  Users, UserCog, Scale, MessageSquare, Lock, Eye, EyeOff,
  ExternalLink, Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const MASTER_PASSWORD = 'nr1social2024';

const TEST_CREDENTIALS = [
  {
    role: 'Empresa',
    icon: Building2,
    color: 'teal',
    description: 'Acesso ao painel da empresa contratante',
    credentials: [
      { email: 'empresa@teste.com', password: 'teste123', panel: 'Empresa' }
    ],
    features: ['Dashboard de riscos', 'Gestão de colaboradores', 'Relatórios NR-1', 'Ações automáticas']
  },
  {
    role: 'Super Admin',
    icon: Shield,
    color: 'purple',
    description: 'Acesso total à plataforma NR-1 SOCIAL',
    credentials: [
      { email: 'admin@teste.com', password: 'teste123', panel: 'NR-1 SOCIAL' }
    ],
    features: ['Gestão de empresas', 'Configurações globais', 'Relatórios consolidados', 'Administração']
  },
  {
    role: 'Representante',
    icon: Users,
    color: 'blue',
    description: 'Acesso de representante comercial',
    credentials: [
      { email: 'representante@teste.com', password: 'teste123', panel: 'Representante' }
    ],
    features: ['Clientes vinculados', 'Comissões', 'Indicações', 'Relatórios de vendas']
  },
  {
    role: 'Contabilidade',
    icon: UserCog,
    color: 'amber',
    description: 'Acesso de parceiro contábil',
    credentials: [
      { email: 'contabilidade@teste.com', password: 'teste123', panel: 'Parceiro' }
    ],
    features: ['Clientes do escritório', 'Relatórios fiscais', 'Documentação', 'Gestão de clientes']
  },
  {
    role: 'Ouvidoria',
    icon: MessageSquare,
    color: 'rose',
    description: 'Acesso ao canal de denúncias',
    credentials: [
      { email: 'ouvidoria@teste.com', password: 'teste123', panel: 'Ouvidoria' }
    ],
    features: ['Denúncias recebidas', 'Gestão de casos', 'Anonimato garantido', 'Relatórios']
  },
  {
    role: 'Advogado',
    icon: Scale,
    color: 'emerald',
    description: 'Acesso jurídico para advogados parceiros',
    credentials: [
      { email: 'advogado@teste.com', password: 'teste123', panel: 'Advogado' }
    ],
    features: ['Casos jurídicos', 'Documentação legal', 'Pareceres', 'Clientes']
  }
];

export default function CredenciaisTestePage() {
  const navigate = useNavigate();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [password, setPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState({});
  const [copiedItem, setCopiedItem] = useState(null);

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

  // Tela de senha
  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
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

  // Tela de credenciais
  return (
    <div className="min-h-screen bg-slate-900 p-4 lg:p-8">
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

        {/* Aviso */}
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 mb-8">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-amber-200 font-medium">Ambiente de Demonstração</p>
              <p className="text-amber-200/70 text-sm mt-1">
                Estas credenciais são apenas para fins de teste e demonstração. 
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
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Portal do Colaborador */}
        <Card className="bg-slate-800 border-slate-700 mt-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Users className="h-5 w-5 text-teal-400" />
              Portal do Colaborador
            </CardTitle>
            <CardDescription className="text-slate-400">
              O portal do colaborador usa um sistema de login separado. Use os dados abaixo para testar:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-900 rounded-lg p-4">
                <p className="text-slate-500 text-xs mb-2">URL do Portal</p>
                <div className="flex items-center gap-2">
                  <code className="text-teal-400 text-sm flex-1">/portal-colaborador</code>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard('/portal-colaborador', 'portal-url')}
                    className="text-slate-400 hover:text-white"
                  >
                    {copiedItem === 'portal-url' ? (
                      <CheckCircle2 className="h-4 w-4 text-green-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
              <div className="bg-slate-900 rounded-lg p-4">
                <p className="text-slate-500 text-xs mb-2">Credencial de Teste</p>
                <div className="space-y-1 text-sm">
                  <p><span className="text-slate-500">Empresa:</span> <span className="text-white">Teste Empresa</span></p>
                  <p><span className="text-slate-500">Cidade:</span> <span className="text-white">Chapecó</span></p>
                  <p><span className="text-slate-500">Email:</span> <span className="text-white font-mono">joao.teste.portal@teste.com</span></p>
                  <p><span className="text-slate-500">Senha:</span> <span className="text-white font-mono">senha123</span></p>
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button 
                onClick={() => navigate('/portal-colaborador')}
                className="bg-teal-600 hover:bg-teal-700"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Acessar Portal do Colaborador
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

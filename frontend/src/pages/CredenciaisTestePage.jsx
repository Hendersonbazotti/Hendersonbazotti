import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Key, Copy, CheckCircle2, Shield, Building2, 
  Users, UserCog, Scale, MessageSquare, Lock, Eye, EyeOff,
  ExternalLink, Info, Sparkles, User, ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

const MASTER_PASSWORD = 'nr1social2024';

// Credenciais de teste (sem o Super Admin)
const TEST_CREDENTIALS = [
  {
    role: 'Empresa',
    icon: Building2,
    color: 'teal',
    bgColor: 'bg-teal-500/10',
    borderColor: 'border-teal-500/30',
    textColor: 'text-teal-400',
    description: 'Acesso ao painel da empresa contratante',
    email: 'empresa@teste.com',
    password: 'teste123',
    features: ['Dashboard de riscos', 'Gestão de colaboradores', 'Relatórios NR-1', 'Planos de ação'],
    loginUrl: '/login'
  },
  {
    role: 'Parceiro (Contabilidade)',
    icon: UserCog,
    color: 'amber',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
    textColor: 'text-amber-400',
    description: 'Acesso de parceiro contábil',
    email: 'contabilidade@teste.com',
    password: 'teste123',
    features: ['Clientes do escritório', 'Relatórios fiscais', 'Documentação'],
    loginUrl: '/login'
  },
  {
    role: 'Representante',
    icon: Users,
    color: 'blue',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
    textColor: 'text-blue-400',
    description: 'Acesso de representante comercial',
    email: 'representante@teste.com',
    password: 'teste123',
    features: ['Clientes vinculados', 'Comissões', 'Indicações'],
    loginUrl: '/login'
  },
  {
    role: 'Portal do Colaborador',
    icon: User,
    color: 'emerald',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/30',
    textColor: 'text-emerald-400',
    description: 'Acesso do colaborador à telemedicina e campanhas',
    email: 'joao.teste.portal@teste.com',
    password: 'senha123',
    features: ['Telemedicina 24h', 'Responder campanhas', 'Certificados', 'Familiares'],
    loginUrl: '/portal-colaborador',
    extraInfo: 'Empresa: Teste Empresa | Cidade: Chapecó'
  },
  {
    role: 'Ouvidoria',
    icon: MessageSquare,
    color: 'rose',
    bgColor: 'bg-rose-500/10',
    borderColor: 'border-rose-500/30',
    textColor: 'text-rose-400',
    description: 'Acesso ao canal de denúncias',
    email: 'ouvidoria@teste.com',
    password: 'teste123',
    features: ['Denúncias recebidas', 'Gestão de casos', 'Anonimato garantido'],
    loginUrl: '/login'
  },
  {
    role: 'Advogado',
    icon: Scale,
    color: 'purple',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
    textColor: 'text-purple-400',
    description: 'Acesso jurídico para advogados parceiros',
    email: 'advogado@teste.com',
    password: 'teste123',
    features: ['Casos jurídicos', 'Documentação legal', 'Pareceres'],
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

  const togglePasswordVisibility = (idx) => {
    setShowPasswords(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Tela de senha
  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col">
        <PublicNavbar />
        
        <main className="flex-1 flex items-center justify-center px-4 pt-20 pb-12">
          <div className="max-w-md w-full">
            <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 text-center">
              <div className="w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Lock className="h-8 w-8 text-amber-400" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">Área de Demonstração</h1>
              <p className="text-slate-400 mb-6">
                Digite a senha para acessar as credenciais de teste
              </p>
              
              <form onSubmit={handleUnlock} className="space-y-4">
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite a senha..."
                  className="bg-slate-900 border-slate-700 text-white text-center"
                  data-testid="password-input"
                />
                <Button 
                  type="submit" 
                  className="w-full bg-teal-600 hover:bg-teal-700"
                  data-testid="unlock-btn"
                >
                  <Key className="h-4 w-4 mr-2" />
                  Desbloquear
                </Button>
              </form>
              
              <div className="mt-6 p-4 bg-slate-900/50 rounded-lg border border-slate-700">
                <div className="flex items-start gap-2 text-left">
                  <Info className="h-4 w-4 text-slate-500 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-slate-500">
                    Esta página contém credenciais de teste para demonstração da plataforma. 
                    O acesso é restrito a desenvolvedores e demonstradores autorizados.
                  </p>
                </div>
              </div>
            </div>
            
            <Button 
              variant="ghost" 
              className="w-full mt-4 text-slate-400 hover:text-white"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </div>
        </main>
        
        <PublicFooter />
      </div>
    );
  }

  // Tela de credenciais (desbloqueada)
  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      <PublicNavbar />
      
      <main className="flex-1 pt-20 pb-12">
        <div className="max-w-6xl mx-auto px-4">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-full px-4 py-2 mb-6">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span className="text-amber-300 text-sm font-medium">Ambiente de Demonstração</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Credenciais de Teste
            </h1>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Use estas credenciais para testar a plataforma. Empresas de teste podem fazer simulações à vontade! 
              <span className="text-amber-400"> Limite: até {DEMO_LIMITS.funcionarios} funcionários e {DEMO_LIMITS.campanhas} campanhas.</span>
            </p>
          </div>

          {/* Aviso */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-8">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-amber-200 font-medium">Conheça o sistema por dentro!</p>
                <p className="text-amber-200/70 text-sm mt-1">
                  Estas são empresas de teste - você pode criar campanhas, cadastrar funcionários e ver como funcionam 
                  os relatórios, planos de ação e reavaliações. Os dados podem ser resetados periodicamente.
                </p>
              </div>
            </div>
          </div>

          {/* Grid de Credenciais */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TEST_CREDENTIALS.map((item, idx) => (
              <div 
                key={idx} 
                className={`${item.bgColor} border ${item.borderColor} rounded-xl p-6 hover:scale-[1.02] transition-transform`}
              >
                {/* Header do Card */}
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-12 h-12 ${item.bgColor} border ${item.borderColor} rounded-lg flex items-center justify-center`}>
                    <item.icon className={`h-6 w-6 ${item.textColor}`} />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">{item.role}</h3>
                    <p className="text-slate-400 text-xs">{item.description}</p>
                  </div>
                </div>
                
                {item.extraInfo && (
                  <p className="text-xs text-slate-500 mb-3 bg-slate-800/50 rounded px-2 py-1">
                    {item.extraInfo}
                  </p>
                )}

                {/* Credenciais */}
                <div className="space-y-2 mb-4">
                  {/* Email */}
                  <div className="flex items-center gap-2 bg-slate-900/50 rounded-lg px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <span className="text-slate-500 text-xs block">Email</span>
                      <span className="text-white font-mono text-sm truncate block">{item.email}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(item.email, `email-${idx}`)}
                      className="text-slate-400 hover:text-white h-8 w-8 p-0"
                    >
                      {copiedItem === `email-${idx}` ? (
                        <CheckCircle2 className="h-4 w-4 text-green-400" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  
                  {/* Senha */}
                  <div className="flex items-center gap-2 bg-slate-900/50 rounded-lg px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <span className="text-slate-500 text-xs block">Senha</span>
                      <span className="text-white font-mono text-sm">
                        {showPasswords[idx] ? item.password : '••••••••'}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => togglePasswordVisibility(idx)}
                      className="text-slate-400 hover:text-white h-8 w-8 p-0"
                    >
                      {showPasswords[idx] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => copyToClipboard(item.password, `pass-${idx}`)}
                      className="text-slate-400 hover:text-white h-8 w-8 p-0"
                    >
                      {copiedItem === `pass-${idx}` ? (
                        <CheckCircle2 className="h-4 w-4 text-green-400" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Features */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {item.features.map((feat, fIdx) => (
                    <span key={fIdx} className="text-xs text-slate-400 bg-slate-800/50 px-2 py-0.5 rounded">
                      {feat}
                    </span>
                  ))}
                </div>

                {/* Botão de Acesso */}
                <Link to={item.loginUrl}>
                  <Button className={`w-full ${item.bgColor} border ${item.borderColor} ${item.textColor} hover:bg-slate-800`}>
                    Acessar
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>

          {/* Botão Voltar */}
          <div className="text-center mt-12">
            <Button 
              variant="outline" 
              className="border-slate-700 text-slate-300 hover:bg-slate-800"
              onClick={() => navigate('/empresas')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para o Site
            </Button>
          </div>
        </div>
      </main>
      
      <PublicFooter />
    </div>
  );
}

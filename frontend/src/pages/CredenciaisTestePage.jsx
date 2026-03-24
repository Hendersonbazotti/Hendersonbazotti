import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Key, Copy, CheckCircle2, Shield, Building2, 
  Users, UserCog, Scale, MessageSquare, Eye, EyeOff,
  ExternalLink, Sparkles, User, ChevronRight, Play,
  ArrowLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';

// Credenciais PILOTO - Atualizado 24/03/2026
const TEST_CREDENTIALS = [
  {
    role: 'Empresa (LAR)',
    icon: Building2,
    color: 'teal',
    bgColor: 'bg-teal-500/10',
    borderColor: 'border-teal-500/30',
    textColor: 'text-teal-400',
    description: 'Painel completo da empresa contratante',
    email: 'admin@lar.ind.br',
    password: 'Lar@2026',
    features: ['Dashboard de riscos', 'Gestão de colaboradores', 'Relatórios NR-1', 'Planos de ação'],
    loginUrl: '/login',
    demoUrl: '/demo/empresa',
    panelName: 'Painel Empresa'
  },
  {
    role: 'Admin NR-1 Social',
    icon: Shield,
    color: 'red',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/30',
    textColor: 'text-red-400',
    description: 'Painel administrativo da plataforma',
    email: 'admin@nr1.social',
    password: 'Admin@2026',
    features: ['Gestão de empresas', 'Financeiro', 'Configurações', 'Relatórios gerais'],
    loginUrl: '/login',
    demoUrl: null,
    panelName: 'Painel Admin'
  },
  {
    role: 'Empresa Parceira',
    icon: UserCog,
    color: 'cyan',
    bgColor: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/30',
    textColor: 'text-cyan-400',
    description: 'Painel para Consultorias, SST, RH parceiras',
    email: 'parceira@nr1.social',
    password: 'Piloto@2026',
    features: ['Indicações', 'Comissões', 'Link de indicação', 'Materiais'],
    loginUrl: '/login',
    demoUrl: '/demo/empresa',
    panelName: 'Painel Empresa Parceira'
  },
  {
    role: 'Contabilidade',
    icon: UserCog,
    color: 'amber',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
    textColor: 'text-amber-400',
    description: 'Painel de parceiro contábil',
    email: 'contabilidade@nr1.social',
    password: 'Piloto@2026',
    features: ['Clientes do escritório', 'Relatórios fiscais', 'Documentação'],
    loginUrl: '/login',
    demoUrl: '/demo/contabilidade',
    panelName: 'Painel Contabilidade'
  },
  {
    role: 'Representante',
    icon: Users,
    color: 'blue',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
    textColor: 'text-blue-400',
    description: 'Painel de representante comercial',
    email: 'representante@nr1.social',
    password: 'Piloto@2026',
    features: ['Clientes vinculados', 'Comissões', 'Indicações'],
    loginUrl: '/login',
    demoUrl: '/demo/representante',
    panelName: 'Painel Representante'
  },
  {
    role: 'Portal do Colaborador',
    icon: User,
    color: 'emerald',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/30',
    textColor: 'text-emerald-400',
    description: 'Acesso do colaborador ao portal e telemedicina',
    email: 'colaborador@lar.ind.br',
    password: 'Piloto@2026',
    features: ['Telemedicina 24h', 'Responder campanhas', 'Certificados', 'Familiares'],
    loginUrl: '/portal-colaborador',
    demoUrl: '/demo/colaborador',
    extraInfo: 'Empresa: LAR Cooperativa | Cidade: Medianeira',
    panelName: 'Portal do Colaborador'
  },
  {
    role: 'Ouvidoria',
    icon: MessageSquare,
    color: 'rose',
    bgColor: 'bg-rose-500/10',
    borderColor: 'border-rose-500/30',
    textColor: 'text-rose-400',
    description: 'Canal de denúncias anônimas',
    email: 'ouvidoria@nr1.social',
    password: 'Piloto@2026',
    features: ['Denúncias recebidas', 'Gestão de casos', 'Anonimato garantido'],
    loginUrl: '/login',
    demoUrl: '/demo/ouvidoria',
    panelName: 'Painel Ouvidoria'
  },
  {
    role: 'Advogado',
    icon: Scale,
    color: 'purple',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
    textColor: 'text-purple-400',
    description: 'Painel jurídico para advogados',
    email: 'advogado@nr1.social',
    password: 'Piloto@2026',
    features: ['Casos jurídicos', 'Documentação legal', 'Pareceres'],
    loginUrl: '/login',
    demoUrl: '/demo/advogado',
    panelName: 'Painel Advogado'
  }
];

// Limites do modo demonstração
const DEMO_LIMITS = {
  funcionarios: 20,
  campanhas: 3
};

export default function CredenciaisTestePage() {
  const navigate = useNavigate();
  const [showPasswords, setShowPasswords] = useState({});
  const [copiedItem, setCopiedItem] = useState(null);

  const copyToClipboard = (text, itemId) => {
    navigator.clipboard.writeText(text);
    setCopiedItem(itemId);
    toast.success('Copiado!');
    setTimeout(() => setCopiedItem(null), 2000);
  };

  const togglePasswordVisibility = (idx) => {
    setShowPasswords(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleAccessDemo = (item) => {
    // Navegar para a demonstração interativa
    if (item.demoUrl) {
      navigate(item.demoUrl);
    } else {
      // Fallback: abrir login normal
      navigate(item.loginUrl);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      <PublicNavbar />
      
      <main className="flex-1 pt-20 pb-12">
        <div className="max-w-6xl mx-auto px-4">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-full px-4 py-2 mb-6">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span className="text-amber-300 text-sm font-medium">Conheça o Sistema por Dentro</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Demonstração Interativa
            </h1>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Clique em qualquer painel para entrar diretamente na demonstração. 
              <span className="text-teal-400"> Explore à vontade - são dados de teste!</span>
            </p>
          </div>

          {/* Aviso */}
          <div className="bg-teal-500/10 border border-teal-500/30 rounded-xl p-4 mb-8">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-teal-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-teal-200 font-medium">Ambiente 100% Seguro para Testes</p>
                <p className="text-teal-200/70 text-sm mt-1">
                  Estes são dados fictícios. Você pode criar campanhas, cadastrar funcionários e ver como funcionam 
                  os relatórios, planos de ação e reavaliações sem afetar dados reais.
                </p>
              </div>
            </div>
          </div>

          {/* Grid de Credenciais */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TEST_CREDENTIALS.map((item, idx) => (
              <div 
                key={idx} 
                className={`${item.bgColor} border ${item.borderColor} rounded-xl p-6 hover:scale-[1.02] transition-all cursor-pointer group`}
                onClick={() => handleAccessDemo(item)}
              >
                {/* Header do Card */}
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-12 h-12 ${item.bgColor} border ${item.borderColor} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform`}>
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
                      onClick={(e) => { e.stopPropagation(); copyToClipboard(item.email, `email-${idx}`); }}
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
                      onClick={(e) => { e.stopPropagation(); togglePasswordVisibility(idx); }}
                      className="text-slate-400 hover:text-white h-8 w-8 p-0"
                    >
                      {showPasswords[idx] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => { e.stopPropagation(); copyToClipboard(item.password, `pass-${idx}`); }}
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
                <Button className={`w-full bg-slate-800 hover:bg-slate-700 ${item.textColor} border ${item.borderColor}`}>
                  <Play className="h-4 w-4 mr-2" />
                  Entrar na Demonstração
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            ))}
          </div>

          {/* Info adicional */}
          <div className="mt-12 text-center">
            <p className="text-slate-500 text-sm mb-4">
              Ou se preferir, faça login manualmente com as credenciais acima
            </p>
            <div className="flex justify-center gap-4">
              <Link to="/login">
                <Button variant="outline" className="border-slate-700 text-slate-300">
                  <Building2 className="h-4 w-4 mr-2" />
                  Login Empresa
                </Button>
              </Link>
              <Link to="/portal-colaborador">
                <Button variant="outline" className="border-slate-700 text-slate-300">
                  <User className="h-4 w-4 mr-2" />
                  Portal Colaborador
                </Button>
              </Link>
            </div>
          </div>

          {/* Botão Voltar */}
          <div className="text-center mt-8">
            <Button 
              variant="ghost" 
              className="text-slate-400 hover:text-white"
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

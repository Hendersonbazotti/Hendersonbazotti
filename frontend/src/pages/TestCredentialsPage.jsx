import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Key, ArrowLeft, Copy, Check, Building2, Users, 
  Briefcase, HeadphonesIcon, UserCircle, Shield,
  ExternalLink, Eye, EyeOff, Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

const TEST_ACCOUNTS = [
  {
    id: 'admin',
    icon: Shield,
    color: 'bg-red-500',
    title: 'Administrador Master',
    email: 'admin@teste.com',
    password: 'teste123',
    dashboardPath: '/dashboard/admin',
    description: 'Acesso total à plataforma. Gerencia empresas, usuários, configurações globais, CRM, comissões, relatórios administrativos.',
    features: [
      'Dashboard administrativo completo',
      'Cadastro e gestão de empresas',
      'Gestão de usuários e permissões',
      'CRM e leads',
      'Relatórios financeiros',
      'Configurações globais'
    ]
  },
  {
    id: 'empresa',
    icon: Building2,
    color: 'bg-teal-500',
    title: 'RH / Empresa',
    email: 'empresa@teste.com',
    password: 'teste123',
    dashboardPath: '/dashboard/empresa',
    description: 'Painel da empresa para RH. Gerencia campanhas NR-1, visualiza resultados, plano de ação, setores, colaboradores.',
    features: [
      'Dashboard da empresa',
      'Criar e gerenciar campanhas NR-1',
      'Visualizar resultados e relatórios',
      'Gestão de setores e turnos',
      'Plano de ação NR-1',
      'Canal de denúncias (Ouvidoria)',
      'Políticas e comunicados',
      'Módulo de telepsicologia'
    ]
  },
  {
    id: 'contabilidade',
    icon: Briefcase,
    color: 'bg-blue-500',
    title: 'Contabilidade / Parceiro',
    email: 'contabilidade@teste.com',
    password: 'teste123',
    dashboardPath: '/dashboard/contabilidade',
    description: 'Painel para contadores e parceiros. Gerencia clientes (empresas), acompanha status de conformidade NR-1.',
    features: [
      'Dashboard de parceiro',
      'Lista de clientes/empresas',
      'Status de conformidade por empresa',
      'Comissões e relatórios',
      'Indicação de novas empresas'
    ]
  },
  {
    id: 'representante',
    icon: Users,
    color: 'bg-purple-500',
    title: 'Representante Comercial',
    email: 'representante@teste.com',
    password: 'teste123',
    dashboardPath: '/dashboard/representante',
    description: 'Painel para representantes comerciais. Acompanha indicações, comissões, leads.',
    features: [
      'Dashboard de vendas',
      'Leads e indicações',
      'Comissões e pagamentos',
      'Relatórios de performance'
    ]
  },
  {
    id: 'ouvidoria',
    icon: HeadphonesIcon,
    color: 'bg-amber-500',
    title: 'Ouvidoria',
    email: 'ouvidoria@teste.com',
    password: 'teste123',
    dashboardPath: '/dashboard/ouvidoria',
    description: 'Painel de gestão de denúncias (Canal de Denúncias). Recebe e trata denúncias anônimas ou identificadas.',
    features: [
      'Dashboard de denúncias',
      'Lista de denúncias recebidas',
      'Gestão de status (pendente, em análise, concluído)',
      'Comunicação com denunciante',
      'Relatórios de ouvidoria'
    ]
  },
  {
    id: 'colaborador',
    icon: UserCircle,
    color: 'bg-green-500',
    title: 'Colaborador',
    email: 'colaborador@teste.com',
    password: 'teste123',
    dashboardPath: '/dashboard/colaborador',
    description: 'Portal do colaborador. Visualiza políticas, eventos, consultas de telepsicologia agendadas.',
    features: [
      'Portal do colaborador',
      'Políticas pendentes de aceite',
      'Eventos e presenças',
      'Consultas de telepsicologia',
      'Histórico de participações'
    ]
  }
];

// Demo Mode Special Account
const DEMO_ACCOUNT = {
  id: 'demo',
  icon: Eye,
  color: 'bg-gradient-to-r from-purple-500 to-pink-500',
  title: 'MODO DEMO GUIADA',
  email: 'rh@testeguiado.demo',
  password: 'demo123',
  dashboardPath: '/empresa/nr1/campanhas',
  description: 'Empresa "Teste Guiado" com 10 setores e 135 colaboradores fictícios. Permite simular campanhas NR-1 com respostas automáticas.',
  features: [
    '10 setores pré-configurados',
    '135 colaboradores fictícios',
    'Simulador de 10 celulares',
    'Configuração de perfil de risco por setor',
    'Respostas automáticas a cada 4 segundos',
    'Relatórios reais gerados'
  ]
};

export default function TestCredentialsPage() {
  const navigate = useNavigate();
  const [showPasswords, setShowPasswords] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [isCreatingAccounts, setIsCreatingAccounts] = useState(false);
  const [accountsReady, setAccountsReady] = useState(false);

  // Create test accounts on page load
  useEffect(() => {
    const createTestAccounts = async () => {
      setIsCreatingAccounts(true);
      try {
        const API = process.env.REACT_APP_BACKEND_URL;
        const response = await axios.post(`${API}/api/auth/create-test-accounts`);
        if (response.data.status === 'created') {
          toast.success('Contas de teste criadas com sucesso!');
        }
        setAccountsReady(true);
      } catch (error) {
        console.error('Error creating test accounts:', error);
        // Even if there's an error, accounts might already exist
        setAccountsReady(true);
      } finally {
        setIsCreatingAccounts(false);
      }
    };

    createTestAccounts();
  }, []);

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Copiado!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openDashboard = (path, email, password) => {
    // Store credentials temporarily for auto-login (optional)
    sessionStorage.setItem('test_email', email);
    sessionStorage.setItem('test_password', password);
    
    // Navigate to login page
    navigate('/login');
    toast.info(`Use: ${email} / ${password}`);
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Loading overlay */}
      {isCreatingAccounts && (
        <div className="fixed inset-0 bg-slate-900/80 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-lg p-6 flex items-center gap-4">
            <Loader2 className="h-6 w-6 animate-spin text-teal-400" />
            <span className="text-white">Preparando contas de teste...</span>
          </div>
        </div>
      )}
      
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 py-4">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              onClick={() => navigate(-1)}
              className="text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                <Key className="h-5 w-5 text-teal-400" />
                Credenciais de Teste
              </h1>
              <p className="text-slate-400 text-sm">Contas para testar cada painel da plataforma</p>
            </div>
          </div>
          
          <Button
            variant="outline"
            onClick={() => setShowPasswords(!showPasswords)}
            className="border-slate-600"
          >
            {showPasswords ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
            {showPasswords ? 'Ocultar Senhas' : 'Mostrar Senhas'}
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Important Notice */}
        <Card className="mb-8 border-amber-500/30 bg-amber-500/10">
          <CardContent className="py-4">
            <p className="text-amber-200">
              <strong>⚠️ Atenção:</strong> Estas são contas de teste. Todas usam a senha <code className="bg-slate-700 px-2 py-0.5 rounded">teste123</code> (exceto Demo que usa <code className="bg-slate-700 px-2 py-0.5 rounded">demo123</code>).
              Use-as para explorar as funcionalidades de cada painel.
            </p>
          </CardContent>
        </Card>

        {/* Demo Mode Card - Highlighted */}
        <Card className="mb-8 border-2 border-purple-500/50 bg-gradient-to-r from-purple-900/30 to-pink-900/30">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${DEMO_ACCOUNT.color}`}>
                  <DEMO_ACCOUNT.icon className="h-6 w-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-white flex items-center gap-2">
                    {DEMO_ACCOUNT.title}
                    <Badge className="bg-purple-500">ESPECIAL</Badge>
                  </CardTitle>
                  <CardDescription className="text-purple-200">
                    Simulador completo de campanhas NR-1
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-slate-300 mb-4">{DEMO_ACCOUNT.description}</p>
            
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <div className="bg-slate-800/50 rounded-lg p-3">
                <span className="text-slate-400 text-sm">Email:</span>
                <div className="flex items-center justify-between mt-1">
                  <code className="text-purple-300">{DEMO_ACCOUNT.email}</code>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(DEMO_ACCOUNT.email, 'demo-email')}
                  >
                    {copiedId === 'demo-email' ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-3">
                <span className="text-slate-400 text-sm">Senha:</span>
                <div className="flex items-center justify-between mt-1">
                  <code className="text-purple-300">{showPasswords ? DEMO_ACCOUNT.password : '••••••'}</code>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(DEMO_ACCOUNT.password, 'demo-pass')}
                  >
                    {copiedId === 'demo-pass' ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>
            
            <div className="mb-4">
              <p className="text-slate-400 text-sm mb-2">Funcionalidades:</p>
              <div className="flex flex-wrap gap-2">
                {DEMO_ACCOUNT.features.map((feature, idx) => (
                  <Badge key={idx} variant="outline" className="border-purple-500/50 text-purple-300">
                    {feature}
                  </Badge>
                ))}
              </div>
            </div>
            
            <Button
              onClick={() => openDashboard(DEMO_ACCOUNT.dashboardPath, DEMO_ACCOUNT.email, DEMO_ACCOUNT.password)}
              className="w-full bg-purple-600 hover:bg-purple-700"
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Acessar Modo Demo
            </Button>
          </CardContent>
        </Card>

        {/* Regular Test Accounts */}
        <h2 className="text-xl font-bold text-white mb-4">Contas por Painel</h2>
        
        <div className="grid md:grid-cols-2 gap-6">
          {TEST_ACCOUNTS.map((account) => (
            <Card key={account.id} className="bg-slate-800 border-slate-700">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-lg ${account.color}`}>
                    <account.icon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-white">{account.title}</CardTitle>
                    <CardDescription>{account.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 mb-4">
                  <div className="bg-slate-700/50 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-slate-400 text-xs">Email:</span>
                        <p className="text-white font-mono text-sm">{account.email}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyToClipboard(account.email, `${account.id}-email`)}
                      >
                        {copiedId === `${account.id}-email` ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                  
                  <div className="bg-slate-700/50 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-slate-400 text-xs">Senha:</span>
                        <p className="text-white font-mono text-sm">
                          {showPasswords ? account.password : '••••••••'}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyToClipboard(account.password, `${account.id}-pass`)}
                      >
                        {copiedId === `${account.id}-pass` ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                </div>
                
                <div className="mb-4">
                  <p className="text-slate-400 text-xs mb-2">Funcionalidades:</p>
                  <ul className="text-slate-300 text-sm space-y-1">
                    {account.features.slice(0, 4).map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <span className="w-1 h-1 bg-teal-400 rounded-full"></span>
                        {feature}
                      </li>
                    ))}
                    {account.features.length > 4 && (
                      <li className="text-slate-500 text-xs">
                        + {account.features.length - 4} mais...
                      </li>
                    )}
                  </ul>
                </div>
                
                <Button
                  onClick={() => openDashboard(account.dashboardPath, account.email, account.password)}
                  variant="outline"
                  className="w-full border-slate-600 hover:bg-slate-700"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Ir para Login
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Reference */}
        <Card className="mt-8 bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Referência Rápida</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left py-2 px-3 text-slate-400">Painel</th>
                    <th className="text-left py-2 px-3 text-slate-400">Email</th>
                    <th className="text-left py-2 px-3 text-slate-400">Senha</th>
                    <th className="text-left py-2 px-3 text-slate-400">Caminho</th>
                  </tr>
                </thead>
                <tbody>
                  {TEST_ACCOUNTS.map((acc) => (
                    <tr key={acc.id} className="border-b border-slate-700/50">
                      <td className="py-2 px-3 text-white">{acc.title}</td>
                      <td className="py-2 px-3 font-mono text-teal-400">{acc.email}</td>
                      <td className="py-2 px-3 font-mono text-slate-300">
                        {showPasswords ? acc.password : '••••••'}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-400 text-xs">{acc.dashboardPath}</td>
                    </tr>
                  ))}
                  <tr className="bg-purple-900/20">
                    <td className="py-2 px-3 text-purple-300 font-medium">Demo Guiada</td>
                    <td className="py-2 px-3 font-mono text-purple-400">{DEMO_ACCOUNT.email}</td>
                    <td className="py-2 px-3 font-mono text-purple-300">
                      {showPasswords ? DEMO_ACCOUNT.password : '••••••'}
                    </td>
                    <td className="py-2 px-3 font-mono text-purple-400 text-xs">{DEMO_ACCOUNT.dashboardPath}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

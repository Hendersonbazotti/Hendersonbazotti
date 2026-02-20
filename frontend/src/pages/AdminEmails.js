import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  Mail, LogOut, CheckCircle2, XCircle, Clock, Send, 
  Globe, Server, Settings, RefreshCw, FileText, Shield,
  Copy, ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AdminEmails() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [emailConfig, setEmailConfig] = useState(null);
  const [domainInfo, setDomainInfo] = useState(null);
  const [emailLogs, setEmailLogs] = useState([]);
  const [acceptanceLogs, setAcceptanceLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('config');

  useEffect(() => {
    if (user?.role !== 'admin' && user?.role !== 'super_admin') {
      navigate('/login');
      return;
    }
    fetchData();
  }, [user]);

  const fetchData = async () => {
    try {
      const [configRes, domainRes, logsRes, acceptanceRes] = await Promise.all([
        axios.get(`${API}/email/config-status`),
        axios.get(`${API}/config/domain-info`),
        axios.get(`${API}/email/logs?limit=20`),
        axios.get(`${API}/aceite/logs?limit=20`)
      ]);
      setEmailConfig(configRes.data);
      setDomainInfo(domainRes.data);
      setEmailLogs(logsRes.data);
      setAcceptanceLogs(acceptanceRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado!');
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'sent': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-yellow-500" />;
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString('pt-BR');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <RefreshCw className="w-8 h-8 animate-spin text-teal-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="admin-emails">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">NR-1 SOCIAL</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">Dashboard</Link>
            <Link to="/relatorios" className="block px-4 py-2 hover:bg-slate-800 rounded">Relatorios</Link>
            <Link to="/admin/treinamentos" className="block px-4 py-2 hover:bg-slate-800 rounded">Treinamentos</Link>
            <Link to="/inadimplencia" className="block px-4 py-2 hover:bg-slate-800 rounded">Inadimplencia</Link>
            <Link to="/resgates" className="block px-4 py-2 hover:bg-slate-800 rounded">Resgates</Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">Emails</a>
            <Link to="/configuracoes" className="block px-4 py-2 hover:bg-slate-800 rounded">Configuracoes</Link>
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded">Home Publica</Link>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
          </div>
          <Button onClick={logout} variant="outline" className="w-full text-white border-slate-700 hover:bg-slate-800">
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-semibold text-slate-900">Emails & Dominio</h2>
          <p className="text-slate-600">Configuracao de emails transacionais e dominio proprio</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { id: 'config', label: 'Configuracao', icon: Settings },
            { id: 'domain', label: 'Dominio', icon: Globe },
            { id: 'logs', label: 'Logs de Email', icon: Mail },
            { id: 'aceites', label: 'Logs de Aceite', icon: Shield }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                activeTab === tab.id 
                  ? 'bg-teal-500 text-white' 
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab: Configuracao */}
        {activeTab === 'config' && (
          <div className="space-y-6">
            {/* Status Card */}
            <div className={`p-6 rounded-xl border ${emailConfig?.configured ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
              <div className="flex items-center gap-3 mb-4">
                {emailConfig?.configured ? (
                  <CheckCircle2 className="w-8 h-8 text-green-500" />
                ) : (
                  <XCircle className="w-8 h-8 text-yellow-500" />
                )}
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {emailConfig?.configured ? 'SMTP Configurado' : 'SMTP Nao Configurado'}
                  </h3>
                  <p className="text-sm text-slate-600">
                    {emailConfig?.configured 
                      ? 'O sistema de emails esta pronto para uso.' 
                      : 'Configure as variaveis de ambiente para habilitar o envio de emails.'}
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mt-4">
                <div className="bg-white/50 p-4 rounded-lg">
                  <p className="text-xs text-slate-500 mb-1">SMTP Host</p>
                  <p className="font-mono text-sm">{emailConfig?.smtp_host}</p>
                </div>
                <div className="bg-white/50 p-4 rounded-lg">
                  <p className="text-xs text-slate-500 mb-1">Email de Origem</p>
                  <p className="font-mono text-sm">{emailConfig?.from_address}</p>
                </div>
                <div className="bg-white/50 p-4 rounded-lg">
                  <p className="text-xs text-slate-500 mb-1">Email de Suporte</p>
                  <p className="font-mono text-sm">{emailConfig?.support_email}</p>
                </div>
                <div className="bg-white/50 p-4 rounded-lg">
                  <p className="text-xs text-slate-500 mb-1">URL do App</p>
                  <p className="font-mono text-sm truncate">{emailConfig?.app_url}</p>
                </div>
              </div>
            </div>

            {/* Variaveis de Ambiente */}
            <div className="bg-white p-6 rounded-xl border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Server className="w-5 h-5" />
                Variaveis de Ambiente Necessarias
              </h3>
              <div className="bg-slate-900 text-slate-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
                <pre>{`# Arquivo: /app/backend/.env

# SMTP - Email Transacional
SMTP_HOST="smtp.seuservidor.com"
SMTP_PORT="587"
SMTP_USER="seu-usuario@email.com"
SMTP_PASS="sua-senha-smtp"
EMAIL_FROM_NAME="NR-1 SOCIAL"
EMAIL_FROM_ADDRESS="noreply@seudominio.com.br"
SUPPORT_EMAIL="suporte@seudominio.com.br"

# URL do App (dominio proprio)
APP_URL="https://riscopsico.seudominio.com.br"`}</pre>
              </div>
              <p className="text-sm text-slate-500 mt-3">
                Apos configurar, reinicie o servidor para aplicar as mudancas.
              </p>
            </div>

            {/* Templates Disponiveis */}
            <div className="bg-white p-6 rounded-xl border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Templates de Email Disponiveis
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                {[
                  { id: 'lead_confirmacao', name: 'A) Confirmacao de Lead', desc: 'Recebemos seu pedido - enviado apos cadastro de lead empresa' },
                  { id: 'lgpd_consent', name: 'B) Aceite LGPD', desc: 'Link para confirmar consentimento de contato' },
                  { id: 'contrato_contabilidade', name: 'C) Contrato Contabilidade', desc: 'Aceite de contrato de parceria com token unico' },
                  { id: 'contrato_representante', name: 'D) Contrato Representante', desc: 'Aceite de contrato de representante com token unico' },
                  { id: 'convite_empresa', name: 'E) Convite Empresa-RH', desc: 'Credenciais de acesso com senha temporaria' },
                  { id: 'followup', name: 'F) Follow-up Automatico', desc: 'Lembrete de retorno para leads' }
                ].map(template => (
                  <div key={template.id} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <p className="font-semibold text-slate-800">{template.name}</p>
                    <p className="text-sm text-slate-500">{template.desc}</p>
                    <code className="text-xs text-teal-600 mt-2 block">template_type: "{template.id}"</code>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab: Dominio */}
        {activeTab === 'domain' && (
          <div className="space-y-6">
            {/* URL Atual */}
            <div className="bg-white p-6 rounded-xl border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Globe className="w-5 h-5" />
                URL Atual do Aplicativo
              </h3>
              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg">
                <code className="flex-1 text-sm font-mono">{domainInfo?.current_app_url}</code>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => copyToClipboard(domainInfo?.current_app_url)}
                >
                  <Copy className="w-4 h-4" />
                </Button>
                <a href={domainInfo?.current_app_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm">
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </a>
              </div>
            </div>

            {/* Instrucoes */}
            <div className="bg-white p-6 rounded-xl border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                {domainInfo?.instructions?.title}
              </h3>
              <ol className="space-y-3">
                {domainInfo?.instructions?.steps?.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="flex-shrink-0 w-6 h-6 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center text-sm font-medium">
                      {idx + 1}
                    </span>
                    <span className="text-slate-700">{step.replace(/^\d+\.\s*/, '')}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Registro DNS */}
            <div className="bg-white p-6 rounded-xl border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Registro DNS Necessario</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-4 text-slate-600">Tipo</th>
                      <th className="text-left py-2 px-4 text-slate-600">Nome</th>
                      <th className="text-left py-2 px-4 text-slate-600">Valor</th>
                      <th className="text-left py-2 px-4 text-slate-600">TTL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {domainInfo?.instructions?.dns_records?.map((record, idx) => (
                      <tr key={idx} className="border-b">
                        <td className="py-3 px-4 font-mono text-teal-600">{record.type}</td>
                        <td className="py-3 px-4 font-mono">{record.name}</td>
                        <td className="py-3 px-4 font-mono">{record.value}</td>
                        <td className="py-3 px-4">{record.ttl}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-slate-500 mt-4">
                <strong>SSL:</strong> {domainInfo?.instructions?.ssl}
              </p>
            </div>
          </div>
        )}

        {/* Tab: Logs de Email */}
        {activeTab === 'logs' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Ultimos Emails Enviados</h3>
              <Button variant="outline" size="sm" onClick={fetchData}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Atualizar
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b">
                    <th className="text-left py-3 px-4 text-slate-600">Status</th>
                    <th className="text-left py-3 px-4 text-slate-600">Destinatario</th>
                    <th className="text-left py-3 px-4 text-slate-600">Template</th>
                    <th className="text-left py-3 px-4 text-slate-600">Assunto</th>
                    <th className="text-left py-3 px-4 text-slate-600">Data</th>
                  </tr>
                </thead>
                <tbody>
                  {emailLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        Nenhum email enviado ainda.
                      </td>
                    </tr>
                  ) : (
                    emailLogs.map((log, idx) => (
                      <tr key={idx} className="border-b hover:bg-slate-50">
                        <td className="py-3 px-4">{getStatusIcon(log.status)}</td>
                        <td className="py-3 px-4">
                          <p className="font-medium">{log.to_name || '-'}</p>
                          <p className="text-xs text-slate-500">{log.to_email}</p>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-1 bg-slate-100 rounded text-xs font-mono">
                            {log.template_type}
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-xs truncate">{log.subject}</td>
                        <td className="py-3 px-4 text-slate-500">{formatDate(log.created_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab: Logs de Aceite */}
        {activeTab === 'aceites' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">Logs de Aceites (LGPD/Contratos)</h3>
              <Button variant="outline" size="sm" onClick={fetchData}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Atualizar
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b">
                    <th className="text-left py-3 px-4 text-slate-600">Tipo</th>
                    <th className="text-left py-3 px-4 text-slate-600">Email</th>
                    <th className="text-left py-3 px-4 text-slate-600">IP</th>
                    <th className="text-left py-3 px-4 text-slate-600">User Agent</th>
                    <th className="text-left py-3 px-4 text-slate-600">Data/Hora</th>
                  </tr>
                </thead>
                <tbody>
                  {acceptanceLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        Nenhum aceite registrado ainda.
                      </td>
                    </tr>
                  ) : (
                    acceptanceLogs.map((log, idx) => (
                      <tr key={idx} className="border-b hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            log.token_type === 'lgpd_consent' 
                              ? 'bg-green-100 text-green-700'
                              : log.token_type?.includes('contabilidade')
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-purple-100 text-purple-700'
                          }`}>
                            {log.token_type}
                          </span>
                        </td>
                        <td className="py-3 px-4">{log.email}</td>
                        <td className="py-3 px-4 font-mono text-xs">{log.ip_address}</td>
                        <td className="py-3 px-4 max-w-xs truncate text-xs text-slate-500">{log.user_agent}</td>
                        <td className="py-3 px-4 text-slate-500">{formatDate(log.accepted_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminEmails;

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  Zap, Clock, Play, RefreshCw, Mail, CheckCircle2,
  Calendar, Users, LogOut, BarChart3, AlertTriangle,
  History, Send, FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AutomationPage() {
  const { user, logout } = useAuth();
  const [status, setStatus] = useState(null);
  const [executionHistory, setExecutionHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statusRes, historyRes] = await Promise.all([
        axios.get(`${API}/automation/status`),
        axios.get(`${API}/automation/history`).catch(() => ({ data: [] }))
      ]);
      setStatus(statusRes.data);
      setExecutionHistory(historyRes.data || []);
    } catch (error) {
      console.error('Error fetching automation data:', error);
    } finally {
      setLoading(false);
    }
  };

  const runAutomation = async () => {
    setRunning(true);
    try {
      const response = await axios.post(`${API}/automation/run-followups`);
      const results = response.data.results || {};
      const sent = (results.followup_3_days?.sent || 0) + (results.followup_7_days_discount?.sent || 0);
      toast.success(`Automação executada! ${sent} emails enviados.`);
      fetchData();
    } catch (error) {
      console.error('Error running automation:', error);
      toast.error('Erro ao executar automação');
    } finally {
      setRunning(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString('pt-BR');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="automation-page">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 flex-1 overflow-y-auto">
          <h1 className="text-xl font-bold mb-8">NR-1 SOCIAL</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <BarChart3 className="h-4 w-4 inline mr-2" />
              Dashboard
            </Link>
            <Link to="/crm" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Users className="h-4 w-4 inline mr-2" />
              CRM / Pipeline
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              <Zap className="h-4 w-4 inline mr-2" />
              Automação
            </a>
            <Link to="/admin/notificacoes" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Mail className="h-4 w-4 inline mr-2" />
              Notificações Enviadas
            </Link>
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Home Pública
            </Link>
          </nav>
        </div>
        <div className="p-6 border-t border-slate-700 flex-shrink-0">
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
          <h2 className="text-3xl font-semibold text-slate-900">Central de Automação</h2>
          <p className="text-slate-600">Gerencie follow-ups automáticos e sequências de email</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-xl text-white">
            <div className="flex items-center gap-3 mb-2">
              <Mail className="h-6 w-6" />
              <span className="text-blue-100">Pendentes 3 dias</span>
            </div>
            <p className="text-3xl font-bold">{status?.pending_followups?.['3_days'] || 0}</p>
            <p className="text-sm text-blue-100 mt-1">Leads para follow-up</p>
          </div>

          <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-xl text-white">
            <div className="flex items-center gap-3 mb-2">
              <Send className="h-6 w-6" />
              <span className="text-green-100">Pendentes 7 dias</span>
            </div>
            <p className="text-3xl font-bold">{status?.pending_followups?.['7_days_discount'] || 0}</p>
            <p className="text-sm text-green-100 mt-1">Leads para oferta especial</p>
          </div>

          <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-xl text-white">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle2 className="h-6 w-6" />
              <span className="text-purple-100">Emails Enviados</span>
            </div>
            <p className="text-3xl font-bold">{status?.total_sent || 0}</p>
            <p className="text-sm text-purple-100 mt-1">Últimos 30 dias</p>
          </div>

          <div className="bg-gradient-to-r from-amber-500 to-amber-600 p-6 rounded-xl text-white">
            <div className="flex items-center gap-3 mb-2">
              <History className="h-6 w-6" />
              <span className="text-amber-100">Execuções</span>
            </div>
            <p className="text-3xl font-bold">{executionHistory.length}</p>
            <p className="text-sm text-amber-100 mt-1">Histórico registrado</p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="execute" className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <TabsList className="w-full grid grid-cols-3 bg-slate-100 p-1 rounded-t-xl">
            <TabsTrigger value="execute" className="flex items-center gap-2">
              <Play className="h-4 w-4" />
              Executar
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              Histórico
            </TabsTrigger>
            <TabsTrigger value="rules" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Regras
            </TabsTrigger>
          </TabsList>

          <TabsContent value="execute" className="p-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Run Automation */}
              <div className="bg-slate-50 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <Play className="h-5 w-5 text-green-600" />
                  Executar Automação
                </h3>
                <p className="text-slate-600 mb-4">
                  Processa todos os leads pendentes e envia os emails de follow-up automaticamente.
                </p>
                <div className="flex items-center gap-4">
                  <Button 
                    onClick={runAutomation} 
                    disabled={running}
                    className="bg-green-600 hover:bg-green-700"
                    data-testid="run-automation-btn"
                  >
                    {running ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Executando...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 mr-2" />
                        Executar Agora
                      </>
                    )}
                  </Button>
                  <span className="text-sm text-slate-500">
                    {(status?.pending_followups?.['3_days'] || 0) + (status?.pending_followups?.['7_days_discount'] || 0)} leads a processar
                  </span>
                </div>
              </div>

              {/* Last Execution */}
              <div className="bg-slate-50 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-blue-600" />
                  Última Execução
                </h3>
                {status?.last_execution ? (
                  <div className="space-y-2">
                    <p className="text-slate-600">
                      <strong>Data:</strong> {formatDate(status.last_execution.executed_at)}
                    </p>
                    <p className="text-slate-600">
                      <strong>Follow-up 3 dias:</strong> {status.last_execution.results?.followup_3_days?.sent || 0} enviados
                    </p>
                    <p className="text-slate-600">
                      <strong>Ofertas 7 dias:</strong> {status.last_execution.results?.followup_7_days_discount?.sent || 0} enviados
                    </p>
                  </div>
                ) : (
                  <p className="text-slate-500">Nenhuma execução registrada</p>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history" className="p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <History className="h-5 w-5 text-blue-600" />
              Histórico de Execuções
            </h3>
            {executionHistory.length > 0 ? (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {executionHistory.map((exec, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-medium text-slate-900">
                        {formatDate(exec.executed_at)}
                      </p>
                      <p className="text-sm text-slate-600">
                        {(exec.results?.followup_3_days?.sent || 0) + (exec.results?.followup_7_days_discount?.sent || 0)} emails enviados
                      </p>
                    </div>
                    <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm">
                      Concluído
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 text-center py-8">Nenhuma execução registrada</p>
            )}
          </TabsContent>

          <TabsContent value="rules" className="p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-amber-600" />
              Regras de Automação
            </h3>
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                <h4 className="font-medium text-blue-900 mb-2">Follow-up 3 dias</h4>
                <p className="text-sm text-blue-700">
                  Email de engajamento enviado automaticamente após 3 dias sem interação do lead.
                  Objetivo: manter o interesse e relembrar benefícios da plataforma.
                </p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg border border-green-100">
                <h4 className="font-medium text-green-900 mb-2">Oferta Especial 7 dias</h4>
                <p className="text-sm text-green-700">
                  Email com oferta especial enviado após 7 dias sem conversão.
                  Inclui condições especiais para acelerar a decisão de compra.
                </p>
              </div>
              <div className="p-4 bg-amber-50 rounded-lg border border-amber-100">
                <h4 className="font-medium text-amber-900 mb-2">Leads Elegíveis</h4>
                <p className="text-sm text-amber-700">
                  Apenas leads não convertidos recebem os emails. 
                  Leads que já aceitaram LGPD ou avançaram no pipeline são automaticamente excluídos.
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Info Box */}
        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-yellow-800 mb-2 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Informações Importantes
          </h3>
          <ul className="text-yellow-700 space-y-2 text-sm">
            <li>• <strong>Execução automática:</strong> O sistema executa automaticamente a cada hora</li>
            <li>• <strong>SMTP necessário:</strong> Os emails só serão enviados se o SMTP estiver configurado</li>
            <li>• <strong>Logs:</strong> Todos os emails enviados são registrados em Notificações Enviadas</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default AutomationPage;

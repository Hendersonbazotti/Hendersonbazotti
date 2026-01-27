import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Zap, Clock, Gift, Play, RefreshCw, Mail, CheckCircle2,
  Calendar, Users, Tag, LogOut, BarChart3, ArrowRight,
  AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AutomationPage() {
  const { user, logout } = useAuth();
  const [status, setStatus] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [showCouponsModal, setShowCouponsModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statusRes, couponsRes] = await Promise.all([
        axios.get(`${API}/automation/status`),
        axios.get(`${API}/coupons`)
      ]);
      setStatus(statusRes.data);
      setCoupons(couponsRes.data);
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
      toast.success(`Automação executada! ${response.data.results.followup_3_days.sent + response.data.results.followup_7_days_discount.sent} emails enviados.`);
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
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <BarChart3 className="h-4 w-4 inline mr-2" />
              Dashboard
            </Link>
            <Link to="/crm" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Users className="h-4 w-4 inline mr-2" />
              CRM
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              <Zap className="h-4 w-4 inline mr-2" />
              Automação
            </a>
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Home Pública
            </Link>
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
          <h2 className="text-3xl font-semibold text-slate-900">
            Automação de Follow-up
          </h2>
          <p className="text-slate-600">Engajamento automático de leads</p>
        </div>

        {/* Fluxo Visual */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 mb-8">
          <h3 className="text-lg font-semibold text-slate-900 mb-6 flex items-center gap-2">
            <Zap className="h-5 w-5 text-yellow-500" />
            Fluxo de Automação Sequencial
          </h3>
          
          <div className="flex items-center justify-between">
            {/* Step 1 */}
            <div className="flex flex-col items-center text-center">
              <div className="bg-blue-100 p-4 rounded-full mb-3">
                <Mail className="h-8 w-8 text-blue-600" />
              </div>
              <p className="font-semibold text-slate-900">Lead Cadastrado</p>
              <p className="text-sm text-slate-500">Dia 0</p>
            </div>
            
            <ArrowRight className="h-6 w-6 text-slate-400" />
            
            {/* Step 2 */}
            <div className="flex flex-col items-center text-center">
              <div className="bg-orange-100 p-4 rounded-full mb-3">
                <Clock className="h-8 w-8 text-orange-600" />
              </div>
              <p className="font-semibold text-slate-900">Follow-up #1</p>
              <p className="text-sm text-slate-500">Após 3 dias</p>
              <p className="text-xs text-orange-600 mt-1">Email de engajamento</p>
            </div>
            
            <ArrowRight className="h-6 w-6 text-slate-400" />
            
            {/* Step 3 */}
            <div className="flex flex-col items-center text-center">
              <div className="bg-green-100 p-4 rounded-full mb-3">
                <Gift className="h-8 w-8 text-green-600" />
              </div>
              <p className="font-semibold text-slate-900">Oferta Especial</p>
              <p className="text-sm text-slate-500">Após 7 dias</p>
              <p className="text-xs text-green-600 mt-1">15% OFF + Cupom</p>
            </div>
            
            <ArrowRight className="h-6 w-6 text-slate-400" />
            
            {/* Step 4 */}
            <div className="flex flex-col items-center text-center">
              <div className="bg-purple-100 p-4 rounded-full mb-3">
                <CheckCircle2 className="h-8 w-8 text-purple-600" />
              </div>
              <p className="font-semibold text-slate-900">Conversão</p>
              <p className="text-sm text-slate-500">Cupom válido 5 dias</p>
            </div>
          </div>
        </div>

        {/* Status Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-6 rounded-xl text-white">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="h-6 w-6" />
              <span className="text-orange-100">Pendentes 3 dias</span>
            </div>
            <p className="text-3xl font-bold">{status?.pending_followups?.['3_days'] || 0}</p>
            <p className="text-sm text-orange-100 mt-1">Leads aguardando follow-up</p>
          </div>

          <div className="bg-gradient-to-r from-green-500 to-green-600 p-6 rounded-xl text-white">
            <div className="flex items-center gap-3 mb-2">
              <Gift className="h-6 w-6" />
              <span className="text-green-100">Pendentes 7 dias</span>
            </div>
            <p className="text-3xl font-bold">{status?.pending_followups?.['7_days_discount'] || 0}</p>
            <p className="text-sm text-green-100 mt-1">Leads para oferta especial</p>
          </div>

          <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-6 rounded-xl text-white">
            <div className="flex items-center gap-3 mb-2">
              <Tag className="h-6 w-6" />
              <span className="text-purple-100">Cupons Ativos</span>
            </div>
            <p className="text-3xl font-bold">{status?.coupons?.active || 0}</p>
            <p className="text-sm text-purple-100 mt-1">Aguardando uso</p>
          </div>

          <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-xl text-white">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle2 className="h-6 w-6" />
              <span className="text-blue-100">Cupons Utilizados</span>
            </div>
            <p className="text-3xl font-bold">{status?.coupons?.used || 0}</p>
            <p className="text-sm text-blue-100 mt-1">Conversões via desconto</p>
          </div>
        </div>

        {/* Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Run Automation */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Play className="h-5 w-5 text-green-600" />
              Executar Automação
            </h3>
            <p className="text-slate-600 mb-4">
              Processa todos os leads pendentes e envia os emails de follow-up e ofertas especiais automaticamente.
            </p>
            <div className="flex items-center gap-4">
              <Button 
                onClick={runAutomation} 
                disabled={running}
                className="bg-green-600 hover:bg-green-700"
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
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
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

        {/* Coupons Section */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Tag className="h-5 w-5 text-green-600" />
              Cupons de Desconto
            </h3>
            <Button variant="outline" onClick={() => setShowCouponsModal(true)}>
              Ver Todos ({coupons.length})
            </Button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Código</th>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Desconto</th>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Lead</th>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Validade</th>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {coupons.slice(0, 5).map((coupon) => (
                  <tr key={coupon.id} className="border-t border-slate-100">
                    <td className="p-3">
                      <code className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded font-mono">
                        {coupon.code}
                      </code>
                    </td>
                    <td className="p-3 font-semibold text-green-600">
                      {coupon.discount_percent}%
                    </td>
                    <td className="p-3 text-slate-600">
                      {coupon.lead_info?.responsavel || coupon.lead_info?.nome || coupon.lead_email}
                    </td>
                    <td className="p-3 text-slate-600">
                      {new Date(coupon.valid_until).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="p-3">
                      {coupon.used ? (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs">
                          Utilizado
                        </span>
                      ) : new Date(coupon.valid_until) < new Date() ? (
                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs">
                          Expirado
                        </span>
                      ) : (
                        <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs">
                          Ativo
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {coupons.length === 0 && (
              <div className="text-center py-8 text-slate-500">
                Nenhum cupom gerado ainda
              </div>
            )}
          </div>
        </div>

        {/* Info Box */}
        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-yellow-800 mb-2 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Informações Importantes
          </h3>
          <ul className="text-yellow-700 space-y-2 text-sm">
            <li>• <strong>Follow-up 3 dias:</strong> Email de engajamento enviado automaticamente após 3 dias sem interação</li>
            <li>• <strong>Oferta 7 dias:</strong> Email com cupom de 15% OFF enviado após 7 dias sem conversão</li>
            <li>• <strong>Cupom válido por 5 dias:</strong> Cria senso de urgência para conversão</li>
            <li>• <strong>Apenas leads não convertidos:</strong> Leads que já aceitaram LGPD ou avançaram no pipeline não recebem</li>
            <li>• <strong>SMTP necessário:</strong> Os emails só serão enviados de fato quando o SMTP estiver configurado no .env</li>
          </ul>
        </div>
      </div>

      {/* Coupons Modal */}
      <Dialog open={showCouponsModal} onOpenChange={setShowCouponsModal}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5 text-green-600" />
              Todos os Cupons
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Código</th>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Desconto</th>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Lead</th>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Criado em</th>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Validade</th>
                  <th className="text-left p-3 text-sm font-semibold text-slate-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => (
                  <tr key={coupon.id} className="border-t border-slate-100">
                    <td className="p-3">
                      <code className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded font-mono">
                        {coupon.code}
                      </code>
                    </td>
                    <td className="p-3 font-semibold text-green-600">
                      {coupon.discount_percent}%
                    </td>
                    <td className="p-3">
                      <p className="text-slate-900">{coupon.lead_info?.responsavel || coupon.lead_info?.nome || '-'}</p>
                      <p className="text-xs text-slate-500">{coupon.lead_email}</p>
                    </td>
                    <td className="p-3 text-slate-600 text-sm">
                      {new Date(coupon.created_at).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="p-3 text-slate-600 text-sm">
                      {new Date(coupon.valid_until).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="p-3">
                      {coupon.used ? (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs">
                          Utilizado em {new Date(coupon.used_at).toLocaleDateString('pt-BR')}
                        </span>
                      ) : new Date(coupon.valid_until) < new Date() ? (
                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs">
                          Expirado
                        </span>
                      ) : (
                        <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs">
                          Ativo
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AutomationPage;

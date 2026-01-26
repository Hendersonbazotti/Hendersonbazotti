import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, DollarSign, AlertTriangle, CheckCircle2, XCircle, LogOut, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function EmpresaFinanceiro() {
  const { empresaId } = useParams();
  const { user, logout } = useAuth();
  const [empresa, setEmpresa] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [paymentData, setPaymentData] = useState({
    payment_method: 'manual_pix',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, [empresaId]);

  const fetchData = async () => {
    try {
      const [empresaRes, subRes, paymentsRes, eventsRes] = await Promise.all([
        axios.get(`${API}/empresas/${empresaId}`),
        axios.get(`${API}/subscriptions/empresa/${empresaId}`),
        axios.get(`${API}/payments/empresa/${empresaId}`),
        axios.get(`${API}/billing/events/${empresaId}`)
      ]);

      setEmpresa(empresaRes.data);
      setSubscription(subRes.data);
      setPayments(paymentsRes.data);
      setEvents(eventsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkPaid = async () => {
    if (!selectedPayment) return;

    try {
      await axios.put(
        `${API}/payments/${selectedPayment.id}/mark-paid`,
        {
          company_id: empresaId,
          reference_month: selectedPayment.reference_month,
          payment_method: paymentData.payment_method,
          notes: paymentData.notes
        }
      );
      toast.success('Pagamento confirmado com sucesso!');
      setShowPaymentModal(false);
      setSelectedPayment(null);
      setPaymentData({ payment_method: 'manual_pix', notes: '' });
      fetchData();
    } catch (error) {
      console.error('Error marking payment:', error);
      toast.error('Erro ao confirmar pagamento');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      active: { text: 'ATIVA', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
      overdue: { text: 'EM ATRASO', color: 'bg-yellow-100 text-yellow-700', icon: AlertTriangle },
      blocked: { text: 'BLOQUEADA', color: 'bg-red-100 text-red-700', icon: XCircle }
    };
    const badge = badges[status] || badges.active;
    const Icon = badge.icon;
    return (
      <span className={`px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-2 ${badge.color}`}>
        <Icon className="h-4 w-4" />
        {badge.text}
      </span>
    );
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  if (!subscription) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
        <div className="bg-white p-8 rounded-lg border border-slate-200 shadow-sm text-center max-w-md">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Sem Assinatura Ativa</h2>
          <p className="text-slate-600 mb-6">Esta empresa ainda não possui assinatura configurada.</p>
          <Link to={`/empresa/${empresaId}`}>
            <Button>Voltar</Button>
          </Link>
        </div>
      </div>
    );
  }

  const daysUntilDue = subscription.next_due_date 
    ? Math.ceil((new Date(subscription.next_due_date) - new Date()) / (1000 * 60 * 60 * 24))
    : 0;

  return (
    <div className="min-h-screen bg-slate-50" data-testid="empresa-financeiro">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <Link to={`/empresa/${empresaId}`} className="block px-4 py-2 hover:bg-slate-800 rounded">
              Voltar para Empresa
            </Link>
            {user?.role === 'contabilidade' && (
              <Link to="/dashboard/contabilidade" className="block px-4 py-2 hover:bg-slate-800 rounded">
                Dashboard
              </Link>
            )}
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
        <div className="mb-6">
          <h2 className="text-3xl font-semibold text-slate-900" data-testid="page-title">
            Financeiro - {empresa?.name}
          </h2>
          <p className="text-slate-600">Gestão de assinatura e pagamentos</p>
        </div>

        {/* Status Assinatura */}
        <div className={`p-6 rounded-lg border-2 mb-8 ${
          subscription.status === 'active' ? 'bg-green-50 border-green-200' :
          subscription.status === 'overdue' ? 'bg-yellow-50 border-yellow-200' :
          'bg-red-50 border-red-200'
        }`} data-testid="status-card">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-xl font-semibold text-slate-900 mb-2">Status da Assinatura</h3>
              <div className="mb-4">
                {getStatusBadge(subscription.status)}
              </div>
              {subscription.status === 'blocked' && (
                <div className="bg-red-100 border border-red-300 rounded p-4 mb-4">
                  <p className="text-red-800 font-semibold">
                    ⚠️ Acesso bloqueado a partir de {new Date(subscription.block_date).toLocaleDateString('pt-BR')} por falta de pagamento.
                  </p>
                  <p className="text-red-700 text-sm mt-2">
                    Entre em contato com o suporte ou regularize o pagamento para reativar o acesso.
                  </p>
                </div>
              )}
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-600">Plano</p>
              <p className="text-xl font-bold text-slate-900">{subscription.plan_name}</p>
              <p className="text-2xl font-bold text-green-600 mt-2">R$ {subscription.amount.toFixed(2)}/mês</p>
            </div>
          </div>
        </div>

        {/* Próximo Vencimento */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <Calendar className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-slate-600">Próximo Vencimento</p>
                <p className="text-xl font-bold text-slate-900">
                  {new Date(subscription.next_due_date).toLocaleDateString('pt-BR')}
                </p>
                {daysUntilDue > 0 && (
                  <p className="text-sm text-slate-500">Em {daysUntilDue} dias</p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <DollarSign className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-slate-600">Dia de Vencimento</p>
                <p className="text-xl font-bold text-slate-900">Dia {subscription.due_day}</p>
                <p className="text-sm text-slate-500">Todo mês</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <AlertTriangle className="h-8 w-8 text-yellow-600" />
              <div>
                <p className="text-sm text-slate-600">Prazo de Carência</p>
                <p className="text-xl font-bold text-slate-900">{subscription.grace_days} dias</p>
                <p className="text-sm text-slate-500">Após vencimento</p>
              </div>
            </div>
          </div>
        </div>

        {/* Histórico de Cobranças */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm mb-8">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Histórico de Cobranças</h3>
          {payments.length > 0 ? (
            <div className="space-y-3">
              {payments.map((payment, index) => (
                <div
                  key={index}
                  className="flex justify-between items-center p-4 bg-slate-50 rounded border border-slate-200"
                  data-testid={`payment-${index}`}
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {payment.reference_month} - R$ {payment.amount.toFixed(2)}
                    </p>
                    <p className="text-sm text-slate-600">
                      Vencimento: {new Date(payment.due_date).toLocaleDateString('pt-BR')}
                    </p>
                    {payment.paid_at && (
                      <p className="text-sm text-green-600">
                        Pago em: {new Date(payment.paid_at).toLocaleDateString('pt-BR')} - {payment.payment_method}
                      </p>
                    )}
                    {payment.notes && (
                      <p className="text-xs text-slate-500 mt-1">{payment.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      payment.status === 'paid' ? 'bg-green-100 text-green-700' :
                      payment.status === 'overdue' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {payment.status === 'paid' ? 'PAGO' :
                       payment.status === 'overdue' ? 'VENCIDO' : 'PENDENTE'}
                    </span>
                    {payment.status !== 'paid' && (user?.role === 'admin' || user?.role === 'contabilidade') && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedPayment(payment);
                          setShowPaymentModal(true);
                        }}
                        data-testid={`mark-paid-${index}`}
                      >
                        Confirmar Pagamento
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-center py-8">Nenhuma cobrança registrada.</p>
          )}
        </div>

        {/* Log de Eventos */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Histórico de Eventos</h3>
          {events.length > 0 ? (
            <div className="space-y-2">
              {events.map((event, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-slate-50 rounded" data-testid={`event-${index}`}>
                  <div className={`w-2 h-2 rounded-full mt-2 ${
                    event.type === 'payment_confirmed' ? 'bg-green-500' :
                    event.type === 'blocked' ? 'bg-red-500' :
                    event.type === 'overdue_warning' ? 'bg-yellow-500' :
                    'bg-blue-500'
                  }`} />
                  <div className="flex-1">
                    <p className="text-sm text-slate-900">{event.message}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(event.created_at).toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-center py-8">Nenhum evento registrado.</p>
          )}
        </div>

        {/* Modal Confirmar Pagamento */}
        <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
          <DialogContent data-testid="payment-modal">
            <DialogHeader>
              <DialogTitle>Confirmar Pagamento</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {selectedPayment && (
                <div className="bg-slate-50 p-4 rounded">
                  <p className="font-semibold">Referência: {selectedPayment.reference_month}</p>
                  <p className="text-slate-600">Valor: R$ {selectedPayment.amount.toFixed(2)}</p>
                </div>
              )}
              <div>
                <Label htmlFor="payment_method">Método de Pagamento *</Label>
                <select
                  id="payment_method"
                  value={paymentData.payment_method}
                  onChange={(e) => setPaymentData({...paymentData, payment_method: e.target.value})}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  data-testid="payment-method-select"
                >
                  <option value="manual_pix">PIX</option>
                  <option value="manual_boleto">Boleto</option>
                  <option value="manual_transfer">Transferência</option>
                </select>
              </div>
              <div>
                <Label htmlFor="notes">Observações</Label>
                <Textarea
                  id="notes"
                  value={paymentData.notes}
                  onChange={(e) => setPaymentData({...paymentData, notes: e.target.value})}
                  placeholder="Ex: Comprovante recebido por email"
                  data-testid="payment-notes-textarea"
                />
              </div>
              <Button
                onClick={handleMarkPaid}
                className="w-full bg-green-600 hover:bg-green-700"
                data-testid="confirm-payment-btn"
              >
                Confirmar Pagamento
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

export default EmpresaFinanceiro;

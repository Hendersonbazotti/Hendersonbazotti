import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, DollarSign, AlertTriangle, CheckCircle2, XCircle, LogOut, Calendar, CreditCard, QrCode, FileText, Zap, ExternalLink, Copy, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Email e mensagem padrão para contato
const CONTATO_EMAIL = "comercial@nr1.social.br";
const CONTATO_MENSAGEM = `Olá! Gostaria de ativar minha assinatura NR-1 SOCIAL.

Dados da empresa:
Nome: [NOME_DA_EMPRESA]
CNPJ: [CNPJ]
Contato: [SEU_TELEFONE]

Aguardo retorno.`;

function EmpresaFinanceiro() {
  const { empresaId } = useParams();
  const { user, logout } = useAuth();
  const [empresa, setEmpresa] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [events, setEvents] = useState([]);
  const [asaasConfig, setAsaasConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showAsaasModal, setShowAsaasModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [generatingCharge, setGeneratingCharge] = useState(false);
  const [paymentData, setPaymentData] = useState({
    payment_method: 'manual_pix',
    notes: ''
  });

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [empresaId, user]);

  const fetchData = async () => {
    try {
      const [empresaRes, subRes, paymentsRes, eventsRes, asaasRes] = await Promise.all([
        axios.get(`${API}/empresas/${empresaId}`),
        axios.get(`${API}/subscriptions/empresa/${empresaId}`),
        axios.get(`${API}/payments/empresa/${empresaId}`),
        axios.get(`${API}/billing/events/${empresaId}`),
        user?.role === 'admin' ? axios.get(`${API}/asaas/config`).catch(() => ({ data: { configured: false } })) : Promise.resolve({ data: { configured: false } })
      ]);

      setEmpresa(empresaRes.data);
      setSubscription(subRes.data);
      setPayments(paymentsRes.data);
      setEvents(eventsRes.data);
      setAsaasConfig(asaasRes.data);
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

  const handleGenerateAsaasCharge = async (paymentId) => {
    setGeneratingCharge(true);
    try {
      const response = await axios.post(`${API}/asaas/generate-charge/${paymentId}`);
      toast.success('Cobrança Asaas gerada com sucesso!');
      fetchData();
    } catch (error) {
      console.error('Error generating charge:', error);
      const message = error.response?.data?.detail || 'Erro ao gerar cobrança';
      toast.error(message);
    } finally {
      setGeneratingCharge(false);
    }
  };

  const openAsaasDetails = async (payment) => {
    setSelectedPayment(payment);
    setShowAsaasModal(true);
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

  const hasSubscription = !!subscription;
  const daysUntilDue = subscription?.next_due_date 
    ? Math.ceil((new Date(subscription.next_due_date) - new Date()) / (1000 * 60 * 60 * 24))
    : 0;

  return (
    <div className="min-h-screen bg-slate-50" data-testid="empresa-financeiro">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">NR-1 SOCIAL</h1>
          <nav className="space-y-2">
            <Link to={`/empresa/${empresaId}`} className="block px-4 py-2 hover:bg-slate-800 rounded">
              Voltar para Empresa
            </Link>
            {user?.role === 'contabilidade' && (
              <Link to="/dashboard/contabilidade" className="block px-4 py-2 hover:bg-slate-800 rounded">
                Dashboard
              </Link>
            )}
            {user?.role === 'admin' && (
              <>
                <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
                  Dashboard
                </Link>
                <Link to="/configuracoes" className="block px-4 py-2 hover:bg-slate-800 rounded">
                  Configurações
                </Link>
              </>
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

        {/* Asaas Banner */}
        {user?.role === 'admin' && (
          <div className={`p-4 rounded-lg border mb-6 flex items-center justify-between ${
            asaasConfig?.configured 
              ? 'bg-blue-50 border-blue-200' 
              : 'bg-yellow-50 border-yellow-200'
          }`}>
            <div className="flex items-center gap-3">
              <CreditCard className={`h-6 w-6 ${asaasConfig?.configured ? 'text-blue-600' : 'text-yellow-600'}`} />
              <div>
                <p className={`font-semibold ${asaasConfig?.configured ? 'text-blue-800' : 'text-yellow-800'}`}>
                  {asaasConfig?.configured 
                    ? `Asaas Ativo (${asaasConfig.environment})` 
                    : 'Asaas Não Configurado'}
                </p>
                <p className={`text-sm ${asaasConfig?.configured ? 'text-blue-600' : 'text-yellow-600'}`}>
                  {asaasConfig?.configured 
                    ? 'Cobranças podem ser geradas automaticamente' 
                    : 'Sistema funcionando em modo manual'}
                </p>
              </div>
            </div>
            <Link to="/configuracoes">
              <Button variant="outline" size="sm">
                {asaasConfig?.configured ? 'Gerenciar' : 'Configurar'}
              </Button>
            </Link>
          </div>
        )}

        {/* Status Assinatura */}
        {hasSubscription ? (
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
                      Acesso bloqueado a partir de {new Date(subscription.block_date).toLocaleDateString('pt-BR')} por falta de pagamento.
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
        ) : (
          <div className="bg-amber-50 border-2 border-amber-200 p-6 rounded-lg mb-8" data-testid="no-subscription-card">
            <div className="flex items-start gap-4">
              <AlertTriangle className="h-8 w-8 text-amber-600 mt-1" />
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Sem Assinatura Ativa</h3>
                <p className="text-slate-600 mb-4">
                  Esta empresa ainda não possui uma assinatura configurada. 
                  Para ativar sua assinatura, entre em contato com nossa equipe comercial.
                </p>
                <div className="flex flex-wrap gap-3">
                  <a 
                    href="https://api.whatsapp.com/send/?phone=554999142474&text=Ol%C3%A1%21+Gostaria+de+ativar+minha+assinatura+NR-1+SOCIAL"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button className="bg-green-600 hover:bg-green-700 text-white">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Falar com Especialista (WhatsApp)
                    </Button>
                  </a>
                  <Button 
                    variant="outline" 
                    className="border-teal-600 text-teal-700 hover:bg-teal-50"
                    onClick={() => setShowEmailModal(true)}
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    Solicitar por Email
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Contato por Email */}
        <Dialog open={showEmailModal} onOpenChange={setShowEmailModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Solicitar Ativação por Email</DialogTitle>
              <DialogDescription>
                Copie as informações abaixo e envie para nosso comercial
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-sm text-slate-500">Email para contato:</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Input value={CONTATO_EMAIL} readOnly className="bg-slate-50" />
                  <Button 
                    variant="outline" 
                    size="icon"
                    onClick={() => {
                      navigator.clipboard.writeText(CONTATO_EMAIL);
                      toast.success('Email copiado!');
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div>
                <Label className="text-sm text-slate-500">Mensagem sugerida:</Label>
                <Textarea 
                  value={CONTATO_MENSAGEM.replace('[NOME_DA_EMPRESA]', empresa?.name || '').replace('[CNPJ]', empresa?.cnpj || '')} 
                  readOnly 
                  className="mt-1 bg-slate-50 h-40"
                />
                <Button 
                  variant="outline" 
                  className="w-full mt-2"
                  onClick={() => {
                    navigator.clipboard.writeText(CONTATO_MENSAGEM.replace('[NOME_DA_EMPRESA]', empresa?.name || '').replace('[CNPJ]', empresa?.cnpj || ''));
                    toast.success('Mensagem copiada! Cole no seu email.');
                  }}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar Mensagem
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Próximo Vencimento - só mostra se tiver assinatura */}
        {hasSubscription && (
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
        )}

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
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <p className="font-semibold text-slate-900">
                        {payment.reference_month} - R$ {payment.amount.toFixed(2)}
                      </p>
                      {payment.external_provider === 'asaas' && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-medium flex items-center gap-1">
                          <Zap className="h-3 w-3" />
                          Asaas
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">
                      Vencimento: {new Date(payment.due_date).toLocaleDateString('pt-BR')}
                    </p>
                    {payment.paid_at && (
                      <p className="text-sm text-green-600">
                        Pago em: {new Date(payment.paid_at).toLocaleDateString('pt-BR')} - {payment.payment_method?.replace('manual_', '').replace('asaas_', 'Asaas ')}
                      </p>
                    )}
                    {payment.notes && (
                      <p className="text-xs text-slate-500 mt-1">{payment.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      payment.status === 'paid' ? 'bg-green-100 text-green-700' :
                      payment.status === 'overdue' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {payment.status === 'paid' ? 'PAGO' :
                       payment.status === 'overdue' ? 'VENCIDO' : 'PENDENTE'}
                    </span>
                    
                    {payment.status !== 'paid' && (
                      <div className="flex gap-2">
                        {/* Botão Asaas */}
                        {asaasConfig?.configured && !payment.external_charge_id && (user?.role === 'admin' || user?.role === 'contabilidade') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleGenerateAsaasCharge(payment.id)}
                            disabled={generatingCharge}
                            className="text-blue-600 border-blue-300 hover:bg-blue-50"
                            data-testid={`generate-asaas-${index}`}
                          >
                            <Zap className="h-4 w-4 mr-1" />
                            {generatingCharge ? 'Gerando...' : 'Gerar Cobrança'}
                          </Button>
                        )}
                        
                        {/* Ver detalhes Asaas */}
                        {payment.external_charge_id && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openAsaasDetails(payment)}
                            className="text-blue-600 border-blue-300 hover:bg-blue-50"
                            data-testid={`view-asaas-${index}`}
                          >
                            <QrCode className="h-4 w-4 mr-1" />
                            Ver PIX/Boleto
                          </Button>
                        )}
                        
                        {/* Confirmar Manual */}
                        {(user?.role === 'admin' || user?.role === 'contabilidade') && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedPayment(payment);
                              setShowPaymentModal(true);
                            }}
                            data-testid={`mark-paid-${index}`}
                          >
                            Confirmar Manual
                          </Button>
                        )}
                      </div>
                    )}
                    
                    {/* Ver detalhes se pago via Asaas */}
                    {payment.status === 'paid' && payment.external_charge_id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openAsaasDetails(payment)}
                        data-testid={`view-paid-asaas-${index}`}
                      >
                        <FileText className="h-4 w-4" />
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
                    event.type === 'asaas_charge_created' ? 'bg-blue-500' :
                    'bg-slate-400'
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

        {/* Modal Confirmar Pagamento Manual */}
        <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
          <DialogContent data-testid="payment-modal">
            <DialogHeader>
              <DialogTitle>Confirmar Pagamento Manual</DialogTitle>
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

        {/* Modal Detalhes Asaas */}
        <Dialog open={showAsaasModal} onOpenChange={setShowAsaasModal}>
          <DialogContent className="max-w-lg" data-testid="asaas-modal">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-blue-600" />
                Dados de Pagamento Asaas
              </DialogTitle>
            </DialogHeader>
            {selectedPayment && (
              <div className="space-y-4">
                <div className="bg-slate-50 p-4 rounded">
                  <p className="font-semibold">Referência: {selectedPayment.reference_month}</p>
                  <p className="text-slate-600">Valor: R$ {selectedPayment.amount.toFixed(2)}</p>
                  <p className="text-xs text-slate-500 mt-1">ID Asaas: {selectedPayment.external_charge_id}</p>
                </div>

                {/* QR Code PIX */}
                {selectedPayment.pix_qr_code && (
                  <div className="bg-white border border-slate-200 rounded-lg p-4 text-center">
                    <h4 className="font-semibold text-slate-800 mb-3 flex items-center justify-center gap-2">
                      <QrCode className="h-5 w-5 text-green-600" />
                      PIX - QR Code
                    </h4>
                    <img 
                      src={`data:image/png;base64,${selectedPayment.pix_qr_code}`}
                      alt="QR Code PIX"
                      className="mx-auto w-48 h-48 border border-slate-200 rounded"
                    />
                    <p className="text-sm text-slate-600 mt-2">Escaneie com o app do seu banco</p>
                  </div>
                )}

                {/* Links */}
                <div className="space-y-2">
                  {selectedPayment.invoice_url && (
                    <a
                      href={selectedPayment.invoice_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      <span className="flex items-center gap-2 text-blue-700 font-medium">
                        <FileText className="h-5 w-5" />
                        Página de Pagamento
                      </span>
                      <ExternalLink className="h-4 w-4 text-blue-600" />
                    </a>
                  )}
                  
                  {selectedPayment.boleto_url && (
                    <a
                      href={selectedPayment.boleto_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 transition-colors"
                    >
                      <span className="flex items-center gap-2 text-orange-700 font-medium">
                        <FileText className="h-5 w-5" />
                        Visualizar Boleto
                      </span>
                      <ExternalLink className="h-4 w-4 text-orange-600" />
                    </a>
                  )}
                </div>

                <p className="text-xs text-slate-500 text-center">
                  Após o pagamento, a confirmação será automática via webhook.
                </p>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

export default EmpresaFinanceiro;

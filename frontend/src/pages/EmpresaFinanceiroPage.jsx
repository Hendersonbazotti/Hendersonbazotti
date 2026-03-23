import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  CreditCard, CheckCircle2, Clock, AlertTriangle, Receipt,
  DollarSign, Calendar, TrendingUp, FileText, RefreshCw,
  ChevronDown, ChevronUp, Users, Shield, Wallet
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import EmpresaSidebar from '@/components/EmpresaSidebar';

const API = process.env.REACT_APP_BACKEND_URL;

const formatCurrency = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

function StatusBadge({ status }) {
  const map = {
    paid: { label: 'Pago', cls: 'bg-green-100 text-green-700', icon: CheckCircle2 },
    pending: { label: 'Pendente', cls: 'bg-amber-100 text-amber-700', icon: Clock },
    overdue: { label: 'Atrasado', cls: 'bg-red-100 text-red-700', icon: AlertTriangle },
    active: { label: 'Ativa', cls: 'bg-green-100 text-green-700', icon: CheckCircle2 },
    blocked: { label: 'Bloqueada', cls: 'bg-red-100 text-red-700', icon: AlertTriangle },
  };
  const s = map[status] || { label: status, cls: 'bg-slate-100 text-slate-600', icon: Clock };
  const Icon = s.icon;
  return (
    <Badge className={`${s.cls} flex items-center gap-1`} data-testid={`status-${status}`}>
      <Icon className="h-3 w-3" /> {s.label}
    </Badge>
  );
}

export default function EmpresaFinanceiroPage() {
  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAllPayments, setShowAllPayments] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const companyId = 'lar-cooperativa-demo';

      const [subRes, payRes] = await Promise.all([
        axios.get(`${API}/api/billing/subscriptions/empresa/${companyId}`, { headers }).catch(() => ({ data: null })),
        axios.get(`${API}/api/billing/payments/empresa/${companyId}`, { headers }).catch(() => ({ data: [] })),
      ]);

      setSubscription(subRes.data);
      setPayments(payRes.data || []);
    } catch {
      toast.error('Erro ao carregar dados financeiros');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const totalPago = payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalPendente = payments.filter(p => p.status === 'pending').reduce((sum, p) => sum + (p.amount || 0), 0);
  const paymentsSorted = [...payments].sort((a, b) => b.reference_month?.localeCompare(a.reference_month));
  const displayPayments = showAllPayments ? paymentsSorted : paymentsSorted.slice(0, 6);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <EmpresaSidebar />
        <div className="pl-64 flex items-center justify-center min-h-screen">
          <RefreshCw className="h-8 w-8 text-teal-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="empresa-financeiro-page">
      <EmpresaSidebar />
      <div className="pl-64">
        <div className="max-w-5xl mx-auto px-6 py-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <CreditCard className="h-7 w-7 text-teal-600" />
                Financeiro
              </h1>
              <p className="text-sm text-slate-500 mt-1">Gestão de assinatura, faturas e pagamentos</p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchData} data-testid="refresh-financeiro">
              <RefreshCw className="h-4 w-4 mr-2" /> Atualizar
            </Button>
          </div>

          {/* Subscription Card */}
          {subscription ? (
            <Card className="border-0 shadow-md mb-6 overflow-hidden" data-testid="subscription-card">
              <div className="bg-gradient-to-r from-teal-600 to-teal-700 px-6 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-teal-100 text-xs uppercase tracking-wide font-medium">Plano Atual</p>
                    <h2 className="text-xl font-bold text-white mt-1">{subscription.plan_name}</h2>
                  </div>
                  <StatusBadge status={subscription.status} />
                </div>
              </div>
              <CardContent className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wide">Valor Mensal</p>
                    <p className="text-xl font-bold text-slate-800 mt-1">{formatCurrency(subscription.amount)}</p>
                    <p className="text-xs text-slate-400">210 colaboradores</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wide">Ciclo</p>
                    <p className="text-lg font-semibold text-slate-700 mt-1 capitalize">{subscription.billing_cycle}</p>
                    <p className="text-xs text-slate-400">Dia {subscription.due_day} de cada mês</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wide">Início</p>
                    <p className="text-lg font-semibold text-slate-700 mt-1">
                      {new Date(subscription.start_date).toLocaleDateString('pt-BR')}
                    </p>
                    <p className="text-xs text-slate-400">
                      {Math.floor((new Date() - new Date(subscription.start_date)) / (1000 * 60 * 60 * 24 * 30))} meses ativo
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wide">Próximo Vencimento</p>
                    <p className="text-lg font-semibold text-slate-700 mt-1">
                      {subscription.next_due_date ? new Date(subscription.next_due_date).toLocaleDateString('pt-BR') : '-'}
                    </p>
                    <p className="text-xs text-slate-400">Tolerância: {subscription.grace_days} dias</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-0 shadow-md mb-6 p-8 text-center" data-testid="no-subscription">
              <CreditCard className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">Nenhuma assinatura encontrada</p>
            </Card>
          )}

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card className="border-0 shadow-sm" data-testid="kpi-total-pago">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wide">Total Pago</p>
                  <p className="text-xl font-bold text-green-600">{formatCurrency(totalPago)}</p>
                  <p className="text-xs text-slate-400">{payments.filter(p => p.status === 'paid').length} faturas pagas</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm" data-testid="kpi-pendente">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                  <Clock className="h-6 w-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wide">Pendente</p>
                  <p className="text-xl font-bold text-amber-600">{formatCurrency(totalPendente)}</p>
                  <p className="text-xs text-slate-400">{payments.filter(p => p.status === 'pending').length} fatura(s)</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm" data-testid="kpi-valor-colab">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wide">Custo por Colaborador</p>
                  <p className="text-xl font-bold text-blue-600">{formatCurrency(subscription?.amount / 210)}</p>
                  <p className="text-xs text-slate-400">R$39,70 / colaborador</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payments Table */}
          <Card className="border-0 shadow-md" data-testid="payments-table">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base text-slate-700 flex items-center gap-2">
                    <Receipt className="h-5 w-5 text-teal-600" />
                    Histórico de Faturas
                  </CardTitle>
                  <CardDescription>{payments.length} fatura(s) registrada(s)</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? (
                <div className="text-center py-8">
                  <Receipt className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-400">Nenhuma fatura encontrada</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200">
                          <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wide">Referência</th>
                          <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wide">Vencimento</th>
                          <th className="text-right py-2 px-3 text-xs text-slate-500 uppercase tracking-wide">Valor</th>
                          <th className="text-center py-2 px-3 text-xs text-slate-500 uppercase tracking-wide">Status</th>
                          <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wide">Pagamento</th>
                          <th className="text-left py-2 px-3 text-xs text-slate-500 uppercase tracking-wide">Método</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayPayments.map((p, i) => {
                          const refLabel = (() => {
                            const [y, m] = (p.reference_month || '').split('-');
                            const months = ['', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
                            return `${months[parseInt(m)] || m}/${y}`;
                          })();
                          return (
                            <tr key={p.id || i} className="border-b border-slate-100 hover:bg-slate-50 transition-colors" data-testid={`payment-row-${i}`}>
                              <td className="py-3 px-3 font-medium text-slate-700">{refLabel}</td>
                              <td className="py-3 px-3 text-slate-600">{new Date(p.due_date).toLocaleDateString('pt-BR')}</td>
                              <td className="py-3 px-3 text-right font-semibold text-slate-800">{formatCurrency(p.amount)}</td>
                              <td className="py-3 px-3 text-center"><StatusBadge status={p.status} /></td>
                              <td className="py-3 px-3 text-slate-500 text-xs">
                                {p.paid_at ? new Date(p.paid_at).toLocaleDateString('pt-BR') : '-'}
                              </td>
                              <td className="py-3 px-3">
                                {p.payment_method ? (
                                  <Badge variant="outline" className="text-xs capitalize">{p.payment_method}</Badge>
                                ) : '-'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {paymentsSorted.length > 6 && (
                    <div className="text-center mt-3">
                      <Button variant="ghost" size="sm" onClick={() => setShowAllPayments(!showAllPayments)} className="text-teal-600">
                        {showAllPayments ? <><ChevronUp className="h-4 w-4 mr-1" /> Mostrar menos</> : <><ChevronDown className="h-4 w-4 mr-1" /> Ver todas ({paymentsSorted.length})</>}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

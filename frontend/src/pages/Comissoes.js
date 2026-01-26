import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { DollarSign, TrendingUp, Clock, CheckCircle2, LogOut, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function Comissoes() {
  const { user, logout } = useAuth();
  const [commissions, setCommissions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [payoutRequests, setPayoutRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Buscar ID do usuário
      let userId = null;
      let endpoint = '';
      
      if (user.role === 'representante') {
        const reps = await axios.get(`${API}/representantes`);
        const rep = reps.data.find(r => r.email === user.email);
        if (rep) {
          userId = rep.id;
          endpoint = `${API}/commissions/representante/${userId}`;
        }
      } else if (user.role === 'contabilidade') {
        const conts = await axios.get(`${API}/contabilidades`);
        const cont = conts.data.find(c => c.email === user.email);
        if (cont) {
          userId = cont.id;
          endpoint = `${API}/commissions/contabilidade/${userId}`;
        }
      }

      if (endpoint) {
        const [commissionsRes, payoutsRes] = await Promise.all([
          axios.get(endpoint),
          axios.get(`${API}/payouts/my-requests`)
        ]);

        setCommissions(commissionsRes.data.commissions);
        setSummary(commissionsRes.data.summary);
        setPayoutRequests(payoutsRes.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPayout = async () => {
    if (!acceptedTerms) {
      toast.error('Você precisa aceitar os termos para continuar');
      return;
    }

    if (!payoutAmount || parseFloat(payoutAmount) <= 0) {
      toast.error('Digite um valor válido');
      return;
    }

    if (parseFloat(payoutAmount) > summary.total_available) {
      toast.error('Saldo insuficiente');
      return;
    }

    try {
      await axios.post(`${API}/payouts/request`, {
        amount_requested: parseFloat(payoutAmount),
        accepted_terms: acceptedTerms
      });
      toast.success('Solicitação de resgate enviada!');
      setShowPayoutModal(false);
      setPayoutAmount('');
      setAcceptedTerms(false);
      fetchData();
    } catch (error) {
      console.error('Error requesting payout:', error);
      toast.error(error.response?.data?.detail || 'Erro ao solicitar resgate');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  const dashboardPath = user.role === 'representante' ? '/dashboard/representante' : '/dashboard/contabilidade';

  return (
    <div className="min-h-screen bg-slate-50" data-testid="comissoes-page">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <Link to={dashboardPath} className="block px-4 py-2 hover:bg-slate-800 rounded">
              Dashboard
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              Comissões
            </a>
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
          <h2 className="text-3xl font-semibold text-slate-900">Minhas Comissões</h2>
          <p className="text-slate-600">Gerencie suas comissões e solicite resgates</p>
        </div>

        {/* Cards Resumo */}
        {summary && (
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4">
                <DollarSign className="h-10 w-10 text-green-600" />
                <div>
                  <p className="text-sm text-slate-600">Disponível para Resgate</p>
                  <p className="text-3xl font-bold text-green-600">R$ {summary.total_available.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4">
                <CheckCircle2 className="h-10 w-10 text-blue-600" />
                <div>
                  <p className="text-sm text-slate-600">Total Recebido</p>
                  <p className="text-3xl font-bold text-blue-600">R$ {summary.total_paid.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4">
                <Clock className="h-10 w-10 text-yellow-600" />
                <div>
                  <p className="text-sm text-slate-600">Pendente</p>
                  <p className="text-3xl font-bold text-yellow-600">R$ {summary.total_pending.toFixed(2)}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Botão Solicitar Resgate */}
        <div className="mb-8">
          <Dialog open={showPayoutModal} onOpenChange={setShowPayoutModal}>
            <DialogTrigger asChild>
              <Button 
                className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg"
                disabled={!summary || summary.total_available <= 0}
                data-testid="request-payout-btn"
              >
                <TrendingUp className="h-5 w-5 mr-2" />
                Solicitar Resgate
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="payout-modal">
              <DialogHeader>
                <DialogTitle>Solicitar Resgate de Comissão</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded p-4">
                  <p className="text-sm text-green-800">Saldo disponível:</p>
                  <p className="text-2xl font-bold text-green-600">R$ {summary?.total_available.toFixed(2)}</p>
                </div>

                <div>
                  <Label htmlFor="payout_amount">Valor a Resgatar *</Label>
                  <Input
                    id="payout_amount"
                    type="number"
                    step="0.01"
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    placeholder="0.00"
                    data-testid="payout-amount-input"
                  />
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-4">
                  <h4 className="font-semibold text-slate-900 mb-2">Termo de Resgate</h4>
                  <p className="text-sm text-slate-600 mb-3">
                    Ao solicitar o resgate, você concorda que:
                  </p>
                  <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
                    <li>O valor será processado em até 5 dias úteis</li>
                    <li>A transferência será realizada após aprovação do Admin</li>
                    <li>Você confirma que os dados bancários estão corretos</li>
                    <li>As comissões serão marcadas como "solicitadas"</li>
                  </ul>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="accept_terms"
                    checked={acceptedTerms}
                    onCheckedChange={setAcceptedTerms}
                    data-testid="accept-terms-checkbox"
                  />
                  <Label htmlFor="accept_terms" className="cursor-pointer">
                    Li e aceito os termos de resgate
                  </Label>
                </div>

                <Button
                  onClick={handleRequestPayout}
                  className="w-full bg-green-600 hover:bg-green-700"
                  disabled={!acceptedTerms || !payoutAmount}
                  data-testid="confirm-payout-btn"
                >
                  Confirmar Solicitação
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Minhas Solicitações */}
        {payoutRequests.length > 0 && (
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm mb-8">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">Minhas Solicitações de Resgate</h3>
            <div className="space-y-3">
              {payoutRequests.map((payout, index) => (
                <div key={index} className="p-4 bg-slate-50 rounded border border-slate-200" data-testid={`payout-${index}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-slate-900">R$ {payout.amount_requested.toFixed(2)}</p>
                      <p className="text-sm text-slate-600">
                        Solicitado em: {new Date(payout.created_at).toLocaleDateString('pt-BR')}
                      </p>
                      {payout.notes && (
                        <p className="text-sm text-slate-500 mt-1">{payout.notes}</p>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      payout.status === 'paid' ? 'bg-green-100 text-green-700' :
                      payout.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                      payout.status === 'rejected' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {payout.status === 'paid' ? 'PAGO' :
                       payout.status === 'approved' ? 'APROVADO' :
                       payout.status === 'rejected' ? 'REJEITADO' : 'PENDENTE'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Histórico de Comissões */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">Histórico de Comissões</h3>
          {commissions.length > 0 ? (
            <div className="space-y-2">
              {commissions.map((comm, index) => (
                <div key={index} className="flex justify-between items-center p-3 bg-slate-50 rounded" data-testid={`commission-${index}`}>
                  <div>
                    <p className="text-sm text-slate-600">Empresa ID: {comm.company_id.substring(0, 8)}...</p>
                    <p className="text-xs text-slate-500">{new Date(comm.created_at).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="font-semibold text-slate-900">R$ {comm.amount.toFixed(2)}</p>
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      comm.status === 'paid' ? 'bg-green-100 text-green-700' :
                      comm.status === 'available' ? 'bg-blue-100 text-blue-700' :
                      comm.status === 'requested' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {comm.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-center py-8">Nenhuma comissão registrada ainda.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default Comissoes;

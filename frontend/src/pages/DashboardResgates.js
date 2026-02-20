import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { DollarSign, CheckCircle2, XCircle, Clock, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function DashboardResgates() {
  const { user, logout } = useAuth();
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedPayout, setSelectedPayout] = useState(null);
  const [rejectNotes, setRejectNotes] = useState('');

  useEffect(() => {
    fetchPayouts();
  }, []);

  const fetchPayouts = async () => {
    try {
      const response = await axios.get(`${API}/payouts/admin/all`);
      setPayouts(response.data);
    } catch (error) {
      console.error('Error fetching payouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (payoutId) => {
    try {
      await axios.put(`${API}/payouts/${payoutId}/approve`);
      toast.success('Resgate aprovado!');
      fetchPayouts();
    } catch (error) {
      console.error('Error approving payout:', error);
      toast.error('Erro ao aprovar resgate');
    }
  };

  const handleReject = async () => {
    if (!selectedPayout || !rejectNotes) {
      toast.error('Digite o motivo da rejeição');
      return;
    }

    try {
      await axios.put(`${API}/payouts/${selectedPayout.id}/reject?notes=${encodeURIComponent(rejectNotes)}`);
      toast.success('Resgate rejeitado');
      setShowRejectModal(false);
      setSelectedPayout(null);
      setRejectNotes('');
      fetchPayouts();
    } catch (error) {
      console.error('Error rejecting payout:', error);
      toast.error('Erro ao rejeitar resgate');
    }
  };

  const handleMarkPaid = async (payoutId) => {
    try {
      await axios.put(`${API}/payouts/${payoutId}/mark-paid`);
      toast.success('Resgate marcado como pago!');
      fetchPayouts();
    } catch (error) {
      console.error('Error marking payout as paid:', error);
      toast.error('Erro ao marcar como pago');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  const requestedPayouts = payouts.filter(p => p.status === 'requested');
  const approvedPayouts = payouts.filter(p => p.status === 'approved');
  const paidPayouts = payouts.filter(p => p.status === 'paid');
  const rejectedPayouts = payouts.filter(p => p.status === 'rejected');

  return (
    <div className="min-h-screen bg-slate-50" data-testid="resgates-dashboard">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">NR-1 SOCIAL</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Dashboard Principal
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              Resgates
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
          <h2 className="text-3xl font-semibold text-slate-900">Central de Resgates</h2>
          <p className="text-slate-600">Gerencie solicitações de resgate de comissões</p>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-yellow-600" />
              <div>
                <p className="text-sm text-slate-600">Pendentes</p>
                <p className="text-2xl font-bold text-yellow-600">{requestedPayouts.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-slate-600">Aprovados</p>
                <p className="text-2xl font-bold text-blue-600">{approvedPayouts.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <DollarSign className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-slate-600">Pagos</p>
                <p className="text-2xl font-bold text-green-600">{paidPayouts.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <XCircle className="h-8 w-8 text-red-600" />
              <div>
                <p className="text-sm text-slate-600">Rejeitados</p>
                <p className="text-2xl font-bold text-red-600">{rejectedPayouts.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Solicitações Pendentes */}
        {requestedPayouts.length > 0 && (
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm mb-8">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">⏳ Solicitações Pendentes</h3>
            <div className="space-y-3">
              {requestedPayouts.map((payout, index) => (
                <div key={index} className="p-4 bg-yellow-50 rounded border border-yellow-200" data-testid={`pending-${index}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-slate-900 text-lg">{payout.requester_name}</p>
                      <p className="text-sm text-slate-600">{payout.requester_email}</p>
                      <p className="text-sm text-slate-500 capitalize">Tipo: {payout.requester_type}</p>
                      <p className="text-sm text-slate-500">
                        Solicitado em: {new Date(payout.created_at).toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-green-600 mb-3">R$ {payout.amount_requested.toFixed(2)}</p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleApprove(payout.id)}
                          className="bg-green-600 hover:bg-green-700"
                          data-testid={`approve-${index}`}
                        >
                          <CheckCircle2 className="h-4 w-4 mr-1" />
                          Aprovar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedPayout(payout);
                            setShowRejectModal(true);
                          }}
                          data-testid={`reject-${index}`}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Rejeitar
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Aprovados (Aguardando Pagamento) */}
        {approvedPayouts.length > 0 && (
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm mb-8">
            <h3 className="text-xl font-semibold text-slate-900 mb-4">✅ Aprovados (Aguardando Pagamento)</h3>
            <div className="space-y-3">
              {approvedPayouts.map((payout, index) => (
                <div key={index} className="p-4 bg-blue-50 rounded border border-blue-200" data-testid={`approved-${index}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-slate-900 text-lg">{payout.requester_name}</p>
                      <p className="text-sm text-slate-600">{payout.requester_email}</p>
                      <p className="text-sm text-slate-500">
                        Aprovado em: {new Date(payout.processed_at).toLocaleString('pt-BR')}
                      </p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-green-600 mb-3">R$ {payout.amount_requested.toFixed(2)}</p>
                      <Button
                        size="sm"
                        onClick={() => handleMarkPaid(payout.id)}
                        className="bg-green-600 hover:bg-green-700"
                        data-testid={`mark-paid-${index}`}
                      >
                        <DollarSign className="h-4 w-4 mr-1" />
                        Marcar como Pago
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Histórico Completo */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h3 className="text-xl font-semibold text-slate-900 mb-4">📊 Histórico Completo</h3>
          {payouts.length > 0 ? (
            <div className="space-y-2">
              {payouts.map((payout, index) => (
                <div key={index} className="flex justify-between items-center p-3 bg-slate-50 rounded" data-testid={`history-${index}`}>
                  <div>
                    <p className="font-semibold text-slate-900">{payout.requester_name}</p>
                    <p className="text-sm text-slate-600 capitalize">{payout.requester_type}</p>
                    <p className="text-xs text-slate-500">{new Date(payout.created_at).toLocaleString('pt-BR')}</p>
                    {payout.notes && <p className="text-xs text-red-600 mt-1">Motivo: {payout.notes}</p>}
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="font-semibold text-slate-900">R$ {payout.amount_requested.toFixed(2)}</p>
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
          ) : (
            <p className="text-slate-500 text-center py-8">Nenhuma solicitação registrada ainda.</p>
          )}
        </div>

        {/* Modal Rejeitar */}
        <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
          <DialogContent data-testid="reject-modal">
            <DialogHeader>
              <DialogTitle>Rejeitar Solicitação</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {selectedPayout && (
                <div className="bg-slate-50 p-4 rounded">
                  <p className="font-semibold">{selectedPayout.requester_name}</p>
                  <p className="text-sm text-slate-600">Valor: R$ {selectedPayout.amount_requested.toFixed(2)}</p>
                </div>
              )}
              <div>
                <Label htmlFor="reject_notes">Motivo da Rejeição *</Label>
                <Textarea
                  id="reject_notes"
                  value={rejectNotes}
                  onChange={(e) => setRejectNotes(e.target.value)}
                  placeholder="Ex: Dados bancários incorretos, documentação pendente..."
                  rows={4}
                  data-testid="reject-notes-textarea"
                />
              </div>
              <Button
                onClick={handleReject}
                className="w-full bg-red-600 hover:bg-red-700"
                disabled={!rejectNotes}
                data-testid="confirm-reject-btn"
              >
                Confirmar Rejeição
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

export default DashboardResgates;

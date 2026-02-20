import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { Button } from '@/components/ui/button';
import { 
  Scale, Building2, User, Check, X, Clock, AlertTriangle, 
  ChevronRight, Loader2, Filter, RefreshCw, Mail, Briefcase
} from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

function LawyerApprovalPage() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [connections, setConnections] = useState([]);
  const [stats, setStats] = useState({ total: 0, pendente: 0, aprovado: 0, rejeitado: 0 });
  const [filter, setFilter] = useState('pendente');
  const [processing, setProcessing] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    fetchData();
  }, [filter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [connectionsRes, statsRes] = await Promise.all([
        axios.get(`${API}/api/admin/lawyer-connections`, {
          params: { status: filter || undefined },
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/api/admin/lawyer-connections/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      
      setConnections(connectionsRes.data.connections || []);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (connectionId) => {
    setProcessing(connectionId);
    try {
      await axios.post(
        `${API}/api/admin/lawyer-connections/${connectionId}/approve`,
        { status: 'aprovado' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Conexão aprovada com sucesso!');
      fetchData();
    } catch (error) {
      toast.error('Erro ao aprovar conexão');
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async () => {
    if (!showRejectModal) return;
    
    setProcessing(showRejectModal);
    try {
      await axios.post(
        `${API}/api/admin/lawyer-connections/${showRejectModal}/approve`,
        { status: 'rejeitado', reason: rejectReason || undefined },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Conexão rejeitada');
      setShowRejectModal(null);
      setRejectReason('');
      fetchData();
    } catch (error) {
      toast.error('Erro ao rejeitar conexão');
    } finally {
      setProcessing(null);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pendente: { color: 'bg-amber-500/20 text-amber-400', icon: Clock, label: 'Pendente' },
      aprovado: { color: 'bg-green-500/20 text-green-400', icon: Check, label: 'Aprovado' },
      rejeitado: { color: 'bg-red-500/20 text-red-400', icon: X, label: 'Rejeitado' }
    };
    const b = badges[status] || badges.pendente;
    const Icon = b.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${b.color}`}>
        <Icon className="h-3 w-3" />
        {b.label}
      </span>
    );
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
            <Link to="/dashboard/admin" className="hover:text-white">Dashboard Admin</Link>
            <ChevronRight className="h-4 w-4" />
            <span className="text-white">Aprovação de Conexões</span>
          </div>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2 flex items-center gap-3" data-testid="lawyer-approval-title">
                <Scale className="h-8 w-8 text-purple-500" />
                Aprovação Advogado-Empresa
              </h1>
              <p className="text-slate-400">
                Gerencie solicitações de conexão entre advogados e empresas
              </p>
            </div>
            
            <Button
              onClick={fetchData}
              variant="outline"
              className="border-slate-700"
              data-testid="refresh-btn"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 text-sm">Total</span>
              <Briefcase className="h-5 w-5 text-slate-600" />
            </div>
            <p className="text-2xl font-bold mt-1">{stats.total}</p>
          </div>
          <div 
            className={`bg-slate-900 border rounded-xl p-4 cursor-pointer transition-colors ${filter === 'pendente' ? 'border-amber-500' : 'border-slate-800 hover:border-slate-600'}`}
            onClick={() => setFilter('pendente')}
          >
            <div className="flex items-center justify-between">
              <span className="text-amber-400 text-sm">Pendentes</span>
              <Clock className="h-5 w-5 text-amber-500" />
            </div>
            <p className="text-2xl font-bold mt-1">{stats.pendente}</p>
          </div>
          <div 
            className={`bg-slate-900 border rounded-xl p-4 cursor-pointer transition-colors ${filter === 'aprovado' ? 'border-green-500' : 'border-slate-800 hover:border-slate-600'}`}
            onClick={() => setFilter('aprovado')}
          >
            <div className="flex items-center justify-between">
              <span className="text-green-400 text-sm">Aprovados</span>
              <Check className="h-5 w-5 text-green-500" />
            </div>
            <p className="text-2xl font-bold mt-1">{stats.aprovado}</p>
          </div>
          <div 
            className={`bg-slate-900 border rounded-xl p-4 cursor-pointer transition-colors ${filter === 'rejeitado' ? 'border-red-500' : 'border-slate-800 hover:border-slate-600'}`}
            onClick={() => setFilter('rejeitado')}
          >
            <div className="flex items-center justify-between">
              <span className="text-red-400 text-sm">Rejeitados</span>
              <X className="h-5 w-5 text-red-500" />
            </div>
            <p className="text-2xl font-bold mt-1">{stats.rejeitado}</p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex gap-2 mb-6">
          <Button
            size="sm"
            variant={filter === '' ? 'default' : 'ghost'}
            onClick={() => setFilter('')}
            className={filter === '' ? 'bg-purple-600' : ''}
          >
            <Filter className="h-4 w-4 mr-1" />
            Todas
          </Button>
          <Button
            size="sm"
            variant={filter === 'pendente' ? 'default' : 'ghost'}
            onClick={() => setFilter('pendente')}
            className={filter === 'pendente' ? 'bg-amber-600' : ''}
          >
            <Clock className="h-4 w-4 mr-1" />
            Pendentes ({stats.pendente})
          </Button>
          <Button
            size="sm"
            variant={filter === 'aprovado' ? 'default' : 'ghost'}
            onClick={() => setFilter('aprovado')}
            className={filter === 'aprovado' ? 'bg-green-600' : ''}
          >
            <Check className="h-4 w-4 mr-1" />
            Aprovados
          </Button>
          <Button
            size="sm"
            variant={filter === 'rejeitado' ? 'default' : 'ghost'}
            onClick={() => setFilter('rejeitado')}
            className={filter === 'rejeitado' ? 'bg-red-600' : ''}
          >
            <X className="h-4 w-4 mr-1" />
            Rejeitados
          </Button>
        </div>

        {/* Connections List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 text-purple-500 animate-spin" />
          </div>
        ) : connections.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
            <Scale className="h-16 w-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Nenhuma solicitação encontrada</h3>
            <p className="text-slate-400">
              {filter === 'pendente' 
                ? 'Não há solicitações pendentes de aprovação'
                : `Não há solicitações com status "${filter || 'todos'}"`}
            </p>
          </div>
        ) : (
          <div className="space-y-4" data-testid="connections-list">
            {connections.map((conn) => (
              <div 
                key={conn.id} 
                className="bg-slate-900 border border-slate-800 rounded-xl p-6"
                data-testid={`connection-${conn.id}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex gap-6">
                    {/* Advogado Info */}
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                        <Scale className="h-6 w-6 text-purple-400" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wider">Advogado</p>
                        <p className="font-semibold text-lg">{conn.advogado?.name || 'Desconhecido'}</p>
                        {conn.advogado?.email && (
                          <p className="text-slate-400 text-sm flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {conn.advogado.email}
                          </p>
                        )}
                        {conn.advogado?.oab_number && (
                          <p className="text-slate-500 text-sm">OAB: {conn.advogado.oab_number}</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="text-slate-600 flex items-center">
                      <ChevronRight className="h-6 w-6" />
                    </div>
                    
                    {/* Empresa Info */}
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-teal-500/20 rounded-xl flex items-center justify-center">
                        <Building2 className="h-6 w-6 text-teal-400" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 uppercase tracking-wider">Empresa</p>
                        <p className="font-semibold text-lg">{conn.empresa?.name || 'Desconhecida'}</p>
                        {conn.empresa?.cnpj && (
                          <p className="text-slate-400 text-sm">CNPJ: {conn.empresa.cnpj}</p>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    {getStatusBadge(conn.status)}
                    <p className="text-slate-500 text-xs mt-2">
                      Solicitado em: {formatDate(conn.requested_at || conn.connected_at)}
                    </p>
                    {conn.rejection_reason && (
                      <p className="text-red-400 text-xs mt-1">
                        Motivo: {conn.rejection_reason}
                      </p>
                    )}
                  </div>
                </div>
                
                {/* Action Buttons - Only for pending */}
                {conn.status === 'pendente' && (
                  <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-slate-800">
                    <Button
                      variant="outline"
                      className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                      onClick={() => setShowRejectModal(conn.id)}
                      disabled={processing === conn.id}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Rejeitar
                    </Button>
                    <Button
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => handleApprove(conn.id)}
                      disabled={processing === conn.id}
                    >
                      {processing === conn.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Check className="h-4 w-4 mr-2" />
                          Aprovar
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-red-500/20 rounded-full flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-red-400" />
              </div>
              <div>
                <h3 className="text-xl font-semibold">Rejeitar Conexão</h3>
                <p className="text-slate-400 text-sm">Esta ação não pode ser desfeita</p>
              </div>
            </div>
            
            <div className="mb-6">
              <label className="block text-sm text-slate-400 mb-2">
                Motivo da rejeição (opcional)
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white resize-none"
                rows={3}
                placeholder="Informe o motivo da rejeição..."
              />
            </div>
            
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 border-slate-700"
                onClick={() => {
                  setShowRejectModal(null);
                  setRejectReason('');
                }}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-red-600 hover:bg-red-700"
                onClick={handleReject}
                disabled={processing === showRejectModal}
              >
                {processing === showRejectModal ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'Confirmar Rejeição'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LawyerApprovalPage;

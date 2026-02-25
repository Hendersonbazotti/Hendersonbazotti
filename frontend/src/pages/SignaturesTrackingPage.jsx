import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { 
  FileText, ChevronRight, Clock, CheckCircle2, Bell,
  User, Building2, Calendar, Search, Filter, Loader2,
  AlertTriangle, Mail, RefreshCw, PenTool
} from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

function SignaturesTrackingPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [signatures, setSignatures] = useState(null);
  const [filter, setFilter] = useState('all'); // all, pending, signed
  const [searchTerm, setSearchTerm] = useState('');
  const [notifying, setNotifying] = useState(null);

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (tenantId) {
      fetchSignatures();
    }
  }, [tenantId]);

  const fetchSignatures = async () => {
    try {
      const response = await axios.get(`${API}/api/campaign-results/tenant/${tenantId}/signatures/tracking`);
      setSignatures(response.data);
    } catch (error) {
      console.error('Error fetching signatures:', error);
      toast.error('Erro ao carregar assinaturas');
    } finally {
      setLoading(false);
    }
  };

  const sendReminder = async (signatureId, responsibleName) => {
    setNotifying(signatureId);
    try {
      await axios.post(`${API}/api/campaign-results/signatures/${signatureId}/notify`);
      toast.success(`Lembrete enviado para ${responsibleName}`);
    } catch (error) {
      toast.error('Erro ao enviar lembrete');
    } finally {
      setNotifying(null);
    }
  };

  const getFilteredSignatures = () => {
    let filtered = signatures?.all || [];
    
    if (filter === 'pending') {
      filtered = signatures?.pending || [];
    } else if (filter === 'signed') {
      filtered = signatures?.signed || [];
    }
    
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(s => 
        s.responsible_name?.toLowerCase().includes(search) ||
        s.document_type?.toLowerCase().includes(search)
      );
    }
    
    return filtered;
  };

  const getDocumentName = (type) => {
    const names = {
      risk_report: "Relatório de Risco",
      evidence_dossier: "Dossiê de Evidências",
      action_plan: "Plano de Ação",
      meeting_minutes: "Ata de Reunião",
      evidence_trail: "Trilha de Evidências",
      recommendations: "Recomendações"
    };
    return names[type] || type;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-teal-500 animate-spin" />
      </div>
    );
  }

  const filteredSignatures = getFilteredSignatures();

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
            <Link to="/dashboard/empresa" className="hover:text-white">Dashboard</Link>
            <ChevronRight className="h-4 w-4" />
            <span className="text-white">Acompanhamento de Assinaturas</span>
          </div>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2" data-testid="signatures-title">
                <PenTool className="h-8 w-8 inline mr-3 text-teal-400" />
                Acompanhamento de Assinaturas
              </h1>
              <p className="text-slate-400">
                Monitore o status de todos os documentos enviados para assinatura
              </p>
            </div>
            
            <Button onClick={fetchSignatures} variant="outline" className="border-slate-700">
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div 
            onClick={() => setFilter('all')}
            className={`bg-slate-900 border rounded-xl p-4 cursor-pointer transition-colors ${
              filter === 'all' ? 'border-teal-500' : 'border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <FileText className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{signatures?.stats?.total || 0}</p>
                <p className="text-slate-400 text-sm">Total de Solicitações</p>
              </div>
            </div>
          </div>
          
          <div 
            onClick={() => setFilter('pending')}
            className={`bg-slate-900 border rounded-xl p-4 cursor-pointer transition-colors ${
              filter === 'pending' ? 'border-amber-500' : 'border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                <Clock className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{signatures?.stats?.pending_count || 0}</p>
                <p className="text-slate-400 text-sm">Pendentes</p>
              </div>
            </div>
          </div>
          
          <div 
            onClick={() => setFilter('signed')}
            className={`bg-slate-900 border rounded-xl p-4 cursor-pointer transition-colors ${
              filter === 'signed' ? 'border-green-500' : 'border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{signatures?.stats?.signed_count || 0}</p>
                <p className="text-slate-400 text-sm">Assinados</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por responsável ou documento..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          {filteredSignatures.length === 0 ? (
            <div className="p-12 text-center">
              <PenTool className="h-16 w-16 text-slate-700 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">Nenhuma solicitação encontrada</p>
              <p className="text-slate-500 text-sm mt-2">
                As solicitações de assinatura aparecerão aqui
              </p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-slate-800/50">
                <tr>
                  <th className="text-left p-4 text-slate-400 font-medium">Documento</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Responsável</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Setor</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Enviado em</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Status</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Devolvido em</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredSignatures.map((sig) => (
                  <tr key={sig.id} className="border-t border-slate-800 hover:bg-slate-800/30">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-slate-500" />
                        <span>{getDocumentName(sig.document_type)}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <p className="font-medium">{sig.responsible_name}</p>
                        <p className="text-slate-500 text-sm">{sig.responsible_email}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <p className="text-slate-300">{sig.responsible_role}</p>
                        <p className="text-slate-500 text-sm">{sig.responsible_sector}</p>
                      </div>
                    </td>
                    <td className="p-4 text-slate-400">
                      {new Date(sig.sent_at).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="p-4">
                      {sig.status === 'signed' ? (
                        <span className="flex items-center gap-1 text-green-400 bg-green-500/10 px-2 py-1 rounded-full text-sm w-fit">
                          <CheckCircle2 className="h-3 w-3" />
                          Assinado
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-amber-400 bg-amber-500/10 px-2 py-1 rounded-full text-sm w-fit">
                          <Clock className="h-3 w-3" />
                          Pendente
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-slate-400">
                      {sig.returned_at 
                        ? new Date(sig.returned_at).toLocaleDateString('pt-BR')
                        : '-'
                      }
                    </td>
                    <td className="p-4">
                      {sig.status === 'pending' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-amber-400 hover:text-amber-300 hover:bg-amber-500/10"
                          onClick={() => sendReminder(sig.id, sig.responsible_name)}
                          disabled={notifying === sig.id}
                        >
                          {notifying === sig.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Bell className="h-4 w-4 mr-1" />
                              Cobrar
                            </>
                          )}
                        </Button>
                      )}
                      {sig.status === 'signed' && (
                        <Link to={`/dashboard/empresa/campanhas/${sig.campaign_id}/resultados`}>
                          <Button size="sm" variant="ghost" className="text-teal-400">
                            Ver Campanha
                          </Button>
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pending Alert */}
        {signatures?.stats?.pending_count > 0 && (
          <div className="mt-6 bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 text-amber-400" />
              <div>
                <p className="font-medium text-amber-300">
                  {signatures.stats.pending_count} documento(s) aguardando assinatura
                </p>
                <p className="text-amber-400/70 text-sm">
                  Clique em "Cobrar" para enviar um lembrete ao responsável
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SignaturesTrackingPage;

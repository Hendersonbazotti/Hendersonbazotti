import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { 
  FileText, Check, Clock, PenTool, AlertTriangle, 
  CheckCircle2, Loader2, Download, ChevronRight, Shield
} from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

const DOCUMENT_TYPES = {
  risk_report: { name: "Relatório de Risco Psicossocial", icon: AlertTriangle, color: "red" },
  evidence_dossier: { name: "Dossiê de Evidências", icon: FileText, color: "blue" },
  action_plan: { name: "Relatório de Plano de Ação", icon: FileText, color: "green" },
  meeting_minutes: { name: "Ata de Reunião", icon: FileText, color: "purple" },
  evidence_trail: { name: "Trilha de Evidências", icon: FileText, color: "amber" },
  recommendations: { name: "Relatório de Recomendações", icon: FileText, color: "teal" }
};

function SignerPanelPage() {
  const { userId } = useParams();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [signing, setSigning] = useState(null);
  const [signatureModal, setSignatureModal] = useState(false);
  const [selectedSignature, setSelectedSignature] = useState(null);
  
  // Form states
  const [signerName, setSignerName] = useState('');
  const [signerRole, setSignerRole] = useState('');
  const [signerCPF, setSignerCPF] = useState('');

  useEffect(() => {
    fetchPendingSignatures();
  }, [userId]);

  const fetchPendingSignatures = async () => {
    try {
      const response = await axios.get(`${API}/api/campaign-results/signer-panel/${userId}`);
      setData(response.data);
    } catch (error) {
      console.error('Error fetching signatures:', error);
      toast.error('Erro ao carregar documentos');
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async () => {
    if (!signerName || !signerRole) {
      toast.error('Preencha nome e cargo');
      return;
    }
    
    setSigning(selectedSignature.id);
    try {
      await axios.post(`${API}/api/campaign-results/signature-request/${selectedSignature.id}/return`, {
        document_type: selectedSignature.document_type,
        signer_name: signerName,
        signer_role: signerRole,
        signer_cpf: signerCPF || null
      });
      toast.success('Documento assinado com sucesso!');
      setSignatureModal(false);
      setSelectedSignature(null);
      setSignerName('');
      setSignerRole('');
      setSignerCPF('');
      fetchPendingSignatures();
    } catch (error) {
      toast.error('Erro ao assinar documento');
    } finally {
      setSigning(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-teal-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800">
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-teal-500/20 rounded-xl flex items-center justify-center">
              <Shield className="h-6 w-6 text-teal-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Painel de Assinatura</h1>
              <p className="text-slate-400 text-sm">NR-1 SOCIAL - Conformidade NR-1</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                <Clock className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{data?.total_pending || 0}</p>
                <p className="text-slate-400 text-sm">Pendentes</p>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{data?.total_completed || 0}</p>
                <p className="text-slate-400 text-sm">Assinados</p>
              </div>
            </div>
          </div>
        </div>

        {/* Pending Documents */}
        {data?.pending?.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-400" />
              Documentos Aguardando Assinatura
            </h2>
            
            <div className="space-y-4">
              {data.pending.map((sig) => {
                const docType = DOCUMENT_TYPES[sig.document_type] || { name: sig.document_type, icon: FileText, color: "blue" };
                const Icon = docType.icon;
                
                return (
                  <div 
                    key={sig.id}
                    className="bg-slate-900 border border-amber-500/30 rounded-xl p-5"
                    data-testid={`pending-doc-${sig.id}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 bg-${docType.color}-500/20 rounded-xl flex items-center justify-center`}>
                          <Icon className={`h-6 w-6 text-${docType.color}-400`} />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{docType.name}</h3>
                          <p className="text-slate-400 text-sm">Campanha ID: {sig.campaign_id}</p>
                          <p className="text-slate-500 text-xs mt-1">
                            Enviado em: {new Date(sig.sent_at).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          className="border-slate-700 text-slate-300"
                          onClick={() => window.open(`${API}/api/campaign-results/${sig.campaign_id}/download/${sig.document_type}`, '_blank')}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Ver PDF
                        </Button>
                        <Button
                          className="bg-teal-600 hover:bg-teal-700"
                          onClick={() => {
                            setSelectedSignature(sig);
                            setSignatureModal(true);
                          }}
                        >
                          <PenTool className="h-4 w-4 mr-2" />
                          Assinar
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Completed Documents */}
        {data?.completed?.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-400" />
              Documentos Assinados
            </h2>
            
            <div className="space-y-3">
              {data.completed.map((sig) => {
                const docType = DOCUMENT_TYPES[sig.document_type] || { name: sig.document_type };
                
                return (
                  <div 
                    key={sig.id}
                    className="bg-slate-900 border border-green-500/30 rounded-xl p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium">{docType.name}</h3>
                        <p className="text-slate-400 text-sm">
                          Assinado em: {new Date(sig.signed_at).toLocaleDateString('pt-BR')}
                        </p>
                        {sig.signature_hash && (
                          <p className="text-teal-400 text-xs font-mono mt-1">
                            Hash: {sig.signature_hash}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-green-400">
                        <Check className="h-5 w-5" />
                        <span>Assinado</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Empty state */}
        {(!data?.pending?.length && !data?.completed?.length) && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="h-8 w-8 text-slate-500" />
            </div>
            <h3 className="text-xl font-medium text-slate-300 mb-2">Nenhum documento</h3>
            <p className="text-slate-500">Você não possui documentos para assinar no momento.</p>
          </div>
        )}
      </div>

      {/* Signature Modal */}
      {signatureModal && selectedSignature && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6">
            <h3 className="text-xl font-semibold mb-4">Assinar Documento</h3>
            <p className="text-slate-400 mb-6">
              Você está prestes a assinar: {DOCUMENT_TYPES[selectedSignature.document_type]?.name || selectedSignature.document_type}
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
                  placeholder="Seu nome completo"
                />
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Cargo *</label>
                <input
                  type="text"
                  value={signerRole}
                  onChange={(e) => setSignerRole(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
                  placeholder="Ex: Gerente de RH"
                />
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">CPF (opcional)</label>
                <input
                  type="text"
                  value={signerCPF}
                  onChange={(e) => setSignerCPF(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
                  placeholder="000.000.000-00"
                />
              </div>
              
              <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" className="mt-1" required />
                  <span className="text-sm text-slate-300">
                    Declaro que li e concordo com o conteúdo deste documento, 
                    assumindo responsabilidade pela veracidade das informações.
                  </span>
                </label>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                className="flex-1 border-slate-700"
                onClick={() => {
                  setSignatureModal(false);
                  setSelectedSignature(null);
                }}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-teal-600 hover:bg-teal-700"
                onClick={handleSign}
                disabled={signing === selectedSignature.id}
              >
                {signing === selectedSignature.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <PenTool className="h-4 w-4 mr-2" />
                    Assinar e Devolver
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SignerPanelPage;

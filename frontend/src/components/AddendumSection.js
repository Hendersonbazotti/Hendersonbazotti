import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  FileSignature, AlertTriangle, CheckCircle2, 
  Loader2, FileText, Percent, Shield, Check, XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';

const API = process.env.REACT_APP_BACKEND_URL;

export function AddendumModal({ isOpen, onClose, onSigned, addendum }) {
  const [loading, setLoading] = useState(false);
  const [signerName, setSignerName] = useState('');
  const [signerDocument, setSignerDocument] = useState('');
  const [accepted, setAccepted] = useState(false);

  const handleSign = async () => {
    if (!signerName || signerName.length < 3) {
      toast.error('Digite seu nome completo');
      return;
    }
    if (!signerDocument || signerDocument.length < 11) {
      toast.error('Digite seu CPF ou CNPJ');
      return;
    }
    if (!accepted) {
      toast.error('Você deve concordar com os termos');
      return;
    }

    setLoading(true);
    try {
      await axios.post(
        `${API}/api/addendums/${addendum.id}/sign`,
        {
          signer_name: signerName,
          signer_document: signerDocument
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      );
      toast.success('Aditivo assinado com sucesso!');
      onSigned?.();
      onClose();
    } catch (error) {
      console.error('Error signing addendum:', error);
      toast.error(error.response?.data?.detail || 'Erro ao assinar aditivo');
    } finally {
      setLoading(false);
    }
  };

  if (!addendum) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden" data-testid="addendum-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <FileSignature className="h-6 w-6 text-blue-600" />
            {addendum.title}
          </DialogTitle>
          <DialogDescription>
            Leia atentamente e assine para confirmar seu aceite
          </DialogDescription>
        </DialogHeader>

        {/* Conteúdo do Aditivo */}
        <ScrollArea className="h-[400px] border rounded-lg p-4 bg-slate-50">
          <div 
            className="prose prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: addendum.content_html }}
          />
        </ScrollArea>

        {/* Resumo das Comissões */}
        {addendum.commission_rules && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
            <h4 className="font-semibold text-blue-900 flex items-center gap-2 mb-2">
              <Percent className="h-4 w-4" />
              Resumo das Comissões
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              {addendum.commission_rules.contabilidade && (
                <div>
                  <p className="text-blue-700">
                    <strong>Contabilidade:</strong> {addendum.commission_rules.contabilidade.nr1_percent}% NR-1 | {addendum.commission_rules.contabilidade.telemedicina_percent}% Telemedicina
                  </p>
                </div>
              )}
              {addendum.commission_rules.representante && (
                <div>
                  <p className="text-blue-700">
                    <strong>Representante:</strong> {addendum.commission_rules.representante.nr1_percent}% NR-1 | {addendum.commission_rules.representante.telemedicina_percent}% Telemedicina
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Resumo da Política de Marca */}
        {addendum.policy_rules && (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mt-4">
            <h4 className="font-semibold text-purple-900 flex items-center gap-2 mb-3">
              <Shield className="h-4 w-4" />
              Resumo da Política
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              {addendum.policy_rules.allowed && (
                <div>
                  <p className="font-medium text-green-700 mb-2 flex items-center gap-1">
                    <Check className="h-3 w-3" /> Permitido:
                  </p>
                  <ul className="space-y-1 text-green-600">
                    {addendum.policy_rules.allowed.slice(0, 3).map((item, i) => (
                      <li key={i} className="text-xs">• {item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {addendum.policy_rules.prohibited && (
                <div>
                  <p className="font-medium text-red-700 mb-2 flex items-center gap-1">
                    <XCircle className="h-3 w-3" /> Proibido:
                  </p>
                  <ul className="space-y-1 text-red-600">
                    {addendum.policy_rules.prohibited.slice(0, 3).map((item, i) => (
                      <li key={i} className="text-xs">• {item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Formulário de Assinatura */}
        <div className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Nome Completo</label>
              <Input
                placeholder="Seu nome completo"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                data-testid="addendum-signer-name"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">CPF ou CNPJ</label>
              <Input
                placeholder="000.000.000-00"
                value={signerDocument}
                onChange={(e) => setSignerDocument(e.target.value)}
                data-testid="addendum-signer-document"
              />
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Checkbox
              id="accept-addendum"
              checked={accepted}
              onCheckedChange={setAccepted}
              data-testid="addendum-accept-checkbox"
            />
            <label htmlFor="accept-addendum" className="text-sm text-slate-600">
              Li e concordo com os termos deste aditivo de comissões. Entendo que este documento 
              passa a fazer parte do meu contrato de parceria.
            </label>
          </div>
        </div>

        {/* Botões */}
        <div className="flex justify-end gap-3 mt-4">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSign} 
            disabled={loading || !accepted}
            className="bg-blue-600 hover:bg-blue-700"
            data-testid="addendum-sign-button"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Assinando...
              </>
            ) : (
              <>
                <FileSignature className="h-4 w-4 mr-2" />
                Assinar Aditivo
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PendingAddendumBanner({ onSignComplete }) {
  const [pendingAddendums, setPendingAddendums] = useState([]);
  const [selectedAddendum, setSelectedAddendum] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPendingAddendums();
  }, []);

  const fetchPendingAddendums = async () => {
    try {
      const response = await axios.get(`${API}/api/addendums/pending`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      setPendingAddendums(response.data.pending || []);
    } catch (error) {
      console.error('Error fetching pending addendums:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSigned = () => {
    fetchPendingAddendums();
    onSignComplete?.();
  };

  if (loading || pendingAddendums.length === 0) {
    return null;
  }

  return (
    <>
      <div 
        className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6"
        data-testid="pending-addendum-banner"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-amber-900">
              Novo Aditivo de Comissões Disponível
            </h3>
            <p className="text-sm text-amber-700 mt-1">
              Há {pendingAddendums.length} aditivo(s) aguardando sua assinatura. 
              Assine para continuar recebendo suas comissões normalmente.
            </p>
            <div className="mt-3 space-y-2">
              {pendingAddendums.map((addendum) => (
                <div 
                  key={addendum.id}
                  className="flex items-center justify-between bg-white rounded-lg p-3 border border-amber-200"
                >
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-amber-600" />
                    <span className="font-medium text-slate-900">{addendum.title}</span>
                    <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded">
                      v{addendum.version}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setSelectedAddendum(addendum)}
                    className="bg-amber-600 hover:bg-amber-700"
                    data-testid={`sign-addendum-${addendum.id}`}
                  >
                    Ler e Assinar
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <AddendumModal
        isOpen={!!selectedAddendum}
        onClose={() => setSelectedAddendum(null)}
        onSigned={handleSigned}
        addendum={selectedAddendum}
      />
    </>
  );
}

export function SignedAddendumsList() {
  const [signatures, setSignatures] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSignatures();
  }, []);

  const fetchSignatures = async () => {
    try {
      const response = await axios.get(`${API}/api/addendums/signatures/me`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      setSignatures(response.data.signatures || []);
    } catch (error) {
      console.error('Error fetching signatures:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (signatures.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500">
        Nenhum aditivo assinado ainda.
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="signed-addendums-list">
      {signatures.map((sig) => (
        <div 
          key={sig.id}
          className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-4"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <div>
              <p className="font-medium text-slate-900">
                Aditivo de Comissões v{sig.addendum_version}
              </p>
              <p className="text-sm text-slate-500">
                Assinado por {sig.signer_name} em {new Date(sig.accepted_at).toLocaleDateString('pt-BR')}
              </p>
            </div>
          </div>
          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
            Assinado
          </span>
        </div>
      ))}
    </div>
  );
}

export default AddendumModal;

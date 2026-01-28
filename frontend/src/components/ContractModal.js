import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { FileText, AlertTriangle, CheckCircle2, Shield } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function ContractModal({ isOpen, onClose, onSigned, contractType }) {
  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [form, setForm] = useState({
    signer_name: '',
    signer_document: '',
    terms_accepted: false,
    privacy_accepted: false
  });

  useEffect(() => {
    if (isOpen && contractType) {
      fetchContract();
    }
  }, [isOpen, contractType]);

  const fetchContract = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/contracts/${contractType}`);
      setContract(response.data);
    } catch (error) {
      console.error('Error fetching contract:', error);
      toast.error('Erro ao carregar contrato');
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async (e) => {
    e.preventDefault();
    
    if (!form.signer_name || form.signer_name.length < 3) {
      toast.error('Digite seu nome completo');
      return;
    }
    
    if (!form.signer_document || form.signer_document.length < 11) {
      toast.error('Digite seu CPF ou CNPJ válido');
      return;
    }
    
    if (!form.terms_accepted) {
      toast.error('Você deve aceitar os termos de uso');
      return;
    }
    
    if (!form.privacy_accepted) {
      toast.error('Você deve aceitar a política de privacidade');
      return;
    }

    setSigning(true);
    try {
      await axios.post(`${API}/contracts/sign/${contractType}`, form);
      toast.success('Contrato assinado com sucesso!');
      if (onSigned) onSigned();
      onClose();
    } catch (error) {
      console.error('Error signing contract:', error);
      toast.error(error.response?.data?.detail || 'Erro ao assinar contrato');
    } finally {
      setSigning(false);
    }
  };

  const formatDocument = (value) => {
    // Remove tudo que não é número
    const numbers = value.replace(/\D/g, '');
    
    // Formata como CPF ou CNPJ
    if (numbers.length <= 11) {
      // CPF: 000.000.000-00
      return numbers
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    } else {
      // CNPJ: 00.000.000/0000-00
      return numbers
        .replace(/^(\d{2})(\d)/, '$1.$2')
        .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
        .replace(/\.(\d{3})(\d)/, '.$1/$2')
        .replace(/(\d{4})(\d)/, '$1-$2')
        .substring(0, 18);
    }
  };

  if (loading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            {contract?.title || 'Contrato'}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {/* Aviso */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-yellow-800">
                Para acessar todas as funcionalidades da plataforma, é necessário ler e aceitar o contrato abaixo.
              </p>
            </div>
          </div>

          {/* Texto do Contrato */}
          <div 
            className="bg-slate-50 border border-slate-200 rounded-lg p-6 mb-6 prose prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: contract?.content || '' }}
          />

          {/* Formulário de Aceite */}
          <form onSubmit={handleSign} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="signer_name">Nome Completo *</Label>
                <Input
                  id="signer_name"
                  value={form.signer_name}
                  onChange={(e) => setForm({...form, signer_name: e.target.value})}
                  placeholder="Seu nome completo"
                  data-testid="contract-signer-name"
                />
              </div>
              <div>
                <Label htmlFor="signer_document">CPF ou CNPJ *</Label>
                <Input
                  id="signer_document"
                  value={form.signer_document}
                  onChange={(e) => setForm({...form, signer_document: formatDocument(e.target.value)})}
                  placeholder="000.000.000-00"
                  data-testid="contract-signer-document"
                />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.terms_accepted}
                  onChange={(e) => setForm({...form, terms_accepted: e.target.checked})}
                  className="mt-1 rounded"
                  data-testid="contract-terms-checkbox"
                />
                <span className="text-sm text-slate-700">
                  Li e aceito os <strong>Termos de Uso</strong> e as cláusulas do contrato acima descrito.
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.privacy_accepted}
                  onChange={(e) => setForm({...form, privacy_accepted: e.target.checked})}
                  className="mt-1 rounded"
                  data-testid="contract-privacy-checkbox"
                />
                <span className="text-sm text-slate-700">
                  Li e aceito a <strong>Política de Privacidade</strong> e autorizo o tratamento dos meus dados conforme a LGPD.
                </span>
              </label>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <Shield className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-blue-800">
                  Ao clicar em "Aceitar e Assinar", você confirma que leu, entendeu e concorda com todos os termos. 
                  Seus dados (nome, documento, IP, data/hora) serão registrados como prova de aceite digital.
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                Ler Depois
              </Button>
              <Button 
                type="submit" 
                className="flex-1 bg-green-600 hover:bg-green-700"
                disabled={signing}
                data-testid="contract-sign-btn"
              >
                {signing ? (
                  <span className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Assinando...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Aceitar e Assinar
                  </span>
                )}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Banner que aparece no topo do dashboard
export function ContractPendingBanner({ onSignClick }) {
  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-yellow-600" />
          <div>
            <p className="font-medium text-yellow-800">Contrato Pendente de Assinatura</p>
            <p className="text-sm text-yellow-700">
              Para acessar todas as funcionalidades e fazer downloads, assine o contrato de parceria.
            </p>
          </div>
        </div>
        <Button onClick={onSignClick} className="bg-yellow-600 hover:bg-yellow-700" data-testid="sign-contract-banner-btn">
          <FileText className="h-4 w-4 mr-2" />
          Assinar Agora
        </Button>
      </div>
    </div>
  );
}

export default ContractModal;

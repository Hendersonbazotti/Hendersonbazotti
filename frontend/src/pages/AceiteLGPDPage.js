import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { CheckCircle2, XCircle, Shield, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AceiteLGPDPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading'); // loading, valid, invalid, accepted, error
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    validateToken();
  }, [token]);

  const validateToken = async () => {
    try {
      const response = await axios.get(`${API}/acceptance/validate/lgpd_consent/${token}`);
      if (response.data.valid) {
        setStatus('valid');
      } else {
        setStatus('invalid');
      }
    } catch (error) {
      console.error('Error validating token:', error);
      if (error.response?.status === 400 && error.response?.data?.detail?.includes('já utilizado')) {
        setStatus('already_used');
      } else {
        setStatus('invalid');
      }
    }
  };

  const handleAccept = async () => {
    setProcessing(true);
    try {
      await axios.post(`${API}/crm/accept-lgpd/${token}`);
      setStatus('accepted');
      toast.success('Consentimento registrado com sucesso!');
    } catch (error) {
      console.error('Error accepting LGPD:', error);
      if (error.response?.data?.detail?.includes('já utilizado')) {
        setStatus('already_used');
      } else {
        setStatus('error');
        toast.error('Erro ao processar consentimento');
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="max-w-lg w-full">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900">CONTABILIDADE OFICIAL NR-1</h1>
          <p className="text-slate-600">Gestão de Riscos Psicossociais</p>
        </div>

        {/* Card Principal */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {status === 'loading' && (
            <div className="text-center py-8">
              <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-slate-600">Verificando token...</p>
            </div>
          )}

          {status === 'valid' && (
            <>
              <div className="text-center mb-6">
                <Shield className="h-16 w-16 text-blue-600 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-slate-900 mb-2">
                  Consentimento LGPD
                </h2>
                <p className="text-slate-600">
                  Para prosseguirmos com o seu atendimento, precisamos do seu consentimento 
                  para tratamento de dados pessoais conforme a Lei Geral de Proteção de Dados.
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-6 mb-6 text-sm text-slate-700 max-h-64 overflow-y-auto">
                <h3 className="font-semibold mb-3">Termos de Consentimento</h3>
                <p className="mb-3">
                  Ao clicar em "Aceitar", você declara que:
                </p>
                <ul className="list-disc list-inside space-y-2">
                  <li>Autoriza a CONTABILIDADE NR-1 a coletar, armazenar e processar seus dados pessoais para fins de prestação de serviços relacionados à gestão de riscos psicossociais (NR-1).</li>
                  <li>Compreende que seus dados serão utilizados exclusivamente para:
                    <ul className="list-disc list-inside ml-4 mt-2">
                      <li>Contato comercial e atendimento</li>
                      <li>Envio de propostas e materiais informativos</li>
                      <li>Prestação dos serviços contratados</li>
                    </ul>
                  </li>
                  <li>Está ciente de que pode revogar este consentimento a qualquer momento, mediante solicitação formal.</li>
                  <li>Reconhece que a CONTABILIDADE NR-1 adota medidas de segurança adequadas para proteger seus dados pessoais.</li>
                </ul>
                <p className="mt-4">
                  Para mais informações sobre como tratamos seus dados, entre em contato pelo email: 
                  <a href="mailto:lgpd@contabilidadenr1.com.br" className="text-blue-600 hover:underline ml-1">
                    lgpd@contabilidadenr1.com.br
                  </a>
                </p>
              </div>

              <Button 
                onClick={handleAccept} 
                className="w-full bg-green-600 hover:bg-green-700"
                disabled={processing}
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processando...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Aceitar e Continuar
                  </>
                )}
              </Button>

              <p className="text-xs text-slate-500 text-center mt-4">
                Seu IP e data/hora serão registrados para fins de comprovação do consentimento.
              </p>
            </>
          )}

          {status === 'accepted' && (
            <div className="text-center py-8">
              <div className="bg-green-100 rounded-full p-4 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                <CheckCircle2 className="h-12 w-12 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-green-700 mb-2">
                Consentimento Registrado!
              </h2>
              <p className="text-slate-600 mb-6">
                Obrigado por aceitar nossos termos. Em breve nossa equipe entrará em contato para 
                dar continuidade ao seu atendimento.
              </p>
              <Button onClick={() => navigate('/')} variant="outline">
                Voltar ao Site
              </Button>
            </div>
          )}

          {status === 'already_used' && (
            <div className="text-center py-8">
              <div className="bg-blue-100 rounded-full p-4 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                <CheckCircle2 className="h-12 w-12 text-blue-600" />
              </div>
              <h2 className="text-2xl font-bold text-blue-700 mb-2">
                Consentimento Já Registrado
              </h2>
              <p className="text-slate-600 mb-6">
                Este link já foi utilizado anteriormente. Seu consentimento está registrado em nosso sistema.
              </p>
              <Button onClick={() => navigate('/')} variant="outline">
                Voltar ao Site
              </Button>
            </div>
          )}

          {(status === 'invalid' || status === 'error') && (
            <div className="text-center py-8">
              <div className="bg-red-100 rounded-full p-4 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                <XCircle className="h-12 w-12 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-red-700 mb-2">
                Link Inválido ou Expirado
              </h2>
              <p className="text-slate-600 mb-6">
                Este link de consentimento não é válido ou já expirou. 
                Entre em contato conosco para solicitar um novo link.
              </p>
              <div className="space-y-3">
                <Button onClick={() => navigate('/quero-contato')} className="w-full">
                  Solicitar Novo Contato
                </Button>
                <Button onClick={() => navigate('/')} variant="outline" className="w-full">
                  Voltar ao Site
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-slate-500 mt-6">
          © 2026 CONTABILIDADE OFICIAL NR-1. Todos os direitos reservados.
        </p>
      </div>
    </div>
  );
}

export default AceiteLGPDPage;

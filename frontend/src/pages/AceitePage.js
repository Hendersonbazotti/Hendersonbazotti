import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, XCircle, Clock, Shield, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

function AceitePage() {
  const { type, token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading'); // loading, valid, invalid, expired, used, confirmed, error
  const [tokenData, setTokenData] = useState(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    validateToken();
  }, [token]);

  const validateToken = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/aceite/validar/${token}`);
      setTokenData(response.data);
      setStatus('valid');
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Erro ao validar token';
      if (errorMsg.includes('ja foi utilizado')) {
        setStatus('used');
      } else if (errorMsg.includes('expirado')) {
        setStatus('expired');
      } else if (errorMsg.includes('invalido')) {
        setStatus('invalid');
      } else {
        setStatus('error');
        setError(errorMsg);
      }
    }
  };

  const handleConfirm = async () => {
    setConfirming(true);
    try {
      await axios.post(`${API_URL}/api/aceite/confirmar/${token}`);
      setStatus('confirmed');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erro ao confirmar aceite');
      setStatus('error');
    } finally {
      setConfirming(false);
    }
  };

  const getTitle = () => {
    switch (type) {
      case 'lgpd': return 'Consentimento LGPD';
      case 'contrato': return 'Aceite de Contrato';
      default: return 'Confirmacao';
    }
  };

  const getDescription = () => {
    if (!tokenData) return '';
    switch (tokenData.token_type) {
      case 'lgpd_consent':
        return 'Ao confirmar, voce autoriza o contato da equipe CONTABILIDADE NR-1 conforme a Lei Geral de Protecao de Dados.';
      case 'contract_contabilidade':
        return 'Ao aceitar, voce concorda com os termos do Programa de Parceiros e tera acesso ao dashboard de comissoes.';
      case 'contract_representante':
        return 'Ao aceitar, voce concorda com os termos do contrato de Representante Comercial.';
      default:
        return 'Confirme sua aceitacao para continuar.';
    }
  };

  // Loading state
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-teal-400 animate-spin mx-auto mb-4" />
          <p className="text-slate-300">Validando...</p>
        </div>
      </div>
    );
  }

  // Invalid/Expired/Used states
  if (['invalid', 'expired', 'used'].includes(status)) {
    const configs = {
      invalid: {
        icon: XCircle,
        iconColor: 'text-red-500',
        bgColor: 'bg-red-500/10',
        borderColor: 'border-red-500/30',
        title: 'Link Invalido',
        message: 'Este link de aceite nao e valido ou nao foi encontrado.'
      },
      expired: {
        icon: Clock,
        iconColor: 'text-yellow-500',
        bgColor: 'bg-yellow-500/10',
        borderColor: 'border-yellow-500/30',
        title: 'Link Expirado',
        message: 'Este link de aceite expirou. Links sao validos por 7 dias.'
      },
      used: {
        icon: CheckCircle2,
        iconColor: 'text-blue-500',
        bgColor: 'bg-blue-500/10',
        borderColor: 'border-blue-500/30',
        title: 'Ja Utilizado',
        message: 'Este link de aceite ja foi utilizado anteriormente.'
      }
    };

    const config = configs[status];
    const Icon = config.icon;

    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className={`${config.bgColor} ${config.borderColor} border rounded-2xl p-8 text-center`}>
            <Icon className={`w-16 h-16 ${config.iconColor} mx-auto mb-4`} />
            <h1 className="text-2xl font-bold text-white mb-2">{config.title}</h1>
            <p className="text-slate-400 mb-6">{config.message}</p>
            <Link to="/">
              <Button className="bg-teal-500 hover:bg-teal-600 text-white">
                Voltar ao Inicio
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Confirmed state
  if (status === 'confirmed') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-8 text-center">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">Confirmado!</h1>
            <p className="text-slate-300 mb-6">
              {tokenData?.token_type === 'lgpd_consent' 
                ? 'Seu consentimento foi registrado. Nossa equipe entrara em contato em breve.'
                : tokenData?.token_type?.includes('contract')
                  ? 'Contrato aceito com sucesso! Voce ja pode acessar a plataforma.'
                  : 'Aceite confirmado com sucesso!'}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/login">
                <Button className="bg-teal-500 hover:bg-teal-600 text-white w-full sm:w-auto">
                  Acessar Plataforma
                </Button>
              </Link>
              <Link to="/">
                <Button variant="outline" className="text-white border-slate-600 hover:bg-slate-700 w-full sm:w-auto">
                  Voltar ao Inicio
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (status === 'error') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-8 text-center">
            <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-white mb-2">Erro</h1>
            <p className="text-slate-400 mb-6">{error || 'Ocorreu um erro inesperado.'}</p>
            <Link to="/">
              <Button className="bg-teal-500 hover:bg-teal-600 text-white">
                Voltar ao Inicio
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Valid state - Show confirmation form
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <Link to="/" className="text-xl font-bold text-white">
            CONTABILIDADE NR-1
          </Link>
        </div>

        {/* Card principal */}
        <div className="bg-slate-800/50 backdrop-blur border border-slate-700 rounded-2xl p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              {tokenData?.token_type === 'lgpd_consent' ? (
                <Shield className="w-8 h-8 text-teal-400" />
              ) : (
                <FileText className="w-8 h-8 text-teal-400" />
              )}
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">{getTitle()}</h1>
            <p className="text-slate-400 text-sm">
              Email: <span className="text-white">{tokenData?.email}</span>
            </p>
          </div>

          <div className="bg-slate-900/50 rounded-xl p-4 mb-6">
            <p className="text-slate-300 text-sm leading-relaxed">
              {getDescription()}
            </p>
          </div>

          {/* Info box */}
          <div className="bg-teal-500/10 border border-teal-500/30 rounded-lg p-4 mb-6">
            <p className="text-teal-300 text-sm">
              <strong>Informacoes registradas:</strong><br />
              Seu IP e data/hora serao registrados como prova de aceite.
            </p>
          </div>

          {/* Buttons */}
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleConfirm}
              disabled={confirming}
              className="bg-teal-500 hover:bg-teal-600 text-white w-full py-6 text-lg"
              data-testid="confirm-acceptance-btn"
            >
              {confirming ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Confirmando...
                </>
              ) : (
                'Confirmar Aceite'
              )}
            </Button>
            <Link to="/" className="w-full">
              <Button 
                variant="ghost" 
                className="text-slate-400 hover:text-white w-full"
              >
                Cancelar
              </Button>
            </Link>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-slate-500 text-xs mt-6">
          Ao confirmar, voce concorda com nossa{' '}
          <a href="/politica-privacidade" className="text-teal-400 hover:underline">
            Politica de Privacidade
          </a>
        </p>
      </div>
    </div>
  );
}

export default AceitePage;

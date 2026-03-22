import React, { useState, useEffect } from 'react';
import { Users, Clock, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';

/**
 * Componente para verificar e gerenciar capacidade da plataforma
 * antes de iniciar questionários NR-1
 */
const CapacityCheck = ({ 
  campaignId, 
  onAccessGranted, 
  onError,
  children 
}) => {
  const [status, setStatus] = useState('checking'); // checking, available, unavailable, granted
  const [capacityInfo, setCapacityInfo] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [sessionId, setSessionId] = useState(null);
  const [error, setError] = useState(null);

  const API_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    checkCapacity();
  }, []);

  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0 && status === 'unavailable') {
      checkCapacity();
    }
  }, [countdown, status]);

  // Heartbeat para manter sessão ativa
  useEffect(() => {
    if (sessionId && status === 'granted') {
      const interval = setInterval(() => {
        sendHeartbeat();
      }, 5 * 60 * 1000); // A cada 5 minutos
      
      return () => clearInterval(interval);
    }
  }, [sessionId, status]);

  const checkCapacity = async () => {
    try {
      setStatus('checking');
      const response = await fetch(`${API_URL}/api/capacity/check`);
      const data = await response.json();
      
      setCapacityInfo(data);
      
      if (data.available) {
        // Solicitar acesso
        await requestAccess();
      } else {
        setStatus('unavailable');
        setCountdown(data.retry_in_minutes ? data.retry_in_minutes * 60 : 1800);
      }
    } catch (error) {
      console.error('Erro ao verificar capacidade:', error);
      setError('Não foi possível verificar a disponibilidade. Tente novamente.');
      setStatus('error');
      if (onError) onError(error);
    }
  };

  const requestAccess = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/capacity/request-access?campaign_id=${campaignId}`,
        { method: 'POST' }
      );
      
      if (response.status === 503) {
        const data = await response.json();
        setCapacityInfo(data.detail);
        setStatus('unavailable');
        setCountdown(data.detail?.retry_in_minutes ? data.detail.retry_in_minutes * 60 : 1800);
        return;
      }
      
      const data = await response.json();
      
      if (data.access_granted) {
        setSessionId(data.session_id);
        setStatus('granted');
        if (onAccessGranted) {
          onAccessGranted(data.session_id);
        }
      }
    } catch (error) {
      console.error('Erro ao solicitar acesso:', error);
      setError('Erro ao solicitar acesso. Tente novamente.');
      setStatus('error');
    }
  };

  const sendHeartbeat = async () => {
    if (!sessionId) return;
    
    try {
      await fetch(`${API_URL}/api/capacity/heartbeat/${sessionId}`, {
        method: 'POST'
      });
    } catch (error) {
      console.error('Erro no heartbeat:', error);
    }
  };

  const releaseSession = async () => {
    if (!sessionId) return;
    
    try {
      await fetch(`${API_URL}/api/capacity/release/${sessionId}`, {
        method: 'POST'
      });
    } catch (error) {
      console.error('Erro ao liberar sessão:', error);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Se acesso foi concedido, renderiza children
  if (status === 'granted' && children) {
    return (
      <>
        {typeof children === 'function' 
          ? children({ sessionId, releaseSession }) 
          : children
        }
      </>
    );
  }

  // Tela de verificação/espera
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-cyan-900 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 max-w-md w-full text-center border border-white/20">
        
        {/* VERIFICANDO */}
        {status === 'checking' && (
          <>
            <div className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
            <h2 className="text-2xl font-bold text-white mb-2">
              Verificando disponibilidade...
            </h2>
            <p className="text-blue-200">
              Aguarde um momento
            </p>
          </>
        )}

        {/* INDISPONÍVEL - CAPACIDADE EXCEDIDA */}
        {status === 'unavailable' && (
          <>
            <div className="w-20 h-20 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="w-10 h-10 text-orange-400" />
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-2">
              Plataforma com alta demanda
            </h2>
            
            <p className="text-blue-200 mb-6">
              {capacityInfo?.message || 'Muitos colaboradores estão respondendo neste momento. Por favor, aguarde alguns minutos.'}
            </p>

            <div className="bg-white/5 rounded-xl p-6 mb-6">
              <div className="flex items-center justify-center gap-2 text-cyan-300 mb-3">
                <Clock className="w-5 h-5" />
                <span className="text-sm">Tente novamente em</span>
              </div>
              <div className="text-5xl font-bold text-white mb-2">
                {formatTime(countdown)}
              </div>
              <p className="text-blue-300 text-sm">
                A página será atualizada automaticamente
              </p>
            </div>

            <div className="bg-blue-500/10 rounded-lg p-4 mb-6 text-left">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-200">
                  <p className="font-medium mb-1">Por que isso acontece?</p>
                  <p>Para garantir a qualidade e estabilidade, limitamos o número de pessoas respondendo simultaneamente. Sua avaliação será processada corretamente quando houver disponibilidade.</p>
                </div>
              </div>
            </div>

            {capacityInfo?.current_users && capacityInfo?.max_users && (
              <div className="flex items-center justify-center gap-4 text-sm text-blue-200">
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  {capacityInfo.current_users} / {capacityInfo.max_users} usuários
                </span>
              </div>
            )}
          </>
        )}

        {/* ERRO */}
        {status === 'error' && (
          <>
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-10 h-10 text-red-400" />
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-2">
              Ops! Algo deu errado
            </h2>
            
            <p className="text-blue-200 mb-6">
              {error || 'Não foi possível verificar a disponibilidade.'}
            </p>

            <button
              onClick={checkCapacity}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white py-3 px-6 rounded-xl font-semibold flex items-center justify-center gap-2 hover:from-cyan-400 hover:to-blue-400 transition-all"
            >
              <RefreshCw className="w-5 h-5" />
              Tentar Novamente
            </button>
          </>
        )}

        {/* ACESSO CONCEDIDO (transitório) */}
        {status === 'granted' && !children && (
          <>
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-400" />
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-2">
              Acesso liberado!
            </h2>
            
            <p className="text-blue-200">
              Carregando questionário...
            </p>
          </>
        )}

      </div>
    </div>
  );
};

export default CapacityCheck;

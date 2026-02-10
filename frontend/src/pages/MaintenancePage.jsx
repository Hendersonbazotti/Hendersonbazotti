import React, { useState, useEffect } from 'react';
import { AlertTriangle, Clock, RefreshCw, Settings, Phone } from 'lucide-react';

const MaintenancePage = () => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(null);

  const API_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    checkMaintenanceStatus();
  }, []);

  useEffect(() => {
    if (countdown && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      checkMaintenanceStatus();
    }
  }, [countdown]);

  const checkMaintenanceStatus = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/maintenance/status`);
      const data = await response.json();
      setStatus(data);
      
      if (!data.maintenance_mode) {
        // Não está em manutenção, redirecionar para home
        window.location.href = '/';
      }
    } catch (error) {
      console.error('Erro ao verificar status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setCountdown(30);
    setTimeout(checkMaintenanceStatus, 30000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-cyan-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-cyan-900 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 max-w-lg w-full text-center border border-white/20">
        <div className="mb-6">
          <div className="w-20 h-20 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Settings className="w-10 h-10 text-yellow-400 animate-spin" style={{ animationDuration: '3s' }} />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            Plataforma em Manutenção
          </h1>
          <p className="text-blue-200 text-lg">
            {status?.message || 'Estamos realizando melhorias para você. Voltamos em breve!'}
          </p>
        </div>

        <div className="bg-white/5 rounded-xl p-6 mb-6">
          <div className="flex items-center justify-center gap-2 text-cyan-300 mb-4">
            <Clock className="w-5 h-5" />
            <span className="font-medium">Tempo estimado: alguns minutos</span>
          </div>
          
          <div className="space-y-3 text-sm text-blue-100">
            <p className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-400 rounded-full"></span>
              Seus dados estão seguros
            </p>
            <p className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-400 rounded-full"></span>
              Nenhuma ação necessária da sua parte
            </p>
            <p className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-400 rounded-full"></span>
              A plataforma voltará automaticamente
            </p>
          </div>
        </div>

        {countdown !== null ? (
          <div className="mb-6">
            <div className="text-blue-200 mb-2">Verificando novamente em...</div>
            <div className="text-4xl font-bold text-white">{countdown}s</div>
          </div>
        ) : (
          <button
            onClick={handleRetry}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white py-3 px-6 rounded-xl font-semibold flex items-center justify-center gap-2 hover:from-cyan-400 hover:to-blue-400 transition-all"
          >
            <RefreshCw className="w-5 h-5" />
            Verificar Novamente
          </button>
        )}

        <div className="mt-6 pt-6 border-t border-white/10">
          <p className="text-blue-200 text-sm mb-2">Precisa de ajuda urgente?</p>
          <a
            href="tel:+5500000000000"
            className="inline-flex items-center gap-2 text-cyan-300 hover:text-cyan-200 transition-colors"
          >
            <Phone className="w-4 h-4" />
            Fale conosco
          </a>
        </div>
      </div>
    </div>
  );
};

export default MaintenancePage;

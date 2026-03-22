import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Bell, BellOff, Calendar, CheckCircle2, 
  Info, AlertTriangle, Megaphone, Loader2, Trash2
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import axios from 'axios';
import ErroConexao, { isConnectionError } from '@/components/ErroConexao';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PortalNotificacoesPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notificacoes, setNotificacoes] = useState([]);
  const [connectionError, setConnectionError] = useState(false);

  useEffect(() => {
    const storedData = localStorage.getItem('portal_colaborador');
    if (!storedData) {
      navigate('/portal-colaborador');
      return;
    }
    
    const data = JSON.parse(storedData);
    setColaborador(data);
    carregarNotificacoes(data.id);
  }, [navigate]);

  const carregarNotificacoes = async (colaboradorId) => {
    try {
      setLoading(true);
      setConnectionError(false);
      const res = await axios.get(`${API}/api/portal-colaborador/notificacoes/${colaboradorId}`);
      setNotificacoes(res.data || []);
    } catch (error) {
      console.error('Erro ao carregar notificações:', error);
      if (isConnectionError(error)) {
        setConnectionError(true);
      } else {
        // Se o endpoint não existir, mostrar lista vazia
        setNotificacoes([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const marcarComoLida = async (notificacaoId) => {
    try {
      await axios.put(`${API}/api/portal-colaborador/notificacoes/${notificacaoId}/lida`);
      setNotificacoes(prev => 
        prev.map(n => n.id === notificacaoId ? { ...n, lida: true } : n)
      );
    } catch (error) {
      // Silenciosamente falha - não crítico
      console.error('Erro ao marcar como lida:', error);
    }
  };

  const formatarData = (data) => {
    if (!data) return '';
    const d = new Date(data);
    const agora = new Date();
    const diff = agora - d;
    
    if (diff < 60000) return 'Agora mesmo';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} min atrás`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h atrás`;
    if (diff < 172800000) return 'Ontem';
    
    return d.toLocaleDateString('pt-BR');
  };

  const getIconByTipo = (tipo) => {
    switch (tipo) {
      case 'aviso':
        return <AlertTriangle className="w-5 h-5 text-amber-600" />;
      case 'info':
        return <Info className="w-5 h-5 text-blue-600" />;
      case 'campanha':
        return <Megaphone className="w-5 h-5 text-purple-600" />;
      case 'sucesso':
        return <CheckCircle2 className="w-5 h-5 text-green-600" />;
      default:
        return <Bell className="w-5 h-5 text-slate-600" />;
    }
  };

  const getBgByTipo = (tipo, lida) => {
    if (lida) return 'bg-slate-50';
    switch (tipo) {
      case 'aviso':
        return 'bg-amber-50 border-amber-200';
      case 'info':
        return 'bg-blue-50 border-blue-200';
      case 'campanha':
        return 'bg-purple-50 border-purple-200';
      case 'sucesso':
        return 'bg-green-50 border-green-200';
      default:
        return 'bg-white';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (connectionError) {
    return (
      <ErroConexao 
        onRetry={() => colaborador && carregarNotificacoes(colaborador.id)}
      />
    );
  }

  const naoLidas = notificacoes.filter(n => !n.lida).length;

  return (
    <div className="min-h-screen bg-slate-50" data-testid="portal-notificacoes-page">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 px-4 py-3">
          <button 
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center active:bg-slate-200"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div className="flex-1">
            <h1 className="font-semibold text-lg text-slate-900">Notificações</h1>
            <p className="text-xs text-slate-500">
              {naoLidas > 0 ? `${naoLidas} não lida${naoLidas > 1 ? 's' : ''}` : 'Todas lidas'}
            </p>
          </div>
          <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center relative">
            <Bell className="w-5 h-5 text-teal-600" />
            {naoLidas > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
                {naoLidas > 9 ? '9+' : naoLidas}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-3">
        {notificacoes.length === 0 ? (
          <Card className="bg-white border-slate-200">
            <CardContent className="py-12 text-center">
              <BellOff className="w-16 h-16 mx-auto text-slate-200 mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">
                Nenhuma notificação
              </h3>
              <p className="text-sm text-slate-500 max-w-xs mx-auto">
                Você não tem notificações no momento. Novas notificações aparecerão aqui.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {notificacoes.map((notif) => (
              <Card 
                key={notif.id} 
                className={`border ${getBgByTipo(notif.tipo, notif.lida)} transition-all cursor-pointer`}
                onClick={() => !notif.lida && marcarComoLida(notif.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center flex-shrink-0">
                      {getIconByTipo(notif.tipo)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className={`font-medium ${notif.lida ? 'text-slate-600' : 'text-slate-900'}`}>
                          {notif.titulo}
                        </h3>
                        {!notif.lida && (
                          <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                        )}
                      </div>
                      <p className={`text-sm ${notif.lida ? 'text-slate-400' : 'text-slate-600'}`}>
                        {notif.mensagem}
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
                        <Calendar className="w-3 h-3" />
                        {formatarData(notif.created_at || notif.data)}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

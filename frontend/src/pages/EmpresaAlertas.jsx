import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Bell, AlertTriangle, Clock, FileText, Calendar, CheckCircle2,
  Settings, Play, RefreshCw, Eye, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = process.env.REACT_APP_BACKEND_URL;

const ALERT_TYPE_CONFIG = {
  action_overdue: { label: 'Ação Atrasada', icon: Clock, color: 'text-red-400', bgColor: 'bg-red-500/20' },
  policy_no_ack: { label: 'Política sem Aceite', icon: FileText, color: 'text-amber-400', bgColor: 'bg-amber-500/20' },
  training_pending: { label: 'Treinamento Pendente', icon: AlertTriangle, color: 'text-blue-400', bgColor: 'bg-blue-500/20' },
  event_no_attendance: { label: 'Evento sem Presença', icon: Calendar, color: 'text-purple-400', bgColor: 'bg-purple-500/20' },
  event_no_ata: { label: 'Evento sem Ata', icon: FileText, color: 'text-orange-400', bgColor: 'bg-orange-500/20' },
};

const SEVERITY_CONFIG = {
  info: { label: 'Informação', color: 'bg-blue-500' },
  warning: { label: 'Atenção', color: 'bg-amber-500' },
  critical: { label: 'Crítico', color: 'bg-red-500' },
};

function EmpresaAlertas() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);
  const [running, setRunning] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [showResolved, setShowResolved] = useState(false);

  useEffect(() => {
    fetchAlerts();
  }, [showResolved]);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/alerts/list`, {
        params: { is_resolved: showResolved ? undefined : false },
        headers: { Authorization: `Bearer ${token}` }
      });
      setAlerts(res.data || []);
    } catch (error) {
      toast.error('Erro ao carregar alertas');
    } finally {
      setLoading(false);
    }
  };

  const handleRunAlerts = async () => {
    try {
      setRunning(true);
      const res = await axios.post(`${API}/api/alerts/run`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success(res.data.message);
      fetchAlerts();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao verificar alertas');
    } finally {
      setRunning(false);
    }
  };

  const handleResolveAlert = async (alertId) => {
    try {
      await axios.put(`${API}/api/alerts/${alertId}/resolve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Alerta resolvido');
      fetchAlerts();
    } catch (error) {
      toast.error('Erro ao resolver alerta');
    }
  };

  const handleMarkRead = async (alertId) => {
    try {
      await axios.put(`${API}/api/alerts/${alertId}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchAlerts();
    } catch (error) {
      console.error('Error marking alert as read');
    }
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

  const filteredAlerts = alerts.filter(alert => {
    if (filterType !== 'all' && alert.alert_type !== filterType) return false;
    return true;
  });

  const unreadCount = alerts.filter(a => !a.is_read && !a.is_resolved).length;
  const criticalCount = alerts.filter(a => a.severity === 'critical' && !a.is_resolved).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
                ← Voltar
              </Link>
              <div>
                <h1 className="text-xl font-bold text-white">Alertas de Pendências</h1>
                <p className="text-sm text-slate-400">Monitore ações atrasadas, políticas sem aceite e mais</p>
              </div>
            </div>
            <Button 
              onClick={handleRunAlerts} 
              disabled={running}
              className="bg-teal-600 hover:bg-teal-700"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${running ? 'animate-spin' : ''}`} />
              {running ? 'Verificando...' : 'Verificar Agora'}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-white">{alerts.filter(a => !a.is_resolved).length}</p>
                  <p className="text-sm text-slate-400">Alertas Ativos</p>
                </div>
                <Bell className="h-8 w-8 text-slate-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-red-400">{criticalCount}</p>
                  <p className="text-sm text-slate-400">Críticos</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-500/50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-amber-400">{unreadCount}</p>
                  <p className="text-sm text-slate-400">Não Lidos</p>
                </div>
                <Eye className="h-8 w-8 text-amber-500/50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-green-400">{alerts.filter(a => a.is_resolved).length}</p>
                  <p className="text-sm text-slate-400">Resolvidos</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-500/50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="bg-slate-800 border-slate-700 mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4 items-center justify-between">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={filterType === 'all' ? 'default' : 'outline'}
                  onClick={() => setFilterType('all')}
                  className={filterType === 'all' ? 'bg-teal-600' : 'border-slate-600 text-slate-300'}
                >
                  Todos
                </Button>
                {Object.entries(ALERT_TYPE_CONFIG).map(([type, config]) => (
                  <Button
                    key={type}
                    size="sm"
                    variant={filterType === type ? 'default' : 'outline'}
                    onClick={() => setFilterType(type)}
                    className={filterType === type ? 'bg-teal-600' : 'border-slate-600 text-slate-300'}
                  >
                    {config.label}
                  </Button>
                ))}
              </div>
              
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowResolved(!showResolved)}
                className="border-slate-600 text-slate-300"
              >
                {showResolved ? 'Ocultar Resolvidos' : 'Mostrar Resolvidos'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Alerts List */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-0">
            {filteredAlerts.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-slate-400">Nenhum alerta ativo!</p>
                <p className="text-sm text-slate-500 mt-2">
                  Clique em "Verificar Agora" para buscar novas pendências.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-700">
                {filteredAlerts.map((alert) => {
                  const typeConfig = ALERT_TYPE_CONFIG[alert.alert_type] || {};
                  const TypeIcon = typeConfig.icon || Bell;
                  
                  return (
                    <div 
                      key={alert.id} 
                      className={`p-4 hover:bg-slate-700/50 transition-colors ${!alert.is_read ? 'bg-slate-700/30' : ''}`}
                      onClick={() => !alert.is_read && handleMarkRead(alert.id)}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`${typeConfig.bgColor} p-2 rounded-lg`}>
                          <TypeIcon className={`h-5 w-5 ${typeConfig.color}`} />
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-white">{alert.title}</h3>
                            {!alert.is_read && (
                              <span className="w-2 h-2 bg-teal-500 rounded-full"></span>
                            )}
                            <Badge className={`${SEVERITY_CONFIG[alert.severity]?.color} text-white text-xs`}>
                              {SEVERITY_CONFIG[alert.severity]?.label}
                            </Badge>
                            {alert.is_resolved && (
                              <Badge className="bg-green-500/20 text-green-400 text-xs">
                                Resolvido
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-slate-400 mb-2">{alert.message}</p>
                          <div className="flex items-center gap-4 text-xs text-slate-500">
                            <span>{formatDate(alert.created_at)}</span>
                            {alert.resolved_at && (
                              <span className="text-green-400">Resolvido em {formatDate(alert.resolved_at)}</span>
                            )}
                          </div>
                        </div>
                        
                        {!alert.is_resolved && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleResolveAlert(alert.id);
                            }}
                            className="border-slate-600 text-slate-300"
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Resolver
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default EmpresaAlertas;

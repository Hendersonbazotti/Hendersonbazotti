import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import {
  Users, Settings, Clock, TrendingUp, AlertTriangle,
  Power, RefreshCw, Shield, Activity, Server, Database
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const API = process.env.REACT_APP_BACKEND_URL;

const CapacityAdminPage = () => {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [config, setConfig] = useState({
    max_concurrent_users: 50,
    session_timeout_minutes: 30,
    retry_wait_minutes: 30,
    current_active_sessions: 0,
    maintenance_mode: false
  });
  
  const [stats, setStats] = useState(null);
  const [maintenanceMessage, setMaintenanceMessage] = useState('Plataforma em manutenção. Voltaremos em breve.');

  useEffect(() => {
    fetchConfig();
    fetchStats();
    
    // Auto-refresh a cada 30 segundos
    const interval = setInterval(() => {
      fetchConfig();
      fetchStats();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchConfig = async () => {
    try {
      const response = await fetch(`${API}/api/capacity/config`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setConfig(data);
    } catch (error) {
      console.error('Error fetching config:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API}/api/capacity/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleUpdateConfig = async () => {
    setSaving(true);
    try {
      const response = await fetch(`${API}/api/capacity/config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          max_concurrent_users: config.max_concurrent_users,
          session_timeout_minutes: config.session_timeout_minutes,
          retry_wait_minutes: config.retry_wait_minutes
        })
      });
      
      if (response.ok) {
        toast.success('Configurações atualizadas!');
        fetchConfig();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Erro ao atualizar configurações');
      }
    } catch (error) {
      toast.error('Erro ao atualizar configurações');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMaintenance = async () => {
    try {
      const response = await fetch(`${API}/api/maintenance/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          enabled: !config.maintenance_mode,
          message: maintenanceMessage
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        toast.success(`Modo de manutenção ${data.maintenance_mode ? 'ativado' : 'desativado'}!`);
        fetchConfig();
      } else {
        toast.error('Erro ao alternar modo de manutenção');
      }
    } catch (error) {
      toast.error('Erro ao alternar modo de manutenção');
    }
  };

  if (!['admin', 'super_admin', 'superadmin'].includes(user?.role)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-700">Acesso Restrito</h2>
          <p className="text-gray-500">Esta página é apenas para administradores.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Controle de Capacidade</h1>
          <p className="text-gray-500">Gerencie o limite de usuários e modo de manutenção</p>
        </div>
        <Button onClick={() => { fetchConfig(); fetchStats(); }} variant="outline" size="sm">
          <RefreshCw className="w-4 h-4 mr-2" />
          Atualizar
        </Button>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Usuários Ativos</p>
                <p className="text-3xl font-bold text-blue-600">
                  {config.current_active_sessions}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="mt-2">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(100, (config.current_active_sessions / config.max_concurrent_users) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {config.current_active_sessions} / {config.max_concurrent_users} máx
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Uso de Capacidade</p>
                <p className="text-3xl font-bold text-emerald-600">
                  {stats?.usage_percent || 0}%
                </p>
              </div>
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                <Activity className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Sessões Hoje</p>
                <p className="text-3xl font-bold text-purple-600">
                  {stats?.sessions_today || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={config.maintenance_mode ? 'border-yellow-400 bg-yellow-50' : ''}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Status</p>
                <p className={`text-lg font-bold ${config.maintenance_mode ? 'text-yellow-600' : 'text-green-600'}`}>
                  {config.maintenance_mode ? 'Em Manutenção' : 'Operacional'}
                </p>
              </div>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${config.maintenance_mode ? 'bg-yellow-100' : 'bg-green-100'}`}>
                <Power className={`w-6 h-6 ${config.maintenance_mode ? 'text-yellow-600' : 'text-green-600'}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configurações de Capacidade */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Configurações de Capacidade
            </CardTitle>
            <CardDescription>
              Defina os limites para controlar o acesso simultâneo
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Máximo de Usuários Simultâneos</Label>
              <Input
                type="number"
                min={10}
                max={200}
                value={config.max_concurrent_users}
                onChange={(e) => setConfig({ ...config, max_concurrent_users: parseInt(e.target.value) })}
              />
              <p className="text-xs text-gray-500 mt-1">
                Recomendado: 50 (baseado em 4 CPUs, 15GB RAM)
              </p>
            </div>

            <div>
              <Label>Timeout de Sessão (minutos)</Label>
              <Input
                type="number"
                min={10}
                max={120}
                value={config.session_timeout_minutes}
                onChange={(e) => setConfig({ ...config, session_timeout_minutes: parseInt(e.target.value) })}
              />
              <p className="text-xs text-gray-500 mt-1">
                Tempo máximo para responder o questionário
              </p>
            </div>

            <div>
              <Label>Tempo de Espera (minutos)</Label>
              <Input
                type="number"
                min={5}
                max={60}
                value={config.retry_wait_minutes}
                onChange={(e) => setConfig({ ...config, retry_wait_minutes: parseInt(e.target.value) })}
              />
              <p className="text-xs text-gray-500 mt-1">
                Tempo que o usuário deve aguardar quando lotado
              </p>
            </div>

            <Button onClick={handleUpdateConfig} disabled={saving} className="w-full">
              {saving ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                'Salvar Configurações'
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Modo de Manutenção */}
        <Card className={config.maintenance_mode ? 'border-yellow-400' : ''}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className={`w-5 h-5 ${config.maintenance_mode ? 'text-yellow-500' : ''}`} />
              Modo de Manutenção
            </CardTitle>
            <CardDescription>
              Ative para bloquear novos acessos durante atualizações
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium">Modo de Manutenção</p>
                <p className="text-sm text-gray-500">
                  {config.maintenance_mode ? 'Ativo - novos acessos bloqueados' : 'Inativo - plataforma normal'}
                </p>
              </div>
              <Switch
                checked={config.maintenance_mode}
                onCheckedChange={handleToggleMaintenance}
              />
            </div>

            <div>
              <Label>Mensagem para Usuários</Label>
              <Input
                value={maintenanceMessage}
                onChange={(e) => setMaintenanceMessage(e.target.value)}
                placeholder="Mensagem exibida durante a manutenção"
              />
            </div>

            {config.maintenance_mode && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>⚠️ Atenção:</strong> O modo de manutenção está ativo. 
                  Novos usuários não poderão iniciar questionários.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recursos do Sistema */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="w-5 h-5" />
              Recursos do Sistema
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-700">{config.system_info?.cpu_cores || 4}</p>
                <p className="text-xs text-gray-500">CPU Cores</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-700">{config.system_info?.ram_total_gb || 15}GB</p>
                <p className="text-xs text-gray-500">RAM Total</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-700">{config.system_info?.disk_available_gb || 79}GB</p>
                <p className="text-xs text-gray-500">Disco Livre</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Estatísticas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Estatísticas de Uso
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Sessões esta semana</span>
                <span className="font-semibold">{stats?.sessions_this_week || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Taxa de conclusão</span>
                <span className="font-semibold text-green-600">{stats?.completion_rate_percent || 0}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Capacidade máxima</span>
                <span className="font-semibold">{config.max_concurrent_users} usuários</span>
              </div>
            </div>

            {stats?.peak_hours && stats.peak_hours.length > 0 && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm font-medium text-gray-600 mb-2">Horários de Pico</p>
                <div className="space-y-1">
                  {stats.peak_hours.slice(0, 3).map((peak, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-gray-500">{peak.hour?.substring(0, 16) || 'N/A'}</span>
                      <span className="font-medium">{peak.sessions} sessões</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CapacityAdminPage;

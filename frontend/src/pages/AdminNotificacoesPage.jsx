import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  Bell, Mail, CheckCircle, XCircle, Clock, RefreshCw,
  LogOut, ChevronLeft, Search, Filter
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AdminNotificacoesPage() {
  const { user, logout, token } = useAuth();
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ total: 0, sent: 0, error: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchLogs();
  }, [filterType, filterStatus]);

  const fetchLogs = async () => {
    try {
      const params = new URLSearchParams();
      if (filterType !== 'all') params.append('type', filterType);
      if (filterStatus !== 'all') params.append('status', filterStatus);
      
      const response = await axios.get(`${API}/notification-logs/admin/list?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLogs(response.data.logs || []);
      setStats(response.data.stats || { total: 0, sent: 0, error: 0, pending: 0 });
    } catch (error) {
      console.error('Error fetching notification logs:', error);
      toast.error('Erro ao carregar notificações');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'SENT':
        return <Badge className="bg-green-500/20 text-green-400"><CheckCircle className="h-3 w-3 mr-1" />Enviado</Badge>;
      case 'ERROR':
        return <Badge className="bg-red-500/20 text-red-400"><XCircle className="h-3 w-3 mr-1" />Erro</Badge>;
      case 'PENDING':
        return <Badge className="bg-yellow-500/20 text-yellow-400"><Clock className="h-3 w-3 mr-1" />Pendente</Badge>;
      default:
        return <Badge className="bg-slate-500/20 text-slate-400">{status}</Badge>;
    }
  };

  const getTypeBadge = (type) => {
    const types = {
      'PARTNER_APPROVED': { label: 'Parceiro Aprovado', color: 'bg-green-500/20 text-green-400' },
      'PARTNER_ARCHIVED': { label: 'Parceiro Arquivado', color: 'bg-slate-500/20 text-slate-400' },
      'DUE_D10': { label: 'Vencimento D-10', color: 'bg-amber-500/20 text-amber-400' },
      'OVERDUE': { label: 'Vencido', color: 'bg-red-500/20 text-red-400' },
      'PAYOUT_REQUESTED': { label: 'Resgate Solicitado', color: 'bg-blue-500/20 text-blue-400' },
      'PAYOUT_PAID': { label: 'Resgate Pago', color: 'bg-teal-500/20 text-teal-400' },
    };
    const config = types[type] || { label: type, color: 'bg-slate-500/20 text-slate-400' };
    return <Badge className={config.color}>{config.label}</Badge>;
  };

  const filteredLogs = logs.filter(log => {
    if (!searchTerm) return true;
    return (
      log.to_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.subject?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="admin-notificacoes">
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/admin" className="text-slate-400 hover:text-white">
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                <Bell className="h-5 w-5 text-teal-500" />
                Notificações Enviadas
              </h1>
              <p className="text-sm text-slate-400">Log de todos os emails e notificações do sistema</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={fetchLogs} className="border-slate-600">
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
            <div className="text-sm text-slate-400">
              Logado como: <span className="text-white">{user?.name}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={logout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
            <p className="text-slate-400 text-sm">Total</p>
            <p className="text-2xl font-bold">{stats.total}</p>
          </div>
          <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
            <p className="text-green-400 text-sm">Enviados</p>
            <p className="text-2xl font-bold text-green-400">{stats.sent}</p>
          </div>
          <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
            <p className="text-red-400 text-sm">Com Erro</p>
            <p className="text-2xl font-bold text-red-400">{stats.error}</p>
          </div>
          <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
            <p className="text-yellow-400 text-sm">Pendentes</p>
            <p className="text-2xl font-bold text-yellow-400">{stats.pending}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar por email ou assunto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700"
            />
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-48 bg-slate-800 border-slate-700">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="PARTNER_APPROVED">Parceiro Aprovado</SelectItem>
              <SelectItem value="PARTNER_ARCHIVED">Parceiro Arquivado</SelectItem>
              <SelectItem value="DUE_D10">Vencimento D-10</SelectItem>
              <SelectItem value="OVERDUE">Vencido</SelectItem>
              <SelectItem value="PAYOUT_REQUESTED">Resgate Solicitado</SelectItem>
              <SelectItem value="PAYOUT_PAID">Resgate Pago</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-40 bg-slate-800 border-slate-700">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="SENT">Enviados</SelectItem>
              <SelectItem value="ERROR">Com Erro</SelectItem>
              <SelectItem value="PENDING">Pendentes</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500 mx-auto"></div>
              <p className="text-slate-400 mt-4">Carregando...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-8 text-center">
              <Mail className="h-12 w-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">Nenhuma notificação encontrada</p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-slate-900/50">
                <tr>
                  <th className="text-left p-4 text-slate-400 font-medium">Tipo</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Destinatário</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Assunto</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Status</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Data/Hora</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-700/50">
                    <td className="p-4">{getTypeBadge(log.type)}</td>
                    <td className="p-4 text-slate-300">{log.to_email}</td>
                    <td className="p-4">
                      <div className="max-w-xs truncate" title={log.subject}>
                        {log.subject}
                      </div>
                    </td>
                    <td className="p-4">{getStatusBadge(log.status)}</td>
                    <td className="p-4 text-sm text-slate-400">
                      {new Date(log.created_at).toLocaleString('pt-BR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Error Details */}
        {filteredLogs.some(l => l.status === 'ERROR' && l.error_message) && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold mb-4 text-red-400">Detalhes de Erros</h3>
            <div className="space-y-2">
              {filteredLogs.filter(l => l.status === 'ERROR' && l.error_message).map(log => (
                <div key={log.id} className="bg-red-900/20 border border-red-500/30 rounded-lg p-4">
                  <p className="text-sm text-slate-300"><strong>Para:</strong> {log.to_email}</p>
                  <p className="text-sm text-red-400 mt-1"><strong>Erro:</strong> {log.error_message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminNotificacoesPage;

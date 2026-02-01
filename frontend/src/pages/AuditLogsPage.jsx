import React, { useState, useEffect } from 'react';
import { 
  History, Search, Filter, Download, User, Calendar,
  ChevronLeft, ChevronRight, FileText, Settings, Users, Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

const ACTION_TYPE_LABELS = {
  campaign_created: { label: 'Campanha Criada', icon: FileText, color: 'text-green-600' },
  campaign_updated: { label: 'Campanha Atualizada', icon: FileText, color: 'text-blue-600' },
  campaign_deleted: { label: 'Campanha Excluída', icon: FileText, color: 'text-red-600' },
  campaign_started: { label: 'Campanha Iniciada', icon: FileText, color: 'text-teal-600' },
  campaign_closed: { label: 'Campanha Fechada', icon: FileText, color: 'text-purple-600' },
  action_plan_created: { label: 'Plano de Ação Criado', icon: Settings, color: 'text-green-600' },
  action_plan_updated: { label: 'Plano de Ação Atualizado', icon: Settings, color: 'text-blue-600' },
  action_completed: { label: 'Ação Concluída', icon: Settings, color: 'text-teal-600' },
  evidence_created: { label: 'Evidência Adicionada', icon: Shield, color: 'text-green-600' },
  evidence_deleted: { label: 'Evidência Removida', icon: Shield, color: 'text-red-600' },
  report_exported: { label: 'Relatório Exportado', icon: Download, color: 'text-blue-600' },
  dossier_exported: { label: 'Dossiê Exportado', icon: Download, color: 'text-purple-600' },
  employees_exported: { label: 'Colaboradores Exportados', icon: Users, color: 'text-blue-600' },
  employees_imported: { label: 'Colaboradores Importados', icon: Users, color: 'text-green-600' },
  user_created: { label: 'Usuário Criado', icon: User, color: 'text-green-600' },
  user_updated: { label: 'Usuário Atualizado', icon: User, color: 'text-blue-600' },
  user_deleted: { label: 'Usuário Removido', icon: User, color: 'text-red-600' },
  user_login: { label: 'Login', icon: User, color: 'text-slate-600' },
  structure_updated: { label: 'Estrutura Atualizada', icon: Settings, color: 'text-blue-600' },
  plan_changed: { label: 'Plano Alterado', icon: Settings, color: 'text-purple-600' },
};

function AuditLogsPage() {
  const { token } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [filters, setFilters] = useState({
    action_type: '',
    entity: '',
    search: ''
  });

  const LIMIT = 50;

  useEffect(() => {
    fetchLogs();
  }, [token, page, filters.action_type, filters.entity]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        limit: LIMIT.toString(),
        offset: (page * LIMIT).toString()
      });
      if (filters.action_type) params.append('action_type', filters.action_type);
      if (filters.entity) params.append('entity', filters.entity);

      const res = await axios.get(`${API}/api/tenant/audit-logs?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setLogs(res.data || []);
      setHasMore(res.data?.length === LIMIT);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getActionLabel = (actionType) => {
    return ACTION_TYPE_LABELS[actionType] || { 
      label: actionType, 
      icon: History, 
      color: 'text-slate-600' 
    };
  };

  const filteredLogs = logs.filter(log => {
    if (!filters.search) return true;
    const search = filters.search.toLowerCase();
    return (
      log.user_email?.toLowerCase().includes(search) ||
      log.entity?.toLowerCase().includes(search) ||
      log.action_type?.toLowerCase().includes(search)
    );
  });

  return (
    <div className="p-6" data-testid="audit-logs-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <History className="h-6 w-6 text-teal-600" />
            Trilha de Auditoria
          </h1>
          <p className="text-slate-600 mt-1">
            Registro de todas as ações realizadas na plataforma
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-slate-200 p-4 mb-6">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar por usuário, entidade..."
                value={filters.search}
                onChange={(e) => setFilters({...filters, search: e.target.value})}
                className="pl-9"
              />
            </div>
          </div>
          <Select
            value={filters.action_type}
            onValueChange={(value) => {
              setFilters({...filters, action_type: value === 'all' ? '' : value});
              setPage(0);
            }}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Tipo de ação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as ações</SelectItem>
              <SelectItem value="campaign_created">Campanha Criada</SelectItem>
              <SelectItem value="campaign_updated">Campanha Atualizada</SelectItem>
              <SelectItem value="evidence_created">Evidência Adicionada</SelectItem>
              <SelectItem value="user_created">Usuário Criado</SelectItem>
              <SelectItem value="user_login">Login</SelectItem>
              <SelectItem value="report_exported">Relatório Exportado</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={filters.entity}
            onValueChange={(value) => {
              setFilters({...filters, entity: value === 'all' ? '' : value});
              setPage(0);
            }}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Entidade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="campaign">Campanhas</SelectItem>
              <SelectItem value="user">Usuários</SelectItem>
              <SelectItem value="evidence">Evidências</SelectItem>
              <SelectItem value="action_plan">Planos de Ação</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Data/Hora</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Usuário</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Ação</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Entidade</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Detalhes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Carregando...
                </td>
              </tr>
            ) : filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>Nenhum registro de auditoria encontrado.</p>
                  <p className="text-sm">As ações serão registradas conforme o uso da plataforma.</p>
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => {
                const actionInfo = getActionLabel(log.action_type);
                const ActionIcon = actionInfo.icon;
                return (
                  <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm text-slate-600 whitespace-nowrap">
                      {formatDate(log.timestamp)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center">
                          <User className="h-4 w-4 text-slate-600" />
                        </div>
                        <span className="text-sm text-slate-900">{log.user_email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className={`flex items-center gap-2 ${actionInfo.color}`}>
                        <ActionIcon className="h-4 w-4" />
                        <span className="text-sm font-medium">{actionInfo.label}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-slate-600 capitalize">
                        {log.entity}
                        {log.entity_id && (
                          <span className="text-slate-400 ml-1">#{log.entity_id.slice(0, 8)}</span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {log.metadata && Object.keys(log.metadata).length > 0 ? (
                        <div className="text-xs text-slate-500">
                          {Object.entries(log.metadata).slice(0, 2).map(([key, value]) => (
                            <div key={key}>
                              <span className="font-medium">{key}:</span> {String(value).slice(0, 30)}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4">
        <p className="text-sm text-slate-600">
          Mostrando {filteredLogs.length} registros
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => p + 1)}
            disabled={!hasMore}
          >
            Próximo
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default AuditLogsPage;

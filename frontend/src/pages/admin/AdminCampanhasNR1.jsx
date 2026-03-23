import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  ClipboardList, Building2, Users, AlertTriangle, CheckCircle2,
  Clock, XCircle, TrendingUp, MapPin, RefreshCw, Search,
  ChevronDown, ChevronUp, Eye, Calendar, BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import AdminSidebar from '@/components/AdminSidebar';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Mapeamento de status para cores e labels
const STATUS_CONFIG = {
  'rascunho': { label: 'Rascunho', color: 'bg-slate-500', icon: Clock },
  'ativa': { label: 'Ativa', color: 'bg-blue-500', icon: Clock },
  'em_andamento': { label: 'Em Andamento', color: 'bg-blue-500', icon: Clock },
  'concluida': { label: 'Concluída', color: 'bg-green-500', icon: CheckCircle2 },
  'arquivada': { label: 'Arquivada', color: 'bg-slate-600', icon: XCircle },
  'cancelada': { label: 'Cancelada', color: 'bg-red-500', icon: XCircle },
};

const RISCO_CONFIG = {
  'baixo': { label: 'Baixo', color: 'bg-green-500', textColor: 'text-green-400' },
  'moderado': { label: 'Moderado', color: 'bg-yellow-500', textColor: 'text-yellow-400' },
  'alto': { label: 'Alto', color: 'bg-orange-500', textColor: 'text-orange-400' },
  'critico': { label: 'Crítico', color: 'bg-red-500', textColor: 'text-red-400' },
  'não avaliado': { label: 'Não Avaliado', color: 'bg-slate-500', textColor: 'text-slate-400' },
};

function AdminCampanhasNR1() {
  const [campanhas, setCampanhas] = useState([]);
  const [metricas, setMetricas] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('todos');
  const [filterRisco, setFilterRisco] = useState('todos');
  const [sortField, setSortField] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');

  useEffect(() => {
    fetchCampanhas();
  }, []);

  const fetchCampanhas = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/reports/admin/campanhas-nr1?role=admin`);
      setCampanhas(response.data.campanhas || []);
      setMetricas(response.data.metricas || {});
      setError(null);
    } catch (err) {
      console.error('Erro ao buscar campanhas:', err);
      setError('Erro ao carregar campanhas NR-1');
    } finally {
      setLoading(false);
    }
  };

  // Filtrar e ordenar campanhas
  const campanhasFiltradas = campanhas
    .filter(camp => {
      // Filtro de busca
      if (searchTerm) {
        const termo = searchTerm.toLowerCase();
        if (
          !camp.nome?.toLowerCase().includes(termo) &&
          !camp.empresa_nome?.toLowerCase().includes(termo) &&
          !camp.empresa_cnpj?.includes(termo)
        ) {
          return false;
        }
      }
      // Filtro de status
      if (filterStatus !== 'todos' && camp.status !== filterStatus) {
        return false;
      }
      // Filtro de risco
      if (filterRisco !== 'todos' && camp.classificacao_risco !== filterRisco) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const aVal = a[sortField] || '';
      const bVal = b[sortField] || '';
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      }
      return aVal < bVal ? 1 : -1;
    });

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('pt-BR');
    } catch {
      return dateStr;
    }
  };

  const getStatusBadge = (status) => {
    const config = STATUS_CONFIG[status] || STATUS_CONFIG['rascunho'];
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium text-white ${config.color}`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </span>
    );
  };

  const getRiscoBadge = (risco) => {
    const config = RISCO_CONFIG[risco] || RISCO_CONFIG['não avaliado'];
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-white ${config.color}`}>
        {config.label}
      </span>
    );
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' ? 
      <ChevronUp className="h-4 w-4 inline" /> : 
      <ChevronDown className="h-4 w-4 inline" />;
  };

  // Métricas cards
  const MetricCard = ({ title, value, icon: Icon, color, subtitle }) => (
    <div className={`p-4 rounded-xl ${color} border border-slate-700`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <Icon className="h-8 w-8 text-slate-500" />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-900" data-testid="admin-campanhas-nr1">
      <AdminSidebar />
      
      <div className="ml-64 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <ClipboardList className="h-8 w-8 text-teal-400" />
              Campanhas NR-1
            </h1>
            <p className="text-slate-400 mt-1">Visão consolidada de todas as avaliações psicossociais</p>
          </div>
          <Button 
            onClick={fetchCampanhas} 
            variant="outline" 
            className="border-slate-600 text-white hover:bg-slate-800"
            data-testid="refresh-btn"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <MetricCard 
            title="Total de Campanhas" 
            value={metricas.total || 0} 
            icon={ClipboardList}
            color="bg-slate-800"
          />
          <MetricCard 
            title="Em Andamento" 
            value={(metricas.por_status?.['em_andamento'] || 0) + (metricas.por_status?.['ativa'] || 0)} 
            icon={Clock}
            color="bg-slate-800"
            subtitle="campanhas ativas"
          />
          <MetricCard 
            title="Concluídas" 
            value={metricas.por_status?.['concluida'] || 0} 
            icon={CheckCircle2}
            color="bg-slate-800"
          />
          <MetricCard 
            title="Participação Média" 
            value={`${metricas.taxa_participacao_media || 0}%`} 
            icon={TrendingUp}
            color="bg-slate-800"
            subtitle="dos colaboradores"
          />
        </div>

        {/* Distribuição por Risco */}
        {metricas.por_risco && Object.keys(metricas.por_risco).length > 0 && (
          <div className="bg-slate-800 rounded-xl p-6 mb-8 border border-slate-700">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-400" />
              Distribuição por Classificação de Risco
            </h2>
            <div className="flex flex-wrap gap-4">
              {Object.entries(metricas.por_risco).map(([risco, count]) => {
                const config = RISCO_CONFIG[risco] || RISCO_CONFIG['não avaliado'];
                return (
                  <div key={risco} className="flex items-center gap-2 bg-slate-700/50 px-4 py-2 rounded-lg">
                    <span className={`w-3 h-3 rounded-full ${config.color}`}></span>
                    <span className="text-slate-300">{config.label}:</span>
                    <span className={`font-bold ${config.textColor}`}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Filtros */}
        <div className="bg-slate-800 rounded-xl p-4 mb-6 border border-slate-700">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por empresa, CNPJ ou campanha..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-teal-500"
                  data-testid="search-input"
                />
              </div>
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
              data-testid="filter-status"
            >
              <option value="todos">Todos os Status</option>
              {Object.entries(STATUS_CONFIG).map(([key, { label }]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <select
              value={filterRisco}
              onChange={(e) => setFilterRisco(e.target.value)}
              className="px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-teal-500"
              data-testid="filter-risco"
            >
              <option value="todos">Todos os Riscos</option>
              {Object.entries(RISCO_CONFIG).map(([key, { label }]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Tabela de Campanhas */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <RefreshCw className="h-8 w-8 animate-spin text-teal-400 mx-auto mb-4" />
              <p className="text-slate-400">Carregando campanhas...</p>
            </div>
          ) : error ? (
            <div className="p-12 text-center">
              <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-4" />
              <p className="text-red-400">{error}</p>
              <Button onClick={fetchCampanhas} className="mt-4">
                Tentar Novamente
              </Button>
            </div>
          ) : campanhasFiltradas.length === 0 ? (
            <div className="p-12 text-center">
              <ClipboardList className="h-12 w-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">Nenhuma campanha NR-1 encontrada</p>
              <p className="text-slate-500 mt-2">
                {searchTerm || filterStatus !== 'todos' || filterRisco !== 'todos' 
                  ? 'Tente ajustar os filtros de busca'
                  : 'As campanhas aparecerão aqui quando forem criadas pelas empresas'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-700/50">
                  <tr>
                    <th 
                      className="text-left px-6 py-4 text-sm font-medium text-slate-300 cursor-pointer hover:text-white"
                      onClick={() => handleSort('empresa_nome')}
                    >
                      Empresa <SortIcon field="empresa_nome" />
                    </th>
                    <th 
                      className="text-left px-6 py-4 text-sm font-medium text-slate-300 cursor-pointer hover:text-white"
                      onClick={() => handleSort('nome')}
                    >
                      Campanha <SortIcon field="nome" />
                    </th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-slate-300">
                      Status
                    </th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-slate-300">
                      Risco
                    </th>
                    <th 
                      className="text-center px-6 py-4 text-sm font-medium text-slate-300 cursor-pointer hover:text-white"
                      onClick={() => handleSort('taxa_participacao')}
                    >
                      Participação <SortIcon field="taxa_participacao" />
                    </th>
                    <th 
                      className="text-left px-6 py-4 text-sm font-medium text-slate-300 cursor-pointer hover:text-white"
                      onClick={() => handleSort('created_at')}
                    >
                      Data <SortIcon field="created_at" />
                    </th>
                    <th className="text-center px-6 py-4 text-sm font-medium text-slate-300">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {campanhasFiltradas.map((camp) => (
                    <tr 
                      key={camp.id} 
                      className="hover:bg-slate-700/30 transition-colors"
                      data-testid={`campanha-row-${camp.id}`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Building2 className="h-5 w-5 text-slate-500" />
                          <div>
                            <p className="text-white font-medium">{camp.empresa_nome}</p>
                            <p className="text-slate-500 text-xs">{camp.empresa_cnpj}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-slate-300">{camp.nome}</p>
                        {camp.empresa_cidade && (
                          <p className="text-slate-500 text-xs flex items-center gap-1 mt-1">
                            <MapPin className="h-3 w-3" />
                            {camp.empresa_cidade}/{camp.empresa_estado}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(camp.status)}
                      </td>
                      <td className="px-6 py-4">
                        {getRiscoBadge(camp.classificacao_risco)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex flex-col items-center">
                          <span className="text-white font-medium">{camp.taxa_participacao}%</span>
                          <span className="text-slate-500 text-xs">
                            {camp.respostas}/{camp.total_colaboradores}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-slate-400">
                          <Calendar className="h-4 w-4" />
                          <span className="text-sm">{formatDate(camp.created_at)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-slate-400 hover:text-white hover:bg-slate-700"
                          data-testid={`view-campanha-${camp.id}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Rodapé com contagem */}
        {campanhasFiltradas.length > 0 && (
          <div className="mt-4 text-sm text-slate-500 text-right">
            Mostrando {campanhasFiltradas.length} de {campanhas.length} campanhas
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminCampanhasNR1;

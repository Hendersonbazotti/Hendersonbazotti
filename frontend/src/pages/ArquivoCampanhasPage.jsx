import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  FolderOpen, FileText, Download, ChevronDown, ChevronRight, 
  Calendar, CheckCircle2, Clock, AlertCircle, Filter, Search,
  Loader2, ArrowLeft, Building, FileSignature, Users, 
  RefreshCw, Archive, FileDown, Eye, Printer
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import EmpresaSidebar from '@/components/EmpresaSidebar';

const API = process.env.REACT_APP_BACKEND_URL;

const STATUS_CONFIG = {
  completed: { label: 'Concluída', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  active: { label: 'Em Andamento', color: 'bg-blue-100 text-blue-700', icon: Clock },
  draft: { label: 'Rascunho', color: 'bg-slate-100 text-slate-700', icon: FileText },
  paused: { label: 'Pausada', color: 'bg-amber-100 text-amber-700', icon: AlertCircle },
  cancelled: { label: 'Cancelada', color: 'bg-red-100 text-red-700', icon: AlertCircle },
};

const DOC_TYPE_LABELS = {
  ata_abertura: 'Ata de Abertura',
  config_campanha: 'Configuração',
  relatorio_resultados: 'Relatório de Resultados',
  analise_riscos: 'Análise de Riscos',
  plano_acao: 'Plano de Ação',
  ata_acompanhamento: 'Ata de Acompanhamento',
  ata_encerramento: 'Ata de Encerramento',
  dossie_final: 'Dossiê Final',
  ata: 'Ata de Reunião',
  relatorio: 'Relatório',
  politica: 'Política',
  treinamento: 'Treinamento',
  outro: 'Documento'
};

function ArquivoCampanhasPage() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [campanhas, setCampanhas] = useState([]);
  const [stats, setStats] = useState({});
  const [expandedId, setExpandedId] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(null);
  const [downloadingDossie, setDownloadingDossie] = useState(null);
  
  // Filtros
  const [filtroStatus, setFiltroStatus] = useState('');
  const [periodoInicio, setPeriodoInicio] = useState('');
  const [periodoFim, setPeriodoFim] = useState('');
  const [busca, setBusca] = useState('');

  const empresaId = user?.empresa_id || user?.tenant_id;

  useEffect(() => {
    if (empresaId && token) {
      carregarCampanhas();
    }
  }, [empresaId, token, filtroStatus, periodoInicio, periodoFim]);

  const carregarCampanhas = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      let url = `${API}/api/arquivo-campanhas/${empresaId}?`;
      if (filtroStatus) url += `status=${filtroStatus}&`;
      if (periodoInicio) url += `periodo_inicio=${periodoInicio}&`;
      if (periodoFim) url += `periodo_fim=${periodoFim}&`;
      
      const response = await axios.get(url, { headers });
      setCampanhas(response.data.campanhas || []);
      setStats(response.data.stats || {});
    } catch (error) {
      console.error('Erro ao carregar campanhas:', error);
      toast.error('Erro ao carregar arquivo de campanhas');
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = async (documentoId, titulo) => {
    try {
      setDownloadingPdf(documentoId);
      const headers = { Authorization: `Bearer ${token}` };
      
      const response = await axios.get(
        `${API}/api/arquivo-campanhas/${empresaId}/documento/${documentoId}/pdf`,
        { headers, responseType: 'blob' }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${titulo.replace(/\s+/g, '_').slice(0, 50)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('PDF gerado com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      toast.error('Erro ao gerar PDF');
    } finally {
      setDownloadingPdf(null);
    }
  };

  const downloadDossie = async (campanhaId, nome) => {
    try {
      setDownloadingDossie(campanhaId);
      toast.info('Gerando dossiê completo...');
      const headers = { Authorization: `Bearer ${token}` };
      
      const response = await axios.get(
        `${API}/api/arquivo-campanhas/${empresaId}/campanha/${campanhaId}/dossie/pdf`,
        { headers, responseType: 'blob' }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `Dossie_${nome.replace(/\s+/g, '_').slice(0, 30)}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Dossiê gerado com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar dossiê:', error);
      toast.error('Erro ao gerar dossiê');
    } finally {
      setDownloadingDossie(null);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('pt-BR');
    } catch {
      return dateStr;
    }
  };

  const getStatusBadge = (status) => {
    const config = STATUS_CONFIG[status] || STATUS_CONFIG.draft;
    const Icon = config.icon;
    return (
      <Badge className={`${config.color} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  // Filtrar campanhas pela busca
  const campanhasFiltradas = campanhas.filter(c => {
    if (!busca) return true;
    const termo = busca.toLowerCase();
    return (
      c.nome?.toLowerCase().includes(termo) ||
      c.campaign_name?.toLowerCase().includes(termo) ||
      c.documentos?.some(d => d.title?.toLowerCase().includes(termo))
    );
  });

  return (
    <div className="min-h-screen bg-slate-50" data-testid="arquivo-campanhas-page">
      <EmpresaSidebar />
      
      <div className="pl-64">
        <div className="p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Archive className="h-7 w-7 text-teal-600" />
                Arquivo Central de Campanhas NR-1
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                Acesse todos os documentos gerados nas campanhas de avaliação psicossocial
              </p>
            </div>
            <Button variant="outline" onClick={carregarCampanhas} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Total de Campanhas</p>
                    <p className="text-2xl font-bold">{stats.total_campanhas || 0}</p>
                  </div>
                  <FolderOpen className="h-8 w-8 text-slate-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Concluídas</p>
                    <p className="text-2xl font-bold text-green-600">{stats.campanhas_concluidas || 0}</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-green-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Em Andamento</p>
                    <p className="text-2xl font-bold text-blue-600">{stats.campanhas_ativas || 0}</p>
                  </div>
                  <Clock className="h-8 w-8 text-blue-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Total de Documentos</p>
                    <p className="text-2xl font-bold text-teal-600">{stats.total_documentos || 0}</p>
                  </div>
                  <FileText className="h-8 w-8 text-teal-300" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filtros */}
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                      placeholder="Buscar por nome da campanha ou documento..."
                      value={busca}
                      onChange={(e) => setBusca(e.target.value)}
                      className="pl-10"
                      data-testid="search-input"
                    />
                  </div>
                </div>
                <Select value={filtroStatus || "all"} onValueChange={(v) => setFiltroStatus(v === "all" ? "" : v)}>
                  <SelectTrigger className="w-40" data-testid="status-filter">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="completed">Concluídas</SelectItem>
                    <SelectItem value="active">Em Andamento</SelectItem>
                    <SelectItem value="cancelled">Canceladas</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-500">Período:</span>
                  <Input
                    type="date"
                    value={periodoInicio}
                    onChange={(e) => setPeriodoInicio(e.target.value)}
                    className="w-36"
                    data-testid="date-start"
                  />
                  <span className="text-slate-400">a</span>
                  <Input
                    type="date"
                    value={periodoFim}
                    onChange={(e) => setPeriodoFim(e.target.value)}
                    className="w-36"
                    data-testid="date-end"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Campanhas */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
            </div>
          ) : campanhasFiltradas.length === 0 ? (
            <Card className="bg-white p-12 text-center">
              <FolderOpen className="h-16 w-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">Nenhuma campanha encontrada</h3>
              <p className="text-slate-500">
                {busca || filtroStatus || periodoInicio || periodoFim 
                  ? 'Tente ajustar os filtros de busca'
                  : 'Crie uma trilha de evidências para começar a gerar documentos'}
              </p>
              <Link to="/dashboard/empresa/trilhas-evidencias">
                <Button className="mt-4 bg-teal-600 hover:bg-teal-700">
                  Ir para Trilhas de Evidências
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="space-y-4">
              {campanhasFiltradas.map((campanha) => (
                <Card key={campanha.id} className="bg-white overflow-hidden" data-testid={`campanha-${campanha.id}`}>
                  <Collapsible
                    open={expandedId === campanha.id}
                    onOpenChange={() => setExpandedId(expandedId === campanha.id ? null : campanha.id)}
                  >
                    <CollapsibleTrigger className="w-full">
                      <div className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                            campanha.status === 'completed' ? 'bg-green-100' :
                            campanha.status === 'active' ? 'bg-blue-100' : 'bg-slate-100'
                          }`}>
                            {expandedId === campanha.id ? (
                              <ChevronDown className={`h-6 w-6 ${
                                campanha.status === 'completed' ? 'text-green-600' :
                                campanha.status === 'active' ? 'text-blue-600' : 'text-slate-600'
                              }`} />
                            ) : (
                              <ChevronRight className={`h-6 w-6 ${
                                campanha.status === 'completed' ? 'text-green-600' :
                                campanha.status === 'active' ? 'text-blue-600' : 'text-slate-600'
                              }`} />
                            )}
                          </div>
                          <div className="text-left">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold text-slate-900">{campanha.nome}</h3>
                              {getStatusBadge(campanha.status)}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-slate-500">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDate(campanha.created_at)}
                              </span>
                              <span className="flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                {campanha.total_documentos} documento(s)
                              </span>
                              {campanha.progresso !== undefined && (
                                <span className="flex items-center gap-1">
                                  <span className="font-medium">{campanha.progresso}%</span> progresso
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {campanha.total_documentos > 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-teal-200 text-teal-600 hover:bg-teal-50"
                              onClick={(e) => {
                                e.stopPropagation();
                                downloadDossie(campanha.id, campanha.nome);
                              }}
                              disabled={downloadingDossie === campanha.id}
                              data-testid={`download-dossie-${campanha.id}`}
                            >
                              {downloadingDossie === campanha.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <FileDown className="h-4 w-4 mr-1" />
                                  Dossiê PDF
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    </CollapsibleTrigger>
                    
                    <CollapsibleContent>
                      <div className="border-t border-slate-100 p-4 bg-slate-50">
                        {campanha.documentos?.length > 0 ? (
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="w-[40px]">#</TableHead>
                                <TableHead>Documento</TableHead>
                                <TableHead>Tipo</TableHead>
                                <TableHead>Data</TableHead>
                                <TableHead>Assinaturas</TableHead>
                                <TableHead className="text-right">Ações</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {campanha.documentos.map((doc, index) => (
                                <TableRow key={doc.id} className="hover:bg-white">
                                  <TableCell className="text-slate-400 font-mono">
                                    {String(index + 1).padStart(2, '0')}
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-2">
                                      <FileText className="h-4 w-4 text-teal-500" />
                                      <div>
                                        <p className="font-medium text-slate-900">{doc.title}</p>
                                        {doc.description && (
                                          <p className="text-xs text-slate-500 truncate max-w-xs">{doc.description}</p>
                                        )}
                                      </div>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className="text-xs">
                                      {DOC_TYPE_LABELS[doc.type] || doc.type}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-sm text-slate-500">
                                    {formatDate(doc.created_at)}
                                  </TableCell>
                                  <TableCell>
                                    {doc.total_assinaturas > 0 ? (
                                      <div className="flex items-center gap-2">
                                        <FileSignature className={`h-4 w-4 ${
                                          doc.assinaturas_concluidas >= doc.total_assinaturas 
                                            ? 'text-green-500' 
                                            : 'text-amber-500'
                                        }`} />
                                        <span className={
                                          doc.assinaturas_concluidas >= doc.total_assinaturas 
                                            ? 'text-green-600' 
                                            : 'text-amber-600'
                                        }>
                                          {doc.assinaturas_concluidas}/{doc.total_assinaturas}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-slate-400">-</span>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="text-teal-600 hover:text-teal-700 hover:bg-teal-50"
                                      onClick={() => downloadPdf(doc.id, doc.title)}
                                      disabled={downloadingPdf === doc.id}
                                      data-testid={`download-pdf-${doc.id}`}
                                    >
                                      {downloadingPdf === doc.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : (
                                        <>
                                          <Download className="h-4 w-4 mr-1" />
                                          PDF
                                        </>
                                      )}
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        ) : (
                          <div className="text-center py-8">
                            <FileText className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500">Nenhum documento nesta campanha</p>
                          </div>
                        )}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ArquivoCampanhasPage;

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Users, Building2, BarChart3, UserCheck, AlertTriangle, CheckCircle2,
  Clock, FileText, Award, Heart, TrendingUp, TrendingDown, Search,
  Filter, ChevronRight, Eye, Download, RefreshCw, Layers, User,
  AlertCircle, Info, ArrowUpRight, ArrowDownRight, Minus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

const API = process.env.REACT_APP_BACKEND_URL;

function PainelRHPage() {
  const [activeTab, setActiveTab] = useState("geral");
  const [loading, setLoading] = useState(true);
  const [dadosGerais, setDadosGerais] = useState(null);
  const [dadosSetores, setDadosSetores] = useState(null);
  const [dadosColaboradores, setDadosColaboradores] = useState(null);
  const [selectedColaborador, setSelectedColaborador] = useState(null);
  const [showDetalhes, setShowDetalhes] = useState(false);
  const [detalhesColab, setDetalhesColab] = useState(null);
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [filtroSetor, setFiltroSetor] = useState("");
  const [filtroCargo, setFiltroCargo] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchDadosGerais();
  }, []);

  useEffect(() => {
    if (activeTab === "setor" && !dadosSetores) {
      fetchDadosSetores();
    }
    if (activeTab === "colaborador") {
      fetchDadosColaboradores();
    }
  }, [activeTab, searchTerm, filtroSetor, filtroCargo, page]);

  const fetchDadosGerais = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/api/painel-rh/geral`);
      setDadosGerais(response.data);
    } catch (error) {
      toast.error('Erro ao carregar dados gerais');
    } finally {
      setLoading(false);
    }
  };

  const fetchDadosSetores = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/api/painel-rh/por-setor`);
      setDadosSetores(response.data);
    } catch (error) {
      toast.error('Erro ao carregar dados por setor');
    } finally {
      setLoading(false);
    }
  };

  const fetchDadosColaboradores = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (filtroSetor) params.append('setor', filtroSetor);
      if (filtroCargo) params.append('cargo', filtroCargo);
      params.append('page', page);
      params.append('limit', 15);
      
      const response = await axios.get(`${API}/api/painel-rh/por-colaborador?${params}`);
      setDadosColaboradores(response.data);
    } catch (error) {
      toast.error('Erro ao carregar dados dos colaboradores');
    } finally {
      setLoading(false);
    }
  };

  const fetchDetalhesColaborador = async (colaboradorId) => {
    try {
      const response = await axios.get(`${API}/api/painel-rh/colaborador/${colaboradorId}`);
      setDetalhesColab(response.data);
      setShowDetalhes(true);
    } catch (error) {
      toast.error('Erro ao carregar detalhes do colaborador');
    }
  };

  const getRiscoColor = (nivel) => {
    switch(nivel) {
      case 'alto': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'medio': return 'text-amber-400 bg-amber-500/20 border-amber-500/30';
      case 'baixo': return 'text-green-400 bg-green-500/20 border-green-500/30';
      default: return 'text-slate-400 bg-slate-500/20 border-slate-500/30';
    }
  };

  const getRiscoIcon = (nivel) => {
    switch(nivel) {
      case 'alto': return <AlertTriangle className="h-4 w-4" />;
      case 'medio': return <AlertCircle className="h-4 w-4" />;
      case 'baixo': return <CheckCircle2 className="h-4 w-4" />;
      default: return <Minus className="h-4 w-4" />;
    }
  };

  if (loading && !dadosGerais) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <Layers className="h-8 w-8 text-teal-400" />
              Painel Admin RH
            </h1>
            <p className="text-slate-400 mt-1">
              Gestão integrada de pessoas - LAR Cooperativa Agroindustrial
            </p>
          </div>
          <Button 
            onClick={() => {
              fetchDadosGerais();
              if (dadosSetores) fetchDadosSetores();
            }}
            variant="outline"
            className="border-slate-600 text-slate-300"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>

        {/* Tabs de Níveis */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-800/50 border border-slate-700 p-1">
            <TabsTrigger 
              value="geral" 
              className="data-[state=active]:bg-teal-600 data-[state=active]:text-white"
            >
              <Building2 className="h-4 w-4 mr-2" />
              Nível GERAL
            </TabsTrigger>
            <TabsTrigger 
              value="setor"
              className="data-[state=active]:bg-teal-600 data-[state=active]:text-white"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Por SETOR
            </TabsTrigger>
            <TabsTrigger 
              value="colaborador"
              className="data-[state=active]:bg-teal-600 data-[state=active]:text-white"
            >
              <User className="h-4 w-4 mr-2" />
              Por COLABORADOR
            </TabsTrigger>
          </TabsList>

          {/* ==================== NÍVEL GERAL ==================== */}
          <TabsContent value="geral" className="space-y-6">
            {dadosGerais && (
              <>
                {/* Cards de Resumo */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card className="bg-gradient-to-br from-blue-600 to-blue-800 border-0">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-blue-100 text-sm">Total Colaboradores</p>
                          <p className="text-3xl font-bold text-white">{dadosGerais.resumo.total_colaboradores}</p>
                        </div>
                        <Users className="h-10 w-10 text-blue-300/50" />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-gradient-to-br from-purple-600 to-purple-800 border-0">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-purple-100 text-sm">Gestores</p>
                          <p className="text-3xl font-bold text-white">{dadosGerais.resumo.total_gestores}</p>
                        </div>
                        <UserCheck className="h-10 w-10 text-purple-300/50" />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-gradient-to-br from-teal-600 to-teal-800 border-0">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-teal-100 text-sm">Setores</p>
                          <p className="text-3xl font-bold text-white">{dadosGerais.resumo.total_setores}</p>
                        </div>
                        <Building2 className="h-10 w-10 text-teal-300/50" />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-gradient-to-br from-amber-600 to-amber-800 border-0">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-amber-100 text-sm">Campanhas NR-1</p>
                          <p className="text-3xl font-bold text-white">{dadosGerais.resumo.total_campanhas}</p>
                        </div>
                        <FileText className="h-10 w-10 text-amber-300/50" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Alertas */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {dadosGerais.alertas.map((alerta, idx) => (
                    <div 
                      key={idx}
                      className={`p-4 rounded-lg border ${
                        alerta.tipo === 'warning' ? 'bg-amber-500/10 border-amber-500/30' :
                        alerta.tipo === 'success' ? 'bg-green-500/10 border-green-500/30' :
                        'bg-blue-500/10 border-blue-500/30'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {alerta.tipo === 'warning' && <AlertTriangle className="h-5 w-5 text-amber-400" />}
                        {alerta.tipo === 'success' && <CheckCircle2 className="h-5 w-5 text-green-400" />}
                        {alerta.tipo === 'info' && <Info className="h-5 w-5 text-blue-400" />}
                        <p className={`text-sm ${
                          alerta.tipo === 'warning' ? 'text-amber-300' :
                          alerta.tipo === 'success' ? 'text-green-300' :
                          'text-blue-300'
                        }`}>{alerta.mensagem}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Seções Detalhadas */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* NR-1 */}
                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-teal-400" />
                        Programa NR-1
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Campanha Ativa</span>
                        <span className="text-white font-medium">{dadosGerais.nr1.campanha_ativa}</span>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-slate-400">Participação</span>
                          <span className="text-teal-400 font-bold">{dadosGerais.nr1.participacao}%</span>
                        </div>
                        <Progress value={dadosGerais.nr1.participacao} className="h-2" />
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2">
                        <div className="text-center p-2 bg-red-500/10 rounded-lg border border-red-500/30">
                          <p className="text-2xl font-bold text-red-400">{dadosGerais.nr1.setores_alto_risco}</p>
                          <p className="text-xs text-red-300">Risco Alto</p>
                        </div>
                        <div className="text-center p-2 bg-amber-500/10 rounded-lg border border-amber-500/30">
                          <p className="text-2xl font-bold text-amber-400">{dadosGerais.nr1.setores_medio_risco}</p>
                          <p className="text-xs text-amber-300">Risco Médio</p>
                        </div>
                        <div className="text-center p-2 bg-green-500/10 rounded-lg border border-green-500/30">
                          <p className="text-2xl font-bold text-green-400">{dadosGerais.nr1.setores_baixo_risco}</p>
                          <p className="text-xs text-green-300">Risco Baixo</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Treinamentos */}
                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <Award className="h-5 w-5 text-amber-400" />
                        Treinamentos de Gestores
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-3 bg-green-500/10 rounded-lg border border-green-500/30">
                          <p className="text-3xl font-bold text-green-400">{dadosGerais.treinamentos.gestores_capacitados}</p>
                          <p className="text-sm text-green-300">Capacitados</p>
                        </div>
                        <div className="text-center p-3 bg-amber-500/10 rounded-lg border border-amber-500/30">
                          <p className="text-3xl font-bold text-amber-400">{dadosGerais.treinamentos.gestores_pendentes}</p>
                          <p className="text-sm text-amber-300">Pendentes</p>
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-slate-400">Taxa de Conclusão</span>
                          <span className="text-white font-bold">{dadosGerais.treinamentos.taxa_conclusao}%</span>
                        </div>
                        <Progress value={dadosGerais.treinamentos.taxa_conclusao} className="h-2" />
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-700">
                        <span className="text-slate-400">Certificados Emitidos</span>
                        <Badge className="bg-teal-500/20 text-teal-400 border-teal-500/30">
                          {dadosGerais.treinamentos.certificados_emitidos}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Documentos */}
                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <FileText className="h-5 w-5 text-blue-400" />
                        Central de Evidências
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Total de Documentos</span>
                        <span className="text-3xl font-bold text-white">{dadosGerais.documentos.total_central_evidencias}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-3 bg-green-500/10 rounded-lg border border-green-500/30">
                          <p className="text-2xl font-bold text-green-400">{dadosGerais.documentos.assinados}</p>
                          <p className="text-sm text-green-300">Assinados</p>
                        </div>
                        <div className="text-center p-3 bg-slate-500/10 rounded-lg border border-slate-500/30">
                          <p className="text-2xl font-bold text-slate-400">{dadosGerais.documentos.pendentes}</p>
                          <p className="text-sm text-slate-300">Pendentes</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Saúde */}
                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <Heart className="h-5 w-5 text-red-400" />
                        Saúde e Telemedicina
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Com Telemedicina</span>
                        <span className="text-white font-medium">{dadosGerais.saude.colaboradores_telemedicina} colaboradores</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Atendimentos (último mês)</span>
                        <span className="text-2xl font-bold text-teal-400">{dadosGerais.saude.atendimentos_ultimo_mes}</span>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-slate-400">Taxa de Utilização</span>
                          <span className="text-white font-bold">{dadosGerais.saude.taxa_utilizacao}%</span>
                        </div>
                        <Progress value={dadosGerais.saude.taxa_utilizacao} className="h-2" />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </TabsContent>

          {/* ==================== NÍVEL POR SETOR ==================== */}
          <TabsContent value="setor" className="space-y-6">
            {dadosSetores && (
              <>
                {/* Resumo de Riscos */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="bg-red-500/10 border-red-500/30">
                    <CardContent className="p-4 text-center">
                      <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-2" />
                      <p className="text-3xl font-bold text-red-400">{dadosSetores.resumo_riscos.alto}</p>
                      <p className="text-sm text-red-300">Setores em Risco Alto</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-amber-500/10 border-amber-500/30">
                    <CardContent className="p-4 text-center">
                      <AlertCircle className="h-8 w-8 text-amber-400 mx-auto mb-2" />
                      <p className="text-3xl font-bold text-amber-400">{dadosSetores.resumo_riscos.medio}</p>
                      <p className="text-sm text-amber-300">Setores em Risco Médio</p>
                    </CardContent>
                  </Card>
                  <Card className="bg-green-500/10 border-green-500/30">
                    <CardContent className="p-4 text-center">
                      <CheckCircle2 className="h-8 w-8 text-green-400 mx-auto mb-2" />
                      <p className="text-3xl font-bold text-green-400">{dadosSetores.resumo_riscos.baixo}</p>
                      <p className="text-sm text-green-300">Setores em Risco Baixo</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Lista de Setores */}
                <div className="space-y-4">
                  {dadosSetores.setores.map((setor) => (
                    <Card key={setor.id} className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/70 transition-colors">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-4">
                            {/* Indicador de Risco */}
                            <div className={`h-12 w-12 rounded-lg flex items-center justify-center ${getRiscoColor(setor.risco.nivel)}`}>
                              {getRiscoIcon(setor.risco.nivel)}
                            </div>
                            
                            <div>
                              <div className="flex items-center gap-3">
                                <h3 className="text-lg font-semibold text-white">{setor.nome}</h3>
                                <Badge className={getRiscoColor(setor.risco.nivel)}>
                                  {setor.risco.nivel.toUpperCase()} ({setor.risco.score})
                                </Badge>
                              </div>
                              <p className="text-sm text-slate-400 mt-1">
                                {setor.colaboradores.total} colaboradores • {setor.colaboradores.gestores} gestores
                              </p>
                              
                              {/* Riscos Principais */}
                              <div className="flex flex-wrap gap-2 mt-2">
                                {setor.risco.principais.map((risco, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs border-slate-600 text-slate-400">
                                    {risco}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Métricas */}
                          <div className="grid grid-cols-4 gap-4 text-center">
                            <div>
                              <p className="text-2xl font-bold text-teal-400">{setor.participacao_campanha}%</p>
                              <p className="text-xs text-slate-400">Participação</p>
                            </div>
                            <div>
                              <p className="text-2xl font-bold text-white">
                                {setor.treinamento.gestores_treinados}/{setor.treinamento.gestores_total}
                              </p>
                              <p className="text-xs text-slate-400">Treinados</p>
                            </div>
                            <div>
                              <p className="text-2xl font-bold text-amber-400">{setor.acoes_plano}</p>
                              <p className="text-xs text-slate-400">Ações</p>
                            </div>
                            <div>
                              <p className="text-2xl font-bold text-blue-400">{setor.indicadores.satisfacao}%</p>
                              <p className="text-xs text-slate-400">Satisfação</p>
                            </div>
                          </div>
                        </div>
                        
                        {/* Indicadores */}
                        <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-slate-700">
                          <div className="flex items-center gap-2">
                            <TrendingDown className="h-4 w-4 text-red-400" />
                            <span className="text-sm text-slate-400">Absenteísmo:</span>
                            <span className="text-sm font-medium text-white">{setor.indicadores.absenteismo}%</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <ArrowUpRight className="h-4 w-4 text-amber-400" />
                            <span className="text-sm text-slate-400">Rotatividade:</span>
                            <span className="text-sm font-medium text-white">{setor.indicadores.rotatividade}%</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-green-400" />
                            <span className="text-sm text-slate-400">Taxa Treinamento:</span>
                            <span className="text-sm font-medium text-white">{setor.treinamento.taxa_conclusao}%</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </TabsContent>

          {/* ==================== NÍVEL POR COLABORADOR ==================== */}
          <TabsContent value="colaborador" className="space-y-6">
            {/* Filtros */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-4">
                <div className="flex flex-wrap gap-4">
                  <div className="flex-1 min-w-[200px]">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input
                        placeholder="Buscar por nome ou email..."
                        value={searchTerm}
                        onChange={(e) => {
                          setSearchTerm(e.target.value);
                          setPage(1);
                        }}
                        className="pl-10 bg-slate-700 border-slate-600 text-white"
                      />
                    </div>
                  </div>
                  
                  <Select value={filtroSetor} onValueChange={(v) => { setFiltroSetor(v === "todos" ? "" : v); setPage(1); }}>
                    <SelectTrigger className="w-[200px] bg-slate-700 border-slate-600 text-white">
                      <SelectValue placeholder="Filtrar por Setor" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="todos">Todos os setores</SelectItem>
                      {dadosColaboradores?.filtros_disponiveis?.setores?.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Select value={filtroCargo} onValueChange={(v) => { setFiltroCargo(v === "todos" ? "" : v); setPage(1); }}>
                    <SelectTrigger className="w-[200px] bg-slate-700 border-slate-600 text-white">
                      <SelectValue placeholder="Filtrar por Cargo" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="todos">Todos os cargos</SelectItem>
                      <SelectItem value="Gerente">Gerentes</SelectItem>
                      <SelectItem value="Coordenador">Coordenadores</SelectItem>
                      <SelectItem value="Supervisor">Supervisores</SelectItem>
                      <SelectItem value="Analista">Analistas</SelectItem>
                      <SelectItem value="Assistente">Assistentes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {dadosColaboradores && (
                  <p className="text-sm text-slate-400 mt-3">
                    Mostrando {dadosColaboradores.colaboradores.length} de {dadosColaboradores.total} colaboradores
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Tabela de Colaboradores */}
            {dadosColaboradores && (
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-700 hover:bg-transparent">
                        <TableHead className="text-slate-400">Colaborador</TableHead>
                        <TableHead className="text-slate-400">Setor</TableHead>
                        <TableHead className="text-slate-400">Cargo</TableHead>
                        <TableHead className="text-slate-400">Status Campanha</TableHead>
                        <TableHead className="text-slate-400">Treinamento</TableHead>
                        <TableHead className="text-slate-400">Portal</TableHead>
                        <TableHead className="text-slate-400 text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dadosColaboradores.colaboradores.map((colab) => (
                        <TableRow key={colab.id} className="border-slate-700 hover:bg-slate-700/30">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 bg-gradient-to-br from-teal-500 to-green-500 rounded-full flex items-center justify-center text-white font-bold">
                                {colab.nome?.charAt(0) || 'C'}
                              </div>
                              <div>
                                <p className="font-medium text-white">{colab.nome}</p>
                                <p className="text-xs text-slate-400">{colab.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-slate-300">{colab.setor}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="text-slate-300 text-sm">{colab.cargo?.split(' ').slice(0, 2).join(' ')}</span>
                              {colab.is_gestor && (
                                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs">
                                  Gestor
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {colab.status.respondeu_campanha ? (
                              <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Respondeu
                              </Badge>
                            ) : (
                              <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                                <Clock className="h-3 w-3 mr-1" />
                                Pendente
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {colab.treinamento ? (
                              colab.treinamento.concluido ? (
                                <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                                  <Award className="h-3 w-3 mr-1" />
                                  Certificado
                                </Badge>
                              ) : (
                                <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                                  {colab.treinamento.videos_assistidos}/8 vídeos
                                </Badge>
                              )
                            ) : (
                              <span className="text-slate-500 text-sm">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {colab.status.portal_ativo ? (
                              <Badge className="bg-teal-500/20 text-teal-400 border-teal-500/30">
                                Ativo
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="border-slate-600 text-slate-400">
                                Inativo
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => fetchDetalhesColaborador(colab.id)}
                              className="text-teal-400 hover:text-teal-300 hover:bg-teal-500/10"
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Detalhes
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {/* Paginação */}
            {dadosColaboradores && dadosColaboradores.total_pages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="border-slate-600 text-slate-300"
                >
                  Anterior
                </Button>
                <span className="text-slate-400 px-4">
                  Página {page} de {dadosColaboradores.total_pages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.min(dadosColaboradores.total_pages, p + 1))}
                  disabled={page === dadosColaboradores.total_pages}
                  className="border-slate-600 text-slate-300"
                >
                  Próxima
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal de Detalhes do Colaborador */}
      <Dialog open={showDetalhes} onOpenChange={setShowDetalhes}>
        <DialogContent className="max-w-2xl max-h-[90vh] bg-slate-800 border-slate-700 overflow-hidden">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <User className="h-5 w-5 text-teal-400" />
              Detalhes do Colaborador
            </DialogTitle>
          </DialogHeader>
          
          {detalhesColab && (
            <ScrollArea className="max-h-[70vh]">
              <div className="space-y-6 pr-4">
                {/* Info Principal */}
                <div className="flex items-start gap-4 p-4 bg-slate-700/30 rounded-lg">
                  <div className="h-16 w-16 bg-gradient-to-br from-teal-500 to-green-500 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                    {detalhesColab.colaborador?.nome?.charAt(0) || 'C'}
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white">{detalhesColab.colaborador?.nome}</h3>
                    <p className="text-slate-400">{detalhesColab.colaborador?.cargo}</p>
                    <p className="text-sm text-slate-500">{detalhesColab.colaborador?.email}</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="outline" className="border-slate-600 text-slate-400">
                        {detalhesColab.colaborador?.setor}
                      </Badge>
                      {detalhesColab.portal?.ativo && (
                        <Badge className="bg-teal-500/20 text-teal-400 border-teal-500/30">
                          Portal Ativo
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Histórico Campanhas */}
                <div>
                  <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-400" />
                    Histórico de Campanhas
                  </h4>
                  {detalhesColab.historico_campanhas?.length > 0 ? (
                    <div className="space-y-2">
                      {detalhesColab.historico_campanhas.map((resp, idx) => (
                        <div key={idx} className="p-3 bg-slate-700/30 rounded-lg flex items-center justify-between">
                          <span className="text-slate-300">Campanha {resp.campaign_id?.slice(0, 8)}</span>
                          <Badge className="bg-green-500/20 text-green-400">Respondido</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500 text-sm">Nenhuma resposta de campanha registrada</p>
                  )}
                </div>

                {/* Treinamento */}
                {detalhesColab.treinamento && (
                  <div>
                    <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                      <Award className="h-4 w-4 text-amber-400" />
                      Treinamento de Gestores
                    </h4>
                    <div className="p-4 bg-slate-700/30 rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Vídeos Assistidos</span>
                        <span className="text-white font-medium">
                          {detalhesColab.treinamento.videos_watched?.length || 0}/8
                        </span>
                      </div>
                      <Progress 
                        value={(detalhesColab.treinamento.videos_watched?.length || 0) / 8 * 100} 
                        className="h-2" 
                      />
                      {detalhesColab.treinamento.certified && (
                        <div className="flex items-center gap-2 text-green-400 pt-2">
                          <CheckCircle2 className="h-5 w-5" />
                          <span>Certificado emitido!</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Certificados */}
                {detalhesColab.certificados?.length > 0 && (
                  <div>
                    <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                      <Award className="h-4 w-4 text-teal-400" />
                      Certificados
                    </h4>
                    <div className="space-y-2">
                      {detalhesColab.certificados.map((cert, idx) => (
                        <div key={idx} className="p-3 bg-teal-500/10 border border-teal-500/30 rounded-lg flex items-center justify-between">
                          <div>
                            <p className="text-white font-medium">{cert.treinamento}</p>
                            <p className="text-sm text-teal-400">ID: {cert.id}</p>
                          </div>
                          <Badge className="bg-green-500/20 text-green-400">
                            {cert.acertos}/20 ({cert.percentual}%)
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default PainelRHPage;

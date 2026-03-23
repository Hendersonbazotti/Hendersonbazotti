/**
 * DocumentosTransitoHierarquicoPage
 * 
 * Página hierárquica para visualização de documentos em trânsito
 * Organização: Campanha → Setor → Documentos Individuais
 * 
 * Status dos documentos:
 * - aguardando_responsavel: Aguardando assinatura do responsável do setor
 * - aguardando_colaboradores: Enviado para colaboradores confirmarem
 * - concluido: Todos assinaram
 * - expirado: Prazo expirou
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  FileText, Search, Clock, CheckCircle2, XCircle, Send, Archive,
  ArrowLeft, Eye, ChevronDown, ChevronRight, AlertTriangle,
  FileSignature, Calendar, User, Building2, Loader2, Shield,
  Users, Timer, FolderOpen, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = process.env.REACT_APP_BACKEND_URL;

const STATUS_CONFIG = {
  aguardando_responsavel: { label: 'Aguardando Responsável', color: 'bg-amber-500', textColor: 'text-amber-500', icon: Clock },
  aguardando_colaboradores: { label: 'Aguardando Colaboradores', color: 'bg-blue-500', textColor: 'text-blue-500', icon: Users },
  concluido: { label: 'Concluído', color: 'bg-green-500', textColor: 'text-green-500', icon: CheckCircle2 },
  expirado: { label: 'Expirado', color: 'bg-red-500', textColor: 'text-red-500', icon: AlertTriangle },
  pendente: { label: 'Pendente', color: 'bg-amber-500', textColor: 'text-amber-500', icon: Clock },
  assinado: { label: 'Assinado', color: 'bg-green-500', textColor: 'text-green-500', icon: CheckCircle2 }
};

export default function DocumentosTransitoHierarquicoPage() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dados, setDados] = useState({ campanhas: [] });
  const [search, setSearch] = useState('');
  const [expandedCampanha, setExpandedCampanha] = useState(null);
  const [expandedSetor, setExpandedSetor] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [showDocModal, setShowDocModal] = useState(false);
  const [activeTab, setActiveTab] = useState('hierarquico');

  // Stats
  const [stats, setStats] = useState({
    totalDocumentos: 0,
    aguardandoResponsavel: 0,
    aguardandoColaboradores: 0,
    concluidos: 0,
    expirados: 0
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const empresaId = user?.empresa_id || user?.tenant_id;
      
      if (!empresaId) {
        toast.error('ID da empresa não encontrado');
        return;
      }

      const res = await axios.get(
        `${API}/api/plano-acao-inteligente/documentos/hierarquico/${empresaId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setDados(res.data);
      
      // Calcular stats
      let total = 0, aguardResp = 0, aguardColab = 0, conc = 0, exp = 0;
      res.data.campanhas?.forEach(camp => {
        camp.setores?.forEach(setor => {
          setor.documentos?.forEach(doc => {
            total++;
            if (doc.etapa === 'aguardando_responsavel') aguardResp++;
            else if (doc.etapa === 'aguardando_colaboradores') aguardColab++;
            else if (doc.etapa === 'concluido') conc++;
            if (doc.expirado) exp++;
          });
        });
      });
      
      setStats({
        totalDocumentos: total,
        aguardandoResponsavel: aguardResp,
        aguardandoColaboradores: aguardColab,
        concluidos: conc,
        expirados: exp
      });
      
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar documentos');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await carregarDados();
    setRefreshing(false);
    toast.success('Dados atualizados');
  };

  const handleArquivar = async (docId) => {
    try {
      await axios.post(
        `${API}/api/plano-acao-inteligente/documentos/${docId}/arquivar`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Documento arquivado');
      carregarDados();
    } catch (error) {
      toast.error('Erro ao arquivar documento');
    }
  };

  const handleReenviar = async (docId) => {
    try {
      await axios.post(
        `${API}/api/plano-acao-inteligente/documentos/${docId}/reenviar-notificacao`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Notificação reenviada');
    } catch (error) {
      toast.error('Erro ao reenviar notificação');
    }
  };

  const StatusBadge = ({ status, expirado }) => {
    const key = expirado ? 'expirado' : status;
    const config = STATUS_CONFIG[key] || STATUS_CONFIG.pendente;
    const Icon = config.icon;
    return (
      <Badge className={`${config.color} text-white flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const calcularProgressoSetor = (setor) => {
    if (!setor.documentos?.length) return 0;
    const total = setor.documentos.length;
    const concluidos = setor.documentos.filter(d => d.etapa === 'concluido').length;
    return Math.round((concluidos / total) * 100);
  };

  // Filtrar campanhas por busca
  const campanhasFiltradas = dados.campanhas?.filter(camp => {
    if (!search) return true;
    const termo = search.toLowerCase();
    if (camp.nome?.toLowerCase().includes(termo)) return true;
    return camp.setores?.some(setor => 
      setor.nome?.toLowerCase().includes(termo) ||
      setor.documentos?.some(doc => doc.titulo?.toLowerCase().includes(termo))
    );
  }) || [];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-teal-400 mx-auto mb-3" />
          <p className="text-slate-400">Carregando documentos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="documentos-transito-hierarquico">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <FileSignature className="h-6 w-6 text-teal-400" />
                Documentos em Trânsito
              </h1>
              <p className="text-slate-400 text-sm">Acompanhe o status de assinatura dos planos de ação</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            onClick={handleRefresh}
            disabled={refreshing}
            className="border-slate-600"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-teal-500/20">
                <FileText className="h-4 w-4 text-teal-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">{stats.totalDocumentos}</p>
                <p className="text-xs text-slate-400">Total</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20">
                <Clock className="h-4 w-4 text-amber-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">{stats.aguardandoResponsavel}</p>
                <p className="text-xs text-slate-400">Aguard. Resp.</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Users className="h-4 w-4 text-blue-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">{stats.aguardandoColaboradores}</p>
                <p className="text-xs text-slate-400">Aguard. Colab.</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/20">
                <CheckCircle2 className="h-4 w-4 text-green-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">{stats.concluidos}</p>
                <p className="text-xs text-slate-400">Concluídos</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-500/20">
                <AlertTriangle className="h-4 w-4 text-red-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-white">{stats.expirados}</p>
                <p className="text-xs text-slate-400">Expirados</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Busca */}
      <div className="max-w-7xl mx-auto px-6 pb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por campanha, setor ou documento..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-slate-800 border-slate-700"
          />
        </div>
      </div>

      {/* Conteúdo Principal */}
      <main className="max-w-7xl mx-auto px-6 pb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-800 border-slate-700">
            <TabsTrigger value="hierarquico" className="data-[state=active]:bg-teal-600">
              <FolderOpen className="h-4 w-4 mr-2" />
              Visão Hierárquica
            </TabsTrigger>
            <TabsTrigger value="lista" className="data-[state=active]:bg-teal-600">
              <FileText className="h-4 w-4 mr-2" />
              Lista Completa
            </TabsTrigger>
          </TabsList>

          {/* Tab Hierárquico */}
          <TabsContent value="hierarquico" className="mt-4">
            {campanhasFiltradas.length === 0 ? (
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400 mb-2">Nenhum documento em trânsito</p>
                  <p className="text-slate-500 text-sm max-w-md mx-auto">
                    Documentos são criados quando você envia um plano de ação para assinatura 
                    a partir da página de resultados da campanha NR-1.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {campanhasFiltradas.map((campanha) => (
                  <Card key={campanha.id} className="bg-slate-800 border-slate-700 overflow-hidden">
                    <Collapsible 
                      open={expandedCampanha === campanha.id}
                      onOpenChange={() => setExpandedCampanha(expandedCampanha === campanha.id ? null : campanha.id)}
                    >
                      <CollapsibleTrigger className="w-full">
                        <CardHeader className="flex flex-row items-center justify-between py-4 px-5 hover:bg-slate-700/50 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-teal-500/20 rounded-lg">
                              <Shield className="h-5 w-5 text-teal-400" />
                            </div>
                            <div className="text-left">
                              <CardTitle className="text-lg text-white">{campanha.nome}</CardTitle>
                              <p className="text-sm text-slate-400">
                                {campanha.setores?.length || 0} setores • 
                                {campanha.setores?.reduce((acc, s) => acc + (s.documentos?.length || 0), 0) || 0} documentos
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge variant="outline" className="border-slate-600">
                              <Calendar className="h-3 w-3 mr-1" />
                              {new Date(campanha.created_at || Date.now()).toLocaleDateString('pt-BR')}
                            </Badge>
                            {expandedCampanha === campanha.id ? (
                              <ChevronDown className="h-5 w-5 text-slate-400" />
                            ) : (
                              <ChevronRight className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                        </CardHeader>
                      </CollapsibleTrigger>

                      <CollapsibleContent>
                        <div className="border-t border-slate-700 px-5 py-4 space-y-3">
                          {campanha.setores?.map((setor) => (
                            <Collapsible 
                              key={setor.id}
                              open={expandedSetor === setor.id}
                              onOpenChange={() => setExpandedSetor(expandedSetor === setor.id ? null : setor.id)}
                            >
                              <CollapsibleTrigger className="w-full">
                                <div className="bg-slate-900/50 rounded-lg p-4 hover:bg-slate-900 transition-colors">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                      <Building2 className="h-4 w-4 text-slate-400" />
                                      <span className="font-medium text-white">{setor.nome}</span>
                                      <Badge variant="outline" className="text-xs border-slate-600">
                                        {setor.documentos?.length || 0} docs
                                      </Badge>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <div className="w-24">
                                        <Progress value={calcularProgressoSetor(setor)} className="h-2" />
                                      </div>
                                      <span className="text-xs text-slate-400">
                                        {calcularProgressoSetor(setor)}%
                                      </span>
                                      {expandedSetor === setor.id ? (
                                        <ChevronDown className="h-4 w-4 text-slate-400" />
                                      ) : (
                                        <ChevronRight className="h-4 w-4 text-slate-400" />
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </CollapsibleTrigger>

                              <CollapsibleContent>
                                <div className="ml-7 mt-2 space-y-2">
                                  {setor.documentos?.map((doc) => {
                                    const diasRestantes = doc.dias_restantes;
                                    const expirado = diasRestantes !== null && diasRestantes < 0;
                                    const urgente = diasRestantes !== null && diasRestantes <= 3 && !expirado;
                                    
                                    return (
                                      <div 
                                        key={doc.id}
                                        className={`bg-slate-800 rounded-lg p-3 border ${
                                          expirado ? 'border-red-500/50' :
                                          urgente ? 'border-amber-500/50' :
                                          'border-slate-700'
                                        }`}
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center gap-3">
                                            <FileText className="h-4 w-4 text-slate-400" />
                                            <div>
                                              <p className="font-medium text-slate-200">{doc.titulo}</p>
                                              <div className="flex items-center gap-3 mt-1">
                                                <StatusBadge status={doc.etapa} expirado={expirado} />
                                                {diasRestantes !== null && !expirado && (
                                                  <span className={`text-xs flex items-center gap-1 ${
                                                    urgente ? 'text-amber-400' : 'text-slate-400'
                                                  }`}>
                                                    <Timer className="h-3 w-3" />
                                                    {diasRestantes} dias restantes
                                                  </span>
                                                )}
                                                {doc.total_colaboradores > 0 && (
                                                  <span className="text-xs text-slate-400">
                                                    {doc.assinados_colaboradores || 0}/{doc.total_colaboradores} assinaram
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              onClick={() => {
                                                setSelectedDoc(doc);
                                                setShowDocModal(true);
                                              }}
                                              className="text-slate-400 hover:text-white"
                                            >
                                              <Eye className="h-4 w-4" />
                                            </Button>
                                            {doc.etapa !== 'concluido' && (
                                              <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => handleReenviar(doc.id)}
                                                className="text-blue-400 hover:text-blue-300"
                                              >
                                                <Send className="h-4 w-4" />
                                              </Button>
                                            )}
                                            {doc.etapa === 'concluido' && (
                                              <Button
                                                size="sm"
                                                onClick={() => handleArquivar(doc.id)}
                                                className="bg-purple-600 hover:bg-purple-700"
                                              >
                                                <Archive className="h-4 w-4 mr-1" />
                                                Arquivar
                                              </Button>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </CollapsibleContent>
                            </Collapsible>
                          ))}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Tab Lista */}
          <TabsContent value="lista" className="mt-4">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-0">
                <div className="divide-y divide-slate-700">
                  {campanhasFiltradas.flatMap(camp => 
                    camp.setores?.flatMap(setor => 
                      setor.documentos?.map(doc => ({
                        ...doc,
                        campanha_nome: camp.nome,
                        setor_nome: setor.nome
                      }))
                    )
                  ).filter(Boolean).map((doc) => {
                    const expirado = doc.dias_restantes !== null && doc.dias_restantes < 0;
                    return (
                      <div key={doc.id} className="p-4 hover:bg-slate-700/30 transition-colors">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <StatusBadge status={doc.etapa} expirado={expirado} />
                              <Badge variant="outline" className="border-slate-600 text-xs">
                                {doc.campanha_nome}
                              </Badge>
                            </div>
                            <p className="font-medium text-white">{doc.titulo}</p>
                            <p className="text-sm text-slate-400">{doc.setor_nome}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setSelectedDoc(doc);
                                setShowDocModal(true);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Modal Detalhes do Documento */}
      <Dialog open={showDocModal} onOpenChange={setShowDocModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-teal-400" />
              {selectedDoc?.titulo}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Detalhes do documento e status das assinaturas
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[60vh] pr-4">
            {selectedDoc && (
              <div className="space-y-4">
                {/* Info básica */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-900/50 rounded-lg p-3">
                    <p className="text-xs text-slate-400">Setor</p>
                    <p className="text-white font-medium">{selectedDoc.setor_nome}</p>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-3">
                    <p className="text-xs text-slate-400">Risco</p>
                    <Badge className={
                      selectedDoc.risco_geral?.nivel === 'alto' ? 'bg-red-500' :
                      selectedDoc.risco_geral?.nivel === 'medio' ? 'bg-amber-500' : 'bg-green-500'
                    }>
                      {selectedDoc.risco_geral?.nivel?.toUpperCase() || 'N/A'}
                    </Badge>
                  </div>
                </div>

                {/* Assinatura do Responsável */}
                <div className="bg-slate-900/50 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
                    <User className="h-4 w-4 text-blue-400" />
                    Responsável do Setor
                  </h4>
                  {selectedDoc.assinatura_responsavel ? (
                    <div className="text-sm">
                      <p className="text-green-400 flex items-center gap-1">
                        <CheckCircle2 className="h-4 w-4" />
                        Assinado por {selectedDoc.assinatura_responsavel.nome}
                      </p>
                      <p className="text-slate-400 text-xs mt-1">
                        Em {new Date(selectedDoc.assinatura_responsavel.data).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  ) : (
                    <p className="text-amber-400 text-sm flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      Aguardando assinatura
                    </p>
                  )}
                </div>

                {/* Assinaturas dos Colaboradores */}
                {selectedDoc.colaboradores && selectedDoc.colaboradores.length > 0 && (
                  <div className="bg-slate-900/50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
                      <Users className="h-4 w-4 text-blue-400" />
                      Colaboradores ({selectedDoc.colaboradores.filter(c => c.status === 'assinado').length}/{selectedDoc.colaboradores.length})
                    </h4>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {selectedDoc.colaboradores.map((colab, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-slate-800 rounded p-2">
                          <span className="text-sm text-slate-300">{colab.nome}</span>
                          {colab.status === 'assinado' ? (
                            <Badge className={colab.participou ? 'bg-green-500' : 'bg-red-500'}>
                              {colab.participou ? 'SIM' : 'NÃO'}
                            </Badge>
                          ) : colab.status === 'expirado' ? (
                            <Badge className="bg-red-500">Expirado</Badge>
                          ) : (
                            <Badge className="bg-amber-500">Pendente</Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Ações */}
                {selectedDoc.acoes_recomendadas && selectedDoc.acoes_recomendadas.length > 0 && (
                  <div className="bg-slate-900/50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-white mb-3">Ações do Plano</h4>
                    <div className="space-y-2">
                      {selectedDoc.acoes_recomendadas.map((acao, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-teal-400 mt-0.5 flex-shrink-0" />
                          <span className="text-slate-300">{acao.titulo || acao.acao}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}

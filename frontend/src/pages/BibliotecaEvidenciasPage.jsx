/**
 * BibliotecaEvidenciasPage - Página da Biblioteca de Evidências
 * 
 * Exibe evidências arquivadas organizadas por:
 * - Campanha → Setor → Documentos
 * - Dossiê de Evidências (consolidado)
 * - Trilha de Evidências (log completo)
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  Archive, FileText, History, FolderOpen, Download, Search,
  ChevronDown, ChevronRight, Building2, Users, CheckCircle2,
  Clock, Shield, ArrowLeft, Loader2, RefreshCw,
  BookOpen, FileCheck, AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

const API = process.env.REACT_APP_BACKEND_URL;

export default function BibliotecaEvidenciasPage() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dados, setDados] = useState({ total: 0, por_campanha: [] });
  const [search, setSearch] = useState('');
  const [expandedCampanha, setExpandedCampanha] = useState(null);
  const [selectedDossie, setSelectedDossie] = useState(null);
  const [selectedTrilha, setSelectedTrilha] = useState(null);
  const [showDossieModal, setShowDossieModal] = useState(false);
  const [showTrilhaModal, setShowTrilhaModal] = useState(false);

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      setLoading(true);
      const empresaId = user?.empresa_id || user?.tenant_id;
      
      const res = await axios.get(
        `${API}/api/biblioteca-evidencias/?empresa_id=${empresaId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setDados(res.data);
    } catch (error) {
      console.error('Erro ao carregar evidências:', error);
      toast.error('Erro ao carregar biblioteca de evidências');
    } finally {
      setLoading(false);
    }
  };

  const handleGerarDossie = async (campaignId) => {
    try {
      const res = await axios.post(
        `${API}/api/biblioteca-evidencias/gerar-dossie/${campaignId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Dossiê de Evidências gerado com sucesso!');
      setSelectedDossie(res.data.dossie);
      setShowDossieModal(true);
      carregarDados();
    } catch (error) {
      console.error('Erro ao gerar dossiê:', error);
      toast.error('Erro ao gerar dossiê');
    }
  };

  const handleVerTrilha = async (campaignId) => {
    try {
      const res = await axios.get(
        `${API}/api/biblioteca-evidencias/trilha/${campaignId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setSelectedTrilha(res.data);
      setShowTrilhaModal(true);
    } catch (error) {
      console.error('Erro ao carregar trilha:', error);
      toast.error('Erro ao carregar trilha de evidências');
    }
  };

  // Filtrar por busca
  const campanhasFiltradas = dados.por_campanha?.filter(camp => {
    if (!search) return true;
    const termo = search.toLowerCase();
    return camp.nome?.toLowerCase().includes(termo);
  }) || [];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-teal-400 mx-auto mb-3" />
          <p className="text-slate-400">Carregando biblioteca...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="biblioteca-evidencias-page">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Archive className="h-6 w-6 text-purple-400" />
                Biblioteca de Evidências
              </h1>
              <p className="text-slate-400 text-sm">Documentos arquivados com trilha de auditoria</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            onClick={carregarDados}
            className="border-slate-600"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </header>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <FolderOpen className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{dados.por_campanha?.length || 0}</p>
                <p className="text-xs text-slate-400">Campanhas</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-teal-500/20">
                <FileText className="h-5 w-5 text-teal-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{dados.total || 0}</p>
                <p className="text-xs text-slate-400">Documentos</p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/20">
                <FileCheck className="h-5 w-5 text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">
                  {dados.por_campanha?.filter(c => c.dossie).length || 0}
                </p>
                <p className="text-xs text-slate-400">Dossiês</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-7xl mx-auto px-6 pb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar campanha..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-slate-800 border-slate-700"
          />
        </div>
      </div>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-6 pb-6">
        {campanhasFiltradas.length === 0 ? (
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="py-12 text-center">
              <Archive className="h-12 w-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 mb-2">Nenhuma evidência arquivada</p>
              <p className="text-slate-500 text-sm max-w-md mx-auto">
                Documentos assinados e arquivados aparecerão aqui, organizados por campanha e setor.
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
                        <div className="p-2 bg-purple-500/20 rounded-lg">
                          <Shield className="h-5 w-5 text-purple-400" />
                        </div>
                        <div className="text-left">
                          <CardTitle className="text-lg text-white">{campanha.nome}</CardTitle>
                          <CardDescription className="text-slate-400">
                            {campanha.total_documentos} documentos - {campanha.total_assinaturas} assinaturas
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {campanha.dossie && (
                          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                            <BookOpen className="h-3 w-3 mr-1" />
                            Dossiê
                          </Badge>
                        )}
                        {campanha.trilha && (
                          <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                            <History className="h-3 w-3 mr-1" />
                            Trilha
                          </Badge>
                        )}
                        {expandedCampanha === campanha.id ? (
                          <ChevronDown className="h-5 w-5 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-slate-400" />
                        )}
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <div className="border-t border-slate-700 p-5 space-y-4">
                      {/* Actions */}
                      <div className="flex gap-3">
                        <Button
                          onClick={() => handleGerarDossie(campanha.id)}
                          className="bg-purple-600 hover:bg-purple-700"
                        >
                          <BookOpen className="h-4 w-4 mr-2" />
                          {campanha.dossie ? 'Atualizar Dossiê' : 'Gerar Dossiê'}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => handleVerTrilha(campanha.id)}
                          className="border-amber-500/50 text-amber-400 hover:bg-amber-500/20"
                        >
                          <History className="h-4 w-4 mr-2" />
                          Ver Trilha
                        </Button>
                      </div>

                      {/* Documents */}
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium text-slate-300">Documentos Arquivados</h4>
                        {campanha.documentos?.length > 0 ? (
                          <div className="grid gap-2">
                            {campanha.documentos.map((doc, idx) => (
                              <div 
                                key={idx}
                                className="bg-slate-700/50 rounded-lg p-3 flex items-center justify-between"
                              >
                                <div className="flex items-center gap-3">
                                  <FileText className="h-4 w-4 text-slate-400" />
                                  <div>
                                    <p className="text-sm text-white">{doc.titulo || doc.setor_nome}</p>
                                    <p className="text-xs text-slate-400">
                                      {doc.total_colaboradores} colaboradores - 
                                      {doc.confirmaram_participacao} SIM / {doc.nao_confirmaram} NAO
                                    </p>
                                  </div>
                                </div>
                                <Button size="sm" variant="ghost">
                                  <Download className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500 italic">Nenhum documento arquivado</p>
                        )}
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Dossie Modal */}
      <Dialog open={showDossieModal} onOpenChange={setShowDossieModal}>
        <DialogContent className="max-w-3xl max-h-[90vh] bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-purple-400" />
              Dossiê de Evidências
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedDossie?.titulo}
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[70vh] pr-4">
            {selectedDossie && (
              <div className="space-y-6 py-4">
                {/* Resumo Executivo */}
                <div className="bg-slate-900/50 rounded-lg p-4">
                  <h4 className="font-medium text-white mb-3">Resumo Executivo</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-3 bg-slate-800 rounded-lg">
                      <p className="text-2xl font-bold text-teal-400">
                        {selectedDossie.resumo_executivo?.total_setores || 0}
                      </p>
                      <p className="text-xs text-slate-400">Setores</p>
                    </div>
                    <div className="text-center p-3 bg-slate-800 rounded-lg">
                      <p className="text-2xl font-bold text-blue-400">
                        {selectedDossie.resumo_executivo?.total_colaboradores || 0}
                      </p>
                      <p className="text-xs text-slate-400">Colaboradores</p>
                    </div>
                    <div className="text-center p-3 bg-slate-800 rounded-lg">
                      <p className="text-2xl font-bold text-green-400">
                        {selectedDossie.resumo_executivo?.taxa_confirmacao || 0}%
                      </p>
                      <p className="text-xs text-slate-400">Taxa Confirmação</p>
                    </div>
                  </div>
                </div>

                {/* Assinaturas */}
                <div className="bg-slate-900/50 rounded-lg p-4">
                  <h4 className="font-medium text-white mb-3">
                    Assinaturas ({selectedDossie.total_assinaturas || 0})
                  </h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {selectedDossie.assinaturas?.slice(0, 20).map((ass, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-slate-800 rounded p-2">
                        <div className="flex items-center gap-2">
                          {ass.tipo === 'responsavel' ? (
                            <Badge className="bg-blue-500/20 text-blue-400 text-xs">Responsável</Badge>
                          ) : (
                            <Badge className={`text-xs ${
                              ass.participou ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                            }`}>
                              {ass.participou ? 'SIM' : 'NAO'}
                            </Badge>
                          )}
                          <span className="text-sm text-slate-300">{ass.nome}</span>
                        </div>
                        <span className="text-xs text-slate-500">{ass.setor}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Metadados */}
                <div className="bg-slate-900/50 rounded-lg p-4">
                  <h4 className="font-medium text-white mb-2">Informações</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-500">Gerado em:</span>
                      <span className="text-slate-300 ml-2">{selectedDossie.gerado_em_br}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Eventos na trilha:</span>
                      <span className="text-slate-300 ml-2">
                        {selectedDossie.trilha_resumo?.total_eventos || 0}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Trilha Modal */}
      <Dialog open={showTrilhaModal} onOpenChange={setShowTrilhaModal}>
        <DialogContent className="max-w-3xl max-h-[90vh] bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <History className="h-5 w-5 text-amber-400" />
              Trilha de Evidências
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Log completo de todas as ações - {selectedTrilha?.total_eventos || 0} eventos
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[70vh] pr-4">
            {selectedTrilha && (
              <div className="space-y-4 py-4">
                {selectedTrilha.eventos?.length === 0 ? (
                  <div className="text-center py-8">
                    <History className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                    <p className="text-slate-400">Nenhum evento registrado ainda</p>
                    <p className="text-slate-500 text-sm">
                      Eventos serão registrados conforme o fluxo de assinatura avança
                    </p>
                  </div>
                ) : (
                  <div className="relative pl-4 border-l-2 border-slate-700">
                    {selectedTrilha.eventos?.map((evento, idx) => {
                      const iconConfig = {
                        campaign_created: { icon: Shield, color: 'text-teal-400', bg: 'bg-teal-500/20' },
                        response_collected: { icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/20' },
                        action_plan_generated: { icon: FileText, color: 'text-purple-400', bg: 'bg-purple-500/20' },
                        document_sent_to_responsible: { icon: Users, color: 'text-amber-400', bg: 'bg-amber-500/20' },
                        responsible_signed: { icon: CheckCircle2, color: 'text-green-400', bg: 'bg-green-500/20' },
                        document_sent_to_collaborators: { icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/20' },
                        collaborator_confirmed: { icon: CheckCircle2, color: 'text-green-400', bg: 'bg-green-500/20' },
                        document_expired: { icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/20' },
                        document_archived: { icon: Archive, color: 'text-purple-400', bg: 'bg-purple-500/20' },
                        dossier_generated: { icon: BookOpen, color: 'text-purple-400', bg: 'bg-purple-500/20' }
                      };
                      
                      const config = iconConfig[evento.event_type] || { icon: Clock, color: 'text-slate-400', bg: 'bg-slate-500/20' };
                      const Icon = config.icon;
                      
                      return (
                        <div key={idx} className="relative pb-4 ml-4">
                          <div className={`absolute -left-6 w-4 h-4 rounded-full ${config.bg} flex items-center justify-center`}>
                            <Icon className={`h-2.5 w-2.5 ${config.color}`} />
                          </div>
                          <div className="bg-slate-900/50 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-sm text-white">{evento.description}</p>
                              <span className="text-xs text-slate-500">{evento.timestamp_br}</span>
                            </div>
                            {evento.setor_nome && (
                              <p className="text-xs text-slate-500">
                                <Building2 className="h-3 w-3 inline mr-1" />
                                {evento.setor_nome}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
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

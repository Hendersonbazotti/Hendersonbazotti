import React, { useState, useEffect } from 'react';
import { 
  Heart, Clock, CheckCircle2, XCircle, Send, Eye, 
  Filter, Search, Building2, User, Calendar, Mail,
  Phone, ChevronRight, AlertCircle, RefreshCw, Loader2,
  FileText, ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

const STATUS_CONFIG = {
  aguardando_rh: { 
    label: 'Aguardando RH', 
    color: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: Clock
  },
  aprovado_rh: { 
    label: 'Aprovado RH', 
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: CheckCircle2
  },
  enviado_admin_geral: { 
    label: 'Enviado Admin', 
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: Send
  },
  processando: { 
    label: 'Processando', 
    color: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    icon: RefreshCw
  },
  ativo: { 
    label: 'Ativo', 
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: CheckCircle2
  },
  rejeitado: { 
    label: 'Rejeitado', 
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: XCircle
  }
};

export default function TelemedicinaSolicitacoesRHPage() {
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [contadores, setContadores] = useState({});
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState('aguardando_rh');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [selectedSolicitacao, setSelectedSolicitacao] = useState(null);
  const [showDetalheModal, setShowDetalheModal] = useState(false);
  const [showAprovarModal, setShowAprovarModal] = useState(false);
  const [showRejeitarModal, setShowRejeitarModal] = useState(false);
  const [showEncaminharModal, setShowEncaminharModal] = useState(false);
  
  // Form states
  const [observacoes, setObservacoes] = useState('');
  const [motivoRejeicao, setMotivoRejeicao] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    carregarSolicitacoes();
  }, [filtroStatus]);

  const carregarSolicitacoes = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/portal-colaborador/telemedicina/admin/rh/solicitacoes`, {
        params: { status: filtroStatus }
      });
      setSolicitacoes(res.data.solicitacoes || []);
      setContadores(res.data.contadores || {});
    } catch (error) {
      console.error('Erro ao carregar solicitações:', error);
      toast.error('Erro ao carregar solicitações');
    } finally {
      setLoading(false);
    }
  };

  const handleAprovar = async () => {
    if (!selectedSolicitacao) return;
    
    setProcessing(true);
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      await axios.post(`${API}/api/portal-colaborador/telemedicina/admin/rh/aprovar`, {
        solicitacao_id: selectedSolicitacao.id,
        aprovador_nome: user.name || 'RH',
        aprovador_email: user.email,
        observacoes: observacoes
      });
      
      toast.success('Solicitação aprovada com sucesso!');
      setShowAprovarModal(false);
      setObservacoes('');
      carregarSolicitacoes();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao aprovar solicitação');
    } finally {
      setProcessing(false);
    }
  };

  const handleRejeitar = async () => {
    if (!selectedSolicitacao || !motivoRejeicao.trim()) {
      toast.error('Informe o motivo da rejeição');
      return;
    }
    
    setProcessing(true);
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      await axios.post(`${API}/api/portal-colaborador/telemedicina/admin/rh/rejeitar`, {
        solicitacao_id: selectedSolicitacao.id,
        motivo: motivoRejeicao,
        aprovador_nome: user.name || 'RH',
        aprovador_email: user.email
      });
      
      toast.success('Solicitação rejeitada');
      setShowRejeitarModal(false);
      setMotivoRejeicao('');
      carregarSolicitacoes();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao rejeitar solicitação');
    } finally {
      setProcessing(false);
    }
  };

  const handleEncaminhar = async () => {
    if (!selectedSolicitacao) return;
    
    setProcessing(true);
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      await axios.post(
        `${API}/api/portal-colaborador/telemedicina/admin/rh/encaminhar-admin`,
        null,
        {
          params: {
            solicitacao_id: selectedSolicitacao.id,
            responsavel_nome: user.name || 'RH',
            responsavel_email: user.email
          }
        }
      );
      
      toast.success('Solicitação encaminhada ao administrador!');
      setShowEncaminharModal(false);
      carregarSolicitacoes();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao encaminhar solicitação');
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredSolicitacoes = solicitacoes.filter(s => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      s.colaborador_nome?.toLowerCase().includes(term) ||
      s.colaborador_email?.toLowerCase().includes(term) ||
      s.colaborador_cpf?.includes(term) ||
      s.empresa_nome?.toLowerCase().includes(term)
    );
  });

  const getStatusBadge = (status) => {
    const config = STATUS_CONFIG[status] || { label: status, color: 'bg-gray-100 text-gray-800' };
    const Icon = config.icon || Clock;
    return (
      <Badge className={`${config.color} border`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto" data-testid="telemedicina-rh-page">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Heart className="w-6 h-6 text-rose-500" />
          Gestão de Adesões - Telemedicina
        </h1>
        <p className="text-slate-600 mt-1">
          Analise e aprove solicitações de adesão ao plano de telemedicina
        </p>
      </div>

      {/* Contadores */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {[
          { key: 'aguardando_rh', label: 'Aguardando', color: 'bg-amber-50 border-amber-200 text-amber-700' },
          { key: 'aprovado_rh', label: 'Aprovados RH', color: 'bg-blue-50 border-blue-200 text-blue-700' },
          { key: 'enviado_admin_geral', label: 'Enviados Admin', color: 'bg-purple-50 border-purple-200 text-purple-700' },
          { key: 'ativo', label: 'Ativos', color: 'bg-green-50 border-green-200 text-green-700' },
          { key: 'rejeitado', label: 'Rejeitados', color: 'bg-red-50 border-red-200 text-red-700' }
        ].map(item => (
          <Card 
            key={item.key}
            className={`${item.color} border cursor-pointer hover:shadow-md transition-shadow ${
              filtroStatus === item.key ? 'ring-2 ring-offset-2 ring-slate-400' : ''
            }`}
            onClick={() => setFiltroStatus(item.key)}
          >
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold">{contadores[item.key] || 0}</p>
              <p className="text-sm font-medium">{item.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filtros e Busca */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar por nome, e-mail, CPF ou empresa..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button 
              variant="outline" 
              onClick={carregarSolicitacoes}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Solicitações */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center justify-between">
            <span>
              Solicitações {STATUS_CONFIG[filtroStatus]?.label || filtroStatus}
            </span>
            <Badge variant="outline">{filteredSolicitacoes.length} encontradas</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-rose-500 mx-auto mb-3" />
              <p className="text-slate-500">Carregando solicitações...</p>
            </div>
          ) : filteredSolicitacoes.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">Nenhuma solicitação encontrada</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSolicitacoes.map((sol) => (
                <div 
                  key={sol.id}
                  className="border rounded-lg p-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-rose-100 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-rose-600" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-slate-900">{sol.colaborador_nome}</h4>
                          <p className="text-sm text-slate-500">{sol.colaborador_email}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <Building2 className="w-4 h-4" />
                          {sol.empresa_nome || 'Empresa'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="w-4 h-4" />
                          {sol.colaborador_celular || '-'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDate(sol.created_at)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      {getStatusBadge(sol.status)}
                      
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => { setSelectedSolicitacao(sol); setShowDetalheModal(true); }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        
                        {sol.status === 'aguardando_rh' && (
                          <>
                            <Button 
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => { setSelectedSolicitacao(sol); setShowAprovarModal(true); }}
                            >
                              <CheckCircle2 className="w-4 h-4 mr-1" />
                              Aprovar
                            </Button>
                            <Button 
                              variant="outline"
                              size="sm"
                              className="text-red-600 border-red-200 hover:bg-red-50"
                              onClick={() => { setSelectedSolicitacao(sol); setShowRejeitarModal(true); }}
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                        
                        {sol.status === 'aprovado_rh' && (
                          <Button 
                            size="sm"
                            className="bg-purple-600 hover:bg-purple-700"
                            onClick={() => { setSelectedSolicitacao(sol); setShowEncaminharModal(true); }}
                          >
                            <Send className="w-4 h-4 mr-1" />
                            Encaminhar
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Detalhes */}
      <Dialog open={showDetalheModal} onOpenChange={setShowDetalheModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes da Solicitação</DialogTitle>
          </DialogHeader>
          
          {selectedSolicitacao && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-rose-100 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6 text-rose-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{selectedSolicitacao.colaborador_nome}</h3>
                    <p className="text-slate-500">{selectedSolicitacao.empresa_nome}</p>
                  </div>
                </div>
                {getStatusBadge(selectedSolicitacao.status)}
              </div>
              
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <Label className="text-slate-500">E-mail</Label>
                  <p className="font-medium">{selectedSolicitacao.colaborador_email}</p>
                </div>
                <div>
                  <Label className="text-slate-500">CPF</Label>
                  <p className="font-medium">{selectedSolicitacao.colaborador_cpf}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Telefone</Label>
                  <p className="font-medium">{selectedSolicitacao.colaborador_celular || '-'}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Data da Solicitação</Label>
                  <p className="font-medium">{formatDate(selectedSolicitacao.created_at)}</p>
                </div>
              </div>
              
              {/* Histórico */}
              {selectedSolicitacao.historico && selectedSolicitacao.historico.length > 0 && (
                <div>
                  <Label className="text-slate-500 mb-2 block">Histórico de Movimentações</Label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {selectedSolicitacao.historico.map((h, idx) => (
                      <div key={idx} className="text-sm p-2 bg-slate-50 rounded flex items-center gap-2">
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <span className="text-slate-600">
                          {h.status_anterior} → {h.status_novo}
                        </span>
                        <span className="text-slate-400">|</span>
                        <span className="text-slate-500">{formatDate(h.data)}</span>
                        {h.responsavel_nome && (
                          <>
                            <span className="text-slate-400">|</span>
                            <span className="text-slate-500">por {h.responsavel_nome}</span>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetalheModal(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Aprovar */}
      <Dialog open={showAprovarModal} onOpenChange={setShowAprovarModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-700">
              <CheckCircle2 className="w-5 h-5" />
              Aprovar Solicitação
            </DialogTitle>
            <DialogDescription>
              Confirme a aprovação da solicitação de {selectedSolicitacao?.colaborador_nome}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Após aprovar, a solicitação ficará disponível para encaminhamento ao administrador geral.
              </AlertDescription>
            </Alert>
            
            <div>
              <Label>Observações (opcional)</Label>
              <Textarea
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Adicione observações sobre a aprovação..."
                className="mt-1"
              />
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowAprovarModal(false)} disabled={processing}>
              Cancelar
            </Button>
            <Button 
              className="bg-green-600 hover:bg-green-700"
              onClick={handleAprovar}
              disabled={processing}
            >
              {processing && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Confirmar Aprovação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Rejeitar */}
      <Dialog open={showRejeitarModal} onOpenChange={setShowRejeitarModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-700">
              <XCircle className="w-5 h-5" />
              Rejeitar Solicitação
            </DialogTitle>
            <DialogDescription>
              Informe o motivo da rejeição da solicitação de {selectedSolicitacao?.colaborador_nome}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Alert className="bg-red-50 border-red-200">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <AlertDescription className="text-red-800">
                Esta ação não pode ser desfeita. O colaborador será notificado da rejeição.
              </AlertDescription>
            </Alert>
            
            <div>
              <Label>Motivo da Rejeição *</Label>
              <Textarea
                value={motivoRejeicao}
                onChange={(e) => setMotivoRejeicao(e.target.value)}
                placeholder="Informe o motivo da rejeição..."
                className="mt-1"
                required
              />
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowRejeitarModal(false)} disabled={processing}>
              Cancelar
            </Button>
            <Button 
              variant="destructive"
              onClick={handleRejeitar}
              disabled={processing || !motivoRejeicao.trim()}
            >
              {processing && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Confirmar Rejeição
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Encaminhar */}
      <Dialog open={showEncaminharModal} onOpenChange={setShowEncaminharModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-purple-700">
              <Send className="w-5 h-5" />
              Encaminhar para Administrador
            </DialogTitle>
            <DialogDescription>
              Encaminhe a solicitação aprovada para o administrador geral processar
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Alert className="bg-purple-50 border-purple-200">
              <Send className="w-4 h-4 text-purple-600" />
              <AlertDescription className="text-purple-800">
                A solicitação será enviada ao administrador geral para integração com a plataforma médica.
              </AlertDescription>
            </Alert>
            
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-sm text-slate-600">
                <strong>Colaborador:</strong> {selectedSolicitacao?.colaborador_nome}
              </p>
              <p className="text-sm text-slate-600">
                <strong>Empresa:</strong> {selectedSolicitacao?.empresa_nome}
              </p>
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowEncaminharModal(false)} disabled={processing}>
              Cancelar
            </Button>
            <Button 
              className="bg-purple-600 hover:bg-purple-700"
              onClick={handleEncaminhar}
              disabled={processing}
            >
              {processing && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Encaminhar ao Admin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

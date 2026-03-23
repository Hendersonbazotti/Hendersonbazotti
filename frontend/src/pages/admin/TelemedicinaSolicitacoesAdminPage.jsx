import React, { useState, useEffect } from 'react';
import { 
  Heart, Clock, CheckCircle2, Send, Eye, 
  Search, Building2, User, Calendar, Mail,
  Phone, RefreshCw, Loader2, FileText, ArrowRight,
  Settings, AlertCircle, Play, Stethoscope, ClipboardCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
  enviado_admin_geral: { 
    label: 'Pendente', 
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: Send
  },
  processando: { 
    label: 'Processando', 
    color: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    icon: RefreshCw
  },
  cadastrado_plataforma_medica: { 
    label: 'Cadastrado', 
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: Stethoscope
  },
  ativo: { 
    label: 'Ativo', 
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: CheckCircle2
  }
};

export default function TelemedicinaSolicitacoesAdminPage() {
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [contadores, setContadores] = useState({});
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState('enviado_admin_geral');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [selectedSolicitacao, setSelectedSolicitacao] = useState(null);
  const [showDetalheModal, setShowDetalheModal] = useState(false);
  const [showProcessarModal, setShowProcessarModal] = useState(false);
  const [showCadastrarPlataformaModal, setShowCadastrarPlataformaModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  
  // Form states para cadastro na plataforma
  const [codigoPlataforma, setCodigoPlataforma] = useState('');
  const [observacoesCadastro, setObservacoesCadastro] = useState('');

  useEffect(() => {
    carregarSolicitacoes();
  }, [filtroStatus]);

  const carregarSolicitacoes = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/portal-colaborador/telemedicina/admin/geral/solicitacoes`, {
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

  const handleIniciarProcessamento = async () => {
    if (!selectedSolicitacao) return;
    
    setProcessing(true);
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      await axios.post(
        `${API}/api/portal-colaborador/telemedicina/admin/geral/marcar-processando/${selectedSolicitacao.id}`,
        null,
        {
          params: { responsavel_nome: user.name || 'Admin' }
        }
      );
      
      toast.success('Solicitação marcada como em processamento!');
      setShowProcessarModal(false);
      carregarSolicitacoes();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao processar solicitação');
    } finally {
      setProcessing(false);
    }
  };

  const handleCadastrarPlataformaMedica = async () => {
    if (!selectedSolicitacao) return;
    
    setProcessing(true);
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      await axios.post(
        `${API}/api/portal-colaborador/telemedicina/admin/geral/cadastrar-plataforma-medica/${selectedSolicitacao.id}`,
        null,
        {
          params: { 
            responsavel_nome: user.name || 'Admin',
            responsavel_email: user.email,
            observacoes: observacoesCadastro || null,
            codigo_plataforma: codigoPlataforma || null
          }
        }
      );
      
      toast.success('Colaborador cadastrado na plataforma médica!');
      setShowCadastrarPlataformaModal(false);
      setCodigoPlataforma('');
      setObservacoesCadastro('');
      carregarSolicitacoes();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao cadastrar na plataforma');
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
    <div className="p-6 max-w-7xl mx-auto" data-testid="telemedicina-admin-page">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-purple-500" />
          Administração - Telemedicina
        </h1>
        <p className="text-slate-600 mt-1">
          Gerencie as solicitações aprovadas pelo RH e processe integrações
        </p>
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <Card className="bg-purple-50 border-purple-200 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFiltroStatus('enviado_admin_geral')}>
          <CardContent className="p-4 text-center">
            <Send className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <p className="text-3xl font-bold text-purple-700">{contadores.enviado_admin_geral || 0}</p>
            <p className="text-sm font-medium text-purple-600">Pendentes</p>
          </CardContent>
        </Card>
        
        <Card className="bg-cyan-50 border-cyan-200 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFiltroStatus('processando')}>
          <CardContent className="p-4 text-center">
            <RefreshCw className="w-8 h-8 text-cyan-600 mx-auto mb-2" />
            <p className="text-3xl font-bold text-cyan-700">{contadores.processando || 0}</p>
            <p className="text-sm font-medium text-cyan-600">Processando</p>
          </CardContent>
        </Card>
        
        <Card className="bg-emerald-50 border-emerald-200 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFiltroStatus('cadastrado_plataforma_medica')}>
          <CardContent className="p-4 text-center">
            <Stethoscope className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <p className="text-3xl font-bold text-emerald-700">{contadores.cadastrado_plataforma_medica || 0}</p>
            <p className="text-sm font-medium text-emerald-600">Cadastrados</p>
          </CardContent>
        </Card>
        
        <Card className="bg-green-50 border-green-200 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFiltroStatus('ativo')}>
          <CardContent className="p-4 text-center">
            <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <p className="text-3xl font-bold text-green-700">{contadores.ativo || 0}</p>
            <p className="text-sm font-medium text-green-600">Ativos</p>
          </CardContent>
        </Card>
        
        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="p-4 text-center">
            <Heart className="w-8 h-8 text-rose-500 mx-auto mb-2" />
            <p className="text-3xl font-bold text-slate-700">{contadores.total_pendentes || 0}</p>
            <p className="text-sm font-medium text-slate-600">Total Geral</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'enviado_admin_geral', label: 'Pendentes' },
                { key: 'processando', label: 'Processando' },
                { key: 'cadastrado_plataforma_medica', label: 'Cadastrados' },
                { key: 'ativo', label: 'Ativos' }
              ].map(item => (
                <Button
                  key={item.key}
                  variant={filtroStatus === item.key ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFiltroStatus(item.key)}
                  className={filtroStatus === item.key ? 'bg-purple-600' : ''}
                >
                  {item.label}
                </Button>
              ))}
            </div>
            
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Button variant="outline" onClick={carregarSolicitacoes} disabled={loading}>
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
            <span>Solicitações {STATUS_CONFIG[filtroStatus]?.label || ''}</span>
            <Badge variant="outline">{filteredSolicitacoes.length} encontradas</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-purple-500 mx-auto mb-3" />
              <p className="text-slate-500">Carregando...</p>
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
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-slate-900">{sol.colaborador_nome}</h4>
                          <p className="text-sm text-slate-500">{sol.colaborador_email}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <Building2 className="w-4 h-4" />
                          {sol.empresa_nome}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Enviado: {formatDate(sol.enviado_admin_em)}
                        </span>
                        {sol.aprovado_rh_por_nome && (
                          <span className="flex items-center gap-1 text-blue-600">
                            <CheckCircle2 className="w-4 h-4" />
                            Aprovado por: {sol.aprovado_rh_por_nome}
                          </span>
                        )}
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
                        
                        {sol.status === 'enviado_admin_geral' && (
                          <Button 
                            size="sm"
                            className="bg-cyan-600 hover:bg-cyan-700"
                            onClick={() => { setSelectedSolicitacao(sol); setShowProcessarModal(true); }}
                          >
                            <Play className="w-4 h-4 mr-1" />
                            Processar
                          </Button>
                        )}
                        
                        {sol.status === 'processando' && (
                          <Button 
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => { setSelectedSolicitacao(sol); setShowCadastrarPlataformaModal(true); }}
                          >
                            <Stethoscope className="w-4 h-4 mr-1" />
                            Cadastrar Plataforma
                          </Button>
                        )}
                        
                        {sol.status === 'cadastrado_plataforma_medica' && (
                          <Badge className="bg-emerald-100 text-emerald-800">
                            <ClipboardCheck className="w-3 h-3 mr-1" />
                            Cadastrado
                          </Badge>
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
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6 text-purple-600" />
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
                  <Label className="text-slate-500">Data Solicitação</Label>
                  <p className="font-medium">{formatDate(selectedSolicitacao.created_at)}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Aprovado RH em</Label>
                  <p className="font-medium">{formatDate(selectedSolicitacao.aprovado_rh_em)}</p>
                </div>
                <div>
                  <Label className="text-slate-500">Enviado Admin em</Label>
                  <p className="font-medium">{formatDate(selectedSolicitacao.enviado_admin_em)}</p>
                </div>
              </div>
              
              {/* Histórico */}
              {selectedSolicitacao.historico && selectedSolicitacao.historico.length > 0 && (
                <div>
                  <Label className="text-slate-500 mb-2 block">Histórico de Tramitação</Label>
                  <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-3">
                    {selectedSolicitacao.historico.map((h, idx) => (
                      <div key={idx} className="text-sm p-2 bg-slate-50 rounded flex flex-wrap items-center gap-2">
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <Badge variant="outline" className="text-xs">
                          {h.status_anterior} → {h.status_novo}
                        </Badge>
                        <span className="text-slate-500">{formatDate(h.data)}</span>
                        {h.responsavel_nome && (
                          <span className="text-slate-600">por {h.responsavel_nome}</span>
                        )}
                        {h.observacoes && (
                          <span className="text-slate-500 italic">"{h.observacoes}"</span>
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

      {/* Modal Processar */}
      <Dialog open={showProcessarModal} onOpenChange={setShowProcessarModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-cyan-700">
              <Play className="w-5 h-5" />
              Iniciar Processamento
            </DialogTitle>
            <DialogDescription>
              Marque esta solicitação como em processamento para integração com a plataforma médica
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Alert className="bg-cyan-50 border-cyan-200">
              <AlertCircle className="w-4 h-4 text-cyan-600" />
              <AlertDescription className="text-cyan-800">
                Ao iniciar o processamento, você indica que está preparando a integração do colaborador 
                com a plataforma de telemedicina. O próximo passo será o cadastro na plataforma médica.
              </AlertDescription>
            </Alert>
            
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="text-sm text-slate-600">
                <strong>Colaborador:</strong> {selectedSolicitacao?.colaborador_nome}
              </p>
              <p className="text-sm text-slate-600">
                <strong>E-mail:</strong> {selectedSolicitacao?.colaborador_email}
              </p>
              <p className="text-sm text-slate-600">
                <strong>Empresa:</strong> {selectedSolicitacao?.empresa_nome}
              </p>
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowProcessarModal(false)} disabled={processing}>
              Cancelar
            </Button>
            <Button 
              className="bg-cyan-600 hover:bg-cyan-700"
              onClick={handleIniciarProcessamento}
              disabled={processing}
            >
              {processing && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Iniciar Processamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Cadastrar na Plataforma Médica */}
      <Dialog open={showCadastrarPlataformaModal} onOpenChange={setShowCadastrarPlataformaModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-700">
              <Stethoscope className="w-5 h-5" />
              Cadastrar na Plataforma Médica
            </DialogTitle>
            <DialogDescription>
              Registre que o colaborador foi cadastrado/habilitado na plataforma de telemedicina
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Alert className="bg-emerald-50 border-emerald-200">
              <Stethoscope className="w-4 h-4 text-emerald-600" />
              <AlertDescription className="text-emerald-800">
                Este registro indica que o colaborador foi efetivamente cadastrado na plataforma médica. 
                A experiência de primeiro acesso do colaborador será habilitada em etapa posterior.
              </AlertDescription>
            </Alert>
            
            <div className="p-4 bg-slate-50 rounded-lg space-y-2">
              <p className="text-sm text-slate-600">
                <strong>Colaborador:</strong> {selectedSolicitacao?.colaborador_nome}
              </p>
              <p className="text-sm text-slate-600">
                <strong>CPF:</strong> {selectedSolicitacao?.colaborador_cpf}
              </p>
              <p className="text-sm text-slate-600">
                <strong>E-mail:</strong> {selectedSolicitacao?.colaborador_email}
              </p>
              <p className="text-sm text-slate-600">
                <strong>Empresa:</strong> {selectedSolicitacao?.empresa_nome}
              </p>
            </div>
            
            <div className="space-y-3">
              <div>
                <Label htmlFor="codigo_plataforma">Código/ID na Plataforma (opcional)</Label>
                <Input
                  id="codigo_plataforma"
                  placeholder="Ex: USR-12345 ou código gerado pela plataforma"
                  value={codigoPlataforma}
                  onChange={(e) => setCodigoPlataforma(e.target.value)}
                  className="mt-1"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Informe o identificador gerado pela plataforma médica, se houver.
                </p>
              </div>
              
              <div>
                <Label htmlFor="observacoes_cadastro">Observações (opcional)</Label>
                <Textarea
                  id="observacoes_cadastro"
                  placeholder="Observações sobre o cadastro na plataforma..."
                  value={observacoesCadastro}
                  onChange={(e) => setObservacoesCadastro(e.target.value)}
                  className="mt-1"
                  rows={3}
                />
              </div>
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => {
                setShowCadastrarPlataformaModal(false);
                setCodigoPlataforma('');
                setObservacoesCadastro('');
              }} 
              disabled={processing}
            >
              Cancelar
            </Button>
            <Button 
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleCadastrarPlataformaMedica}
              disabled={processing}
            >
              {processing && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Confirmar Cadastro
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

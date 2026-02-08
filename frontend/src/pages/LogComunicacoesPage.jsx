import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Mail, MessageSquare, Phone, Send, CheckCheck, Clock,
  Eye, Search, Filter, Calendar, User, Building2, Loader2,
  ChevronRight, FileText, Bell, Users, Download, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// Communication types
const COMM_TYPES = {
  email: { label: 'E-mail', icon: Mail, color: 'bg-blue-500/20 text-blue-400' },
  sms: { label: 'SMS', icon: Phone, color: 'bg-green-500/20 text-green-400' },
  push: { label: 'Push', icon: Bell, color: 'bg-purple-500/20 text-purple-400' },
  internal: { label: 'Interno', icon: MessageSquare, color: 'bg-amber-500/20 text-amber-400' }
};

const STATUS_TYPES = {
  sent: { label: 'Enviado', color: 'bg-blue-600' },
  delivered: { label: 'Entregue', color: 'bg-teal-600' },
  read: { label: 'Lido', color: 'bg-green-600' },
  failed: { label: 'Falhou', color: 'bg-red-600' },
  pending: { label: 'Pendente', color: 'bg-amber-600' }
};

// Demo communication log data
const DEMO_COMMUNICATIONS = [
  {
    id: 'COM-001',
    tipo: 'email',
    assunto: 'Resultados da Avaliação NR-1 - Janeiro/2026',
    destinatarios: [
      { nome: 'Todos os Colaboradores', tipo: 'grupo', quantidade: 100 }
    ],
    status: 'delivered',
    enviado_por: 'Maria Silva',
    enviado_em: '2026-02-01T09:00:00Z',
    entregue_em: '2026-02-01T09:02:00Z',
    lido_por: 78,
    total_destinatarios: 100,
    conteudo_preview: 'Prezados colaboradores, compartilhamos os resultados da avaliação...',
    categoria: 'avaliacao'
  },
  {
    id: 'COM-002',
    tipo: 'email',
    assunto: 'Convocação para Treinamento NR-1',
    destinatarios: [
      { nome: 'Setor Produção', tipo: 'setor', quantidade: 45 }
    ],
    status: 'read',
    enviado_por: 'RH',
    enviado_em: '2026-01-20T14:00:00Z',
    entregue_em: '2026-01-20T14:01:00Z',
    lido_por: 45,
    total_destinatarios: 45,
    conteudo_preview: 'Você está convocado para participar do treinamento sobre Riscos Psicossociais...',
    categoria: 'treinamento'
  },
  {
    id: 'COM-003',
    tipo: 'sms',
    assunto: 'Lembrete: Avaliação NR-1 encerra amanhã',
    destinatarios: [
      { nome: 'Colaboradores Pendentes', tipo: 'grupo', quantidade: 23 }
    ],
    status: 'delivered',
    enviado_por: 'Sistema',
    enviado_em: '2026-01-29T10:00:00Z',
    entregue_em: '2026-01-29T10:00:30Z',
    lido_por: null,
    total_destinatarios: 23,
    conteudo_preview: 'Lembrete: A avaliação NR-1 encerra amanhã. Acesse o link para responder.',
    categoria: 'lembrete'
  },
  {
    id: 'COM-004',
    tipo: 'push',
    assunto: 'Nova campanha de avaliação disponível',
    destinatarios: [
      { nome: 'Todos os Colaboradores', tipo: 'grupo', quantidade: 100 }
    ],
    status: 'sent',
    enviado_por: 'Sistema',
    enviado_em: '2026-01-15T08:00:00Z',
    entregue_em: null,
    lido_por: 65,
    total_destinatarios: 100,
    conteudo_preview: 'Uma nova avaliação NR-1 está disponível para você responder.',
    categoria: 'avaliacao'
  },
  {
    id: 'COM-005',
    tipo: 'internal',
    assunto: 'Relatório Mensal - CIPA',
    destinatarios: [
      { nome: 'Membros CIPA', tipo: 'grupo', quantidade: 8 }
    ],
    status: 'read',
    enviado_por: 'Ana Costa',
    enviado_em: '2026-02-05T16:00:00Z',
    entregue_em: '2026-02-05T16:00:00Z',
    lido_por: 8,
    total_destinatarios: 8,
    conteudo_preview: 'Segue em anexo o relatório mensal de atividades da CIPA referente a janeiro/2026.',
    categoria: 'relatorio'
  },
  {
    id: 'COM-006',
    tipo: 'email',
    assunto: 'Plano de Ação - Setor Produção',
    destinatarios: [
      { nome: 'Roberto Almeida', tipo: 'individual', quantidade: 1 },
      { nome: 'Gestores Produção', tipo: 'grupo', quantidade: 5 }
    ],
    status: 'read',
    enviado_por: 'Maria Silva',
    enviado_em: '2026-02-02T11:00:00Z',
    entregue_em: '2026-02-02T11:01:00Z',
    lido_por: 6,
    total_destinatarios: 6,
    conteudo_preview: 'Conforme discutido na reunião, segue o plano de ação para o setor de Produção...',
    categoria: 'plano_acao'
  },
  {
    id: 'COM-007',
    tipo: 'email',
    assunto: 'Erro no envio - Campanha Fevereiro',
    destinatarios: [
      { nome: 'Setor Financeiro', tipo: 'setor', quantidade: 12 }
    ],
    status: 'failed',
    enviado_por: 'Sistema',
    enviado_em: '2026-02-05T08:00:00Z',
    entregue_em: null,
    lido_por: 0,
    total_destinatarios: 12,
    conteudo_preview: 'Erro: Servidor de email indisponível. Tentativa agendada para 09:00.',
    categoria: 'avaliacao',
    erro: 'SMTP connection timeout'
  }
];

const CATEGORIAS = {
  avaliacao: 'Avaliação',
  treinamento: 'Treinamento',
  lembrete: 'Lembrete',
  relatorio: 'Relatório',
  plano_acao: 'Plano de Ação',
  outros: 'Outros'
};

export default function LogComunicacoesPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [communications, setCommunications] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedComm, setSelectedComm] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (token && tenantId) {
      loadData();
    }
  }, [token, tenantId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/api/v2/communications/${tenantId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const apiComms = response.data?.communications || [];
      if (apiComms.length > 0) {
        // Transform API data to match expected format
        const transformed = apiComms.map(c => ({
          id: c.id,
          tipo: c.type || 'email',
          assunto: c.subject || 'Sem assunto',
          destinatarios: [{ nome: 'Destinatários', quantidade: c.recipients_count || 0 }],
          status: c.status || 'sent',
          enviado_por: c.sent_by || 'Sistema',
          enviado_em: c.sent_at,
          lido_por: c.read_count || 0,
          total_destinatarios: c.recipients_count || 0,
          conteudo_preview: c.subject,
          categoria: 'outros'
        }));
        setCommunications(transformed);
      } else {
        setCommunications(DEMO_COMMUNICATIONS);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setCommunications(DEMO_COMMUNICATIONS);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredComms = () => {
    return communications.filter(c => {
      const matchesSearch = c.assunto.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           c.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === 'all' || c.tipo === filterType;
      const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
      
      return matchesSearch && matchesType && matchesStatus;
    });
  };

  const getStats = () => {
    const total = communications.length;
    const sent = communications.filter(c => c.status !== 'failed').length;
    const failed = communications.filter(c => c.status === 'failed').length;
    const totalRecipients = communications.reduce((acc, c) => acc + c.total_destinatarios, 0);
    const totalRead = communications.reduce((acc, c) => acc + (c.lido_por || 0), 0);
    const readRate = totalRecipients > 0 ? Math.round((totalRead / totalRecipients) * 100) : 0;
    
    return { total, sent, failed, totalRecipients, readRate };
  };

  const handleViewComm = (comm) => {
    setSelectedComm(comm);
    setShowDetailModal(true);
  };

  const stats = getStats();
  const filteredComms = getFilteredComms();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button 
              onClick={() => navigate('/dashboard/empresa')}
              variant="ghost"
              className="text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Send className="h-6 w-6 text-cyan-400" />
                Log de Comunicações
              </h1>
              <p className="text-slate-400 text-sm">
                Histórico de mensagens enviadas e confirmações de leitura
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={loadData} className="border-slate-600 text-white">
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
            <Button className="bg-cyan-600 hover:bg-cyan-700">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-cyan-500/20 p-2 rounded-lg">
                  <Send className="h-5 w-5 text-cyan-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Total Enviados</p>
                  <p className="text-2xl font-bold text-white">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-500/20 p-2 rounded-lg">
                  <CheckCheck className="h-5 w-5 text-green-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Entregues</p>
                  <p className="text-2xl font-bold text-green-400">{stats.sent}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-red-500/20 p-2 rounded-lg">
                  <Mail className="h-5 w-5 text-red-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Falharam</p>
                  <p className="text-2xl font-bold text-red-400">{stats.failed}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500/20 p-2 rounded-lg">
                  <Users className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Destinatários</p>
                  <p className="text-2xl font-bold text-white">{stats.totalRecipients}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-purple-500/20 p-2 rounded-lg">
                  <Eye className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Taxa de Leitura</p>
                  <p className="text-2xl font-bold text-white">{stats.readRate}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="bg-slate-800 border-slate-700 mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Buscar por assunto ou ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-slate-900 border-slate-600 text-white"
                  />
                </div>
              </div>

              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-36 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todos os Tipos</SelectItem>
                  {Object.entries(COMM_TYPES).map(([key, val]) => (
                    <SelectItem key={key} value={key}>{val.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-36 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todos Status</SelectItem>
                  {Object.entries(STATUS_TYPES).map(([key, val]) => (
                    <SelectItem key={key} value={key}>{val.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Communications List */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white text-lg">Histórico de Comunicações</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-700">
              {filteredComms.map((comm) => {
                const typeConfig = COMM_TYPES[comm.tipo];
                const statusConfig = STATUS_TYPES[comm.status];
                const TypeIcon = typeConfig.icon;
                const readPercentage = comm.total_destinatarios > 0 && comm.lido_por !== null
                  ? Math.round((comm.lido_por / comm.total_destinatarios) * 100)
                  : null;
                
                return (
                  <div
                    key={comm.id}
                    className="flex items-center gap-4 p-4 hover:bg-slate-900/50 transition-colors cursor-pointer"
                    onClick={() => handleViewComm(comm)}
                  >
                    {/* Type Icon */}
                    <div className={`p-3 rounded-lg ${typeConfig.color.split(' ')[0]}`}>
                      <TypeIcon className={`h-5 w-5 ${typeConfig.color.split(' ')[1]}`} />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-white font-medium truncate">{comm.assunto}</h3>
                        <Badge className={typeConfig.color}>{typeConfig.label}</Badge>
                      </div>
                      <div className="flex items-center gap-4 text-slate-400 text-sm">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(comm.enviado_em).toLocaleString('pt-BR')}
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {comm.enviado_por}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {comm.total_destinatarios} destinatário(s)
                        </span>
                      </div>
                    </div>

                    {/* Read Status */}
                    {readPercentage !== null && (
                      <div className="text-right min-w-[100px]">
                        <div className="flex items-center gap-2">
                          <Eye className="h-4 w-4 text-slate-400" />
                          <span className="text-white font-medium">{readPercentage}%</span>
                        </div>
                        <p className="text-slate-500 text-xs">
                          {comm.lido_por}/{comm.total_destinatarios} leram
                        </p>
                      </div>
                    )}

                    {/* Status */}
                    <Badge className={statusConfig.color}>
                      {comm.status === 'read' && <CheckCheck className="h-3 w-3 mr-1" />}
                      {statusConfig.label}
                    </Badge>

                    <ChevronRight className="h-5 w-5 text-slate-500" />
                  </div>
                );
              })}

              {filteredComms.length === 0 && (
                <div className="text-center py-12">
                  <Send className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">Nenhuma comunicação encontrada</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Detail Modal */}
        <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
            {selectedComm && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    {(() => {
                      const TypeIcon = COMM_TYPES[selectedComm.tipo].icon;
                      return (
                        <div className={`p-3 rounded-lg ${COMM_TYPES[selectedComm.tipo].color.split(' ')[0]}`}>
                          <TypeIcon className={`h-5 w-5 ${COMM_TYPES[selectedComm.tipo].color.split(' ')[1]}`} />
                        </div>
                      );
                    })()}
                    <div>
                      <DialogTitle className="text-white">{selectedComm.assunto}</DialogTitle>
                      <DialogDescription className="text-slate-400">
                        {selectedComm.id} • {CATEGORIAS[selectedComm.categoria]}
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-4 py-4">
                  {/* Status e Leitura */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-slate-900/50 p-4 rounded-lg text-center">
                      <p className="text-slate-400 text-xs mb-1">Status</p>
                      <Badge className={STATUS_TYPES[selectedComm.status].color}>
                        {STATUS_TYPES[selectedComm.status].label}
                      </Badge>
                    </div>
                    <div className="bg-slate-900/50 p-4 rounded-lg text-center">
                      <p className="text-slate-400 text-xs mb-1">Destinatários</p>
                      <p className="text-white font-bold">{selectedComm.total_destinatarios}</p>
                    </div>
                    <div className="bg-slate-900/50 p-4 rounded-lg text-center">
                      <p className="text-slate-400 text-xs mb-1">Lidos</p>
                      <p className="text-white font-bold">{selectedComm.lido_por || 0}</p>
                    </div>
                  </div>

                  {/* Destinatários */}
                  <div>
                    <h4 className="text-white font-medium mb-2">Destinatários</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedComm.destinatarios.map((dest, idx) => (
                        <Badge key={idx} variant="outline" className="border-slate-600 text-slate-300">
                          {dest.nome} ({dest.quantidade})
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Preview */}
                  <div>
                    <h4 className="text-white font-medium mb-2">Conteúdo</h4>
                    <p className="text-slate-300 bg-slate-900/50 p-4 rounded-lg">
                      {selectedComm.conteudo_preview}
                    </p>
                  </div>

                  {/* Erro (se houver) */}
                  {selectedComm.erro && (
                    <div className="bg-red-500/10 border border-red-500/30 p-4 rounded-lg">
                      <p className="text-red-400 text-sm">
                        <strong>Erro:</strong> {selectedComm.erro}
                      </p>
                    </div>
                  )}

                  {/* Timestamps */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="bg-slate-900/50 p-3 rounded-lg">
                      <p className="text-slate-400">Enviado em</p>
                      <p className="text-white">{new Date(selectedComm.enviado_em).toLocaleString('pt-BR')}</p>
                    </div>
                    {selectedComm.entregue_em && (
                      <div className="bg-slate-900/50 p-3 rounded-lg">
                        <p className="text-slate-400">Entregue em</p>
                        <p className="text-white">{new Date(selectedComm.entregue_em).toLocaleString('pt-BR')}</p>
                      </div>
                    )}
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowDetailModal(false)} className="border-slate-600 text-white">
                    Fechar
                  </Button>
                  {selectedComm.status === 'failed' && (
                    <Button className="bg-teal-600 hover:bg-teal-700">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Reenviar
                    </Button>
                  )}
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

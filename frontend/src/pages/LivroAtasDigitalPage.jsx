import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, BookOpen, FileText, Download, Search, Filter,
  Calendar, PenTool, CheckCircle2, Clock, Users, FileSignature,
  Plus, Eye, Printer, ChevronRight, Loader2, AlertTriangle,
  Hash, Building2, User, Paperclip
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// Demo data for the digital book of minutes
const DEMO_ATAS = [
  {
    id: 'ata-001',
    numero_registro: '2026/001',
    tipo: 'reuniao_cipa',
    titulo: 'Reunião Ordinária CIPA - Janeiro/2026',
    data: '2026-01-15T14:00:00Z',
    local: 'Sala de Reuniões - Matriz',
    participantes: [
      { nome: 'Maria Silva', cargo: 'Presidente CIPA', presente: true, assinou: true },
      { nome: 'João Santos', cargo: 'Vice-Presidente', presente: true, assinou: true },
      { nome: 'Ana Costa', cargo: 'Secretária', presente: true, assinou: true },
      { nome: 'Carlos Oliveira', cargo: 'Membro', presente: true, assinou: false },
      { nome: 'Pedro Lima', cargo: 'Membro', presente: false, assinou: false }
    ],
    pauta: [
      'Análise dos resultados da avaliação NR-1',
      'Plano de ação para setores de alto risco',
      'Cronograma de treinamentos do semestre'
    ],
    deliberacoes: [
      'Aprovado plano de ação para setor de Produção',
      'Definido cronograma de treinamentos até março/2026',
      'Próxima reunião agendada para 15/02/2026'
    ],
    anexos: [
      { nome: 'Relatório NR-1 Janeiro.pdf', tipo: 'pdf' },
      { nome: 'Plano de Ação 2026.xlsx', tipo: 'excel' }
    ],
    status: 'assinada',
    criado_por: 'Ana Costa',
    criado_em: '2026-01-15T16:30:00Z',
    assinada_em: '2026-01-16T10:00:00Z'
  },
  {
    id: 'ata-002',
    numero_registro: '2026/002',
    tipo: 'treinamento',
    titulo: 'Treinamento NR-1 - Riscos Psicossociais',
    data: '2026-01-22T09:00:00Z',
    local: 'Auditório Principal',
    participantes: [
      { nome: 'Dra. Fernanda Souza', cargo: 'Instrutora', presente: true, assinou: true },
      { nome: '45 colaboradores', cargo: 'Participantes', presente: true, assinou: false }
    ],
    pauta: [
      'Conceitos de riscos psicossociais',
      'Identificação de fatores de risco',
      'Canais de apoio disponíveis'
    ],
    deliberacoes: [
      'Treinamento concluído com 45 participantes',
      'Avaliação de reação média: 4.5/5',
      'Lista de presença anexada'
    ],
    anexos: [
      { nome: 'Lista de Presença.pdf', tipo: 'pdf' },
      { nome: 'Material Didático.pdf', tipo: 'pdf' }
    ],
    status: 'assinada',
    criado_por: 'RH',
    criado_em: '2026-01-22T12:00:00Z',
    assinada_em: '2026-01-22T14:00:00Z'
  },
  {
    id: 'ata-003',
    numero_registro: '2026/003',
    tipo: 'plano_acao',
    titulo: 'Revisão do Plano de Ação - Setor Produção',
    data: '2026-02-01T10:00:00Z',
    local: 'Sala de Reuniões - Produção',
    participantes: [
      { nome: 'Roberto Almeida', cargo: 'Gerente de Produção', presente: true, assinou: true },
      { nome: 'Maria Silva', cargo: 'RH', presente: true, assinou: true },
      { nome: 'Dr. Paulo Mendes', cargo: 'Médico do Trabalho', presente: true, assinou: false }
    ],
    pauta: [
      'Status das ações implementadas',
      'Resultados preliminares',
      'Ajustes necessários'
    ],
    deliberacoes: [
      '3 de 8 ações concluídas',
      'Redução de 5% no score de risco',
      'Prazo estendido para 2 ações'
    ],
    anexos: [
      { nome: 'Status Plano de Ação.pdf', tipo: 'pdf' }
    ],
    status: 'pendente_assinatura',
    criado_por: 'Maria Silva',
    criado_em: '2026-02-01T12:00:00Z',
    assinada_em: null
  },
  {
    id: 'ata-004',
    numero_registro: '2026/004',
    tipo: 'reuniao_cipa',
    titulo: 'Reunião Ordinária CIPA - Fevereiro/2026',
    data: '2026-02-05T14:00:00Z',
    local: 'Sala de Reuniões - Matriz',
    participantes: [
      { nome: 'Maria Silva', cargo: 'Presidente CIPA', presente: true, assinou: false },
      { nome: 'João Santos', cargo: 'Vice-Presidente', presente: true, assinou: false }
    ],
    pauta: [
      'Acompanhamento das ações do mês anterior',
      'Novos casos identificados',
      'Planejamento março/2026'
    ],
    deliberacoes: [],
    anexos: [],
    status: 'rascunho',
    criado_por: 'Ana Costa',
    criado_em: '2026-02-05T16:00:00Z',
    assinada_em: null
  }
];

const TIPO_ATA = {
  reuniao_cipa: { label: 'Reunião CIPA', color: 'bg-blue-500/20 text-blue-400' },
  treinamento: { label: 'Treinamento', color: 'bg-green-500/20 text-green-400' },
  plano_acao: { label: 'Plano de Ação', color: 'bg-purple-500/20 text-purple-400' },
  avaliacao: { label: 'Avaliação', color: 'bg-amber-500/20 text-amber-400' },
  outros: { label: 'Outros', color: 'bg-slate-500/20 text-slate-400' }
};

const STATUS_ATA = {
  rascunho: { label: 'Rascunho', color: 'bg-slate-600', icon: FileText },
  pendente_assinatura: { label: 'Pendente Assinatura', color: 'bg-amber-600', icon: PenTool },
  assinada: { label: 'Assinada', color: 'bg-green-600', icon: CheckCircle2 }
};

export default function LivroAtasDigitalPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [atas, setAtas] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTipo, setFilterTipo] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterAno, setFilterAno] = useState('2026');
  const [selectedAta, setSelectedAta] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [generatingPDF, setGeneratingPDF] = useState(false);

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (token) {
      loadData();
    }
  }, [token]);

  const loadData = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/api/livro-atas/${tenantId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAtas(response.data?.length > 0 ? response.data : DEMO_ATAS);
    } catch (error) {
      console.error('Error loading data:', error);
      setAtas(DEMO_ATAS);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredAtas = () => {
    return atas.filter(ata => {
      const matchesSearch = ata.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           ata.numero_registro.includes(searchTerm);
      const matchesTipo = filterTipo === 'all' || ata.tipo === filterTipo;
      const matchesStatus = filterStatus === 'all' || ata.status === filterStatus;
      const matchesAno = filterAno === 'all' || ata.numero_registro.startsWith(filterAno);
      
      return matchesSearch && matchesTipo && matchesStatus && matchesAno;
    });
  };

  const handleViewAta = (ata) => {
    setSelectedAta(ata);
    setShowDetailModal(true);
  };

  const handleGenerateBookPDF = async () => {
    setGeneratingPDF(true);
    try {
      const response = await axios.get(
        `${API}/api/livro-atas/${tenantId}/pdf`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `livro_atas_${filterAno}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Livro de Atas gerado com sucesso!');
    } catch (error) {
      toast.info('Livro de Atas será gerado em breve (Demo)');
    } finally {
      setGeneratingPDF(false);
    }
  };

  const getStats = () => {
    const filtered = getFilteredAtas();
    return {
      total: filtered.length,
      assinadas: filtered.filter(a => a.status === 'assinada').length,
      pendentes: filtered.filter(a => a.status === 'pendente_assinatura').length,
      rascunhos: filtered.filter(a => a.status === 'rascunho').length
    };
  };

  const stats = getStats();
  const filteredAtas = getFilteredAtas();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4 lg:p-8">
      <div className="max-w-6xl mx-auto">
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
                <BookOpen className="h-6 w-6 text-indigo-400" />
                Livro de Atas Digital
              </h1>
              <p className="text-slate-400 text-sm">
                Registro oficial de reuniões, treinamentos e deliberações
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => navigate('/dashboard/empresa/atas')}
              variant="outline" 
              className="border-slate-600 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nova Ata
            </Button>
            <Button 
              onClick={handleGenerateBookPDF}
              disabled={generatingPDF}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {generatingPDF ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Printer className="h-4 w-4 mr-2" />
              )}
              Imprimir Livro
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-500/20 p-2 rounded-lg">
                  <BookOpen className="h-5 w-5 text-indigo-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Total de Atas</p>
                  <p className="text-2xl font-bold text-white">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-500/20 p-2 rounded-lg">
                  <CheckCircle2 className="h-5 w-5 text-green-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Assinadas</p>
                  <p className="text-2xl font-bold text-green-400">{stats.assinadas}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-amber-500/20 p-2 rounded-lg">
                  <PenTool className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Pendentes</p>
                  <p className="text-2xl font-bold text-amber-400">{stats.pendentes}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-slate-600 p-2 rounded-lg">
                  <FileText className="h-5 w-5 text-slate-300" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Rascunhos</p>
                  <p className="text-2xl font-bold text-white">{stats.rascunhos}</p>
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
                    placeholder="Buscar por título ou número..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-slate-900 border-slate-600 text-white"
                  />
                </div>
              </div>

              <Select value={filterAno} onValueChange={setFilterAno}>
                <SelectTrigger className="w-28 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Ano" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="2026">2026</SelectItem>
                  <SelectItem value="2025">2025</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterTipo} onValueChange={setFilterTipo}>
                <SelectTrigger className="w-40 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todos os Tipos</SelectItem>
                  {Object.entries(TIPO_ATA).map(([key, val]) => (
                    <SelectItem key={key} value={key}>{val.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-44 bg-slate-900 border-slate-600 text-white">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="all">Todos os Status</SelectItem>
                  {Object.entries(STATUS_ATA).map(([key, val]) => (
                    <SelectItem key={key} value={key}>{val.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Atas List */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <Hash className="h-5 w-5 text-indigo-400" />
              Registro de Atas - {filterAno === 'all' ? 'Todos os Anos' : filterAno}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredAtas.map((ata) => {
                const tipoConfig = TIPO_ATA[ata.tipo] || TIPO_ATA.outros;
                const statusConfig = STATUS_ATA[ata.status];
                const StatusIcon = statusConfig.icon;
                
                return (
                  <div
                    key={ata.id}
                    className="flex items-center gap-4 p-4 bg-slate-900/50 rounded-lg hover:bg-slate-900 transition-colors cursor-pointer"
                    onClick={() => handleViewAta(ata)}
                  >
                    {/* Número de Registro */}
                    <div className="bg-indigo-500/20 px-3 py-2 rounded-lg text-center min-w-[80px]">
                      <p className="text-indigo-400 font-mono font-bold">{ata.numero_registro}</p>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-white font-medium truncate">{ata.titulo}</h3>
                        <Badge className={tipoConfig.color}>{tipoConfig.label}</Badge>
                      </div>
                      <div className="flex items-center gap-4 text-slate-400 text-sm">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(ata.data).toLocaleDateString('pt-BR')}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {ata.participantes.filter(p => p.presente).length} presentes
                        </span>
                        {ata.anexos.length > 0 && (
                          <span className="flex items-center gap-1">
                            <Paperclip className="h-3 w-3" />
                            {ata.anexos.length} anexo(s)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Status */}
                    <Badge className={statusConfig.color}>
                      <StatusIcon className="h-3 w-3 mr-1" />
                      {statusConfig.label}
                    </Badge>

                    <ChevronRight className="h-5 w-5 text-slate-500" />
                  </div>
                );
              })}

              {filteredAtas.length === 0 && (
                <div className="text-center py-12">
                  <BookOpen className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">Nenhuma ata encontrada</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Detail Modal */}
        <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-3xl max-h-[90vh] overflow-y-auto">
            {selectedAta && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className="bg-indigo-500/20 px-3 py-2 rounded-lg">
                      <span className="text-indigo-400 font-mono font-bold">{selectedAta.numero_registro}</span>
                    </div>
                    <div>
                      <DialogTitle className="text-white">{selectedAta.titulo}</DialogTitle>
                      <DialogDescription className="text-slate-400">
                        {new Date(selectedAta.data).toLocaleDateString('pt-BR', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-6 py-4">
                  {/* Info básica */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-900/50 p-4 rounded-lg">
                      <p className="text-slate-400 text-sm mb-1">Local</p>
                      <p className="text-white">{selectedAta.local}</p>
                    </div>
                    <div className="bg-slate-900/50 p-4 rounded-lg">
                      <p className="text-slate-400 text-sm mb-1">Tipo</p>
                      <Badge className={TIPO_ATA[selectedAta.tipo]?.color}>
                        {TIPO_ATA[selectedAta.tipo]?.label}
                      </Badge>
                    </div>
                  </div>

                  <Separator className="bg-slate-700" />

                  {/* Participantes */}
                  <div>
                    <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                      <Users className="h-4 w-4 text-indigo-400" />
                      Participantes
                    </h4>
                    <div className="space-y-2">
                      {selectedAta.participantes.map((p, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-slate-900/30 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${p.presente ? 'bg-green-500' : 'bg-red-500'}`} />
                            <span className="text-white">{p.nome}</span>
                            <span className="text-slate-400 text-sm">({p.cargo})</span>
                          </div>
                          {p.assinou && (
                            <Badge className="bg-green-500/20 text-green-400">
                              <FileSignature className="h-3 w-3 mr-1" />
                              Assinou
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator className="bg-slate-700" />

                  {/* Pauta */}
                  <div>
                    <h4 className="text-white font-medium mb-3">Pauta</h4>
                    <ol className="list-decimal list-inside space-y-2">
                      {selectedAta.pauta.map((item, idx) => (
                        <li key={idx} className="text-slate-300">{item}</li>
                      ))}
                    </ol>
                  </div>

                  {/* Deliberações */}
                  {selectedAta.deliberacoes.length > 0 && (
                    <>
                      <Separator className="bg-slate-700" />
                      <div>
                        <h4 className="text-white font-medium mb-3">Deliberações</h4>
                        <ul className="space-y-2">
                          {selectedAta.deliberacoes.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-slate-300">
                              <CheckCircle2 className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}

                  {/* Anexos */}
                  {selectedAta.anexos.length > 0 && (
                    <>
                      <Separator className="bg-slate-700" />
                      <div>
                        <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                          <Paperclip className="h-4 w-4 text-indigo-400" />
                          Anexos
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedAta.anexos.map((anexo, idx) => (
                            <Button key={idx} variant="outline" size="sm" className="border-slate-600 text-white">
                              <FileText className="h-4 w-4 mr-2" />
                              {anexo.nome}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Metadata */}
                  <div className="bg-slate-900/30 p-4 rounded-lg text-sm">
                    <div className="flex justify-between text-slate-400">
                      <span>Criado por: {selectedAta.criado_por}</span>
                      <span>Em: {new Date(selectedAta.criado_em).toLocaleString('pt-BR')}</span>
                    </div>
                    {selectedAta.assinada_em && (
                      <div className="mt-2 text-green-400">
                        Assinado em: {new Date(selectedAta.assinada_em).toLocaleString('pt-BR')}
                      </div>
                    )}
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowDetailModal(false)} className="border-slate-600 text-white">
                    Fechar
                  </Button>
                  <Button className="bg-indigo-600 hover:bg-indigo-700">
                    <Download className="h-4 w-4 mr-2" />
                    Baixar PDF
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

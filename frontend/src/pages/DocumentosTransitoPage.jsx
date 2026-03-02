import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import {
  FileText, Search, Filter, Clock, CheckCircle, Send, Archive,
  ArrowLeft, Plus, Eye, Signature, ChevronDown, AlertTriangle,
  FileSignature, Upload, Calendar, User, Building, Loader2, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';

const API = process.env.REACT_APP_BACKEND_URL;

const STATUS_CONFIG = {
  rascunho: { label: 'Rascunho', color: 'bg-slate-600', icon: FileText },
  pendente: { label: 'Pendente', color: 'bg-amber-600', icon: Clock },
  enviado: { label: 'Enviado', color: 'bg-blue-600', icon: Send },
  assinado: { label: 'Assinado', color: 'bg-green-600', icon: CheckCircle },
  arquivado: { label: 'Arquivado', color: 'bg-purple-600', icon: Archive },
};

export default function DocumentosTransitoPage() {
  const [documentos, setDocumentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [search, setSearch] = useState('');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [showViewer, setShowViewer] = useState(false);
  const [showAssinaturaModal, setShowAssinaturaModal] = useState(false);
  const [assinaturaData, setAssinaturaData] = useState({
    destinatario_id: '',
    nome_assinante: '',
    email_assinante: '',
    aceite_termos: false
  });
  const [campanhas, setCampanhas] = useState([]);
  const [showGerarModal, setShowGerarModal] = useState(false);
  const [campanhaParaGerar, setCampanhaParaGerar] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('');

  useEffect(() => {
    fetchDocumentos();
    fetchCampanhas();
  }, [filtroStatus]);

  const fetchDocumentos = async () => {
    try {
      setLoading(true);
      const params = filtroStatus !== 'todos' ? `?status=${filtroStatus}` : '';
      const res = await axios.get(`${API}/api/documentos-transito${params}`);
      setDocumentos(res.data.documentos || []);
    } catch (err) {
      console.error('Erro ao carregar documentos:', err);
      toast.error('Erro ao carregar documentos');
    } finally {
      setLoading(false);
    }
  };

  const fetchCampanhas = async () => {
    try {
      const res = await axios.get(`${API}/api/nr1/campaigns`);
      setCampanhas(res.data.campaigns || res.data || []);
    } catch (err) {
      console.error('Erro ao carregar campanhas:', err);
    }
  };

  const enviarParaAssinatura = async (docId) => {
    try {
      await axios.post(`${API}/api/documentos-transito/${docId}/enviar`);
      toast.success('Documento enviado para assinatura');
      fetchDocumentos();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Erro ao enviar documento');
    }
  };

  const assinarDocumento = async () => {
    if (!assinaturaData.aceite_termos) {
      toast.error('Você precisa aceitar os termos para assinar');
      return;
    }
    
    try {
      await axios.post(`${API}/api/documentos-transito/${selectedDoc.id}/assinar`, assinaturaData);
      toast.success('Assinatura registrada com sucesso');
      setShowAssinaturaModal(false);
      setAssinaturaData({ destinatario_id: '', nome_assinante: '', email_assinante: '', aceite_termos: false });
      fetchDocumentos();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Erro ao assinar documento');
    }
  };

  const arquivarDocumento = async (docId) => {
    try {
      await axios.post(`${API}/api/documentos-transito/${docId}/arquivar`);
      toast.success('Documento arquivado com sucesso');
      fetchDocumentos();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Erro ao arquivar documento');
    }
  };

  const gerarDocumento = async () => {
    if (!campanhaParaGerar || !tipoDocumento) {
      toast.error('Selecione a campanha e o tipo de documento');
      return;
    }
    
    try {
      const endpoint = tipoDocumento === 'ata_abertura' 
        ? `/api/documentos-transito/gerar/ata-abertura/${campanhaParaGerar}`
        : tipoDocumento === 'relatorio_risco'
        ? `/api/documentos-transito/gerar/relatorio-risco/${campanhaParaGerar}`
        : `/api/documentos-transito/gerar/plano-acao/${campanhaParaGerar}`;
      
      await axios.post(`${API}${endpoint}`);
      toast.success('Documento gerado com sucesso');
      setShowGerarModal(false);
      setCampanhaParaGerar('');
      setTipoDocumento('');
      fetchDocumentos();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Erro ao gerar documento');
    }
  };

  const openViewer = (doc) => {
    setSelectedDoc(doc);
    setShowViewer(true);
  };

  const openAssinaturaModal = (doc, destinatario) => {
    setSelectedDoc(doc);
    setAssinaturaData({
      ...assinaturaData,
      destinatario_id: destinatario.id,
      nome_assinante: destinatario.nome
    });
    setShowAssinaturaModal(true);
  };

  const documentosFiltrados = documentos.filter(doc => {
    if (search) {
      const termo = search.toLowerCase();
      return doc.titulo?.toLowerCase().includes(termo) ||
             doc.descricao?.toLowerCase().includes(termo);
    }
    return true;
  });

  const StatusBadge = ({ status }) => {
    const config = STATUS_CONFIG[status] || STATUS_CONFIG.pendente;
    const Icon = config.icon;
    return (
      <Badge className={`${config.color} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="documentos-transito-page">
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
              <p className="text-slate-400 text-sm">Hub de documentos pendentes de assinatura e arquivamento</p>
            </div>
          </div>
          <Button onClick={() => setShowGerarModal(true)} className="bg-teal-600 hover:bg-teal-700">
            <Plus className="h-4 w-4 mr-2" />
            Gerar Documento
          </Button>
        </div>
      </header>

      {/* Filtros */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar documentos..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700"
            />
          </div>
          <Select value={filtroStatus} onValueChange={setFiltroStatus}>
            <SelectTrigger className="w-[180px] bg-slate-800 border-slate-700">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filtrar status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os Status</SelectItem>
              <SelectItem value="rascunho">Rascunho</SelectItem>
              <SelectItem value="pendente">Pendente</SelectItem>
              <SelectItem value="enviado">Enviado</SelectItem>
              <SelectItem value="assinado">Assinado</SelectItem>
              <SelectItem value="arquivado">Arquivado</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-6 pb-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {Object.entries(STATUS_CONFIG).map(([key, config]) => {
            const count = documentos.filter(d => d.status_geral === key).length;
            const Icon = config.icon;
            return (
              <Card 
                key={key} 
                className={`bg-slate-800/50 border-slate-700 cursor-pointer hover:border-slate-600 ${filtroStatus === key ? 'ring-2 ring-teal-500' : ''}`}
                onClick={() => setFiltroStatus(filtroStatus === key ? 'todos' : key)}
              >
                <CardContent className="p-3 flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${config.color}`}>
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-white">{count}</p>
                    <p className="text-xs text-slate-400">{config.label}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Lista de Documentos */}
      <main className="max-w-7xl mx-auto px-6 pb-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
          </div>
        ) : documentosFiltrados.length === 0 ? (
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400">Nenhum documento encontrado</p>
              <Button onClick={() => setShowGerarModal(true)} className="mt-4 bg-teal-600">
                Gerar Primeiro Documento
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {documentosFiltrados.map((doc) => (
              <Card key={doc.id} className="bg-slate-800 border-slate-700 hover:border-slate-600 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <StatusBadge status={doc.status_geral} />
                        <Badge variant="outline" className="border-slate-600 text-slate-400">
                          {doc.origem_tipo}
                        </Badge>
                        {doc.trilha_ordem && (
                          <Badge variant="outline" className="border-teal-600 text-teal-400">
                            Trilha #{doc.trilha_ordem}
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-medium text-white truncate">{doc.titulo}</h3>
                      <p className="text-sm text-slate-400 truncate">{doc.descricao}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(doc.criado_em).toLocaleDateString('pt-BR')}
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {doc.destinatarios?.length || 0} destinatário(s)
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openViewer(doc)}
                        className="text-slate-400 hover:text-white"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      
                      {doc.status_geral === 'pendente' && (
                        <Button
                          size="sm"
                          onClick={() => enviarParaAssinatura(doc.id)}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Send className="h-4 w-4 mr-1" />
                          Enviar
                        </Button>
                      )}
                      
                      {doc.status_geral === 'enviado' && doc.destinatarios?.some(d => d.status !== 'assinado') && (
                        <Button
                          size="sm"
                          onClick={() => {
                            const destPendente = doc.destinatarios.find(d => d.status !== 'assinado');
                            if (destPendente) openAssinaturaModal(doc, destPendente);
                          }}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Signature className="h-4 w-4 mr-1" />
                          Assinar
                        </Button>
                      )}
                      
                      {doc.status_geral === 'assinado' && (
                        <Button
                          size="sm"
                          onClick={() => arquivarDocumento(doc.id)}
                          className="bg-purple-600 hover:bg-purple-700"
                        >
                          <Archive className="h-4 w-4 mr-1" />
                          Arquivar
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Modal Visualizar Documento */}
      <Dialog open={showViewer} onOpenChange={setShowViewer}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-teal-400" />
              {selectedDoc?.titulo}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedDoc?.descricao}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <StatusBadge status={selectedDoc?.status_geral} />
              <Badge variant="outline" className="border-slate-600">
                {selectedDoc?.codigo_template || selectedDoc?.origem_tipo}
              </Badge>
            </div>
            
            {/* Conteúdo do documento */}
            <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
              <pre className="whitespace-pre-wrap text-sm text-slate-300 font-mono">
                {selectedDoc?.documento_texto}
              </pre>
            </div>
            
            {/* Destinatários */}
            {selectedDoc?.destinatarios?.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-white mb-2">Destinatários</h4>
                <div className="space-y-2">
                  {selectedDoc.destinatarios.map((dest, i) => (
                    <div key={i} className="flex items-center justify-between bg-slate-900/50 p-2 rounded">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-slate-400" />
                        <span className="text-sm text-slate-300">{dest.nome}</span>
                        {dest.cargo && <span className="text-xs text-slate-500">({dest.cargo})</span>}
                      </div>
                      <Badge className={
                        dest.status === 'assinado' ? 'bg-green-600' :
                        dest.status === 'enviado' ? 'bg-blue-600' : 'bg-slate-600'
                      }>
                        {dest.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Histórico */}
            {selectedDoc?.historico?.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-white mb-2">Histórico</h4>
                <div className="space-y-1">
                  {selectedDoc.historico.map((h, i) => (
                    <div key={i} className="text-xs text-slate-400 flex items-center gap-2">
                      <span className="text-slate-500">{new Date(h.data).toLocaleString('pt-BR')}</span>
                      <span>-</span>
                      <span>{h.detalhes}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Assinatura */}
      <Dialog open={showAssinaturaModal} onOpenChange={setShowAssinaturaModal}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Signature className="h-5 w-5 text-green-400" />
              Assinar Documento
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Você está assinando: {selectedDoc?.titulo}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">Nome do Assinante</label>
              <Input
                value={assinaturaData.nome_assinante}
                onChange={(e) => setAssinaturaData({...assinaturaData, nome_assinante: e.target.value})}
                className="bg-slate-900 border-slate-700"
                placeholder="Seu nome completo"
              />
            </div>
            
            <div>
              <label className="text-sm text-slate-400">Email (opcional)</label>
              <Input
                value={assinaturaData.email_assinante}
                onChange={(e) => setAssinaturaData({...assinaturaData, email_assinante: e.target.value})}
                className="bg-slate-900 border-slate-700"
                placeholder="seu@email.com"
              />
            </div>
            
            <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-lg">
              <p className="text-sm text-amber-400 mb-3">
                Ao assinar, você declara que leu e concorda com o conteúdo do documento acima.
                Esta ação não pode ser desfeita.
              </p>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="aceite"
                  checked={assinaturaData.aceite_termos}
                  onCheckedChange={(checked) => setAssinaturaData({...assinaturaData, aceite_termos: checked})}
                />
                <label htmlFor="aceite" className="text-sm text-white cursor-pointer">
                  Li e concordo com o conteúdo do documento
                </label>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowAssinaturaModal(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={assinarDocumento}
              disabled={!assinaturaData.aceite_termos || !assinaturaData.nome_assinante}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Confirmar Assinatura
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Gerar Documento */}
      <Dialog open={showGerarModal} onOpenChange={setShowGerarModal}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Plus className="h-5 w-5 text-teal-400" />
              Gerar Novo Documento
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Selecione a campanha e o tipo de documento a ser gerado
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">Campanha</label>
              <Select value={campanhaParaGerar} onValueChange={setCampanhaParaGerar}>
                <SelectTrigger className="bg-slate-900 border-slate-700">
                  <SelectValue placeholder="Selecione a campanha" />
                </SelectTrigger>
                <SelectContent>
                  {campanhas.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name || c.titulo || `Campanha ${c.id.slice(0,8)}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm text-slate-400">Tipo de Documento</label>
              <Select value={tipoDocumento} onValueChange={setTipoDocumento}>
                <SelectTrigger className="bg-slate-900 border-slate-700">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ata_abertura">Ata de Abertura</SelectItem>
                  <SelectItem value="relatorio_risco">Relatório de Risco</SelectItem>
                  <SelectItem value="plano_acao">Plano de Ação</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowGerarModal(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={gerarDocumento}
              disabled={!campanhaParaGerar || !tipoDocumento}
              className="bg-teal-600 hover:bg-teal-700"
            >
              <FileText className="h-4 w-4 mr-2" />
              Gerar Documento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

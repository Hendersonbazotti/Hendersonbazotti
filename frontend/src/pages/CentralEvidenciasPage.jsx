import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { 
  FileText, FolderOpen, Upload, Download, Search, Filter, Plus, Eye, 
  Send, Archive, CheckCircle, Clock, AlertTriangle, Calendar, Users,
  FileCheck, Printer, MoreVertical, Smartphone, Copy, ExternalLink,
  X, Loader2, ChevronDown, Hash, Shield, BarChart3, RefreshCw, Mail,
  Phone, RotateCcw, PenTool, ChevronRight, Building, Shuffle, UserCheck,
  AlertCircle, Percent
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import EmpresaSidebar from '@/components/EmpresaSidebar';

const API = process.env.REACT_APP_BACKEND_URL;

const DOCUMENT_TYPES = [
  { value: "ata", label: "Ata de Reunião", icon: FileText },
  { value: "plano_acao", label: "Plano de Ação", icon: FileCheck },
  { value: "relatorio", label: "Relatório", icon: BarChart3 },
  { value: "dossie", label: "Dossiê", icon: FolderOpen },
  { value: "politica", label: "Política/Comunicado", icon: Shield },
  { value: "lista_presenca", label: "Lista de Presença", icon: Users },
  { value: "evidencia_campanha", label: "Evidência de Campanha", icon: FileCheck },
  { value: "treinamento", label: "Treinamento", icon: Users },
  { value: "outro", label: "Outro", icon: FileText }
];

const STATUS_CONFIG = {
  draft: { label: "Rascunho", color: "bg-slate-100 text-slate-700", icon: FileText },
  sent_for_signature: { label: "Aguardando Assinatura", color: "bg-amber-100 text-amber-700", icon: Clock },
  partially_signed: { label: "Parcialmente Assinado", color: "bg-blue-100 text-blue-700", icon: AlertTriangle },
  signed: { label: "Assinado", color: "bg-green-100 text-green-700", icon: CheckCircle },
  archived: { label: "Arquivado", color: "bg-gray-100 text-gray-500", icon: Archive }
};

function CentralEvidenciasPage() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [documentos, setDocumentos] = useState([]);
  const [stats, setStats] = useState({});
  const [filtros, setFiltros] = useState({
    type: '',
    status: '',
    search: '',
    period: ''
  });
  
  // Modais
  const [showNovoDocModal, setShowNovoDocModal] = useState(false);
  const [showDetalheModal, setShowDetalheModal] = useState(false);
  const [showAssinaturaModal, setShowAssinaturaModal] = useState(false);
  const [showSimuladorModal, setShowSimuladorModal] = useState(false);
  const [showAcompanhamentoModal, setShowAcompanhamentoModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [docDetalhes, setDocDetalhes] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  
  // Simulador de Assinatura (Celular/Email)
  const [simuladorTipo, setSimuladorTipo] = useState('celular'); // celular ou email
  const [simuladorFila, setSimuladorFila] = useState([]); // Fila de assinaturas pendentes
  const [simuladorAtual, setSimuladorAtual] = useState(0); // Índice atual na fila
  const [simuladorAssinando, setSimuladorAssinando] = useState(false);
  const [simuladorAceite, setSimuladorAceite] = useState(false);
  const canvasRef = useRef(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  
  // Seleção por Setor
  const [setores, setSetores] = useState([]);
  const [setorSelecionado, setSetorSelecionado] = useState(null);
  const [funcionariosPorSetor, setFuncionariosPorSetor] = useState([]);
  const [modoSelecao, setModoSelecao] = useState('manual'); // manual ou aleatorio
  const [percentualAmostra, setPercentualAmostra] = useState(10);
  
  // Formulário novo documento
  const [novoDoc, setNovoDoc] = useState({
    type: 'ata',
    title: '',
    description: '',
    content: '',
    tags: []
  });
  
  // Assinaturas
  const [signatarios, setSignatarios] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [linksGerados, setLinksGerados] = useState([]);
  const [enviando, setEnviando] = useState(false);

  const empresaId = user?.empresa_id || user?.tenant_id;

  useEffect(() => {
    if (empresaId) {
      carregarDocumentos();
      carregarEstatisticas();
      carregarSetores();
    }
  }, [empresaId, filtros]);

  const carregarDocumentos = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      let url = `${API}/api/evidencias-nr1/documentos/${empresaId}?`;
      if (filtros.type) url += `type=${filtros.type}&`;
      if (filtros.status) url += `status=${filtros.status}&`;
      if (filtros.search) url += `search=${filtros.search}&`;
      if (filtros.period) url += `period=${filtros.period}&`;
      
      const response = await axios.get(url, { headers });
      setDocumentos(response.data.documentos || []);
      setStats(response.data.stats || {});
    } catch (error) {
      console.error('Erro ao carregar documentos:', error);
      // Não mostrar erro se for 500 inicial
    } finally {
      setLoading(false);
    }
  };

  const carregarEstatisticas = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(
        `${API}/api/evidencias-nr1/estatisticas/${empresaId}`,
        { headers }
      );
      setStats(response.data);
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  const criarDocumento = async () => {
    if (!novoDoc.title.trim()) {
      toast.error('Título é obrigatório');
      return;
    }
    
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.post(
        `${API}/api/evidencias-nr1/documentos/${empresaId}`,
        novoDoc,
        { headers }
      );
      
      toast.success('Documento criado com sucesso!');
      setShowNovoDocModal(false);
      setNovoDoc({ type: 'ata', title: '', description: '', content: '', tags: [] });
      carregarDocumentos();
    } catch (error) {
      console.error('Erro ao criar documento:', error);
      toast.error('Erro ao criar documento');
    }
  };

  const abrirDetalhes = async (doc) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(
        `${API}/api/evidencias-nr1/documentos/${empresaId}/${doc.id}`,
        { headers }
      );
      setDocDetalhes(response.data);
      setSelectedDoc(doc);
      setShowDetalheModal(true);
    } catch (error) {
      console.error('Erro ao carregar detalhes:', error);
      toast.error('Erro ao carregar detalhes');
    }
  };

  const abrirAssinatura = async (doc) => {
    setSelectedDoc(doc);
    setLinksGerados([]);
    setSignatarios([]);
    
    // Carregar funcionários
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(
        `${API}/api/empresa/${empresaId}/colaboradores`,
        { headers }
      ).catch(() => ({ data: [] }));
      
      // Mapear campos para formato esperado
      const funcs = (response.data || []).map(f => ({
        id: f.id,
        name: f.nome || f.name,
        email: f.email,
        telefone: f.telefone,
        celular: f.celular || f.telefone,
        setor_id: f.setor_id
      }));
      
      setFuncionarios(funcs.slice(0, 50));
    } catch (error) {
      console.error('Erro ao carregar funcionários:', error);
    }
    
    setShowAssinaturaModal(true);
  };

  const adicionarSignatario = (func) => {
    if (signatarios.find(s => s.id === func.id)) {
      toast.error('Funcionário já adicionado');
      return;
    }
    setSignatarios([...signatarios, {
      id: func.id,
      name: func.name,
      email: func.email,
      phone: func.celular || func.telefone || '',
      role: 'colaborador'
    }]);
  };

  const removerSignatario = (id) => {
    setSignatarios(signatarios.filter(s => s.id !== id));
  };

  const abrirVisualizacao = (doc) => {
    setPreviewDoc(doc);
    setShowPreviewModal(true);
  };

  const enviarParaAssinatura = async () => {
    if (signatarios.length === 0) {
      toast.error('Adicione pelo menos um signatário');
      return;
    }
    
    setEnviando(true);
    
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.post(
        `${API}/api/evidencias-nr1/assinaturas/solicitar`,
        {
          document_id: selectedDoc.id,
          signers: signatarios.map(s => ({
            name: s.name,
            email: s.email,
            phone: s.phone,
            role: s.role,
            user_id: s.id
          })),
          expires_days: 7,
          send_sms: false
        },
        { headers }
      );
      
      setLinksGerados(response.data.links || []);
      toast.success(`${response.data.total_enviados} link(s) de assinatura gerados!`);
      carregarDocumentos();
    } catch (error) {
      console.error('Erro ao enviar para assinatura:', error);
      toast.error('Erro ao enviar para assinatura');
    } finally {
      setEnviando(false);
    }
  };

  const copiarLink = (link) => {
    const fullLink = `${window.location.origin}${link.link}`;
    navigator.clipboard.writeText(fullLink);
    toast.success('Link copiado!');
  };

  const abrirWhatsApp = (link) => {
    const phone = link.signer_phone?.replace(/\D/g, '');
    if (!phone) {
      toast.error('Telefone não cadastrado');
      return;
    }
    const fullLink = `${window.location.origin}${link.link}`;
    const msg = encodeURIComponent(link.mensagem_whatsapp?.replace('{BASE_URL}', window.location.origin) || `Assine o documento: ${fullLink}`);
    window.open(`https://wa.me/55${phone}?text=${msg}`, '_blank');
  };

  // ============ SIMULADOR DE ASSINATURA ============
  
  const carregarSetores = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(
        `${API}/api/nr1/company/${empresaId}/departments`,
        { headers }
      );
      setSetores(response.data || []);
    } catch (error) {
      console.error('Erro ao carregar setores:', error);
    }
  };

  const carregarFuncionariosPorSetor = async (setorId) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      // Buscar todos os funcionários e filtrar por setor
      const response = await axios.get(
        `${API}/api/empresa/${empresaId}/colaboradores`,
        { headers }
      );
      const todos = (response.data || []).map(f => ({
        id: f.id,
        name: f.nome || f.name,
        email: f.email,
        telefone: f.telefone,
        celular: f.celular || f.telefone,
        setor_id: f.setor_id
      }));
      const doSetor = setorId === 'todos' 
        ? todos 
        : todos.filter(f => f.setor_id === setorId);
      setFuncionariosPorSetor(doSetor);
      return doSetor;
    } catch (error) {
      console.error('Erro ao carregar funcionários:', error);
      return [];
    }
  };

  const selecionarAleatorio = (funcionarios, percentual) => {
    const quantidade = Math.max(1, Math.ceil(funcionarios.length * (percentual / 100)));
    // Priorizar quem tem telefone com WhatsApp (telefone cadastrado)
    const comTelefone = funcionarios.filter(f => f.telefone);
    const semTelefone = funcionarios.filter(f => !f.telefone);
    
    // Embaralhar
    const shuffled = [...comTelefone].sort(() => Math.random() - 0.5);
    const selecionados = shuffled.slice(0, quantidade);
    
    // Se não tem suficiente com telefone, completar com sem telefone
    if (selecionados.length < quantidade) {
      const faltam = quantidade - selecionados.length;
      const shuffledSem = [...semTelefone].sort(() => Math.random() - 0.5);
      selecionados.push(...shuffledSem.slice(0, faltam));
    }
    
    return selecionados;
  };

  const iniciarSimulador = (tipo) => {
    if (linksGerados.length === 0) {
      toast.error('Gere os links primeiro');
      return;
    }
    
    setSimuladorTipo(tipo);
    setSimuladorFila(linksGerados.map(l => ({ ...l, assinado: false })));
    setSimuladorAtual(0);
    setSimuladorAceite(false);
    setHasSignature(false);
    setShowSimuladorModal(true);
    
    // Configurar canvas após o modal abrir
    setTimeout(() => {
      if (tipo === 'celular') setupCanvas();
    }, 300);
  };

  const setupCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    canvas.width = 280;
    canvas.height = 150;
    
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, canvas.height - 20);
    ctx.lineTo(canvas.width - 10, canvas.height - 20);
    ctx.stroke();
    
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
  };

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    if (e.touches) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      };
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const startDrawing = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasSignature(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const limparAssinatura = () => {
    setHasSignature(false);
    setupCanvas();
  };

  const assinarSimulador = async () => {
    if (!simuladorAceite) {
      toast.error('Aceite os termos');
      return;
    }
    if (simuladorTipo === 'celular' && !hasSignature) {
      toast.error('Desenhe sua assinatura');
      return;
    }
    
    setSimuladorAssinando(true);
    
    try {
      const atual = simuladorFila[simuladorAtual];
      
      // Fazer a assinatura real via API
      const canvas = canvasRef.current;
      const signatureBase64 = simuladorTipo === 'celular' && canvas 
        ? canvas.toDataURL('image/png') 
        : null;
      
      await axios.post(
        `${API}/api/evidencias-nr1/assinaturas/assinar/${atual.token}`,
        {
          signature_base64: signatureBase64,
          typed_name: atual.signer_name,
          method: simuladorTipo === 'celular' ? 'draw' : 'typed',
          consent_lgpd: true
        }
      );
      
      // Marcar como assinado na fila
      const novaFila = [...simuladorFila];
      novaFila[simuladorAtual].assinado = true;
      setSimuladorFila(novaFila);
      
      toast.success(`${atual.signer_name} assinou!`);
      
      // Ir para o próximo
      if (simuladorAtual < simuladorFila.length - 1) {
        setSimuladorAtual(simuladorAtual + 1);
        setSimuladorAceite(false);
        setHasSignature(false);
        setTimeout(() => {
          if (simuladorTipo === 'celular') setupCanvas();
        }, 100);
      } else {
        toast.success('Todas as assinaturas foram coletadas!');
        setShowSimuladorModal(false);
        carregarDocumentos();
        if (showDetalheModal && selectedDoc) {
          abrirDetalhes(selectedDoc);
        }
      }
    } catch (error) {
      console.error('Erro ao assinar:', error);
      toast.error(error.response?.data?.detail || 'Erro ao assinar');
    } finally {
      setSimuladorAssinando(false);
    }
  };

  const abrirAcompanhamento = async (doc) => {
    await abrirDetalhes(doc);
    setShowAcompanhamentoModal(true);
  };

  const reenviarNotificacao = (assinatura) => {
    toast.info(`Reenviar para ${assinatura.signer_name} - Funcionalidade em desenvolvimento`);
    // TODO: Implementar reenvio via API quando Zenvia estiver configurado
  };

  const exportarZip = async () => {
    const period = filtros.period || new Date().toISOString().slice(0, 7);
    
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(
        `${API}/api/evidencias-nr1/exportar/${empresaId}?period=${period}`,
        { headers, responseType: 'blob' }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `evidencias_nr1_${period}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Exportação concluída!');
    } catch (error) {
      console.error('Erro ao exportar:', error);
      toast.error('Erro ao exportar. Verifique se há documentos no período.');
    }
  };

  const arquivarDocumento = async (docId) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      await axios.delete(
        `${API}/api/evidencias-nr1/documentos/${empresaId}/${docId}`,
        { headers }
      );
      toast.success('Documento arquivado');
      carregarDocumentos();
    } catch (error) {
      console.error('Erro ao arquivar:', error);
      toast.error('Erro ao arquivar documento');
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

  const getTypeBadge = (type) => {
    const typeConfig = DOCUMENT_TYPES.find(t => t.value === type);
    return (
      <Badge variant="outline" className="text-xs">
        {typeConfig?.label || type}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50" data-testid="central-evidencias-page">
      <EmpresaSidebar />
      
      <div className="pl-64">
        <div className="p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <FolderOpen className="h-7 w-7 text-teal-600" />
                Central de Evidências NR-1
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                Gerencie toda documentação de compliance: atas, planos, políticas, assinaturas
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" onClick={exportarZip} data-testid="btn-exportar-zip">
                <Download className="h-4 w-4 mr-2" />
                Exportar ZIP
              </Button>
              <Button 
                className="bg-teal-600 hover:bg-teal-700"
                onClick={() => setShowNovoDocModal(true)}
                data-testid="btn-novo-documento"
              >
                <Plus className="h-4 w-4 mr-2" />
                Novo Documento
              </Button>
            </div>
          </div>

          {/* Cards de Estatísticas */}
          <div className="grid grid-cols-5 gap-4 mb-6">
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Total</p>
                    <p className="text-2xl font-bold">{stats.total || 0}</p>
                  </div>
                  <FolderOpen className="h-8 w-8 text-slate-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Rascunhos</p>
                    <p className="text-2xl font-bold">{stats.por_status?.draft || 0}</p>
                  </div>
                  <FileText className="h-8 w-8 text-slate-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Aguardando</p>
                    <p className="text-2xl font-bold text-amber-600">
                      {(stats.por_status?.sent_for_signature || 0) + (stats.por_status?.partially_signed || 0)}
                    </p>
                  </div>
                  <Clock className="h-8 w-8 text-amber-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Assinados</p>
                    <p className="text-2xl font-bold text-green-600">{stats.por_status?.signed || 0}</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Assinaturas Pend.</p>
                    <p className="text-2xl font-bold text-red-600">{stats.assinaturas_pendentes || 0}</p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-red-300" />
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
                      placeholder="Buscar por título, descrição ou tag..."
                      value={filtros.search}
                      onChange={(e) => setFiltros({...filtros, search: e.target.value})}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={filtros.type || "all"} onValueChange={(v) => setFiltros({...filtros, type: v === "all" ? "" : v})}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Tipo de documento" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os tipos</SelectItem>
                    {DOCUMENT_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filtros.status || "all"} onValueChange={(v) => setFiltros({...filtros, status: v === "all" ? "" : v})}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os status</SelectItem>
                    <SelectItem value="draft">Rascunho</SelectItem>
                    <SelectItem value="sent_for_signature">Aguardando</SelectItem>
                    <SelectItem value="signed">Assinado</SelectItem>
                    <SelectItem value="archived">Arquivado</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="month"
                  value={filtros.period}
                  onChange={(e) => setFiltros({...filtros, period: e.target.value})}
                  className="w-40"
                />
                <Button variant="outline" size="icon" onClick={carregarDocumentos}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Tabela de Documentos */}
          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
                </div>
              ) : documentos.length === 0 ? (
                <div className="text-center py-12">
                  <FolderOpen className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500">Nenhum documento encontrado</p>
                  <Button 
                    variant="outline" 
                    className="mt-4"
                    onClick={() => setShowNovoDocModal(true)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Criar primeiro documento
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Documento</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assinaturas</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documentos.map((doc) => (
                      <TableRow key={doc.id} className="hover:bg-slate-50">
                        <TableCell>
                          <div>
                            <p className="font-medium">{doc.title}</p>
                            {doc.description && (
                              <p className="text-sm text-slate-500 truncate max-w-xs">{doc.description}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{getTypeBadge(doc.type)}</TableCell>
                        <TableCell>{getStatusBadge(doc.status)}</TableCell>
                        <TableCell>
                          {doc.required_signatures > 0 ? (
                            <span className={doc.completed_signatures >= doc.required_signatures ? 'text-green-600' : 'text-amber-600'}>
                              {doc.completed_signatures || 0}/{doc.required_signatures}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-slate-500">
                            {new Date(doc.created_at).toLocaleDateString('pt-BR')}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => abrirVisualizacao(doc)}
                              title="Visualizar documento"
                              data-testid={`view-doc-${doc.id}`}
                            >
                              <Eye className="h-4 w-4 text-teal-600" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => abrirVisualizacao(doc)}>
                                  <Eye className="h-4 w-4 mr-2" />
                                  Visualizar
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => abrirDetalhes(doc)}>
                                  <FileText className="h-4 w-4 mr-2" />
                                  Ver Detalhes
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => abrirAssinatura(doc)}>
                                  <Send className="h-4 w-4 mr-2" />
                                  Enviar para Assinatura
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => abrirAcompanhamento(doc)}>
                                  <UserCheck className="h-4 w-4 mr-2" />
                                  Ver Assinaturas
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => arquivarDocumento(doc.id)}>
                                  <Archive className="h-4 w-4 mr-2" />
                                  Arquivar
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal Novo Documento */}
      <Dialog open={showNovoDocModal} onOpenChange={setShowNovoDocModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-teal-600" />
              Novo Documento
            </DialogTitle>
            <DialogDescription>
              Crie um novo documento para a Central de Evidências
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label>Tipo de Documento *</Label>
              <Select value={novoDoc.type} onValueChange={(v) => setNovoDoc({...novoDoc, type: v})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOCUMENT_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Título *</Label>
              <Input
                value={novoDoc.title}
                onChange={(e) => setNovoDoc({...novoDoc, title: e.target.value})}
                placeholder="Ex: Ata de Reunião - Janeiro 2026"
              />
            </div>
            
            <div>
              <Label>Descrição</Label>
              <Input
                value={novoDoc.description}
                onChange={(e) => setNovoDoc({...novoDoc, description: e.target.value})}
                placeholder="Breve descrição do documento"
              />
            </div>
            
            <div>
              <Label>Conteúdo</Label>
              <Textarea
                value={novoDoc.content}
                onChange={(e) => setNovoDoc({...novoDoc, content: e.target.value})}
                placeholder="Digite o conteúdo do documento aqui..."
                rows={8}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNovoDocModal(false)}>
              Cancelar
            </Button>
            <Button onClick={criarDocumento} className="bg-teal-600 hover:bg-teal-700">
              <Plus className="h-4 w-4 mr-2" />
              Criar Documento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Detalhes */}
      <Dialog open={showDetalheModal} onOpenChange={setShowDetalheModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-teal-600" />
              {selectedDoc?.title}
            </DialogTitle>
          </DialogHeader>
          
          {docDetalhes && (
            <Tabs defaultValue="conteudo" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="conteudo">Conteúdo</TabsTrigger>
                <TabsTrigger value="assinaturas">Assinaturas ({docDetalhes.stats?.total_assinaturas || 0})</TabsTrigger>
                <TabsTrigger value="versoes">Versões ({docDetalhes.versoes?.length || 0})</TabsTrigger>
                <TabsTrigger value="auditoria">Auditoria</TabsTrigger>
              </TabsList>
              
              <TabsContent value="conteudo" className="mt-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4 mb-4 text-sm text-slate-500">
                      <span>Versão: v{docDetalhes.documento?.version}</span>
                      <span>Hash: {docDetalhes.documento?.content_hash_sha256?.slice(0, 12)}...</span>
                    </div>
                    <div 
                      className="prose max-w-none border rounded-lg p-4 bg-white"
                      dangerouslySetInnerHTML={{ __html: docDetalhes.documento?.content || '<p>Sem conteúdo</p>' }}
                    />
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="assinaturas" className="mt-4">
                <Card>
                  <CardContent className="p-4">
                    {docDetalhes.assinaturas?.length === 0 ? (
                      <p className="text-slate-500 text-center py-4">Nenhuma assinatura solicitada</p>
                    ) : (
                      <div className="space-y-3">
                        {docDetalhes.assinaturas?.map((ass, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <div>
                              <p className="font-medium">{ass.signer_name}</p>
                              <p className="text-sm text-slate-500">{ass.signer_email}</p>
                            </div>
                            <div className="text-right">
                              {ass.status === 'signed' ? (
                                <>
                                  <Badge className="bg-green-100 text-green-700">Assinado</Badge>
                                  <p className="text-xs text-slate-500 mt-1">
                                    {new Date(ass.signed_at).toLocaleString('pt-BR')}
                                  </p>
                                </>
                              ) : (
                                <Badge className="bg-amber-100 text-amber-700">Pendente</Badge>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="versoes" className="mt-4">
                <Card>
                  <CardContent className="p-4">
                    {docDetalhes.versoes?.map((v, i) => (
                      <div key={i} className="flex items-center gap-4 py-2 border-b last:border-0">
                        <Badge variant="outline">v{v.version}</Badge>
                        <span className="text-sm text-slate-500">
                          {new Date(v.created_at).toLocaleString('pt-BR')}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          {v.content_hash?.slice(0, 16)}...
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="auditoria" className="mt-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {docDetalhes.audit_logs?.map((log, i) => (
                        <div key={i} className="text-sm py-2 border-b last:border-0">
                          <div className="flex items-center gap-2">
                            <Hash className="h-3 w-3 text-slate-400" />
                            <span className="font-medium">{log.action}</span>
                            <span className="text-slate-400">
                              {new Date(log.timestamp).toLocaleString('pt-BR')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal Assinatura */}
      <Dialog open={showAssinaturaModal} onOpenChange={setShowAssinaturaModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-5 w-5 text-teal-600" />
              Enviar para Assinatura
            </DialogTitle>
            <DialogDescription>
              {selectedDoc?.title}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {linksGerados.length === 0 ? (
              <>
                {/* Adicionar Signatários */}
                <div>
                  <Label className="mb-2 block">Adicionar Signatários</Label>
                  <div className="border rounded-lg max-h-40 overflow-y-auto">
                    {funcionarios.map(func => (
                      <div 
                        key={func.id} 
                        className="flex items-center justify-between p-2 hover:bg-slate-50 cursor-pointer border-b last:border-0"
                        onClick={() => adicionarSignatario(func)}
                      >
                        <div>
                          <p className="text-sm font-medium">{func.name}</p>
                          <p className="text-xs text-slate-500">{func.email}</p>
                        </div>
                        <Plus className="h-4 w-4 text-teal-600" />
                      </div>
                    ))}
                    {funcionarios.length === 0 && (
                      <p className="text-sm text-slate-500 p-4 text-center">Nenhum funcionário cadastrado</p>
                    )}
                  </div>
                </div>

                {/* Lista de Selecionados */}
                {signatarios.length > 0 && (
                  <div>
                    <Label className="mb-2 block">Signatários Selecionados ({signatarios.length})</Label>
                    <div className="space-y-2">
                      {signatarios.map(sig => (
                        <div key={sig.id} className="flex items-center justify-between p-2 bg-teal-50 rounded-lg">
                          <div>
                            <p className="text-sm font-medium">{sig.name}</p>
                            <p className="text-xs text-slate-500">{sig.phone || 'Sem telefone'}</p>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => removerSignatario(sig.id)}>
                            <X className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Button 
                  className="w-full bg-teal-600 hover:bg-teal-700"
                  onClick={enviarParaAssinatura}
                  disabled={enviando || signatarios.length === 0}
                >
                  {enviando ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Gerando links...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Gerar Links de Assinatura
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                {/* Links Gerados */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                  <p className="text-green-700 font-medium flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    {linksGerados.length} link(s) gerados!
                  </p>
                </div>

                {/* Opções de Envio/Simulação */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <Button 
                    variant="outline"
                    className="flex-col h-auto py-4 border-2 border-teal-200 hover:bg-teal-50"
                    onClick={() => iniciarSimulador('celular')}
                  >
                    <Smartphone className="h-6 w-6 mb-2 text-teal-600" />
                    <span className="font-medium">Simular Celular</span>
                    <span className="text-xs text-slate-500">Testar assinatura</span>
                  </Button>
                  <Button 
                    variant="outline"
                    className="flex-col h-auto py-4 border-2 border-blue-200 hover:bg-blue-50"
                    onClick={() => iniciarSimulador('email')}
                  >
                    <Mail className="h-6 w-6 mb-2 text-blue-600" />
                    <span className="font-medium">Simular Email</span>
                    <span className="text-xs text-slate-500">Testar assinatura</span>
                  </Button>
                </div>

                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {linksGerados.map((link, i) => (
                    <div key={i} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-medium">{link.signer_name}</p>
                          <p className="text-xs text-slate-500">
                            <Phone className="h-3 w-3 inline mr-1" />
                            {link.signer_phone || 'Sem telefone'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" onClick={() => copiarLink(link)}>
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => abrirWhatsApp(link)}
                          >
                            <Smartphone className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <Button 
                  variant="outline" 
                  className="w-full mt-4"
                  onClick={() => {
                    setLinksGerados([]);
                    setShowAssinaturaModal(false);
                  }}
                >
                  Concluir
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Simulador de Celular/Email */}
      <Dialog open={showSimuladorModal} onOpenChange={setShowSimuladorModal}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          {/* Header do "Celular" */}
          <div className={`p-4 text-white ${simuladorTipo === 'celular' ? 'bg-gradient-to-r from-teal-600 to-teal-700' : 'bg-gradient-to-r from-blue-600 to-blue-700'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {simuladorTipo === 'celular' ? <Smartphone className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
                <span className="font-medium">
                  {simuladorTipo === 'celular' ? 'Simulador de Celular' : 'Simulador de Email'}
                </span>
              </div>
              <Badge className="bg-white/20 text-white">
                {simuladorAtual + 1}/{simuladorFila.length}
              </Badge>
            </div>
          </div>

          {/* Conteúdo do Simulador */}
          {simuladorFila[simuladorAtual] && (
            <div className="p-4 space-y-4">
              {/* Info do Funcionário */}
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full mx-auto mb-3 flex items-center justify-center">
                  <Users className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="font-bold text-lg">{simuladorFila[simuladorAtual].signer_name}</h3>
                <p className="text-sm text-slate-500">
                  {simuladorTipo === 'celular' 
                    ? simuladorFila[simuladorAtual].signer_phone 
                    : simuladorFila[simuladorAtual].signer_email}
                </p>
              </div>

              {/* Documento */}
              <Card className="bg-slate-50">
                <CardContent className="p-3">
                  <p className="text-xs text-slate-500">Documento:</p>
                  <p className="font-medium text-sm">{selectedDoc?.title}</p>
                </CardContent>
              </Card>

              {/* Canvas de Assinatura (apenas para celular) */}
              {simuladorTipo === 'celular' && (
                <div>
                  <Label className="text-sm mb-2 block">Desenhe sua assinatura:</Label>
                  <div className="border-2 border-dashed border-slate-300 rounded-lg bg-white">
                    <canvas
                      ref={canvasRef}
                      className="w-full rounded cursor-crosshair touch-none"
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                    />
                  </div>
                  <Button variant="ghost" size="sm" className="mt-1" onClick={limparAssinatura}>
                    <RotateCcw className="h-3 w-3 mr-1" />
                    Limpar
                  </Button>
                </div>
              )}

              {/* Aceite de Termos */}
              <div className="flex items-start gap-2">
                <Checkbox
                  id="aceite-simulador"
                  checked={simuladorAceite}
                  onCheckedChange={setSimuladorAceite}
                />
                <label htmlFor="aceite-simulador" className="text-xs text-slate-600 leading-tight cursor-pointer">
                  Li e concordo com o documento. Autorizo o uso dos meus dados conforme LGPD.
                </label>
              </div>

              {/* Botão Assinar */}
              <Button 
                className="w-full bg-teal-600 hover:bg-teal-700"
                onClick={assinarSimulador}
                disabled={simuladorAssinando || !simuladorAceite || (simuladorTipo === 'celular' && !hasSignature)}
              >
                {simuladorAssinando ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Assinando...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Assinar e {simuladorAtual < simuladorFila.length - 1 ? 'Próximo' : 'Concluir'}
                  </>
                )}
              </Button>

              {/* Progresso */}
              <div className="pt-2">
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Progresso</span>
                  <span>{simuladorFila.filter(f => f.assinado).length} de {simuladorFila.length} assinados</span>
                </div>
                <Progress value={(simuladorFila.filter(f => f.assinado).length / simuladorFila.length) * 100} />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal Acompanhamento de Assinaturas */}
      <Dialog open={showAcompanhamentoModal} onOpenChange={setShowAcompanhamentoModal}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-teal-600" />
              Acompanhamento de Assinaturas
            </DialogTitle>
            <DialogDescription>
              {selectedDoc?.title}
            </DialogDescription>
          </DialogHeader>

          {docDetalhes && (
            <div className="space-y-4 py-4">
              {/* Estatísticas */}
              <div className="grid grid-cols-3 gap-4">
                <Card className="bg-green-50">
                  <CardContent className="p-4 text-center">
                    <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-green-700">{docDetalhes.stats?.assinaturas_concluidas || 0}</p>
                    <p className="text-xs text-green-600">Assinados</p>
                  </CardContent>
                </Card>
                <Card className="bg-amber-50">
                  <CardContent className="p-4 text-center">
                    <Clock className="h-8 w-8 text-amber-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-amber-700">{docDetalhes.stats?.assinaturas_pendentes || 0}</p>
                    <p className="text-xs text-amber-600">Pendentes</p>
                  </CardContent>
                </Card>
                <Card className="bg-slate-50">
                  <CardContent className="p-4 text-center">
                    <Percent className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-slate-700">
                      {docDetalhes.stats?.total_assinaturas > 0 
                        ? Math.round((docDetalhes.stats.assinaturas_concluidas / docDetalhes.stats.total_assinaturas) * 100)
                        : 0}%
                    </p>
                    <p className="text-xs text-slate-600">Conclusão</p>
                  </CardContent>
                </Card>
              </div>

              {/* Tabela de Assinaturas */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Detalhamento por Signatário</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead>Contato</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead>Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {docDetalhes.assinaturas?.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-slate-500 py-8">
                            Nenhuma assinatura solicitada
                          </TableCell>
                        </TableRow>
                      ) : (
                        docDetalhes.assinaturas?.map((ass, i) => (
                          <TableRow key={i}>
                            <TableCell className="font-medium">{ass.signer_name}</TableCell>
                            <TableCell>
                              <div className="text-xs">
                                {ass.signer_phone && <p><Phone className="h-3 w-3 inline mr-1" />{ass.signer_phone}</p>}
                                {ass.signer_email && <p><Mail className="h-3 w-3 inline mr-1" />{ass.signer_email}</p>}
                              </div>
                            </TableCell>
                            <TableCell>
                              {ass.status === 'signed' ? (
                                <Badge className="bg-green-100 text-green-700">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Assinado
                                </Badge>
                              ) : (
                                <Badge className="bg-amber-100 text-amber-700">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Pendente
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-xs text-slate-500">
                              {ass.signed_at 
                                ? new Date(ass.signed_at).toLocaleString('pt-BR')
                                : '-'}
                            </TableCell>
                            <TableCell>
                              {ass.status !== 'signed' && (
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => reenviarNotificacao(ass)}
                                >
                                  <Send className="h-3 w-3 mr-1" />
                                  Reenviar
                                </Button>
                              )}
                              {ass.status === 'signed' && ass.signature_image_path && (
                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  onClick={() => window.open(`${API}${ass.signature_image_path}`, '_blank')}
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  Ver
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal de Visualização do Documento */}
      <Dialog open={showPreviewModal} onOpenChange={setShowPreviewModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-teal-600" />
              {previewDoc?.title}
            </DialogTitle>
            <DialogDescription>
              {getTypeBadge(previewDoc?.type)} • Criado em {previewDoc?.created_at ? new Date(previewDoc.created_at).toLocaleDateString('pt-BR') : '-'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto py-4">
            {/* Cabeçalho do Documento */}
            <div className="bg-slate-50 rounded-lg p-6 mb-4 border">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 bg-teal-100 rounded-lg flex items-center justify-center">
                    <FileText className="h-6 w-6 text-teal-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{previewDoc?.title}</h3>
                    <p className="text-sm text-slate-500">{previewDoc?.description}</p>
                  </div>
                </div>
                {getStatusBadge(previewDoc?.status)}
              </div>
              
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-slate-500">Tipo:</span>
                  <span className="ml-2 font-medium">{getTypeBadge(previewDoc?.type)}</span>
                </div>
                <div>
                  <span className="text-slate-500">Visibilidade:</span>
                  <span className="ml-2 font-medium capitalize">{previewDoc?.visibility || 'company'}</span>
                </div>
                <div>
                  <span className="text-slate-500">Tags:</span>
                  <span className="ml-2">
                    {previewDoc?.tags?.length > 0 
                      ? previewDoc.tags.map((t, i) => <Badge key={i} variant="outline" className="mr-1">{t}</Badge>)
                      : '-'}
                  </span>
                </div>
              </div>
            </div>

            {/* Conteúdo do Documento */}
            <div className="bg-white border rounded-lg p-6">
              <h4 className="font-medium text-slate-700 mb-3 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Conteúdo do Documento
              </h4>
              <div className="prose prose-sm max-w-none">
                {previewDoc?.content ? (
                  <div className="whitespace-pre-wrap text-slate-600 bg-slate-50 p-4 rounded-lg border">
                    {previewDoc.content}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-400">
                    <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Conteúdo do documento não disponível</p>
                    <p className="text-sm mt-1">O conteúdo completo pode ser visualizado no PDF</p>
                  </div>
                )}
              </div>
            </div>

            {/* Assinaturas */}
            {previewDoc?.signers?.length > 0 && (
              <div className="mt-4 bg-white border rounded-lg p-6">
                <h4 className="font-medium text-slate-700 mb-3 flex items-center gap-2">
                  <UserCheck className="h-4 w-4" />
                  Assinaturas ({previewDoc.signers.filter(s => s.status === 'signed').length}/{previewDoc.signers.length})
                </h4>
                <div className="space-y-2">
                  {previewDoc.signers.map((signer, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                          signer.status === 'signed' ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'
                        }`}>
                          {signer.status === 'signed' ? <CheckCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                        </div>
                        <div>
                          <p className="font-medium">{signer.role || 'Signatário'}</p>
                          <p className="text-sm text-slate-500">
                            {signer.status === 'signed' 
                              ? `Assinado em ${signer.signed_at ? new Date(signer.signed_at).toLocaleDateString('pt-BR') : '-'}`
                              : 'Aguardando assinatura'}
                          </p>
                        </div>
                      </div>
                      <Badge variant={signer.status === 'signed' ? 'default' : 'secondary'}>
                        {signer.status === 'signed' ? 'Assinado' : 'Pendente'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="border-t pt-4">
            <Button variant="outline" onClick={() => setShowPreviewModal(false)}>
              Fechar
            </Button>
            <Button 
              className="bg-teal-600 hover:bg-teal-700"
              onClick={() => abrirDetalhes(previewDoc)}
            >
              <FileText className="h-4 w-4 mr-2" />
              Ver Detalhes Completos
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default CentralEvidenciasPage;

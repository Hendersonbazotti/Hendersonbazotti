import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { 
  Users, Search, Plus, Upload, Download, Trash2, Edit2, Send,
  CheckCircle2, Clock, AlertTriangle, XCircle, Filter, RefreshCw,
  UserPlus, FileSpreadsheet, ChevronRight, Phone, Mail, MapPin,
  Heart, ArrowLeft, Stethoscope, Building, Sun
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";

const API = process.env.REACT_APP_BACKEND_URL;

const STATUS_CONFIG = {
  nao_enviado: { label: 'Não Enviado', color: 'bg-slate-100 text-slate-700', icon: Clock },
  pendente: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  enviado: { label: 'Enviado', color: 'bg-blue-100 text-blue-700', icon: Send },
  ativo: { label: 'Ativo', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  erro: { label: 'Erro', color: 'bg-red-100 text-red-700', icon: XCircle },
};

function ColaboradoresPage() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [colaboradores, setColaboradores] = useState([]);
  const [stats, setStats] = useState({ total: 0, por_status: {}, por_tipo: {} });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [tipoFilter, setTipoFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [companyId, setCompanyId] = useState(null);
  const [finalizing, setFinalizing] = useState(false);
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  
  // Modals
  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState({ open: false, colaborador: null });
  const [importModal, setImportModal] = useState(false);
  const [importing, setImporting] = useState(false);
  const [sending, setSending] = useState(false);
  
  const fileInputRef = useRef(null);
  
  // Form state
  const [formData, setFormData] = useState({
    nome_completo: '',
    cpf: '',
    telefone: '',
    cidade: '',
    cep: '',
    endereco: '',
    email: '',
    sexo: 'M',
    setor: '',
    turno: '',
    com_telemedicina: true
  });

  useEffect(() => {
    fetchCompanyId();
  }, []);

  const fetchCompanyId = async () => {
    try {
      const res = await axios.get(`${API}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.empresa_id) {
        setCompanyId(res.data.empresa_id);
        await fetchData(res.data.empresa_id);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao carregar dados');
    }
  };

  const fetchData = async (cId) => {
    setLoading(true);
    try {
      const [colabRes, statsRes] = await Promise.all([
        axios.get(`${API}/api/empresa/${cId}/colaboradores`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { status: statusFilter || undefined }
        }),
        axios.get(`${API}/api/empresa/${cId}/colaboradores/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setColaboradores(colabRes.data || []);
      setStats(statsRes.data || { total: 0, por_status: {}, por_tipo: {} });
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    if (!formData.nome_completo || !formData.cpf) {
      toast.error('Nome e CPF são obrigatórios');
      return false;
    }
    
    if (formData.com_telemedicina) {
      if (!formData.telefone || !formData.cidade || !formData.cep || !formData.email || !formData.sexo) {
        toast.error('Para colaboradores COM telemedicina, telefone, cidade, CEP, email e sexo são obrigatórios');
        return false;
      }
    }
    
    return true;
  };

  const handleAdd = async () => {
    if (!validateForm()) return;
    
    try {
      await axios.post(`${API}/api/empresa/${companyId}/colaboradores`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Colaborador cadastrado!');
      setAddModal(false);
      resetForm();
      fetchData(companyId);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao cadastrar');
    }
  };

  const resetForm = () => {
    setFormData({
      nome_completo: '',
      cpf: '',
      telefone: '',
      cidade: '',
      cep: '',
      endereco: '',
      email: '',
      sexo: 'M',
      setor: '',
      turno: '',
      com_telemedicina: true
    });
  };

  const handleEdit = async () => {
    try {
      await axios.put(
        `${API}/api/empresa/${companyId}/colaboradores/${editModal.colaborador.id}`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Colaborador atualizado!');
      setEditModal({ open: false, colaborador: null });
      fetchData(companyId);
    } catch (error) {
      toast.error('Erro ao atualizar');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deseja remover este colaborador?')) return;
    
    try {
      await axios.delete(`${API}/api/empresa/${companyId}/colaboradores/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Colaborador removido');
      fetchData(companyId);
    } catch (error) {
      toast.error('Erro ao remover');
    }
  };

  const handleEnviarTelemedicina = async (colaboradorId) => {
    setSending(true);
    try {
      const res = await axios.post(
        `${API}/api/empresa/${companyId}/colaboradores/${colaboradorId}/enviar-telemedicina`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(res.data.message);
      if (res.data.aviso) {
        toast.info(res.data.aviso);
      }
      fetchData(companyId);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar');
    } finally {
      setSending(false);
    }
  };

  const handleEnviarLote = async () => {
    if (selectedIds.length === 0) {
      toast.error('Selecione colaboradores para enviar');
      return;
    }
    
    setSending(true);
    try {
      const res = await axios.post(
        `${API}/api/empresa/${companyId}/colaboradores/enviar-lote`,
        selectedIds,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(res.data.message);
      setSelectedIds([]);
      fetchData(companyId);
    } catch (error) {
      toast.error('Erro ao enviar em lote');
    } finally {
      setSending(false);
    }
  };

  const handleExportTelemedicina = async () => {
    setExporting(true);
    try {
      const response = await axios.get(
        `${API}/api/empresa/${companyId}/colaboradores/export-telemedicina`,
        { 
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `colaboradores_telemedicina_${companyId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Arquivo CSV exportado com sucesso!');
    } catch (error) {
      toast.error('Erro ao exportar');
    } finally {
      setExporting(false);
    }
  };

  const handleFinalizeEmployees = async () => {
    if (stats.total < 5) {
      toast.error('Mínimo de 5 colaboradores necessários para finalizar');
      return;
    }
    
    setFinalizing(true);
    try {
      const res = await axios.post(
        `${API}/api/empresa/finalize-employees`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(res.data.message);
      setShowFinalizeModal(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao finalizar cadastros');
    } finally {
      setFinalizing(false);
    }
  };

  const handleImport = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setImporting(true);
    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    try {
      const res = await axios.post(
        `${API}/api/empresa/${companyId}/colaboradores/import`,
        formDataUpload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      if (res.data.imported_count > 0) {
        toast.success(`${res.data.imported_count} colaboradores importados!`);
      }
      res.data.warnings?.forEach(w => toast.warning(w));
      res.data.errors?.forEach(e => toast.error(e));

      setImportModal(false);
      fetchData(companyId);
    } catch (error) {
      toast.error('Erro ao importar');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const downloadTemplate = () => {
    window.open(`${API}/api/empresa/${companyId}/colaboradores/template`, '_blank');
  };

  const openEditModal = (colab) => {
    setFormData({
      nome_completo: colab.nome_completo,
      cpf: colab.cpf,
      telefone: colab.telefone || '',
      cidade: colab.cidade || '',
      cep: colab.cep || '',
      endereco: colab.endereco || '',
      email: colab.email || '',
      sexo: colab.sexo || 'M',
      setor: colab.setor || '',
      turno: colab.turno || '',
      com_telemedicina: colab.com_telemedicina !== false
    });
    setEditModal({ open: true, colaborador: colab });
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredColaboradores.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredColaboradores.filter(c => c.telemedicina_status !== 'ativo' && c.com_telemedicina !== false).map(c => c.id));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // Filtrar colaboradores por busca e tipo
  const filteredColaboradores = colaboradores.filter(c => {
    if (search) {
      const s = search.toLowerCase();
      if (!c.nome_completo?.toLowerCase().includes(s) &&
          !c.cpf?.includes(s) &&
          !c.email?.toLowerCase().includes(s)) {
        return false;
      }
    }
    
    if (tipoFilter === 'com') {
      return c.com_telemedicina !== false;
    } else if (tipoFilter === 'sem') {
      return c.com_telemedicina === false;
    }
    
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="colaboradores-page">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/empresa" className="text-slate-500 hover:text-slate-700">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div className="flex items-center gap-2">
                <Users className="h-6 w-6 text-teal-600" />
                <h1 className="text-xl font-bold text-slate-900">Gestão de Funcionários</h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setImportModal(true)} data-testid="import-btn">
                <Upload className="h-4 w-4 mr-2" />
                Importar CSV
              </Button>
              {(stats.por_tipo?.com_telemedicina || 0) > 0 && (
                <Button 
                  variant="outline" 
                  onClick={handleExportTelemedicina}
                  disabled={exporting}
                  className="border-rose-300 text-rose-600 hover:bg-rose-50"
                  data-testid="export-telemedicina-btn"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Exportar Telemedicina
                </Button>
              )}
              <Button onClick={() => setAddModal(true)} data-testid="add-colaborador-btn">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar
              </Button>
              {stats.total >= 5 && (
                <Button 
                  onClick={() => setShowFinalizeModal(true)} 
                  className="bg-green-600 hover:bg-green-700"
                  data-testid="finalize-btn"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Finalizar Cadastros
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-6">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                  <Users className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
                  <p className="text-xs text-slate-500">Total</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-rose-200 bg-rose-50/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-rose-100 rounded-lg flex items-center justify-center">
                  <Stethoscope className="h-5 w-5 text-rose-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-rose-700">{stats.por_tipo?.com_telemedicina || 0}</p>
                  <p className="text-xs text-slate-500">Com Telemedicina</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-slate-200">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                  <Users className="h-5 w-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-700">{stats.por_tipo?.sem_telemedicina || 0}</p>
                  <p className="text-xs text-slate-500">Sem Telemedicina</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{stats.por_status?.nao_enviado || 0}</p>
                  <p className="text-xs text-slate-500">Não Enviados</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Send className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-blue-700">{stats.por_status?.enviado || 0}</p>
                  <p className="text-xs text-slate-500">Enviados</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-700">{stats.por_status?.ativo || 0}</p>
                  <p className="text-xs text-slate-500">Ativos</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <XCircle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-red-700">{stats.por_status?.erro || 0}</p>
                  <p className="text-xs text-slate-500">Erros</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Actions */}
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar por nome, CPF ou e-mail..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="search-input"
              />
            </div>
          </div>
          
          <Select value={tipoFilter} onValueChange={(v) => setTipoFilter(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-[180px]" data-testid="tipo-filter">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="com">Com Telemedicina</SelectItem>
              <SelectItem value="sem">Sem Telemedicina</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); fetchData(companyId); }}>
            <SelectTrigger className="w-[180px]" data-testid="status-filter">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="nao_enviado">Não Enviado</SelectItem>
              <SelectItem value="pendente">Pendente</SelectItem>
              <SelectItem value="enviado">Enviado</SelectItem>
              <SelectItem value="ativo">Ativo</SelectItem>
              <SelectItem value="erro">Erro</SelectItem>
            </SelectContent>
          </Select>
          
          {selectedIds.length > 0 && (
            <Button onClick={handleEnviarLote} disabled={sending} className="bg-rose-600 hover:bg-rose-700" data-testid="enviar-lote-btn">
              <Send className="h-4 w-4 mr-2" />
              Enviar {selectedIds.length} para Telemedicina
            </Button>
          )}
          
          <Button variant="ghost" onClick={() => fetchData(companyId)}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedIds.length === filteredColaboradores.filter(c => c.telemedicina_status !== 'ativo' && c.com_telemedicina !== false).length && filteredColaboradores.length > 0}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>CPF</TableHead>
                  <TableHead>Setor</TableHead>
                  <TableHead>Turno</TableHead>
                  <TableHead>Telemedicina</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredColaboradores.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                      {search ? 'Nenhum colaborador encontrado' : 'Nenhum colaborador cadastrado'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredColaboradores.map((colab) => {
                    const statusCfg = STATUS_CONFIG[colab.telemedicina_status] || STATUS_CONFIG.nao_enviado;
                    const StatusIcon = statusCfg.icon;
                    const isAtivo = colab.telemedicina_status === 'ativo';
                    const comTelemedicina = colab.com_telemedicina !== false;
                    
                    return (
                      <TableRow key={colab.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedIds.includes(colab.id)}
                            onCheckedChange={() => toggleSelect(colab.id)}
                            disabled={isAtivo || !comTelemedicina}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{colab.nome_completo}</TableCell>
                        <TableCell>{colab.cpf}</TableCell>
                        <TableCell>
                          {colab.setor ? (
                            <Badge variant="outline" className="bg-slate-50">
                              <Building className="h-3 w-3 mr-1" />
                              {colab.setor}
                            </Badge>
                          ) : <span className="text-slate-400">-</span>}
                        </TableCell>
                        <TableCell>
                          {colab.turno ? (
                            <Badge variant="outline" className="bg-slate-50">
                              <Sun className="h-3 w-3 mr-1" />
                              {colab.turno}
                            </Badge>
                          ) : <span className="text-slate-400">-</span>}
                        </TableCell>
                        <TableCell>
                          {comTelemedicina ? (
                            <Badge className="bg-rose-100 text-rose-700">
                              <Stethoscope className="h-3 w-3 mr-1" />
                              Sim
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-slate-500">
                              Não
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {comTelemedicina ? (
                            <Badge className={`${statusCfg.color} flex items-center gap-1 w-fit`}>
                              <StatusIcon className="h-3 w-3" />
                              {statusCfg.label}
                            </Badge>
                          ) : (
                            <span className="text-slate-400 text-sm">N/A</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {comTelemedicina && !isAtivo && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEnviarTelemedicina(colab.id)}
                                disabled={sending}
                                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                                data-testid={`enviar-${colab.id}`}
                              >
                                <Send className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditModal(colab)}
                              className="text-slate-500"
                              data-testid={`edit-${colab.id}`}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(colab.id)}
                              className="text-red-500 hover:text-red-700"
                              data-testid={`delete-${colab.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>

      {/* Add Modal */}
      <Dialog open={addModal} onOpenChange={setAddModal}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Adicionar Funcionário
            </DialogTitle>
            <DialogDescription>
              Preencha os dados do funcionário para cadastro
            </DialogDescription>
          </DialogHeader>
          
          {/* Toggle Com/Sem Telemedicina */}
          <div className="bg-slate-100 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Stethoscope className={`h-5 w-5 ${formData.com_telemedicina ? 'text-rose-600' : 'text-slate-400'}`} />
                <div>
                  <p className="font-medium text-slate-900">
                    {formData.com_telemedicina ? 'Com Telemedicina' : 'Sem Telemedicina'}
                  </p>
                  <p className="text-sm text-slate-500">
                    {formData.com_telemedicina 
                      ? 'Funcionário terá acesso à telemedicina 24/7'
                      : 'Apenas cadastro para NR-1 (dados mínimos)'}
                  </p>
                </div>
              </div>
              <Switch
                checked={formData.com_telemedicina}
                onCheckedChange={(checked) => setFormData({ ...formData, com_telemedicina: checked })}
                data-testid="toggle-telemedicina"
              />
            </div>
          </div>
          
          {/* Info about data usage */}
          {formData.com_telemedicina && (
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 mb-2">
              <p className="text-rose-700 text-sm">
                <strong>Importante:</strong> Estes dados são necessários para realizar consultas na plataforma médica e constarão nas receitas médicas.
              </p>
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="col-span-2">
              <Label>Nome Completo *</Label>
              <Input
                value={formData.nome_completo}
                onChange={(e) => setFormData({ ...formData, nome_completo: e.target.value })}
                placeholder="João da Silva"
                data-testid="input-nome"
              />
            </div>
            <div>
              <Label>CPF *</Label>
              <Input
                value={formData.cpf}
                onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                placeholder="123.456.789-00"
                data-testid="input-cpf"
              />
            </div>
            <div>
              <Label>Setor</Label>
              <Input
                value={formData.setor}
                onChange={(e) => setFormData({ ...formData, setor: e.target.value })}
                placeholder="Ex: Produção, Administrativo"
                data-testid="input-setor"
              />
            </div>
            <div>
              <Label>Turno</Label>
              <Input
                value={formData.turno}
                onChange={(e) => setFormData({ ...formData, turno: e.target.value })}
                placeholder="Ex: Manhã, Tarde, Noite"
                data-testid="input-turno"
              />
            </div>
            
            {formData.com_telemedicina && (
              <>
                <div>
                  <Label>Sexo *</Label>
                  <Select value={formData.sexo} onValueChange={(v) => setFormData({ ...formData, sexo: v })}>
                    <SelectTrigger data-testid="input-sexo">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="M">Masculino</SelectItem>
                      <SelectItem value="F">Feminino</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Label>E-mail *</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="joao@email.com"
                    data-testid="input-email"
                  />
                </div>
                <div>
                  <Label>Telefone *</Label>
                  <Input
                    value={formData.telefone}
                    onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                    placeholder="(11) 99999-8888"
                    data-testid="input-telefone"
                  />
                </div>
                <div>
                  <Label>CEP *</Label>
                  <Input
                    value={formData.cep}
                    onChange={(e) => setFormData({ ...formData, cep: e.target.value })}
                    placeholder="01310-100"
                    data-testid="input-cep"
                  />
                </div>
                <div>
                  <Label>Cidade *</Label>
                  <Input
                    value={formData.cidade}
                    onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                    placeholder="São Paulo"
                    data-testid="input-cidade"
                  />
                </div>
                <div className="col-span-2">
                  <Label>Endereço</Label>
                  <Input
                    value={formData.endereco}
                    onChange={(e) => setFormData({ ...formData, endereco: e.target.value })}
                    placeholder="Av Paulista, 1000"
                    data-testid="input-endereco"
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setAddModal(false); resetForm(); }}>Cancelar</Button>
            <Button onClick={handleAdd} data-testid="save-colaborador-btn">
              <Plus className="h-4 w-4 mr-2" />
              Cadastrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={editModal.open} onOpenChange={(open) => !open && setEditModal({ open: false, colaborador: null })}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Funcionário</DialogTitle>
          </DialogHeader>
          
          {/* Toggle Com/Sem Telemedicina */}
          <div className="bg-slate-100 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Stethoscope className={`h-5 w-5 ${formData.com_telemedicina ? 'text-rose-600' : 'text-slate-400'}`} />
                <div>
                  <p className="font-medium text-slate-900">
                    {formData.com_telemedicina ? 'Com Telemedicina' : 'Sem Telemedicina'}
                  </p>
                </div>
              </div>
              <Switch
                checked={formData.com_telemedicina}
                onCheckedChange={(checked) => setFormData({ ...formData, com_telemedicina: checked })}
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="col-span-2">
              <Label>Nome Completo</Label>
              <Input
                value={formData.nome_completo}
                onChange={(e) => setFormData({ ...formData, nome_completo: e.target.value })}
              />
            </div>
            <div>
              <Label>CPF</Label>
              <Input
                value={formData.cpf}
                onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
              />
            </div>
            <div>
              <Label>Setor</Label>
              <Input
                value={formData.setor}
                onChange={(e) => setFormData({ ...formData, setor: e.target.value })}
                placeholder="Ex: Produção"
              />
            </div>
            <div>
              <Label>Turno</Label>
              <Input
                value={formData.turno}
                onChange={(e) => setFormData({ ...formData, turno: e.target.value })}
                placeholder="Ex: Manhã"
              />
            </div>
            
            {formData.com_telemedicina && (
              <>
                <div>
                  <Label>Sexo</Label>
                  <Select value={formData.sexo} onValueChange={(v) => setFormData({ ...formData, sexo: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="M">Masculino</SelectItem>
                      <SelectItem value="F">Feminino</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Label>E-mail</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Telefone</Label>
                  <Input
                    value={formData.telefone}
                    onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                  />
                </div>
                <div>
                  <Label>CEP</Label>
                  <Input
                    value={formData.cep}
                    onChange={(e) => setFormData({ ...formData, cep: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Cidade</Label>
                  <Input
                    value={formData.cidade}
                    onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                  />
                </div>
                <div className="col-span-2">
                  <Label>Endereço</Label>
                  <Input
                    value={formData.endereco}
                    onChange={(e) => setFormData({ ...formData, endereco: e.target.value })}
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditModal({ open: false, colaborador: null })}>Cancelar</Button>
            <Button onClick={handleEdit}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Modal */}
      <Dialog open={importModal} onOpenChange={setImportModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              Importar Funcionários via CSV
            </DialogTitle>
            <DialogDescription>
              Faça upload de um arquivo CSV para importar múltiplos funcionários
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-slate-50 p-4 rounded-lg">
              <p className="text-sm font-medium text-slate-700 mb-2">Formato do arquivo:</p>
              <code className="block bg-slate-200 p-2 rounded text-xs overflow-x-auto">
                nome_completo;cpf;telefone;cidade;cep;endereco;email;sexo;setor;turno;com_telemedicina
              </code>
              <p className="text-xs text-slate-500 mt-2">
                * Para <strong>com_telemedicina</strong>: use "sim" ou "nao"
              </p>
            </div>
            
            <Button variant="outline" onClick={downloadTemplate} className="w-full" data-testid="download-template-btn">
              <Download className="h-4 w-4 mr-2" />
              Baixar Template
            </Button>
            
            <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
              <input
                type="file"
                accept=".csv"
                ref={fileInputRef}
                onChange={handleImport}
                className="hidden"
                id="csv-upload"
              />
              <label htmlFor="csv-upload" className="cursor-pointer">
                <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-600">
                  {importing ? 'Importando...' : 'Clique para selecionar o arquivo CSV'}
                </p>
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportModal(false)}>Cancelar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Finalize Employees Modal */}
      <Dialog open={showFinalizeModal} onOpenChange={setShowFinalizeModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Finalizar Cadastro de Funcionários
            </DialogTitle>
            <DialogDescription>
              Confirme que todos os funcionários foram cadastrados corretamente.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 font-medium mb-2">
                Total de funcionários: {stats.total}
              </p>
              <div className="text-green-700 text-sm space-y-1">
                <p>• Com Telemedicina: {stats.por_tipo?.com_telemedicina || 0}</p>
                <p>• Sem Telemedicina: {stats.por_tipo?.sem_telemedicina || 0}</p>
              </div>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-blue-800 font-medium mb-1">Próximos passos:</p>
              <ul className="text-blue-700 text-sm space-y-1">
                <li>• Temos <strong>10 dias úteis</strong> para liberar o acesso médico</li>
                <li>• Você receberá uma notificação quando estiver pronto</li>
                <li>• A primeira cobrança mensal será gerada 30 dias após a liberação</li>
              </ul>
            </div>
            
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="text-amber-800 text-sm">
                <strong>Atenção:</strong> Após finalizar, novos funcionários poderão ser 
                adicionados a qualquer momento, mas serão incluídos no próximo ciclo de faturamento.
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowFinalizeModal(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleFinalizeEmployees} 
              disabled={finalizing}
              className="bg-green-600 hover:bg-green-700"
            >
              {finalizing ? 'Finalizando...' : 'Confirmar e Finalizar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ColaboradoresPage;

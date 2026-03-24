import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { validateCPF, showApiError } from '@/utils/apiErrorHandler';
import TelemedicinaSectionComponent from '@/components/empresa/TelemedicinaSectionComponent';
import { 
  Users, Search, Plus, Upload, Download, Trash2, Edit2, Send,
  CheckCircle2, Clock, AlertTriangle, XCircle, Filter, RefreshCw,
  UserPlus, FileSpreadsheet, ChevronRight, Phone, Mail, MapPin,
  Heart, ArrowLeft, Stethoscope, Building, Sun, Info, ExternalLink,
  PlusCircle, Timer, Copy, MessageCircle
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
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

const API = process.env.REACT_APP_BACKEND_URL;

/**
 * STATUS_CONFIG - Definição técnica dos estados de colaborador (EPIC C6)
 * 
 * - nao_enviado: Colaborador cadastrado mas ainda não enviado para integração com telemedicina
 * - pendente: Colaborador aguardando processamento/validação
 * - enviado: Colaborador enviado com sucesso para integração externa (telemedicina, campanha NR-1)
 * - ativo: Colaborador com cadastro completo e ativo na plataforma
 * - erro_envio: Erro na tentativa de envio para integração externa (log em EmployeeSyncLog)
 *              O colaborador permanece válido, apenas o envio falhou
 */
const STATUS_CONFIG = {
  nao_enviado: { 
    label: 'Não Enviado', 
    color: 'bg-slate-100 text-slate-700', 
    icon: Clock,
    tooltip: 'Colaborador cadastrado, aguardando envio para telemedicina/NR-1'
  },
  pendente: { 
    label: 'Pendente', 
    color: 'bg-yellow-100 text-yellow-700', 
    icon: Clock,
    tooltip: 'Colaborador em processamento/validação'
  },
  enviado: { 
    label: 'Enviado', 
    color: 'bg-blue-100 text-blue-700', 
    icon: Send,
    tooltip: 'Colaborador enviado com sucesso para integração externa'
  },
  ativo: { 
    label: 'Ativo', 
    color: 'bg-green-100 text-green-700', 
    icon: CheckCircle2,
    tooltip: 'Colaborador com cadastro completo e ativo'
  },
  erro_envio: { 
    label: 'Erro no Envio', 
    color: 'bg-red-100 text-red-700', 
    icon: XCircle,
    tooltip: 'Falha no envio para integração externa. O cadastro do colaborador está válido.'
  },
};

// Default sectors list
const DEFAULT_SECTORS = [
  "Administrativo", "Almoxarifado", "Atendimento ao Cliente", "Comercial",
  "Compras", "Contabilidade", "Controladoria", "Diretoria", "Engenharia",
  "Expedição", "Facilities", "Financeiro", "Fiscal", "Garantia da Qualidade",
  "Gestão de Pessoas (RH)", "Jurídico", "Logística", "Manutenção", "Marketing",
  "Operacional", "PCP (Planejamento)", "Pesquisa e Desenvolvimento", "Produção",
  "Projetos", "Qualidade", "Recebimento", "Segurança do Trabalho", "Suprimentos",
  "TI (Tecnologia)", "Vendas"
];

// Default shifts
const DEFAULT_SHIFTS = [
  "Comercial (08:00-18:00)",
  "Manhã (06:00-14:00)",
  "Tarde (14:00-22:00)",
  "Noite (22:00-06:00)",
  "Administrativo (08:00-12:00 / 13:30-18:00)"
];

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
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  
  // Sectors and shifts from API
  const [sectors, setSectors] = useState([]);
  const [shifts, setShifts] = useState([]);
  
  // Modals
  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState({ open: false, colaborador: null });
  const [importModal, setImportModal] = useState(false);
  const [infoModal, setInfoModal] = useState(false);
  const [addSectorModal, setAddSectorModal] = useState(false);
  const [addShiftModal, setAddShiftModal] = useState(false);
  const [importing, setImporting] = useState(false);
  const [sending, setSending] = useState(false);
  
  // New sector/shift
  const [newSectorName, setNewSectorName] = useState('');
  const [newShiftName, setNewShiftName] = useState('');
  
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
    cargo: '',
    data_admissao: '',
    horario_entrada: '08:00',
    horario_saida: '18:00',
    horario_intervalo: '12:00-13:30',
    com_telemedicina: true
  });
  
  // Cargos from API
  const [cargos, setCargos] = useState([]);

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
        await fetchSectorsAndShifts(res.data.empresa_id);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao carregar dados');
    }
  };

  const fetchData = async (cId) => {
    setLoading(true);
    try {
      // Buscar colaboradores e estrutura em paralelo
      const [colabRes, structureRes] = await Promise.all([
        axios.get(`${API}/api/empresa/${cId}/colaboradores`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { status: statusFilter || undefined }
        }).catch((err) => {
          console.error('Erro ao buscar colaboradores:', err);
          return { data: [] };
        }),
        axios.get(`${API}/api/nr1/company/${cId}/structure`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { departments: [], shifts: [], roles: [] } }))
      ]);
      
      const colaboradoresList = colabRes.data || [];
      const structureData = structureRes.data || {};
      
      // Criar mapas de lookup para resolver IDs para nomes
      const setoresMap = {};
      const turnosMap = {};
      const cargosMap = {};
      
      (structureData.departments || []).forEach(d => {
        setoresMap[d.id] = d.name;
      });
      (structureData.shifts || []).forEach(s => {
        turnosMap[s.id] = s.name;
      });
      (structureData.roles || []).forEach(r => {
        cargosMap[r.id] = r.name;
      });
      
      // Transformar colaboradores para incluir nomes resolvidos
      const transformedColaboradores = colaboradoresList.map(c => ({
        ...c,
        // Resolver nome
        nome_completo: c.nome || c.nome_completo || c.name || '',
        // Resolver setor, turno, cargo de IDs para nomes
        setor: setoresMap[c.setor_id] || c.setor || '',
        turno: turnosMap[c.turno_id] || c.turno || '',
        cargo: cargosMap[c.cargo_id] || c.cargo || ''
      }));
      
      setColaboradores(transformedColaboradores);
      
      // Calcular stats localmente a partir dos colaboradores (fonte única de verdade)
      const calculatedStats = calculateStatsFromColaboradores(transformedColaboradores);
      setStats(calculatedStats);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };
  
  // Calcula stats diretamente dos colaboradores para garantir consistência
  const calculateStatsFromColaboradores = (colaboradoresList) => {
    const total = colaboradoresList.length;
    
    // Por tipo (com/sem telemedicina)
    const comTelemedicina = colaboradoresList.filter(c => c.com_telemedicina !== false).length;
    const semTelemedicina = colaboradoresList.filter(c => c.com_telemedicina === false).length;
    
    // Por status de telemedicina
    const naoEnviado = colaboradoresList.filter(c => 
      c.com_telemedicina !== false && !c.telemedicina_enviado && c.telemedicina_status !== 'ativo'
    ).length;
    const enviado = colaboradoresList.filter(c => 
      c.telemedicina_enviado && c.telemedicina_status !== 'ativo' && c.telemedicina_status !== 'erro'
    ).length;
    const ativo = colaboradoresList.filter(c => c.telemedicina_status === 'ativo').length;
    const erro = colaboradoresList.filter(c => c.telemedicina_status === 'erro' || c.telemedicina_status === 'erro_envio').length;
    
    return {
      total,
      por_status: {
        nao_enviado: naoEnviado,
        enviado: enviado,
        ativo: ativo,
        erro: erro
      },
      por_tipo: {
        com_telemedicina: comTelemedicina,
        sem_telemedicina: semTelemedicina
      }
    };
  };

  const fetchSectorsAndShifts = async (cId) => {
    try {
      const [structureRes] = await Promise.all([
        axios.get(`${API}/api/nr1/company/${cId}/structure`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { departments: [], shifts: [], roles: [] } }))
      ]);
      
      // Usar departments como setores, shifts como turnos, roles como cargos
      const data = structureRes.data || {};
      setSectors(data.departments || []);
      setShifts(data.shifts || []);
      setCargos(data.roles || []);
    } catch (error) {
      console.error('Error fetching structure:', error);
      setSectors([]);
      setShifts([]);
      setCargos([]);
    }
  };

  const validateForm = () => {
    // Estado para erros de campo
    const errors = {};
    
    // Campos obrigatórios para TODOS
    if (!formData.nome_completo || formData.nome_completo.trim().length < 3) {
      errors.nome_completo = 'Nome completo é obrigatório (mínimo 3 caracteres)';
    }
    
    // SEM telemedicina: Nome, Telefone e Setor
    if (!formData.com_telemedicina) {
      if (!formData.telefone || formData.telefone.replace(/\D/g, '').length < 10) {
        errors.telefone = 'Telefone celular é obrigatório (mínimo 10 dígitos)';
      }
      if (!formData.setor) {
        errors.setor = 'Setor é obrigatório';
      }
    }
    
    // COM telemedicina: Dados completos para receita médica
    if (formData.com_telemedicina) {
      // Validação de CPF
      if (!formData.cpf) {
        errors.cpf = 'CPF é obrigatório para colaboradores com telemedicina';
      } else {
        const cpfValidation = validateCPF(formData.cpf);
        if (!cpfValidation.valid) {
          errors.cpf = cpfValidation.message;
        }
      }
      
      if (!formData.telefone || formData.telefone.replace(/\D/g, '').length < 10) {
        errors.telefone = 'Telefone é obrigatório';
      }
      if (!formData.cidade) {
        errors.cidade = 'Cidade é obrigatória';
      }
      if (!formData.cep || formData.cep.replace(/\D/g, '').length !== 8) {
        errors.cep = 'CEP é obrigatório (8 dígitos)';
      }
      if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        errors.email = 'Email válido é obrigatório';
      }
      if (!formData.sexo) {
        errors.sexo = 'Sexo é obrigatório';
      }
    }
    
    // Se houver erros, mostrar todos e retornar false
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      const firstError = Object.values(errors)[0];
      toast.error('Por favor, corrija os campos destacados', {
        description: firstError
      });
      return false;
    }
    
    setFormErrors({});
    return true;
  };

  const handleAdd = async () => {
    if (!validateForm()) return;
    
    setSubmitting(true);
    try {
      // Mapear campos do frontend para o formato esperado pelo backend
      const dataToSend = {
        nome: formData.nome_completo,
        cpf: formData.cpf ? formData.cpf.replace(/\D/g, '') : null,
        email: formData.email || null,
        telefone: formData.telefone || null,
        setor_id: formData.setor || null,
        turno_id: formData.turno || null,
        cargo_id: formData.cargo || null,
        data_admissao: formData.data_admissao || null
      };
      
      const res = await axios.post(`${API}/api/empresa/${companyId}/colaboradores`, dataToSend, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Colaborador cadastrado com sucesso!');
      setAddModal(false);
      resetForm();
      fetchData(companyId);
    } catch (error) {
      console.error('Erro ao cadastrar:', error);
      // Tratamento de erros melhorado
      if (error.response?.data?.detail) {
        toast.error(error.response.data.detail);
        // Se for erro de campo específico
        if (error.response.data.detail.toLowerCase().includes('cpf')) {
          setFormErrors(prev => ({ ...prev, cpf: error.response.data.detail }));
        } else if (error.response.data.detail.toLowerCase().includes('email')) {
          setFormErrors(prev => ({ ...prev, email: error.response.data.detail }));
        }
      } else {
        toast.error('Erro ao cadastrar colaborador. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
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
      cargo: '',
      data_admissao: '',
      horario_entrada: '08:00',
      horario_saida: '18:00',
      horario_intervalo: '12:00-13:30',
      com_telemedicina: true
    });
    setFormErrors({});
  };

  const handleEdit = async () => {
    try {
      const updateData = {
        nome: formData.nome_completo,
        cpf: formData.cpf ? formData.cpf.replace(/\D/g, '') : null,
        email: formData.email || null,
        telefone: formData.telefone || null,
        setor_id: formData.setor || null,
        turno_id: formData.turno || null,
        cargo_id: formData.cargo || null,
        cidade: formData.cidade || null,
        cep: formData.cep ? formData.cep.replace(/\D/g, '') : null,
        endereco: formData.endereco || null,
        sexo: formData.sexo || null,
        com_telemedicina: formData.com_telemedicina
      };
      
      await axios.put(
        `${API}/api/empresa/${companyId}/colaboradores/${editModal.colaborador.id}`,
        updateData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Colaborador atualizado!');
      setEditModal({ open: false, colaborador: null });
      fetchData(companyId);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar');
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

  // Exportar CSV para Telemedicina
  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const response = await axios.get(
        `${API}/api/empresa/${companyId}/colaboradores/export-csv`,
        { 
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `colaboradores_${companyId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('CSV exportado com sucesso!');
    } catch (error) {
      toast.error('Erro ao exportar CSV');
    } finally {
      setExporting(false);
    }
  };

  // Gerar Convite para Colaborador
  const handleGerarConvite = async (colaborador) => {
    try {
      const res = await axios.post(
        `${API}/api/empresa/${companyId}/colaboradores/${colaborador.id}/gerar-convite`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Copiar para clipboard
      try {
        await navigator.clipboard.writeText(res.data.convite_texto);
        toast.success('Convite copiado! Cole no WhatsApp ou Email.');
      } catch (clipboardError) {
        // Fallback para navegadores que não suportam clipboard API
        console.log('Clipboard API não disponível, tentando fallback');
        const textArea = document.createElement('textarea');
        textArea.value = res.data.convite_texto;
        document.body.appendChild(textArea);
        textArea.select();
        try {
          document.execCommand('copy');
          toast.success('Convite copiado! Cole no WhatsApp ou Email.');
        } catch (e) {
          toast.info('Convite gerado! Use Ctrl+C para copiar.');
        }
        document.body.removeChild(textArea);
      }
      
      // Atualizar lista
      fetchData(companyId);
    } catch (error) {
      console.error('Erro ao gerar convite:', error);
      if (error.response?.data?.detail) {
        toast.error(error.response.data.detail);
      } else if (error.response?.status === 400) {
        toast.error('Colaborador não possui email cadastrado');
      } else {
        toast.error('Erro ao gerar convite');
      }
    }
  };

  // Enviar convite por WhatsApp
  const handleEnviarWhatsApp = async (colaborador) => {
    if (!colaborador.telefone) {
      toast.error('Colaborador não possui telefone cadastrado');
      return;
    }
    
    try {
      const res = await axios.post(
        `${API}/api/empresa/${companyId}/colaboradores/${colaborador.id}/gerar-convite`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Formatar telefone (remover caracteres especiais)
      const telefone = colaborador.telefone.replace(/\D/g, '');
      const telefoneFormatado = telefone.startsWith('55') ? telefone : `55${telefone}`;
      
      // Criar mensagem para WhatsApp
      const mensagem = encodeURIComponent(res.data.convite_texto);
      const whatsappUrl = `https://api.whatsapp.com/send/?phone=${telefoneFormatado}&text=${mensagem}`;
      
      // Abrir WhatsApp em nova aba
      window.open(whatsappUrl, '_blank');
      toast.success('WhatsApp aberto! Envie o convite.');
      
      fetchData(companyId);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao gerar convite');
    }
  };

  // Enviar convite por Email
  const handleEnviarEmail = async (colaborador) => {
    if (!colaborador.email) {
      toast.error('Colaborador não possui email cadastrado');
      return;
    }
    
    try {
      const res = await axios.post(
        `${API}/api/empresa/${companyId}/colaboradores/${colaborador.id}/gerar-convite`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Criar mailto link
      const assunto = encodeURIComponent('Convite para Portal do Colaborador - NR-1 SOCIAL');
      const corpo = encodeURIComponent(res.data.convite_texto);
      const mailtoUrl = `mailto:${colaborador.email}?subject=${assunto}&body=${corpo}`;
      
      // Abrir cliente de email
      window.location.href = mailtoUrl;
      toast.success('Email aberto! Envie o convite.');
      
      fetchData(companyId);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao gerar convite');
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
      nome_completo: colab.nome || colab.nome_completo || colab.name || '',
      cpf: colab.cpf || '',
      telefone: colab.telefone || colab.phone || '',
      cidade: colab.cidade || '',
      cep: colab.cep || '',
      endereco: colab.endereco || '',
      email: colab.email || '',
      sexo: colab.sexo || 'M',
      setor: colab.setor_id || colab.setor || '',
      turno: colab.turno_id || colab.turno || '',
      cargo: colab.cargo_id || colab.cargo || '',
      horario_entrada: colab.horario_entrada || '08:00',
      horario_saida: colab.horario_saida || '18:00',
      horario_intervalo: colab.horario_intervalo || '12:00-13:30',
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

  const handleAddSector = async () => {
    if (!newSectorName.trim()) {
      toast.error('Digite o nome do setor');
      return;
    }
    
    try {
      await axios.post(
        `${API}/api/nr1/company/${companyId}/departments`,
        { name: newSectorName.trim(), employee_count: 0 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Setor adicionado!');
      setNewSectorName('');
      setAddSectorModal(false);
      fetchSectorsAndShifts(companyId);
    } catch (error) {
      toast.error('Erro ao adicionar setor');
    }
  };

  const handleAddShift = async () => {
    if (!newShiftName.trim()) {
      toast.error('Digite o nome do turno');
      return;
    }
    
    try {
      await axios.post(
        `${API}/api/nr1/company/${companyId}/shifts`,
        { name: newShiftName.trim(), employee_count: 0 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Turno adicionado!');
      setNewShiftName('');
      setAddShiftModal(false);
      fetchSectorsAndShifts(companyId);
    } catch (error) {
      toast.error('Erro ao adicionar turno');
    }
  };

  // Filtrar colaboradores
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
              <Button variant="ghost" size="sm" onClick={() => setInfoModal(true)} className="text-blue-600">
                <Info className="h-4 w-4 mr-1" />
                Sobre Telemedicina
              </Button>
              <Button variant="outline" onClick={() => setImportModal(true)} data-testid="import-btn">
                <Upload className="h-4 w-4 mr-2" />
                Importar CSV
              </Button>
              {(stats.por_tipo?.com_telemedicina || 0) > 0 && (
                <Button 
                  variant="outline" 
                  onClick={handleExportCSV}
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

        {/* Portal do Colaborador Link */}
        <Alert className="mb-6 border-teal-200 bg-teal-50">
          <ExternalLink className="h-4 w-4 text-teal-600" />
          <AlertTitle className="text-teal-800">Portal do Colaborador</AlertTitle>
          <AlertDescription className="text-teal-700">
            Seus colaboradores podem acessar o portal em{' '}
            <a href="/portal-colaborador" target="_blank" className="font-medium underline">
              /portal-colaborador
            </a>
            {' '}para consultar informações sobre telemedicina e canal de denúncias.
          </AlertDescription>
        </Alert>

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
                  <TableHead>Email</TableHead>
                  <TableHead>CPF</TableHead>
                  <TableHead>Setor</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Turno</TableHead>
                  <TableHead>
                    <div className="flex items-center gap-1">
                      Telemedicina
                      <span className="text-xs text-slate-400" title="Indica se o colaborador tem direito a consultas de telemedicina">ⓘ</span>
                    </div>
                  </TableHead>
                  <TableHead>
                    <div className="flex items-center gap-1">
                      Status
                      <span className="text-xs text-slate-400" title="Status do envio para a operadora de telemedicina: Não Enviado (aguardando), Enviado (em processamento), Ativo (pode usar), Erro (falha no envio)">ⓘ</span>
                    </div>
                  </TableHead>
                  <TableHead>
                    <div className="flex items-center gap-1">
                      Convite Portal
                      <span className="text-xs text-slate-400" title="Status do convite para o Portal do Colaborador: se a senha temporária foi gerada e copiada pelo RH">ⓘ</span>
                    </div>
                  </TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredColaboradores.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-slate-500">
                      {search ? 'Nenhum colaborador encontrado' : 'Nenhum colaborador cadastrado'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredColaboradores.map((colab) => {
                    const statusCfg = STATUS_CONFIG[colab.telemedicina_status] || STATUS_CONFIG.nao_enviado;
                    const StatusIcon = statusCfg.icon;
                    const isAtivo = colab.telemedicina_status === 'ativo';
                    const comTelemedicina = colab.com_telemedicina !== false;
                    const conviteGerado = colab.convite_gerado || colab.senha_temporaria;
                    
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
                        <TableCell className="text-sm text-slate-600">{colab.email || <span className="text-slate-400">-</span>}</TableCell>
                        <TableCell className="text-sm">{colab.cpf}</TableCell>
                        <TableCell>
                          {colab.setor ? (
                            <Badge variant="outline" className="bg-slate-50">
                              <Building className="h-3 w-3 mr-1" />
                              {colab.setor}
                            </Badge>
                          ) : <span className="text-slate-400">-</span>}
                        </TableCell>
                        <TableCell className="text-sm">
                          {colab.cargo || <span className="text-slate-400">-</span>}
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
                        <TableCell>
                          {conviteGerado ? (
                            <Badge className="bg-green-100 text-green-700">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Gerado
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-slate-500">
                              Pendente
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* Botão Enviar Convite Portal (Email + WhatsApp) */}
                            {comTelemedicina && !isAtivo && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEnviarEmail(colab)}
                                disabled={sending}
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                data-testid={`enviar-${colab.id}`}
                                title="Enviar convite por email (link do portal + senha provisória)"
                              >
                                <Mail className="h-4 w-4" />
                              </Button>
                            )}
                            
                            {/* Botão WhatsApp - Enviar convite via WhatsApp */}
                            {colab.telefone && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEnviarWhatsApp(colab)}
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                data-testid={`whatsapp-${colab.id}`}
                                title="Enviar convite via WhatsApp"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </Button>
                            )}
                            
                            {/* Botão Email - Enviar convite via Email */}
                            {colab.email && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEnviarEmail(colab)}
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                data-testid={`email-${colab.id}`}
                                title="Enviar convite via Email"
                              >
                                <Mail className="h-4 w-4" />
                              </Button>
                            )}
                            
                            {/* Botão Copiar - Copiar convite para clipboard */}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleGerarConvite(colab)}
                              className="text-teal-500 hover:text-teal-700"
                              data-testid={`invite-${colab.id}`}
                              title="Copiar convite (texto + senha)"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            
                            {/* Botão Editar */}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditModal(colab)}
                              className="text-slate-500"
                              data-testid={`edit-${colab.id}`}
                              title="Editar colaborador"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            
                            {/* Botão Remover */}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(colab.id)}
                              className="text-red-500 hover:text-red-700"
                              data-testid={`delete-${colab.id}`}
                              title="Remover colaborador"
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

        {/* Export CSV Button */}
        <div className="mt-4 flex justify-end gap-3">
          <Button 
            onClick={handleExportCSV}
            variant="outline"
            disabled={exporting || colaboradores.length === 0}
            data-testid="export-csv-btn"
          >
            <Download className="h-4 w-4 mr-2" />
            {exporting ? 'Exportando...' : 'Exportar CSV (Telemedicina)'}
          </Button>
        </div>

        {/* Finalize Button */}
        {stats.total >= 5 && (
          <div className="mt-6 flex justify-center">
            <Button 
              onClick={() => setShowFinalizeModal(true)} 
              className="bg-green-600 hover:bg-green-700"
              size="lg"
              data-testid="finalize-btn"
            >
              <CheckCircle2 className="h-5 w-5 mr-2" />
              Finalizar Cadastros ({stats.total} funcionários)
            </Button>
          </div>
        )}

        {/* Seção de Telemedicina - QR Code, Fila, Envio Admin */}
        <TelemedicinaSectionComponent empresaId={companyId} />
      </main>

      {/* Info Modal - Telemedicina */}
      <Dialog open={infoModal} onOpenChange={setInfoModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600">
              <Stethoscope className="h-6 w-6" />
              Sobre a Telemedicina
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            <Alert className="border-rose-200 bg-rose-50">
              <Heart className="h-4 w-4 text-rose-600" />
              <AlertTitle className="text-rose-800">Telemedicina 24/7</AlertTitle>
              <AlertDescription className="text-rose-700">
                Seus colaboradores terão acesso a consultas médicas por vídeo chamada, 
                24 horas por dia, 7 dias por semana, sem necessidade de agendamento.
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <h3 className="font-semibold text-slate-900">Como funciona?</h3>
              <div className="grid gap-4">
                <div className="flex gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center text-teal-600 font-bold text-sm">1</div>
                  <div>
                    <p className="font-medium text-slate-900">Cadastro</p>
                    <p className="text-sm text-slate-600">Você cadastra o colaborador COM telemedicina (dados completos para receita médica)</p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center text-teal-600 font-bold text-sm">2</div>
                  <div>
                    <p className="font-medium text-slate-900">Ativação</p>
                    <p className="text-sm text-slate-600">O colaborador receberá um email com usuário e senha para acessar a plataforma médica</p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center text-teal-600 font-bold text-sm">3</div>
                  <div>
                    <p className="font-medium text-slate-900">Consulta</p>
                    <p className="text-sm text-slate-600">Basta clicar em "Plantão" e em poucos minutos um médico entrará em vídeo chamada</p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center text-teal-600 font-bold text-sm">4</div>
                  <div>
                    <p className="font-medium text-slate-900">Receita Digital</p>
                    <p className="text-sm text-slate-600">A receita é enviada para o celular com QR Code. Basta mostrar na farmácia para comprar</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-slate-900">Especialidades Disponíveis</h3>
              <div className="flex flex-wrap gap-2">
                <Badge className="bg-blue-100 text-blue-700">Clínico Geral 24h</Badge>
                <Badge className="bg-purple-100 text-purple-700">Pediatra 24h</Badge>
                <Badge className="bg-pink-100 text-pink-700">Psicólogo (agendamento)</Badge>
              </div>
              <p className="text-sm text-slate-500">
                * Consultas com psicólogo são agendadas via WhatsApp no Portal do Colaborador
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-slate-900">Medicamentos</h3>
              <p className="text-sm text-slate-600">
                Os médicos podem prescrever medicamentos em geral, antibióticos e controlados. 
                A receita digital é válida em qualquer farmácia do Brasil.
              </p>
            </div>

            <Alert className="border-amber-200 bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertTitle className="text-amber-800">Dados para Receita Médica</AlertTitle>
              <AlertDescription className="text-amber-700 text-sm">
                Os dados cadastrados (nome, CPF, endereço) são utilizados nas receitas médicas.
                Por isso, todos os campos são obrigatórios para colaboradores COM telemedicina.
              </AlertDescription>
            </Alert>
          </div>
          
          <DialogFooter>
            <Button onClick={() => setInfoModal(false)}>Entendi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Modal */}
      <Dialog open={addModal} onOpenChange={setAddModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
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
          <div className="bg-slate-100 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Stethoscope className={`h-5 w-5 ${formData.com_telemedicina ? 'text-rose-600' : 'text-slate-400'}`} />
                <div>
                  <p className="font-medium text-slate-900">
                    {formData.com_telemedicina ? 'Com Telemedicina' : 'Sem Telemedicina'}
                  </p>
                  <p className="text-sm text-slate-500">
                    {formData.com_telemedicina 
                      ? 'Consultas médicas 24/7 por vídeo chamada'
                      : 'Apenas cadastro para campanhas NR-1'}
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
            <Alert className="border-rose-200 bg-rose-50">
              <Stethoscope className="h-4 w-4 text-rose-600" />
              <AlertDescription className="text-rose-700 text-sm">
                <strong>Importante:</strong> Estes dados são necessários para realizar consultas 
                na plataforma de telemedicina e constarão nas receitas médicas digitais.
              </AlertDescription>
            </Alert>
          )}
          
          <Tabs defaultValue="dados" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="dados">Dados Pessoais</TabsTrigger>
              <TabsTrigger value="trabalho">Dados de Trabalho</TabsTrigger>
            </TabsList>
            
            <TabsContent value="dados" className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label>Nome Completo *</Label>
                  <Input
                    value={formData.nome_completo}
                    onChange={(e) => setFormData({ ...formData, nome_completo: e.target.value })}
                    placeholder="João da Silva"
                    data-testid="input-nome"
                  />
                </div>
                
                {/* Campos SEM telemedicina: Telefone e Setor */}
                {!formData.com_telemedicina && (
                  <>
                    <div>
                      <Label>Telefone Celular *</Label>
                      <Input
                        value={formData.telefone}
                        onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                        placeholder="(11) 99999-8888"
                        data-testid="input-telefone-sem-tele"
                      />
                    </div>
                    <div>
                      <Label>Setor *</Label>
                      <div className="flex gap-2">
                        <Select 
                          value={formData.setor} 
                          onValueChange={(v) => setFormData({ ...formData, setor: v })}
                        >
                          <SelectTrigger className="flex-1" data-testid="input-setor-sem-tele">
                            <SelectValue placeholder="Selecione o setor" />
                          </SelectTrigger>
                          <SelectContent>
                            {sectors.map((s, idx) => (
                              <SelectItem key={idx} value={s.name}>{s.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="icon"
                          onClick={() => setAddSectorModal(true)}
                          title="Adicionar novo setor"
                        >
                          <PlusCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </>
                )}
                
                {/* Campos COM telemedicina */}
                {formData.com_telemedicina && (
                  <>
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
            </TabsContent>
            
            <TabsContent value="trabalho" className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                {/* Setor Dropdown */}
                <div>
                  <Label>Setor</Label>
                  <div className="flex gap-2">
                    <Select 
                      value={formData.setor} 
                      onValueChange={(v) => setFormData({ ...formData, setor: v })}
                    >
                      <SelectTrigger className="flex-1" data-testid="input-setor">
                        <SelectValue placeholder="Selecione o setor" />
                      </SelectTrigger>
                      <SelectContent>
                        {sectors.map((s, idx) => (
                          <SelectItem key={s.id || idx} value={s.id || s.name}>{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon"
                      onClick={() => setAddSectorModal(true)}
                      title="Adicionar novo setor"
                      data-testid="add-setor-btn"
                    >
                      <PlusCircle className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                {/* Turno Dropdown */}
                <div>
                  <Label>Turno</Label>
                  <div className="flex gap-2">
                    <Select 
                      value={formData.turno} 
                      onValueChange={(v) => setFormData({ ...formData, turno: v })}
                    >
                      <SelectTrigger className="flex-1" data-testid="input-turno">
                        <SelectValue placeholder={shifts.length === 0 ? "Nenhum turno cadastrado" : "Selecione o turno"} />
                      </SelectTrigger>
                      <SelectContent>
                        {shifts.length === 0 ? (
                          <div className="p-2 text-sm text-slate-500">
                            Nenhum turno cadastrado. Clique em + para adicionar.
                          </div>
                        ) : (
                          shifts.map((s, idx) => (
                            <SelectItem key={s.id || `shift-${idx}`} value={s.id || s.name}>{s.name}</SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon"
                      onClick={() => setAddShiftModal(true)}
                      title="Adicionar novo turno"
                      data-testid="add-turno-btn"
                    >
                      <PlusCircle className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                {/* Cargo Dropdown */}
                <div>
                  <Label>Cargo</Label>
                  <div className="flex gap-2">
                    <Select 
                      value={formData.cargo} 
                      onValueChange={(v) => setFormData({ ...formData, cargo: v })}
                    >
                      <SelectTrigger className="flex-1" data-testid="input-cargo">
                        <SelectValue placeholder={cargos.length === 0 ? "Nenhum cargo cadastrado" : "Selecione o cargo"} />
                      </SelectTrigger>
                      <SelectContent>
                        {cargos.length === 0 ? (
                          <div className="p-2 text-sm text-slate-500">
                            Nenhum cargo cadastrado. Cadastre em Configurações.
                          </div>
                        ) : (
                          cargos.map((c, idx) => (
                            <SelectItem key={c.id || `cargo-${idx}`} value={c.id || c.name}>{c.name}</SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="icon"
                      onClick={() => {
                        // Abrir modal de adicionar cargo
                        toast.info('Para adicionar cargos, vá em Configurações da Empresa');
                      }}
                      title="Adicionar novo cargo"
                      data-testid="add-cargo-btn"
                    >
                      <PlusCircle className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                {/* Data de Admissão */}
                <div>
                  <Label>Data de Admissão</Label>
                  <Input
                    type="date"
                    value={formData.data_admissao}
                    onChange={(e) => setFormData({ ...formData, data_admissao: e.target.value })}
                    data-testid="input-data-admissao"
                  />
                </div>
                
                {/* Horário Personalizado */}
                <div className="col-span-2">
                  <Label className="flex items-center gap-2">
                    <Timer className="h-4 w-4" />
                    Horário de Trabalho (opcional)
                  </Label>
                  <div className="grid grid-cols-3 gap-3 mt-2">
                    <div>
                      <Label className="text-xs text-slate-500">Entrada</Label>
                      <Input
                        type="time"
                        value={formData.horario_entrada}
                        onChange={(e) => setFormData({ ...formData, horario_entrada: e.target.value })}
                        data-testid="input-horario-entrada"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-slate-500">Saída</Label>
                      <Input
                        type="time"
                        value={formData.horario_saida}
                        onChange={(e) => setFormData({ ...formData, horario_saida: e.target.value })}
                        data-testid="input-horario-saida"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-slate-500">Intervalo</Label>
                      <Input
                        value={formData.horario_intervalo}
                        onChange={(e) => setFormData({ ...formData, horario_intervalo: e.target.value })}
                        placeholder="12:00-13:30"
                        data-testid="input-horario-intervalo"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
          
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Funcionário</DialogTitle>
          </DialogHeader>
          
          {/* Toggle Com/Sem Telemedicina */}
          <div className="bg-slate-100 rounded-lg p-4">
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
          
          <Tabs defaultValue="dados" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="dados">Dados Pessoais</TabsTrigger>
              <TabsTrigger value="trabalho">Dados de Trabalho</TabsTrigger>
            </TabsList>
            
            <TabsContent value="dados" className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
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
            </TabsContent>
            
            <TabsContent value="trabalho" className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Setor</Label>
                  <Select 
                    value={formData.setor} 
                    onValueChange={(v) => setFormData({ ...formData, setor: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o setor" />
                    </SelectTrigger>
                    <SelectContent>
                      {sectors.map((s, idx) => (
                        <SelectItem key={s.id || idx} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>Turno</Label>
                  <Select 
                    value={formData.turno} 
                    onValueChange={(v) => setFormData({ ...formData, turno: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o turno" />
                    </SelectTrigger>
                    <SelectContent>
                      {shifts.map((s, idx) => (
                        <SelectItem key={s.id || idx} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>Cargo</Label>
                  <Select 
                    value={formData.cargo} 
                    onValueChange={(v) => setFormData({ ...formData, cargo: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o cargo" />
                    </SelectTrigger>
                    <SelectContent>
                      {cargos.map((c, idx) => (
                        <SelectItem key={c.id || idx} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="col-span-2">
                  <Label className="flex items-center gap-2">
                    <Timer className="h-4 w-4" />
                    Horário de Trabalho
                  </Label>
                  <div className="grid grid-cols-3 gap-3 mt-2">
                    <div>
                      <Label className="text-xs text-slate-500">Entrada</Label>
                      <Input
                        type="time"
                        value={formData.horario_entrada}
                        onChange={(e) => setFormData({ ...formData, horario_entrada: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-slate-500">Saída</Label>
                      <Input
                        type="time"
                        value={formData.horario_saida}
                        onChange={(e) => setFormData({ ...formData, horario_saida: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-slate-500">Intervalo</Label>
                      <Input
                        value={formData.horario_intervalo}
                        onChange={(e) => setFormData({ ...formData, horario_intervalo: e.target.value })}
                        placeholder="12:00-13:30"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditModal({ open: false, colaborador: null })}>Cancelar</Button>
            <Button onClick={handleEdit}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Sector Modal */}
      <Dialog open={addSectorModal} onOpenChange={setAddSectorModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              Novo Setor
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label>Nome do Setor</Label>
            <Input
              value={newSectorName}
              onChange={(e) => setNewSectorName(e.target.value)}
              placeholder="Ex: Marketing Digital"
              data-testid="new-sector-input"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setAddSectorModal(false); setNewSectorName(''); }}>
              Cancelar
            </Button>
            <Button onClick={handleAddSector} data-testid="save-sector-btn">
              Adicionar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Shift Modal */}
      <Dialog open={addShiftModal} onOpenChange={setAddShiftModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sun className="h-5 w-5" />
              Novo Turno
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label>Nome do Turno</Label>
            <Input
              value={newShiftName}
              onChange={(e) => setNewShiftName(e.target.value)}
              placeholder="Ex: Noturno (20:00-04:00)"
              data-testid="new-shift-input"
            />
            <p className="text-xs text-slate-500 mt-2">
              Dica: inclua o horário no nome (ex: "Manhã 06:00-14:00")
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setAddShiftModal(false); setNewShiftName(''); }}>
              Cancelar
            </Button>
            <Button onClick={handleAddShift} data-testid="save-shift-btn">
              Adicionar
            </Button>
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

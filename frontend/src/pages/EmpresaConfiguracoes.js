import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { 
  Building2, Users, Clock, Briefcase, MapPin, Plus, Trash2, 
  Settings, ChevronRight, CheckCircle2, AlertCircle, Save, Edit2,
  Upload, Download, FileSpreadsheet, Shield, AlertTriangle, Info, Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

const API = process.env.REACT_APP_BACKEND_URL;

// Lista de setores pré-definidos para seleção rápida
const SETORES_PREDEFINIDOS = [
  // Administrativo
  { id: 'administrativo', name: 'Administrativo', category: 'Administrativo' },
  { id: 'recursos_humanos', name: 'Recursos Humanos (RH)', category: 'Administrativo' },
  { id: 'departamento_pessoal', name: 'Departamento Pessoal', category: 'Administrativo' },
  { id: 'financeiro', name: 'Financeiro', category: 'Administrativo' },
  { id: 'contabilidade', name: 'Contabilidade', category: 'Administrativo' },
  { id: 'juridico', name: 'Jurídico', category: 'Administrativo' },
  { id: 'compras', name: 'Compras', category: 'Administrativo' },
  { id: 'recepcao', name: 'Recepção', category: 'Administrativo' },
  
  // Comercial
  { id: 'comercial', name: 'Comercial/Vendas', category: 'Comercial' },
  { id: 'marketing', name: 'Marketing', category: 'Comercial' },
  { id: 'atendimento_cliente', name: 'Atendimento ao Cliente', category: 'Comercial' },
  { id: 'pos_venda', name: 'Pós-Venda', category: 'Comercial' },
  
  // Operacional/Produção
  { id: 'producao', name: 'Produção', category: 'Operacional' },
  { id: 'operacional', name: 'Operacional', category: 'Operacional' },
  { id: 'manutencao', name: 'Manutenção', category: 'Operacional' },
  { id: 'qualidade', name: 'Qualidade', category: 'Operacional' },
  { id: 'logistica', name: 'Logística', category: 'Operacional' },
  { id: 'almoxarifado', name: 'Almoxarifado/Estoque', category: 'Operacional' },
  { id: 'expedicao', name: 'Expedição', category: 'Operacional' },
  { id: 'pcp', name: 'PCP (Planejamento e Controle)', category: 'Operacional' },
  
  // Técnico
  { id: 'ti', name: 'Tecnologia da Informação (TI)', category: 'Técnico' },
  { id: 'engenharia', name: 'Engenharia', category: 'Técnico' },
  { id: 'projetos', name: 'Projetos', category: 'Técnico' },
  { id: 'pesquisa_desenvolvimento', name: 'Pesquisa e Desenvolvimento (P&D)', category: 'Técnico' },
  
  // Segurança e Saúde
  { id: 'seguranca_trabalho', name: 'Segurança do Trabalho', category: 'Segurança e Saúde' },
  { id: 'medicina_trabalho', name: 'Medicina do Trabalho', category: 'Segurança e Saúde' },
  { id: 'meio_ambiente', name: 'Meio Ambiente', category: 'Segurança e Saúde' },
  
  // Serviços
  { id: 'limpeza', name: 'Limpeza/Higienização', category: 'Serviços' },
  { id: 'portaria', name: 'Portaria/Vigilância', category: 'Serviços' },
  { id: 'copa_cozinha', name: 'Copa/Cozinha', category: 'Serviços' },
  { id: 'transporte', name: 'Transporte', category: 'Serviços' },
  
  // Liderança
  { id: 'diretoria', name: 'Diretoria', category: 'Liderança' },
  { id: 'gerencia', name: 'Gerência', category: 'Liderança' },
  { id: 'supervisao', name: 'Supervisão', category: 'Liderança' },
  { id: 'coordenacao', name: 'Coordenação', category: 'Liderança' },
];

// Agrupar setores por categoria
const SETORES_POR_CATEGORIA = SETORES_PREDEFINIDOS.reduce((acc, setor) => {
  if (!acc[setor.category]) {
    acc[setor.category] = [];
  }
  acc[setor.category].push(setor);
  return acc;
}, {});

// Lista de cargos pré-definidos para seleção rápida
const CARGOS_PREDEFINIDOS = [
  // Liderança
  { id: 'diretor', name: 'Diretor(a)', category: 'Liderança' },
  { id: 'gerente', name: 'Gerente', category: 'Liderança' },
  { id: 'coordenador', name: 'Coordenador(a)', category: 'Liderança' },
  { id: 'supervisor', name: 'Supervisor(a)', category: 'Liderança' },
  { id: 'lider_equipe', name: 'Líder de Equipe', category: 'Liderança' },
  { id: 'encarregado', name: 'Encarregado(a)', category: 'Liderança' },
  
  // Administrativo
  { id: 'analista', name: 'Analista', category: 'Administrativo' },
  { id: 'assistente', name: 'Assistente', category: 'Administrativo' },
  { id: 'auxiliar', name: 'Auxiliar', category: 'Administrativo' },
  { id: 'recepcionista', name: 'Recepcionista', category: 'Administrativo' },
  { id: 'secretaria', name: 'Secretária', category: 'Administrativo' },
  { id: 'contador', name: 'Contador(a)', category: 'Administrativo' },
  { id: 'advogado', name: 'Advogado(a)', category: 'Administrativo' },
  
  // Operacional
  { id: 'operador', name: 'Operador(a)', category: 'Operacional' },
  { id: 'tecnico', name: 'Técnico(a)', category: 'Operacional' },
  { id: 'mecanico', name: 'Mecânico(a)', category: 'Operacional' },
  { id: 'eletricista', name: 'Eletricista', category: 'Operacional' },
  { id: 'motorista', name: 'Motorista', category: 'Operacional' },
  { id: 'ajudante', name: 'Ajudante', category: 'Operacional' },
  { id: 'montador', name: 'Montador(a)', category: 'Operacional' },
  { id: 'soldador', name: 'Soldador(a)', category: 'Operacional' },
  
  // Comercial
  { id: 'vendedor', name: 'Vendedor(a)', category: 'Comercial' },
  { id: 'representante', name: 'Representante Comercial', category: 'Comercial' },
  { id: 'consultor', name: 'Consultor(a)', category: 'Comercial' },
  { id: 'atendente', name: 'Atendente', category: 'Comercial' },
  { id: 'promotor', name: 'Promotor(a)', category: 'Comercial' },
  
  // Técnico/TI
  { id: 'desenvolvedor', name: 'Desenvolvedor(a)', category: 'Técnico/TI' },
  { id: 'programador', name: 'Programador(a)', category: 'Técnico/TI' },
  { id: 'suporte_ti', name: 'Suporte de TI', category: 'Técnico/TI' },
  { id: 'engenheiro', name: 'Engenheiro(a)', category: 'Técnico/TI' },
  { id: 'arquiteto', name: 'Arquiteto(a)', category: 'Técnico/TI' },
  
  // Serviços Gerais
  { id: 'porteiro', name: 'Porteiro', category: 'Serviços Gerais' },
  { id: 'vigilante', name: 'Vigilante', category: 'Serviços Gerais' },
  { id: 'zelador', name: 'Zelador(a)', category: 'Serviços Gerais' },
  { id: 'auxiliar_limpeza', name: 'Auxiliar de Limpeza', category: 'Serviços Gerais' },
  { id: 'copeiro', name: 'Copeiro(a)', category: 'Serviços Gerais' },
  
  // Saúde/Segurança
  { id: 'tecnico_seguranca', name: 'Técnico de Segurança do Trabalho', category: 'Saúde/Segurança' },
  { id: 'enfermeiro', name: 'Enfermeiro(a) do Trabalho', category: 'Saúde/Segurança' },
  { id: 'medico_trabalho', name: 'Médico(a) do Trabalho', category: 'Saúde/Segurança' },
];

// Agrupar cargos por categoria
const CARGOS_POR_CATEGORIA = CARGOS_PREDEFINIDOS.reduce((acc, cargo) => {
  if (!acc[cargo.category]) {
    acc[cargo.category] = [];
  }
  acc[cargo.category].push(cargo);
  return acc;
}, {});

function EmpresaConfiguracoes() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [showSectorModal, setShowSectorModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [selectedPredefinedSectors, setSelectedPredefinedSectors] = useState([]);
  const [selectedPredefinedRoles, setSelectedPredefinedRoles] = useState([]);
  const [structure, setStructure] = useState({
    departments: [],
    shifts: [],
    roles: [],
    units: [],
    teams: []
  });
  const [newItems, setNewItems] = useState({
    department: { name: '', employee_count: '' },
    shift: { name: '', employee_count: '' },
    role: { name: '', employee_count: '' },
    unit: { name: '' },
    team: { name: '', department_id: '', employee_count: '' }
  });
  const [companyId, setCompanyId] = useState(null);
  const [editModal, setEditModal] = useState({ open: false, type: '', item: null });
  const [editData, setEditData] = useState({ name: '', employee_count: '', responsavel: { nome: '', cpf: '', email: '' } });
  const [importModal, setImportModal] = useState({ open: false, type: '' });
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);
  
  // Colaboradores para cálculo dinâmico de contagens
  const [colaboradores, setColaboradores] = useState([]);
  
  // Privacy settings
  const [privacySettings, setPrivacySettings] = useState({
    n_min: 5,
    microenterprise_mode: false,
    microenterprise_threshold: 10,
    total_employees: 0,
    is_microenterprise: false,
    microenterprise_suggested: false
  });
  const [savingPrivacy, setSavingPrivacy] = useState(false);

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
        await Promise.all([
          fetchStructure(res.data.empresa_id),
          fetchPrivacySettings(res.data.empresa_id),
          fetchColaboradores(res.data.empresa_id)
        ]);
      }
    } catch (error) {
      console.error('Error fetching company ID:', error);
      toast.error('Erro ao carregar dados');
    }
  };
  
  // Buscar colaboradores para cálculo dinâmico de contagens
  const fetchColaboradores = async (cId) => {
    try {
      const res = await axios.get(`${API}/api/empresa/${cId}/colaboradores`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setColaboradores(res.data || []);
    } catch (error) {
      console.error('Error fetching colaboradores:', error);
      setColaboradores([]);
    }
  };
  
  // Calcula contagem de colaboradores por setor/turno/cargo dinamicamente
  const getEmployeeCountByField = (fieldName, fieldValue) => {
    if (!colaboradores.length) return 0;
    return colaboradores.filter(c => {
      // Verificar pelo ID ou pelo nome
      const match = c[fieldName] === fieldValue || c[`${fieldName}_id`] === fieldValue;
      return match;
    }).length;
  };

  const fetchStructure = async (cId) => {
    try {
      const [structRes, teamsRes] = await Promise.all([
        axios.get(`${API}/api/nr1/company/${cId}/structure`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/api/nr1/company/${cId}/teams`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: [] }))
      ]);
      setStructure({
        ...structRes.data,
        teams: teamsRes.data || []
      });
    } catch (error) {
      console.error('Error fetching structure:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPrivacySettings = async (cId) => {
    try {
      const res = await axios.get(`${API}/api/nr1/company/${cId}/privacy-settings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPrivacySettings(res.data);
    } catch (error) {
      console.error('Error fetching privacy settings:', error);
    }
  };

  const savePrivacySettings = async () => {
    setSavingPrivacy(true);
    try {
      await axios.put(`${API}/api/nr1/company/${companyId}/privacy-settings`, {
        n_min: privacySettings.n_min,
        microenterprise_mode: privacySettings.microenterprise_mode,
        microenterprise_threshold: privacySettings.microenterprise_threshold
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Configurações de privacidade salvas!');
    } catch (error) {
      toast.error('Erro ao salvar configurações');
    } finally {
      setSavingPrivacy(false);
    }
  };

  // Funções para modal de setores pré-definidos
  const openSectorModal = () => {
    // Marcar setores que já existem
    const existingNames = structure.departments.map(d => d.name.toLowerCase());
    const alreadySelected = SETORES_PREDEFINIDOS.filter(s => 
      existingNames.some(name => 
        name.includes(s.name.toLowerCase()) || s.name.toLowerCase().includes(name)
      )
    ).map(s => s.id);
    setSelectedPredefinedSectors(alreadySelected);
    setShowSectorModal(true);
  };

  const togglePredefinedSector = (sectorId) => {
    setSelectedPredefinedSectors(prev => 
      prev.includes(sectorId) 
        ? prev.filter(id => id !== sectorId)
        : [...prev, sectorId]
    );
  };

  const selectAllInCategory = (category) => {
    const categoryIds = SETORES_POR_CATEGORIA[category].map(s => s.id);
    const allSelected = categoryIds.every(id => selectedPredefinedSectors.includes(id));
    
    if (allSelected) {
      setSelectedPredefinedSectors(prev => prev.filter(id => !categoryIds.includes(id)));
    } else {
      setSelectedPredefinedSectors(prev => [...new Set([...prev, ...categoryIds])]);
    }
  };

  const addPredefinedSectors = async () => {
    if (selectedPredefinedSectors.length === 0) {
      toast.error('Selecione pelo menos um setor');
      return;
    }

    const existingNames = structure.departments.map(d => d.name.toLowerCase().trim());
    const sectorsToAdd = SETORES_PREDEFINIDOS.filter(s => 
      selectedPredefinedSectors.includes(s.id) && 
      !existingNames.includes(s.name.toLowerCase().trim())
    );

    if (sectorsToAdd.length === 0) {
      toast.info('Todos os setores selecionados já existem');
      setShowSectorModal(false);
      setSelectedPredefinedSectors([]); // Limpar seleção
      return;
    }

    try {
      // Adicionar setores um por um
      for (const sector of sectorsToAdd) {
        await axios.post(
          `${API}/api/nr1/company/${companyId}/departments`,
          { name: sector.name, employee_count: 0 },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
      
      toast.success(`${sectorsToAdd.length} setor(es) adicionado(s)!`);
      setShowSectorModal(false);
      setSelectedPredefinedSectors([]); // Limpar seleção após adicionar
      fetchStructure(companyId);
    } catch (error) {
      console.error('Error adding sectors:', error);
      toast.error('Erro ao adicionar setores');
    }
  };

  // === FUNÇÕES PARA MODAL DE CARGOS ===
  const openRoleModal = () => {
    // Marcar cargos que já existem
    const existingNames = structure.roles.map(r => r.name.toLowerCase());
    const alreadySelected = CARGOS_PREDEFINIDOS.filter(c => 
      existingNames.some(name => 
        name.includes(c.name.toLowerCase()) || c.name.toLowerCase().includes(name)
      )
    ).map(c => c.id);
    setSelectedPredefinedRoles(alreadySelected);
    setShowRoleModal(true);
  };

  const togglePredefinedRole = (roleId) => {
    setSelectedPredefinedRoles(prev => 
      prev.includes(roleId) 
        ? prev.filter(id => id !== roleId)
        : [...prev, roleId]
    );
  };

  const selectAllRolesInCategory = (category) => {
    const categoryIds = CARGOS_POR_CATEGORIA[category].map(c => c.id);
    const allSelected = categoryIds.every(id => selectedPredefinedRoles.includes(id));
    
    if (allSelected) {
      setSelectedPredefinedRoles(prev => prev.filter(id => !categoryIds.includes(id)));
    } else {
      setSelectedPredefinedRoles(prev => [...new Set([...prev, ...categoryIds])]);
    }
  };

  const addPredefinedRoles = async () => {
    if (selectedPredefinedRoles.length === 0) {
      toast.error('Selecione pelo menos um cargo');
      return;
    }

    const existingNames = structure.roles.map(r => r.name.toLowerCase().trim());
    const rolesToAdd = CARGOS_PREDEFINIDOS.filter(c => 
      selectedPredefinedRoles.includes(c.id) && 
      !existingNames.includes(c.name.toLowerCase().trim())
    );

    if (rolesToAdd.length === 0) {
      toast.info('Todos os cargos selecionados já existem');
      setShowRoleModal(false);
      setSelectedPredefinedRoles([]);
      return;
    }

    try {
      for (const role of rolesToAdd) {
        await axios.post(
          `${API}/api/nr1/company/${companyId}/roles`,
          { name: role.name, employee_count: 0 },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
      
      toast.success(`${rolesToAdd.length} cargo(s) adicionado(s)!`);
      setShowRoleModal(false);
      setSelectedPredefinedRoles([]);
      fetchStructure(companyId);
    } catch (error) {
      console.error('Error adding roles:', error);
      toast.error('Erro ao adicionar cargos');
    }
  };

  const addItem = async (type) => {
    const data = newItems[type];
    if (!data.name.trim()) {
      toast.error('Digite um nome');
      return;
    }

    try {
      const endpoint = type === 'department' ? 'departments' :
                       type === 'shift' ? 'shifts' :
                       type === 'role' ? 'roles' : 
                       type === 'team' ? 'teams' : 'units';
      
      const payload = { name: data.name };
      if (type !== 'unit') {
        payload.employee_count = parseInt(data.employee_count) || 0;
      }
      if (type === 'team' && data.department_id) {
        payload.department_id = data.department_id;
      }
      
      await axios.post(
        `${API}/api/nr1/company/${companyId}/${endpoint}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const labels = { department: 'Setor', shift: 'Turno', role: 'Cargo', unit: 'Unidade', team: 'Equipe' };
      toast.success(`${labels[type]} criado!`);
      setNewItems({ 
        ...newItems, 
        [type]: type === 'unit' ? { name: '' } : type === 'team' ? { name: '', department_id: '', employee_count: '' } : { name: '', employee_count: '' }
      });
      fetchStructure(companyId);
      fetchPrivacySettings(companyId);
    } catch (error) {
      toast.error('Erro ao criar item');
    }
  };

  const removeItem = async (type, id) => {
    try {
      const endpoint = type === 'department' ? 'departments' :
                       type === 'shift' ? 'shifts' :
                       type === 'role' ? 'roles' :
                       type === 'team' ? 'teams' : 'units';
      
      await axios.delete(
        `${API}/api/nr1/company/${companyId}/${endpoint}/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Item removido');
      fetchStructure(companyId);
      fetchPrivacySettings(companyId);
    } catch (error) {
      toast.error('Erro ao remover item');
    }
  };

  const openEditModal = (type, item) => {
    setEditModal({ open: true, type, item });
    setEditData({ 
      name: item.name, 
      employee_count: item.employee_count || '',
      responsavel: item.responsavel || { nome: '', cpf: '', email: '' }
    });
  };

  const saveEdit = async () => {
    try {
      const endpoint = editModal.type === 'department' ? 'departments' :
                       editModal.type === 'shift' ? 'shifts' :
                       editModal.type === 'role' ? 'roles' : 
                       editModal.type === 'team' ? 'teams' : 'units';
      
      const payload = { name: editData.name };
      if (editModal.type !== 'unit') {
        payload.employee_count = parseInt(editData.employee_count) || 0;
      }
      
      // Adicionar responsável se for departamento
      if (editModal.type === 'department' && editData.responsavel?.nome) {
        payload.responsavel = editData.responsavel;
      }
      
      await axios.put(
        `${API}/api/nr1/company/${companyId}/${endpoint}/${editModal.item.id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Atualizado com sucesso!');
      setEditModal({ open: false, type: '', item: null });
      fetchStructure(companyId);
      fetchPrivacySettings(companyId);
    } catch (error) {
      toast.error('Erro ao atualizar');
    }
  };

  // CSV Import functions
  const downloadTemplate = async (type) => {
    try {
      window.open(`${API}/api/nr1/company/${companyId}/import/template?type=${type}`, '_blank');
    } catch (error) {
      toast.error('Erro ao baixar template');
    }
  };

  const handleFileImport = async (event, type) => {
    const file = event.target.files[0];
    if (!file) return;

    setImporting(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await axios.post(
        `${API}/api/nr1/company/${companyId}/import/${type}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      if (res.data.imported_count > 0) {
        toast.success(`${res.data.imported_count} itens importados!`);
      }
      
      if (res.data.warnings?.length > 0) {
        res.data.warnings.forEach(w => toast.warning(w));
      }
      
      if (res.data.errors?.length > 0) {
        res.data.errors.forEach(e => toast.error(e));
      }

      setImportModal({ open: false, type: '' });
      fetchStructure(companyId);
      fetchPrivacySettings(companyId);
    } catch (error) {
      toast.error('Erro ao importar arquivo');
    } finally {
      setImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const renderItemList = (type, items, label, Icon, required = false, showEmployeeCount = false, allowImport = false) => {
    // Mapeia tipo para campo do colaborador
    const fieldMapping = {
      department: 'setor',
      shift: 'turno',
      role: 'cargo'
    };
    const fieldName = fieldMapping[type];
    
    // Calcula total dinamicamente se temos colaboradores
    const getDynamicCount = (item) => {
      if (!colaboradores.length || !fieldName) return item.employee_count || 0;
      // Conta colaboradores que têm este setor/turno/cargo (pelo ID ou nome)
      return colaboradores.filter(c => 
        c[fieldName] === item.name || 
        c[fieldName] === item.id ||
        c[`${fieldName}_id`] === item.id ||
        c[`${fieldName}_id`] === item.name
      ).length;
    };
    
    // Total real de colaboradores em cada categoria
    const totalEmployees = showEmployeeCount && colaboradores.length > 0
      ? items.reduce((sum, item) => sum + getDynamicCount(item), 0)
      : items.reduce((sum, item) => sum + (item.employee_count || 0), 0);
    
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Icon className="w-5 h-5" />
                {label}
                {required && <span className="text-red-500 text-sm">*obrigatório</span>}
              </CardTitle>
              <CardDescription>
                {type === 'department' && 'Setores ou departamentos da empresa para segmentação'}
                {type === 'shift' && 'Turnos de trabalho (Manhã, Tarde, Noite, etc.)'}
                {type === 'role' && 'Categorias macro de cargos (Operacional, Administrativo, Liderança)'}
                {type === 'unit' && 'Unidades ou filiais (opcional)'}
                {type === 'team' && 'Equipes dentro dos setores (opcional)'}
                {showEmployeeCount && (
                  <span className="ml-2 text-teal-600 font-medium">
                    • Total: {colaboradores.length > 0 ? colaboradores.length : totalEmployees} colaboradores cadastrados
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {type === 'department' && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={openSectorModal}
                  className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700"
                  data-testid="select-sectors-btn"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Selecionar da Lista
                </Button>
              )}
              {type === 'role' && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={openRoleModal}
                  className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700"
                  data-testid="select-roles-btn"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Selecionar da Lista
                </Button>
              )}
              {allowImport && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setImportModal({ open: true, type })}
                  className="flex items-center gap-2"
                  data-testid={`import-${type}-btn`}
                >
                  <Upload className="w-4 h-4" />
                  Importar CSV
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Add new item */}
            <div className="flex gap-2">
              <Input
                placeholder={`Nome do ${label.toLowerCase().slice(0, -1)}...`}
                value={newItems[type].name}
                onChange={(e) => setNewItems({ 
                  ...newItems, 
                  [type]: { ...newItems[type], name: e.target.value }
                })}
                className="flex-1"
                data-testid={`input-${type}-name`}
              />
              <Button onClick={() => addItem(type)} size="icon" data-testid={`add-${type}-btn`}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {/* List items */}
            {items.length === 0 ? (
              <p className="text-slate-500 text-sm py-4 text-center">
                Nenhum item cadastrado. {required && 'Cadastre pelo menos um para continuar.'}
              </p>
            ) : (
              <div className="space-y-2">
                {[...items].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')).map((item) => {
                  const dynamicCount = getDynamicCount(item);
                  return (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className="font-medium">{item.name}</span>
                          {showEmployeeCount && (
                            <span className="text-sm text-teal-600 bg-teal-100 px-2 py-0.5 rounded font-medium">
                              {dynamicCount} colaborador{dynamicCount !== 1 ? 'es' : ''}
                            </span>
                          )}
                        </div>
                        {/* Mostrar responsável se for departamento */}
                        {type === 'department' && item.responsavel?.nome && (
                          <div className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            Chefe: <span className="font-medium text-slate-700">{item.responsavel.nome}</span>
                            {item.responsavel.email && <span className="text-slate-400">({item.responsavel.email})</span>}
                          </div>
                        )}
                        {type === 'department' && !item.responsavel?.nome && (
                          <div className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Sem chefe definido - clique em editar para atribuir
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(type, item)}
                          className="text-slate-500 hover:text-slate-700"
                          data-testid={`edit-${type}-${item.id}`}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(type, item.id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          data-testid={`delete-${type}-${item.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  // Configuração completa: setor, turno E cargo obrigatórios
  const isConfigComplete = structure.departments.length > 0 && 
                           structure.shifts.length > 0 && 
                           structure.roles.length > 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/empresa" className="text-slate-500 hover:text-slate-700">
                ← Voltar
              </Link>
              <h1 className="text-xl font-bold text-slate-900">Configurações da Empresa</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Microenterprise Alert */}
        {privacySettings.microenterprise_suggested && (
          <Alert className="mb-6 border-amber-200 bg-amber-50">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <AlertTitle className="text-amber-800">Modo Microempresa Sugerido</AlertTitle>
            <AlertDescription className="text-amber-700">
              Sua empresa tem {privacySettings.total_employees} colaboradores. Para preservar o anonimato,
              recomendamos ativar o "Modo Somente Agregado" nas configurações de privacidade abaixo.
            </AlertDescription>
          </Alert>
        )}

        {/* Info Banner */}
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start gap-3">
            <Users className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-medium text-blue-800">Cadastre o total de colaboradores</p>
              <p className="text-sm text-blue-600">
                Informe quantos colaboradores há em cada setor, turno e cargo para acompanhar 
                a taxa de participação nas campanhas (ex: "15 de 30 responderam - 50%").
              </p>
            </div>
          </div>
        </div>

        <Tabs defaultValue="departments" className="space-y-6">
          <TabsList className="grid grid-cols-5 w-full">
            <TabsTrigger value="departments" className="flex items-center gap-2" data-testid="tab-departments">
              <Building2 className="w-4 h-4" />
              <span className="hidden sm:inline">Setores</span>
              {structure.departments.length > 0 && (
                <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full text-xs">
                  {structure.departments.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="shifts" className="flex items-center gap-2" data-testid="tab-shifts">
              <Clock className="w-4 h-4" />
              <span className="hidden sm:inline">Turnos</span>
              {structure.shifts.length > 0 && (
                <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full text-xs">
                  {structure.shifts.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="roles" className="flex items-center gap-2" data-testid="tab-roles">
              <Briefcase className="w-4 h-4" />
              <span className="hidden sm:inline">Cargos</span>
              {structure.roles.length > 0 && (
                <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full text-xs">
                  {structure.roles.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="units" className="flex items-center gap-2" data-testid="tab-units">
              <MapPin className="w-4 h-4" />
              <span className="hidden sm:inline">Unidades</span>
            </TabsTrigger>
            <TabsTrigger value="privacy" className="flex items-center gap-2" data-testid="tab-privacy">
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Privacidade</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="departments">
            {renderItemList('department', structure.departments, 'Setores', Building2, true, true, true)}
          </TabsContent>

          <TabsContent value="shifts">
            {renderItemList('shift', structure.shifts, 'Turnos', Clock, true, true, true)}
          </TabsContent>

          <TabsContent value="roles">
            {renderItemList('role', structure.roles, 'Cargos', Briefcase, true, true, true)}
          </TabsContent>

          <TabsContent value="units">
            {renderItemList('unit', structure.units, 'Unidades', MapPin, false, false, false)}
          </TabsContent>

          <TabsContent value="privacy">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="w-5 h-5" />
                  Configurações de Privacidade (k-anonimato)
                </CardTitle>
                <CardDescription>
                  Configure as regras de privacidade para proteger o anonimato dos colaboradores nos relatórios.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* N_MIN Setting */}
                <div className="space-y-2">
                  <Label htmlFor="n_min" className="text-base font-medium">
                    Mínimo de respostas para exibir detalhes (N_MIN)
                  </Label>
                  <div className="flex items-center gap-4">
                    <Input
                      id="n_min"
                      type="number"
                      min="1"
                      max="20"
                      value={privacySettings.n_min}
                      onChange={(e) => setPrivacySettings({ ...privacySettings, n_min: parseInt(e.target.value) || 5 })}
                      className="w-24"
                      data-testid="input-n-min"
                    />
                    <span className="text-sm text-slate-500">respostas</span>
                  </div>
                  <p className="text-sm text-slate-500">
                    Relatórios por setor/turno/cargo só serão exibidos se tiverem pelo menos este número de respostas.
                    Valor recomendado: 5.
                  </p>
                </div>

                {/* Microenterprise Mode */}
                <div className="space-y-2 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="microenterprise_mode" className="text-base font-medium">
                        Modo Somente Agregado (Microempresa)
                      </Label>
                      <p className="text-sm text-slate-500">
                        Quando ativo, exibe apenas o resultado geral da empresa, sem detalhamento por setor/turno/cargo.
                      </p>
                    </div>
                    <Switch
                      id="microenterprise_mode"
                      checked={privacySettings.microenterprise_mode}
                      onCheckedChange={(checked) => setPrivacySettings({ ...privacySettings, microenterprise_mode: checked })}
                      data-testid="switch-microenterprise"
                    />
                  </div>
                </div>

                {/* Microenterprise Threshold */}
                <div className="space-y-2">
                  <Label htmlFor="microenterprise_threshold" className="text-base font-medium">
                    Limiar para sugerir modo microempresa
                  </Label>
                  <div className="flex items-center gap-4">
                    <Input
                      id="microenterprise_threshold"
                      type="number"
                      min="5"
                      max="50"
                      value={privacySettings.microenterprise_threshold}
                      onChange={(e) => setPrivacySettings({ ...privacySettings, microenterprise_threshold: parseInt(e.target.value) || 10 })}
                      className="w-24"
                      data-testid="input-microenterprise-threshold"
                    />
                    <span className="text-sm text-slate-500">colaboradores</span>
                  </div>
                  <p className="text-sm text-slate-500">
                    Se a empresa tiver menos colaboradores que este número, será sugerido ativar o modo somente agregado.
                  </p>
                </div>

                {/* Current Status */}
                <div className="pt-4 border-t">
                  <div className="flex items-center gap-2 mb-2">
                    <Info className="w-4 h-4 text-blue-600" />
                    <span className="font-medium text-slate-700">Status Atual</span>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-lg space-y-2">
                    <p className="text-sm">
                      <span className="text-slate-500">Total de colaboradores cadastrados:</span>{' '}
                      <span className="font-medium">{privacySettings.total_employees}</span>
                    </p>
                    <p className="text-sm">
                      <span className="text-slate-500">Classificação:</span>{' '}
                      <span className={`font-medium ${privacySettings.is_microenterprise ? 'text-amber-600' : 'text-green-600'}`}>
                        {privacySettings.is_microenterprise ? 'Microempresa' : 'Empresa regular'}
                      </span>
                    </p>
                    <p className="text-sm">
                      <span className="text-slate-500">Modo atual:</span>{' '}
                      <span className="font-medium">
                        {privacySettings.microenterprise_mode ? 'Somente agregado' : 'Detalhado com k-anonimato'}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Save Button */}
                <div className="pt-4">
                  <Button 
                    onClick={savePrivacySettings} 
                    disabled={savingPrivacy}
                    className="w-full"
                    data-testid="save-privacy-btn"
                  >
                    {savingPrivacy ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Salvando...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Salvar Configurações de Privacidade
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Edit Modal */}
      <Dialog open={editModal.open} onOpenChange={(open) => !open && setEditModal({ open: false, type: '', item: null })}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar {editModal.type === 'department' ? 'Setor' : editModal.type === 'shift' ? 'Turno' : editModal.type === 'role' ? 'Cargo' : editModal.type === 'team' ? 'Equipe' : 'Unidade'}</DialogTitle>
            <DialogDescription>
              Atualize as informações abaixo
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="edit-name">Nome</Label>
              <Input
                id="edit-name"
                value={editData.name}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                data-testid="edit-name-input"
              />
            </div>
            {editModal.type !== 'unit' && (
              <div>
                <Label htmlFor="edit-count">Total de Colaboradores</Label>
                <Input
                  id="edit-count"
                  type="number"
                  min="0"
                  value={editData.employee_count}
                  onChange={(e) => setEditData({ ...editData, employee_count: e.target.value })}
                  placeholder="Ex: 30"
                  data-testid="edit-employee-count-input"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Informe quantos colaboradores pertencem a este grupo
                </p>
              </div>
            )}
            
            {/* Campos de Responsável - apenas para departamentos/setores */}
            {editModal.type === 'department' && (
              <div className="border-t pt-4 mt-4">
                <Label className="text-base font-semibold text-slate-700 flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4" />
                  Chefe de Departamento
                </Label>
                <p className="text-xs text-slate-500 mb-3">
                  Selecione o colaborador responsável por este setor. Ele receberá alertas, relatórios e planos de ação para assinatura.
                </p>
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="responsavel-select">Selecionar Colaborador</Label>
                    <select
                      id="responsavel-select"
                      className="w-full h-10 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      value={editData.responsavel?.colaborador_id || ''}
                      onChange={(e) => {
                        const colabId = e.target.value;
                        if (!colabId) {
                          setEditData({ ...editData, responsavel: { nome: '', cpf: '', email: '', colaborador_id: '' } });
                          return;
                        }
                        const colab = colaboradores.find(c => c.id === colabId);
                        if (colab) {
                          setEditData({
                            ...editData,
                            responsavel: {
                              nome: colab.nome,
                              cpf: colab.cpf || '',
                              email: colab.email || '',
                              colaborador_id: colab.id
                            }
                          });
                        }
                      }}
                      data-testid="edit-responsavel-select"
                    >
                      <option value="">-- Nenhum (remover responsável) --</option>
                      {colaboradores
                        .filter(c => !editModal.item?.id || c.setor_id === editModal.item.id || c.id === editData.responsavel?.colaborador_id)
                        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
                        .map(c => (
                          <option key={c.id} value={c.id}>
                            {c.nome} {c.cargo_nome ? `(${c.cargo_nome})` : ''} {c.setor_nome && c.setor_id !== editModal.item?.id ? `- ${c.setor_nome}` : ''}
                          </option>
                        ))
                      }
                    </select>
                  </div>
                  {editData.responsavel?.nome && (
                    <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg">
                      <p className="text-sm font-medium text-teal-800">{editData.responsavel.nome}</p>
                      <div className="flex gap-4 text-xs text-teal-600 mt-1">
                        {editData.responsavel.email && <span>{editData.responsavel.email}</span>}
                        {editData.responsavel.cpf && <span>CPF: {editData.responsavel.cpf}</span>}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditModal({ open: false, type: '', item: null })}>
              Cancelar
            </Button>
            <Button onClick={saveEdit} data-testid="save-edit-btn">
              <Save className="w-4 h-4 mr-2" />
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import CSV Modal */}
      <Dialog open={importModal.open} onOpenChange={(open) => !open && setImportModal({ open: false, type: '' })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5" />
              Importar {importModal.type === 'departments' ? 'Setores' : importModal.type === 'shifts' ? 'Turnos' : 'Cargos'} via CSV
            </DialogTitle>
            <DialogDescription>
              Faça upload de um arquivo CSV para importar múltiplos itens de uma vez.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-slate-50 p-4 rounded-lg space-y-2">
              <p className="text-sm font-medium text-slate-700">Formato do arquivo:</p>
              <p className="text-sm text-slate-600">
                O arquivo CSV deve ter as colunas separadas por ponto e vírgula (;):
              </p>
              <code className="block bg-slate-200 p-2 rounded text-xs">
                nome;quantidade_colaboradores<br/>
                Produção;50<br/>
                Administrativo;20
              </code>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => downloadTemplate(importModal.type)}
                className="flex-1"
                data-testid="download-template-btn"
              >
                <Download className="w-4 h-4 mr-2" />
                Baixar Template
              </Button>
            </div>

            <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center">
              <input
                type="file"
                accept=".csv"
                ref={fileInputRef}
                onChange={(e) => handleFileImport(e, importModal.type)}
                className="hidden"
                id="csv-upload"
              />
              <label htmlFor="csv-upload" className="cursor-pointer">
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-600">
                  {importing ? 'Importando...' : 'Clique para selecionar o arquivo CSV'}
                </p>
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportModal({ open: false, type: '' })}>
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Seleção de Setores Pré-definidos */}
      <Dialog open={showSectorModal} onOpenChange={setShowSectorModal}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-teal-600" />
              Selecionar Setores da Empresa
            </DialogTitle>
            <DialogDescription>
              Marque os setores que existem na sua empresa. Você pode selecionar por categoria ou individualmente.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-6">
            {/* Info */}
            <Alert className="bg-blue-50 border-blue-200">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                Setores já cadastrados serão ignorados. Você pode adicionar setores personalizados depois usando o campo "Nome do setor".
              </AlertDescription>
            </Alert>
            
            {/* Setores por categoria */}
            {Object.entries(SETORES_POR_CATEGORIA).map(([category, sectors]) => {
              const allSelected = sectors.every(s => selectedPredefinedSectors.includes(s.id));
              const someSelected = sectors.some(s => selectedPredefinedSectors.includes(s.id));
              
              return (
                <div key={category} className="space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`category-${category}`}
                        checked={allSelected}
                        onCheckedChange={() => selectAllInCategory(category)}
                        className={someSelected && !allSelected ? 'opacity-50' : ''}
                      />
                      <label 
                        htmlFor={`category-${category}`}
                        className="font-semibold text-slate-700 cursor-pointer"
                      >
                        {category}
                      </label>
                      <span className="text-xs text-slate-500">
                        ({sectors.filter(s => selectedPredefinedSectors.includes(s.id)).length}/{sectors.length})
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => selectAllInCategory(category)}
                      className="text-teal-600 hover:text-teal-700 text-xs"
                    >
                      {allSelected ? 'Desmarcar todos' : 'Selecionar todos'}
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 pl-6">
                    {sectors.map(sector => {
                      const isSelected = selectedPredefinedSectors.includes(sector.id);
                      const alreadyExists = structure.departments.some(d => 
                        d.name.toLowerCase() === sector.name.toLowerCase()
                      );
                      
                      return (
                        <div 
                          key={sector.id} 
                          className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                            alreadyExists 
                              ? 'bg-slate-100 opacity-50' 
                              : isSelected 
                                ? 'bg-teal-50 border border-teal-200' 
                                : 'hover:bg-slate-50'
                          }`}
                        >
                          <Checkbox
                            id={sector.id}
                            checked={isSelected}
                            onCheckedChange={() => togglePredefinedSector(sector.id)}
                            disabled={alreadyExists}
                          />
                          <label 
                            htmlFor={sector.id}
                            className={`text-sm cursor-pointer flex-1 ${
                              alreadyExists ? 'line-through text-slate-400' : ''
                            }`}
                          >
                            {sector.name}
                            {alreadyExists && (
                              <span className="ml-2 text-xs text-green-600">(já existe)</span>
                            )}
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          
          <DialogFooter className="flex items-center justify-between border-t pt-4">
            <div className="text-sm text-slate-600">
              <span className="font-medium text-teal-600">{selectedPredefinedSectors.length}</span> setor(es) selecionado(s)
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowSectorModal(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={addPredefinedSectors}
                className="bg-teal-600 hover:bg-teal-700"
                disabled={selectedPredefinedSectors.length === 0}
                data-testid="add-selected-sectors-btn"
              >
                <Check className="w-4 h-4 mr-2" />
                Adicionar Selecionados
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Seleção de Cargos */}
      <Dialog open={showRoleModal} onOpenChange={setShowRoleModal}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-teal-600" />
              Selecionar Cargos da Empresa
            </DialogTitle>
            <DialogDescription>
              Marque os cargos que existem na sua empresa. Você pode selecionar por categoria ou individualmente.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-6">
            {/* Info */}
            <Alert className="bg-blue-50 border-blue-200">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                Cargos já cadastrados serão ignorados. Você pode adicionar cargos personalizados depois usando o campo "Nome do cargo".
              </AlertDescription>
            </Alert>
            
            {/* Cargos por categoria */}
            {Object.entries(CARGOS_POR_CATEGORIA).map(([category, roles]) => {
              const allSelected = roles.every(r => selectedPredefinedRoles.includes(r.id));
              const someSelected = roles.some(r => selectedPredefinedRoles.includes(r.id));
              
              return (
                <div key={category} className="space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`role-category-${category}`}
                        checked={allSelected}
                        onCheckedChange={() => selectAllRolesInCategory(category)}
                        className={someSelected && !allSelected ? 'opacity-50' : ''}
                      />
                      <label 
                        htmlFor={`role-category-${category}`}
                        className="font-semibold text-slate-700 cursor-pointer"
                      >
                        {category}
                      </label>
                      <span className="text-xs text-slate-500">
                        ({roles.filter(r => selectedPredefinedRoles.includes(r.id)).length}/{roles.length})
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => selectAllRolesInCategory(category)}
                      className="text-teal-600 hover:text-teal-700 text-xs"
                    >
                      {allSelected ? 'Desmarcar todos' : 'Selecionar todos'}
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 pl-6">
                    {roles.map(role => {
                      const isSelected = selectedPredefinedRoles.includes(role.id);
                      const alreadyExists = structure.roles.some(r => 
                        r.name.toLowerCase() === role.name.toLowerCase()
                      );
                      
                      return (
                        <div 
                          key={role.id} 
                          className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                            alreadyExists 
                              ? 'bg-slate-100 opacity-50' 
                              : isSelected 
                                ? 'bg-teal-50 border border-teal-200' 
                                : 'hover:bg-slate-50'
                          }`}
                        >
                          <Checkbox
                            id={role.id}
                            checked={isSelected}
                            onCheckedChange={() => togglePredefinedRole(role.id)}
                            disabled={alreadyExists}
                          />
                          <label 
                            htmlFor={role.id}
                            className={`text-sm cursor-pointer flex-1 ${
                              alreadyExists ? 'line-through text-slate-400' : ''
                            }`}
                          >
                            {role.name}
                            {alreadyExists && (
                              <span className="ml-2 text-xs text-green-600">(já existe)</span>
                            )}
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          
          <DialogFooter className="flex items-center justify-between border-t pt-4">
            <div className="text-sm text-slate-600">
              <span className="font-medium text-teal-600">{selectedPredefinedRoles.length}</span> cargo(s) selecionado(s)
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowRoleModal(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={addPredefinedRoles}
                className="bg-teal-600 hover:bg-teal-700"
                disabled={selectedPredefinedRoles.length === 0}
                data-testid="add-selected-roles-btn"
              >
                <Check className="w-4 h-4 mr-2" />
                Adicionar Selecionados
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EmpresaConfiguracoes;

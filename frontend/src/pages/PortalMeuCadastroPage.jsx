import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  User, ArrowLeft, Save, Phone, Mail, MapPin, Calendar,
  Building2, Clock, Shield, Loader2, AlertCircle, CheckCircle2, 
  Edit2, X, FileText, AlertTriangle, Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import axios from 'axios';
import { NR1Logo } from '@/components/NR1Logo';

const API = process.env.REACT_APP_BACKEND_URL;

// Campos obrigatórios para cadastro completo
const CAMPOS_OBRIGATORIOS = [
  'nome_completo',
  'cpf',
  'celular',
  'data_nascimento',
  'cep',
  'rua',
  'numero',
  'cidade_residencia',
  'estado'
];

const ESTADOS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

const TURNOS = [
  { value: 'manha', label: 'Manhã (06h-14h)' },
  { value: 'tarde', label: 'Tarde (14h-22h)' },
  { value: 'noite', label: 'Noite (22h-06h)' },
  { value: 'comercial', label: 'Comercial (08h-18h)' },
  { value: 'flexivel', label: 'Flexível' }
];

const PARENTESCOS_EMERGENCIA = [
  'Cônjuge', 'Pai', 'Mãe', 'Filho(a)', 'Irmão(ã)', 'Amigo(a)', 'Outro'
];

// Componente de campo com indicador de obrigatório
function CampoObrigatorio({ children, label, obrigatorio = false, preenchido = false }) {
  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        {label}
        {obrigatorio && (
          preenchido ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
          ) : (
            <span className="text-red-500 text-sm">*</span>
          )
        )}
      </Label>
      {children}
    </div>
  );
}

// Formatar CPF
function formatCPF(value) {
  const numbers = value.replace(/\D/g, '').slice(0, 11);
  if (numbers.length <= 3) return numbers;
  if (numbers.length <= 6) return `${numbers.slice(0, 3)}.${numbers.slice(3)}`;
  if (numbers.length <= 9) return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`;
  return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9)}`;
}

// Formatar CEP
function formatCEP(value) {
  const numbers = value.replace(/\D/g, '').slice(0, 8);
  if (numbers.length <= 5) return numbers;
  return `${numbers.slice(0, 5)}-${numbers.slice(5)}`;
}

// Formatar telefone
function formatPhone(value) {
  const numbers = value.replace(/\D/g, '').slice(0, 11);
  if (numbers.length <= 2) return `(${numbers}`;
  if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
  return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
}

export default function PortalMeuCadastroPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  
  // Form data com todos os campos
  const [formData, setFormData] = useState({
    nome_completo: '',
    cpf: '',
    celular: '',
    data_nascimento: '',
    turno: '',
    // Endereço
    cep: '',
    rua: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade_residencia: '',
    estado: '',
    // Contato de emergência
    contato_emergencia_nome: '',
    contato_emergencia_telefone: '',
    contato_emergencia_parentesco: ''
  });

  // Calcular status do cadastro
  const statusCadastro = useMemo(() => {
    const camposPreenchidos = CAMPOS_OBRIGATORIOS.filter(campo => {
      const valor = formData[campo];
      return valor && valor.toString().trim() !== '';
    });
    
    const percentual = Math.round((camposPreenchidos.length / CAMPOS_OBRIGATORIOS.length) * 100);
    const completo = percentual === 100;
    
    return {
      percentual,
      completo,
      camposPreenchidos: camposPreenchidos.length,
      totalCampos: CAMPOS_OBRIGATORIOS.length,
      camposFaltando: CAMPOS_OBRIGATORIOS.filter(campo => !formData[campo] || formData[campo].toString().trim() === '')
    };
  }, [formData]);

  useEffect(() => {
    loadCadastro();
  }, []);

  const loadCadastro = async () => {
    const storedData = localStorage.getItem('portal_colaborador');
    const token = localStorage.getItem('portal_token');
    
    if (!storedData || !token) {
      navigate('/portal-colaborador');
      return;
    }
    
    try {
      const data = JSON.parse(storedData);
      
      const res = await axios.get(
        `${API}/api/portal-colaborador/meu-cadastro/${data.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setColaborador(res.data.colaborador);
      
      // Preencher form com dados existentes
      const c = res.data.colaborador;
      setFormData({
        nome_completo: c.nome_completo || '',
        cpf: c.cpf || '',
        celular: c.celular || '',
        data_nascimento: c.data_nascimento || '',
        turno: c.turno || '',
        cep: c.cep || '',
        rua: c.rua || c.endereco || '',
        numero: c.numero || '',
        complemento: c.complemento || '',
        bairro: c.bairro || '',
        cidade_residencia: c.cidade_residencia || '',
        estado: c.estado || '',
        contato_emergencia_nome: c.contato_emergencia_nome || '',
        contato_emergencia_telefone: c.contato_emergencia_telefone || '',
        contato_emergencia_parentesco: c.contato_emergencia_parentesco || ''
      });
      
    } catch (error) {
      console.error('Erro ao carregar cadastro:', error);
      toast.error('Erro ao carregar dados do cadastro');
    } finally {
      setLoading(false);
    }
  };

  // Buscar endereço pelo CEP
  const buscarCep = async (cep) => {
    const cepLimpo = cep.replace(/\D/g, '');
    if (cepLimpo.length !== 8) return;
    
    setBuscandoCep(true);
    try {
      const res = await axios.get(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      if (!res.data.erro) {
        setFormData(prev => ({
          ...prev,
          rua: res.data.logradouro || prev.rua,
          bairro: res.data.bairro || prev.bairro,
          cidade_residencia: res.data.localidade || prev.cidade_residencia,
          estado: res.data.uf || prev.estado
        }));
        toast.success('Endereço encontrado!');
      } else {
        toast.error('CEP não encontrado');
      }
    } catch (error) {
      toast.error('Erro ao buscar CEP');
    } finally {
      setBuscandoCep(false);
    }
  };

  const handleSave = async () => {
    // Validar campos obrigatórios
    if (!statusCadastro.completo) {
      toast.error(`Preencha os campos obrigatórios: ${statusCadastro.camposFaltando.join(', ')}`);
      return;
    }
    
    setSaving(true);
    try {
      const token = localStorage.getItem('portal_token');
      
      const res = await axios.put(
        `${API}/api/portal-colaborador/meu-cadastro/${colaborador.id}`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setColaborador(res.data.colaborador);
      setEditMode(false);
      toast.success('Cadastro atualizado com sucesso!');
      
      // Atualizar localStorage
      const storedData = JSON.parse(localStorage.getItem('portal_colaborador'));
      localStorage.setItem('portal_colaborador', JSON.stringify({
        ...storedData,
        nome_completo: formData.nome_completo || storedData.nome_completo,
        celular: formData.celular || storedData.celular
      }));
      
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error(error.response?.data?.detail || 'Erro ao salvar alterações');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    const c = colaborador;
    setFormData({
      nome_completo: c.nome_completo || '',
      cpf: c.cpf || '',
      celular: c.celular || '',
      data_nascimento: c.data_nascimento || '',
      turno: c.turno || '',
      cep: c.cep || '',
      rua: c.rua || c.endereco || '',
      numero: c.numero || '',
      complemento: c.complemento || '',
      bairro: c.bairro || '',
      cidade_residencia: c.cidade_residencia || '',
      estado: c.estado || '',
      contato_emergencia_nome: c.contato_emergencia_nome || '',
      contato_emergencia_telefone: c.contato_emergencia_telefone || '',
      contato_emergencia_parentesco: c.contato_emergencia_parentesco || ''
    });
    setEditMode(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    try {
      // Para datas no formato YYYY-MM-DD, adicionar T12:00:00 para evitar problemas de timezone
      if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
      }
      return new Date(dateString).toLocaleDateString('pt-BR');
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600 mx-auto mb-3" />
          <p className="text-slate-600">Carregando cadastro...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="meu-cadastro-page">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/portal-colaborador/home">
                <Button variant="ghost" size="sm" className="text-slate-600 px-2">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <h1 className="text-lg font-semibold text-slate-900">Meu Cadastro</h1>
            </div>
            <NR1Logo size="sm" textColor="text-slate-900" />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 pb-24">
        {/* Card de Status do Cadastro */}
        <Card className={`mb-6 border-2 ${statusCadastro.completo ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-full ${statusCadastro.completo ? 'bg-green-100' : 'bg-amber-100'}`}>
                {statusCadastro.completo ? (
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-amber-600" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className={`font-semibold ${statusCadastro.completo ? 'text-green-800' : 'text-amber-800'}`}>
                    {statusCadastro.completo ? 'Cadastro Completo' : 'Cadastro Incompleto'}
                  </h3>
                  <Badge variant={statusCadastro.completo ? 'default' : 'secondary'} className={statusCadastro.completo ? 'bg-green-600' : 'bg-amber-600 text-white'}>
                    {statusCadastro.percentual}%
                  </Badge>
                </div>
                <Progress 
                  value={statusCadastro.percentual} 
                  className={`h-2 ${statusCadastro.completo ? 'bg-green-200' : 'bg-amber-200'}`}
                />
                <p className={`text-sm mt-2 ${statusCadastro.completo ? 'text-green-700' : 'text-amber-700'}`}>
                  {statusCadastro.completo 
                    ? 'Seus dados estão completos. Você está apto para adesão aos benefícios.'
                    : `${statusCadastro.camposPreenchidos} de ${statusCadastro.totalCampos} campos obrigatórios preenchidos`
                  }
                </p>
                {!statusCadastro.completo && !editMode && (
                  <Button 
                    size="sm" 
                    className="mt-3 bg-amber-600 hover:bg-amber-700"
                    onClick={() => setEditMode(true)}
                  >
                    <Edit2 className="w-4 h-4 mr-2" />
                    Completar Cadastro
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Perfil Header */}
        <Card className="mb-6 overflow-hidden">
          <div className="bg-gradient-to-r from-teal-600 to-teal-500 p-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/20 backdrop-blur flex items-center justify-center border-3 border-white/30">
                <User className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
              </div>
              <div className="flex-1 min-w-0 text-white">
                <h2 className="text-xl sm:text-2xl font-bold truncate">{formData.nome_completo || 'Colaborador'}</h2>
                <p className="text-teal-100 flex items-center gap-2 mt-1 text-sm">
                  <Building2 className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{colaborador?.empresa} • {colaborador?.cidade}</span>
                </p>
                <p className="text-teal-100 flex items-center gap-2 mt-1 text-sm">
                  <Mail className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{colaborador?.email}</span>
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Formulário Principal */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="w-5 h-5 text-teal-600" />
                Dados Pessoais
              </CardTitle>
              <CardDescription>
                Campos com <span className="text-red-500">*</span> são obrigatórios
              </CardDescription>
            </div>
            {!editMode ? (
              <Button 
                variant="outline" 
                onClick={() => setEditMode(true)}
                data-testid="btn-editar-cadastro"
              >
                <Edit2 className="w-4 h-4 mr-2" />
                Editar
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  <X className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">Cancelar</span>
                </Button>
                <Button 
                  size="sm"
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-teal-600 hover:bg-teal-700"
                  data-testid="btn-salvar-cadastro"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin sm:mr-2" />
                  ) : (
                    <Save className="w-4 h-4 sm:mr-2" />
                  )}
                  <span className="hidden sm:inline">Salvar</span>
                </Button>
              </div>
            )}
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Dados Pessoais */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CampoObrigatorio 
                label="Nome Completo" 
                obrigatorio 
                preenchido={!!formData.nome_completo}
              >
                {editMode ? (
                  <Input
                    value={formData.nome_completo}
                    onChange={(e) => setFormData({...formData, nome_completo: e.target.value})}
                    placeholder="Seu nome completo"
                    data-testid="input-nome"
                  />
                ) : (
                  <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.nome_completo || '-'}</p>
                )}
              </CampoObrigatorio>

              <CampoObrigatorio 
                label="CPF" 
                obrigatorio 
                preenchido={!!formData.cpf}
              >
                {editMode ? (
                  <Input
                    value={formData.cpf}
                    onChange={(e) => setFormData({...formData, cpf: formatCPF(e.target.value)})}
                    placeholder="000.000.000-00"
                    maxLength={14}
                    data-testid="input-cpf"
                  />
                ) : (
                  <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.cpf || '-'}</p>
                )}
              </CampoObrigatorio>

              <CampoObrigatorio 
                label="Telefone / WhatsApp" 
                obrigatorio 
                preenchido={!!formData.celular}
              >
                {editMode ? (
                  <Input
                    value={formData.celular}
                    onChange={(e) => setFormData({...formData, celular: formatPhone(e.target.value)})}
                    placeholder="(00) 00000-0000"
                    maxLength={15}
                    data-testid="input-celular"
                  />
                ) : (
                  <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md flex items-center gap-2">
                    <Phone className="w-4 h-4 text-slate-400" />
                    {formData.celular || '-'}
                  </p>
                )}
              </CampoObrigatorio>

              <CampoObrigatorio 
                label="Data de Nascimento" 
                obrigatorio 
                preenchido={!!formData.data_nascimento}
              >
                {editMode ? (
                  <Input
                    type="date"
                    value={formData.data_nascimento}
                    onChange={(e) => setFormData({...formData, data_nascimento: e.target.value})}
                    data-testid="input-nascimento"
                  />
                ) : (
                  <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    {formatDate(formData.data_nascimento)}
                  </p>
                )}
              </CampoObrigatorio>

              <div className="space-y-2 sm:col-span-2">
                <Label>E-mail (não editável)</Label>
                <p className="text-slate-500 py-2 px-3 bg-slate-100 rounded-md flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-400" />
                  {colaborador?.email}
                </p>
              </div>
            </div>

            {/* Endereço */}
            <div className="pt-4 border-t">
              <h3 className="font-medium text-slate-900 mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-600" />
                Endereço
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CampoObrigatorio 
                  label="CEP" 
                  obrigatorio 
                  preenchido={!!formData.cep}
                >
                  {editMode ? (
                    <div className="relative">
                      <Input
                        value={formData.cep}
                        onChange={(e) => {
                          const cep = formatCEP(e.target.value);
                          setFormData({...formData, cep});
                          if (cep.replace(/\D/g, '').length === 8) {
                            buscarCep(cep);
                          }
                        }}
                        placeholder="00000-000"
                        maxLength={9}
                        data-testid="input-cep"
                      />
                      {buscandoCep && (
                        <Loader2 className="w-4 h-4 animate-spin absolute right-3 top-3 text-teal-600" />
                      )}
                    </div>
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.cep || '-'}</p>
                  )}
                </CampoObrigatorio>

                <CampoObrigatorio 
                  label="Rua / Logradouro" 
                  obrigatorio 
                  preenchido={!!formData.rua}
                >
                  {editMode ? (
                    <Input
                      value={formData.rua}
                      onChange={(e) => setFormData({...formData, rua: e.target.value})}
                      placeholder="Nome da rua"
                      data-testid="input-rua"
                    />
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.rua || '-'}</p>
                  )}
                </CampoObrigatorio>

                <CampoObrigatorio 
                  label="Número" 
                  obrigatorio 
                  preenchido={!!formData.numero}
                >
                  {editMode ? (
                    <Input
                      value={formData.numero}
                      onChange={(e) => setFormData({...formData, numero: e.target.value})}
                      placeholder="123"
                      data-testid="input-numero"
                    />
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.numero || '-'}</p>
                  )}
                </CampoObrigatorio>

                <div className="space-y-2">
                  <Label>Complemento</Label>
                  {editMode ? (
                    <Input
                      value={formData.complemento}
                      onChange={(e) => setFormData({...formData, complemento: e.target.value})}
                      placeholder="Apto, Bloco, etc."
                      data-testid="input-complemento"
                    />
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.complemento || '-'}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Bairro</Label>
                  {editMode ? (
                    <Input
                      value={formData.bairro}
                      onChange={(e) => setFormData({...formData, bairro: e.target.value})}
                      placeholder="Nome do bairro"
                      data-testid="input-bairro"
                    />
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.bairro || '-'}</p>
                  )}
                </div>

                <CampoObrigatorio 
                  label="Cidade" 
                  obrigatorio 
                  preenchido={!!formData.cidade_residencia}
                >
                  {editMode ? (
                    <Input
                      value={formData.cidade_residencia}
                      onChange={(e) => setFormData({...formData, cidade_residencia: e.target.value})}
                      placeholder="Nome da cidade"
                      data-testid="input-cidade"
                    />
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.cidade_residencia || '-'}</p>
                  )}
                </CampoObrigatorio>

                <CampoObrigatorio 
                  label="Estado (UF)" 
                  obrigatorio 
                  preenchido={!!formData.estado}
                >
                  {editMode ? (
                    <Select 
                      value={formData.estado} 
                      onValueChange={(v) => setFormData({...formData, estado: v})}
                    >
                      <SelectTrigger data-testid="select-estado">
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {ESTADOS.map(uf => (
                          <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.estado || '-'}</p>
                  )}
                </CampoObrigatorio>
              </div>
            </div>

            {/* Informações de Trabalho */}
            <div className="pt-4 border-t">
              <h3 className="font-medium text-slate-900 mb-4 flex items-center gap-2">
                <Clock className="w-4 h-4 text-teal-600" />
                Informações de Trabalho
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Turno de Trabalho</Label>
                  {editMode ? (
                    <Select 
                      value={formData.turno} 
                      onValueChange={(v) => setFormData({...formData, turno: v})}
                    >
                      <SelectTrigger data-testid="select-turno">
                        <SelectValue placeholder="Selecione o turno" />
                      </SelectTrigger>
                      <SelectContent>
                        {TURNOS.map(t => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {TURNOS.find(t => t.value === formData.turno)?.label || formData.turno || '-'}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Contato de Emergência */}
            <div className="pt-4 border-t">
              <h3 className="font-medium text-slate-900 mb-4 flex items-center gap-2">
                <Shield className="w-4 h-4 text-red-500" />
                Contato de Emergência
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Nome do Contato</Label>
                  {editMode ? (
                    <Input
                      value={formData.contato_emergencia_nome}
                      onChange={(e) => setFormData({...formData, contato_emergencia_nome: e.target.value})}
                      placeholder="Nome completo"
                      data-testid="input-emergencia-nome"
                    />
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.contato_emergencia_nome || '-'}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Telefone</Label>
                  {editMode ? (
                    <Input
                      value={formData.contato_emergencia_telefone}
                      onChange={(e) => setFormData({...formData, contato_emergencia_telefone: formatPhone(e.target.value)})}
                      placeholder="(00) 00000-0000"
                      maxLength={15}
                      data-testid="input-emergencia-tel"
                    />
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.contato_emergencia_telefone || '-'}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Parentesco</Label>
                  {editMode ? (
                    <Select 
                      value={formData.contato_emergencia_parentesco} 
                      onValueChange={(v) => setFormData({...formData, contato_emergencia_parentesco: v})}
                    >
                      <SelectTrigger data-testid="select-emergencia-parentesco">
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {PARENTESCOS_EMERGENCIA.map(p => (
                          <SelectItem key={p} value={p}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-slate-700 py-2 px-3 bg-slate-50 rounded-md">{formData.contato_emergencia_parentesco || '-'}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Info de registro */}
            <div className="pt-4 border-t">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-sm text-slate-500 gap-2">
                <span>Cadastro criado em: {formatDate(colaborador?.created_at)}</span>
                <span>Última atualização: {formatDate(colaborador?.updated_at)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Botão Salvar Fixo no Mobile (quando em modo edição) */}
      {editMode && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 sm:hidden z-50 shadow-lg">
          <div className="flex gap-3 max-w-3xl mx-auto">
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={handleCancel}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button 
              className="flex-1 bg-teal-600 hover:bg-teal-700"
              onClick={handleSave}
              disabled={saving}
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Salvar Alterações
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

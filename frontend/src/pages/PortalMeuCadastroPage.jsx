import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  User, ArrowLeft, Save, Phone, Mail, MapPin, Calendar,
  Building2, Clock, Users, Shield, Heart, Award, Loader2,
  AlertCircle, CheckCircle2, Edit2, X, Camera
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import axios from 'axios';
import { NR1Logo } from '@/components/NR1Logo';

const API = process.env.REACT_APP_BACKEND_URL;

const TURNOS = [
  { value: 'manha', label: 'Manhã (06h-14h)' },
  { value: 'tarde', label: 'Tarde (14h-22h)' },
  { value: 'noite', label: 'Noite (22h-06h)' },
  { value: 'comercial', label: 'Comercial (08h-18h)' },
  { value: 'flexivel', label: 'Flexível' }
];

const ESTADOS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

const PARENTESCOS_EMERGENCIA = [
  'Cônjuge', 'Pai', 'Mãe', 'Filho(a)', 'Irmão(ã)', 'Amigo(a)', 'Outro'
];

export default function PortalMeuCadastroPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [familiares, setFamiliares] = useState([]);
  const [certificados, setCertificados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  
  // Form data
  const [formData, setFormData] = useState({
    nome_completo: '',
    celular: '',
    turno: '',
    data_nascimento: '',
    endereco: '',
    cidade_residencia: '',
    estado: '',
    cep: '',
    contato_emergencia_nome: '',
    contato_emergencia_telefone: '',
    contato_emergencia_parentesco: ''
  });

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
      setFamiliares(res.data.familiares || []);
      setCertificados(res.data.certificados || []);
      
      // Preencher form com dados existentes
      const c = res.data.colaborador;
      setFormData({
        nome_completo: c.nome_completo || '',
        celular: c.celular || '',
        turno: c.turno || '',
        data_nascimento: c.data_nascimento || '',
        endereco: c.endereco || '',
        cidade_residencia: c.cidade_residencia || '',
        estado: c.estado || '',
        cep: c.cep || '',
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

  const handleSave = async () => {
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
    // Restaurar dados originais
    const c = colaborador;
    setFormData({
      nome_completo: c.nome_completo || '',
      celular: c.celular || '',
      turno: c.turno || '',
      data_nascimento: c.data_nascimento || '',
      endereco: c.endereco || '',
      cidade_residencia: c.cidade_residencia || '',
      estado: c.estado || '',
      cep: c.cep || '',
      contato_emergencia_nome: c.contato_emergencia_nome || '',
      contato_emergencia_telefone: c.contato_emergencia_telefone || '',
      contato_emergencia_parentesco: c.contato_emergencia_parentesco || ''
    });
    setEditMode(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    try {
      return new Date(dateString).toLocaleDateString('pt-BR');
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="meu-cadastro-page">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/portal-colaborador/home">
                <Button variant="ghost" size="sm" className="text-slate-600">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Voltar
                </Button>
              </Link>
              <div className="h-6 w-px bg-slate-200" />
              <h1 className="text-lg font-semibold text-slate-900">Meu Cadastro</h1>
            </div>
            <NR1Logo size="sm" textColor="text-slate-900" />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <Tabs defaultValue="dados" className="space-y-6">
          <TabsList className="bg-white shadow-sm">
            <TabsTrigger value="dados" className="gap-2">
              <User className="w-4 h-4" />
              Dados Pessoais
            </TabsTrigger>
            <TabsTrigger value="familiares" className="gap-2">
              <Heart className="w-4 h-4" />
              Familiares ({familiares.length})
            </TabsTrigger>
            <TabsTrigger value="certificados" className="gap-2">
              <Award className="w-4 h-4" />
              Certificados ({certificados.length})
            </TabsTrigger>
          </TabsList>

          {/* Tab: Dados Pessoais */}
          <TabsContent value="dados" className="space-y-6">
            {/* Card de perfil com foto */}
            <Card className="overflow-hidden">
              <div className="bg-gradient-to-r from-teal-600 to-teal-500 p-6">
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <div className="w-24 h-24 rounded-full bg-white/20 backdrop-blur flex items-center justify-center border-4 border-white/30">
                      {colaborador?.foto_url ? (
                        <img 
                          src={colaborador.foto_url} 
                          alt="Foto" 
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <User className="w-12 h-12 text-white" />
                      )}
                    </div>
                  </div>
                  <div className="flex-1 text-white">
                    <h2 className="text-2xl font-bold">{colaborador?.nome_completo}</h2>
                    <p className="text-teal-100 flex items-center gap-2 mt-1">
                      <Building2 className="w-4 h-4" />
                      {colaborador?.empresa} • {colaborador?.cidade}
                    </p>
                    <p className="text-teal-100 flex items-center gap-2 mt-1">
                      <Mail className="w-4 h-4" />
                      {colaborador?.email}
                    </p>
                  </div>
                  <Badge 
                    className={`${
                      colaborador?.status === 'aprovado' 
                        ? 'bg-green-500 text-white' 
                        : 'bg-yellow-500 text-white'
                    }`}
                  >
                    {colaborador?.status === 'aprovado' ? 'Ativo' : colaborador?.status}
                  </Badge>
                </div>
              </div>
            </Card>

            {/* Formulário de dados */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Informações Pessoais</CardTitle>
                  <CardDescription>
                    Mantenha seus dados atualizados para melhor comunicação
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
                      onClick={handleCancel}
                      disabled={saving}
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancelar
                    </Button>
                    <Button 
                      onClick={handleSave}
                      disabled={saving}
                      className="bg-teal-600 hover:bg-teal-700"
                      data-testid="btn-salvar-cadastro"
                    >
                      {saving ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4 mr-2" />
                      )}
                      Salvar
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Dados básicos */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nome Completo</Label>
                    {editMode ? (
                      <Input
                        value={formData.nome_completo}
                        onChange={(e) => setFormData({...formData, nome_completo: e.target.value})}
                        data-testid="input-nome"
                      />
                    ) : (
                      <p className="text-slate-700 py-2">{colaborador?.nome_completo || '-'}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Celular / WhatsApp</Label>
                    {editMode ? (
                      <Input
                        value={formData.celular}
                        onChange={(e) => setFormData({...formData, celular: e.target.value})}
                        placeholder="(11) 99999-9999"
                        data-testid="input-celular"
                      />
                    ) : (
                      <p className="text-slate-700 py-2 flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-400" />
                        {colaborador?.celular || '-'}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Data de Nascimento</Label>
                    {editMode ? (
                      <Input
                        type="date"
                        value={formData.data_nascimento}
                        onChange={(e) => setFormData({...formData, data_nascimento: e.target.value})}
                        data-testid="input-nascimento"
                      />
                    ) : (
                      <p className="text-slate-700 py-2 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        {formatDate(colaborador?.data_nascimento)}
                      </p>
                    )}
                  </div>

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
                      <p className="text-slate-700 py-2 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-slate-400" />
                        {TURNOS.find(t => t.value === colaborador?.turno)?.label || colaborador?.turno || '-'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Endereço */}
                <div className="pt-4 border-t">
                  <h3 className="font-medium text-slate-900 mb-4 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-teal-600" />
                    Endereço
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2 md:col-span-2">
                      <Label>Endereço Completo</Label>
                      {editMode ? (
                        <Input
                          value={formData.endereco}
                          onChange={(e) => setFormData({...formData, endereco: e.target.value})}
                          placeholder="Rua, número, complemento"
                          data-testid="input-endereco"
                        />
                      ) : (
                        <p className="text-slate-700 py-2">{colaborador?.endereco || '-'}</p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Cidade</Label>
                      {editMode ? (
                        <Input
                          value={formData.cidade_residencia}
                          onChange={(e) => setFormData({...formData, cidade_residencia: e.target.value})}
                          data-testid="input-cidade"
                        />
                      ) : (
                        <p className="text-slate-700 py-2">{colaborador?.cidade_residencia || '-'}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Estado</Label>
                      {editMode ? (
                        <Select 
                          value={formData.estado} 
                          onValueChange={(v) => setFormData({...formData, estado: v})}
                        >
                          <SelectTrigger data-testid="select-estado">
                            <SelectValue placeholder="UF" />
                          </SelectTrigger>
                          <SelectContent>
                            {ESTADOS.map(uf => (
                              <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <p className="text-slate-700 py-2">{colaborador?.estado || '-'}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>CEP</Label>
                      {editMode ? (
                        <Input
                          value={formData.cep}
                          onChange={(e) => setFormData({...formData, cep: e.target.value})}
                          placeholder="00000-000"
                          data-testid="input-cep"
                        />
                      ) : (
                        <p className="text-slate-700 py-2">{colaborador?.cep || '-'}</p>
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
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Nome do Contato</Label>
                      {editMode ? (
                        <Input
                          value={formData.contato_emergencia_nome}
                          onChange={(e) => setFormData({...formData, contato_emergencia_nome: e.target.value})}
                          data-testid="input-emergencia-nome"
                        />
                      ) : (
                        <p className="text-slate-700 py-2">{colaborador?.contato_emergencia_nome || '-'}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Telefone</Label>
                      {editMode ? (
                        <Input
                          value={formData.contato_emergencia_telefone}
                          onChange={(e) => setFormData({...formData, contato_emergencia_telefone: e.target.value})}
                          placeholder="(11) 99999-9999"
                          data-testid="input-emergencia-tel"
                        />
                      ) : (
                        <p className="text-slate-700 py-2">{colaborador?.contato_emergencia_telefone || '-'}</p>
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
                        <p className="text-slate-700 py-2">{colaborador?.contato_emergencia_parentesco || '-'}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Info de registro */}
                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between text-sm text-slate-500">
                    <span>Cadastro criado em: {formatDate(colaborador?.created_at)}</span>
                    <span>Última atualização: {formatDate(colaborador?.updated_at)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Familiares */}
          <TabsContent value="familiares">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-500" />
                  Familiares Vinculados
                </CardTitle>
                <CardDescription>
                  Familiares cadastrados para benefícios como telemedicina
                </CardDescription>
              </CardHeader>
              <CardContent>
                {familiares.length === 0 ? (
                  <Alert>
                    <Users className="w-4 h-4" />
                    <AlertDescription>
                      Você ainda não possui familiares cadastrados. 
                      Cadastre-os na página inicial do portal para acesso aos benefícios de telemedicina.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-4">
                    {familiares.map((familiar, idx) => (
                      <div 
                        key={familiar.id || idx}
                        className="flex items-center justify-between p-4 bg-slate-50 rounded-lg"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                            <Heart className="w-6 h-6 text-red-500" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{familiar.nome_completo}</p>
                            <p className="text-sm text-slate-500">
                              {familiar.parentesco} • {formatDate(familiar.data_nascimento)}
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-green-600 border-green-200">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Aprovado
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab: Certificados */}
          <TabsContent value="certificados">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  Meus Certificados
                </CardTitle>
                <CardDescription>
                  Certificados de treinamentos e capacitações completadas
                </CardDescription>
              </CardHeader>
              <CardContent>
                {certificados.length === 0 ? (
                  <Alert>
                    <Award className="w-4 h-4" />
                    <AlertDescription>
                      Você ainda não possui certificados. Complete treinamentos para receber seus certificados.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {certificados.map((cert, idx) => (
                      <div 
                        key={cert.id || idx}
                        className="p-4 border rounded-lg hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                            <Award className="w-5 h-5 text-amber-600" />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-slate-900">{cert.titulo}</p>
                            <p className="text-sm text-slate-500">{cert.categoria}</p>
                            <p className="text-xs text-slate-400 mt-1">
                              Emitido em: {formatDate(cert.emitido_em)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

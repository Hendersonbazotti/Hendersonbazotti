import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { 
  Heart, Users, Plus, Trash2, CheckCircle2, Clock, 
  AlertTriangle, ArrowLeft, User, Calendar, Phone,
  Mail, MapPin, Edit2, Save, X, FileText, Download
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
import { Badge } from "@/components/ui/badge";

const API = process.env.REACT_APP_BACKEND_URL;

const RELATIONSHIP_OPTIONS = [
  { value: 'conjuge', label: 'Cônjuge' },
  { value: 'filho', label: 'Filho(a)' },
  { value: 'pai', label: 'Pai' },
  { value: 'mae', label: 'Mãe' },
  { value: 'outro', label: 'Outro' }
];

const PRICE_PER_FAMILY_MEMBER = 29.90;

function PortalColaborador() {
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [employee, setEmployee] = useState(null);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [addModal, setAddModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  
  const [formData, setFormData] = useState({
    nome_completo: '',
    cpf: '',
    data_nascimento: '',
    parentesco: '',
    telefone: '',
    email: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const [employeeRes, familyRes, requestsRes] = await Promise.all([
        axios.get(`${API}/api/colaborador/me`, { headers }),
        axios.get(`${API}/api/colaborador/family-members`, { headers }),
        axios.get(`${API}/api/colaborador/family-requests`, { headers })
      ]);
      
      setEmployee(employeeRes.data);
      setFamilyMembers(familyRes.data || []);
      setPendingRequests(requestsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const formatCPF = (value) => {
    const numbers = value.replace(/\D/g, '').slice(0, 11);
    return numbers
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})/, '$1-$2');
  };

  const formatPhone = (value) => {
    const numbers = value.replace(/\D/g, '').slice(0, 11);
    if (numbers.length <= 10) {
      return numbers.replace(/(\d{2})(\d{4})(\d)/, '($1) $2-$3');
    }
    return numbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let formattedValue = value;
    
    if (name === 'cpf') {
      formattedValue = formatCPF(value);
    } else if (name === 'telefone') {
      formattedValue = formatPhone(value);
    }
    
    setFormData(prev => ({ ...prev, [name]: formattedValue }));
  };

  const handleAddFamily = async () => {
    if (!formData.nome_completo || !formData.cpf || !formData.data_nascimento || !formData.parentesco) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    setProcessing(true);
    try {
      await axios.post(
        `${API}/api/colaborador/family-request`,
        {
          ...formData,
          cpf: formData.cpf.replace(/\D/g, '')
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Solicitação enviada! O RH será notificado para aprovação.');
      setAddModal(false);
      setFormData({
        nome_completo: '',
        cpf: '',
        data_nascimento: '',
        parentesco: '',
        telefone: '',
        email: ''
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar solicitação');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelRequest = async (requestId) => {
    try {
      await axios.delete(
        `${API}/api/colaborador/family-request/${requestId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Solicitação cancelada');
      fetchData();
    } catch (error) {
      toast.error('Erro ao cancelar solicitação');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/dashboard/colaborador" className="text-slate-400 hover:text-slate-600">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div className="flex items-center gap-2">
                <Heart className="h-6 w-6 text-rose-500" />
                <h1 className="text-xl font-bold text-slate-900">Portal do Colaborador</h1>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Welcome Card */}
        <Card className="mb-6 bg-gradient-to-r from-teal-500 to-blue-600 text-white border-0">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                <User className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-xl font-bold">{employee?.name || user?.name}</h2>
                <p className="text-white/80">{employee?.email || user?.email}</p>
                <Badge className="mt-2 bg-white/20">
                  Telemedicina Ativa
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="mb-6 bg-blue-50 border-blue-200">
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <Heart className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium text-blue-900">Adicione seus familiares ao plano</h3>
                <p className="text-sm text-blue-700 mt-1">
                  Você pode incluir cônjuge, filhos e pais no plano de telemedicina.
                  O valor de <strong>R$ {PRICE_PER_FAMILY_MEMBER.toFixed(2)}/mês por pessoa</strong> será 
                  descontado em folha de pagamento após aprovação do RH.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Family Members */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-900">Familiares no Plano</h3>
          <Button onClick={() => setAddModal(true)} data-testid="add-family-btn">
            <Plus className="h-4 w-4 mr-2" />
            Adicionar Familiar
          </Button>
        </div>

        {familyMembers.length === 0 && pendingRequests.length === 0 ? (
          <Card className="bg-slate-100">
            <CardContent className="py-8 text-center">
              <Users className="h-12 w-12 text-slate-400 mx-auto mb-3" />
              <p className="text-slate-600">Nenhum familiar cadastrado ainda</p>
              <p className="text-sm text-slate-500 mt-1">
                Clique em "Adicionar Familiar" para incluir dependentes no plano
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Active Family Members */}
            {familyMembers.map((member) => (
              <Card key={member.id}>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center">
                        <User className="h-6 w-6 text-teal-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{member.nome_completo}</p>
                        <p className="text-sm text-slate-500">
                          {RELATIONSHIP_OPTIONS.find(r => r.value === member.parentesco)?.label || member.parentesco}
                        </p>
                      </div>
                    </div>
                    <Badge className="bg-green-100 text-green-800">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Ativo
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Pending Requests */}
            {pendingRequests.map((request) => (
              <Card key={request.id} className="border-yellow-200 bg-yellow-50">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                        <Clock className="h-6 w-6 text-yellow-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{request.nome_completo}</p>
                        <p className="text-sm text-slate-500">
                          {RELATIONSHIP_OPTIONS.find(r => r.value === request.parentesco)?.label || request.parentesco}
                        </p>
                        <p className="text-xs text-yellow-700 mt-1">Aguardando aprovação do RH</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-yellow-100 text-yellow-800">
                        <Clock className="h-3 w-3 mr-1" />
                        Pendente
                      </Badge>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleCancelRequest(request.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Monthly Cost Summary */}
        {(familyMembers.length > 0 || pendingRequests.length > 0) && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-base">Resumo de Desconto em Folha</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {familyMembers.map((member) => (
                  <div key={member.id} className="flex justify-between text-sm">
                    <span className="text-slate-600">{member.nome_completo}</span>
                    <span className="font-medium">R$ {PRICE_PER_FAMILY_MEMBER.toFixed(2)}</span>
                  </div>
                ))}
                {pendingRequests.map((request) => (
                  <div key={request.id} className="flex justify-between text-sm text-yellow-700">
                    <span>{request.nome_completo} (pendente)</span>
                    <span>R$ {PRICE_PER_FAMILY_MEMBER.toFixed(2)}</span>
                  </div>
                ))}
                <div className="border-t pt-2 mt-2">
                  <div className="flex justify-between font-semibold">
                    <span>Total mensal</span>
                    <span>R$ {((familyMembers.length + pendingRequests.length) * PRICE_PER_FAMILY_MEMBER).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Add Family Member Modal */}
      <Dialog open={addModal} onOpenChange={setAddModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-rose-500" />
              Adicionar Familiar
            </DialogTitle>
            <DialogDescription>
              Preencha os dados do familiar para solicitar inclusão no plano
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label>Nome Completo *</Label>
              <Input
                name="nome_completo"
                value={formData.nome_completo}
                onChange={handleChange}
                placeholder="Nome completo do familiar"
                data-testid="family-name-input"
              />
            </div>
            
            <div>
              <Label>CPF *</Label>
              <Input
                name="cpf"
                value={formData.cpf}
                onChange={handleChange}
                placeholder="000.000.000-00"
                data-testid="family-cpf-input"
              />
            </div>
            
            <div>
              <Label>Data de Nascimento *</Label>
              <Input
                name="data_nascimento"
                type="date"
                value={formData.data_nascimento}
                onChange={handleChange}
                data-testid="family-birthdate-input"
              />
            </div>
            
            <div>
              <Label>Parentesco *</Label>
              <Select 
                value={formData.parentesco} 
                onValueChange={(v) => setFormData(prev => ({ ...prev, parentesco: v }))}
              >
                <SelectTrigger data-testid="family-relationship-select">
                  <SelectValue placeholder="Selecione o parentesco" />
                </SelectTrigger>
                <SelectContent>
                  {RELATIONSHIP_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Telefone</Label>
              <Input
                name="telefone"
                value={formData.telefone}
                onChange={handleChange}
                placeholder="(00) 00000-0000"
              />
            </div>
            
            <div>
              <Label>Email</Label>
              <Input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="email@exemplo.com"
              />
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-sm text-amber-800">
                <AlertTriangle className="h-4 w-4 inline mr-1" />
                <strong>Custo:</strong> R$ {PRICE_PER_FAMILY_MEMBER.toFixed(2)}/mês (desconto em folha)
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddModal(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleAddFamily} 
              disabled={processing}
              data-testid="submit-family-btn"
            >
              {processing ? 'Enviando...' : 'Solicitar Inclusão'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default PortalColaborador;

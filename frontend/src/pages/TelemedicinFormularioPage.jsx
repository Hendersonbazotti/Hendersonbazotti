import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Heart, Phone, Mail, User, Building, Calendar, Shield, 
  CheckCircle2, Loader2, AlertCircle, Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const API = process.env.REACT_APP_BACKEND_URL;

function TelemedicinFormularioPage() {
  const { empresaId } = useParams();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [empresaInfo, setEmpresaInfo] = useState(null);
  const [error, setError] = useState(null);
  
  const [formData, setFormData] = useState({
    nome_completo: '',
    cpf: '',
    data_nascimento: '',
    telefone: '',
    email: '',
    setor: '',
    cargo: '',
    possui_plano_saude: false,
    nome_plano_saude: '',
    condicoes_preexistentes: '',
    medicamentos_uso_continuo: '',
    contato_emergencia_nome: '',
    contato_emergencia_telefone: ''
  });

  useEffect(() => {
    loadEmpresaInfo();
  }, [empresaId]);

  const loadEmpresaInfo = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/api/telemedicina-fila/formulario/${empresaId}/info`);
      setEmpresaInfo(response.data);
    } catch (err) {
      console.error('Erro ao carregar info:', err);
      setError('Empresa não encontrada ou link inválido');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const formatCPF = (value) => {
    const numbers = value.replace(/\D/g, '');
    return numbers
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
      .slice(0, 14);
  };

  const formatPhone = (value) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 10) {
      return numbers
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{4})(\d)/, '$1-$2');
    }
    return numbers
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2')
      .slice(0, 15);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.nome_completo || !formData.telefone) {
      toast.error('Preencha nome e telefone');
      return;
    }
    
    try {
      setSubmitting(true);
      
      const response = await axios.post(
        `${API}/api/telemedicina-fila/formulario/${empresaId}`,
        formData
      );
      
      setSubmitted(true);
      toast.success(response.data.message);
    } catch (err) {
      console.error('Erro ao enviar:', err);
      toast.error(err.response?.data?.detail || 'Erro ao enviar formulário');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-red-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-800 mb-2">Link Inválido</h2>
            <p className="text-slate-600">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-800 mb-2">Cadastro Enviado!</h2>
            <p className="text-slate-600">
              Seu cadastro foi enviado com sucesso para o RH da {empresaInfo?.empresa_nome}.
              Em breve você terá acesso à telemedicina.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white py-8 px-4" data-testid="telemedicina-formulario-page">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-teal-100 rounded-full mb-4">
            <Heart className="h-8 w-8 text-teal-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Cadastro Telemedicina</h1>
          <p className="text-slate-600 mt-2">{empresaInfo?.empresa_nome}</p>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Preencha seus dados</CardTitle>
            <CardDescription>
              Todas as informações são confidenciais e serão usadas apenas para seu atendimento médico.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Dados Pessoais */}
              <div className="space-y-4">
                <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Dados Pessoais
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label htmlFor="nome">Nome Completo *</Label>
                    <Input
                      id="nome"
                      value={formData.nome_completo}
                      onChange={(e) => handleChange('nome_completo', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="cpf">CPF</Label>
                    <Input
                      id="cpf"
                      value={formData.cpf}
                      onChange={(e) => handleChange('cpf', formatCPF(e.target.value))}
                      placeholder="000.000.000-00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="nascimento">Data de Nascimento</Label>
                    <Input
                      id="nascimento"
                      type="date"
                      value={formData.data_nascimento}
                      onChange={(e) => handleChange('data_nascimento', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Contato */}
              <div className="space-y-4">
                <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Contato
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="telefone">Telefone/WhatsApp *</Label>
                    <Input
                      id="telefone"
                      value={formData.telefone}
                      onChange={(e) => handleChange('telefone', formatPhone(e.target.value))}
                      placeholder="(00) 00000-0000"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">E-mail</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder="seu@email.com"
                    />
                  </div>
                </div>
              </div>

              {/* Dados Profissionais */}
              <div className="space-y-4">
                <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                  <Building className="h-4 w-4" />
                  Dados Profissionais
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="setor">Setor</Label>
                    <Input
                      id="setor"
                      value={formData.setor}
                      onChange={(e) => handleChange('setor', e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="cargo">Cargo</Label>
                    <Input
                      id="cargo"
                      value={formData.cargo}
                      onChange={(e) => handleChange('cargo', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Dados de Saúde */}
              <div className="space-y-4">
                <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Informações de Saúde
                </h3>
                
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="plano"
                    checked={formData.possui_plano_saude}
                    onCheckedChange={(checked) => handleChange('possui_plano_saude', checked)}
                  />
                  <Label htmlFor="plano" className="cursor-pointer">
                    Possuo plano de saúde
                  </Label>
                </div>
                
                {formData.possui_plano_saude && (
                  <div>
                    <Label htmlFor="nome_plano">Nome do Plano</Label>
                    <Input
                      id="nome_plano"
                      value={formData.nome_plano_saude}
                      onChange={(e) => handleChange('nome_plano_saude', e.target.value)}
                    />
                  </div>
                )}
                
                <div>
                  <Label htmlFor="condicoes">Condições de saúde preexistentes</Label>
                  <Textarea
                    id="condicoes"
                    value={formData.condicoes_preexistentes}
                    onChange={(e) => handleChange('condicoes_preexistentes', e.target.value)}
                    placeholder="Ex: diabetes, hipertensão, etc. (opcional)"
                    rows={2}
                  />
                </div>
                
                <div>
                  <Label htmlFor="medicamentos">Medicamentos de uso contínuo</Label>
                  <Textarea
                    id="medicamentos"
                    value={formData.medicamentos_uso_continuo}
                    onChange={(e) => handleChange('medicamentos_uso_continuo', e.target.value)}
                    placeholder="Liste os medicamentos que você usa diariamente (opcional)"
                    rows={2}
                  />
                </div>
              </div>

              {/* Contato de Emergência */}
              <div className="space-y-4">
                <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  Contato de Emergência
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="emergencia_nome">Nome</Label>
                    <Input
                      id="emergencia_nome"
                      value={formData.contato_emergencia_nome}
                      onChange={(e) => handleChange('contato_emergencia_nome', e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="emergencia_tel">Telefone</Label>
                    <Input
                      id="emergencia_tel"
                      value={formData.contato_emergencia_telefone}
                      onChange={(e) => handleChange('contato_emergencia_telefone', formatPhone(e.target.value))}
                      placeholder="(00) 00000-0000"
                    />
                  </div>
                </div>
              </div>

              {/* Submit */}
              <Button 
                type="submit" 
                className="w-full bg-teal-600 hover:bg-teal-700"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Enviar Cadastro
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-xs text-slate-500 mt-6">
          Suas informações são protegidas e confidenciais.
          <br />
          NR-1 SOCIAL - Saúde Ocupacional Digital
        </p>
      </div>
    </div>
  );
}

export default TelemedicinFormularioPage;

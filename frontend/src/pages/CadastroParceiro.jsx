import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Building, User, Mail, Phone, MapPin, FileText, 
  CheckCircle, Loader2, ArrowLeft, Shield, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Lista completa de segmentos
const SEGMENTOS_PARCEIROS = [
  { id: 'engenheiro_sst', nome: 'Engenheiros de Segurança do Trabalho' },
  { id: 'empresa_sst', nome: 'Empresas de SST' },
  { id: 'consultoria_rh', nome: 'Consultorias de RH' },
  { id: 'advocacia_trabalhista', nome: 'Escritórios de Advocacia Trabalhista' },
  { id: 'corretora_seguros', nome: 'Corretoras de Seguros Empresariais' },
  { id: 'consultoria_iso', nome: 'Consultorias ISO' },
  { id: 'treinamentos', nome: 'Empresas de Treinamentos Corporativos' },
  { id: 'sindicato_empresarial', nome: 'Sindicatos Empresariais' },
  { id: 'sindicato_comercio', nome: 'Sindicato Comércio' },
  { id: 'sindicato_industria', nome: 'Sindicato Indústria' },
  { id: 'sindicato_transportes', nome: 'Sindicato Transportes' },
  { id: 'associacao_comercial', nome: 'Associações Comerciais' },
  { id: 'cdl', nome: 'CDL - Câmara de Dirigentes Lojistas' },
  { id: 'acic', nome: 'ACIC' },
  { id: 'acit', nome: 'ACIT' },
  { id: 'fenacon', nome: 'FENACON' },
  { id: 'franqueadora', nome: 'Franqueadoras' },
  { id: 'consultoria_esg', nome: 'Consultorias ESG e Governança' },
  { id: 'banco_fintech', nome: 'Bancos, Fintechs e Cooperativas PME' },
  { id: 'representante_b2b', nome: 'Consultores Comerciais / Representantes B2B' },
  { id: 'contabilidade', nome: 'Contabilidade / BPO' },
  { id: 'clinica_ocupacional', nome: 'Clínicas de Medicina Ocupacional' },
  { id: 'clinica_psicologia', nome: 'Clínicas de Psicologia' },
  { id: 'telemedicina', nome: 'Empresas de Telemedicina' },
];

const ESTADOS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
  'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
  'SP', 'SE', 'TO'
];

function CadastroParceiro() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  
  const segmentoParam = searchParams.get('segmento') || '';
  const codigoIndicador = searchParams.get('ref') || searchParams.get('rep') || '';
  
  const [formData, setFormData] = useState({
    // Dados da Empresa
    razao_social: '',
    nome_fantasia: '',
    cnpj: '',
    segmento: segmentoParam,
    
    // Endereço
    cidade: '',
    estado: '',
    
    // Contato
    email: '',
    telefone: '',
    
    // Responsável
    responsavel_nome: '',
    responsavel_cargo: '',
    
    // Senha
    senha: '',
    confirmar_senha: '',
    
    // Sobre
    descricao: '',
    
    // Indicador
    codigo_indicador: codigoIndicador
  });

  const formatCNPJ = (value) => {
    return value
      .replace(/\D/g, '')
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2')
      .substring(0, 18);
  };

  const formatPhone = (value) => {
    return value
      .replace(/\D/g, '')
      .replace(/^(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2')
      .substring(0, 15);
  };

  const handleChange = (field, value) => {
    if (field === 'cnpj') {
      value = formatCNPJ(value);
    } else if (field === 'telefone') {
      value = formatPhone(value);
    }
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validações
    if (!formData.razao_social || !formData.email || !formData.segmento) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    if (formData.senha !== formData.confirmar_senha) {
      toast.error('As senhas não conferem');
      return;
    }
    
    if (formData.senha.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres');
      return;
    }
    
    if (!acceptTerms) {
      toast.error('Você precisa aceitar os termos de uso');
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await axios.post(`${API}/parceiros/cadastro`, {
        razao_social: formData.razao_social,
        nome_fantasia: formData.nome_fantasia || formData.razao_social,
        cnpj: formData.cnpj,
        segmento: formData.segmento,
        cidade: formData.cidade,
        estado: formData.estado,
        email: formData.email,
        telefone: formData.telefone,
        responsavel_nome: formData.responsavel_nome,
        responsavel_cargo: formData.responsavel_cargo,
        senha: formData.senha,
        descricao: formData.descricao,
        codigo_indicador: formData.codigo_indicador
      });
      
      if (response.data.success) {
        setSuccess(true);
        toast.success('Cadastro realizado com sucesso!');
      }
    } catch (error) {
      console.error('Erro ao cadastrar:', error);
      const detail = error.response?.data?.detail;
      let errorMsg = 'Erro ao realizar cadastro';
      if (typeof detail === 'string') {
        errorMsg = detail;
      } else if (Array.isArray(detail)) {
        errorMsg = detail.map(e => e.msg || e.message || String(e)).join(', ');
      }
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center p-6">
        <Card className="bg-slate-800/50 border-slate-700 max-w-md w-full text-center p-8">
          <div className="bg-emerald-500/20 p-4 rounded-full w-fit mx-auto mb-6">
            <CheckCircle className="h-16 w-16 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">Cadastro Enviado!</h2>
          <p className="text-slate-400 mb-6">
            Seu cadastro foi enviado para análise. Nossa equipe entrará em contato em breve para ativar sua conta de parceiro.
          </p>
          <p className="text-slate-500 text-sm mb-8">
            Você receberá um email em <span className="text-white">{formData.email}</span> com as próximas instruções.
          </p>
          <Button 
            onClick={() => navigate('/login')}
            className="bg-indigo-600 hover:bg-indigo-700 w-full"
          >
            Ir para Login
          </Button>
        </Card>
      </div>
    );
  }

  const selectedSegmento = SEGMENTOS_PARCEIROS.find(s => s.id === formData.segmento);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/empresas-parceiras')}
            className="text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <div className="text-center">
            <p className="text-white font-bold">CONSULTA MÉDICO & GROUP COMPLIANCE NR-1</p>
            <p className="text-xs text-slate-400">Cadastro de Parceiro</p>
          </div>
          <div className="w-24"></div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        {/* Segmento Selecionado */}
        {selectedSegmento && (
          <div className="mb-8 text-center">
            <div className="inline-flex items-center gap-2 bg-indigo-500/20 border border-indigo-500/30 rounded-full px-6 py-2">
              <Shield className="h-5 w-5 text-indigo-400" />
              <span className="text-indigo-400 font-medium">{selectedSegmento.nome}</span>
            </div>
          </div>
        )}

        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-white flex items-center justify-center gap-2">
              <Sparkles className="h-6 w-6 text-indigo-400" />
              Cadastro de Empresa Parceira
            </CardTitle>
            <CardDescription className="text-slate-400">
              Preencha os dados abaixo para se tornar um parceiro oficial
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Dados da Empresa */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Building className="h-5 w-5 text-indigo-400" />
                  Dados da Empresa
                </h3>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-white">Razão Social *</Label>
                    <Input
                      value={formData.razao_social}
                      onChange={(e) => handleChange('razao_social', e.target.value)}
                      placeholder="Razão social completa"
                      className="bg-slate-900 border-slate-700 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-white">Nome Fantasia</Label>
                    <Input
                      value={formData.nome_fantasia}
                      onChange={(e) => handleChange('nome_fantasia', e.target.value)}
                      placeholder="Nome fantasia"
                      className="bg-slate-900 border-slate-700 text-white"
                    />
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-white">CNPJ</Label>
                    <Input
                      value={formData.cnpj}
                      onChange={(e) => handleChange('cnpj', e.target.value)}
                      placeholder="00.000.000/0000-00"
                      className="bg-slate-900 border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-white">Segmento *</Label>
                    <Select 
                      value={formData.segmento} 
                      onValueChange={(v) => handleChange('segmento', v)}
                    >
                      <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                        <SelectValue placeholder="Selecione o segmento" />
                      </SelectTrigger>
                      <SelectContent>
                        {SEGMENTOS_PARCEIROS.map(seg => (
                          <SelectItem key={seg.id} value={seg.id}>{seg.nome}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-white">Cidade *</Label>
                    <Input
                      value={formData.cidade}
                      onChange={(e) => handleChange('cidade', e.target.value)}
                      placeholder="Cidade"
                      className="bg-slate-900 border-slate-700 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-white">Estado *</Label>
                    <Select 
                      value={formData.estado} 
                      onValueChange={(v) => handleChange('estado', v)}
                    >
                      <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                        <SelectValue placeholder="UF" />
                      </SelectTrigger>
                      <SelectContent>
                        {ESTADOS_BRASIL.map(uf => (
                          <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Contato */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Mail className="h-5 w-5 text-indigo-400" />
                  Contato
                </h3>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-white">Email *</Label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder="email@empresa.com"
                      className="bg-slate-900 border-slate-700 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-white">Telefone *</Label>
                    <Input
                      value={formData.telefone}
                      onChange={(e) => handleChange('telefone', e.target.value)}
                      placeholder="(00) 00000-0000"
                      className="bg-slate-900 border-slate-700 text-white"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Responsável */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <User className="h-5 w-5 text-indigo-400" />
                  Responsável
                </h3>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-white">Nome do Responsável *</Label>
                    <Input
                      value={formData.responsavel_nome}
                      onChange={(e) => handleChange('responsavel_nome', e.target.value)}
                      placeholder="Nome completo"
                      className="bg-slate-900 border-slate-700 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-white">Cargo</Label>
                    <Input
                      value={formData.responsavel_cargo}
                      onChange={(e) => handleChange('responsavel_cargo', e.target.value)}
                      placeholder="Ex: Diretor, Gerente"
                      className="bg-slate-900 border-slate-700 text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Senha */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Shield className="h-5 w-5 text-indigo-400" />
                  Criar Senha de Acesso
                </h3>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-white">Senha *</Label>
                    <Input
                      type="password"
                      value={formData.senha}
                      onChange={(e) => handleChange('senha', e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="bg-slate-900 border-slate-700 text-white"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-white">Confirmar Senha *</Label>
                    <Input
                      type="password"
                      value={formData.confirmar_senha}
                      onChange={(e) => handleChange('confirmar_senha', e.target.value)}
                      placeholder="Digite novamente"
                      className="bg-slate-900 border-slate-700 text-white"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Descrição */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <FileText className="h-5 w-5 text-indigo-400" />
                  Sobre sua Empresa (opcional)
                </h3>
                
                <Textarea
                  value={formData.descricao}
                  onChange={(e) => handleChange('descricao', e.target.value)}
                  placeholder="Conte um pouco sobre sua empresa, clientes e como pretende indicar a plataforma..."
                  className="bg-slate-900 border-slate-700 text-white min-h-[100px]"
                />
              </div>

              {/* Termos */}
              <div className="flex items-start space-x-3 p-4 bg-slate-900/50 rounded-lg border border-slate-700">
                <Checkbox 
                  id="terms" 
                  checked={acceptTerms}
                  onCheckedChange={setAcceptTerms}
                  className="mt-1"
                />
                <div>
                  <label htmlFor="terms" className="text-sm text-slate-300 cursor-pointer">
                    Declaro que li e aceito os <a href="/termos" className="text-indigo-400 hover:underline">Termos de Uso</a> e 
                    a <a href="/privacidade" className="text-indigo-400 hover:underline">Política de Privacidade</a>. 
                    Entendo que meu cadastro será analisado e que receberei as instruções de acesso por email.
                  </label>
                </div>
              </div>

              {/* Código do Indicador */}
              {formData.codigo_indicador && (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                  <p className="text-sm text-emerald-400">
                    <CheckCircle className="h-4 w-4 inline mr-2" />
                    Você foi indicado por um parceiro. Código: <span className="font-mono font-bold">{formData.codigo_indicador}</span>
                  </p>
                </div>
              )}

              {/* Submit */}
              <Button 
                type="submit" 
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white py-6 text-lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-5 w-5 mr-2" />
                    Enviar Cadastro
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default CadastroParceiro;

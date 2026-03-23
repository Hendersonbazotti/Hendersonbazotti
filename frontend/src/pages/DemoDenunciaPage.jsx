import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, AlertTriangle, Eye, EyeOff, Send, Loader2,
  CheckCircle2, Lock, ArrowRight, ArrowLeft, ExternalLink,
  Play, Smartphone, MessageSquare, ClipboardList
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

const CATEGORIES = [
  { value: 'assedio_moral', label: 'Assédio moral' },
  { value: 'assedio_sexual', label: 'Assédio sexual' },
  { value: 'discriminacao', label: 'Discriminação' },
  { value: 'conflito_grave', label: 'Conflito grave / risco psicossocial' },
  { value: 'conduta_antietica', label: 'Conduta antiética / fraude' },
  { value: 'seguranca_ameacas', label: 'Segurança / ameaças' },
  { value: 'outros', label: 'Outros' },
];

const URGENCY = [
  { value: 'baixa', label: 'Baixa', color: 'bg-green-500' },
  { value: 'media', label: 'Média', color: 'bg-yellow-500' },
  { value: 'alta', label: 'Alta', color: 'bg-red-500' },
];

const DEMO_SCENARIOS = [
  {
    id: 'assedio_moral',
    title: 'Assédio Moral',
    category: 'assedio_moral',
    type: 'anonimo',
    urgency: 'alta',
    sector: 'Departamento Comercial',
    description: 'Venho relatar situação recorrente de assédio moral praticada pelo gestor do setor comercial. Há aproximadamente 3 meses, o supervisor tem adotado comportamentos humilhantes em reuniões de equipe, fazendo críticas públicas a funcionários específicos, usando tom de voz agressivo e fazendo comentários depreciativos sobre o desempenho individual na frente de colegas. Além disso, há cobranças de metas irreais com ameaças veladas de demissão. Diversos colegas já manifestaram desconforto, mas têm medo de retaliação.',
    involved_parties: 'Supervisor do setor comercial (nome omitido por segurança)',
  },
  {
    id: 'discriminacao',
    title: 'Discriminação',
    category: 'discriminacao',
    type: 'identificado',
    urgency: 'media',
    sector: 'Recursos Humanos',
    description: 'Gostaria de reportar situação de discriminação que tenho observado no processo seletivo interno. Percebi que candidatos de determinados grupos demográficos são sistematicamente preteridos para promoções, mesmo quando apresentam qualificações superiores. Há comentários inadequados feitos pela chefia sobre "perfil cultural" e "adequação à equipe" que parecem mascarar critérios discriminatórios. Tenho documentação de casos específicos que posso apresentar se necessário.',
    involved_parties: 'Gerente de RH e coordenador de recrutamento',
    name: 'Maria Silva',
    email: 'maria.silva.demo@teste.com',
    phone: '(11) 99999-0001',
  },
  {
    id: 'fraude',
    title: 'Fraude/Conduta Antiética',
    category: 'conduta_antietica',
    type: 'anonimo',
    urgency: 'alta',
    sector: 'Financeiro',
    description: 'Descobri irregularidades graves no departamento financeiro. Há indícios de que notas fiscais estão sendo superfaturadas em contratos com fornecedores específicos. Observei que valores de pagamento diferem significativamente dos valores originais dos contratos, e há um padrão de aprovações rápidas para determinados fornecedores sem a devida documentação. Tenho acesso a planilhas que comprovam as discrepâncias. A situação ocorre há pelo menos 6 meses.',
    involved_parties: 'Coordenador financeiro e analista de contas a pagar',
  },
  {
    id: 'seguranca',
    title: 'Segurança/Ameaças',
    category: 'seguranca_ameacas',
    type: 'identificado',
    urgency: 'alta',
    sector: 'Produção - Linha 3',
    description: 'Preciso relatar uma situação urgente de segurança no trabalho. O equipamento de proteção da linha de produção 3 está com defeito há semanas e a manutenção não foi realizada. Já houve dois incidentes menores que não foram registrados. A chefia está pressionando para manter a produção mesmo com os riscos evidentes. Temo que um acidente grave possa ocorrer a qualquer momento. Solicitei formalmente a manutenção mas fui ignorado.',
    involved_parties: 'Supervisor de produção e gerente industrial',
    name: 'João Santos',
    email: 'joao.santos.demo@teste.com',
    phone: '(11) 99999-0002',
  },
];

export default function DemoDenunciaPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState('intro'); // intro, form, success
  const [complaintType, setComplaintType] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedScenario, setSelectedScenario] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    category: '',
    sector: '',
    description: '',
    incident_date: '',
    incident_date_unknown: true,
    urgency: 'media',
    involved_parties: '',
    declaration_accepted: false,
    name: '',
    email: '',
    phone: '',
    contact_preference: 'email',
  });

  const applyScenario = (scenario) => {
    setSelectedScenario(scenario);
    setComplaintType(scenario.type);
    setFormData({
      ...formData,
      category: scenario.category,
      sector: scenario.sector,
      description: scenario.description,
      urgency: scenario.urgency,
      involved_parties: scenario.involved_parties || '',
      name: scenario.name || '',
      email: scenario.email || '',
      phone: scenario.phone || '',
      declaration_accepted: true,
    });
    setStep('form');
    toast.success(`Cenário "${scenario.title}" carregado!`);
  };

  const startBlank = (type) => {
    setComplaintType(type);
    setSelectedScenario(null);
    setFormData({
      category: '',
      sector: '',
      description: '',
      incident_date: '',
      incident_date_unknown: true,
      urgency: 'media',
      involved_parties: '',
      declaration_accepted: false,
      name: '',
      email: '',
      phone: '',
      contact_preference: 'email',
    });
    setStep('form');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.category || !formData.sector || !formData.description) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    if (formData.description.length < 50) {
      toast.error('A descrição deve ter pelo menos 50 caracteres');
      return;
    }
    
    if (complaintType === 'identificado' && (!formData.name || !formData.email)) {
      toast.error('Nome e e-mail são obrigatórios para denúncia identificada');
      return;
    }
    
    setLoading(true);
    try {
      const payload = {
        complaint_type: complaintType,
        category: formData.category,
        sector: formData.sector,
        description: formData.description,
        incident_date: formData.incident_date || null,
        incident_date_unknown: formData.incident_date_unknown,
        urgency: formData.urgency,
        involved_parties: formData.involved_parties || null,
        declaration_accepted: true,
        is_demo: true, // Mark as demo complaint
      };
      
      if (complaintType === 'identificado') {
        payload.name = formData.name;
        payload.email = formData.email;
        payload.phone = formData.phone || null;
        payload.contact_preference = formData.contact_preference;
      }
      
      // Use demo tenant ID
      const res = await axios.post(`${API}/api/demo/complaints/create`, payload);
      
      setResult(res.data);
      setStep('success');
      toast.success('Denúncia demo criada com sucesso!');
    } catch (error) {
      console.error('Error:', error);
      toast.error(error.response?.data?.detail || 'Erro ao enviar denúncia');
    } finally {
      setLoading(false);
    }
  };

  // INTRO VIEW - Choose scenario or blank
  if (step === 'intro') {
    return (
      <div className="min-h-screen bg-slate-900 p-4">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <Button 
                onClick={() => navigate('/dashboard/empresa')}
                variant="ghost"
                className="text-slate-400 hover:text-white"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Shield className="h-6 w-6 text-red-400" />
                  Demo: Canal de Denúncias
                </h1>
                <p className="text-slate-400 text-sm">
                  Ambiente de demonstração para o módulo de Ouvidoria
                </p>
              </div>
            </div>
            <Badge className="bg-purple-600 text-white px-4 py-1">MODO DEMO</Badge>
          </div>

          {/* Instructions */}
          <Card className="bg-blue-500/10 border-blue-500/30 mb-8">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="bg-blue-500/20 p-3 rounded-lg">
                  <Play className="h-6 w-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-2">Como funciona a demonstração</h3>
                  <ol className="text-blue-200 space-y-2 text-sm">
                    <li><strong>1.</strong> Escolha um cenário pronto ou crie uma denúncia do zero</li>
                    <li><strong>2.</strong> Preencha o formulário como se fosse um colaborador real</li>
                    <li><strong>3.</strong> A denúncia será criada e aparecerá no painel da Ouvidoria</li>
                    <li><strong>4.</strong> Acesse o painel da Ouvidoria para tratar a denúncia</li>
                  </ol>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Ready Scenarios */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-purple-400" />
              Cenários Prontos
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {DEMO_SCENARIOS.map((scenario) => (
                <Card 
                  key={scenario.id}
                  className="bg-slate-800 border-slate-700 hover:border-purple-500/50 transition-colors cursor-pointer"
                  onClick={() => applyScenario(scenario)}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-white text-base">{scenario.title}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={`${
                          scenario.type === 'anonimo' ? 'border-red-500 text-red-400' : 'border-blue-500 text-blue-400'
                        }`}>
                          {scenario.type === 'anonimo' ? 'Anônima' : 'Identificada'}
                        </Badge>
                        <Badge className={URGENCY.find(u => u.value === scenario.urgency)?.color}>
                          {URGENCY.find(u => u.value === scenario.urgency)?.label}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-400 text-sm line-clamp-2 mb-3">{scenario.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">{scenario.sector}</span>
                      <span className="text-xs text-purple-400 flex items-center gap-1">
                        Usar cenário <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Start Blank */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-4">Ou crie do zero</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <button
                onClick={() => startBlank('anonimo')}
                className="group bg-slate-800 border border-slate-700 rounded-xl p-6 text-left hover:border-red-500/50 transition-all"
              >
                <div className="w-12 h-12 bg-red-500/10 rounded-lg flex items-center justify-center mb-4">
                  <EyeOff className="h-6 w-6 text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">Denúncia Anônima</h3>
                <p className="text-slate-400 text-sm">
                  Formulário em branco sem identificação do denunciante
                </p>
              </button>
              
              <button
                onClick={() => startBlank('identificado')}
                className="group bg-slate-800 border border-slate-700 rounded-xl p-6 text-left hover:border-blue-500/50 transition-all"
              >
                <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center mb-4">
                  <Eye className="h-6 w-6 text-blue-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">Denúncia Identificada</h3>
                <p className="text-slate-400 text-sm">
                  Formulário em branco com dados do denunciante
                </p>
              </button>
            </div>
          </div>

          {/* Quick Access to Ouvidoria */}
          <Card className="mt-8 bg-gradient-to-r from-amber-900/30 to-orange-900/30 border-amber-500/30">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="bg-amber-500/20 p-3 rounded-lg">
                    <MessageSquare className="h-6 w-6 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Painel da Ouvidoria</h3>
                    <p className="text-amber-200 text-sm">Acesse para tratar as denúncias criadas</p>
                  </div>
                </div>
                <Button
                  onClick={() => {
                    // Store credentials for quick login
                    sessionStorage.setItem('test_email', 'ouvidoria@teste.com');
                    sessionStorage.setItem('test_password', 'teste123');
                    navigate('/login');
                    toast.info('Use: ouvidoria@teste.com / teste123');
                  }}
                  className="bg-amber-600 hover:bg-amber-700"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Ir para Ouvidoria
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // SUCCESS VIEW
  if (step === 'success' && result) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="max-w-lg w-full">
          <Card className="bg-slate-800 border-green-500/30">
            <CardContent className="p-8 text-center">
              <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-green-400" />
              </div>
              
              <Badge className="bg-purple-600 mb-4">MODO DEMO</Badge>
              
              <h2 className="text-2xl font-bold text-white mb-3">Denúncia Demo Criada!</h2>
              <p className="text-slate-300 mb-6">
                A denúncia foi registrada e já está disponível no painel da Ouvidoria.
              </p>
              
              <div className="bg-slate-900/50 rounded-xl p-6 mb-6 text-left">
                <div className="mb-4">
                  <label className="text-sm text-slate-400">Protocolo</label>
                  <div className="text-2xl font-mono font-bold text-teal-400">{result.protocol}</div>
                </div>
                <div className="mb-4">
                  <label className="text-sm text-slate-400">Senha de Acompanhamento</label>
                  <div className="text-2xl font-mono font-bold text-amber-400">{result.tracking_password}</div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400">Tipo:</span>
                    <span className="text-white ml-2 capitalize">{result.complaint_type}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Categoria:</span>
                    <span className="text-white ml-2">{CATEGORIES.find(c => c.value === result.category)?.label}</span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-3">
                <Button
                  onClick={() => {
                    sessionStorage.setItem('test_email', 'ouvidoria@teste.com');
                    sessionStorage.setItem('test_password', 'teste123');
                    navigate('/login');
                    toast.info('Use: ouvidoria@teste.com / teste123');
                  }}
                  className="w-full bg-amber-600 hover:bg-amber-700"
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Ir para Painel da Ouvidoria
                </Button>
                
                <Button
                  onClick={() => setStep('intro')}
                  variant="outline"
                  className="w-full border-slate-600 text-white hover:bg-slate-700"
                >
                  Criar Outra Denúncia Demo
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // FORM VIEW
  return (
    <div className="min-h-screen bg-slate-900 p-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button 
              onClick={() => setStep('intro')}
              variant="ghost"
              className="text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white">
                  Denúncia {complaintType === 'anonimo' ? 'Anônima' : 'Identificada'}
                </h1>
                <Badge className="bg-purple-600">DEMO</Badge>
              </div>
              {selectedScenario && (
                <p className="text-purple-400 text-sm">Cenário: {selectedScenario.title}</p>
              )}
            </div>
          </div>
        </div>

        {/* Form */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Identified fields */}
              {complaintType === 'identificado' && (
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-6 space-y-4">
                  <h3 className="text-sm font-medium text-blue-400 mb-4">Dados do Denunciante</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-slate-300">Nome *</Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="bg-slate-700 border-slate-600 text-white"
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">E-mail *</Label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        className="bg-slate-700 border-slate-600 text-white"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-slate-300">Telefone (opcional)</Label>
                    <Input
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="bg-slate-700 border-slate-600 text-white"
                      placeholder="(00) 00000-0000"
                    />
                  </div>
                </div>
              )}
              
              {/* Category */}
              <div>
                <Label className="text-slate-300">Categoria *</Label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full bg-slate-700 border border-slate-600 text-white rounded-md px-3 py-2"
                  required
                >
                  <option value="">Selecione...</option>
                  {CATEGORIES.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              
              {/* Sector */}
              <div>
                <Label className="text-slate-300">Setor / Local *</Label>
                <Input
                  value={formData.sector}
                  onChange={(e) => setFormData({...formData, sector: e.target.value})}
                  placeholder="Ex: Departamento Financeiro, Unidade Centro"
                  className="bg-slate-700 border-slate-600 text-white"
                  required
                />
              </div>
              
              {/* Description */}
              <div>
                <Label className="text-slate-300">Descrição Detalhada *</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Descreva a situação com o máximo de detalhes possível..."
                  className="bg-slate-700 border-slate-600 text-white"
                  rows={8}
                  required
                />
                <p className={`text-xs mt-1 ${formData.description.length < 50 ? 'text-amber-400' : 'text-slate-500'}`}>
                  {formData.description.length} caracteres (mínimo: 50)
                </p>
              </div>
              
              {/* Urgency */}
              <div>
                <Label className="text-slate-300">Urgência *</Label>
                <div className="flex gap-3 mt-2">
                  {URGENCY.map(u => (
                    <button
                      key={u.value}
                      type="button"
                      onClick={() => setFormData({...formData, urgency: u.value})}
                      className={`flex-1 py-3 px-4 rounded-lg border transition-all ${
                        formData.urgency === u.value
                          ? `${u.color} border-transparent text-white`
                          : 'bg-slate-700 border-slate-600 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Involved parties */}
              <div>
                <Label className="text-slate-300">Pessoas Envolvidas (opcional)</Label>
                <Textarea
                  value={formData.involved_parties}
                  onChange={(e) => setFormData({...formData, involved_parties: e.target.value})}
                  placeholder="Nomes, cargos ou descrições das pessoas envolvidas..."
                  className="bg-slate-700 border-slate-600 text-white"
                  rows={3}
                />
              </div>
              
              {/* Submit */}
              <div className="flex gap-4 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep('intro')}
                  className="border-slate-600 text-white hover:bg-slate-700"
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  className="flex-1 bg-teal-600 hover:bg-teal-700" 
                  disabled={loading}
                  data-testid="submit-demo-complaint-btn"
                >
                  {loading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...</>
                  ) : (
                    <><Send className="mr-2 h-4 w-4" /> Criar Denúncia Demo</>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Demo Notice */}
        <div className="mt-6 bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-purple-400 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-purple-200">
              <strong>Modo Demo:</strong> Esta denúncia será criada com a flag <code className="bg-slate-700 px-1 rounded">is_demo: true</code> e 
              aparecerá no painel da Ouvidoria para demonstração do fluxo completo de tratamento.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

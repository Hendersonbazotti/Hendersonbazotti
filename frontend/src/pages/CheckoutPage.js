import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Building2, Users, Mail, Phone, MapPin, CreditCard, CheckCircle2,
  ArrowRight, Shield, Clock, FileText, Loader2, Copy, ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const API = process.env.REACT_APP_BACKEND_URL;

const ESTADOS_BR = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", 
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", 
  "SP", "SE", "TO"
];

// Faixas de colaboradores com preços fixos
const FAIXAS_COLABORADORES = [
  { value: "1-50", label: "1 a 50 colaboradores", preco: 199, plano: "Starter" },
  { value: "51-200", label: "51 a 200 colaboradores", preco: 349, plano: "Professional" },
  { value: "201-300", label: "201 a 300 colaboradores", preco: 549, plano: "Business" },
  { value: "301-1000", label: "301 a 1000 colaboradores", preco: 849, plano: "Enterprise" },
  { value: "1000+", label: "Mais de 1000 colaboradores", preco: null, plano: "Corporate" }
];

function CheckoutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [plano, setPlano] = useState(null);
  
  const [form, setForm] = useState({
    empresa_nome: '',
    cnpj: '',
    cidade: '',
    estado: '',
    faixa_colaboradores: '1-50',
    email_rh: '',
    nome_rh: '',
    telefone: '',
    cont_id: searchParams.get('cont_id') || '',
    rep_id: searchParams.get('rep_id') || ''
  });

  // Atualizar plano quando faixa mudar
  useEffect(() => {
    const faixaInfo = FAIXAS_COLABORADORES.find(f => f.value === form.faixa_colaboradores);
    if (faixaInfo) {
      setPlano({
        nome: faixaInfo.plano,
        faixa: faixaInfo.value,
        valor_mensal: faixaInfo.preco,
        recursos: faixaInfo.value === '1000+' 
          ? ['Ambiente dedicado', 'Integração ERP/RH', 'Treinamento in-company']
          : ['Avaliações ilimitadas', 'Dashboard em tempo real', 'Relatórios PDF', 'Suporte incluído']
      });
    }
  }, [form.faixa_colaboradores]);

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const formatCNPJ = (value) => {
    const numbers = value.replace(/\D/g, '');
    return numbers
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2')
      .substring(0, 18);
  };

  const formatPhone = (value) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 10) {
      return numbers.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    }
    return numbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3').substring(0, 15);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validações
    if (!form.empresa_nome.trim()) {
      toast.error('Digite o nome da empresa');
      return;
    }
    if (!form.cnpj || form.cnpj.replace(/\D/g, '').length !== 14) {
      toast.error('Digite um CNPJ válido');
      return;
    }
    if (!form.cidade.trim() || !form.estado) {
      toast.error('Preencha cidade e estado');
      return;
    }
    if (!form.email_rh || !form.email_rh.includes('@')) {
      toast.error('Digite um email válido');
      return;
    }
    if (!form.nome_rh.trim()) {
      toast.error('Digite o nome do responsável');
      return;
    }
    if (form.faixa_colaboradores === '1000+') {
      toast.error('Para mais de 1000 colaboradores, entre em contato');
      return;
    }
    
    setLoading(true);
    try {
      // Extrair número médio da faixa para o backend
      const faixaMap = {
        '1-50': 50,
        '51-200': 200,
        '201-300': 300,
        '301-1000': 1000
      };
      const numColab = faixaMap[form.faixa_colaboradores] || 50;
      
      const payload = {
        empresa_nome: form.empresa_nome,
        cnpj: form.cnpj.replace(/\D/g, ''),
        cidade: form.cidade,
        estado: form.estado,
        num_colaboradores: numColab,
        email_rh: form.email_rh,
        nome_rh: form.nome_rh,
        telefone: form.telefone ? form.telefone.replace(/\D/g, '') : null,
        cont_id: form.cont_id || null,
        rep_id: form.rep_id || null
      };
      
      const res = await axios.post(`${API}/api/checkout/contratar`, payload);
      setSuccessData(res.data);
      setSuccess(true);
      toast.success('Contratação realizada com sucesso!');
    } catch (err) {
      console.error('Erro na contratação:', err);
      toast.error(err.response?.data?.detail || 'Erro ao processar contratação');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado!');
  };

  // Tela de sucesso
  if (success && successData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 py-12 px-4" data-testid="checkout-success">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            {/* Header de sucesso */}
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-center">
              <CheckCircle2 className="w-20 h-20 text-white mx-auto mb-4" />
              <h1 className="text-3xl font-bold text-white mb-2">Contratação Realizada!</h1>
              <p className="text-green-100">Sua empresa está pronta para usar a plataforma</p>
            </div>
            
            <div className="p-8 space-y-6">
              {/* Dados de acesso */}
              <Card className="border-2 border-green-200 bg-green-50">
                <CardHeader>
                  <CardTitle className="text-green-800 flex items-center gap-2">
                    <Mail className="w-5 h-5" />
                    Seus dados de acesso
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <div>
                      <p className="text-sm text-slate-500">Email</p>
                      <p className="font-mono font-medium">{successData.email}</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => copyToClipboard(successData.email)}>
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <div>
                      <p className="text-sm text-slate-500">Senha temporária</p>
                      <p className="font-mono font-bold text-lg">{successData.senha_temporaria}</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => copyToClipboard(successData.senha_temporaria)}>
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
                    ⚠️ Guarde sua senha! Você deverá trocá-la no primeiro acesso.
                  </p>
                </CardContent>
              </Card>
              
              {/* Plano contratado */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5" />
                    Plano contratado
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-2xl font-bold text-teal-600">{successData.plano.nome}</p>
                      <p className="text-slate-500">Faixa: {successData.plano.faixa} colaboradores</p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-bold">
                        {successData.plano.valor_mensal 
                          ? `R$ ${successData.plano.valor_mensal.toFixed(2)}`
                          : 'Sob consulta'}
                      </p>
                      <p className="text-slate-500">/mês</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Próximos passos */}
              <Card className="border-2 border-teal-200 bg-teal-50">
                <CardHeader>
                  <CardTitle className="text-teal-800">🎓 Próximo passo: Treinamento</CardTitle>
                  <CardDescription className="text-teal-600">
                    Assista 3 vídeos curtos e comece a usar a plataforma imediatamente
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Link to="/treinamento-inicio">
                    <Button className="w-full bg-teal-600 hover:bg-teal-700 h-12 text-lg" data-testid="go-to-training-btn">
                      Assistir Treinamento
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
              
              {/* Botões de ação */}
              <div className="flex gap-4">
                <Link to="/login" className="flex-1">
                  <Button variant="outline" className="w-full h-12" data-testid="go-to-login-btn">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Acessar Plataforma
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 py-12 px-4" data-testid="checkout-page">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <Link to="/" className="inline-block mb-6">
            <span className="text-2xl font-bold text-white">CONTABILIDADE OFICIAL NR-1</span>
          </Link>
          <h1 className="text-4xl font-bold text-white mb-3">Contrate Agora</h1>
          <p className="text-slate-400 text-lg">
            Comece a usar a plataforma em menos de 5 minutos
          </p>
        </div>
        
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Formulário */}
          <div className="lg:col-span-2">
            <Card className="bg-white/10 backdrop-blur border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Dados da Empresa</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Dados da empresa */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <Label className="text-slate-300">Nome da Empresa *</Label>
                      <Input
                        placeholder="Razão Social ou Nome Fantasia"
                        value={form.empresa_nome}
                        onChange={(e) => handleChange('empresa_nome', e.target.value)}
                        className="bg-white/10 border-slate-600 text-white placeholder:text-slate-500"
                        data-testid="input-empresa-nome"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">CNPJ *</Label>
                      <Input
                        placeholder="00.000.000/0000-00"
                        value={form.cnpj}
                        onChange={(e) => handleChange('cnpj', formatCNPJ(e.target.value))}
                        className="bg-white/10 border-slate-600 text-white placeholder:text-slate-500"
                        data-testid="input-cnpj"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">Faixa de Colaboradores *</Label>
                      <Select value={form.faixa_colaboradores} onValueChange={(v) => handleChange('faixa_colaboradores', v)}>
                        <SelectTrigger className="bg-white/10 border-slate-600 text-white" data-testid="select-colaboradores">
                          <SelectValue placeholder="Selecione a faixa" />
                        </SelectTrigger>
                        <SelectContent>
                          {FAIXAS_COLABORADORES.map(faixa => (
                            <SelectItem key={faixa.value} value={faixa.value}>
                              {faixa.label} {faixa.preco ? `- R$ ${faixa.preco}/mês` : '- Sob consulta'}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-slate-300">Cidade *</Label>
                      <Input
                        placeholder="São Paulo"
                        value={form.cidade}
                        onChange={(e) => handleChange('cidade', e.target.value)}
                        className="bg-white/10 border-slate-600 text-white placeholder:text-slate-500"
                        data-testid="input-cidade"
                      />
                    </div>
                    <div>
                      <Label className="text-slate-300">Estado *</Label>
                      <Select value={form.estado} onValueChange={(v) => handleChange('estado', v)}>
                        <SelectTrigger className="bg-white/10 border-slate-600 text-white" data-testid="select-estado">
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {ESTADOS_BR.map(uf => (
                            <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  {/* Dados do responsável */}
                  <div className="pt-4 border-t border-slate-700">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                      <Users className="w-5 h-5" />
                      Responsável pelo RH
                    </h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="md:col-span-2">
                        <Label className="text-slate-300">Nome Completo *</Label>
                        <Input
                          placeholder="João da Silva"
                          value={form.nome_rh}
                          onChange={(e) => handleChange('nome_rh', e.target.value)}
                          className="bg-white/10 border-slate-600 text-white placeholder:text-slate-500"
                          data-testid="input-nome-rh"
                        />
                      </div>
                      <div>
                        <Label className="text-slate-300">Email *</Label>
                        <Input
                          type="email"
                          placeholder="rh@empresa.com.br"
                          value={form.email_rh}
                          onChange={(e) => handleChange('email_rh', e.target.value)}
                          className="bg-white/10 border-slate-600 text-white placeholder:text-slate-500"
                          data-testid="input-email-rh"
                        />
                      </div>
                      <div>
                        <Label className="text-slate-300">Telefone/WhatsApp</Label>
                        <Input
                          placeholder="(11) 99999-9999"
                          value={form.telefone}
                          onChange={(e) => handleChange('telefone', formatPhone(e.target.value))}
                          className="bg-white/10 border-slate-600 text-white placeholder:text-slate-500"
                          data-testid="input-telefone"
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* Botão de submit */}
                  <Button 
                    type="submit" 
                    disabled={loading || (plano && !plano.valor_mensal)}
                    className="w-full h-14 text-lg bg-teal-600 hover:bg-teal-700"
                    data-testid="submit-checkout-btn"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Processando...
                      </>
                    ) : plano && !plano.valor_mensal ? (
                      'Entre em contato para este plano'
                    ) : (
                      <>
                        Contratar Agora
                        <ArrowRight className="w-5 h-5 ml-2" />
                      </>
                    )}
                  </Button>
                  
                  {plano && !plano.valor_mensal && (
                    <p className="text-center text-slate-400">
                      Para empresas com mais de 1000 colaboradores, 
                      <Link to="/quero-contato" className="text-teal-400 hover:underline ml-1">
                        fale com um especialista
                      </Link>
                    </p>
                  )}
                </form>
              </CardContent>
            </Card>
          </div>
          
          {/* Resumo do plano */}
          <div className="lg:col-span-1">
            <Card className="bg-gradient-to-br from-teal-600 to-cyan-600 border-0 sticky top-8">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5" />
                  Resumo do Plano
                </CardTitle>
              </CardHeader>
              <CardContent className="text-white">
                {plano ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-teal-100 text-sm">Plano selecionado</p>
                      <p className="text-2xl font-bold">{plano.nome}</p>
                      <p className="text-teal-200">Faixa: {plano.faixa} colaboradores</p>
                    </div>
                    
                    {plano.valor_mensal ? (
                      <div className="bg-white/20 rounded-lg p-4">
                        <p className="text-teal-100 text-sm">Valor mensal</p>
                        <p className="text-4xl font-bold">
                          R$ {plano.valor_mensal.toFixed(2)}
                        </p>
                        {plano.preco_por_colaborador && (
                          <p className="text-teal-200 text-sm">
                            R$ {plano.preco_por_colaborador.toFixed(2)}/colaborador
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="bg-white/20 rounded-lg p-4">
                        <p className="text-2xl font-bold">Sob consulta</p>
                        <p className="text-teal-200 text-sm">Fale com especialista</p>
                      </div>
                    )}
                    
                    <div className="pt-4 border-t border-white/20">
                      <p className="text-teal-100 text-sm mb-2">Incluso no plano:</p>
                      <ul className="space-y-2">
                        {plano.recursos?.map((recurso, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="w-4 h-4 text-green-300" />
                            {recurso}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="animate-pulse space-y-4">
                    <div className="h-8 bg-white/20 rounded"></div>
                    <div className="h-16 bg-white/20 rounded"></div>
                    <div className="h-24 bg-white/20 rounded"></div>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Garantias */}
            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-3 text-slate-400">
                <Shield className="w-5 h-5 text-green-400" />
                <span className="text-sm">Dados protegidos (LGPD)</span>
              </div>
              <div className="flex items-center gap-3 text-slate-400">
                <Clock className="w-5 h-5 text-blue-400" />
                <span className="text-sm">Acesso imediato após contratação</span>
              </div>
              <div className="flex items-center gap-3 text-slate-400">
                <FileText className="w-5 h-5 text-purple-400" />
                <span className="text-sm">Nota fiscal emitida mensalmente</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CheckoutPage;

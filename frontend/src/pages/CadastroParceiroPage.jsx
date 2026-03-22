import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import PublicNavbar from '@/components/PublicNavbar';
import PublicFooter from '@/components/PublicFooter';
import { 
  Building2, User, Mail, Phone, Globe, MapPin, FileText, Lock, 
  Check, ArrowRight, ArrowLeft, Loader2, Briefcase, AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ESTADOS = [
  { uf: 'AC', nome: 'Acre' }, { uf: 'AL', nome: 'Alagoas' },
  { uf: 'AP', nome: 'Amapá' }, { uf: 'AM', nome: 'Amazonas' },
  { uf: 'BA', nome: 'Bahia' }, { uf: 'CE', nome: 'Ceará' },
  { uf: 'DF', nome: 'Distrito Federal' }, { uf: 'ES', nome: 'Espírito Santo' },
  { uf: 'GO', nome: 'Goiás' }, { uf: 'MA', nome: 'Maranhão' },
  { uf: 'MT', nome: 'Mato Grosso' }, { uf: 'MS', nome: 'Mato Grosso do Sul' },
  { uf: 'MG', nome: 'Minas Gerais' }, { uf: 'PA', nome: 'Pará' },
  { uf: 'PB', nome: 'Paraíba' }, { uf: 'PR', nome: 'Paraná' },
  { uf: 'PE', nome: 'Pernambuco' }, { uf: 'PI', nome: 'Piauí' },
  { uf: 'RJ', nome: 'Rio de Janeiro' }, { uf: 'RN', nome: 'Rio Grande do Norte' },
  { uf: 'RS', nome: 'Rio Grande do Sul' }, { uf: 'RO', nome: 'Rondônia' },
  { uf: 'RR', nome: 'Roraima' }, { uf: 'SC', nome: 'Santa Catarina' },
  { uf: 'SP', nome: 'São Paulo' }, { uf: 'SE', nome: 'Sergipe' },
  { uf: 'TO', nome: 'Tocantins' }
];

function CadastroParceiroPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [segmentos, setSegmentos] = useState([]);
  const [disponibilidade, setDisponibilidade] = useState(null);
  const [checkingDisponibilidade, setCheckingDisponibilidade] = useState(false);
  const [formData, setFormData] = useState({
    // Dados da Empresa
    nome_empresa: '',
    cnpj: '',
    email: '',
    telefone: '',
    site: '',
    cidade: '',
    estado: '',
    segmento: '',
    descricao_servicos: '',
    // Responsável
    responsavel_nome: '',
    responsavel_email: '',
    responsavel_telefone: '',
    // Acesso
    senha: '',
    confirmar_senha: ''
  });

  useEffect(() => {
    // Buscar segmentos disponíveis
    axios.get(`${API}/empresas-parceiras/segmentos`)
      .then(res => setSegmentos(res.data.segmentos || []))
      .catch(err => console.error('Erro ao buscar segmentos:', err));
  }, []);

  // Verificar disponibilidade quando cidade, estado e segmento mudam
  useEffect(() => {
    if (formData.cidade && formData.estado && formData.segmento) {
      checkDisponibilidade();
    } else {
      setDisponibilidade(null);
    }
  }, [formData.cidade, formData.estado, formData.segmento]);

  const checkDisponibilidade = async () => {
    setCheckingDisponibilidade(true);
    try {
      const res = await axios.get(`${API}/empresas-parceiras/verificar-disponibilidade`, {
        params: {
          cidade: formData.cidade,
          estado: formData.estado,
          segmento: formData.segmento
        }
      });
      setDisponibilidade(res.data);
    } catch (error) {
      console.error('Erro ao verificar disponibilidade:', error);
      setDisponibilidade(null);
    } finally {
      setCheckingDisponibilidade(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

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

  const validateStep1 = () => {
    if (!formData.nome_empresa || !formData.cnpj || !formData.email || !formData.telefone) {
      toast.error('Preencha todos os campos obrigatórios');
      return false;
    }
    if (!formData.cidade || !formData.estado) {
      toast.error('Preencha a cidade e o estado');
      return false;
    }
    if (!formData.segmento) {
      toast.error('Selecione o segmento de atuação da sua empresa');
      return false;
    }
    if (!formData.descricao_servicos) {
      toast.error('Descreva os serviços da sua empresa');
      return false;
    }
    if (disponibilidade && !disponibilidade.disponivel) {
      toast.error('Não há vagas disponíveis para este segmento nesta cidade. Escolha outro segmento ou cidade.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.responsavel_nome || !formData.responsavel_email || !formData.responsavel_telefone) {
      toast.error('Preencha todos os dados do responsável');
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!formData.senha || formData.senha.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres');
      return false;
    }
    if (formData.senha !== formData.confirmar_senha) {
      toast.error('As senhas não coincidem');
      return false;
    }
    return true;
  };

  const nextStep = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep(step + 1);
  };

  const prevStep = () => {
    setStep(step - 1);
  };

  const handleSubmit = async () => {
    if (!validateStep3()) return;
    
    setLoading(true);
    try {
      const payload = {
        nome_empresa: formData.nome_empresa,
        cnpj: formData.cnpj.replace(/\D/g, ''),
        email: formData.email,
        telefone: formData.telefone,
        site: formData.site || null,
        cidade: formData.cidade,
        estado: formData.estado,
        segmento: formData.segmento,
        descricao_servicos: formData.descricao_servicos,
        responsavel_nome: formData.responsavel_nome,
        responsavel_email: formData.responsavel_email,
        responsavel_telefone: formData.responsavel_telefone,
        senha: formData.senha
      };
      
      await axios.post(`${API}/empresas-parceiras/public/cadastro`, payload);
      toast.success('Cadastro realizado com sucesso!');
      setStep(4); // Tela de sucesso
    } catch (error) {
      console.error('Erro ao cadastrar:', error);
      toast.error(error.response?.data?.detail || 'Erro ao realizar cadastro');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="cadastro-parceiro-page">
      <PublicNavbar />
      
      <section className="pt-24 pb-20">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Cadastro de Empresa Parceira</h1>
            <p className="text-slate-400">
              Faça parte da rede NR-1 SOCIAL e amplie sua visibilidade
            </p>
          </div>

          {/* Progress Steps */}
          {step < 4 && (
            <div className="flex items-center justify-center gap-4 mb-8">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                    step >= s ? 'bg-teal-500 text-white' : 'bg-slate-700 text-slate-400'
                  }`}>
                    {step > s ? <Check className="h-5 w-5" /> : s}
                  </div>
                  {s < 3 && (
                    <div className={`w-16 h-1 mx-2 ${step > s ? 'bg-teal-500' : 'bg-slate-700'}`} />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Step 1: Dados da Empresa */}
          {step === 1 && (
            <div className="bg-slate-800 rounded-xl p-6 space-y-6" data-testid="step-1">
              <div className="flex items-center gap-2 text-teal-400 font-semibold mb-4">
                <Building2 className="h-5 w-5" />
                Dados da Empresa
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="nome_empresa">Nome da Empresa *</Label>
                  <Input
                    id="nome_empresa"
                    name="nome_empresa"
                    value={formData.nome_empresa}
                    onChange={handleChange}
                    placeholder="Razão social ou nome fantasia"
                    className="bg-slate-900 border-slate-700"
                  />
                </div>

                <div>
                  <Label htmlFor="cnpj">CNPJ *</Label>
                  <Input
                    id="cnpj"
                    name="cnpj"
                    value={formData.cnpj}
                    onChange={(e) => setFormData(prev => ({ ...prev, cnpj: formatCNPJ(e.target.value) }))}
                    placeholder="00.000.000/0000-00"
                    className="bg-slate-900 border-slate-700"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="contato@empresa.com"
                      className="bg-slate-900 border-slate-700"
                    />
                  </div>
                  <div>
                    <Label htmlFor="telefone">Telefone *</Label>
                    <Input
                      id="telefone"
                      name="telefone"
                      value={formData.telefone}
                      onChange={(e) => setFormData(prev => ({ ...prev, telefone: formatPhone(e.target.value) }))}
                      placeholder="(00) 00000-0000"
                      className="bg-slate-900 border-slate-700"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="site">Site (opcional)</Label>
                  <Input
                    id="site"
                    name="site"
                    value={formData.site}
                    onChange={handleChange}
                    placeholder="www.empresa.com.br"
                    className="bg-slate-900 border-slate-700"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="estado">Estado *</Label>
                    <Select onValueChange={(v) => handleSelectChange('estado', v)} value={formData.estado}>
                      <SelectTrigger className="bg-slate-900 border-slate-700">
                        <SelectValue placeholder="Selecione o estado" />
                      </SelectTrigger>
                      <SelectContent>
                        {ESTADOS.map(e => (
                          <SelectItem key={e.uf} value={e.uf}>{e.nome}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="cidade">Cidade *</Label>
                    <Input
                      id="cidade"
                      name="cidade"
                      value={formData.cidade}
                      onChange={handleChange}
                      placeholder="Nome da cidade"
                      className="bg-slate-900 border-slate-700"
                    />
                  </div>
                </div>

                {/* Seleção de Segmento - OBRIGATÓRIO */}
                <div>
                  <Label htmlFor="segmento" className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4" />
                    Segmento de Atuação *
                  </Label>
                  <Select onValueChange={(v) => handleSelectChange('segmento', v)} value={formData.segmento}>
                    <SelectTrigger className="bg-slate-900 border-slate-700">
                      <SelectValue placeholder="Selecione o segmento" />
                    </SelectTrigger>
                    <SelectContent>
                      {segmentos.map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500 mt-1">
                    Limite de 3 parceiros por cidade em cada segmento
                  </p>
                </div>

                {/* Indicador de Disponibilidade */}
                {formData.cidade && formData.estado && formData.segmento && (
                  <div className={`p-3 rounded-lg border ${
                    checkingDisponibilidade 
                      ? 'bg-slate-900/50 border-slate-700' 
                      : disponibilidade?.disponivel 
                        ? 'bg-green-900/20 border-green-500/30' 
                        : 'bg-red-900/20 border-red-500/30'
                  }`}>
                    {checkingDisponibilidade ? (
                      <div className="flex items-center gap-2 text-slate-400">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verificando disponibilidade...
                      </div>
                    ) : disponibilidade ? (
                      <div className="flex items-center gap-2">
                        {disponibilidade.disponivel ? (
                          <>
                            <Check className="h-4 w-4 text-green-400" />
                            <span className="text-green-400">
                              {disponibilidade.vagas_restantes} vaga(s) disponível(eis) para {disponibilidade.segmento_nome} em {formData.cidade}/{formData.estado}
                            </span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-4 w-4 text-red-400" />
                            <span className="text-red-400">
                              Limite atingido para {disponibilidade.segmento_nome} em {formData.cidade}/{formData.estado}. Escolha outro segmento ou cidade.
                            </span>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                )}

                <div>
                  <Label htmlFor="descricao_servicos">Descrição dos Serviços *</Label>
                  <Textarea
                    id="descricao_servicos"
                    name="descricao_servicos"
                    value={formData.descricao_servicos}
                    onChange={handleChange}
                    placeholder="Ex: Assessoria para RH, Consultoria em Saúde Ocupacional, Treinamentos NR..."
                    className="bg-slate-900 border-slate-700 min-h-[100px]"
                    maxLength={200}
                  />
                  <p className="text-xs text-slate-500 mt-1">{formData.descricao_servicos.length}/200 caracteres</p>
                </div>
              </div>

              <Button 
                onClick={nextStep} 
                className="w-full bg-teal-500 hover:bg-teal-600"
                disabled={disponibilidade && !disponibilidade.disponivel}
              >
                Próximo
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          )}

          {/* Step 2: Dados do Responsável */}
          {step === 2 && (
            <div className="bg-slate-800 rounded-xl p-6 space-y-6" data-testid="step-2">
              <div className="flex items-center gap-2 text-teal-400 font-semibold mb-4">
                <User className="h-5 w-5" />
                Dados do Responsável
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="responsavel_nome">Nome Completo *</Label>
                  <Input
                    id="responsavel_nome"
                    name="responsavel_nome"
                    value={formData.responsavel_nome}
                    onChange={handleChange}
                    placeholder="Nome do responsável"
                    className="bg-slate-900 border-slate-700"
                  />
                </div>

                <div>
                  <Label htmlFor="responsavel_email">Email do Responsável *</Label>
                  <Input
                    id="responsavel_email"
                    name="responsavel_email"
                    type="email"
                    value={formData.responsavel_email}
                    onChange={handleChange}
                    placeholder="responsavel@empresa.com"
                    className="bg-slate-900 border-slate-700"
                  />
                </div>

                <div>
                  <Label htmlFor="responsavel_telefone">Telefone do Responsável *</Label>
                  <Input
                    id="responsavel_telefone"
                    name="responsavel_telefone"
                    value={formData.responsavel_telefone}
                    onChange={(e) => setFormData(prev => ({ ...prev, responsavel_telefone: formatPhone(e.target.value) }))}
                    placeholder="(00) 00000-0000"
                    className="bg-slate-900 border-slate-700"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <Button onClick={prevStep} variant="outline" className="flex-1 border-slate-600">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar
                </Button>
                <Button onClick={nextStep} className="flex-1 bg-teal-500 hover:bg-teal-600">
                  Próximo
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Criar Senha */}
          {step === 3 && (
            <div className="bg-slate-800 rounded-xl p-6 space-y-6" data-testid="step-3">
              <div className="flex items-center gap-2 text-teal-400 font-semibold mb-4">
                <Lock className="h-5 w-5" />
                Criar Senha de Acesso
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="senha">Senha *</Label>
                  <Input
                    id="senha"
                    name="senha"
                    type="password"
                    value={formData.senha}
                    onChange={handleChange}
                    placeholder="Mínimo 6 caracteres"
                    className="bg-slate-900 border-slate-700"
                  />
                </div>

                <div>
                  <Label htmlFor="confirmar_senha">Confirmar Senha *</Label>
                  <Input
                    id="confirmar_senha"
                    name="confirmar_senha"
                    type="password"
                    value={formData.confirmar_senha}
                    onChange={handleChange}
                    placeholder="Repita a senha"
                    className="bg-slate-900 border-slate-700"
                  />
                </div>

                <div className="bg-slate-900/50 p-4 rounded-lg text-sm text-slate-400">
                  <p className="font-medium text-white mb-2">Após o cadastro:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Seu cadastro será analisado pelo nosso time</li>
                    <li>Após aprovação, você receberá um email de confirmação</li>
                    <li>Sua empresa aparecerá na página de Empresas Parceiras</li>
                    <li>Você terá acesso ao painel exclusivo de parceiros</li>
                  </ul>
                </div>
              </div>

              <div className="flex gap-4">
                <Button onClick={prevStep} variant="outline" className="flex-1 border-slate-600">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar
                </Button>
                <Button onClick={handleSubmit} disabled={loading} className="flex-1 bg-teal-500 hover:bg-teal-600">
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Cadastrando...
                    </>
                  ) : (
                    <>
                      Finalizar Cadastro
                      <Check className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: Sucesso */}
          {step === 4 && (
            <div className="bg-slate-800 rounded-xl p-8 text-center" data-testid="step-success">
              <div className="w-20 h-20 bg-teal-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Check className="h-10 w-10 text-teal-500" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Cadastro Realizado!</h2>
              <p className="text-slate-400 mb-6">
                Seu cadastro foi recebido e está sendo analisado. Você receberá um email 
                assim que sua empresa for aprovada.
              </p>
              <div className="flex flex-col gap-3">
                <Button onClick={() => navigate('/empresas-parceiras')} className="bg-teal-500 hover:bg-teal-600">
                  Ver Empresas Parceiras
                </Button>
                <Button onClick={() => navigate('/')} variant="outline" className="border-slate-600">
                  Voltar para o Início
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export default CadastroParceiroPage;

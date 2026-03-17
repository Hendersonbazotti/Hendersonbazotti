import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Heart, ArrowLeft, CheckCircle2, AlertCircle, Loader2,
  FileText, User, Shield, ChevronRight, AlertTriangle,
  Clock, PartyPopper, Info, ExternalLink, Send, RefreshCw, XCircle,
  DollarSign, Users, FileCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { NR1Logo } from '@/components/NR1Logo';
import { PortalCobranca, PortalFamiliares, PortalAceites } from '@/components/portal';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// Estados do fluxo
const ESTADOS = {
  CARREGANDO: 'carregando',
  CADASTRO_INCOMPLETO: 'cadastro_incompleto',
  PRONTO_SOLICITAR: 'pronto_para_solicitar',
  CONFIRMACAO: 'confirmacao',
  ENVIANDO: 'enviando',
  SUCESSO: 'solicitacao_enviada',
  JA_SOLICITADO: 'ja_solicitado'
};

export default function PortalTelemediciaAdesaoPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [estado, setEstado] = useState(ESTADOS.CARREGANDO);
  const [dadosVerificacao, setDadosVerificacao] = useState(null);
  const [aceiteTermos, setAceiteTermos] = useState(false);
  const [solicitacaoEnviada, setSolicitacaoEnviada] = useState(null);

  useEffect(() => {
    const storedData = localStorage.getItem('portal_colaborador');
    const token = localStorage.getItem('portal_token');
    
    if (!storedData || !token) {
      navigate('/portal-colaborador');
      return;
    }
    
    try {
      const data = JSON.parse(storedData);
      setColaborador(data);
      verificarCadastro(data.id, token);
    } catch (e) {
      navigate('/portal-colaborador');
    }
  }, [navigate]);

  const verificarCadastro = async (colaboradorId, token) => {
    try {
      const res = await axios.get(
        `${API}/api/portal-colaborador/telemedicina/verificar-cadastro/${colaboradorId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setDadosVerificacao(res.data);
      
      // Verificar se já tem solicitação
      if (res.data.solicitacao_existente) {
        setEstado(ESTADOS.JA_SOLICITADO);
      } else if (res.data.cadastro_completo) {
        setEstado(ESTADOS.PRONTO_SOLICITAR);
      } else {
        setEstado(ESTADOS.CADASTRO_INCOMPLETO);
      }
      
    } catch (error) {
      console.error('Erro ao verificar cadastro:', error);
      toast.error('Erro ao verificar dados. Tente novamente.');
      setEstado(ESTADOS.CADASTRO_INCOMPLETO);
    }
  };

  const handleIniciarSolicitacao = () => {
    setEstado(ESTADOS.CONFIRMACAO);
  };

  const handleEnviarSolicitacao = async () => {
    if (!aceiteTermos) {
      toast.error('É necessário aceitar os termos de adesão.');
      return;
    }

    setEstado(ESTADOS.ENVIANDO);

    try {
      const token = localStorage.getItem('portal_token');
      const res = await axios.post(
        `${API}/api/portal-colaborador/telemedicina/solicitar-adesao`,
        {
          colaborador_id: colaborador.id,
          aceite_termos: true
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSolicitacaoEnviada(res.data);
      setEstado(ESTADOS.SUCESSO);
      toast.success('Solicitação enviada com sucesso!');

    } catch (error) {
      console.error('Erro ao enviar solicitação:', error);
      toast.error(error.response?.data?.detail || 'Erro ao enviar solicitação.');
      setEstado(ESTADOS.CONFIRMACAO);
    }
  };

  const handleVoltar = () => {
    if (estado === ESTADOS.CONFIRMACAO) {
      setEstado(ESTADOS.PRONTO_SOLICITAR);
    } else {
      navigate('/portal-colaborador/telemedicina');
    }
  };

  // ============ RENDERIZAÇÃO ============

  const renderProgresso = () => {
    let passoAtual = 1;
    if (estado === ESTADOS.CONFIRMACAO || estado === ESTADOS.ENVIANDO) passoAtual = 2;
    if (estado === ESTADOS.SUCESSO || estado === ESTADOS.JA_SOLICITADO) passoAtual = 3;

    return (
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
              passoAtual >= 1 ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-400'
            }`}>
              {passoAtual > 1 ? <CheckCircle2 className="w-4 h-4" /> : '1'}
            </div>
            <span className={`text-sm font-medium ${passoAtual >= 1 ? 'text-slate-900' : 'text-slate-400'}`}>
              Verificação
            </span>
          </div>
          <div className="flex-1 mx-4 h-1 bg-slate-200 rounded overflow-hidden">
            <div className={`h-1 bg-rose-500 rounded transition-all ${
              passoAtual >= 2 ? 'w-full' : 'w-0'
            }`} />
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
              passoAtual >= 2 ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-400'
            }`}>
              {passoAtual > 2 ? <CheckCircle2 className="w-4 h-4" /> : '2'}
            </div>
            <span className={`text-sm ${passoAtual >= 2 ? 'text-slate-900 font-medium' : 'text-slate-400'}`}>
              Confirmação
            </span>
          </div>
          <div className="flex-1 mx-4 h-1 bg-slate-200 rounded overflow-hidden">
            <div className={`h-1 bg-rose-500 rounded transition-all ${
              passoAtual >= 3 ? 'w-full' : 'w-0'
            }`} />
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
              passoAtual >= 3 ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-400'
            }`}>
              {passoAtual >= 3 ? <CheckCircle2 className="w-4 h-4" /> : '3'}
            </div>
            <span className={`text-sm ${passoAtual >= 3 ? 'text-slate-900 font-medium' : 'text-slate-400'}`}>
              Conclusão
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderCadastroIncompleto = () => (
    <Card className="border-amber-200 bg-amber-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-amber-800">
          <AlertTriangle className="w-5 h-5" />
          Cadastro Incompleto
        </CardTitle>
        <CardDescription className="text-amber-700">
          Complete seus dados pessoais antes de solicitar a adesão
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Barra de progresso */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-amber-700">Progresso do cadastro</span>
            <span className="font-semibold text-amber-800">{dadosVerificacao?.percentual || 0}%</span>
          </div>
          <Progress value={dadosVerificacao?.percentual || 0} className="h-2 bg-amber-200" />
        </div>

        {/* Campos faltantes */}
        <div className="bg-white rounded-lg p-4 border border-amber-200 mb-4">
          <h4 className="font-medium text-slate-900 mb-3 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            Dados que precisam ser preenchidos:
          </h4>
          <div className="grid grid-cols-2 gap-2">
            {dadosVerificacao?.campos_faltantes?.map((campo, idx) => (
              <div 
                key={idx}
                className="flex items-center gap-2 text-sm text-slate-600 bg-slate-50 px-3 py-2 rounded"
              >
                <span className="w-2 h-2 bg-amber-500 rounded-full" />
                {campo.label}
              </div>
            ))}
          </div>
        </div>

        <Button 
          className="w-full bg-amber-500 hover:bg-amber-600"
          onClick={() => navigate('/portal-colaborador/meu-cadastro')}
          data-testid="btn-completar-cadastro"
        >
          <User className="w-4 h-4 mr-2" />
          Ir para Meu Cadastro
          <ChevronRight className="w-4 h-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );

  const renderProntoSolicitar = () => (
    <Card className="border-green-200 bg-green-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-green-800">
          <CheckCircle2 className="w-5 h-5" />
          Cadastro Verificado
        </CardTitle>
        <CardDescription className="text-green-700">
          Seus dados estão completos. Você pode prosseguir com a adesão.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Resumo dos dados */}
        <div className="bg-white rounded-lg p-4 border border-green-200 mb-4">
          <h4 className="font-medium text-slate-900 mb-3">Seus dados:</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-slate-500">Nome:</span>
              <p className="font-medium text-slate-900">{dadosVerificacao?.colaborador?.nome_completo}</p>
            </div>
            <div>
              <span className="text-slate-500">CPF:</span>
              <p className="font-medium text-slate-900">{dadosVerificacao?.colaborador?.cpf}</p>
            </div>
            <div>
              <span className="text-slate-500">E-mail:</span>
              <p className="font-medium text-slate-900">{dadosVerificacao?.colaborador?.email}</p>
            </div>
            <div>
              <span className="text-slate-500">Telefone:</span>
              <p className="font-medium text-slate-900">{dadosVerificacao?.colaborador?.celular}</p>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-500">Empresa:</span>
              <p className="font-medium text-slate-900">{dadosVerificacao?.colaborador?.empresa}</p>
            </div>
          </div>
        </div>

        <Alert className="bg-blue-50 border-blue-200 mb-4">
          <Info className="w-4 h-4 text-blue-600" />
          <AlertDescription className="text-blue-800 text-sm">
            Na próxima etapa você irá confirmar a solicitação e aceitar os termos de adesão.
          </AlertDescription>
        </Alert>

        <Button 
          className="w-full bg-rose-500 hover:bg-rose-600 py-6 text-lg"
          onClick={handleIniciarSolicitacao}
          data-testid="btn-iniciar-solicitacao"
        >
          <Heart className="w-5 h-5 mr-2" />
          Prosseguir com a Adesão
          <ChevronRight className="w-5 h-5 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );

  const renderConfirmacao = () => (
    <Card className="border-rose-200">
      <CardHeader className="bg-rose-50 border-b border-rose-200">
        <CardTitle className="flex items-center gap-2 text-rose-800">
          <Heart className="w-5 h-5" />
          Confirmar Solicitação de Adesão
        </CardTitle>
        <CardDescription className="text-rose-700">
          Revise os dados e confirme sua solicitação
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        {/* Resumo da adesão */}
        <div className="bg-slate-50 rounded-lg p-4 mb-6">
          <h4 className="font-semibold text-slate-900 mb-3">Resumo da Adesão:</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Plano:</span>
              <span className="font-medium">Telemedicina 24h</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Valor mensal:</span>
              <span className="font-medium">A partir de R$ 39,70</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Forma de pagamento:</span>
              <span className="font-medium">Desconto em folha</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Titular:</span>
              <span className="font-medium">{dadosVerificacao?.colaborador?.nome_completo}</span>
            </div>
          </div>
        </div>

        {/* Termos de Adesão */}
        <div className="bg-slate-50 rounded-lg p-4 mb-6 max-h-48 overflow-y-auto text-sm text-slate-600 border">
          <h5 className="font-semibold text-slate-900 mb-2">Termos de Adesão à Telemedicina</h5>
          <p className="mb-2">
            Ao aderir ao plano de telemedicina, declaro que:
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>Autorizo o desconto mensal em folha de pagamento referente ao plano de telemedicina.</li>
            <li>Compreendo que a adesão está sujeita à aprovação do RH da empresa.</li>
            <li>Declaro que as informações fornecidas são verdadeiras.</li>
            <li>Entendo que o benefício será ativado após a aprovação e integração com a plataforma médica.</li>
            <li>Concordo com a política de privacidade e uso de dados pessoais para fins de atendimento médico.</li>
            <li>Compreendo que posso cancelar a adesão a qualquer momento, respeitando o prazo mínimo de 12 meses de permanência.</li>
          </ul>
        </div>

        {/* Checkbox de aceite */}
        <div className="flex items-start gap-3 mb-6 p-4 bg-rose-50 rounded-lg border border-rose-200">
          <Checkbox 
            id="aceite-termos"
            checked={aceiteTermos}
            onCheckedChange={setAceiteTermos}
            className="mt-1"
            data-testid="checkbox-aceite-termos"
          />
          <Label htmlFor="aceite-termos" className="text-sm leading-relaxed cursor-pointer">
            <strong>Li e aceito os termos de adesão.</strong> Autorizo o desconto em folha de pagamento 
            e concordo com as condições descritas acima.
          </Label>
        </div>

        {/* Botões */}
        <div className="flex gap-3">
          <Button 
            variant="outline"
            className="flex-1"
            onClick={handleVoltar}
            disabled={estado === ESTADOS.ENVIANDO}
          >
            Voltar
          </Button>
          <Button 
            className="flex-1 bg-rose-500 hover:bg-rose-600"
            onClick={handleEnviarSolicitacao}
            disabled={!aceiteTermos || estado === ESTADOS.ENVIANDO}
            data-testid="btn-confirmar-adesao"
          >
            {estado === ESTADOS.ENVIANDO ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Enviando...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Confirmar Adesão
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderSucesso = () => (
    <Card className="border-green-200 bg-gradient-to-b from-green-50 to-white">
      <CardContent className="pt-8 pb-8 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <PartyPopper className="w-10 h-10 text-green-600" />
        </div>
        
        <h2 className="text-2xl font-bold text-green-800 mb-2">
          Solicitação Enviada!
        </h2>
        
        <p className="text-green-700 mb-6 max-w-md mx-auto">
          Sua solicitação de adesão à telemedicina foi enviada com sucesso e está aguardando aprovação do RH.
        </p>

        <div className="bg-white rounded-xl p-6 border border-green-200 mb-6 text-left max-w-md mx-auto">
          <h4 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500" />
            Próximos Passos:
          </h4>
          <ol className="space-y-3 text-sm text-slate-600">
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 bg-slate-100 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0">1</span>
              <span>O RH da sua empresa irá analisar sua solicitação.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 bg-slate-100 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0">2</span>
              <span>Após aprovação, você receberá um e-mail com os dados de acesso.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-6 h-6 bg-slate-100 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0">3</span>
              <span>O desconto será aplicado na próxima folha de pagamento.</span>
            </li>
          </ol>
        </div>

        <Badge className="bg-amber-100 text-amber-800 mb-6 py-2 px-4">
          <Clock className="w-4 h-4 mr-2" />
          Status: Aguardando aprovação do RH
        </Badge>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button 
            variant="outline"
            onClick={() => navigate('/portal-colaborador/home')}
          >
            Voltar ao Portal
          </Button>
          <Button 
            className="bg-rose-500 hover:bg-rose-600"
            onClick={() => navigate('/portal-colaborador/telemedicina')}
          >
            Ver Benefícios
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const renderJaSolicitado = () => {
    const status = dadosVerificacao?.status_adesao;
    
    const statusConfig = {
      aguardando_rh: {
        icon: Clock,
        title: 'Solicitação em Análise',
        message: 'Sua solicitação está aguardando aprovação do RH.',
        badge: 'Aguardando RH',
        color: 'amber'
      },
      aprovado_rh: {
        icon: CheckCircle2,
        title: 'Aprovado pelo RH',
        message: 'Sua solicitação foi aprovada pelo RH e está sendo encaminhada.',
        badge: 'Aprovado RH',
        color: 'blue'
      },
      enviado_admin_geral: {
        icon: Send,
        title: 'Em Processamento',
        message: 'Sua solicitação está sendo processada pelo administrador.',
        badge: 'Processando',
        color: 'purple'
      },
      processando: {
        icon: RefreshCw,
        title: 'Preparando seu Cadastro',
        message: 'Estamos preparando seu cadastro na plataforma de telemedicina.',
        badge: 'Preparando',
        color: 'cyan'
      },
      cadastrado_plataforma_medica: {
        icon: CheckCircle2,
        title: 'Cadastro Processado!',
        message: 'Seu cadastro foi processado na plataforma médica. Em breve você receberá as instruções de acesso.',
        badge: 'Cadastrado',
        color: 'emerald'
      },
      ativo: {
        icon: CheckCircle2,
        title: 'Adesão Ativa!',
        message: 'Parabéns! Sua adesão está ativa. Você já pode acessar a telemedicina.',
        badge: 'Ativo',
        color: 'green'
      },
      rejeitado: {
        icon: XCircle,
        title: 'Solicitação Não Aprovada',
        message: 'Infelizmente sua solicitação não foi aprovada. Entre em contato com o RH.',
        badge: 'Rejeitado',
        color: 'red'
      }
    };
    
    const config = statusConfig[status] || statusConfig.aguardando_rh;
    const Icon = config.icon;
    
    return (
      <Card className={`border-${config.color}-200 bg-${config.color}-50`}>
        <CardContent className="pt-8 pb-8 text-center">
          <div className={`w-16 h-16 bg-${config.color}-100 rounded-full flex items-center justify-center mx-auto mb-4`}>
            <Icon className={`w-8 h-8 text-${config.color}-600`} />
          </div>
          
          <h2 className={`text-xl font-bold text-${config.color}-800 mb-2`}>
            {config.title}
          </h2>
          
          <p className={`text-${config.color}-700 mb-4 max-w-md mx-auto`}>
            {config.message}
          </p>

          <Badge className={`mb-6 py-2 px-4 bg-${config.color}-100 text-${config.color}-800`}>
            <Icon className="w-4 h-4 mr-2" />
            {config.badge}
          </Badge>

          {/* BLOCO 10: Seção de Cobrança */}
          {(status === 'cadastrado_plataforma_medica' || status === 'ativo') && (
            <div className="mb-6 text-left">
              <h3 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                Informações de Cobrança
              </h3>
              <PortalCobranca 
                colaboradorId={colaborador?.id}
                onAceiteRegistrado={() => toast.success('Aceite registrado!')}
              />
            </div>
          )}

          {/* BLOCO 11: Seção de Familiares */}
          {(status === 'cadastrado_plataforma_medica' || status === 'ativo') && (
            <div className="mb-6 text-left">
              <h3 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Familiares / Dependentes
              </h3>
              <PortalFamiliares 
                colaboradorId={colaborador?.id}
                cenarioCobranca={dadosVerificacao?.cenario_cobranca || 'empresa_paga'}
                onFamiliarAdicionado={() => toast.success('Familiar adicionado!')}
              />
            </div>
          )}

          {/* BLOCO 12: Seção de Aceites e Termos */}
          {(status === 'cadastrado_plataforma_medica' || status === 'ativo') && (
            <div className="mb-6 text-left">
              <h3 className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                <FileCheck className="w-4 h-4" />
                Aceites e Termos
              </h3>
              <PortalAceites 
                colaboradorId={colaborador?.id}
                tiposFiltrar={['adesao_telemedicina', 'termos_uso', 'politica_privacidade', 'cobranca_telemedicina']}
                onAceiteRegistrado={() => toast.success('Aceite registrado!')}
              />
            </div>
          )}

          <div className="flex justify-center gap-3">
            <Button 
              variant="outline"
              onClick={() => navigate('/portal-colaborador/home')}
            >
              Voltar ao Portal
            </Button>
            {status === 'ativo' && (
              <Button 
                className="bg-green-600 hover:bg-green-700"
                onClick={() => toast.info('Botão Consultar será liberado no próximo bloco')}
              >
                Acessar Telemedicina
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderConteudo = () => {
    switch (estado) {
      case ESTADOS.CARREGANDO:
        return (
          <div className="text-center py-12">
            <Loader2 className="w-10 h-10 animate-spin text-rose-600 mx-auto mb-4" />
            <p className="text-slate-600">Verificando seus dados...</p>
          </div>
        );
      case ESTADOS.CADASTRO_INCOMPLETO:
        return renderCadastroIncompleto();
      case ESTADOS.PRONTO_SOLICITAR:
        return renderProntoSolicitar();
      case ESTADOS.CONFIRMACAO:
      case ESTADOS.ENVIANDO:
        return renderConfirmacao();
      case ESTADOS.SUCESSO:
        return renderSucesso();
      case ESTADOS.JA_SOLICITADO:
        return renderJaSolicitado();
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50 to-white" data-testid="telemedicina-adesao-page">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-slate-600 px-2"
                onClick={handleVoltar}
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <h1 className="text-lg font-semibold text-slate-900">Adesão Telemedicina</h1>
            </div>
            <NR1Logo size="sm" textColor="text-slate-900" />
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        {/* Progress Steps */}
        {estado !== ESTADOS.CARREGANDO && renderProgresso()}
        
        {/* Conteúdo dinâmico */}
        {renderConteudo()}

        {/* Ajuda */}
        {estado !== ESTADOS.SUCESSO && estado !== ESTADOS.CARREGANDO && (
          <div className="text-center text-sm text-slate-500 mt-8">
            <p>Dúvidas? Entre em contato com o RH da sua empresa.</p>
          </div>
        )}
      </main>
    </div>
  );
}

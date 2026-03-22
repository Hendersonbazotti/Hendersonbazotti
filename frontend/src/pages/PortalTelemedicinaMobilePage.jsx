import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Heart, ArrowLeft, CheckCircle2, Clock, AlertCircle,
  Phone, Video, Calendar, ChevronRight, Loader2,
  Shield, Users, FileText, ExternalLink, Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// ============================================
// CONFIGURAÇÃO DA URL DE TELEMEDICINA
// ============================================
// TODO: Substituir pela URL definitiva quando disponível
// O sistema de telemedicina está em migração
const CONFIG_TELEMEDICINA = {
  url_consulta: null, // URL para acessar consulta (null = não disponível)
  em_migracao: true,  // Sistema em migração?
  previsao_retorno: 'Em breve', // Previsão de disponibilidade
  mensagem_migracao: 'Estamos atualizando nosso sistema de telemedicina para oferecer uma experiência ainda melhor. Em breve você poderá acessar suas consultas por aqui.'
};
// ============================================

export default function PortalTelemedicinaMobilePage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusAdesao, setStatusAdesao] = useState(null);
  const [familiares, setFamiliares] = useState([]);

  useEffect(() => {
    const storedData = localStorage.getItem('portal_colaborador');
    if (!storedData) {
      navigate('/portal-colaborador');
      return;
    }
    
    const data = JSON.parse(storedData);
    setColaborador(data);
    carregarDados(data.id);
  }, [navigate]);

  const carregarDados = async (colaboradorId) => {
    try {
      setLoading(true);
      
      // Verificar status de adesão
      const resStatus = await axios.get(
        `${API}/api/portal-colaborador/telemedicina/verificar-status/${colaboradorId}`
      );
      setStatusAdesao(resStatus.data);

      // Carregar familiares
      const resFamiliares = await axios.get(
        `${API}/api/portal-colaborador/telemedicina/familiares/${colaboradorId}`
      );
      setFamiliares(resFamiliares.data.familiares || []);

    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAcessarConsulta = () => {
    if (CONFIG_TELEMEDICINA.em_migracao || !CONFIG_TELEMEDICINA.url_consulta) {
      toast.info('Sistema em atualização. Disponível em breve!');
      return;
    }
    
    // Abrir URL de consulta
    window.open(CONFIG_TELEMEDICINA.url_consulta, '_blank');
  };

  const handleSolicitarAdesao = () => {
    navigate('/portal-colaborador/telemedicina/adesao');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-rose-500" />
      </div>
    );
  }

  const temAdesaoAtiva = statusAdesao?.tem_adesao && 
    ['cadastrado_plataforma_medica', 'ativo'].includes(statusAdesao?.status);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Header Mobile */}
      <div className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-sm border-b border-white/10">
        <div className="flex items-center gap-3 px-4 py-3">
          <button 
            onClick={() => navigate('/portal-colaborador')}
            className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center active:bg-white/20"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="font-semibold text-lg">Telemedicina</h1>
            <p className="text-xs text-slate-400">Consultas médicas 24h</p>
          </div>
          <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-pink-500 rounded-full flex items-center justify-center">
            <Heart className="w-5 h-5 text-white" />
          </div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        {/* Alerta de Migração */}
        {CONFIG_TELEMEDICINA.em_migracao && (
          <Alert className="bg-amber-500/10 border-amber-500/30">
            <Info className="w-4 h-4 text-amber-400" />
            <AlertDescription className="text-amber-200 text-sm">
              {CONFIG_TELEMEDICINA.mensagem_migracao}
            </AlertDescription>
          </Alert>
        )}

        {/* Status da Adesão */}
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                temAdesaoAtiva 
                  ? 'bg-emerald-500/20' 
                  : 'bg-slate-500/20'
              }`}>
                {temAdesaoAtiva ? (
                  <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                ) : (
                  <Clock className="w-7 h-7 text-slate-400" />
                )}
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-white">
                  {temAdesaoAtiva ? 'Benefício Ativo' : 'Adesão Pendente'}
                </h3>
                <p className="text-sm text-slate-400">
                  {temAdesaoAtiva 
                    ? 'Você tem acesso às consultas' 
                    : 'Solicite sua adesão ao plano'}
                </p>
              </div>
              {temAdesaoAtiva ? (
                <Badge className="bg-emerald-500/20 text-emerald-300">
                  Ativo
                </Badge>
              ) : (
                <Badge className="bg-slate-500/20 text-slate-300">
                  Pendente
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Botão Principal - Acessar Consulta ou Solicitar Adesão */}
        {temAdesaoAtiva ? (
          <button
            onClick={handleAcessarConsulta}
            disabled={CONFIG_TELEMEDICINA.em_migracao}
            className={`w-full rounded-2xl p-5 transition-all ${
              CONFIG_TELEMEDICINA.em_migracao
                ? 'bg-slate-700 opacity-75'
                : 'bg-gradient-to-r from-rose-600 to-pink-600 active:scale-[0.98]'
            }`}
            data-testid="btn-acessar-consulta"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Video className="w-6 h-6 text-white" />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-white text-lg">Acessar Consulta</h3>
                  <p className="text-sm text-white/70">
                    {CONFIG_TELEMEDICINA.em_migracao 
                      ? CONFIG_TELEMEDICINA.previsao_retorno
                      : 'Atendimento imediato'}
                  </p>
                </div>
              </div>
              <ExternalLink className="w-5 h-5 text-white/60" />
            </div>
          </button>
        ) : (
          <button
            onClick={handleSolicitarAdesao}
            className="w-full bg-gradient-to-r from-rose-600 to-pink-600 rounded-2xl p-5 active:scale-[0.98] transition-transform"
            data-testid="btn-solicitar-adesao"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Heart className="w-6 h-6 text-white" />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-white text-lg">Solicitar Adesão</h3>
                  <p className="text-sm text-white/70">Cadastre-se no plano</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white/60" />
            </div>
          </button>
        )}

        {/* Benefícios */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wide">
            Benefícios inclusos
          </h3>
          
          <div className="grid grid-cols-1 gap-3">
            <BenefitCard 
              icon={Video}
              title="Consultas por Vídeo"
              description="Atendimento médico online 24 horas"
            />
            <BenefitCard 
              icon={Phone}
              title="Suporte por Chat"
              description="Tire dúvidas com profissionais"
            />
            <BenefitCard 
              icon={Calendar}
              title="Sem Agendamento"
              description="Atendimento por ordem de chegada"
            />
            <BenefitCard 
              icon={Users}
              title="Familiares"
              description={`${familiares.length} familiar(es) cadastrado(s)`}
            />
          </div>
        </div>

        {/* Informações Adicionais */}
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-4 space-y-3">
            <h3 className="font-medium text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-teal-400" />
              Suas Informações
            </h3>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Nome</span>
                <span className="text-white">{colaborador?.nome_completo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Empresa</span>
                <span className="text-white">{colaborador?.empresa}</span>
              </div>
              {statusAdesao?.cenario_cobranca && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Cobrança</span>
                  <span className="text-white">
                    {statusAdesao.cenario_cobranca === 'empresa_paga' 
                      ? 'Custeado pela empresa' 
                      : 'Desconto em folha'}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Link para detalhes */}
        <button
          onClick={() => navigate('/portal-colaborador/telemedicina/adesao')}
          className="w-full flex items-center justify-between p-4 bg-white/5 rounded-xl active:bg-white/10"
        >
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-slate-400" />
            <span className="text-sm text-slate-300">Ver detalhes da adesão</span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-500" />
        </button>
      </div>
    </div>
  );
}

// Componente de card de benefício
function BenefitCard({ icon: Icon, title, description }) {
  return (
    <div className="flex items-center gap-4 p-4 bg-white/5 rounded-xl">
      <div className="w-10 h-10 bg-rose-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-rose-400" />
      </div>
      <div>
        <h4 className="font-medium text-white text-sm">{title}</h4>
        <p className="text-xs text-slate-400">{description}</p>
      </div>
    </div>
  );
}

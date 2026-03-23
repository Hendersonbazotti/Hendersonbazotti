import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  FileText, Users, AlertTriangle, CheckCircle2, Clock, Send, 
  BarChart3, TrendingUp, TrendingDown, Target, Calendar,
  User, Building2, ClipboardList, Download, Eye, AlertCircle
} from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

// Componente de Gráfico de Barras Simples
const RiskBarChart = ({ baixo, medio, alto, total }) => {
  const maxValue = Math.max(baixo, medio, alto, 1);
  
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-16 text-sm text-green-600 font-medium">Baixo</div>
        <div className="flex-1 h-6 bg-slate-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-green-500 rounded-full transition-all duration-500"
            style={{ width: `${(baixo / total) * 100}%` }}
          />
        </div>
        <div className="w-12 text-sm font-bold text-green-700">{baixo}</div>
      </div>
      <div className="flex items-center gap-3">
        <div className="w-16 text-sm text-amber-600 font-medium">Médio</div>
        <div className="flex-1 h-6 bg-slate-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-amber-500 rounded-full transition-all duration-500"
            style={{ width: `${(medio / total) * 100}%` }}
          />
        </div>
        <div className="w-12 text-sm font-bold text-amber-700">{medio}</div>
      </div>
      <div className="flex items-center gap-3">
        <div className="w-16 text-sm text-red-600 font-medium">Alto</div>
        <div className="flex-1 h-6 bg-slate-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-red-500 rounded-full transition-all duration-500"
            style={{ width: `${(alto / total) * 100}%` }}
          />
        </div>
        <div className="w-12 text-sm font-bold text-red-700">{alto}</div>
      </div>
    </div>
  );
};

// Componente de Indicador de Risco
const RiskIndicator = ({ nivel, score }) => {
  const config = {
    baixo: { color: 'bg-green-500', textColor: 'text-green-700', bgLight: 'bg-green-50', label: 'BAIXO' },
    medio: { color: 'bg-amber-500', textColor: 'text-amber-700', bgLight: 'bg-amber-50', label: 'MÉDIO' },
    alto: { color: 'bg-red-500', textColor: 'text-red-700', bgLight: 'bg-red-50', label: 'ALTO' }
  };
  
  const cfg = config[nivel] || config.baixo;
  
  return (
    <div className={`${cfg.bgLight} rounded-xl p-4 text-center`}>
      <div className={`${cfg.color} text-white text-xl font-bold py-3 px-6 rounded-lg mb-2`}>
        RISCO {cfg.label}
      </div>
      <div className={`${cfg.textColor} text-sm`}>
        Score: {score?.toFixed(2) || 'N/A'}
      </div>
    </div>
  );
};

// Componente principal do Plano de Ação Visual
export default function PlanoAcaoVisual({ 
  empresaId, 
  campaignId, 
  setorId,
  setorNome,
  onEnviar,
  responsavelManual = null
}) {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [plano, setPlano] = useState(null);
  const [showEnviarModal, setShowEnviarModal] = useState(false);
  const [responsavelAcao, setResponsavelAcao] = useState({
    nome: '',
    cpf: ''
  });
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (empresaId && campaignId && setorId) {
      carregarPlano();
    }
  }, [empresaId, campaignId, setorId]);

  const carregarPlano = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${API}/api/plano-acao-inteligente/gerar/${empresaId}/${campaignId}/${setorId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPlano(res.data);
    } catch (error) {
      console.error('Erro ao carregar plano:', error);
      toast.error('Erro ao gerar plano de ação');
    } finally {
      setLoading(false);
    }
  };

  const handleEnviarParaResponsavel = async () => {
    if (!plano) return;
    
    setEnviando(true);
    try {
      // Criar documento de plano de ação
      const documentoData = {
        empresa_id: empresaId,
        campaign_id: campaignId,
        setor_id: setorId,
        setor_nome: plano.setor_nome,
        risco_geral: plano.risco_geral,
        dimensoes_criticas: plano.dimensoes_criticas,
        acoes_recomendadas: plano.acoes_recomendadas,
        responsavel_setor: plano.responsavel_setor,
        responsavel_acao: responsavelAcao.nome ? responsavelAcao : null,
        total_respostas: plano.total_respostas,
        prazo_execucao_dias: plano.risco_geral?.prazo_reavaliacao_dias || 30
      };
      
      const res = await axios.post(
        `${API}/api/plano-acao-inteligente/criar-documento`,
        documentoData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Documento enviado para o responsável assinar!');
      setShowEnviarModal(false);
      
      if (onEnviar) {
        onEnviar(res.data);
      }
    } catch (error) {
      console.error('Erro ao enviar documento:', error);
      toast.error('Erro ao enviar documento');
    } finally {
      setEnviando(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!plano) {
    return (
      <Alert className="bg-amber-50 border-amber-200">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-800">
          Não foi possível gerar o plano de ação. Verifique se há respostas suficientes (mínimo 5) para este setor.
        </AlertDescription>
      </Alert>
    );
  }

  // Calcular distribuição de risco para o gráfico
  const distribuicaoRisco = {
    baixo: plano.dimensoes_analisadas ? 
      Object.values(plano.dimensoes_analisadas).filter(d => d.classificacao === 'baixo').length : 0,
    medio: plano.dimensoes_analisadas ? 
      Object.values(plano.dimensoes_analisadas).filter(d => d.classificacao === 'medio').length : 0,
    alto: plano.dimensoes_analisadas ? 
      Object.values(plano.dimensoes_analisadas).filter(d => d.classificacao === 'alto').length : 0
  };
  const totalDimensoes = distribuicaoRisco.baixo + distribuicaoRisco.medio + distribuicaoRisco.alto;

  return (
    <div className="space-y-6">
      {/* Alerta de Prazo */}
      <Alert className="bg-amber-50 border-amber-300">
        <AlertCircle className="h-5 w-5 text-amber-600" />
        <AlertDescription className="text-amber-800">
          <strong>Atenção:</strong> Envie este documento para assinatura somente após o prazo hábil para execução das ações 
          (prazo sugerido: <strong>{plano.risco_geral?.prazo_reavaliacao_dias || 30} dias</strong>).
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PAINEL VISUAL DO SETOR */}
        <Card className="border-2 border-slate-200">
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="flex items-center gap-2 text-lg">
              <BarChart3 className="w-5 h-5 text-teal-600" />
              Painel Visual do Setor
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {/* Nome do Setor */}
            <div className="text-center">
              <div className="text-sm text-slate-500 uppercase tracking-wide">Setor</div>
              <div className="text-2xl font-bold text-slate-800">{plano.setor_nome}</div>
            </div>

            {/* Indicador de Risco */}
            <RiskIndicator 
              nivel={plano.risco_geral?.nivel} 
              score={plano.risco_geral?.score_geral} 
            />

            {/* Participação */}
            <div className="bg-slate-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-slate-600">Participação</span>
                <span className="font-bold text-teal-600">
                  {plano.total_respostas} respostas
                </span>
              </div>
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-teal-500 rounded-full"
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            {/* Distribuição de Risco */}
            <div>
              <div className="text-sm font-medium text-slate-700 mb-3">Distribuição por Dimensão</div>
              <RiskBarChart 
                baixo={distribuicaoRisco.baixo}
                medio={distribuicaoRisco.medio}
                alto={distribuicaoRisco.alto}
                total={totalDimensoes || 1}
              />
            </div>

            {/* Info do Responsável */}
            {plano.responsavel_setor && (
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <div className="flex items-center gap-2 text-blue-700 text-sm font-medium mb-1">
                  <User className="w-4 h-4" />
                  Responsável pelo Setor
                </div>
                <div className="text-blue-900 font-semibold">{plano.responsavel_setor.nome}</div>
                {plano.responsavel_setor.cpf && (
                  <div className="text-blue-600 text-sm">{plano.responsavel_setor.cpf}</div>
                )}
              </div>
            )}

            {/* Data de Geração */}
            <div className="text-center text-sm text-slate-500 pt-2 border-t">
              <Calendar className="w-4 h-4 inline mr-1" />
              Gerado em: {new Date(plano.gerado_em).toLocaleDateString('pt-BR')}
            </div>
          </CardContent>
        </Card>

        {/* DOCUMENTO DO PLANO DE AÇÃO */}
        <Card className="border-2 border-slate-200">
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="w-5 h-5 text-teal-600" />
              Plano de Ação - {plano.setor_nome}
            </CardTitle>
            <CardDescription>
              Campanha de Avaliação NR-1
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {/* Texto Explicativo */}
            <div className="bg-slate-50 rounded-lg p-4 text-sm text-slate-700 leading-relaxed">
              <p className="mb-2">
                Este documento apresenta as ações recomendadas para o setor <strong>{plano.setor_nome}</strong>, 
                geradas automaticamente pela plataforma <strong>NR-1 Social</strong> com base nas respostas 
                da avaliação de riscos psicossociais.
              </p>
              <p>
                As ações têm o objetivo de promover um <strong>ambiente de trabalho mais saudável</strong> e 
                contribuir para o <strong>bem-estar de todos os colaboradores</strong>. A implementação dessas 
                ações é fundamental para a prevenção de riscos e o cumprimento das normas regulamentadoras.
              </p>
            </div>

            {/* Dimensões Críticas */}
            {plano.dimensoes_criticas?.length > 0 && (
              <div>
                <div className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Dimensões que Requerem Atenção
                </div>
                <div className="space-y-2">
                  {plano.dimensoes_criticas.map((dim, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-amber-50 rounded-lg p-3">
                      <span className="font-medium text-amber-800">{dim.nome}</span>
                      <Badge variant={dim.classificacao === 'alto' ? 'destructive' : 'secondary'}>
                        Score: {dim.score.toFixed(2)}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ações Recomendadas */}
            <div>
              <div className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-teal-600" />
                Ações Recomendadas ({plano.acoes_recomendadas?.length || 0})
              </div>
              <div className="space-y-3">
                {plano.acoes_recomendadas?.map((acao, idx) => (
                  <div key={idx} className="border rounded-lg p-4 bg-white">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-sm font-bold">
                          {idx + 1}
                        </div>
                        <span className="font-semibold text-slate-800">{acao.titulo}</span>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {acao.prazo_sugerido_dias || 30} dias
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-600 ml-8 mb-2">{acao.descricao}</p>
                    {acao.dimensoes_impactadas && (
                      <div className="ml-8 flex flex-wrap gap-1">
                        {acao.dimensoes_impactadas.map((dim, i) => (
                          <Badge key={i} variant="secondary" className="text-xs">
                            {dim}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Seção de Assinaturas (Preview) */}
            <div className="border-t pt-4 mt-4">
              <div className="text-sm font-medium text-slate-700 mb-3">Assinaturas</div>
              <div className="grid grid-cols-2 gap-4">
                <div className="border rounded-lg p-3 bg-slate-50">
                  <div className="text-xs text-slate-500 mb-1">Responsável pelo Setor</div>
                  <div className="h-8 border-b border-dashed border-slate-400"></div>
                  <div className="text-xs text-slate-400 mt-1">Data: ___/___/___ Hora: ___:___</div>
                </div>
                <div className="border rounded-lg p-3 bg-slate-50">
                  <div className="text-xs text-slate-500 mb-1">Colaborador</div>
                  <div className="h-8 border-b border-dashed border-slate-400"></div>
                  <div className="text-xs text-slate-400 mt-1">☐ SIM ☐ NÃO</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Botão de Enviar */}
      <div className="flex justify-center">
        <Button 
          size="lg" 
          onClick={() => setShowEnviarModal(true)}
          className="bg-teal-600 hover:bg-teal-700"
          data-testid="btn-enviar-plano"
        >
          <Send className="w-5 h-5 mr-2" />
          Enviar para Responsável Assinar
        </Button>
      </div>

      {/* Modal de Confirmação de Envio */}
      <Dialog open={showEnviarModal} onOpenChange={setShowEnviarModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enviar Plano de Ação</DialogTitle>
            <DialogDescription>
              O documento será enviado para o responsável pelo setor assinar no Portal do Colaborador.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Info do Responsável do Setor */}
            {plano.responsavel_setor?.nome ? (
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  Responsável do setor: <strong>{plano.responsavel_setor.nome}</strong>
                  {plano.responsavel_setor.email && ` (${plano.responsavel_setor.email})`}
                </AlertDescription>
              </Alert>
            ) : (
              <Alert className="bg-amber-50 border-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-800">
                  Este setor não tem um responsável cadastrado. Cadastre um responsável nas configurações da empresa.
                </AlertDescription>
              </Alert>
            )}

            {/* Responsável pela Ação (opcional) */}
            <div className="border-t pt-4">
              <Label className="text-sm font-medium">Responsável pela Ação (opcional)</Label>
              <p className="text-xs text-slate-500 mb-3">
                Se desejar, adicione um responsável específico pela execução das ações além do responsável do setor.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="resp-nome" className="text-xs">Nome</Label>
                  <Input
                    id="resp-nome"
                    value={responsavelAcao.nome}
                    onChange={(e) => setResponsavelAcao({...responsavelAcao, nome: e.target.value})}
                    placeholder="Nome completo"
                  />
                </div>
                <div>
                  <Label htmlFor="resp-cpf" className="text-xs">CPF</Label>
                  <Input
                    id="resp-cpf"
                    value={responsavelAcao.cpf}
                    onChange={(e) => setResponsavelAcao({...responsavelAcao, cpf: e.target.value})}
                    placeholder="000.000.000-00"
                  />
                </div>
              </div>
            </div>

            {/* Alerta de Prazo */}
            <Alert className="bg-blue-50 border-blue-200">
              <Clock className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                O responsável terá <strong>10 dias</strong> para assinar o documento. 
                Após esse prazo, o documento retornará automaticamente.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEnviarModal(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleEnviarParaResponsavel}
              disabled={enviando || !plano.responsavel_setor?.nome}
              className="bg-teal-600 hover:bg-teal-700"
            >
              {enviando ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Enviando...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Confirmar Envio
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

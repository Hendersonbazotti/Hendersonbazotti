import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, Clock, CheckCircle2, AlertTriangle, Loader2, 
  ChevronRight, Shield, Calendar, Users, Play, Send
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// Perguntas do questionário NR-1 Psicossocial
const PERGUNTAS_NR1 = [
  "Minha carga de trabalho está acima do que consigo cumprir no horário normal",
  "Tenho dificuldade em equilibrar trabalho e vida pessoal",
  "Sinto pressão excessiva para atingir metas",
  "Meu trabalho me causa estresse frequentemente",
  "Não tenho autonomia para tomar decisões no meu trabalho",
  "A comunicação na empresa é falha ou confusa",
  "Não recebo feedback adequado sobre meu desempenho",
  "Sinto insegurança em relação ao meu emprego",
  "O ambiente de trabalho é hostil ou conflituoso",
  "Não tenho oportunidades de crescimento profissional",
  "Sofro ou presencio situações de assédio moral",
  "Minha saúde física foi afetada pelo trabalho",
  "Tenho dificuldade para dormir por causa do trabalho",
  "Sinto que meu trabalho não é valorizado",
  "Gostaria de mudar de emprego se tivesse oportunidade"
];

const OPCOES_RESPOSTA = [
  { value: 1, label: "Discordo totalmente" },
  { value: 2, label: "Discordo" },
  { value: 3, label: "Neutro" },
  { value: 4, label: "Concordo" },
  { value: 5, label: "Concordo totalmente" }
];

export default function PortalAvaliacaoNR1({ colaboradorId, empresaId, setorId }) {
  const [loading, setLoading] = useState(true);
  const [campanhas, setCampanhas] = useState([]);
  const [campanhaAtual, setCampanhaAtual] = useState(null);
  const [showQuestionario, setShowQuestionario] = useState(false);
  const [respostas, setRespostas] = useState({});
  const [perguntaAtual, setPerguntaAtual] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [jaRespondeu, setJaRespondeu] = useState({});

  useEffect(() => {
    if (empresaId) {
      carregarAvaliacoes();
    }
  }, [empresaId, colaboradorId]);

  const carregarAvaliacoes = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('portal_token');
      
      // Buscar campanhas NR-1 ativas da empresa
      const res = await axios.get(
        `${API}/api/portal-colaborador/avaliacoes-nr1/${empresaId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const avaliacoes = res.data.avaliacoes || [];
      setCampanhas(avaliacoes);
      
      // Verificar quais já foram respondidas
      const respondidas = {};
      for (const av of avaliacoes) {
        const checkRes = await axios.get(
          `${API}/api/portal-colaborador/avaliacoes-nr1/${av.id}/verificar/${colaboradorId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        ).catch(() => ({ data: { respondeu: false } }));
        respondidas[av.id] = checkRes.data.respondeu;
      }
      setJaRespondeu(respondidas);
      
    } catch (error) {
      console.error('Erro ao carregar avaliações:', error);
    } finally {
      setLoading(false);
    }
  };

  const iniciarAvaliacao = (campanha) => {
    setCampanhaAtual(campanha);
    setRespostas({});
    setPerguntaAtual(0);
    setShowQuestionario(true);
  };

  const handleResposta = (perguntaIndex, valor) => {
    setRespostas(prev => ({
      ...prev,
      [`q${perguntaIndex + 1}`]: valor
    }));
  };

  const proximaPergunta = () => {
    if (perguntaAtual < PERGUNTAS_NR1.length - 1) {
      setPerguntaAtual(prev => prev + 1);
    }
  };

  const perguntaAnterior = () => {
    if (perguntaAtual > 0) {
      setPerguntaAtual(prev => prev - 1);
    }
  };

  const enviarAvaliacao = async () => {
    // Verificar se todas as perguntas foram respondidas
    const totalRespostas = Object.keys(respostas).length;
    if (totalRespostas < PERGUNTAS_NR1.length) {
      toast.error(`Responda todas as perguntas (${totalRespostas}/${PERGUNTAS_NR1.length})`);
      return;
    }

    setEnviando(true);
    try {
      const token = localStorage.getItem('portal_token');
      
      await axios.post(
        `${API}/api/portal-colaborador/avaliacoes-nr1/${campanhaAtual.id}/responder`,
        {
          colaborador_id: colaboradorId,
          empresa_id: empresaId,
          setor_id: setorId,
          respostas: respostas
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Avaliação enviada com sucesso! Obrigado pela participação.');
      setShowQuestionario(false);
      setJaRespondeu(prev => ({ ...prev, [campanhaAtual.id]: true }));
      
    } catch (error) {
      console.error('Erro ao enviar avaliação:', error);
      toast.error(error.response?.data?.detail || 'Erro ao enviar avaliação');
    } finally {
      setEnviando(false);
    }
  };

  const avaliacoesPendentes = campanhas.filter(c => !jaRespondeu[c.id]);
  const avaliacoesRespondidas = campanhas.filter(c => jaRespondeu[c.id]);

  if (loading) {
    return (
      <Card data-testid="avaliacao-nr1-section">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
          <span className="ml-2 text-slate-600">Carregando avaliações...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50" data-testid="avaliacao-nr1-section">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-amber-100 p-2 rounded-lg">
                <Shield className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <CardTitle className="text-lg text-amber-900">
                  Avaliação de Riscos Psicossociais (NR-1)
                </CardTitle>
                <CardDescription className="text-amber-700">
                  Questionário confidencial sobre seu ambiente de trabalho
                </CardDescription>
              </div>
            </div>
            {avaliacoesPendentes.length > 0 && (
              <Badge className="bg-amber-500 text-white animate-pulse">
                {avaliacoesPendentes.length} pendente{avaliacoesPendentes.length > 1 ? 's' : ''}
              </Badge>
            )}
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {avaliacoesPendentes.length === 0 && avaliacoesRespondidas.length === 0 ? (
            <div className="text-center py-6">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-green-500" />
              <p className="text-sm font-medium text-green-700">Nenhuma avaliação no momento</p>
              <p className="text-xs text-slate-500 mt-1">Você será notificado quando houver novas avaliações</p>
            </div>
          ) : (
            <>
              {/* Avaliações Pendentes */}
              {avaliacoesPendentes.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-amber-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    Avaliações Pendentes
                  </h4>
                  {avaliacoesPendentes.map(av => (
                    <div 
                      key={av.id}
                      className="bg-white rounded-lg p-4 border border-amber-200 shadow-sm"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h5 className="font-medium text-slate-800">{av.name}</h5>
                          <div className="flex items-center gap-4 mt-1 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              Até {new Date(av.end_date).toLocaleDateString('pt-BR')}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              ~10 min
                            </span>
                          </div>
                        </div>
                        <Button 
                          onClick={() => iniciarAvaliacao(av)}
                          className="bg-amber-500 hover:bg-amber-600 text-white"
                          size="sm"
                        >
                          <Play className="w-4 h-4 mr-1" />
                          Iniciar
                        </Button>
                      </div>
                      <Alert className="mt-3 bg-amber-50 border-amber-200">
                        <Shield className="w-4 h-4 text-amber-600" />
                        <AlertDescription className="text-xs text-amber-700">
                          Suas respostas são anônimas e confidenciais. O objetivo é melhorar o ambiente de trabalho.
                        </AlertDescription>
                      </Alert>
                    </div>
                  ))}
                </div>
              )}

              {/* Avaliações Respondidas */}
              {avaliacoesRespondidas.length > 0 && (
                <div className="space-y-3 mt-4">
                  <h4 className="text-sm font-semibold text-green-700 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    Avaliações Concluídas
                  </h4>
                  {avaliacoesRespondidas.map(av => (
                    <div 
                      key={av.id}
                      className="bg-green-50 rounded-lg p-3 border border-green-200"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h5 className="font-medium text-green-800 text-sm">{av.name}</h5>
                          <p className="text-xs text-green-600 mt-0.5">Respondida com sucesso</p>
                        </div>
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Modal do Questionário */}
      <Dialog open={showQuestionario} onOpenChange={setShowQuestionario}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-amber-500" />
              {campanhaAtual?.name}
            </DialogTitle>
            <DialogDescription>
              Responda com sinceridade. Suas respostas são anônimas e confidenciais.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {/* Barra de progresso */}
            <div className="mb-6">
              <div className="flex justify-between text-sm text-slate-600 mb-2">
                <span>Pergunta {perguntaAtual + 1} de {PERGUNTAS_NR1.length}</span>
                <span>{Math.round(((perguntaAtual + 1) / PERGUNTAS_NR1.length) * 100)}%</span>
              </div>
              <Progress value={((perguntaAtual + 1) / PERGUNTAS_NR1.length) * 100} className="h-2" />
            </div>

            {/* Pergunta atual */}
            <div className="bg-slate-50 rounded-lg p-6 mb-6">
              <p className="text-lg font-medium text-slate-800 mb-6">
                {PERGUNTAS_NR1[perguntaAtual]}
              </p>
              
              <RadioGroup 
                value={respostas[`q${perguntaAtual + 1}`]?.toString() || ""}
                onValueChange={(val) => handleResposta(perguntaAtual, parseInt(val))}
                className="space-y-3"
              >
                {OPCOES_RESPOSTA.map(opcao => (
                  <div 
                    key={opcao.value}
                    className={`flex items-center space-x-3 p-3 rounded-lg border transition-all cursor-pointer
                      ${respostas[`q${perguntaAtual + 1}`] === opcao.value 
                        ? 'border-amber-500 bg-amber-50' 
                        : 'border-slate-200 hover:border-amber-300 hover:bg-amber-25'
                      }`}
                  >
                    <RadioGroupItem value={opcao.value.toString()} id={`q${perguntaAtual}-${opcao.value}`} />
                    <Label 
                      htmlFor={`q${perguntaAtual}-${opcao.value}`}
                      className="flex-1 cursor-pointer text-slate-700"
                    >
                      {opcao.label}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* Navegação entre perguntas */}
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                onClick={perguntaAnterior}
                disabled={perguntaAtual === 0}
              >
                Anterior
              </Button>

              <div className="flex gap-1">
                {PERGUNTAS_NR1.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setPerguntaAtual(idx)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      idx === perguntaAtual 
                        ? 'bg-amber-500 w-4' 
                        : respostas[`q${idx + 1}`] 
                          ? 'bg-green-500' 
                          : 'bg-slate-300'
                    }`}
                  />
                ))}
              </div>

              {perguntaAtual < PERGUNTAS_NR1.length - 1 ? (
                <Button
                  onClick={proximaPergunta}
                  disabled={!respostas[`q${perguntaAtual + 1}`]}
                >
                  Próxima
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              ) : (
                <Button
                  onClick={enviarAvaliacao}
                  disabled={enviando || Object.keys(respostas).length < PERGUNTAS_NR1.length}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {enviando ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4 mr-2" />
                  )}
                  Enviar Avaliação
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

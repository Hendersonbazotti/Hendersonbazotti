import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, Clock, CheckCircle2, AlertCircle, Loader2, 
  ChevronRight, Send, BarChart3, FileQuestion, Star,
  ThumbsUp, ThumbsDown, Minus
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// Cores por tipo
const TIPO_COLORS = {
  clima_organizacional: 'bg-blue-100 text-blue-700',
  satisfacao: 'bg-green-100 text-green-700',
  feedback_campanha: 'bg-purple-100 text-purple-700',
  avaliacao_treinamento: 'bg-amber-100 text-amber-700',
  checkin_psicossocial: 'bg-rose-100 text-rose-700',
  enquete_rapida: 'bg-cyan-100 text-cyan-700',
  outro: 'bg-slate-100 text-slate-700'
};

export default function PortalAvaliacoes({ colaboradorId }) {
  const [loading, setLoading] = useState(true);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [avaliacaoAtual, setAvaliacaoAtual] = useState(null);
  const [showResponder, setShowResponder] = useState(false);
  const [respostas, setRespostas] = useState({});
  const [processando, setProcessando] = useState(false);
  const [perguntaAtual, setPerguntaAtual] = useState(0);

  useEffect(() => {
    if (colaboradorId) {
      carregarAvaliacoes();
    }
  }, [colaboradorId]);

  const carregarAvaliacoes = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/nr1-social/avaliacoes/colaborador/${colaboradorId}`);
      setAvaliacoes(res.data.avaliacoes || []);
    } catch (error) {
      console.error('Erro ao carregar avaliacoes:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirAvaliacao = (avaliacao) => {
    if (avaliacao.ja_respondeu) {
      toast.info('Voce ja respondeu esta avaliacao');
      return;
    }
    setAvaliacaoAtual(avaliacao);
    setRespostas({});
    setPerguntaAtual(0);
    setShowResponder(true);
  };

  const handleResposta = (perguntaId, valor) => {
    setRespostas(prev => ({
      ...prev,
      [perguntaId]: valor
    }));
  };

  const proximaPergunta = () => {
    if (perguntaAtual < (avaliacaoAtual?.perguntas?.length || 0) - 1) {
      setPerguntaAtual(prev => prev + 1);
    }
  };

  const perguntaAnterior = () => {
    if (perguntaAtual > 0) {
      setPerguntaAtual(prev => prev - 1);
    }
  };

  const enviarRespostas = async () => {
    // Verificar perguntas obrigatorias
    const perguntasObrigatorias = avaliacaoAtual?.perguntas?.filter(p => p.obrigatoria) || [];
    const naoRespondidas = perguntasObrigatorias.filter(p => !respostas[p.id]);
    
    if (naoRespondidas.length > 0) {
      toast.error(`Responda todas as perguntas obrigatorias (${naoRespondidas.length} pendentes)`);
      return;
    }

    setProcessando(true);
    try {
      await axios.post(`${API}/api/nr1-social/avaliacoes/${avaliacaoAtual.id}/responder`, {
        colaborador_id: colaboradorId,
        respostas
      });
      toast.success('Avaliacao respondida com sucesso!');
      setShowResponder(false);
      carregarAvaliacoes();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar respostas');
    } finally {
      setProcessando(false);
    }
  };

  const renderPergunta = (pergunta) => {
    const valor = respostas[pergunta.id];

    switch (pergunta.tipo) {
      case 'multipla_escolha':
        return (
          <RadioGroup
            value={valor || ''}
            onValueChange={(v) => handleResposta(pergunta.id, v)}
            className="space-y-2"
          >
            {pergunta.opcoes?.map((opcao, idx) => (
              <div key={idx} className="flex items-center space-x-2">
                <RadioGroupItem value={opcao} id={`${pergunta.id}-${idx}`} />
                <Label htmlFor={`${pergunta.id}-${idx}`} className="cursor-pointer">{opcao}</Label>
              </div>
            ))}
          </RadioGroup>
        );

      case 'escala':
        return (
          <div className="space-y-4">
            <div className="flex justify-between text-sm text-slate-500">
              <span>Discordo totalmente</span>
              <span>Concordo totalmente</span>
            </div>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <Button
                  key={n}
                  type="button"
                  variant={valor === n ? "default" : "outline"}
                  className={`w-12 h-12 rounded-full ${valor === n ? 'bg-emerald-600' : ''}`}
                  onClick={() => handleResposta(pergunta.id, n)}
                >
                  {n}
                </Button>
              ))}
            </div>
          </div>
        );

      case 'sim_nao':
        return (
          <div className="flex justify-center gap-4">
            <Button
              type="button"
              variant={valor === 'sim' ? "default" : "outline"}
              className={`px-8 ${valor === 'sim' ? 'bg-green-600' : ''}`}
              onClick={() => handleResposta(pergunta.id, 'sim')}
            >
              <ThumbsUp className="w-4 h-4 mr-2" />
              Sim
            </Button>
            <Button
              type="button"
              variant={valor === 'nao' ? "default" : "outline"}
              className={`px-8 ${valor === 'nao' ? 'bg-red-600' : ''}`}
              onClick={() => handleResposta(pergunta.id, 'nao')}
            >
              <ThumbsDown className="w-4 h-4 mr-2" />
              Nao
            </Button>
          </div>
        );

      case 'texto_livre':
        return (
          <Textarea
            placeholder="Digite sua resposta..."
            value={valor || ''}
            onChange={(e) => handleResposta(pergunta.id, e.target.value)}
            className="min-h-[100px]"
          />
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <Card className="bg-slate-50">
        <CardContent className="py-8 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
        </CardContent>
      </Card>
    );
  }

  if (avaliacoes.length === 0) {
    return (
      <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
        <CardContent className="py-8 text-center">
          <ClipboardList className="w-12 h-12 mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">Nenhuma avaliacao disponivel</p>
        </CardContent>
      </Card>
    );
  }

  // Separar pendentes e respondidas
  const pendentes = avaliacoes.filter(a => !a.ja_respondeu);
  const respondidas = avaliacoes.filter(a => a.ja_respondeu);

  return (
    <>
      <div className="space-y-4" data-testid="avaliacoes-section">
        {/* Avaliacoes pendentes */}
        {pendentes.length > 0 && (
          <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2 text-blue-800">
                <FileQuestion className="w-5 h-5" />
                Avaliacoes Pendentes
                <Badge className="bg-blue-200 text-blue-800">{pendentes.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendentes.map((avaliacao) => (
                <div
                  key={avaliacao.id}
                  className="p-4 bg-white rounded-xl border border-blue-200 cursor-pointer hover:shadow-md transition-all"
                  onClick={() => abrirAvaliacao(avaliacao)}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium text-slate-900">{avaliacao.titulo}</h4>
                      <p className="text-sm text-slate-500 line-clamp-2">{avaliacao.descricao}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge className={TIPO_COLORS[avaliacao.tipo] || TIPO_COLORS.outro}>
                          {avaliacao.tipo.replace(/_/g, ' ')}
                        </Badge>
                        <span className="text-xs text-slate-400">
                          {avaliacao.perguntas?.length || 0} perguntas
                        </span>
                        {avaliacao.anonima && (
                          <Badge variant="outline" className="text-xs">Anonima</Badge>
                        )}
                      </div>
                    </div>
                    <Button size="sm" className="bg-blue-500 hover:bg-blue-600">
                      <Send className="w-4 h-4 mr-1" />
                      Responder
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Avaliacoes respondidas */}
        {respondidas.length > 0 && (
          <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2 text-slate-700">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                Avaliacoes Respondidas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {respondidas.map((avaliacao) => (
                <div
                  key={avaliacao.id}
                  className="p-4 bg-white rounded-xl border border-slate-200"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium text-slate-900">{avaliacao.titulo}</h4>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge className={TIPO_COLORS[avaliacao.tipo] || TIPO_COLORS.outro}>
                          {avaliacao.tipo.replace(/_/g, ' ')}
                        </Badge>
                        <Badge className="bg-green-100 text-green-700">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          Respondida
                        </Badge>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400">
                      {avaliacao.data_resposta && new Date(avaliacao.data_resposta).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Modal de Responder */}
      <Dialog open={showResponder} onOpenChange={setShowResponder}>
        <DialogContent className="max-w-lg mx-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-slate-700" />
              {avaliacaoAtual?.titulo}
            </DialogTitle>
            <DialogDescription>
              {avaliacaoAtual?.anonima && (
                <Badge variant="outline" className="mt-1">Suas respostas sao anonimas</Badge>
              )}
            </DialogDescription>
          </DialogHeader>

          {avaliacaoAtual?.perguntas && avaliacaoAtual.perguntas.length > 0 && (
            <>
              {/* Progresso */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">
                    Pergunta {perguntaAtual + 1} de {avaliacaoAtual.perguntas.length}
                  </span>
                  <span className="text-slate-400">
                    {Math.round(((perguntaAtual + 1) / avaliacaoAtual.perguntas.length) * 100)}%
                  </span>
                </div>
                <Progress 
                  value={((perguntaAtual + 1) / avaliacaoAtual.perguntas.length) * 100} 
                  className="h-2"
                />
              </div>

              {/* Pergunta atual */}
              <div className="py-4 space-y-4">
                <div>
                  <h4 className="font-medium text-slate-900 mb-1">
                    {avaliacaoAtual.perguntas[perguntaAtual].texto}
                    {avaliacaoAtual.perguntas[perguntaAtual].obrigatoria && (
                      <span className="text-red-500 ml-1">*</span>
                    )}
                  </h4>
                </div>
                {renderPergunta(avaliacaoAtual.perguntas[perguntaAtual])}
              </div>
            </>
          )}

          <DialogFooter className="gap-2">
            <div className="flex justify-between w-full">
              <Button 
                variant="outline" 
                onClick={perguntaAnterior}
                disabled={perguntaAtual === 0}
              >
                Anterior
              </Button>
              
              {perguntaAtual < (avaliacaoAtual?.perguntas?.length || 0) - 1 ? (
                <Button onClick={proximaPergunta}>
                  Proxima
                </Button>
              ) : (
                <Button 
                  className="bg-emerald-600 hover:bg-emerald-700"
                  onClick={enviarRespostas}
                  disabled={processando}
                >
                  {processando ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Send className="w-4 h-4 mr-2" />
                  )}
                  Enviar
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

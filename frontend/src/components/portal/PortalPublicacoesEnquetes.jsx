import React, { useState, useEffect } from 'react';
import { 
  Newspaper, Clock, Eye, Calendar, CheckCircle2,
  BarChart3, Loader2, MessageSquare, Send
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

const TIPO_COLORS = {
  comunicado: 'bg-blue-100 text-blue-700',
  noticia: 'bg-teal-100 text-teal-700',
  evento: 'bg-green-100 text-green-700',
  alerta: 'bg-red-100 text-red-700',
  aviso: 'bg-amber-100 text-amber-700'
};

export default function PortalPublicacoesEnquetes({ empresaId, colaboradorId }) {
  const [loading, setLoading] = useState(true);
  const [publicacoes, setPublicacoes] = useState([]);
  const [enquetes, setEnquetes] = useState([]);
  const [respondendo, setRespondendo] = useState(null);
  const [respostas, setRespostas] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [enquetesRespondidas, setEnquetesRespondidas] = useState(new Set());

  useEffect(() => {
    if (empresaId) loadAll();
  }, [empresaId]);

  const loadAll = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('portal_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      const [pubRes, enqRes] = await Promise.all([
        axios.get(`${API}/api/portal-colaborador/publicacoes/${empresaId}`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/portal-colaborador/enquetes-ativas/${empresaId}`, { headers }).catch(() => ({ data: [] }))
      ]);
      
      setPublicacoes(pubRes.data?.publicacoes || pubRes.data || []);
      setEnquetes(enqRes.data?.enquetes || enqRes.data || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResponderEnquete = async (enqueteId) => {
    const enquete = enquetes.find(e => e.id === enqueteId);
    if (!enquete) return;
    
    const perguntas = enquete.perguntas || [];
    const answered = Object.keys(respostas).length;
    if (answered < perguntas.length) {
      toast.error('Responda todas as perguntas antes de enviar.');
      return;
    }
    
    setEnviando(true);
    try {
      const token = localStorage.getItem('portal_token');
      await axios.post(
        `${API}/api/portal-colaborador/enquete/${enqueteId}/responder`,
        { respostas, colaborador_id: colaboradorId },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      toast.success('Resposta enviada com sucesso! Obrigado pela participação.');
      setRespondendo(null);
      setRespostas({});
      setEnquetesRespondidas(prev => new Set([...prev, enqueteId]));
    } catch (error) {
      const msg = error.response?.data?.detail || 'Erro ao enviar resposta';
      toast.error(msg);
    } finally {
      setEnviando(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-white">
        <CardContent className="py-8 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-teal-600 mx-auto" />
        </CardContent>
      </Card>
    );
  }

  const hasContent = publicacoes.length > 0 || enquetes.length > 0;

  if (!hasContent) return null;

  return (
    <div className="space-y-4" data-testid="portal-publicacoes-enquetes">
      {/* Publicações / Notícias */}
      {publicacoes.length > 0 && (
        <Card className="bg-white border shadow-sm" data-testid="portal-publicacoes-section">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
              <Newspaper className="h-5 w-5 text-teal-600" />
              Notícias e Comunicados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {publicacoes.map((pub, idx) => (
                <div 
                  key={pub.id || idx}
                  className="p-4 rounded-lg border border-slate-200 bg-gradient-to-r from-slate-50 to-white hover:border-teal-300 transition-colors"
                  data-testid={`publicacao-portal-${idx}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Newspaper className="h-5 w-5 text-teal-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-slate-800">{pub.titulo}</h3>
                        <Badge className={TIPO_COLORS[pub.tipo] || TIPO_COLORS.comunicado} variant="outline">
                          {pub.tipo === 'noticia' ? 'Notícia' : pub.tipo === 'evento' ? 'Evento' : 'Comunicado'}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">{pub.conteudo}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(pub.created_at).toLocaleDateString('pt-BR')}
                        </span>
                        {pub.data_evento && (
                          <span className="flex items-center gap-1 text-teal-600 font-medium">
                            <Clock className="h-3 w-3" />
                            Evento: {pub.data_evento}
                          </span>
                        )}
                        {pub.local_evento && (
                          <span className="text-slate-500">{pub.local_evento}</span>
                        )}
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {pub.visualizacoes || 0} visualizações
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Enquetes Ativas */}
      {enquetes.length > 0 && (
        <Card className="bg-white border shadow-sm" data-testid="portal-enquetes-section">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
              <BarChart3 className="h-5 w-5 text-purple-600" />
              Enquetes - Participe!
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {enquetes.map((enq, idx) => {
                const isResponding = respondendo === enq.id;
                const jaRespondeu = enquetesRespondidas.has(enq.id);
                
                return (
                  <div 
                    key={enq.id || idx}
                    className={`p-4 rounded-lg border transition-colors ${
                      jaRespondeu ? 'border-green-300 bg-green-50' : 'border-purple-200 bg-gradient-to-r from-purple-50 to-white'
                    }`}
                    data-testid={`enquete-portal-${idx}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-slate-800">{enq.titulo}</h3>
                        {enq.descricao && <p className="text-sm text-slate-500 mt-0.5">{enq.descricao}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        {enq.anonima && (
                          <Badge variant="outline" className="text-xs border-green-300 text-green-600">Anônima</Badge>
                        )}
                        <Badge className="bg-purple-100 text-purple-700 text-xs">
                          {enq.total_respostas || 0} respostas
                        </Badge>
                      </div>
                    </div>
                    
                    {jaRespondeu ? (
                      <div className="flex items-center gap-2 text-green-600 text-sm py-2">
                        <CheckCircle2 className="h-5 w-5" />
                        <span className="font-medium">Obrigado! Sua resposta foi registrada.</span>
                      </div>
                    ) : !isResponding ? (
                      <Button 
                        size="sm" 
                        className="mt-2 bg-purple-600 hover:bg-purple-700"
                        onClick={() => { setRespondendo(enq.id); setRespostas({}); }}
                        data-testid={`responder-enquete-${idx}`}
                      >
                        <MessageSquare className="h-4 w-4 mr-1" />
                        Responder Enquete
                      </Button>
                    ) : (
                      /* Form de respostas */
                      <div className="mt-3 space-y-4">
                        <Separator />
                        {(enq.perguntas || []).map((pergunta, pIdx) => (
                          <div key={pergunta.id || pIdx} className="space-y-2">
                            <p className="text-sm font-medium text-slate-700">
                              {pIdx + 1}. {pergunta.texto}
                            </p>
                            <RadioGroup
                              value={respostas[pergunta.id] || ''}
                              onValueChange={(v) => setRespostas(prev => ({...prev, [pergunta.id]: v}))}
                            >
                              {(pergunta.opcoes || []).map((opcao, oIdx) => (
                                <div key={oIdx} className="flex items-center space-x-2">
                                  <RadioGroupItem 
                                    value={opcao} 
                                    id={`${enq.id}-${pergunta.id}-${oIdx}`}
                                    className="border-purple-400 text-purple-600"
                                  />
                                  <Label htmlFor={`${enq.id}-${pergunta.id}-${oIdx}`} className="text-sm cursor-pointer">
                                    {opcao}
                                  </Label>
                                </div>
                              ))}
                            </RadioGroup>
                          </div>
                        ))}
                        <div className="flex gap-2 pt-2">
                          <Button
                            size="sm"
                            className="bg-purple-600 hover:bg-purple-700"
                            onClick={() => handleResponderEnquete(enq.id)}
                            disabled={enviando}
                            data-testid={`enviar-resposta-${idx}`}
                          >
                            <Send className="h-4 w-4 mr-1" />
                            {enviando ? 'Enviando...' : 'Enviar Respostas'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => { setRespondendo(null); setRespostas({}); }}
                          >
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

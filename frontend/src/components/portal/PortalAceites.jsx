import React, { useState, useEffect } from 'react';
import { 
  FileCheck, FileText, Shield, Clock, CheckCircle2, 
  AlertCircle, Loader2, ChevronDown, ChevronUp,
  Eye, History, AlertTriangle, Check, X, Fingerprint,
  Calendar, Globe, Monitor, ScrollText, BadgeCheck
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger
} from '@/components/ui/collapsible';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger
} from '@/components/ui/accordion';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// Ícones por categoria
const CATEGORIA_ICONS = {
  telemedicina: FileCheck,
  plataforma: Shield,
  financeiro: FileText,
  comunicacao: ScrollText,
  treinamento: BadgeCheck,
  documento: FileText
};

// Cores por categoria
const CATEGORIA_COLORS = {
  telemedicina: 'rose',
  plataforma: 'blue',
  financeiro: 'emerald',
  comunicacao: 'amber',
  treinamento: 'purple',
  documento: 'slate'
};

export default function PortalAceites({ 
  colaboradorId, 
  tiposFiltrar = null, // Array de tipos específicos para mostrar
  modoCompacto = false,
  onAceiteRegistrado = null,
  mostrarHistorico = true,
  mostrarPendentes = true
}) {
  const [loading, setLoading] = useState(true);
  const [aceites, setAceites] = useState([]);
  const [pendentes, setPendentes] = useState([]);
  const [tiposDisponiveis, setTiposDisponiveis] = useState([]);
  const [expanded, setExpanded] = useState(true);
  
  // Modal states
  const [showTermoModal, setShowTermoModal] = useState(false);
  const [showHistoricoModal, setShowHistoricoModal] = useState(false);
  const [showDetalheModal, setShowDetalheModal] = useState(false);
  const [termoAtual, setTermoAtual] = useState(null);
  const [aceiteDetalhe, setAceiteDetalhe] = useState(null);
  const [processando, setProcessando] = useState(false);
  
  // Aceite state
  const [aceiteConfirmado, setAceiteConfirmado] = useState(false);
  const [leituraConcluida, setLeituraConcluida] = useState(false);

  useEffect(() => {
    if (colaboradorId) {
      carregarDados();
    }
  }, [colaboradorId, tiposFiltrar]);

  const carregarDados = async () => {
    try {
      setLoading(true);
      
      // Carregar aceites do colaborador
      const resAceites = await axios.get(
        `${API}/api/portal-colaborador/telemedicina/aceites/colaborador/${colaboradorId}`
      );
      setAceites(resAceites.data.aceites || []);
      setTiposDisponiveis(resAceites.data.tipos_disponiveis || []);
      
      // Verificar pendentes
      const tipos = tiposFiltrar || ['adesao_telemedicina', 'termos_uso', 'politica_privacidade', 'cobranca_telemedicina'];
      const resPendentes = await axios.post(
        `${API}/api/portal-colaborador/telemedicina/aceites/verificar-obrigatorios`,
        {
          colaborador_id: colaboradorId,
          tipos_verificar: tipos
        }
      );
      setPendentes(resPendentes.data.pendentes || []);
      
    } catch (error) {
      console.error('Erro ao carregar aceites:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirTermo = async (tipo) => {
    try {
      const res = await axios.get(
        `${API}/api/portal-colaborador/telemedicina/aceites/termo-vigente/${tipo}`
      );
      setTermoAtual({
        ...res.data,
        tipo
      });
      setAceiteConfirmado(false);
      setLeituraConcluida(false);
      setShowTermoModal(true);
    } catch (error) {
      toast.error('Erro ao carregar termo');
    }
  };

  const registrarAceite = async () => {
    if (!aceiteConfirmado || !leituraConcluida) {
      toast.error('É necessário ler o termo e confirmar o aceite');
      return;
    }

    setProcessando(true);
    try {
      await axios.post(`${API}/api/portal-colaborador/telemedicina/aceites/registrar`, {
        colaborador_id: colaboradorId,
        tipo_aceite: termoAtual.tipo,
        aceito: true
      });

      toast.success('Aceite registrado com sucesso!');
      setShowTermoModal(false);
      setTermoAtual(null);
      carregarDados();
      
      if (onAceiteRegistrado) {
        onAceiteRegistrado(termoAtual.tipo);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao registrar aceite');
    } finally {
      setProcessando(false);
    }
  };

  const verDetalheAceite = async (aceiteId) => {
    try {
      const res = await axios.get(
        `${API}/api/portal-colaborador/telemedicina/aceites/detalhe/${aceiteId}`
      );
      setAceiteDetalhe(res.data);
      setShowDetalheModal(true);
    } catch (error) {
      toast.error('Erro ao carregar detalhes');
    }
  };

  const formatarData = (data) => {
    if (!data) return '-';
    return new Date(data).toLocaleString('pt-BR');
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

  const temPendentes = pendentes.length > 0;
  const temAceites = aceites.length > 0;

  // Agrupar aceites por categoria
  const aceitesPorCategoria = aceites.reduce((acc, aceite) => {
    const cat = aceite.categoria || 'outros';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(aceite);
    return acc;
  }, {});

  return (
    <>
      <Collapsible open={expanded} onOpenChange={setExpanded}>
        <Card 
          className={`border-2 ${temPendentes ? 'border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50' : 'border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50'}`}
          data-testid="aceites-section"
        >
          <CollapsibleTrigger className="w-full">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between text-lg">
                <div className="flex items-center gap-2">
                  <div className={`p-2 rounded-lg ${temPendentes ? 'bg-amber-100' : 'bg-emerald-100'}`}>
                    <FileCheck className={`w-5 h-5 ${temPendentes ? 'text-amber-600' : 'text-emerald-600'}`} />
                  </div>
                  <span className={temPendentes ? 'text-amber-800' : 'text-emerald-800'}>
                    Aceites e Termos
                  </span>
                  {temPendentes && (
                    <Badge className="bg-amber-100 text-amber-700">
                      {pendentes.length} pendente{pendentes.length > 1 ? 's' : ''}
                    </Badge>
                  )}
                  {!temPendentes && temAceites && (
                    <Badge className="bg-emerald-100 text-emerald-700">
                      Tudo em dia
                    </Badge>
                  )}
                </div>
                {expanded ? (
                  <ChevronUp className={`w-5 h-5 ${temPendentes ? 'text-amber-600' : 'text-emerald-600'}`} />
                ) : (
                  <ChevronDown className={`w-5 h-5 ${temPendentes ? 'text-amber-600' : 'text-emerald-600'}`} />
                )}
              </CardTitle>
            </CardHeader>
          </CollapsibleTrigger>

          <CollapsibleContent>
            <CardContent className="space-y-4">
              {/* Aceites Pendentes */}
              {mostrarPendentes && temPendentes && (
                <div className="space-y-3">
                  <Alert className="bg-amber-100 border-amber-300">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <AlertDescription className="text-amber-800">
                      Você possui <strong>{pendentes.length}</strong> aceite{pendentes.length > 1 ? 's' : ''} pendente{pendentes.length > 1 ? 's' : ''}. 
                      Complete para continuar utilizando todos os recursos.
                    </AlertDescription>
                  </Alert>

                  {pendentes.map((pendente) => {
                    const Icon = CATEGORIA_ICONS[pendente.categoria] || FileText;
                    return (
                      <div 
                        key={pendente.tipo}
                        className="p-4 bg-white rounded-xl border border-amber-200 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                            <Icon className="w-5 h-5 text-amber-600" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{pendente.nome}</p>
                            <p className="text-xs text-slate-500">{pendente.descricao}</p>
                            {pendente.versao_vigente && (
                              <Badge variant="outline" className="text-xs mt-1">
                                Versao {pendente.versao_vigente}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <Button 
                          size="sm"
                          className="bg-amber-500 hover:bg-amber-600"
                          onClick={() => abrirTermo(pendente.tipo)}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Ler e Aceitar
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Sem pendentes - Status OK */}
              {!temPendentes && (
                <div className="flex items-center gap-3 p-4 bg-emerald-100 rounded-xl">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  <div>
                    <p className="font-medium text-emerald-800">Todos os aceites em dia!</p>
                    <p className="text-sm text-emerald-600">
                      Você está em conformidade com todos os termos obrigatórios.
                    </p>
                  </div>
                </div>
              )}

              {/* Histórico de Aceites */}
              {mostrarHistorico && temAceites && (
                <>
                  <Separator className="my-4" />
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium text-slate-700 flex items-center gap-2">
                        <History className="w-4 h-4" />
                        Histórico de Aceites
                      </h4>
                      <Badge variant="outline">{aceites.length} registro{aceites.length > 1 ? 's' : ''}</Badge>
                    </div>

                    <Accordion type="single" collapsible className="w-full">
                      {Object.entries(aceitesPorCategoria).map(([categoria, lista]) => {
                        const Icon = CATEGORIA_ICONS[categoria] || FileText;
                        const color = CATEGORIA_COLORS[categoria] || 'slate';
                        
                        return (
                          <AccordionItem key={categoria} value={categoria}>
                            <AccordionTrigger className="text-sm hover:no-underline">
                              <div className="flex items-center gap-2">
                                <Icon className={`w-4 h-4 text-${color}-500`} />
                                <span className="capitalize">{categoria}</span>
                                <Badge variant="outline" className="text-xs ml-2">
                                  {lista.length}
                                </Badge>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent>
                              <div className="space-y-2 pl-6">
                                {lista.slice(0, 5).map((aceite) => (
                                  <div 
                                    key={aceite.id}
                                    className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-sm"
                                  >
                                    <div>
                                      <p className="font-medium text-slate-800">{aceite.titulo_termo}</p>
                                      <p className="text-xs text-slate-500">
                                        {formatarData(aceite.data_hora_aceite)} - v{aceite.versao_termo}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {aceite.aceito ? (
                                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                                      ) : (
                                        <X className="w-4 h-4 text-red-500" />
                                      )}
                                      <Button 
                                        variant="ghost" 
                                        size="sm"
                                        className="h-7 px-2"
                                        onClick={() => verDetalheAceite(aceite.id)}
                                      >
                                        <Eye className="w-3 h-3" />
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                                {lista.length > 5 && (
                                  <p className="text-xs text-slate-500 text-center">
                                    +{lista.length - 5} registros anteriores
                                  </p>
                                )}
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  </div>
                </>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      {/* Modal Termo para Aceite */}
      <Dialog open={showTermoModal} onOpenChange={setShowTermoModal}>
        <DialogContent className="max-w-2xl mx-4 max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScrollText className="w-5 h-5 text-slate-700" />
              {termoAtual?.termo?.titulo || termoAtual?.tipo_config?.nome}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-2">
              {termoAtual?.termo && (
                <>
                  <Badge variant="outline">Versao {termoAtual.termo.versao}</Badge>
                  <span className="text-xs text-slate-500">
                    Vigente desde {termoAtual.termo.data_vigencia}
                  </span>
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="h-[400px] pr-4">
            <div className="prose prose-sm max-w-none">
              {termoAtual?.termo?.texto ? (
                <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans bg-slate-50 p-4 rounded-lg">
                  {termoAtual.termo.texto}
                </pre>
              ) : (
                <Alert>
                  <AlertCircle className="w-4 h-4" />
                  <AlertDescription>
                    {termoAtual?.mensagem || 'Termo não disponível'}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </ScrollArea>

          <Separator />

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Checkbox 
                id="leitura"
                checked={leituraConcluida}
                onCheckedChange={setLeituraConcluida}
              />
              <label htmlFor="leitura" className="text-sm text-slate-700 cursor-pointer">
                Declaro que li integralmente o documento acima.
              </label>
            </div>

            <div className="flex items-start gap-3">
              <Checkbox 
                id="aceite"
                checked={aceiteConfirmado}
                onCheckedChange={setAceiteConfirmado}
                disabled={!leituraConcluida}
              />
              <label htmlFor="aceite" className={`text-sm cursor-pointer ${leituraConcluida ? 'text-slate-700' : 'text-slate-400'}`}>
                <strong>Aceito e concordo</strong> com todos os termos e condições descritos no documento.
              </label>
            </div>

            <Alert className="bg-blue-50 border-blue-200">
              <Fingerprint className="w-4 h-4 text-blue-600" />
              <AlertDescription className="text-blue-800 text-xs">
                Ao confirmar, seu aceite sera registrado com data/hora, IP e identificador unico para fins de auditoria.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowTermoModal(false)} disabled={processando}>
              Cancelar
            </Button>
            <Button 
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={registrarAceite}
              disabled={processando || !aceiteConfirmado || !leituraConcluida}
            >
              {processando ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" />Registrando...</>
              ) : (
                <><Check className="w-4 h-4 mr-2" />Confirmar Aceite</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Detalhe do Aceite */}
      <Dialog open={showDetalheModal} onOpenChange={setShowDetalheModal}>
        <DialogContent className="max-w-lg mx-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-slate-700" />
              Detalhes do Aceite
            </DialogTitle>
          </DialogHeader>

          {aceiteDetalhe && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-lg space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Titulo</span>
                  <span className="text-sm font-medium">{aceiteDetalhe.aceite?.titulo_termo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Versao</span>
                  <Badge variant="outline">{aceiteDetalhe.aceite?.versao_termo}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Data/Hora</span>
                  <span className="text-sm font-medium">
                    {formatarData(aceiteDetalhe.aceite?.data_hora_aceite)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Status</span>
                  {aceiteDetalhe.aceite?.aceito ? (
                    <Badge className="bg-green-100 text-green-700">Aceito</Badge>
                  ) : (
                    <Badge className="bg-red-100 text-red-700">Recusado</Badge>
                  )}
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-slate-700">Trilha de Auditoria</h4>
                <div className="p-3 bg-slate-50 rounded-lg space-y-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Globe className="w-3 h-3 text-slate-400" />
                    <span className="text-slate-500">IP:</span>
                    <code className="bg-slate-200 px-1 rounded">{aceiteDetalhe.aceite?.ip}</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <Monitor className="w-3 h-3 text-slate-400" />
                    <span className="text-slate-500">Origem:</span>
                    <code className="bg-slate-200 px-1 rounded">{aceiteDetalhe.aceite?.origem}</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <Fingerprint className="w-3 h-3 text-slate-400" />
                    <span className="text-slate-500">Hash:</span>
                    <code className="bg-slate-200 px-1 rounded text-[10px] truncate max-w-[200px]">
                      {aceiteDetalhe.aceite?.hash_documento}
                    </code>
                  </div>
                </div>
              </div>

              {/* Verificacao de Integridade */}
              <div className={`p-3 rounded-lg flex items-center gap-2 ${
                aceiteDetalhe.verificacao_integridade?.integridade_ok 
                  ? 'bg-green-50 border border-green-200' 
                  : 'bg-red-50 border border-red-200'
              }`}>
                {aceiteDetalhe.verificacao_integridade?.integridade_ok ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-700">Integridade verificada</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <span className="text-sm text-red-700">Falha na verificacao de integridade</span>
                  </>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDetalheModal(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

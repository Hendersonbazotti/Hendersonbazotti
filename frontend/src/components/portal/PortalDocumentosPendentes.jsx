/**
 * PortalDocumentosPendentes - Componente para exibir documentos pendentes de assinatura
 * 
 * Fluxo de assinatura:
 * 1. Responsável do Setor recebe documento para assinar (confirma execução das ações)
 * 2. Após assinatura do responsável, documento é enviado para todos os colaboradores do setor
 * 3. Colaboradores confirmam participação (SIM/NÃO)
 * 4. Prazo de 10 dias com countdown
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  FileText, Clock, AlertTriangle, CheckCircle2, XCircle,
  PenTool, Send, User, Building2, Calendar, Timer,
  ClipboardList, Shield, Loader2
} from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PortalDocumentosPendentes({ colaboradorId, colaboradorEmail, colaboradorCpf }) {
  const [loading, setLoading] = useState(true);
  const [documentos, setDocumentos] = useState([]);
  const [documentoSelecionado, setDocumentoSelecionado] = useState(null);
  const [showAssinaturaModal, setShowAssinaturaModal] = useState(false);
  const [assinando, setAssinando] = useState(false);
  
  // Estados para assinatura do colaborador
  const [participou, setParticipou] = useState(null);
  const [observacao, setObservacao] = useState('');
  const [confirmouLeitura, setConfirmouLeitura] = useState(false);

  useEffect(() => {
    if (colaboradorId) {
      carregarDocumentos();
    }
  }, [colaboradorId]);

  const carregarDocumentos = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('portal_token');
      
      // Buscar documentos pendentes para este colaborador
      const res = await axios.get(
        `${API}/api/portal-colaborador/documentos-pendentes/${colaboradorId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setDocumentos(res.data.documentos || []);
    } catch (error) {
      console.error('Erro ao carregar documentos:', error);
      // Não mostrar erro se não houver documentos
    } finally {
      setLoading(false);
    }
  };

  const calcularDiasRestantes = (prazo) => {
    if (!prazo) return null;
    const prazoDate = new Date(prazo);
    const hoje = new Date();
    const diff = Math.ceil((prazoDate - hoje) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const handleAbrirAssinatura = (doc) => {
    setDocumentoSelecionado(doc);
    setParticipou(null);
    setObservacao('');
    setConfirmouLeitura(false);
    setShowAssinaturaModal(true);
  };

  const handleAssinarResponsavel = async () => {
    if (!confirmouLeitura) {
      toast.error('Confirme que leu e executou as ações');
      return;
    }
    
    setAssinando(true);
    try {
      const token = localStorage.getItem('portal_token');
      
      await axios.post(
        `${API}/api/plano-acao-inteligente/documentos/${documentoSelecionado.id}/assinar-responsavel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Documento assinado com sucesso! Enviado para os colaboradores do setor.');
      setShowAssinaturaModal(false);
      carregarDocumentos();
    } catch (error) {
      console.error('Erro ao assinar:', error);
      toast.error(error.response?.data?.detail || 'Erro ao assinar documento');
    } finally {
      setAssinando(false);
    }
  };

  const handleAssinarColaborador = async () => {
    if (participou === null) {
      toast.error('Selecione SIM ou NÃO');
      return;
    }
    
    if (!confirmouLeitura) {
      toast.error('Confirme que leu o documento');
      return;
    }
    
    setAssinando(true);
    try {
      const token = localStorage.getItem('portal_token');
      
      await axios.post(
        `${API}/api/plano-acao-inteligente/documentos/${documentoSelecionado.id}/assinar-colaborador`,
        {
          participou,
          observacao: observacao || null
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Sua confirmação foi registrada com sucesso!');
      setShowAssinaturaModal(false);
      carregarDocumentos();
    } catch (error) {
      console.error('Erro ao assinar:', error);
      toast.error(error.response?.data?.detail || 'Erro ao registrar confirmação');
    } finally {
      setAssinando(false);
    }
  };

  if (loading) {
    return (
      <Card className="border-slate-200">
        <CardContent className="py-8">
          <div className="flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
            <span className="ml-2 text-slate-500">Carregando documentos...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (documentos.length === 0) {
    // Mostrar área vazia visível para documentos pendentes
    return (
      <Card className="border-2 border-dashed border-slate-300 bg-slate-50/50" data-testid="documentos-pendentes-vazio">
        <CardContent className="py-8">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
              <FileText className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-medium text-slate-600 mb-1">
              Área de Documentos para Assinar
            </h3>
            <p className="text-sm text-slate-500">
              Quando houver documentos para você assinar, eles aparecerão aqui
            </p>
            <Badge variant="outline" className="mt-3 text-slate-500">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Nenhum documento pendente
            </Badge>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-amber-200 bg-amber-50/50" data-testid="documentos-pendentes-section">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-800">
            <FileText className="w-5 h-5" />
            Documentos Pendentes de Assinatura
            <Badge variant="secondary" className="bg-amber-200 text-amber-800 ml-2">
              {documentos.length}
            </Badge>
          </CardTitle>
          <CardDescription className="text-amber-700">
            Você tem documentos aguardando sua assinatura
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {documentos.map((doc) => {
              const diasRestantes = calcularDiasRestantes(doc.prazo_assinatura);
              const expirado = diasRestantes !== null && diasRestantes < 0;
              const urgente = diasRestantes !== null && diasRestantes <= 3 && !expirado;
              
              return (
                <div
                  key={doc.id}
                  className={`p-4 rounded-lg border ${
                    expirado ? 'bg-red-50 border-red-200' :
                    urgente ? 'bg-amber-50 border-amber-300' :
                    'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <ClipboardList className={`w-4 h-4 ${expirado ? 'text-red-600' : 'text-teal-600'}`} />
                        <span className="font-medium text-slate-800">{doc.titulo}</span>
                        {doc.tipo === 'plano_acao' && (
                          <Badge variant="outline" className="text-xs">Plano de Ação</Badge>
                        )}
                        {doc.tipo_assinatura === 'responsavel' && (
                          <Badge className="bg-blue-100 text-blue-700 text-xs">Você é o Responsável</Badge>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap gap-4 text-sm text-slate-500 mt-2">
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          {doc.setor_nome}
                        </span>
                        {doc.campanha_nome && (
                          <span className="flex items-center gap-1">
                            <Shield className="w-3 h-3" />
                            {doc.campanha_nome}
                          </span>
                        )}
                        {diasRestantes !== null && (
                          <span className={`flex items-center gap-1 font-medium ${
                            expirado ? 'text-red-600' :
                            urgente ? 'text-amber-600' :
                            'text-slate-600'
                          }`}>
                            <Timer className="w-3 h-3" />
                            {expirado ? 'Prazo expirado' : `${diasRestantes} dias restantes`}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <Button
                      onClick={() => handleAbrirAssinatura(doc)}
                      disabled={expirado}
                      className={expirado ? 'bg-slate-400' : 'bg-teal-600 hover:bg-teal-700'}
                      data-testid={`btn-assinar-doc-${doc.id}`}
                    >
                      <PenTool className="w-4 h-4 mr-2" />
                      {expirado ? 'Expirado' : 'Assinar'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Modal de Assinatura */}
      <Dialog open={showAssinaturaModal} onOpenChange={setShowAssinaturaModal}>
        <DialogContent className="max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PenTool className="w-5 h-5 text-teal-600" />
              Assinar Documento
            </DialogTitle>
            <DialogDescription>
              {documentoSelecionado?.titulo}
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[60vh] pr-4">
            {documentoSelecionado && (
              <div className="space-y-6 py-4">
                {/* Informações do documento */}
                <div className="bg-slate-50 rounded-lg p-4">
                  <h4 className="font-medium text-slate-800 mb-3">Informações do Documento</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-500">Setor:</span>
                      <span className="ml-2 text-slate-800">{documentoSelecionado.setor_nome}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Campanha:</span>
                      <span className="ml-2 text-slate-800">{documentoSelecionado.campanha_nome || 'N/A'}</span>
                    </div>
                    {documentoSelecionado.risco_geral && (
                      <div>
                        <span className="text-slate-500">Nível de Risco:</span>
                        <Badge 
                          className={`ml-2 ${
                            documentoSelecionado.risco_geral.nivel === 'alto' ? 'bg-red-100 text-red-700' :
                            documentoSelecionado.risco_geral.nivel === 'medio' ? 'bg-amber-100 text-amber-700' :
                            'bg-green-100 text-green-700'
                          }`}
                        >
                          {documentoSelecionado.risco_geral.nivel?.toUpperCase()}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>

                {/* Ações recomendadas */}
                {documentoSelecionado.acoes_recomendadas?.length > 0 && (
                  <div className="bg-teal-50 rounded-lg p-4 border border-teal-200">
                    <h4 className="font-medium text-teal-800 mb-3">Ações Realizadas pelo Setor</h4>
                    <div className="space-y-2">
                      {documentoSelecionado.acoes_recomendadas.map((acao, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 flex-shrink-0" />
                          <span className="text-teal-700">{acao.titulo}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Assinatura do Responsável já presente */}
                {documentoSelecionado.assinatura_responsavel && (
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <h4 className="font-medium text-blue-800 mb-2">Assinatura do Responsável</h4>
                    <div className="text-sm text-blue-700">
                      <p><strong>{documentoSelecionado.assinatura_responsavel.nome}</strong></p>
                      <p>Assinado em: {new Date(documentoSelecionado.assinatura_responsavel.data).toLocaleDateString('pt-BR')}</p>
                      <p className="italic mt-1">"{documentoSelecionado.assinatura_responsavel.confirmacao}"</p>
                    </div>
                  </div>
                )}

                {/* Formulário de assinatura */}
                {documentoSelecionado.tipo_assinatura === 'responsavel' ? (
                  // Assinatura do Responsável
                  <div className="space-y-4">
                    <Alert className="bg-blue-50 border-blue-200">
                      <User className="h-4 w-4 text-blue-600" />
                      <AlertDescription className="text-blue-800">
                        Como <strong>Responsável pelo Setor</strong>, ao assinar você confirma que as ações 
                        descritas foram executadas. Após sua assinatura, o documento será enviado para 
                        todos os colaboradores do setor confirmarem sua participação.
                      </AlertDescription>
                    </Alert>

                    <div className="flex items-start space-x-2 p-4 bg-slate-50 rounded-lg">
                      <Checkbox 
                        id="confirmar-leitura-resp"
                        checked={confirmouLeitura}
                        onCheckedChange={setConfirmouLeitura}
                      />
                      <Label htmlFor="confirmar-leitura-resp" className="text-sm leading-relaxed cursor-pointer">
                        Confirmo que li o documento e que as ações descritas foram <strong>executadas no setor</strong> 
                        conforme o plano de ação gerado pela avaliação NR-1.
                      </Label>
                    </div>
                  </div>
                ) : (
                  // Assinatura do Colaborador
                  <div className="space-y-4">
                    <Alert className="bg-teal-50 border-teal-200">
                      <ClipboardList className="h-4 w-4 text-teal-600" />
                      <AlertDescription className="text-teal-800">
                        Por favor, confirme se você <strong>participou das ações</strong> descritas neste 
                        plano de ação realizadas pelo seu setor.
                      </AlertDescription>
                    </Alert>

                    <div className="space-y-3">
                      <Label className="text-sm font-medium">Você participou das ações descritas?</Label>
                      <div className="flex gap-4">
                        <div 
                          onClick={() => setParticipou(true)}
                          className={`flex-1 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                            participou === true 
                              ? 'border-green-500 bg-green-50' 
                              : 'border-slate-200 hover:border-green-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <CheckCircle2 className={`w-6 h-6 ${participou === true ? 'text-green-600' : 'text-slate-400'}`} />
                            <div>
                              <p className="font-medium text-slate-800">SIM</p>
                              <p className="text-xs text-slate-500">Participei das ações</p>
                            </div>
                          </div>
                        </div>
                        
                        <div 
                          onClick={() => setParticipou(false)}
                          className={`flex-1 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                            participou === false 
                              ? 'border-red-500 bg-red-50' 
                              : 'border-slate-200 hover:border-red-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <XCircle className={`w-6 h-6 ${participou === false ? 'text-red-600' : 'text-slate-400'}`} />
                            <div>
                              <p className="font-medium text-slate-800">NÃO</p>
                              <p className="text-xs text-slate-500">Não participei</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {participou === false && (
                      <div>
                        <Label htmlFor="observacao" className="text-sm">Observação (opcional)</Label>
                        <Textarea
                          id="observacao"
                          value={observacao}
                          onChange={(e) => setObservacao(e.target.value)}
                          placeholder="Descreva o motivo..."
                          className="mt-1"
                        />
                      </div>
                    )}

                    <div className="flex items-start space-x-2 p-4 bg-slate-50 rounded-lg">
                      <Checkbox 
                        id="confirmar-leitura-colab"
                        checked={confirmouLeitura}
                        onCheckedChange={setConfirmouLeitura}
                      />
                      <Label htmlFor="confirmar-leitura-colab" className="text-sm leading-relaxed cursor-pointer">
                        Confirmo que li o documento e estou ciente das ações realizadas pelo meu setor.
                      </Label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowAssinaturaModal(false)}>
              Cancelar
            </Button>
            <Button
              onClick={documentoSelecionado?.tipo_assinatura === 'responsavel' 
                ? handleAssinarResponsavel 
                : handleAssinarColaborador
              }
              disabled={assinando || !confirmouLeitura || (documentoSelecionado?.tipo_assinatura !== 'responsavel' && participou === null)}
              className="bg-teal-600 hover:bg-teal-700"
              data-testid="btn-confirmar-assinatura"
            >
              {assinando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Assinando...
                </>
              ) : (
                <>
                  <PenTool className="w-4 h-4 mr-2" />
                  Confirmar Assinatura
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

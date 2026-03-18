import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Download, Eye, Clock, CheckCircle, AlertCircle, Loader2, X, FileCheck, Send } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import axios from 'axios';
import PortalHeader from '@/components/portal/PortalHeader';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PortalDocumentosPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [documentos, setDocumentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAssinaturaModal, setShowAssinaturaModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [assinando, setAssinando] = useState(false);
  const [resposta, setResposta] = useState('');
  const [observacao, setObservacao] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('portal_colaborador');
    if (!stored) {
      navigate('/portal-colaborador');
      return;
    }
    const colab = JSON.parse(stored);
    setColaborador(colab);
    loadDocumentos(colab.empresa_id, colab.id);
  }, [navigate]);

  const loadDocumentos = async (empresaId, colaboradorId) => {
    try {
      const token = localStorage.getItem('portal_token');
      const response = await axios.get(
        `${API}/api/portal-colaborador/documentos/${empresaId}/${colaboradorId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDocumentos(response.data.documentos || []);
    } catch (error) {
      console.error('Erro ao carregar documentos:', error);
      setDocumentos([]);
    } finally {
      setLoading(false);
    }
  };

  const openAssinaturaModal = (doc) => {
    setSelectedDoc(doc);
    setResposta('');
    setObservacao('');
    setShowAssinaturaModal(true);
  };

  const handleAssinar = async () => {
    if (!resposta) {
      toast.error('Selecione SIM ou NÃO para confirmar');
      return;
    }

    if (resposta === 'nao' && !observacao.trim()) {
      toast.error('É obrigatório informar uma justificativa quando selecionar NÃO');
      return;
    }

    setAssinando(true);
    try {
      const token = localStorage.getItem('portal_token');
      await axios.post(
        `${API}/api/portal-colaborador/documentos/assinar`,
        {
          documento_id: selectedDoc.id,
          colaborador_id: colaborador.id,
          tipo_assinatura: selectedDoc.tipo_assinatura || 'colaborador',
          resposta: resposta,
          observacao: observacao || null
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success('Documento assinado com sucesso!');
      setShowAssinaturaModal(false);
      
      // Recarregar documentos
      loadDocumentos(colaborador.empresa_id, colaborador.id);
    } catch (error) {
      console.error('Erro ao assinar:', error);
      toast.error(error.response?.data?.detail || 'Erro ao assinar documento');
    } finally {
      setAssinando(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pendente_assinatura':
        return <Badge className="bg-amber-100 text-amber-700"><Clock className="w-3 h-3 mr-1" />Pendente</Badge>;
      case 'assinado':
        return <Badge className="bg-green-100 text-green-700"><CheckCircle className="w-3 h-3 mr-1" />Assinado</Badge>;
      case 'expirado':
        return <Badge className="bg-red-100 text-red-700"><AlertCircle className="w-3 h-3 mr-1" />Expirado</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getTipoAssinaturaBadge = (tipo) => {
    if (tipo === 'responsavel') {
      return <Badge className="bg-purple-100 text-purple-700 ml-2">Responsável do Setor</Badge>;
    }
    return null;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('pt-BR');
    } catch {
      return dateStr;
    }
  };

  const getPrazoInfo = (prazo) => {
    if (!prazo) return null;
    try {
      const prazoDate = new Date(prazo);
      const hoje = new Date();
      const diff = Math.ceil((prazoDate - hoje) / (1000 * 60 * 60 * 24));
      
      if (diff < 0) {
        return <span className="text-red-600 text-xs font-medium">Vencido há {Math.abs(diff)} dias</span>;
      } else if (diff <= 3) {
        return <span className="text-amber-600 text-xs font-medium">Vence em {diff} dias</span>;
      } else {
        return <span className="text-slate-500 text-xs">Prazo: {formatDate(prazo)}</span>;
      }
    } catch {
      return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  const docsPendentes = documentos.filter(d => d.status === 'pendente_assinatura');
  const docsAssinados = documentos.filter(d => d.status !== 'pendente_assinatura');

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalHeader colaborador={colaborador} />
      
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Meus Documentos</h1>
          <p className="text-slate-600">Documentos para assinatura e histórico</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-amber-600">{docsPendentes.length}</div>
              <div className="text-sm text-slate-500">Pendentes</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{docsAssinados.length}</div>
              <div className="text-sm text-slate-500">Assinados</div>
            </CardContent>
          </Card>
          <Card className="col-span-2 md:col-span-1">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-slate-600">{documentos.length}</div>
              <div className="text-sm text-slate-500">Total</div>
            </CardContent>
          </Card>
        </div>

        {/* Documentos Pendentes */}
        {docsPendentes.length > 0 && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2 text-amber-500" />
              Documentos Pendentes de Assinatura
            </h2>
            <div className="space-y-4">
              {docsPendentes.map((doc) => (
                <Card key={doc.id} className="border-amber-200 bg-amber-50/30">
                  <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <FileText className="w-6 h-6 text-amber-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center flex-wrap gap-2">
                            <h3 className="font-semibold text-slate-900">{doc.titulo}</h3>
                            {getTipoAssinaturaBadge(doc.tipo_assinatura)}
                          </div>
                          {doc.setor_nome && (
                            <p className="text-sm text-slate-600">Setor: {doc.setor_nome}</p>
                          )}
                          {doc.campanha_nome && (
                            <p className="text-xs text-slate-500">Campanha: {doc.campanha_nome}</p>
                          )}
                          <div className="flex items-center gap-4 mt-1">
                            <span className="text-xs text-slate-500">
                              Recebido em {formatDate(doc.data_envio)}
                            </span>
                            {getPrazoInfo(doc.prazo)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {getStatusBadge(doc.status)}
                        <Button 
                          size="sm" 
                          className="bg-teal-600 hover:bg-teal-700"
                          onClick={() => openAssinaturaModal(doc)}
                          data-testid={`assinar-doc-${doc.id}`}
                        >
                          <FileCheck className="w-4 h-4 mr-1" />
                          Assinar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Documentos Assinados */}
        <div>
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
            <CheckCircle className="w-5 h-5 mr-2 text-green-500" />
            Histórico de Documentos
          </h2>
          {docsAssinados.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Nenhum documento assinado ainda</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {docsAssinados.map((doc) => (
                <Card key={doc.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                          <FileText className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <h3 className="font-medium text-slate-900">{doc.titulo}</h3>
                          <div className="flex items-center gap-3 text-xs text-slate-500">
                            <span>Assinado em {formatDate(doc.data_assinatura)}</span>
                            {doc.resposta && (
                              <Badge variant={doc.resposta === 'sim' ? 'default' : 'destructive'} className="text-xs">
                                {doc.resposta === 'sim' ? 'Confirmou participação' : 'Não participou'}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(doc.status)}
                        <Button size="sm" variant="outline">
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modal de Assinatura */}
      <Dialog open={showAssinaturaModal} onOpenChange={setShowAssinaturaModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Assinar Documento</DialogTitle>
            <DialogDescription>
              {selectedDoc?.titulo}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {/* Informações do documento */}
            <div className="bg-slate-50 rounded-lg p-4 mb-6">
              <h4 className="font-medium text-slate-900 mb-2">Detalhes do Documento</h4>
              {selectedDoc?.setor_nome && (
                <p className="text-sm text-slate-600">Setor: {selectedDoc.setor_nome}</p>
              )}
              {selectedDoc?.campanha_nome && (
                <p className="text-sm text-slate-600">Campanha: {selectedDoc.campanha_nome}</p>
              )}
              {selectedDoc?.tipo_assinatura === 'responsavel' && (
                <p className="text-sm text-purple-600 mt-2 font-medium">
                  Você está assinando como responsável do setor. Após sua assinatura, o documento será enviado para todos os colaboradores do setor.
                </p>
              )}
            </div>

            {/* Pergunta de confirmação */}
            <div className="mb-6">
              <Label className="text-base font-medium block mb-4">
                {selectedDoc?.tipo_assinatura === 'responsavel' 
                  ? 'Você confirma que as ações contidas neste documento foram executadas no seu setor?'
                  : 'Você confirma que participou das ações de treinamento contidas neste documento?'
                }
              </Label>
              
              <RadioGroup value={resposta} onValueChange={setResposta} className="flex gap-6">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="sim" id="sim" />
                  <Label htmlFor="sim" className="text-green-700 font-medium cursor-pointer">
                    SIM, confirmo
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="nao" id="nao" />
                  <Label htmlFor="nao" className="text-red-700 font-medium cursor-pointer">
                    NÃO participei
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Campo de observação (obrigatório se NÃO) */}
            {resposta === 'nao' && (
              <div className="mb-4">
                <Label className="text-sm font-medium text-red-700">
                  Justificativa (obrigatório) *
                </Label>
                <Textarea
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Informe o motivo pelo qual não participou das ações..."
                  className="mt-2"
                  rows={3}
                />
              </div>
            )}

            {resposta === 'sim' && (
              <div className="mb-4">
                <Label className="text-sm text-slate-600">
                  Observação (opcional)
                </Label>
                <Textarea
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Adicione uma observação se desejar..."
                  className="mt-2"
                  rows={2}
                />
              </div>
            )}

            {/* Aviso legal */}
            <p className="text-xs text-slate-500 bg-slate-100 p-3 rounded">
              Ao assinar este documento, você declara estar ciente do conteúdo e sua resposta será registrada com data, hora e seu identificador para fins de auditoria e conformidade com a NR-1.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAssinaturaModal(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleAssinar} 
              disabled={assinando || !resposta}
              className="bg-teal-600 hover:bg-teal-700"
              data-testid="confirmar-assinatura-btn"
            >
              {assinando ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Assinando...</>
              ) : (
                <><Send className="w-4 h-4 mr-2" /> Confirmar Assinatura</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

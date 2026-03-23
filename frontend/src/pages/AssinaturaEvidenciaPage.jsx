import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  CheckCircle, AlertTriangle, Loader2, PenTool, RotateCcw, 
  FileText, Shield, Info, Eye, ChevronDown, ChevronUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert";

const API = process.env.REACT_APP_BACKEND_URL;

function AssinaturaEvidenciaPage() {
  const { token } = useParams();
  const canvasRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [solicitacao, setSolicitacao] = useState(null);
  const [error, setError] = useState(null);
  const [jaAssinado, setJaAssinado] = useState(false);
  const [assinaturaCompleta, setAssinaturaCompleta] = useState(false);
  const [showDocumento, setShowDocumento] = useState(false);
  
  // Estado do formulário
  const [nomeConfirmacao, setNomeConfirmacao] = useState('');
  const [aceiteTermos, setAceiteTermos] = useState(false);
  const [metodo, setMetodo] = useState('draw'); // draw ou typed
  
  // Estado do canvas
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    verificarSolicitacao();
  }, [token]);

  useEffect(() => {
    if (solicitacao && !jaAssinado && metodo === 'draw') {
      setupCanvas();
    }
  }, [solicitacao, jaAssinado, metodo]);

  const verificarSolicitacao = async () => {
    try {
      const response = await axios.get(`${API}/api/evidencias-nr1/assinaturas/verificar/${token}`);
      
      if (response.data.status === 'already_signed') {
        setJaAssinado(true);
        setSolicitacao(response.data);
      } else {
        setSolicitacao(response.data);
        setNomeConfirmacao(response.data.signer_name || '');
      }
    } catch (err) {
      console.error('Erro ao verificar:', err);
      setError(err.response?.data?.detail || 'Link inválido ou expirado');
    } finally {
      setLoading(false);
    }
  };

  const setupCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    
    const container = canvas.parentElement;
    canvas.width = container.offsetWidth - 4;
    canvas.height = 200;
    
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Linha guia
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(20, canvas.height - 40);
    ctx.lineTo(canvas.width - 20, canvas.height - 40);
    ctx.stroke();
    
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
  };

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    if (e.touches) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top
      };
    }
    
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const startDrawing = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);
    
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasSignature(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoordinates(e);
    
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const limparAssinatura = () => {
    setHasSignature(false);
    setupCanvas();
  };

  const submeterAssinatura = async () => {
    if (metodo === 'draw' && !hasSignature) {
      toast.error('Por favor, desenhe sua assinatura');
      return;
    }
    
    if (metodo === 'typed' && !nomeConfirmacao.trim()) {
      toast.error('Por favor, digite seu nome');
      return;
    }
    
    if (!aceiteTermos) {
      toast.error('Você precisa aceitar os termos para continuar');
      return;
    }
    
    setSubmitting(true);
    
    try {
      let payload = {
        method: metodo,
        consent_lgpd: aceiteTermos,
        typed_name: nomeConfirmacao
      };
      
      if (metodo === 'draw') {
        const canvas = canvasRef.current;
        payload.signature_base64 = canvas.toDataURL('image/png');
      }
      
      const response = await axios.post(
        `${API}/api/evidencias-nr1/assinaturas/assinar/${token}`,
        payload
      );
      
      toast.success('Assinatura registrada com sucesso!');
      setAssinaturaCompleta(true);
      
    } catch (err) {
      console.error('Erro ao assinar:', err);
      toast.error(err.response?.data?.detail || 'Erro ao registrar assinatura');
    } finally {
      setSubmitting(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="flex flex-col items-center py-12">
            <Loader2 className="h-12 w-12 text-teal-600 animate-spin mb-4" />
            <p className="text-slate-600">Carregando documento...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-red-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="flex flex-col items-center py-12">
            <AlertTriangle className="h-16 w-16 text-red-500 mb-4" />
            <h2 className="text-xl font-semibold text-slate-800 mb-2">Link Inválido</h2>
            <p className="text-slate-600 text-center">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Already signed state
  if (jaAssinado) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="flex flex-col items-center py-12">
            <div className="bg-green-100 p-4 rounded-full mb-4">
              <CheckCircle className="h-16 w-16 text-green-600" />
            </div>
            <h2 className="text-xl font-semibold text-slate-800 mb-2">Documento Já Assinado</h2>
            <p className="text-slate-600 text-center">Este documento já foi assinado anteriormente.</p>
            {solicitacao?.signed_at && (
              <p className="text-sm text-slate-500 mt-2">
                Assinado em: {new Date(solicitacao.signed_at).toLocaleString('pt-BR')}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Signature complete state
  if (assinaturaCompleta) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="flex flex-col items-center py-12">
            <div className="bg-green-100 p-4 rounded-full mb-4">
              <CheckCircle className="h-16 w-16 text-green-600" />
            </div>
            <h2 className="text-2xl font-semibold text-green-700 mb-2">Assinatura Confirmada!</h2>
            <p className="text-slate-600 text-center mb-4">
              Sua assinatura foi registrada com sucesso.
            </p>
            <p className="font-medium text-slate-800 text-center">
              {solicitacao?.documento?.title}
            </p>
            <p className="text-sm text-slate-500 mt-4">
              Você pode fechar esta página.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main signature form
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-white py-6 px-4">
      <div className="max-w-lg mx-auto space-y-4">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center bg-teal-100 p-3 rounded-full mb-3">
            <PenTool className="h-8 w-8 text-teal-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Assinatura Digital</h1>
          <p className="text-slate-600 text-sm">Central de Evidências NR-1</p>
        </div>

        {/* Document Info */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-5 w-5 text-teal-600" />
              Documento para Assinatura
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-semibold text-slate-800">{solicitacao?.documento?.title}</p>
            {solicitacao?.documento?.description && (
              <p className="text-sm text-slate-500 mt-1">{solicitacao.documento.description}</p>
            )}
            
            {/* Ver Documento Completo */}
            {solicitacao?.documento?.content && (
              <div className="mt-3">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowDocumento(!showDocumento)}
                  className="w-full"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  {showDocumento ? 'Ocultar' : 'Ver'} Documento Completo
                  {showDocumento ? <ChevronUp className="h-4 w-4 ml-2" /> : <ChevronDown className="h-4 w-4 ml-2" />}
                </Button>
                
                {showDocumento && (
                  <div 
                    className="mt-3 p-3 bg-white border rounded-lg prose prose-sm max-w-none max-h-60 overflow-y-auto"
                    dangerouslySetInnerHTML={{ __html: solicitacao.documento.content }}
                  />
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Método de Assinatura */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Método de Assinatura</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Button 
                variant={metodo === 'draw' ? 'default' : 'outline'}
                className={metodo === 'draw' ? 'flex-1 bg-teal-600' : 'flex-1'}
                onClick={() => setMetodo('draw')}
              >
                <PenTool className="h-4 w-4 mr-2" />
                Desenhar
              </Button>
              <Button 
                variant={metodo === 'typed' ? 'default' : 'outline'}
                className={metodo === 'typed' ? 'flex-1 bg-teal-600' : 'flex-1'}
                onClick={() => setMetodo('typed')}
              >
                Digitar Nome
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Signature Canvas ou Input */}
        {metodo === 'draw' ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <PenTool className="h-5 w-5 text-teal-600" />
                Desenhe sua Assinatura
              </CardTitle>
              <CardDescription>
                Use o dedo ou caneta para assinar
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-0.5 bg-white touch-none">
                <canvas
                  ref={canvasRef}
                  className="w-full rounded cursor-crosshair"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  data-testid="signature-canvas"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={limparAssinatura}
              >
                <RotateCcw className="h-4 w-4 mr-1" />
                Limpar e Refazer
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="pt-4">
              <Label htmlFor="nome" className="text-sm font-medium">
                Digite seu Nome Completo
              </Label>
              <Input
                id="nome"
                value={nomeConfirmacao}
                onChange={(e) => setNomeConfirmacao(e.target.value)}
                placeholder="Nome completo"
                className="mt-1 text-lg"
              />
              <p className="text-xs text-slate-500 mt-1">
                Ao digitar seu nome, você confirma sua assinatura digital
              </p>
            </CardContent>
          </Card>
        )}

        {/* Confirmação de Nome (apenas para draw) */}
        {metodo === 'draw' && (
          <Card>
            <CardContent className="pt-4">
              <Label htmlFor="nome-conf" className="text-sm font-medium">
                Confirme seu Nome Completo
              </Label>
              <Input
                id="nome-conf"
                value={nomeConfirmacao}
                onChange={(e) => setNomeConfirmacao(e.target.value)}
                placeholder="Digite seu nome completo"
                className="mt-1"
              />
            </CardContent>
          </Card>
        )}

        {/* Terms */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <Checkbox
                id="aceite"
                checked={aceiteTermos}
                onCheckedChange={setAceiteTermos}
                data-testid="checkbox-aceite"
              />
              <label htmlFor="aceite" className="text-sm text-slate-600 leading-tight cursor-pointer">
                Declaro que li e compreendi o conteúdo deste documento. Confirmo que a assinatura acima é minha, que concordo com os termos apresentados e autorizo o tratamento dos meus dados conforme a LGPD.
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Info Alert */}
        <Alert className="bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800 text-sm">
            <strong>Segurança:</strong> Sua assinatura será registrada com data, hora, IP e hash criptográfico para garantir autenticidade e validade jurídica.
          </AlertDescription>
        </Alert>

        {/* Submit Button */}
        <Button
          className="w-full bg-teal-600 hover:bg-teal-700 py-6 text-lg"
          onClick={submeterAssinatura}
          disabled={submitting || (!hasSignature && metodo === 'draw') || !aceiteTermos}
          data-testid="btn-confirmar-assinatura"
        >
          {submitting ? (
            <>
              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
              Enviando...
            </>
          ) : (
            <>
              <CheckCircle className="h-5 w-5 mr-2" />
              Confirmar Assinatura
            </>
          )}
        </Button>

        {/* Footer */}
        <p className="text-center text-xs text-slate-500 mt-4">
          <Shield className="h-3 w-3 inline mr-1" />
          Documento protegido por assinatura digital - NR-1 SOCIAL
        </p>
      </div>
    </div>
  );
}

export default AssinaturaEvidenciaPage;

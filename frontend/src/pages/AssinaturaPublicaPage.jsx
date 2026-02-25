import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  CheckCircle, AlertTriangle, Loader2, PenTool, RotateCcw, 
  FileText, Shield, Info, Smartphone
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

function AssinaturaPublicaPage() {
  const { token } = useParams();
  const canvasRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [solicitacao, setSolicitacao] = useState(null);
  const [error, setError] = useState(null);
  const [jaAssinado, setJaAssinado] = useState(false);
  const [assinaturaCompleta, setAssinaturaCompleta] = useState(false);
  
  // Estado do formulário
  const [nomeConfirmacao, setNomeConfirmacao] = useState('');
  const [aceiteTermos, setAceiteTermos] = useState(false);
  const [assinando, setAssinando] = useState(false);
  
  // Estado do canvas
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    verificarSolicitacao();
  }, [token]);

  useEffect(() => {
    if (solicitacao && !jaAssinado) {
      setupCanvas();
    }
  }, [solicitacao, jaAssinado]);

  const verificarSolicitacao = async () => {
    try {
      const response = await axios.get(`${API}/api/assinaturas/verificar/${token}`);
      
      if (response.data.status === 'ja_assinado') {
        setJaAssinado(true);
        setSolicitacao(response.data);
      } else {
        setSolicitacao(response.data);
        setNomeConfirmacao(response.data.funcionario_nome || '');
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
    
    // Configurar tamanho do canvas baseado no container
    const container = canvas.parentElement;
    canvas.width = container.offsetWidth - 4;
    canvas.height = 200;
    
    // Configurar estilo do traço
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Fundo branco
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Linha guia
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(20, canvas.height - 40);
    ctx.lineTo(canvas.width - 20, canvas.height - 40);
    ctx.stroke();
    
    // Resetar estilo do traço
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
    if (!hasSignature) {
      toast.error('Por favor, desenhe sua assinatura');
      return;
    }
    
    if (!nomeConfirmacao.trim()) {
      toast.error('Por favor, confirme seu nome');
      return;
    }
    
    if (!aceiteTermos) {
      toast.error('Você precisa aceitar os termos para continuar');
      return;
    }
    
    setSubmitting(true);
    
    try {
      const canvas = canvasRef.current;
      const assinaturaBase64 = canvas.toDataURL('image/png');
      
      const response = await axios.post(`${API}/api/assinaturas/assinar/${token}`, {
        assinatura_base64: assinaturaBase64,
        nome_confirmacao: nomeConfirmacao,
        aceite_termos: aceiteTermos
      });
      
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
            <p className="text-slate-600 text-center mb-2">{solicitacao?.documento_titulo}</p>
            <p className="text-sm text-slate-500">
              Assinado em: {new Date(solicitacao?.assinado_em).toLocaleString('pt-BR')}
            </p>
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
              Sua assinatura foi registrada com sucesso para o documento:
            </p>
            <p className="font-medium text-slate-800 text-center">
              {solicitacao?.documento_titulo}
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
          <p className="text-slate-600 text-sm">NR-1 SOCIAL</p>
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
            <p className="font-semibold text-slate-800">{solicitacao?.documento_titulo}</p>
            {solicitacao?.documento_detalhes && (
              <div className="mt-2 text-sm text-slate-600">
                <p>Setor: {solicitacao.documento_detalhes.setor}</p>
                <p>Nível de Risco: {solicitacao.documento_detalhes.nivel_risco}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Signature Canvas */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <PenTool className="h-5 w-5 text-teal-600" />
              Desenhe sua Assinatura
            </CardTitle>
            <CardDescription>
              Use o dedo ou caneta para assinar no campo abaixo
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
              data-testid="btn-limpar-assinatura"
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Limpar e Refazer
            </Button>
          </CardContent>
        </Card>

        {/* Name Confirmation */}
        <Card>
          <CardContent className="pt-4">
            <Label htmlFor="nome" className="text-sm font-medium">
              Confirme seu Nome Completo
            </Label>
            <Input
              id="nome"
              value={nomeConfirmacao}
              onChange={(e) => setNomeConfirmacao(e.target.value)}
              placeholder="Digite seu nome completo"
              className="mt-1"
              data-testid="input-nome-confirmacao"
            />
          </CardContent>
        </Card>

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
                Declaro que li e compreendi o conteúdo deste documento. Confirmo que a assinatura acima é minha e que concordo com os termos apresentados.
              </label>
            </div>
          </CardContent>
        </Card>

        {/* Info Alert */}
        <Alert className="bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800 text-sm">
            <strong>Segurança:</strong> Sua assinatura será registrada junto com data, hora e informações do dispositivo para garantir a autenticidade.
          </AlertDescription>
        </Alert>

        {/* Submit Button */}
        <Button
          className="w-full bg-teal-600 hover:bg-teal-700 py-6 text-lg"
          onClick={submeterAssinatura}
          disabled={submitting || !hasSignature || !aceiteTermos}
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
          Documento protegido por assinatura digital
        </p>
      </div>
    </div>
  );
}

export default AssinaturaPublicaPage;

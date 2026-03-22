import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FileSignature, CheckCircle2, AlertTriangle, Loader2, 
  FileText, Calendar, Users, MapPin, ArrowLeft, Eraser
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

export default function AssinaturaAtaPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [alreadySigned, setAlreadySigned] = useState(false);
  
  // Form
  const [nomeConfirmacao, setNomeConfirmacao] = useState('');
  const [aceiteTermos, setAceiteTermos] = useState(false);
  
  // Canvas para assinatura
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    if (token) {
      verifyToken();
    }
  }, [token]);

  useEffect(() => {
    // Setup canvas
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.strokeStyle = '#1e3a5f';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
    }
  }, [data]);

  const verifyToken = async () => {
    try {
      const res = await axios.get(`${API}/api/minutes/public/verify/${token}`);
      
      if (res.data.status === 'already_signed') {
        setAlreadySigned(true);
        setData(res.data);
      } else {
        setData(res.data);
        setNomeConfirmacao(res.data.participant?.name || '');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Link inválido ou expirado');
    } finally {
      setLoading(false);
    }
  };

  // Canvas drawing functions
  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
    
    const ctx = canvas.getContext('2d');
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const getSignatureBase64 = () => {
    const canvas = canvasRef.current;
    return canvas.toDataURL('image/png');
  };

  const handleSubmit = async () => {
    if (!nomeConfirmacao.trim()) {
      toast.error('Digite seu nome para confirmar');
      return;
    }
    
    if (!aceiteTermos) {
      toast.error('Você deve aceitar os termos para assinar');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        nome_confirmacao: nomeConfirmacao.trim(),
        aceite_termos: aceiteTermos,
        assinatura_base64: hasSignature ? getSignatureBase64() : null
      };

      const res = await axios.post(`${API}/api/minutes/public/sign/${token}`, payload);
      
      toast.success('Assinatura registrada com sucesso!');
      setAlreadySigned(true);
      setData({
        ...data,
        status: 'already_signed',
        signed_at: res.data.signed_at,
        signature_hash: res.data.signature_hash
      });
      
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Erro ao registrar assinatura');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-teal-400 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <Card className="bg-slate-800 border-slate-700 max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="h-16 w-16 text-red-400 mx-auto mb-4" />
            <h2 className="text-xl text-white font-semibold mb-2">Link Inválido</h2>
            <p className="text-slate-400">{error}</p>
            <Button 
              className="mt-6"
              onClick={() => navigate('/')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar ao Início
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (alreadySigned) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <Card className="bg-slate-800 border-slate-700 max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-10 w-10 text-green-400" />
            </div>
            <h2 className="text-xl text-white font-semibold mb-2">Ata Assinada</h2>
            <p className="text-slate-400 mb-4">
              {data.message || 'Este documento já foi assinado com sucesso.'}
            </p>
            {data.signed_at && (
              <p className="text-sm text-slate-500">
                Assinado em: {new Date(data.signed_at).toLocaleString('pt-BR')}
              </p>
            )}
            {data.signature_hash && (
              <p className="text-xs text-slate-600 mt-2 font-mono">
                Hash: {data.signature_hash}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-teal-500/20 mb-4">
            <FileSignature className="h-8 w-8 text-teal-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">Assinatura de Ata</h1>
          <p className="text-slate-400 mt-2">{data?.empresa_nome}</p>
        </div>

        {/* Dados da Ata */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-teal-400" />
              Detalhes da Reunião
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-slate-900/50 rounded-lg p-4">
              <h3 className="text-lg text-white font-medium">
                {data?.minute?.title || 'Ata de Reunião'}
              </h3>
              <Badge className="mt-2 bg-teal-600">
                {data?.minute?.meeting_type || 'Reunião'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2 text-slate-400">
                <Calendar className="h-4 w-4" />
                <span>{data?.minute?.date ? new Date(data.minute.date).toLocaleDateString('pt-BR') : '-'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <MapPin className="h-4 w-4" />
                <span>{data?.minute?.sector_name || 'Geral'}</span>
              </div>
            </div>

            {data?.minute?.decisions && (
              <div className="bg-slate-900/50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-slate-300 mb-2">Decisões</h4>
                <p className="text-slate-400 text-sm whitespace-pre-wrap">
                  {data.minute.decisions}
                </p>
              </div>
            )}

            {data?.minute?.action_plan_items?.length > 0 && (
              <div className="bg-slate-900/50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-slate-300 mb-2">
                  Plano de Ação ({data.minute.action_plan_items.length} itens)
                </h4>
                <ul className="space-y-2">
                  {data.minute.action_plan_items.slice(0, 3).map((item, idx) => (
                    <li key={idx} className="text-slate-400 text-sm flex items-start gap-2">
                      <span className="text-teal-400">•</span>
                      <span>{item.action}</span>
                    </li>
                  ))}
                  {data.minute.action_plan_items.length > 3 && (
                    <li className="text-slate-500 text-sm">
                      + {data.minute.action_plan_items.length - 3} mais itens
                    </li>
                  )}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Seus Dados */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Users className="h-5 w-5 text-teal-400" />
              Seus Dados
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-slate-900/50 rounded-lg p-4">
              <p className="text-white font-medium">{data?.participant?.name}</p>
              <p className="text-slate-400 text-sm">{data?.participant?.email}</p>
              {data?.participant?.role && (
                <Badge variant="outline" className="mt-2 text-slate-300 border-slate-600">
                  {data.participant.role}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Assinatura */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <FileSignature className="h-5 w-5 text-teal-400" />
              Assinatura Digital
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Canvas de Assinatura */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-slate-300">Desenhe sua assinatura (opcional)</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearSignature}
                  className="text-slate-400 hover:text-white"
                >
                  <Eraser className="h-4 w-4 mr-1" />
                  Limpar
                </Button>
              </div>
              <div className="bg-white rounded-lg p-1">
                <canvas
                  ref={canvasRef}
                  width={500}
                  height={150}
                  className="w-full border-2 border-dashed border-slate-300 rounded cursor-crosshair touch-none"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Use o mouse ou dedo para assinar acima
              </p>
            </div>

            {/* Nome de Confirmação */}
            <div>
              <Label className="text-slate-300">Nome Completo *</Label>
              <Input
                value={nomeConfirmacao}
                onChange={(e) => setNomeConfirmacao(e.target.value)}
                placeholder="Digite seu nome completo"
                className="bg-slate-700 border-slate-600 text-white mt-1"
              />
            </div>

            {/* Termos */}
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-amber-200">
                  <p className="font-medium mb-2">Ao assinar, você declara que:</p>
                  <ul className="list-disc list-inside space-y-1 text-amber-300">
                    <li>Esteve presente na reunião descrita</li>
                    <li>Concorda com as informações registradas na ata</li>
                    <li>Está ciente das decisões e plano de ação definidos</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Checkbox
                id="aceite"
                checked={aceiteTermos}
                onCheckedChange={setAceiteTermos}
              />
              <label htmlFor="aceite" className="text-slate-300 text-sm cursor-pointer">
                Li e concordo com os termos acima
              </label>
            </div>

            <Button
              onClick={handleSubmit}
              disabled={submitting || !nomeConfirmacao.trim() || !aceiteTermos}
              className="w-full bg-teal-600 hover:bg-teal-700"
              data-testid="submit-signature-btn"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <FileSignature className="h-4 w-4 mr-2" />
              )}
              Assinar Digitalmente
            </Button>

            <p className="text-xs text-center text-slate-500">
              Sua assinatura será registrada com data, hora e IP para fins de auditoria NR-1
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

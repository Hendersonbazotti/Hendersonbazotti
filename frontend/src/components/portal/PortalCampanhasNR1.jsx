import React, { useState, useEffect } from 'react';
import { 
  Megaphone, Clock, CheckCircle2, AlertCircle, Loader2, 
  ChevronRight, Eye, Calendar, Users, Tag, ExternalLink,
  Sparkles, Heart, TrendingUp
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// Cores por tipo de campanha
const TIPO_COLORS = {
  saude: 'bg-rose-100 text-rose-700',
  compliance: 'bg-blue-100 text-blue-700',
  bem_estar: 'bg-green-100 text-green-700',
  engajamento: 'bg-purple-100 text-purple-700',
  comunicacao: 'bg-amber-100 text-amber-700',
  seguranca: 'bg-orange-100 text-orange-700',
  diversidade: 'bg-pink-100 text-pink-700',
  sustentabilidade: 'bg-teal-100 text-teal-700',
  outro: 'bg-slate-100 text-slate-700'
};

const TIPO_ICONS = {
  saude: Heart,
  bem_estar: Sparkles,
  engajamento: TrendingUp,
  default: Megaphone
};

export default function PortalCampanhas({ colaboradorId }) {
  const [loading, setLoading] = useState(true);
  const [campanhas, setCampanhas] = useState([]);
  const [campanhaAtual, setCampanhaAtual] = useState(null);
  const [showDetalhe, setShowDetalhe] = useState(false);
  const [processando, setProcessando] = useState(false);

  useEffect(() => {
    if (colaboradorId) {
      carregarCampanhas();
    }
  }, [colaboradorId]);

  const carregarCampanhas = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/nr1-social/campanhas/colaborador/${colaboradorId}`);
      setCampanhas(res.data.campanhas || []);
    } catch (error) {
      console.error('Erro ao carregar campanhas:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirDetalhe = (campanha) => {
    setCampanhaAtual(campanha);
    setShowDetalhe(true);
  };

  const registrarCiencia = async () => {
    if (!campanhaAtual) return;
    
    setProcessando(true);
    try {
      await axios.post(
        `${API}/api/nr1-social/campanhas/${campanhaAtual.id}/registrar-ciencia?colaborador_id=${colaboradorId}`
      );
      toast.success('Ciencia registrada com sucesso!');
      setShowDetalhe(false);
      carregarCampanhas();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao registrar ciencia');
    } finally {
      setProcessando(false);
    }
  };

  const formatarData = (data) => {
    if (!data) return '-';
    return new Date(data).toLocaleDateString('pt-BR');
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

  if (campanhas.length === 0) {
    return (
      <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
        <CardContent className="py-8 text-center">
          <Megaphone className="w-12 h-12 mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">Nenhuma campanha ativa no momento</p>
        </CardContent>
      </Card>
    );
  }

  // Separar campanhas que precisam de ciência
  const pendentes = campanhas.filter(c => c.solicita_ciencia && !c.ciencia_registrada);
  const outras = campanhas.filter(c => !c.solicita_ciencia || c.ciencia_registrada);

  return (
    <>
      <div className="space-y-4" data-testid="campanhas-section">
        {/* Campanhas pendentes de ciência */}
        {pendentes.length > 0 && (
          <Card className="border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2 text-amber-800">
                <AlertCircle className="w-5 h-5" />
                Campanhas Pendentes de Ciencia
                <Badge className="bg-amber-200 text-amber-800">{pendentes.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendentes.map((campanha) => {
                const Icon = TIPO_ICONS[campanha.tipo] || TIPO_ICONS.default;
                return (
                  <div
                    key={campanha.id}
                    className="p-4 bg-white rounded-xl border border-amber-200 cursor-pointer hover:shadow-md transition-all"
                    onClick={() => abrirDetalhe(campanha)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                          <Icon className="w-5 h-5 text-amber-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-slate-900">{campanha.titulo}</h4>
                          <p className="text-sm text-slate-500 line-clamp-2">{campanha.descricao}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge className={TIPO_COLORS[campanha.tipo] || TIPO_COLORS.outro}>
                              {campanha.tipo}
                            </Badge>
                            {campanha.data_fim && (
                              <span className="text-xs text-slate-400 flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                Ate {formatarData(campanha.data_fim)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Button size="sm" className="bg-amber-500 hover:bg-amber-600">
                        <Eye className="w-4 h-4 mr-1" />
                        Ver
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Outras campanhas */}
        {outras.length > 0 && (
          <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2 text-slate-700">
                <Megaphone className="w-5 h-5" />
                Campanhas Ativas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {outras.map((campanha) => {
                const Icon = TIPO_ICONS[campanha.tipo] || TIPO_ICONS.default;
                return (
                  <div
                    key={campanha.id}
                    className="p-4 bg-white rounded-xl border border-slate-200 cursor-pointer hover:shadow-md transition-all"
                    onClick={() => abrirDetalhe(campanha)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                          <Icon className="w-5 h-5 text-slate-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-slate-900">{campanha.titulo}</h4>
                          <p className="text-sm text-slate-500 line-clamp-2">{campanha.descricao}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge className={TIPO_COLORS[campanha.tipo] || TIPO_COLORS.outro}>
                              {campanha.tipo}
                            </Badge>
                            {campanha.ciencia_registrada && (
                              <Badge className="bg-green-100 text-green-700">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Ciencia OK
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Modal de Detalhe */}
      <Dialog open={showDetalhe} onOpenChange={setShowDetalhe}>
        <DialogContent className="max-w-lg mx-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-slate-700" />
              {campanhaAtual?.titulo}
            </DialogTitle>
            <DialogDescription>
              <Badge className={TIPO_COLORS[campanhaAtual?.tipo] || TIPO_COLORS.outro}>
                {campanhaAtual?.tipo}
              </Badge>
            </DialogDescription>
          </DialogHeader>

          {campanhaAtual?.imagem_capa && (
            <div className="rounded-lg overflow-hidden">
              <img 
                src={campanhaAtual.imagem_capa} 
                alt={campanhaAtual.titulo}
                className="w-full h-48 object-cover"
              />
            </div>
          )}

          <ScrollArea className="max-h-[300px]">
            <div className="prose prose-sm max-w-none">
              <p className="text-slate-700 whitespace-pre-wrap">{campanhaAtual?.descricao}</p>
            </div>
          </ScrollArea>

          <div className="flex items-center gap-4 text-sm text-slate-500">
            {campanhaAtual?.data_inicio && (
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                Inicio: {formatarData(campanhaAtual.data_inicio)}
              </span>
            )}
            {campanhaAtual?.data_fim && (
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                Fim: {formatarData(campanhaAtual.data_fim)}
              </span>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDetalhe(false)}>
              Fechar
            </Button>
            {campanhaAtual?.solicita_ciencia && !campanhaAtual?.ciencia_registrada && (
              <Button 
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={registrarCiencia}
                disabled={processando}
              >
                {processando ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                )}
                Registrar Ciencia
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

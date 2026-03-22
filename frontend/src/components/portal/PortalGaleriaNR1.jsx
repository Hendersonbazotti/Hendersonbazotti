import React, { useState, useEffect } from 'react';
import { 
  Image, Loader2, ChevronLeft, ChevronRight, X,
  Calendar, Eye, Download, ZoomIn, Grid3X3, Rows3
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import ShareButtons from '@/components/ShareButtons';

const API = process.env.REACT_APP_BACKEND_URL;

export default function PortalGaleriaNR1({ colaboradorId, empresaId }) {
  const [loading, setLoading] = useState(true);
  const [galerias, setGalerias] = useState([]);
  const [galeriaAtual, setGaleriaAtual] = useState(null);
  const [midias, setMidias] = useState([]);
  const [showGaleria, setShowGaleria] = useState(false);
  const [showViewer, setShowViewer] = useState(false);
  const [midiaAtual, setMidiaAtual] = useState(0);
  const [viewMode, setViewMode] = useState('grid'); // grid ou list

  useEffect(() => {
    if (empresaId) {
      carregarGalerias();
    } else {
      setLoading(false);
    }
  }, [empresaId]);

  const carregarGalerias = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/nr1-social/galerias/empresa/${empresaId}?status=publicada`);
      setGalerias(res.data.galerias || []);
    } catch (error) {
      console.error('Erro ao carregar galerias:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirGaleria = async (galeria) => {
    try {
      const res = await axios.get(`${API}/api/nr1-social/galerias/${galeria.id}`);
      setGaleriaAtual(res.data.galeria);
      setMidias(res.data.midias || []);
      setShowGaleria(true);
    } catch (error) {
      toast.error('Erro ao carregar galeria');
    }
  };

  const abrirViewer = (index) => {
    setMidiaAtual(index);
    setShowViewer(true);
  };

  const navegarMidia = (direcao) => {
    if (direcao === 'prev' && midiaAtual > 0) {
      setMidiaAtual(prev => prev - 1);
    } else if (direcao === 'next' && midiaAtual < midias.length - 1) {
      setMidiaAtual(prev => prev + 1);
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

  if (galerias.length === 0) {
    return (
      <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
        <CardContent className="py-8 text-center">
          <Image className="w-12 h-12 mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">Nenhuma galeria disponivel</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-4" data-testid="galeria-section">
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2 text-slate-700">
              <Image className="w-5 h-5" />
              Galerias de Fotos
              <Badge variant="outline">{galerias.length} albuns</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {galerias.map((galeria) => (
                <div
                  key={galeria.id}
                  className="group relative rounded-xl overflow-hidden cursor-pointer hover:shadow-lg transition-all"
                  onClick={() => abrirGaleria(galeria)}
                >
                  {galeria.capa ? (
                    <img 
                      src={galeria.capa} 
                      alt={galeria.titulo}
                      className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-40 bg-slate-200 flex items-center justify-center">
                      <Image className="w-12 h-12 text-slate-400" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-3 text-white">
                    <h4 className="font-medium line-clamp-1">{galeria.titulo}</h4>
                    <div className="flex items-center gap-2 text-xs text-white/80 mt-1">
                      <span>{galeria.total_midias} fotos</span>
                      {galeria.data_evento && (
                        <>
                          <span>•</span>
                          <span>{formatarData(galeria.data_evento)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modal da Galeria */}
      <Dialog open={showGaleria} onOpenChange={setShowGaleria}>
        <DialogContent className="max-w-4xl mx-4 max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Image className="w-5 h-5 text-slate-700" />
              {galeriaAtual?.titulo}
            </DialogTitle>
            <DialogDescription>
              {galeriaAtual?.descricao}
              {galeriaAtual?.data_evento && (
                <span className="flex items-center gap-1 mt-1">
                  <Calendar className="w-4 h-4" />
                  {formatarData(galeriaAtual.data_evento)}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          {/* Controles */}
          <div className="flex items-center justify-between mb-4">
            <Badge variant="outline">{midias.length} fotos</Badge>
            <div className="flex gap-1">
              <Button 
                variant={viewMode === 'grid' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
              <Button 
                variant={viewMode === 'list' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <Rows3 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Grid de fotos */}
          {midias.length > 0 ? (
            <div className={`${viewMode === 'grid' ? 'grid grid-cols-3 md:grid-cols-4 gap-2' : 'space-y-2'} max-h-[400px] overflow-y-auto`}>
              {midias.map((midia, index) => (
                <div
                  key={midia.id}
                  className={`group relative cursor-pointer ${viewMode === 'list' ? 'flex gap-3 p-2 bg-slate-50 rounded-lg' : ''}`}
                  onClick={() => abrirViewer(index)}
                >
                  <img 
                    src={midia.url} 
                    alt={midia.descricao || `Foto ${index + 1}`}
                    className={`object-cover rounded-lg ${viewMode === 'grid' ? 'w-full h-24 md:h-32' : 'w-20 h-20'}`}
                  />
                  {viewMode === 'list' && midia.descricao && (
                    <div className="flex-1">
                      <p className="text-sm text-slate-700">{midia.descricao}</p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors rounded-lg flex items-center justify-center">
                    <ZoomIn className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-slate-500">
              <Image className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p>Nenhuma foto nesta galeria</p>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGaleria(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Visualizador de Imagem */}
      <Dialog open={showViewer} onOpenChange={setShowViewer}>
        <DialogContent className="max-w-5xl mx-4 p-0 bg-black/95">
          <div className="relative">
            {/* Botao Fechar */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 text-white hover:bg-white/20 z-10"
              onClick={() => setShowViewer(false)}
            >
              <X className="w-6 h-6" />
            </Button>

            {/* Navegacao */}
            {midiaAtual > 0 && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute left-2 top-1/2 -translate-y-1/2 text-white hover:bg-white/20"
                onClick={() => navegarMidia('prev')}
              >
                <ChevronLeft className="w-8 h-8" />
              </Button>
            )}
            {midiaAtual < midias.length - 1 && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-white hover:bg-white/20"
                onClick={() => navegarMidia('next')}
              >
                <ChevronRight className="w-8 h-8" />
              </Button>
            )}

            {/* Imagem */}
            {midias[midiaAtual] && (
              <div className="flex flex-col items-center">
                <img 
                  src={midias[midiaAtual].url} 
                  alt={midias[midiaAtual].descricao || `Foto ${midiaAtual + 1}`}
                  className="max-h-[80vh] max-w-full object-contain"
                />
                <div className="w-full p-4 text-center">
                  <p className="text-white/80 text-sm">
                    {midias[midiaAtual].descricao || `Foto ${midiaAtual + 1} de ${midias.length}`}
                  </p>
                  <p className="text-white/50 text-xs mt-1">
                    {midiaAtual + 1} / {midias.length}
                  </p>
                  {/* Botões de compartilhamento */}
                  <div className="mt-3 flex justify-center">
                    <ShareButtons 
                      url={midias[midiaAtual].url}
                      title={`${galeriaAtual?.titulo} - ${midias[midiaAtual].descricao || `Foto ${midiaAtual + 1}`}`}
                      imageUrl={midias[midiaAtual].url}
                      variant="icons"
                      size="md"
                      className="bg-white/10 rounded-full px-3 py-1"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

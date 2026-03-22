import React, { useState, useEffect } from 'react';
import { 
  Newspaper, Clock, Eye, Star, Calendar, User,
  Loader2, ChevronRight, Tag, Bookmark, AlertCircle,
  CheckCircle2, ExternalLink
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import ShareButtons from '@/components/ShareButtons';

const API = process.env.REACT_APP_BACKEND_URL;

// Cores por categoria
const CATEGORIA_COLORS = {
  institucional: 'bg-blue-100 text-blue-700',
  rh: 'bg-purple-100 text-purple-700',
  saude: 'bg-rose-100 text-rose-700',
  seguranca: 'bg-orange-100 text-orange-700',
  eventos: 'bg-green-100 text-green-700',
  reconhecimento: 'bg-amber-100 text-amber-700',
  comunicado: 'bg-slate-100 text-slate-700',
  outro: 'bg-gray-100 text-gray-700'
};

export default function PortalNoticias({ colaboradorId }) {
  const [loading, setLoading] = useState(true);
  const [noticias, setNoticias] = useState([]);
  const [noticiaAtual, setNoticiaAtual] = useState(null);
  const [showDetalhe, setShowDetalhe] = useState(false);

  useEffect(() => {
    if (colaboradorId) {
      carregarNoticias();
    }
  }, [colaboradorId]);

  const carregarNoticias = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/nr1-social/noticias/colaborador/${colaboradorId}`);
      setNoticias(res.data.noticias || []);
    } catch (error) {
      console.error('Erro ao carregar noticias:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirNoticia = async (noticia) => {
    try {
      // Buscar detalhes e incrementar visualizacao
      const res = await axios.get(
        `${API}/api/nr1-social/noticias/${noticia.id}?colaborador_id=${colaboradorId}`
      );
      setNoticiaAtual(res.data.noticia);
      setShowDetalhe(true);
    } catch (error) {
      toast.error('Erro ao carregar noticia');
    }
  };

  const formatarData = (data) => {
    if (!data) return '-';
    return new Date(data).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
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

  if (noticias.length === 0) {
    return (
      <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
        <CardContent className="py-8 text-center">
          <Newspaper className="w-12 h-12 mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500">Nenhuma noticia publicada</p>
        </CardContent>
      </Card>
    );
  }

  // Separar destaques
  const destaques = noticias.filter(n => n.destaque);
  const outras = noticias.filter(n => !n.destaque);

  return (
    <>
      <div className="space-y-4" data-testid="noticias-section">
        {/* Noticias em destaque */}
        {destaques.length > 0 && (
          <div className="space-y-3">
            {destaques.map((noticia) => (
              <Card 
                key={noticia.id}
                className="border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 cursor-pointer hover:shadow-lg transition-all"
                onClick={() => abrirNoticia(noticia)}
              >
                <CardContent className="p-0">
                  <div className="flex flex-col md:flex-row">
                    {noticia.imagem_capa && (
                      <div className="md:w-1/3">
                        <img 
                          src={noticia.imagem_capa} 
                          alt={noticia.titulo}
                          className="w-full h-48 md:h-full object-cover rounded-t-lg md:rounded-l-lg md:rounded-tr-none"
                        />
                      </div>
                    )}
                    <div className={`p-4 ${noticia.imagem_capa ? 'md:w-2/3' : 'w-full'}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                        <Badge className="bg-amber-200 text-amber-800">Destaque</Badge>
                        <Badge className={CATEGORIA_COLORS[noticia.categoria] || CATEGORIA_COLORS.outro}>
                          {noticia.categoria}
                        </Badge>
                      </div>
                      <h3 className="text-xl font-semibold text-slate-900 mb-2">{noticia.titulo}</h3>
                      <p className="text-slate-600 line-clamp-2 mb-3">{noticia.resumo}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatarData(noticia.publicada_em)}
                          </span>
                          {noticia.autor && (
                            <span className="flex items-center gap-1">
                              <User className="w-4 h-4" />
                              {noticia.autor}
                            </span>
                          )}
                        </div>
                        <Button size="sm" variant="ghost">
                          Ler mais <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Outras noticias */}
        {outras.length > 0 && (
          <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2 text-slate-700">
                <Newspaper className="w-5 h-5" />
                Noticias
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {outras.map((noticia) => (
                <div
                  key={noticia.id}
                  className="p-4 bg-white rounded-xl border border-slate-200 cursor-pointer hover:shadow-md transition-all"
                  onClick={() => abrirNoticia(noticia)}
                >
                  <div className="flex gap-4">
                    {noticia.imagem_capa && (
                      <img 
                        src={noticia.imagem_capa} 
                        alt={noticia.titulo}
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className={CATEGORIA_COLORS[noticia.categoria] || CATEGORIA_COLORS.outro}>
                          {noticia.categoria}
                        </Badge>
                        {noticia.solicita_ciencia && !noticia.ciencia_registrada && (
                          <Badge className="bg-amber-100 text-amber-700">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Ciencia pendente
                          </Badge>
                        )}
                      </div>
                      <h4 className="font-medium text-slate-900">{noticia.titulo}</h4>
                      <p className="text-sm text-slate-500 line-clamp-2">{noticia.resumo}</p>
                      <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
                        <Calendar className="w-3 h-3" />
                        {formatarData(noticia.publicada_em)}
                        {noticia.visualizacoes > 0 && (
                          <>
                            <Eye className="w-3 h-3 ml-2" />
                            {noticia.visualizacoes} visualizacoes
                          </>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 self-center" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Modal de Detalhe */}
      <Dialog open={showDetalhe} onOpenChange={setShowDetalhe}>
        <DialogContent className="max-w-2xl mx-4 max-h-[90vh]">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-2">
              <Badge className={CATEGORIA_COLORS[noticiaAtual?.categoria] || CATEGORIA_COLORS.outro}>
                {noticiaAtual?.categoria}
              </Badge>
              {noticiaAtual?.destaque && (
                <Badge className="bg-amber-200 text-amber-800">
                  <Star className="w-3 h-3 mr-1 fill-amber-500" />
                  Destaque
                </Badge>
              )}
            </div>
            <DialogTitle className="text-xl">{noticiaAtual?.titulo}</DialogTitle>
            <DialogDescription>
              <div className="flex items-center gap-3 mt-2 text-sm">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {formatarData(noticiaAtual?.publicada_em)}
                </span>
                {noticiaAtual?.autor && (
                  <span className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    {noticiaAtual.autor}
                  </span>
                )}
              </div>
            </DialogDescription>
          </DialogHeader>

          {noticiaAtual?.imagem_capa && (
            <div className="rounded-lg overflow-hidden">
              <img 
                src={noticiaAtual.imagem_capa} 
                alt={noticiaAtual.titulo}
                className="w-full h-64 object-cover"
              />
            </div>
          )}

          <ScrollArea className="max-h-[400px] pr-4">
            <div className="prose prose-sm max-w-none">
              <p className="text-slate-600 font-medium mb-4">{noticiaAtual?.resumo}</p>
              <Separator className="my-4" />
              <div className="whitespace-pre-wrap text-slate-700">
                {noticiaAtual?.conteudo}
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <ShareButtons 
              url={`/portal-colaborador/noticias/${noticiaAtual?.id}`}
              title={noticiaAtual?.titulo}
              description={noticiaAtual?.resumo}
              imageUrl={noticiaAtual?.imagem_capa}
              variant="buttons"
              size="sm"
            />
            <Button variant="outline" onClick={() => setShowDetalhe(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

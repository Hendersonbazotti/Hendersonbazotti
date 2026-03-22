import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Heart, Send, Loader2, MoreHorizontal,
  Star, User, Clock, Trash2, Pin, Image as ImageIcon,
  ThumbsUp, MessageCircle, Share2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle 
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// Cores por tipo de post
const TIPO_COLORS = {
  institucional: 'bg-blue-100 text-blue-700',
  reconhecimento: 'bg-amber-100 text-amber-700',
  aniversario: 'bg-pink-100 text-pink-700',
  conquista: 'bg-green-100 text-green-700',
  comunicado: 'bg-slate-100 text-slate-700',
  livre: 'bg-purple-100 text-purple-700'
};

export default function PortalSocial({ colaboradorId, empresaId, colaboradorNome }) {
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState([]);
  const [novoPost, setNovoPost] = useState('');
  const [postando, setPostando] = useState(false);
  const [showComentarios, setShowComentarios] = useState(null);
  const [comentario, setComentario] = useState('');
  const [comentarios, setComentarios] = useState([]);
  const [loadingComentarios, setLoadingComentarios] = useState(false);

  useEffect(() => {
    if (empresaId) {
      carregarFeed();
    }
  }, [empresaId]);

  const carregarFeed = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/nr1-social/social/feed/${empresaId}`);
      setPosts(res.data.posts || []);
    } catch (error) {
      console.error('Erro ao carregar feed:', error);
    } finally {
      setLoading(false);
    }
  };

  const criarPost = async () => {
    if (!novoPost.trim()) {
      toast.error('Digite algo para publicar');
      return;
    }

    setPostando(true);
    try {
      await axios.post(`${API}/api/nr1-social/social/postar`, {
        empresa_id: empresaId,
        autor_id: colaboradorId,
        autor_nome: colaboradorNome || 'Colaborador',
        tipo: 'livre',
        conteudo: novoPost
      });
      toast.success('Post publicado!');
      setNovoPost('');
      carregarFeed();
    } catch (error) {
      toast.error('Erro ao publicar');
    } finally {
      setPostando(false);
    }
  };

  const curtirPost = async (postId) => {
    try {
      const res = await axios.post(
        `${API}/api/nr1-social/social/post/${postId}/curtir?colaborador_id=${colaboradorId}`
      );
      // Atualizar estado local
      setPosts(posts.map(p => {
        if (p.id === postId) {
          const curtiu = res.data.curtiu;
          return {
            ...p,
            curtidas: curtiu ? p.curtidas + 1 : p.curtidas - 1,
            curtido_por: curtiu 
              ? [...(p.curtido_por || []), colaboradorId]
              : (p.curtido_por || []).filter(id => id !== colaboradorId)
          };
        }
        return p;
      }));
    } catch (error) {
      toast.error('Erro ao curtir');
    }
  };

  const abrirComentarios = async (post) => {
    setShowComentarios(post);
    setLoadingComentarios(true);
    try {
      const res = await axios.get(`${API}/api/nr1-social/social/post/${post.id}`);
      setComentarios(res.data.comentarios || []);
    } catch (error) {
      toast.error('Erro ao carregar comentarios');
    } finally {
      setLoadingComentarios(false);
    }
  };

  const enviarComentario = async () => {
    if (!comentario.trim() || !showComentarios) return;

    try {
      await axios.post(`${API}/api/nr1-social/social/post/${showComentarios.id}/comentar`, {
        autor_id: colaboradorId,
        autor_nome: colaboradorNome || 'Colaborador',
        texto: comentario
      });
      toast.success('Comentario adicionado!');
      setComentario('');
      // Recarregar comentarios
      const res = await axios.get(`${API}/api/nr1-social/social/post/${showComentarios.id}`);
      setComentarios(res.data.comentarios || []);
      // Atualizar contador no post
      setPosts(posts.map(p => {
        if (p.id === showComentarios.id) {
          return { ...p, total_comentarios: p.total_comentarios + 1 };
        }
        return p;
      }));
    } catch (error) {
      toast.error('Erro ao comentar');
    }
  };

  const formatarData = (data) => {
    if (!data) return '';
    const d = new Date(data);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Agora';
    if (diffMins < 60) return `${diffMins}min`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return d.toLocaleDateString('pt-BR');
  };

  const getInitials = (nome) => {
    if (!nome) return '?';
    return nome.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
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

  return (
    <>
      <div className="space-y-4" data-testid="social-section">
        {/* Criar Post */}
        <Card className="bg-white border-slate-200">
          <CardContent className="p-4">
            <div className="flex gap-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-slate-200 text-slate-600">
                  {getInitials(colaboradorNome)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <Textarea
                  placeholder="Compartilhe algo com sua equipe..."
                  value={novoPost}
                  onChange={(e) => setNovoPost(e.target.value)}
                  className="min-h-[80px] resize-none"
                />
                <div className="flex justify-end mt-2">
                  <Button 
                    onClick={criarPost}
                    disabled={postando || !novoPost.trim()}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {postando ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Send className="w-4 h-4 mr-2" />
                    )}
                    Publicar
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Feed de Posts */}
        {posts.length === 0 ? (
          <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
            <CardContent className="py-8 text-center">
              <MessageSquare className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500">Nenhuma publicacao ainda</p>
              <p className="text-sm text-slate-400">Seja o primeiro a compartilhar!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => {
              const curtiu = (post.curtido_por || []).includes(colaboradorId);
              
              return (
                <Card key={post.id} className="bg-white border-slate-200">
                  <CardContent className="p-4">
                    {/* Header do post */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10">
                          <AvatarFallback className="bg-slate-200 text-slate-600">
                            {getInitials(post.autor_nome)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-900">{post.autor_nome}</span>
                            {post.destaque && (
                              <Pin className="w-4 h-4 text-amber-500" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <Clock className="w-3 h-3" />
                            {formatarData(post.created_at)}
                            {post.tipo !== 'livre' && (
                              <Badge className={`${TIPO_COLORS[post.tipo]} text-xs`}>
                                {post.tipo}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Conteudo */}
                    <p className="text-slate-700 whitespace-pre-wrap mb-3">{post.conteudo}</p>

                    {post.imagem && (
                      <div className="rounded-lg overflow-hidden mb-3">
                        <img 
                          src={post.imagem} 
                          alt="Imagem do post"
                          className="w-full max-h-96 object-cover"
                        />
                      </div>
                    )}

                    {/* Acoes */}
                    <Separator className="my-3" />
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          className={`gap-2 ${curtiu ? 'text-rose-600' : 'text-slate-600'}`}
                          onClick={() => curtirPost(post.id)}
                        >
                          <Heart className={`w-4 h-4 ${curtiu ? 'fill-rose-600' : ''}`} />
                          {post.curtidas || 0}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="gap-2 text-slate-600"
                          onClick={() => abrirComentarios(post)}
                        >
                          <MessageCircle className="w-4 h-4" />
                          {post.total_comentarios || 0}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de Comentarios */}
      <Dialog open={!!showComentarios} onOpenChange={() => setShowComentarios(null)}>
        <DialogContent className="max-w-lg mx-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-slate-700" />
              Comentarios
            </DialogTitle>
          </DialogHeader>

          {/* Post original */}
          {showComentarios && (
            <div className="p-3 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-slate-200 text-slate-600 text-xs">
                    {getInitials(showComentarios.autor_nome)}
                  </AvatarFallback>
                </Avatar>
                <span className="font-medium text-sm">{showComentarios.autor_nome}</span>
              </div>
              <p className="text-sm text-slate-700">{showComentarios.conteudo}</p>
            </div>
          )}

          <Separator />

          {/* Lista de comentarios */}
          <div className="max-h-[300px] overflow-y-auto space-y-3">
            {loadingComentarios ? (
              <div className="flex justify-center py-4">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
              </div>
            ) : comentarios.length === 0 ? (
              <p className="text-center text-slate-500 py-4">Nenhum comentario ainda</p>
            ) : (
              comentarios.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-slate-200 text-slate-600 text-xs">
                      {getInitials(c.autor_nome)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 bg-slate-100 rounded-lg p-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{c.autor_nome}</span>
                      <span className="text-xs text-slate-400">{formatarData(c.created_at)}</span>
                    </div>
                    <p className="text-sm text-slate-700">{c.texto}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          <Separator />

          {/* Adicionar comentario */}
          <div className="flex gap-2">
            <Avatar className="w-8 h-8">
              <AvatarFallback className="bg-slate-200 text-slate-600 text-xs">
                {getInitials(colaboradorNome)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 flex gap-2">
              <Textarea
                placeholder="Escreva um comentario..."
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                className="min-h-[60px] resize-none"
              />
              <Button 
                size="icon"
                className="bg-blue-600 hover:bg-blue-700"
                onClick={enviarComentario}
                disabled={!comentario.trim()}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

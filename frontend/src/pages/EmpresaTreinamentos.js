import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  ArrowLeft, Play, CheckCircle2, Circle, Lock, AlertTriangle, 
  Users, UserCheck, LogOut, Clock, Trophy, CreditCard, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function EmpresaTreinamentos() {
  const { empresaId } = useParams();
  const { user, logout } = useAuth();
  const [empresa, setEmpresa] = useState(null);
  const [access, setAccess] = useState(null);
  const [treinamentos, setTreinamentos] = useState([]);
  const [progress, setProgress] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [activeTab, setActiveTab] = useState('gestores');

  useEffect(() => {
    fetchData();
  }, [empresaId]);

  const fetchData = async () => {
    try {
      const [empresaRes, accessRes, treinosRes, progressRes, statsRes] = await Promise.all([
        axios.get(`${API}/empresas/${empresaId}`),
        axios.get(`${API}/treinamentos/empresa/${empresaId}/access`),
        axios.get(`${API}/treinamentos`),
        axios.get(`${API}/treinamentos/progress/${empresaId}`),
        axios.get(`${API}/treinamentos/stats/${empresaId}`)
      ]);

      setEmpresa(empresaRes.data);
      setAccess(accessRes.data);
      setTreinamentos(treinosRes.data);
      setProgress(progressRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const isCompleted = (treinamentoId) => {
    return progress.some(p => p.treinamento_id === treinamentoId && p.completed);
  };

  const handleToggleComplete = async (treinamentoId) => {
    const currentlyCompleted = isCompleted(treinamentoId);
    
    try {
      await axios.post(`${API}/treinamentos/progress`, {
        empresa_id: empresaId,
        treinamento_id: treinamentoId,
        completed: !currentlyCompleted
      });
      
      toast.success(currentlyCompleted ? 'Marcado como não concluído' : 'Marcado como concluído!');
      fetchData();
    } catch (error) {
      console.error('Error updating progress:', error);
      toast.error('Erro ao atualizar progresso');
    }
  };

  const getEmbedUrl = (url) => {
    // Converter URL do YouTube para embed
    if (url.includes('youtube.com/watch')) {
      const videoId = url.split('v=')[1]?.split('&')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1]?.split('?')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    // Vimeo
    if (url.includes('vimeo.com/')) {
      const videoId = url.split('vimeo.com/')[1]?.split('?')[0];
      return `https://player.vimeo.com/video/${videoId}`;
    }
    return url;
  };

  const openVideo = (treino) => {
    if (!access?.has_access) return;
    setSelectedVideo(treino);
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  const gestores = treinamentos.filter(t => t.tipo === 'gestores');
  const colaboradores = treinamentos.filter(t => t.tipo === 'colaboradores');

  return (
    <div className="min-h-screen bg-slate-50" data-testid="empresa-treinamentos">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <Link to={`/empresa/${empresaId}`} className="block px-4 py-2 hover:bg-slate-800 rounded">
              Voltar para Empresa
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              Treinamentos
            </a>
            <Link to={`/empresa/${empresaId}/nr1`} className="block px-4 py-2 hover:bg-slate-800 rounded">
              Avaliações NR-1
            </Link>
            <Link to={`/empresa/${empresaId}/financeiro`} className="block px-4 py-2 hover:bg-slate-800 rounded">
              Financeiro
            </Link>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
          </div>
          <Button onClick={logout} variant="outline" className="w-full text-white border-slate-700 hover:bg-slate-800">
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        <div className="mb-6">
          <Link
            to={`/empresa/${empresaId}`}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Link>
          <h2 className="text-3xl font-semibold text-slate-900" data-testid="page-title">
            Treinamentos NR-1
          </h2>
          <p className="text-slate-600">{empresa?.name}</p>
        </div>

        {/* Bloqueio se não tiver acesso */}
        {!access?.has_access && (
          <div className="bg-red-50 border-2 border-red-200 rounded-xl p-8 mb-8" data-testid="access-blocked">
            <div className="flex items-start gap-4">
              <div className="bg-red-100 p-3 rounded-full">
                <Lock className="h-8 w-8 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-red-800 mb-2">Acesso Bloqueado</h3>
                <p className="text-red-700 mb-4">
                  {access?.reason === 'blocked' 
                    ? 'Sua assinatura está bloqueada por falta de pagamento. Regularize para ter acesso aos treinamentos.'
                    : 'Sua empresa não possui uma assinatura ativa. Contrate um plano para acessar os treinamentos.'}
                </p>
                <Link to={`/empresa/${empresaId}/financeiro`}>
                  <Button className="bg-red-600 hover:bg-red-700 text-white">
                    <CreditCard className="h-4 w-4 mr-2" />
                    {access?.reason === 'blocked' ? 'Pagar Agora' : 'Ver Planos'}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Aviso de atraso */}
        {access?.reason === 'overdue_warning' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-yellow-600" />
            <div className="flex-1">
              <p className="text-yellow-800 font-medium">Pagamento em atraso</p>
              <p className="text-yellow-700 text-sm">Regularize para não perder o acesso aos treinamentos.</p>
            </div>
            <Link to={`/empresa/${empresaId}/financeiro`}>
              <Button variant="outline" size="sm" className="border-yellow-400 text-yellow-700 hover:bg-yellow-100">
                Regularizar
              </Button>
            </Link>
          </div>
        )}

        {/* Stats Cards */}
        {access?.has_access && stats && (
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <Trophy className="h-8 w-8 text-yellow-500" />
                <div>
                  <p className="text-sm text-slate-600">Progresso Geral</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {stats.completed}/{stats.total}
                  </p>
                </div>
              </div>
              <Progress value={(stats.completed / stats.total) * 100} className="h-2" />
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <UserCheck className="h-8 w-8 text-blue-500" />
                <div>
                  <p className="text-sm text-slate-600">Trilha Gestores</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {stats.gestores.percentage}%
                  </p>
                </div>
              </div>
              <Progress value={stats.gestores.percentage} className="h-2" />
              <p className="text-xs text-slate-500 mt-2">
                {stats.gestores.completed}/{stats.gestores.total} concluídos
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <Users className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-sm text-slate-600">Trilha Colaboradores</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {stats.colaboradores.percentage}%
                  </p>
                </div>
              </div>
              <Progress value={stats.colaboradores.percentage} className="h-2" />
              <p className="text-xs text-slate-500 mt-2">
                {stats.colaboradores.completed}/{stats.colaboradores.total} concluídos
              </p>
            </div>
          </div>
        )}

        {/* Trilhas de Treinamento */}
        {access?.has_access && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="w-full grid grid-cols-2 bg-slate-100 p-1 rounded-none">
                <TabsTrigger 
                  value="gestores" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg"
                  data-testid="tab-gestores"
                >
                  <UserCheck className="h-4 w-4 mr-2" />
                  Trilha Gestores ({gestores.length})
                </TabsTrigger>
                <TabsTrigger 
                  value="colaboradores" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-lg"
                  data-testid="tab-colaboradores"
                >
                  <Users className="h-4 w-4 mr-2" />
                  Trilha Colaboradores ({colaboradores.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="gestores" className="p-6">
                {gestores.length > 0 ? (
                  <div className="space-y-3">
                    {gestores.map((treino, index) => (
                      <VideoCard 
                        key={treino.id}
                        treino={treino}
                        index={index}
                        isCompleted={isCompleted(treino.id)}
                        onPlay={() => openVideo(treino)}
                        onToggleComplete={() => handleToggleComplete(treino.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState type="gestores" />
                )}
              </TabsContent>

              <TabsContent value="colaboradores" className="p-6">
                {colaboradores.length > 0 ? (
                  <div className="space-y-3">
                    {colaboradores.map((treino, index) => (
                      <VideoCard 
                        key={treino.id}
                        treino={treino}
                        index={index}
                        isCompleted={isCompleted(treino.id)}
                        onPlay={() => openVideo(treino)}
                        onToggleComplete={() => handleToggleComplete(treino.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState type="colaboradores" />
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}

        {/* Lista de vídeos bloqueados (preview) */}
        {!access?.has_access && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 opacity-60">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Conteúdo Disponível</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-3">
                  <UserCheck className="h-6 w-6 text-blue-500" />
                  <h4 className="font-semibold">Trilha Gestores</h4>
                </div>
                <p className="text-sm text-slate-600">12 vídeos sobre liderança, gestão de equipes e compliance NR-1</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-center gap-3 mb-3">
                  <Users className="h-6 w-6 text-green-500" />
                  <h4 className="font-semibold">Trilha Colaboradores</h4>
                </div>
                <p className="text-sm text-slate-600">12 vídeos sobre saúde mental, ergonomia e bem-estar no trabalho</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Vídeo */}
      <Dialog open={!!selectedVideo} onOpenChange={() => setSelectedVideo(null)}>
        <DialogContent className="max-w-4xl" data-testid="video-modal">
          <DialogHeader>
            <DialogTitle className="pr-8">{selectedVideo?.title}</DialogTitle>
          </DialogHeader>
          {selectedVideo && (
            <div className="space-y-4">
              <div className="aspect-video bg-black rounded-lg overflow-hidden">
                <iframe
                  src={getEmbedUrl(selectedVideo.video_url)}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title={selectedVideo.title}
                />
              </div>
              {selectedVideo.description && (
                <p className="text-slate-600">{selectedVideo.description}</p>
              )}
              <div className="flex justify-between items-center pt-4 border-t">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  {selectedVideo.duration_minutes && (
                    <>
                      <Clock className="h-4 w-4" />
                      <span>{selectedVideo.duration_minutes} min</span>
                    </>
                  )}
                </div>
                <Button
                  onClick={() => {
                    handleToggleComplete(selectedVideo.id);
                    setSelectedVideo(null);
                  }}
                  className={isCompleted(selectedVideo.id) 
                    ? 'bg-slate-500 hover:bg-slate-600' 
                    : 'bg-green-600 hover:bg-green-700'
                  }
                  data-testid="mark-complete-btn"
                >
                  {isCompleted(selectedVideo.id) ? (
                    <>
                      <X className="h-4 w-4 mr-2" />
                      Desmarcar Concluído
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Marcar como Concluído
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Componente de Card de Vídeo
function VideoCard({ treino, index, isCompleted, onPlay, onToggleComplete }) {
  return (
    <div 
      className={`flex items-center gap-4 p-4 rounded-lg border transition-all cursor-pointer hover:shadow-md ${
        isCompleted 
          ? 'bg-green-50 border-green-200' 
          : 'bg-white border-slate-200 hover:border-blue-300'
      }`}
      onClick={onPlay}
      data-testid={`video-card-${index}`}
    >
      {/* Número/Check */}
      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
        isCompleted ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-600'
      }`}>
        {isCompleted ? (
          <CheckCircle2 className="h-5 w-5" />
        ) : (
          <span className="font-semibold">{index + 1}</span>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h4 className={`font-medium truncate ${isCompleted ? 'text-green-800' : 'text-slate-900'}`}>
          {treino.title}
        </h4>
        {treino.description && (
          <p className="text-sm text-slate-500 truncate">{treino.description}</p>
        )}
      </div>

      {/* Duration */}
      {treino.duration_minutes && (
        <div className="flex items-center gap-1 text-sm text-slate-500">
          <Clock className="h-4 w-4" />
          <span>{treino.duration_minutes} min</span>
        </div>
      )}

      {/* Play Button */}
      <Button 
        variant="ghost" 
        size="icon"
        className={isCompleted ? 'text-green-600 hover:text-green-700' : 'text-blue-600 hover:text-blue-700'}
        onClick={(e) => { e.stopPropagation(); onPlay(); }}
      >
        <Play className="h-5 w-5" />
      </Button>

      {/* Toggle Complete */}
      <Button 
        variant="ghost" 
        size="icon"
        className="text-slate-400 hover:text-slate-600"
        onClick={(e) => { e.stopPropagation(); onToggleComplete(); }}
        data-testid={`toggle-complete-${index}`}
      >
        {isCompleted ? (
          <CheckCircle2 className="h-5 w-5 text-green-500" />
        ) : (
          <Circle className="h-5 w-5" />
        )}
      </Button>
    </div>
  );
}

// Componente Estado Vazio
function EmptyState({ type }) {
  return (
    <div className="text-center py-12">
      <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
        {type === 'gestores' ? (
          <UserCheck className="h-8 w-8 text-slate-400" />
        ) : (
          <Users className="h-8 w-8 text-slate-400" />
        )}
      </div>
      <h3 className="text-lg font-medium text-slate-900 mb-2">
        Nenhum treinamento disponível
      </h3>
      <p className="text-slate-500">
        Os treinamentos de {type} serão adicionados em breve.
      </p>
    </div>
  );
}

export default EmpresaTreinamentos;

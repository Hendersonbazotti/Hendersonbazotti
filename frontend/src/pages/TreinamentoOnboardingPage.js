import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  Play, CheckCircle2, Circle, Clock, ArrowRight, 
  Building2, QrCode, BarChart3, LogIn, ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from '@/components/ui/progress';

const API = process.env.REACT_APP_BACKEND_URL;

function TreinamentoOnboardingPage() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeVideo, setActiveVideo] = useState(null);
  const [completedVideos, setCompletedVideos] = useState(() => {
    const saved = localStorage.getItem('onboarding_completed');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    fetchVideos();
  }, []);

  const fetchVideos = async () => {
    try {
      const res = await axios.get(`${API}/api/treinamento/onboarding`);
      setVideos(res.data.videos || []);
      if (res.data.videos?.length > 0) {
        setActiveVideo(res.data.videos[0]);
      }
    } catch (err) {
      console.error('Erro ao carregar vídeos:', err);
      // Fallback estático se a API falhar
      const fallbackVideos = [
        {
          id: "1",
          titulo: "Como cadastrar setores, cargos e colaboradores",
          descricao: "Aprenda a configurar a estrutura da sua empresa para segmentar as avaliações NR-1.",
          duracao: "5 min",
          video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
          thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
        },
        {
          id: "2",
          titulo: "Como criar campanha e distribuir via WhatsApp/QR",
          descricao: "Veja como criar uma rodada de avaliação e distribuir para seus colaboradores.",
          duracao: "7 min",
          video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
          thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
        },
        {
          id: "3",
          titulo: "Como ler o dashboard e gerar PDF",
          descricao: "Entenda os resultados da avaliação e gere relatórios para evidência.",
          duracao: "6 min",
          video_url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
          thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg"
        }
      ];
      setVideos(fallbackVideos);
      setActiveVideo(fallbackVideos[0]);
    } finally {
      setLoading(false);
    }
  };

  const markAsCompleted = (videoId) => {
    if (!completedVideos.includes(videoId)) {
      const updated = [...completedVideos, videoId];
      setCompletedVideos(updated);
      localStorage.setItem('onboarding_completed', JSON.stringify(updated));
    }
  };

  const selectVideo = (video) => {
    setActiveVideo(video);
  };

  const goToNextVideo = () => {
    if (activeVideo) {
      markAsCompleted(activeVideo.id);
      const currentIndex = videos.findIndex(v => v.id === activeVideo.id);
      if (currentIndex < videos.length - 1) {
        setActiveVideo(videos[currentIndex + 1]);
      }
    }
  };

  const progress = videos.length > 0 
    ? (completedVideos.length / videos.length) * 100 
    : 0;
  
  const allCompleted = videos.length > 0 && completedVideos.length >= videos.length;

  const getVideoIcon = (videoId) => {
    switch(videoId) {
      case "1": return <Building2 className="w-5 h-5" />;
      case "2": return <QrCode className="w-5 h-5" />;
      case "3": return <BarChart3 className="w-5 h-5" />;
      default: return <Play className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900" data-testid="training-page">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/90 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="text-xl font-bold text-white">
              CONTABILIDADE OFICIAL NR-1
            </Link>
            <Link to="/login">
              <Button variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
                <LogIn className="w-4 h-4 mr-2" />
                Acessar Plataforma
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Título e progresso */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">🎓 Treinamento de Início Rápido</h1>
          <p className="text-slate-400 mb-6">
            Assista os 3 vídeos abaixo e comece a usar a plataforma em minutos
          </p>
          
          {/* Barra de progresso */}
          <div className="max-w-md mx-auto">
            <div className="flex justify-between text-sm text-slate-400 mb-2">
              <span>Progresso</span>
              <span>{completedVideos.length} de {videos.length} concluídos</span>
            </div>
            <Progress value={progress} className="h-2 bg-slate-700" />
          </div>
        </div>

        {/* Layout principal */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Player de vídeo */}
          <div className="lg:col-span-2">
            {activeVideo && (
              <Card className="bg-slate-800/50 border-slate-700 overflow-hidden">
                {/* Video embed */}
                <div className="aspect-video bg-black">
                  <iframe
                    src={activeVideo.video_url}
                    title={activeVideo.titulo}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                    data-testid="video-player"
                  />
                </div>
                
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-white mb-2">{activeVideo.titulo}</h2>
                      <p className="text-slate-400">{activeVideo.descricao}</p>
                      <div className="flex items-center gap-4 mt-3 text-sm text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {activeVideo.duracao}
                        </span>
                        {completedVideos.includes(activeVideo.id) && (
                          <span className="flex items-center gap-1 text-green-400">
                            <CheckCircle2 className="w-4 h-4" />
                            Concluído
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <Button 
                      onClick={goToNextVideo}
                      className="bg-teal-600 hover:bg-teal-700 shrink-0"
                      data-testid="next-video-btn"
                    >
                      {videos.findIndex(v => v.id === activeVideo.id) < videos.length - 1 
                        ? 'Próximo' 
                        : 'Concluir'}
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Lista de vídeos */}
          <div className="lg:col-span-1 space-y-4">
            <h3 className="text-lg font-semibold text-white mb-4">Lista de Vídeos</h3>
            
            {videos.map((video, index) => {
              const isActive = activeVideo?.id === video.id;
              const isCompleted = completedVideos.includes(video.id);
              
              return (
                <button
                  key={video.id}
                  onClick={() => selectVideo(video)}
                  className={`w-full text-left p-4 rounded-lg border transition-all ${
                    isActive 
                      ? 'bg-teal-600/20 border-teal-500' 
                      : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                  }`}
                  data-testid={`video-item-${video.id}`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${
                      isCompleted 
                        ? 'bg-green-500/20 text-green-400' 
                        : isActive 
                          ? 'bg-teal-500/20 text-teal-400'
                          : 'bg-slate-700 text-slate-400'
                    }`}>
                      {isCompleted 
                        ? <CheckCircle2 className="w-5 h-5" />
                        : getVideoIcon(video.id)
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium truncate ${
                        isActive ? 'text-teal-400' : 'text-white'
                      }`}>
                        {index + 1}. {video.titulo}
                      </p>
                      <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
                        <Clock className="w-3 h-3" />
                        {video.duracao}
                      </p>
                    </div>
                    {isActive && (
                      <Play className="w-5 h-5 text-teal-400 shrink-0" />
                    )}
                  </div>
                </button>
              );
            })}
            
            {/* CTA quando todos completos */}
            {allCompleted && (
              <Card className="bg-gradient-to-br from-green-600/20 to-emerald-600/20 border-green-500/30 mt-6">
                <CardContent className="p-6 text-center">
                  <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-3" />
                  <h3 className="text-lg font-bold text-white mb-2">
                    Parabéns! Treinamento Concluído!
                  </h3>
                  <p className="text-slate-300 text-sm mb-4">
                    Você está pronto para começar a usar a plataforma.
                  </p>
                  <Link to="/login">
                    <Button className="w-full bg-green-600 hover:bg-green-700" data-testid="go-to-platform-btn">
                      Acessar Plataforma
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Dicas adicionais */}
        <div className="mt-12 grid md:grid-cols-3 gap-6">
          <Card className="bg-slate-800/30 border-slate-700">
            <CardContent className="p-6">
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center mb-4">
                <Building2 className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">1. Configure sua empresa</h3>
              <p className="text-slate-400 text-sm">
                Cadastre setores, turnos e cargos para segmentar as avaliações e gerar relatórios por área.
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800/30 border-slate-700">
            <CardContent className="p-6">
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center mb-4">
                <QrCode className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">2. Distribua a pesquisa</h3>
              <p className="text-slate-400 text-sm">
                Use WhatsApp, QR Code ou link para que colaboradores respondam de forma anônima.
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800/30 border-slate-700">
            <CardContent className="p-6">
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">3. Analise e gere PDF</h3>
              <p className="text-slate-400 text-sm">
                Veja o risco por setor em tempo real e gere relatórios PDF para evidência.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>CONTABILIDADE OFICIAL NR-1 — Gestão de Riscos Psicossociais</p>
          <p className="mt-2">
            Dúvidas? Entre em contato: <a href="mailto:suporte@nr1.com.br" className="text-teal-400">suporte@nr1.com.br</a>
          </p>
        </div>
      </footer>
    </div>
  );
}

export default TreinamentoOnboardingPage;

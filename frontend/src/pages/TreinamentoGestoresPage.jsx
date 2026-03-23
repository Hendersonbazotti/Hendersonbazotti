import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  ArrowLeft, GraduationCap, Plus, Play, CheckCircle, Clock, 
  User, Building2, MapPin, Calendar, Award, X, Send,
  Video, FileCheck, AlertCircle, Maximize2, Minimize2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Função para extrair ID do vídeo do YouTube
const getYouTubeVideoId = (url) => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

function TreinamentoGestoresPage() {
  const { user, token } = useAuth();
  const [treinamentos, setTreinamentos] = useState([]);
  const [videos, setVideos] = useState([]);
  const [videosEducacionais, setVideosEducacionais] = useState([]);
  const [colaboradores, setColaboradores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNovoModal, setShowNovoModal] = useState(false);
  const [showVideosModal, setShowVideosModal] = useState(false);
  const [selectedTreinamento, setSelectedTreinamento] = useState(null);
  const [currentVideo, setCurrentVideo] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [formData, setFormData] = useState({
    colaborador_id: '',
    colaborador_nome: '',
    colaborador_email: '',
    data_inicio: '',
    data_fim: '',
    local: ''
  });

  const empresaId = user?.empresa_id || user?.tenant_id;
  const empresaNome = user?.empresa_name || 'Empresa';

  // Controle de fullscreen
  const handleOpenVideo = (video) => {
    setCurrentVideo(video);
    setIsFullscreen(false);
  };

  const handleCloseVideo = () => {
    setCurrentVideo(null);
    setIsFullscreen(false);
  };

  const toggleFullscreen = () => {
    const container = document.getElementById('video-container');
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(err => {
        console.log('Erro ao entrar em fullscreen:', err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      });
    }
  };

  // Listener para detectar saída do fullscreen
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const [treinosRes, videosRes, colabsRes] = await Promise.all([
        axios.get(`${API}/treinamentos/gestores/empresa/${empresaId}`, { headers }),
        axios.get(`${API}/treinamentos/gestores/videos`, { headers }),
        axios.get(`${API}/colaboradores/empresa/${empresaId}`, { headers }).catch(() => ({ data: [] }))
      ]);

      setTreinamentos(treinosRes.data || []);
      setVideos(videosRes.data?.videos || []);
      setVideosEducacionais(videosRes.data?.videos_educacionais || []);
      setColaboradores(colabsRes.data || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNovoTreinamento = async () => {
    if (!formData.colaborador_nome || !formData.data_inicio || !formData.data_fim || !formData.local) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    try {
      const headers = { Authorization: `Bearer ${token}` };
      await axios.post(`${API}/treinamentos/gestores`, {
        ...formData,
        colaborador_id: formData.colaborador_id || `manual-${Date.now()}`,
        empresa_id: empresaId,
        empresa_nome: empresaNome
      }, { headers });

      toast.success('Treinamento criado! Colaborador será notificado.');
      setShowNovoModal(false);
      setFormData({ colaborador_id: '', colaborador_nome: '', colaborador_email: '', data_inicio: '', data_fim: '', local: '' });
      fetchData();
    } catch (error) {
      toast.error('Erro ao criar treinamento');
    }
  };

  const handleConcluir = async (treinamento) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      await axios.put(`${API}/treinamentos/gestores/${treinamento.id}/concluir`, {}, { headers });
      
      toast.success('Treinamento concluído! Certificado enviado ao colaborador.');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao concluir treinamento');
    }
  };

  const handleCancelar = async (treinamentoId) => {
    if (!window.confirm('Tem certeza que deseja cancelar este treinamento?')) return;
    
    try {
      const headers = { Authorization: `Bearer ${token}` };
      await axios.delete(`${API}/treinamentos/gestores/${treinamentoId}`, { headers });
      
      toast.success('Treinamento cancelado');
      fetchData();
    } catch (error) {
      toast.error('Erro ao cancelar treinamento');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'concluido': return 'bg-green-100 text-green-700 border-green-200';
      case 'em_andamento': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'videos_completos': return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'concluido': return 'Concluído';
      case 'em_andamento': return 'Em Andamento';
      case 'videos_completos': return 'Vídeos Completos';
      default: return 'Pendente';
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="treinamento-gestores-page">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-500 hover:text-slate-700">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-2">
              <GraduationCap className="w-6 h-6 text-teal-600" />
              <div>
                <h1 className="text-xl font-bold text-slate-800">Treinamento de Gestores</h1>
                <p className="text-xs text-slate-500">Capacite seus líderes em saúde mental e segurança no trabalho</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              onClick={() => setShowVideosModal(true)}
              className="gap-2"
            >
              <Video className="w-4 h-4" />
              Ver Vídeos ({videos.length + videosEducacionais.length})
            </Button>
            <Button 
              onClick={() => setShowNovoModal(true)}
              className="gap-2 bg-teal-600 hover:bg-teal-700"
              data-testid="novo-treinamento-btn"
            >
              <Plus className="w-4 h-4" />
              Novo Treinamento
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-800">
                  {treinamentos.filter(t => t.status === 'pendente').length}
                </p>
                <p className="text-sm text-slate-500">Pendentes</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                <Play className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-800">
                  {treinamentos.filter(t => t.status === 'em_andamento' || t.status === 'videos_completos').length}
                </p>
                <p className="text-sm text-slate-500">Em Andamento</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-800">
                  {treinamentos.filter(t => t.status === 'concluido').length}
                </p>
                <p className="text-sm text-slate-500">Concluídos</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Award className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-800">
                  {treinamentos.filter(t => t.certificado_emitido).length}
                </p>
                <p className="text-sm text-slate-500">Certificados</p>
              </div>
            </div>
          </div>
        </div>

        {/* Lista de Treinamentos */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="p-4 border-b border-slate-200">
            <h2 className="font-semibold text-slate-800">Treinamentos Atribuídos</h2>
          </div>
          
          {treinamentos.length === 0 ? (
            <div className="p-12 text-center">
              <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">Nenhum treinamento atribuído</p>
              <Button 
                onClick={() => setShowNovoModal(true)}
                className="mt-4 gap-2"
              >
                <Plus className="w-4 h-4" />
                Criar Primeiro Treinamento
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {treinamentos.map((treinamento) => (
                <div key={treinamento.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <User className="w-5 h-5 text-slate-400" />
                        <span className="font-medium text-slate-800">{treinamento.colaborador_nome}</span>
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full border ${getStatusColor(treinamento.status)}`}>
                          {getStatusLabel(treinamento.status)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-slate-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDate(treinamento.data_inicio)} - {formatDate(treinamento.data_fim)}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {treinamento.local}
                        </span>
                        <span className="flex items-center gap-1">
                          <Video className="w-4 h-4" />
                          {treinamento.videos_assistidos?.length || 0}/8 vídeos
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {treinamento.status === 'concluido' ? (
                        <div className="flex items-center gap-2 text-green-600">
                          <Award className="w-5 h-5" />
                          <span className="text-sm font-medium">Certificado Emitido</span>
                        </div>
                      ) : (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCancelar(treinamento.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleConcluir(treinamento)}
                            className={
                              treinamento.status === 'concluido' 
                                ? 'bg-green-600 hover:bg-green-700' 
                                : 'bg-red-600 hover:bg-red-700'
                            }
                            data-testid={`concluir-btn-${treinamento.id}`}
                          >
                            {treinamento.status === 'concluido' ? (
                              <>
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Conclusão
                              </>
                            ) : (
                              <>
                                <FileCheck className="w-4 h-4 mr-1" />
                                Concluir
                              </>
                            )}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modal Novo Treinamento */}
      <Dialog open={showNovoModal} onOpenChange={setShowNovoModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-teal-600" />
              Novo Treinamento de Gestor
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label>Nome do Colaborador *</Label>
              <Input
                placeholder="Digite o nome completo"
                value={formData.colaborador_nome}
                onChange={(e) => setFormData({...formData, colaborador_nome: e.target.value})}
              />
            </div>
            
            <div>
              <Label>Email (opcional)</Label>
              <Input
                type="email"
                placeholder="email@empresa.com"
                value={formData.colaborador_email}
                onChange={(e) => setFormData({...formData, colaborador_email: e.target.value})}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Data Início *</Label>
                <Input
                  type="date"
                  value={formData.data_inicio}
                  onChange={(e) => setFormData({...formData, data_inicio: e.target.value})}
                />
              </div>
              <div>
                <Label>Data Fim *</Label>
                <Input
                  type="date"
                  value={formData.data_fim}
                  onChange={(e) => setFormData({...formData, data_fim: e.target.value})}
                />
              </div>
            </div>
            
            <div>
              <Label>Local do Treinamento *</Label>
              <Input
                placeholder="Ex: Sala de reuniões, Auditório..."
                value={formData.local}
                onChange={(e) => setFormData({...formData, local: e.target.value})}
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-700">
                  <p className="font-medium">Curso: Acompanhamento de Riscos Psicossociais</p>
                  <p>8 vídeos • ~2 horas de conteúdo</p>
                  <p className="mt-1 text-blue-600">O colaborador receberá uma notificação no Portal do Colaborador.</p>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNovoModal(false)}>
              Cancelar
            </Button>
            <Button onClick={handleNovoTreinamento} className="gap-2 bg-teal-600 hover:bg-teal-700">
              <Send className="w-4 h-4" />
              Criar e Notificar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Lista de Vídeos */}
      <Dialog open={showVideosModal} onOpenChange={setShowVideosModal}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Video className="w-5 h-5 text-teal-600" />
              Vídeos do Treinamento
            </DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            <div className="bg-teal-50 border border-teal-200 rounded-lg p-4 mb-4">
              <h3 className="font-semibold text-teal-800">Acompanhamento de Riscos Psicossociais</h3>
              <p className="text-sm text-teal-600 mt-1">8 vídeos internos • Aproximadamente 2 horas de conteúdo</p>
            </div>
            
            <div className="space-y-3">
              {videos.map((video, index) => (
                <div key={video.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg">
                  <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center text-teal-700 font-bold text-sm">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-800">{video.titulo}</p>
                    <p className="text-sm text-slate-500">{video.descricao}</p>
                  </div>
                  <button 
                    onClick={() => handleOpenVideo(video)}
                    className="flex items-center gap-1 text-sm text-teal-600 hover:text-teal-700 font-medium"
                  >
                    <Play className="w-4 h-4" />
                    Assistir
                  </button>
                </div>
              ))}
            </div>

            {/* Vídeos Educacionais Públicos - Removidos conforme solicitação */}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Player de Vídeo com Moldura */}
      {currentVideo && (
        <div 
          id="video-container"
          className={`fixed inset-0 z-50 flex items-center justify-center ${isFullscreen ? 'bg-black' : 'bg-black/90'}`}
        >
          {/* Moldura/Overlay - esconde em fullscreen */}
          {!isFullscreen && (
            <>
              {/* Header com título e controles */}
              <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent p-4 z-10">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-teal-600 rounded-full flex items-center justify-center">
                      <GraduationCap className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-white font-semibold">{currentVideo.titulo}</h3>
                      <p className="text-white/60 text-sm">Treinamento NR-1 • {empresaNome}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={toggleFullscreen}
                      className="text-white hover:bg-white/20"
                    >
                      <Maximize2 className="w-5 h-5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleCloseVideo}
                      className="text-white hover:bg-white/20"
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Bordas laterais com logo */}
              <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-slate-900 to-transparent flex items-center justify-center">
                <div className="w-10 h-10 bg-teal-600/20 rounded-full flex items-center justify-center rotate-[-90deg]">
                  <span className="text-teal-400 text-xs font-bold">NR-1</span>
                </div>
              </div>
              <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-slate-900 to-transparent flex items-center justify-center">
                <div className="w-10 h-10 bg-teal-600/20 rounded-full flex items-center justify-center rotate-90">
                  <span className="text-teal-400 text-xs font-bold">NR-1</span>
                </div>
              </div>

              {/* Footer */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 z-10">
                <div className="max-w-4xl mx-auto text-center">
                  <p className="text-white/40 text-xs">
                    Conteúdo exclusivo para treinamento • {new Date().getFullYear()} NR-1 SOCIAL
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Botão fechar em fullscreen */}
          {isFullscreen && (
            <button
              onClick={handleCloseVideo}
              className="absolute top-4 right-4 z-20 w-10 h-10 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white transition-opacity opacity-0 hover:opacity-100"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          {/* Player do YouTube */}
          <div className={`relative ${isFullscreen ? 'w-full h-full' : 'w-full max-w-4xl mx-4 aspect-video'}`}>
            <iframe
              src={`https://www.youtube.com/embed/${getYouTubeVideoId(currentVideo.url)}?autoplay=1&rel=0&modestbranding=1&showinfo=0`}
              title={currentVideo.titulo}
              className="w-full h-full rounded-lg"
              style={isFullscreen ? { borderRadius: 0 } : {}}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default TreinamentoGestoresPage;

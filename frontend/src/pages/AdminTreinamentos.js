import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  Plus, Edit2, Trash2, Video, UserCheck, Users, LogOut, 
  ArrowUp, ArrowDown, Eye, EyeOff, Save, X, Play, Calendar,
  MapPin, Clock, Mail, Phone, Building2, ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Helper para extrair ID do YouTube
const getYouTubeId = (url) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

// Helper para extrair ID do Vimeo
const getVimeoId = (url) => {
  if (!url) return null;
  const regExp = /vimeo\.com\/(\d+)/;
  const match = url.match(regExp);
  return match ? match[1] : null;
};

function AdminTreinamentos() {
  const { user, logout } = useAuth();
  const [treinamentos, setTreinamentos] = useState([]);
  const [reunioes, setReunioes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showReuniaoModal, setShowReuniaoModal] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [editingTreino, setEditingTreino] = useState(null);
  const [editingReuniao, setEditingReuniao] = useState(null);
  const [activeTab, setActiveTab] = useState('gestores');
  const [mainTab, setMainTab] = useState('videos');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    video_url: '',
    tipo: 'gestores',
    order: 1,
    duration_minutes: null
  });

  const [reuniaoForm, setReuniaoForm] = useState({
    titulo: '',
    tipo: 'gestores', // gestores ou colaboradores
    local: '',
    data: '',
    hora_inicio: '',
    hora_fim: '',
    descricao: '',
    setores: [], // para colaboradores
    participantes: [{ nome: '', email: '', telefone: '' }],
    publicar_portal: false
  });

  useEffect(() => {
    fetchTreinamentos();
    fetchReunioes();
  }, []);

  const fetchTreinamentos = async () => {
    try {
      const response = await axios.get(`${API}/treinamentos/admin`);
      setTreinamentos(response.data);
    } catch (error) {
      console.error('Error fetching treinamentos:', error);
      toast.error('Erro ao carregar treinamentos');
    } finally {
      setLoading(false);
    }
  };

  const fetchReunioes = async () => {
    try {
      const response = await axios.get(`${API}/treinamentos/reunioes`);
      setReunioes(response.data || []);
    } catch (error) {
      console.error('Error fetching reunioes:', error);
      // Não mostra erro pois endpoint pode não existir ainda
    }
  };

  const openAddModal = (tipo) => {
    const treinos = treinamentos.filter(t => t.tipo === tipo);
    const nextOrder = treinos.length > 0 ? Math.max(...treinos.map(t => t.order)) + 1 : 1;
    
    setEditingTreino(null);
    setFormData({
      title: '',
      description: '',
      video_url: '',
      tipo: tipo,
      order: nextOrder,
      duration_minutes: null
    });
    setShowModal(true);
  };

  const openEditModal = (treino) => {
    setEditingTreino(treino);
    setFormData({
      title: treino.title,
      description: treino.description || '',
      video_url: treino.video_url,
      tipo: treino.tipo,
      order: treino.order,
      duration_minutes: treino.duration_minutes
    });
    setShowModal(true);
  };

  const openVideoPlayer = (treino) => {
    setSelectedVideo(treino);
    setShowVideoModal(true);
  };

  const openAddReuniaoModal = (tipo) => {
    setEditingReuniao(null);
    setReuniaoForm({
      titulo: '',
      tipo: tipo,
      local: '',
      data: '',
      hora_inicio: '',
      hora_fim: '',
      descricao: '',
      setores: [],
      participantes: [{ nome: '', email: '', telefone: '' }],
      publicar_portal: tipo === 'colaboradores'
    });
    setShowReuniaoModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingTreino) {
        await axios.put(`${API}/treinamentos/${editingTreino.id}`, formData);
        toast.success('Treinamento atualizado!');
      } else {
        await axios.post(`${API}/treinamentos`, formData);
        toast.success('Treinamento criado!');
      }
      setShowModal(false);
      fetchTreinamentos();
    } catch (error) {
      console.error('Error saving treinamento:', error);
      toast.error('Erro ao salvar treinamento');
    }
  };

  const handleSubmitReuniao = async (e) => {
    e.preventDefault();
    
    try {
      if (editingReuniao) {
        await axios.put(`${API}/treinamentos/reunioes/${editingReuniao.id}`, reuniaoForm);
        toast.success('Reunião atualizada!');
      } else {
        await axios.post(`${API}/treinamentos/reunioes`, reuniaoForm);
        toast.success('Reunião de treinamento criada!');
      }
      setShowReuniaoModal(false);
      fetchReunioes();
    } catch (error) {
      console.error('Error saving reuniao:', error);
      toast.error('Erro ao salvar reunião');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este treinamento?')) return;
    
    try {
      await axios.delete(`${API}/treinamentos/${id}`);
      toast.success('Treinamento excluído!');
      fetchTreinamentos();
    } catch (error) {
      console.error('Error deleting treinamento:', error);
      toast.error('Erro ao excluir treinamento');
    }
  };

  const handleToggleActive = async (treino) => {
    try {
      await axios.put(`${API}/treinamentos/${treino.id}`, { is_active: !treino.is_active });
      toast.success(treino.is_active ? 'Treinamento desativado' : 'Treinamento ativado');
      fetchTreinamentos();
    } catch (error) {
      console.error('Error toggling treinamento:', error);
      toast.error('Erro ao atualizar treinamento');
    }
  };

  const handleReorder = async (treino, direction) => {
    const sameTypeTreinos = treinamentos.filter(t => t.tipo === treino.tipo);
    const currentIndex = sameTypeTreinos.findIndex(t => t.id === treino.id);
    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    
    if (newIndex < 0 || newIndex >= sameTypeTreinos.length) return;
    
    const otherTreino = sameTypeTreinos[newIndex];
    
    try {
      await Promise.all([
        axios.put(`${API}/treinamentos/${treino.id}`, { order: otherTreino.order }),
        axios.put(`${API}/treinamentos/${otherTreino.id}`, { order: treino.order })
      ]);
      fetchTreinamentos();
    } catch (error) {
      console.error('Error reordering:', error);
      toast.error('Erro ao reordenar');
    }
  };

  const addParticipante = () => {
    setReuniaoForm({
      ...reuniaoForm,
      participantes: [...reuniaoForm.participantes, { nome: '', email: '', telefone: '' }]
    });
  };

  const removeParticipante = (index) => {
    const newParticipantes = reuniaoForm.participantes.filter((_, i) => i !== index);
    setReuniaoForm({ ...reuniaoForm, participantes: newParticipantes });
  };

  const updateParticipante = (index, field, value) => {
    const newParticipantes = [...reuniaoForm.participantes];
    newParticipantes[index][field] = value;
    setReuniaoForm({ ...reuniaoForm, participantes: newParticipantes });
  };

  const gestores = treinamentos.filter(t => t.tipo === 'gestores').sort((a, b) => a.order - b.order);
  const colaboradores = treinamentos.filter(t => t.tipo === 'colaboradores').sort((a, b) => a.order - b.order);
  const reunioesGestores = reunioes.filter(r => r.tipo === 'gestores');
  const reunioesColaboradores = reunioes.filter(r => r.tipo === 'colaboradores');

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Carregando...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="admin-treinamentos">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">NR-1 SOCIAL</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Dashboard
            </Link>
            <Link to="/relatorios" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Relatórios
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              Treinamentos
            </a>
            <Link to="/configuracoes" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Configurações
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
        <div className="mb-8">
          <h2 className="text-3xl font-semibold text-slate-900" data-testid="page-title">
            Gerenciar Treinamentos
          </h2>
          <p className="text-slate-600">Adicione vídeos e agende reuniões de treinamento NR-1</p>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <Video className="h-6 w-6 text-blue-600" />
              <div>
                <p className="text-xs text-slate-500">Vídeos Total</p>
                <p className="text-xl font-bold text-slate-900">{treinamentos.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <UserCheck className="h-6 w-6 text-green-600" />
              <div>
                <p className="text-xs text-slate-500">Vídeos Gestores</p>
                <p className="text-xl font-bold text-slate-900">{gestores.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <Users className="h-6 w-6 text-purple-600" />
              <div>
                <p className="text-xs text-slate-500">Vídeos Colaboradores</p>
                <p className="text-xl font-bold text-slate-900">{colaboradores.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <Calendar className="h-6 w-6 text-orange-600" />
              <div>
                <p className="text-xs text-slate-500">Reuniões Agendadas</p>
                <p className="text-xl font-bold text-slate-900">{reunioes.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Aviso sobre colaboradores */}
        {colaboradores.length === 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
            <p className="text-amber-800 text-sm">
              <strong>Nota:</strong> A trilha de vídeos para colaboradores ainda não possui conteúdo configurado. 
              Os vídeos serão adicionados quando disponíveis.
            </p>
          </div>
        )}

        {/* Main Tabs - Vídeos vs Reuniões */}
        <Tabs value={mainTab} onValueChange={setMainTab} className="mb-6">
          <TabsList className="bg-white border">
            <TabsTrigger value="videos" className="gap-2">
              <Video className="h-4 w-4" />
              Vídeos de Treinamento
            </TabsTrigger>
            <TabsTrigger value="reunioes" className="gap-2">
              <Calendar className="h-4 w-4" />
              Reuniões Presenciais
            </TabsTrigger>
          </TabsList>

          {/* Videos Tab */}
          <TabsContent value="videos" className="mt-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <div className="flex items-center justify-between px-6 pt-4 bg-slate-50 border-b">
                  <TabsList className="bg-transparent p-0">
                    <TabsTrigger 
                      value="gestores" 
                      className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-t-lg border-b-2 data-[state=active]:border-blue-500"
                    >
                      <UserCheck className="h-4 w-4 mr-2" />
                      Gestores ({gestores.length})
                    </TabsTrigger>
                    <TabsTrigger 
                      value="colaboradores" 
                      className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-t-lg border-b-2 data-[state=active]:border-green-500"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Colaboradores ({colaboradores.length})
                    </TabsTrigger>
                  </TabsList>
                  <Button 
                    onClick={() => openAddModal(activeTab)}
                    className="bg-blue-600 hover:bg-blue-700"
                    data-testid="add-treino-btn"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar Vídeo
                  </Button>
                </div>

                <TabsContent value="gestores" className="p-6 m-0">
                  <TreinoList 
                    treinos={gestores}
                    onEdit={openEditModal}
                    onDelete={handleDelete}
                    onToggleActive={handleToggleActive}
                    onReorder={handleReorder}
                    onPlay={openVideoPlayer}
                  />
                </TabsContent>

                <TabsContent value="colaboradores" className="p-6 m-0">
                  {colaboradores.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 rounded-lg">
                      <Video className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-slate-600 mb-2">Nenhum vídeo para colaboradores</h3>
                      <p className="text-slate-500 mb-4">Os vídeos para colaboradores ainda não foram configurados.</p>
                      <Button onClick={() => openAddModal('colaboradores')}>
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar Primeiro Vídeo
                      </Button>
                    </div>
                  ) : (
                    <TreinoList 
                      treinos={colaboradores}
                      onEdit={openEditModal}
                      onDelete={handleDelete}
                      onToggleActive={handleToggleActive}
                      onReorder={handleReorder}
                      onPlay={openVideoPlayer}
                    />
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </TabsContent>

          {/* Reuniões Tab */}
          <TabsContent value="reunioes" className="mt-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <Tabs defaultValue="reunioes-gestores">
                <div className="flex items-center justify-between px-6 pt-4 bg-slate-50 border-b">
                  <TabsList className="bg-transparent p-0">
                    <TabsTrigger 
                      value="reunioes-gestores" 
                      className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-t-lg border-b-2 data-[state=active]:border-blue-500"
                    >
                      <UserCheck className="h-4 w-4 mr-2" />
                      Reuniões Gestores ({reunioesGestores.length})
                    </TabsTrigger>
                    <TabsTrigger 
                      value="reunioes-colaboradores" 
                      className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-t-lg border-b-2 data-[state=active]:border-green-500"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Eventos Colaboradores ({reunioesColaboradores.length})
                    </TabsTrigger>
                  </TabsList>
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => openAddReuniaoModal('gestores')}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Criar Reunião Gestores
                    </Button>
                    <Button 
                      onClick={() => openAddReuniaoModal('colaboradores')}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Criar Evento Colaboradores
                    </Button>
                  </div>
                </div>

                <TabsContent value="reunioes-gestores" className="p-6 m-0">
                  <ReuniaoList reunioes={reunioesGestores} tipo="gestores" />
                </TabsContent>

                <TabsContent value="reunioes-colaboradores" className="p-6 m-0">
                  <ReuniaoList reunioes={reunioesColaboradores} tipo="colaboradores" />
                </TabsContent>
              </Tabs>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal Adicionar/Editar Vídeo */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent data-testid="treino-modal" className="bg-white">
          <DialogHeader>
            <DialogTitle className="text-slate-900">
              {editingTreino ? 'Editar Treinamento' : 'Adicionar Treinamento'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="title" className="text-slate-700">Título *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                required
                placeholder="Ex: Introdução à NR-1 Psicossocial"
                className="bg-white text-slate-900"
                data-testid="title-input"
              />
            </div>

            <div>
              <Label htmlFor="description" className="text-slate-700">Descrição</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Breve descrição do conteúdo do vídeo"
                className="bg-white text-slate-900"
                data-testid="description-input"
              />
            </div>

            <div>
              <Label htmlFor="video_url" className="text-slate-700">URL do Vídeo (YouTube/Vimeo) *</Label>
              <Input
                id="video_url"
                value={formData.video_url}
                onChange={(e) => setFormData({...formData, video_url: e.target.value})}
                required
                placeholder="https://www.youtube.com/watch?v=..."
                className="bg-white text-slate-900"
                data-testid="video-url-input"
              />
              <p className="text-xs text-slate-500 mt-1">
                Cole a URL completa do YouTube ou Vimeo (pode ser vídeo não listado)
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="tipo" className="text-slate-700">Trilha *</Label>
                <select
                  id="tipo"
                  value={formData.tipo}
                  onChange={(e) => setFormData({...formData, tipo: e.target.value})}
                  className="flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm text-slate-900"
                  data-testid="tipo-select"
                >
                  <option value="gestores">Gestores</option>
                  <option value="colaboradores">Colaboradores</option>
                </select>
              </div>
              <div>
                <Label htmlFor="order" className="text-slate-700">Ordem</Label>
                <Input
                  id="order"
                  type="number"
                  min="1"
                  value={formData.order}
                  onChange={(e) => setFormData({...formData, order: parseInt(e.target.value)})}
                  className="bg-white text-slate-900"
                  data-testid="order-input"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="duration" className="text-slate-700">Duração (minutos)</Label>
              <Input
                id="duration"
                type="number"
                min="1"
                value={formData.duration_minutes || ''}
                onChange={(e) => setFormData({...formData, duration_minutes: e.target.value ? parseInt(e.target.value) : null})}
                placeholder="Ex: 15"
                className="bg-white text-slate-900"
                data-testid="duration-input"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700" data-testid="save-btn">
                <Save className="h-4 w-4 mr-2" />
                {editingTreino ? 'Salvar Alterações' : 'Adicionar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Player de Vídeo */}
      <Dialog open={showVideoModal} onOpenChange={setShowVideoModal}>
        <DialogContent className="max-w-4xl bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Play className="h-5 w-5 text-red-500" />
              {selectedVideo?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="aspect-video w-full">
            {selectedVideo && getYouTubeId(selectedVideo.video_url) && (
              <iframe
                width="100%"
                height="100%"
                src={`https://www.youtube.com/embed/${getYouTubeId(selectedVideo.video_url)}?autoplay=1`}
                title={selectedVideo.title}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="rounded-lg"
              />
            )}
            {selectedVideo && getVimeoId(selectedVideo.video_url) && (
              <iframe
                width="100%"
                height="100%"
                src={`https://player.vimeo.com/video/${getVimeoId(selectedVideo.video_url)}?autoplay=1`}
                title={selectedVideo.title}
                frameBorder="0"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                className="rounded-lg"
              />
            )}
            {selectedVideo && !getYouTubeId(selectedVideo.video_url) && !getVimeoId(selectedVideo.video_url) && (
              <div className="flex flex-col items-center justify-center h-full text-white">
                <Video className="h-16 w-16 text-slate-500 mb-4" />
                <p className="text-slate-400 mb-4">Formato de vídeo não suportado para reprodução inline</p>
                <a 
                  href={selectedVideo.video_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-blue-400 hover:text-blue-300"
                >
                  <ExternalLink className="h-4 w-4" />
                  Abrir vídeo em nova aba
                </a>
              </div>
            )}
          </div>
          {selectedVideo?.description && (
            <p className="text-slate-400 text-sm mt-2">{selectedVideo.description}</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal Criar/Editar Reunião */}
      <Dialog open={showReuniaoModal} onOpenChange={setShowReuniaoModal}>
        <DialogContent className="max-w-2xl bg-white max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-slate-900 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              {reuniaoForm.tipo === 'gestores' ? 'Criar Reunião para Gestores' : 'Criar Evento para Colaboradores'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitReuniao} className="space-y-4">
            <div>
              <Label className="text-slate-700">Título do Treinamento *</Label>
              <Input
                value={reuniaoForm.titulo}
                onChange={(e) => setReuniaoForm({...reuniaoForm, titulo: e.target.value})}
                required
                placeholder="Ex: Treinamento NR-1 - Turma Janeiro"
                className="bg-white text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-700">
                  <MapPin className="h-4 w-4 inline mr-1" />
                  Local *
                </Label>
                <Input
                  value={reuniaoForm.local}
                  onChange={(e) => setReuniaoForm({...reuniaoForm, local: e.target.value})}
                  required
                  placeholder="Sala de Reuniões / Auditório"
                  className="bg-white text-slate-900"
                />
              </div>
              <div>
                <Label className="text-slate-700">
                  <Calendar className="h-4 w-4 inline mr-1" />
                  Data *
                </Label>
                <Input
                  type="date"
                  value={reuniaoForm.data}
                  onChange={(e) => setReuniaoForm({...reuniaoForm, data: e.target.value})}
                  required
                  className="bg-white text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-700">
                  <Clock className="h-4 w-4 inline mr-1" />
                  Hora Início *
                </Label>
                <Input
                  type="time"
                  value={reuniaoForm.hora_inicio}
                  onChange={(e) => setReuniaoForm({...reuniaoForm, hora_inicio: e.target.value})}
                  required
                  className="bg-white text-slate-900"
                />
              </div>
              <div>
                <Label className="text-slate-700">
                  <Clock className="h-4 w-4 inline mr-1" />
                  Hora Fim *
                </Label>
                <Input
                  type="time"
                  value={reuniaoForm.hora_fim}
                  onChange={(e) => setReuniaoForm({...reuniaoForm, hora_fim: e.target.value})}
                  required
                  className="bg-white text-slate-900"
                />
              </div>
            </div>

            <div>
              <Label className="text-slate-700">Descrição</Label>
              <Textarea
                value={reuniaoForm.descricao}
                onChange={(e) => setReuniaoForm({...reuniaoForm, descricao: e.target.value})}
                placeholder="Informações adicionais sobre o treinamento..."
                className="bg-white text-slate-900"
              />
            </div>

            {/* Setores (apenas para colaboradores) */}
            {reuniaoForm.tipo === 'colaboradores' && (
              <div>
                <Label className="text-slate-700">
                  <Building2 className="h-4 w-4 inline mr-1" />
                  Setores Participantes
                </Label>
                <Input
                  value={reuniaoForm.setores.join(', ')}
                  onChange={(e) => setReuniaoForm({...reuniaoForm, setores: e.target.value.split(',').map(s => s.trim())})}
                  placeholder="Ex: Produção, Administrativo, RH"
                  className="bg-white text-slate-900"
                />
                <p className="text-xs text-slate-500 mt-1">Separe os setores por vírgula</p>
              </div>
            )}

            {/* Participantes (apenas para gestores) */}
            {reuniaoForm.tipo === 'gestores' && (
              <div className="border border-slate-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-slate-700 font-semibold">Gestores Participantes</Label>
                  <Button type="button" size="sm" variant="outline" onClick={addParticipante}>
                    <Plus className="h-4 w-4 mr-1" />
                    Adicionar
                  </Button>
                </div>
                <div className="space-y-3 max-h-[200px] overflow-y-auto">
                  {reuniaoForm.participantes.map((p, index) => (
                    <div key={index} className="grid grid-cols-4 gap-2 items-center bg-slate-50 p-2 rounded">
                      <Input
                        placeholder="Nome"
                        value={p.nome}
                        onChange={(e) => updateParticipante(index, 'nome', e.target.value)}
                        className="bg-white text-slate-900 text-sm"
                      />
                      <Input
                        placeholder="Email"
                        type="email"
                        value={p.email}
                        onChange={(e) => updateParticipante(index, 'email', e.target.value)}
                        className="bg-white text-slate-900 text-sm"
                      />
                      <Input
                        placeholder="Telefone"
                        value={p.telefone}
                        onChange={(e) => updateParticipante(index, 'telefone', e.target.value)}
                        className="bg-white text-slate-900 text-sm"
                      />
                      <Button 
                        type="button" 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => removeParticipante(index)}
                        disabled={reuniaoForm.participantes.length === 1}
                      >
                        <X className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  <Mail className="h-3 w-3 inline mr-1" />
                  Emails e SMS de confirmação serão enviados automaticamente
                </p>
              </div>
            )}

            {/* Publicar no portal (apenas para colaboradores) */}
            {reuniaoForm.tipo === 'colaboradores' && (
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="publicar_portal"
                  checked={reuniaoForm.publicar_portal}
                  onChange={(e) => setReuniaoForm({...reuniaoForm, publicar_portal: e.target.checked})}
                  className="rounded"
                />
                <Label htmlFor="publicar_portal" className="text-slate-700 cursor-pointer">
                  Publicar no Portal do Colaborador
                </Label>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setShowReuniaoModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                <Save className="h-4 w-4 mr-2" />
                {editingReuniao ? 'Salvar Alterações' : 'Criar Treinamento'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Componente Lista de Treinamentos (Vídeos)
function TreinoList({ treinos, onEdit, onDelete, onToggleActive, onReorder, onPlay }) {
  if (treinos.length === 0) {
    return (
      <div className="text-center py-12 bg-slate-50 rounded-lg">
        <Video className="h-12 w-12 text-slate-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-slate-600 mb-2">Nenhum vídeo cadastrado</h3>
        <p className="text-slate-500">Clique em "Adicionar Vídeo" para começar</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {treinos.map((treino, index) => (
        <div 
          key={treino.id}
          className={`flex items-center gap-4 p-4 rounded-lg border ${
            treino.is_active ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-60'
          }`}
          data-testid={`treino-item-${index}`}
        >
          {/* Ordem */}
          <div className="flex flex-col items-center gap-1">
            <button 
              onClick={() => onReorder(treino, 'up')}
              disabled={index === 0}
              className="text-slate-400 hover:text-slate-600 disabled:opacity-30"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <span className="font-bold text-slate-500 text-lg">{treino.order}</span>
            <button 
              onClick={() => onReorder(treino, 'down')}
              disabled={index === treinos.length - 1}
              className="text-slate-400 hover:text-slate-600 disabled:opacity-30"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          </div>

          {/* Play Button */}
          <button
            onClick={() => onPlay(treino)}
            className="flex-shrink-0 w-12 h-12 bg-red-600 hover:bg-red-700 rounded-lg flex items-center justify-center transition-colors"
            title="Reproduzir vídeo"
          >
            <Play className="h-6 w-6 text-white ml-1" />
          </button>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-slate-900 truncate">{treino.title}</h4>
            {treino.description && (
              <p className="text-sm text-slate-500 truncate">{treino.description}</p>
            )}
            <p className="text-xs text-slate-400 truncate mt-1">{treino.video_url}</p>
          </div>

          {/* Duration */}
          {treino.duration_minutes && (
            <span className="text-sm text-slate-500 bg-slate-100 px-2 py-1 rounded">
              {treino.duration_minutes} min
            </span>
          )}

          {/* Status */}
          <span className={`text-xs px-2 py-1 rounded ${
            treino.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
          }`}>
            {treino.is_active ? 'Ativo' : 'Inativo'}
          </span>

          {/* Actions */}
          <div className="flex items-center gap-1">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => onToggleActive(treino)}
              title={treino.is_active ? 'Desativar' : 'Ativar'}
            >
              {treino.is_active ? (
                <EyeOff className="h-4 w-4 text-slate-500" />
              ) : (
                <Eye className="h-4 w-4 text-slate-500" />
              )}
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => onEdit(treino)}
              title="Editar"
            >
              <Edit2 className="h-4 w-4 text-blue-600" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => onDelete(treino.id)}
              title="Excluir"
            >
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

// Componente Lista de Reuniões
function ReuniaoList({ reunioes, tipo }) {
  if (reunioes.length === 0) {
    return (
      <div className="text-center py-12 bg-slate-50 rounded-lg">
        <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-slate-600 mb-2">
          {tipo === 'gestores' ? 'Nenhuma reunião agendada' : 'Nenhum evento agendado'}
        </h3>
        <p className="text-slate-500">
          {tipo === 'gestores' 
            ? 'Clique em "Criar Reunião Gestores" para agendar'
            : 'Clique em "Criar Evento Colaboradores" para agendar'
          }
        </p>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 gap-4">
      {reunioes.map((reuniao, index) => (
        <div 
          key={reuniao.id || index}
          className="bg-white border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow"
        >
          <h4 className="font-semibold text-slate-900 mb-3">{reuniao.titulo}</h4>
          
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-slate-600">
              <MapPin className="h-4 w-4 text-slate-400" />
              <span>{reuniao.local}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span>{new Date(reuniao.data).toLocaleDateString('pt-BR')}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Clock className="h-4 w-4 text-slate-400" />
              <span>{reuniao.hora_inicio} - {reuniao.hora_fim}</span>
            </div>
            
            {tipo === 'gestores' && reuniao.participantes?.length > 0 && (
              <div className="flex items-center gap-2 text-slate-600">
                <Users className="h-4 w-4 text-slate-400" />
                <span>{reuniao.participantes.length} gestores</span>
              </div>
            )}
            
            {tipo === 'colaboradores' && reuniao.setores?.length > 0 && (
              <div className="flex items-center gap-2 text-slate-600">
                <Building2 className="h-4 w-4 text-slate-400" />
                <span>{reuniao.setores.join(', ')}</span>
              </div>
            )}
          </div>

          <div className="flex gap-2 mt-4 pt-3 border-t">
            <Button size="sm" variant="outline" className="flex-1">
              <Edit2 className="h-3 w-3 mr-1" />
              Editar
            </Button>
            {tipo === 'gestores' && (
              <Button size="sm" className="flex-1 bg-blue-600 hover:bg-blue-700">
                <Mail className="h-3 w-3 mr-1" />
                Enviar Convites
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default AdminTreinamentos;

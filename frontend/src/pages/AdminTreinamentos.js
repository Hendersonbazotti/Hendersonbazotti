import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Plus, Edit2, Trash2, Video, UserCheck, Users, LogOut, 
  ArrowUp, ArrowDown, Eye, EyeOff, Save, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function AdminTreinamentos() {
  const { user, logout } = useAuth();
  const [treinamentos, setTreinamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTreino, setEditingTreino] = useState(null);
  const [activeTab, setActiveTab] = useState('gestores');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    video_url: '',
    tipo: 'gestores',
    order: 1,
    duration_minutes: null
  });

  useEffect(() => {
    fetchTreinamentos();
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

  const gestores = treinamentos.filter(t => t.tipo === 'gestores').sort((a, b) => a.order - b.order);
  const colaboradores = treinamentos.filter(t => t.tipo === 'colaboradores').sort((a, b) => a.order - b.order);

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
          <p className="text-slate-600">Adicione e organize os vídeos de treinamento NR-1</p>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <Video className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-slate-600">Total de Vídeos</p>
                <p className="text-2xl font-bold text-slate-900">{treinamentos.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex items-center gap-4">
              <UserCheck className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm text-slate-600">Trilha Gestores</p>
                <p className="text-2xl font-bold text-slate-900">{gestores.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Aviso sobre colaboradores */}
        {colaboradores.length === 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
            <p className="text-amber-800 text-sm">
              <strong>Nota:</strong> A trilha de colaboradores ainda não possui vídeos configurados. 
              Quando disponível, os vídeos serão adicionados aqui.
            </p>
          </div>
        )}

        {/* Tabs com Trilhas */}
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
                {colaboradores.length > 0 && (
                  <TabsTrigger 
                    value="colaboradores" 
                    className="data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-t-lg border-b-2 data-[state=active]:border-green-500"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Colaboradores ({colaboradores.length})
                  </TabsTrigger>
                )}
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
              />
            </TabsContent>

            {colaboradores.length > 0 && (
              <TabsContent value="colaboradores" className="p-6 m-0">
                <TreinoList 
                  treinos={colaboradores}
                  onEdit={openEditModal}
                  onDelete={handleDelete}
                  onToggleActive={handleToggleActive}
                  onReorder={handleReorder}
                />
              </TabsContent>
            )}
          </Tabs>
        </div>
      </div>

      {/* Modal Adicionar/Editar */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent data-testid="treino-modal">
          <DialogHeader>
            <DialogTitle>
              {editingTreino ? 'Editar Treinamento' : 'Adicionar Treinamento'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="title">Título *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                required
                placeholder="Ex: Introdução à NR-1 Psicossocial"
                data-testid="title-input"
              />
            </div>

            <div>
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Breve descrição do conteúdo do vídeo"
                data-testid="description-input"
              />
            </div>

            <div>
              <Label htmlFor="video_url">URL do Vídeo (YouTube/Vimeo) *</Label>
              <Input
                id="video_url"
                value={formData.video_url}
                onChange={(e) => setFormData({...formData, video_url: e.target.value})}
                required
                placeholder="https://www.youtube.com/watch?v=..."
                data-testid="video-url-input"
              />
              <p className="text-xs text-slate-500 mt-1">
                Cole a URL completa do YouTube ou Vimeo (pode ser vídeo não listado)
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="tipo">Trilha *</Label>
                <select
                  id="tipo"
                  value={formData.tipo}
                  onChange={(e) => setFormData({...formData, tipo: e.target.value})}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  data-testid="tipo-select"
                >
                  <option value="gestores">Gestores</option>
                  <option value="colaboradores">Colaboradores</option>
                </select>
              </div>
              <div>
                <Label htmlFor="order">Ordem</Label>
                <Input
                  id="order"
                  type="number"
                  min="1"
                  value={formData.order}
                  onChange={(e) => setFormData({...formData, order: parseInt(e.target.value)})}
                  data-testid="order-input"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="duration">Duração (minutos)</Label>
              <Input
                id="duration"
                type="number"
                min="1"
                value={formData.duration_minutes || ''}
                onChange={(e) => setFormData({...formData, duration_minutes: e.target.value ? parseInt(e.target.value) : null})}
                placeholder="Ex: 15"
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
    </div>
  );
}

// Componente Lista de Treinamentos
function TreinoList({ treinos, onEdit, onDelete, onToggleActive, onReorder }) {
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
          <div className="flex items-center gap-2">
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
            >
              <Edit2 className="h-4 w-4 text-blue-600" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => onDelete(treino.id)}
            >
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default AdminTreinamentos;

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  Upload, FileText, Trash2, Edit2, Download, Search, Filter,
  FolderOpen, Tag, BarChart3, Users, Building2, LogOut, Zap,
  Target, AlertTriangle, DollarSign, Bell, Eye, X, Plus, Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function MaterialsAdmin() {
  const { user, logout } = useAuth();
  const [materials, setMaterials] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [filterCategory, setFilterCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef(null);

  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    category: 'geral',
    tags: '',
    file: null
  });

  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: '',
    tags: '',
    is_active: true
  });

  const categories = [
    { value: 'kit_contabilidade', label: 'Kit Contabilidade', color: 'bg-green-100 text-green-700' },
    { value: 'kit_representante', label: 'Kit Representante', color: 'bg-blue-100 text-blue-700' },
    { value: 'kit_empresa', label: 'Kit Empresa', color: 'bg-purple-100 text-purple-700' },
    { value: 'geral', label: 'Geral', color: 'bg-gray-100 text-gray-700' }
  ];

  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/materials/admin`);
      setMaterials(response.data.materials || []);
      setStats(response.data.stats || {});
    } catch (error) {
      console.error('Error fetching materials:', error);
      toast.error('Erro ao carregar materiais');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadForm.file) {
      toast.error('Selecione um arquivo');
      return;
    }

    const formData = new FormData();
    formData.append('file', uploadForm.file);
    formData.append('title', uploadForm.title);
    formData.append('description', uploadForm.description);
    formData.append('category', uploadForm.category);
    formData.append('tags', uploadForm.tags);

    try {
      await axios.post(`${API}/materials/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Material enviado com sucesso!');
      setShowUploadModal(false);
      setUploadForm({ title: '', description: '', category: 'geral', tags: '', file: null });
      fetchMaterials();
    } catch (error) {
      console.error('Error uploading:', error);
      toast.error(error.response?.data?.detail || 'Erro ao enviar material');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API}/materials/${selectedMaterial.id}`, null, {
        params: {
          title: editForm.title,
          description: editForm.description,
          category: editForm.category,
          tags: editForm.tags,
          is_active: editForm.is_active
        }
      });
      toast.success('Material atualizado!');
      setShowEditModal(false);
      fetchMaterials();
    } catch (error) {
      console.error('Error updating:', error);
      toast.error('Erro ao atualizar material');
    }
  };

  const handleDelete = async (materialId) => {
    if (!window.confirm('Tem certeza que deseja excluir este material?')) return;
    
    try {
      await axios.delete(`${API}/materials/${materialId}`);
      toast.success('Material removido!');
      fetchMaterials();
    } catch (error) {
      console.error('Error deleting:', error);
      toast.error('Erro ao remover material');
    }
  };

  const handleDownload = async (material) => {
    try {
      const response = await axios.get(`${API}/materials/download/${material.id}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', material.original_name || material.file_name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download iniciado!');
    } catch (error) {
      console.error('Error downloading:', error);
      toast.error('Erro ao baixar material');
    }
  };

  const openEditModal = (material) => {
    setSelectedMaterial(material);
    setEditForm({
      title: material.title,
      description: material.description || '',
      category: material.category,
      tags: (material.tags || []).join(', '),
      is_active: material.is_active
    });
    setShowEditModal(true);
  };

  const getCategoryBadge = (category) => {
    const cat = categories.find(c => c.value === category) || categories[3];
    return <span className={`px-2 py-1 rounded-full text-xs ${cat.color}`}>{cat.label}</span>;
  };

  const getFileIcon = (fileType) => {
    const icons = {
      pdf: '📄',
      doc: '📝',
      docx: '📝',
      xlsx: '📊',
      xls: '📊',
      pptx: '📽️',
      ppt: '📽️',
      txt: '📃',
      jpg: '🖼️',
      png: '🖼️'
    };
    return icons[fileType] || '📁';
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const filteredMaterials = materials.filter(m => {
    const matchesCategory = !filterCategory || m.category === filterCategory;
    const matchesSearch = !searchTerm || 
      m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.tags || []).some(t => t.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="materials-admin-page">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">NR-1 SOCIAL</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <BarChart3 className="h-4 w-4 inline mr-2" />
              Dashboard
            </Link>
            <Link to="/crm" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Users className="h-4 w-4 inline mr-2" />
              CRM / Pipeline
            </Link>
            <Link to="/automation" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Zap className="h-4 w-4 inline mr-2" />
              Automação
            </Link>
            <Link to="/admin/ownership" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Target className="h-4 w-4 inline mr-2" />
              Ownership
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              <FolderOpen className="h-4 w-4 inline mr-2" />
              Materiais / Kits
            </a>
            <Link to="/admin/contracts" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <FileText className="h-4 w-4 inline mr-2" />
              Contratos
            </Link>
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Home Pública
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
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-semibold text-slate-900">Biblioteca de Materiais</h2>
            <p className="text-slate-600">Gerencie os materiais dos kits de parceiros</p>
          </div>
          <Button onClick={() => setShowUploadModal(true)} data-testid="upload-material-btn">
            <Upload className="h-4 w-4 mr-2" />
            Novo Material
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <FolderOpen className="h-5 w-5 text-blue-500" />
              <span className="text-sm text-slate-600">Total</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">{stats?.total || 0}</p>
          </div>
          {categories.map(cat => (
            <div key={cat.value} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <span className={`w-3 h-3 rounded-full ${cat.color.split(' ')[0]}`}></span>
                <span className="text-sm text-slate-600">{cat.label}</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {stats?.by_category?.[cat.value] || 0}
              </p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Buscar por título ou tag..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="border border-slate-300 rounded-md px-3 py-2"
            >
              <option value="">Todas as categorias</option>
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Materials Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-semibold text-slate-600">Material</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-600">Categoria</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-600">Tags</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-600">Tamanho</th>
                <th className="text-center p-4 text-sm font-semibold text-slate-600">Downloads</th>
                <th className="text-center p-4 text-sm font-semibold text-slate-600">Status</th>
                <th className="text-center p-4 text-sm font-semibold text-slate-600">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredMaterials.map((material) => (
                <tr key={material.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{getFileIcon(material.file_type)}</span>
                      <div>
                        <p className="font-medium text-slate-900">{material.title}</p>
                        <p className="text-xs text-slate-500">{material.original_name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">{getCategoryBadge(material.category)}</td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {(material.tags || []).map((tag, idx) => (
                        <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4 text-sm text-slate-600">{formatFileSize(material.file_size)}</td>
                  <td className="p-4 text-center">
                    <span className="font-medium">{material.download_count || 0}</span>
                  </td>
                  <td className="p-4 text-center">
                    {material.is_active ? (
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">Ativo</span>
                    ) : (
                      <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs">Inativo</span>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-2">
                      <Button size="sm" variant="ghost" onClick={() => handleDownload(material)}>
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => openEditModal(material)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleDelete(material.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredMaterials.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <FolderOpen className="h-12 w-12 mx-auto mb-2 text-slate-400" />
              <p>Nenhum material encontrado</p>
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Novo Material</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <Label>Arquivo *</Label>
              <div 
                className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadForm.file ? (
                  <div className="flex items-center justify-center gap-2">
                    <Check className="h-5 w-5 text-green-500" />
                    <span>{uploadForm.file.name}</span>
                    <Button 
                      type="button" 
                      size="sm" 
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        setUploadForm({...uploadForm, file: null});
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <Upload className="h-8 w-8 mx-auto mb-2 text-slate-400" />
                    <p className="text-slate-600">Clique para selecionar ou arraste o arquivo</p>
                    <p className="text-xs text-slate-400 mt-1">PDF, DOC, DOCX, XLSX, PPT, TXT, JPG, PNG</p>
                  </>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.doc,.docx,.xlsx,.xls,.pptx,.ppt,.txt,.jpg,.png"
                onChange={(e) => setUploadForm({...uploadForm, file: e.target.files[0]})}
              />
            </div>

            <div>
              <Label htmlFor="title">Título</Label>
              <Input
                id="title"
                value={uploadForm.title}
                onChange={(e) => setUploadForm({...uploadForm, title: e.target.value})}
                placeholder="Nome do material (opcional)"
              />
            </div>

            <div>
              <Label htmlFor="description">Descrição</Label>
              <textarea
                id="description"
                value={uploadForm.description}
                onChange={(e) => setUploadForm({...uploadForm, description: e.target.value})}
                className="w-full border border-slate-300 rounded-md p-2"
                rows={2}
                placeholder="Descrição breve do material"
              />
            </div>

            <div>
              <Label htmlFor="category">Categoria *</Label>
              <select
                id="category"
                value={uploadForm.category}
                onChange={(e) => setUploadForm({...uploadForm, category: e.target.value})}
                className="w-full border border-slate-300 rounded-md p-2"
              >
                {categories.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="tags">Tags</Label>
              <Input
                id="tags"
                value={uploadForm.tags}
                onChange={(e) => setUploadForm({...uploadForm, tags: e.target.value})}
                placeholder="proposta, pitch, faq (separadas por vírgula)"
              />
            </div>

            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => setShowUploadModal(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1" data-testid="confirm-upload-btn">
                <Upload className="h-4 w-4 mr-2" />
                Enviar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Material</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Título</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => setEditForm({...editForm, title: e.target.value})}
              />
            </div>

            <div>
              <Label htmlFor="edit-description">Descrição</Label>
              <textarea
                id="edit-description"
                value={editForm.description}
                onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                className="w-full border border-slate-300 rounded-md p-2"
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="edit-category">Categoria</Label>
              <select
                id="edit-category"
                value={editForm.category}
                onChange={(e) => setEditForm({...editForm, category: e.target.value})}
                className="w-full border border-slate-300 rounded-md p-2"
              >
                {categories.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="edit-tags">Tags</Label>
              <Input
                id="edit-tags"
                value={editForm.tags}
                onChange={(e) => setEditForm({...editForm, tags: e.target.value})}
                placeholder="separadas por vírgula"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="edit-active"
                checked={editForm.is_active}
                onChange={(e) => setEditForm({...editForm, is_active: e.target.checked})}
                className="rounded"
              />
              <Label htmlFor="edit-active">Material ativo</Label>
            </div>

            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" className="flex-1">
                Salvar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default MaterialsAdmin;

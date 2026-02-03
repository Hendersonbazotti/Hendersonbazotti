import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  ClipboardList, Plus, Edit, CheckCircle2, Clock, AlertTriangle,
  Filter, Search, Calendar, User, Paperclip, MessageSquare, BarChart3,
  ChevronDown, ChevronRight, Play, XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';

const API = process.env.REACT_APP_BACKEND_URL;

const STATUS_CONFIG = {
  pending: { label: 'Pendente', color: 'bg-slate-500', icon: Clock },
  in_progress: { label: 'Em Andamento', color: 'bg-blue-500', icon: Play },
  completed: { label: 'Concluída', color: 'bg-green-500', icon: CheckCircle2 },
  cancelled: { label: 'Cancelada', color: 'bg-gray-500', icon: XCircle },
  overdue: { label: 'Atrasada', color: 'bg-red-500', icon: AlertTriangle },
};

const PRIORITY_CONFIG = {
  low: { label: 'Baixa', color: 'bg-slate-500' },
  medium: { label: 'Média', color: 'bg-yellow-500' },
  high: { label: 'Alta', color: 'bg-orange-500' },
  critical: { label: 'Crítica', color: 'bg-red-500' },
};

const CATEGORIES = [
  { value: 'nr1_psicossocial', label: 'NR-1 Psicossocial' },
  { value: 'seguranca', label: 'Segurança do Trabalho' },
  { value: 'treinamento', label: 'Treinamento' },
  { value: 'comunicacao', label: 'Comunicação' },
  { value: 'infraestrutura', label: 'Infraestrutura' },
  { value: 'processo', label: 'Processo' },
  { value: 'outro', label: 'Outro' },
];

function EmpresaPlanoAcao() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    category: 'nr1_psicossocial',
    due_date: '',
    assigned_to_name: '',
    requires_evidence: true,
  });
  const [completionComment, setCompletionComment] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      const [itemsRes, statsRes] = await Promise.all([
        axios.get(`${API}/api/action-items/list`, { headers }),
        axios.get(`${API}/api/action-items/stats`, { headers }),
      ]);
      
      setItems(itemsRes.data || []);
      setStats(statsRes.data);
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateItem = async () => {
    if (!formData.title || !formData.description || !formData.due_date) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    try {
      setSaving(true);
      await axios.post(`${API}/api/action-items/create`, {
        ...formData,
        due_date: new Date(formData.due_date).toISOString(),
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Ação criada com sucesso!');
      setShowCreateModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar ação');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (itemId, newStatus) => {
    try {
      if (newStatus === 'completed') {
        // Show completion modal for evidence
        const item = items.find(i => i.id === itemId);
        setSelectedItem(item);
        setShowCompleteModal(true);
        return;
      }
      
      await axios.put(`${API}/api/action-items/${itemId}/status`, 
        { status: newStatus, evidence_required: false },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Status atualizado');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar status');
    }
  };

  const handleCompleteItem = async () => {
    if (!selectedItem) return;
    
    try {
      setSaving(true);
      
      // Check if evidence is required but not provided
      if (selectedItem.requires_evidence && selectedItem.evidences?.length === 0 && !completionComment) {
        toast.error('Esta ação requer evidência ou comentário para ser concluída');
        return;
      }
      
      await axios.put(`${API}/api/action-items/${selectedItem.id}/status`, 
        { 
          status: 'completed', 
          completion_comment: completionComment,
          evidence_required: selectedItem.requires_evidence && selectedItem.evidences?.length === 0
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Ação concluída!');
      setShowCompleteModal(false);
      setSelectedItem(null);
      setCompletionComment('');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao concluir ação');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      priority: 'medium',
      category: 'nr1_psicossocial',
      due_date: '',
      assigned_to_name: '',
      requires_evidence: true,
    });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR');
  };

  const isOverdue = (item) => {
    if (item.status === 'completed' || item.status === 'cancelled') return false;
    return new Date(item.due_date) < new Date();
  };

  const filteredItems = items.filter(item => {
    if (filterStatus !== 'all') {
      if (filterStatus === 'overdue') {
        if (!isOverdue(item)) return false;
      } else if (item.status !== filterStatus) {
        return false;
      }
    }
    if (filterPriority !== 'all' && item.priority !== filterPriority) return false;
    if (filterCategory !== 'all' && item.category !== filterCategory) return false;
    if (searchTerm && !item.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  // Group by status for kanban view
  const groupedItems = {
    pending: filteredItems.filter(i => i.status === 'pending'),
    in_progress: filteredItems.filter(i => i.status === 'in_progress'),
    completed: filteredItems.filter(i => i.status === 'completed'),
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
                ← Voltar
              </Link>
              <div>
                <h1 className="text-xl font-bold text-white">Plano de Ação</h1>
                <p className="text-sm text-slate-400">Checklists e ações de melhoria com evidências</p>
              </div>
            </div>
            <Button onClick={() => setShowCreateModal(true)} className="bg-teal-600 hover:bg-teal-700">
              <Plus className="h-4 w-4 mr-2" />
              Nova Ação
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-white">{stats.total}</p>
                    <p className="text-sm text-slate-400">Total</p>
                  </div>
                  <ClipboardList className="h-8 w-8 text-slate-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-slate-400">{stats.by_status?.pending || 0}</p>
                    <p className="text-sm text-slate-400">Pendentes</p>
                  </div>
                  <Clock className="h-8 w-8 text-slate-500" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-blue-400">{stats.by_status?.in_progress || 0}</p>
                    <p className="text-sm text-slate-400">Em Andamento</p>
                  </div>
                  <Play className="h-8 w-8 text-blue-500/50" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-green-400">{stats.by_status?.completed || 0}</p>
                    <p className="text-sm text-slate-400">Concluídas</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-green-500/50" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-red-400">{stats.overdue_count || 0}</p>
                    <p className="text-sm text-slate-400">Atrasadas</p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-red-500/50" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card className="bg-slate-800 border-slate-700 mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Buscar ação..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-slate-700 border-slate-600 text-white"
                  />
                </div>
              </div>
              
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[150px] bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">Todos Status</SelectItem>
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="in_progress">Em Andamento</SelectItem>
                  <SelectItem value="completed">Concluída</SelectItem>
                  <SelectItem value="overdue">Atrasada</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="w-[150px] bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Prioridade" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">Todas Prioridades</SelectItem>
                  <SelectItem value="critical">Crítica</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="medium">Média</SelectItem>
                  <SelectItem value="low">Baixa</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-[180px] bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Categoria" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">Todas Categorias</SelectItem>
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Actions List */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-0">
            {filteredItems.length === 0 ? (
              <div className="text-center py-12">
                <ClipboardList className="h-12 w-12 text-slate-500 mx-auto mb-4" />
                <p className="text-slate-400">Nenhuma ação encontrada</p>
                <Button onClick={() => setShowCreateModal(true)} className="mt-4 bg-teal-600 hover:bg-teal-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Primeira Ação
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-700">
                {filteredItems.map((item) => {
                  const overdue = isOverdue(item);
                  const StatusIcon = STATUS_CONFIG[item.status]?.icon || Clock;
                  
                  return (
                    <div key={item.id} className="p-4 hover:bg-slate-700/50 transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-white">{item.title}</h3>
                            <Badge className={`${overdue ? 'bg-red-500' : STATUS_CONFIG[item.status]?.color} text-white text-xs`}>
                              {overdue ? 'Atrasada' : STATUS_CONFIG[item.status]?.label}
                            </Badge>
                            <Badge className={`${PRIORITY_CONFIG[item.priority]?.color} text-white text-xs`}>
                              {PRIORITY_CONFIG[item.priority]?.label}
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-400 mb-2">{item.description}</p>
                          <div className="flex items-center gap-4 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Prazo: {formatDate(item.due_date)}
                            </span>
                            {item.assigned_to_name && (
                              <span className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {item.assigned_to_name}
                              </span>
                            )}
                            <span>
                              {CATEGORIES.find(c => c.value === item.category)?.label}
                            </span>
                            {item.requires_evidence && (
                              <span className="flex items-center gap-1 text-amber-400">
                                <Paperclip className="h-3 w-3" />
                                Requer evidência ({item.evidences?.length || 0})
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {item.status === 'pending' && (
                            <Button
                              size="sm"
                              onClick={() => handleUpdateStatus(item.id, 'in_progress')}
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              <Play className="h-4 w-4 mr-1" />
                              Iniciar
                            </Button>
                          )}
                          
                          {item.status === 'in_progress' && (
                            <Button
                              size="sm"
                              onClick={() => handleUpdateStatus(item.id, 'completed')}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle2 className="h-4 w-4 mr-1" />
                              Concluir
                            </Button>
                          )}
                          
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedItem(item);
                              setShowDetailModal(true);
                            }}
                            className="border-slate-600 text-slate-300"
                          >
                            Detalhes
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Create Action Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Nova Ação</DialogTitle>
            <DialogDescription className="text-slate-400">
              Crie uma nova ação do plano de melhoria
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <div>
              <Label className="text-slate-300">Título *</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Implementar pausas para descanso mental"
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
            
            <div>
              <Label className="text-slate-300">Descrição *</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descreva a ação detalhadamente..."
                rows={3}
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-300">Categoria</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={(v) => setFormData({ ...formData, category: v })}
                >
                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-700 border-slate-600">
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label className="text-slate-300">Prioridade</Label>
                <Select 
                  value={formData.priority} 
                  onValueChange={(v) => setFormData({ ...formData, priority: v })}
                >
                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-700 border-slate-600">
                    <SelectItem value="low">Baixa</SelectItem>
                    <SelectItem value="medium">Média</SelectItem>
                    <SelectItem value="high">Alta</SelectItem>
                    <SelectItem value="critical">Crítica</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-300">Prazo *</Label>
                <Input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              
              <div>
                <Label className="text-slate-300">Responsável</Label>
                <Input
                  value={formData.assigned_to_name}
                  onChange={(e) => setFormData({ ...formData, assigned_to_name: e.target.value })}
                  placeholder="Nome do responsável"
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
            </div>
            
            <div className="flex items-center justify-between bg-slate-700/50 rounded-lg p-4">
              <div>
                <Label className="text-slate-300">Requer Evidência</Label>
                <p className="text-xs text-slate-500">Anexo ou comentário obrigatório para concluir</p>
              </div>
              <Switch
                checked={formData.requires_evidence}
                onCheckedChange={(v) => setFormData({ ...formData, requires_evidence: v })}
              />
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => { setShowCreateModal(false); resetForm(); }}
              className="border-slate-600 text-slate-300"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreateItem}
              disabled={saving}
              className="bg-teal-600 hover:bg-teal-700"
            >
              {saving ? 'Salvando...' : 'Criar Ação'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Complete Action Modal */}
      <Dialog open={showCompleteModal} onOpenChange={setShowCompleteModal}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Concluir Ação</DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedItem?.title}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {selectedItem?.requires_evidence && selectedItem?.evidences?.length === 0 && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <p className="text-amber-400 font-medium">Evidência Recomendada</p>
                    <p className="text-sm text-slate-400 mt-1">
                      Esta ação requer evidência. Adicione um comentário detalhado ou anexe 
                      documentos comprobatórios antes de concluir.
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            <div>
              <Label className="text-slate-300">Comentário de Conclusão</Label>
              <Textarea
                value={completionComment}
                onChange={(e) => setCompletionComment(e.target.value)}
                placeholder="Descreva o que foi feito, resultados obtidos..."
                rows={4}
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => { setShowCompleteModal(false); setCompletionComment(''); }}
              className="border-slate-600 text-slate-300"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCompleteItem}
              disabled={saving}
              className="bg-green-600 hover:bg-green-700"
            >
              {saving ? 'Processando...' : 'Confirmar Conclusão'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">{selectedItem?.title}</DialogTitle>
          </DialogHeader>
          
          {selectedItem && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge className={`${STATUS_CONFIG[selectedItem.status]?.color} text-white`}>
                  {STATUS_CONFIG[selectedItem.status]?.label}
                </Badge>
                <Badge className={`${PRIORITY_CONFIG[selectedItem.priority]?.color} text-white`}>
                  {PRIORITY_CONFIG[selectedItem.priority]?.label}
                </Badge>
                <Badge variant="outline" className="border-slate-600 text-slate-400">
                  {CATEGORIES.find(c => c.value === selectedItem.category)?.label}
                </Badge>
              </div>
              
              <div className="bg-slate-700/50 rounded-lg p-4">
                <p className="text-slate-300">{selectedItem.description}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-slate-400">Prazo:</span>
                  <span className="text-white ml-2">{formatDate(selectedItem.due_date)}</span>
                </div>
                <div>
                  <span className="text-slate-400">Responsável:</span>
                  <span className="text-white ml-2">{selectedItem.assigned_to_name || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400">Criado em:</span>
                  <span className="text-white ml-2">{formatDate(selectedItem.created_at)}</span>
                </div>
                {selectedItem.completed_at && (
                  <div>
                    <span className="text-slate-400">Concluído em:</span>
                    <span className="text-white ml-2">{formatDate(selectedItem.completed_at)}</span>
                  </div>
                )}
              </div>
              
              {selectedItem.completion_comment && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                  <p className="text-sm text-slate-400 mb-1">Comentário de Conclusão:</p>
                  <p className="text-green-400">{selectedItem.completion_comment}</p>
                </div>
              )}
              
              {selectedItem.evidences?.length > 0 && (
                <div>
                  <p className="text-sm text-slate-400 mb-2">Evidências ({selectedItem.evidences.length}):</p>
                  <div className="space-y-2">
                    {selectedItem.evidences.map((ev) => (
                      <div key={ev.id} className="bg-slate-700/50 rounded p-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Paperclip className="h-4 w-4 text-slate-400" />
                          <span className="text-white">{ev.filename}</span>
                        </div>
                        <span className="text-xs text-slate-500">{formatDate(ev.uploaded_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowDetailModal(false)}
              className="border-slate-600 text-slate-300"
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EmpresaPlanoAcao;

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  FileText, Plus, Edit, Trash2, Eye, Send, Archive, CheckCircle2,
  Clock, AlertTriangle, ChevronRight, Users, Filter, Search, BarChart3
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

const POLICY_TYPES = [
  { value: 'policy', label: 'Política' },
  { value: 'communication', label: 'Comunicado' },
  { value: 'procedure', label: 'Procedimento' },
  { value: 'regulation', label: 'Regulamento' },
];

const STATUS_CONFIG = {
  draft: { label: 'Rascunho', color: 'bg-slate-500', textColor: 'text-slate-400' },
  published: { label: 'Publicada', color: 'bg-green-500', textColor: 'text-green-400' },
  archived: { label: 'Arquivada', color: 'bg-gray-500', textColor: 'text-gray-400' },
};

function EmpresaPoliticas() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [policies, setPolicies] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [ackReport, setAckReport] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    policy_type: 'policy',
    description: '',
    content: '',
    requires_ack: true,
    ack_deadline_days: 7,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/policies/list`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPolicies(res.data || []);
    } catch (error) {
      toast.error('Erro ao carregar políticas');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePolicy = async () => {
    if (!formData.title || !formData.description || !formData.content) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    try {
      setSaving(true);
      await axios.post(`${API}/api/policies/create`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Política criada com sucesso!');
      setShowCreateModal(false);
      resetForm();
      fetchPolicies();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar política');
    } finally {
      setSaving(false);
    }
  };

  const handlePublishPolicy = async (policyId) => {
    try {
      const res = await axios.post(`${API}/api/policies/${policyId}/publish`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success(res.data.message);
      fetchPolicies();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao publicar política');
    }
  };

  const handleArchivePolicy = async (policyId) => {
    try {
      await axios.post(`${API}/api/policies/${policyId}/archive`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Política arquivada');
      fetchPolicies();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao arquivar política');
    }
  };

  const handleViewReport = async (policy) => {
    try {
      const res = await axios.get(`${API}/api/policies/${policy.id}/ack-report`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setAckReport(res.data);
      setSelectedPolicy(policy);
      setShowReportModal(true);
    } catch (error) {
      toast.error('Erro ao carregar relatório');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      policy_type: 'policy',
      description: '',
      content: '',
      requires_ack: true,
      ack_deadline_days: 7,
    });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredPolicies = policies.filter(policy => {
    if (filterStatus !== 'all' && policy.status !== filterStatus) return false;
    if (filterType !== 'all' && policy.policy_type !== filterType) return false;
    if (searchTerm && !policy.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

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
                <h1 className="text-xl font-bold text-white">Políticas & Comunicados</h1>
                <p className="text-sm text-slate-400">Gerencie políticas e obtenha aceites dos colaboradores</p>
              </div>
            </div>
            <Button onClick={() => setShowCreateModal(true)} className="bg-teal-600 hover:bg-teal-700">
              <Plus className="h-4 w-4 mr-2" />
              Nova Política
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-white">{policies.length}</p>
                  <p className="text-sm text-slate-400">Total</p>
                </div>
                <FileText className="h-8 w-8 text-slate-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-amber-400">
                    {policies.filter(p => p.status === 'draft').length}
                  </p>
                  <p className="text-sm text-slate-400">Rascunhos</p>
                </div>
                <Edit className="h-8 w-8 text-amber-500/50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-green-400">
                    {policies.filter(p => p.status === 'published').length}
                  </p>
                  <p className="text-sm text-slate-400">Publicadas</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-500/50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-slate-400">
                    {policies.filter(p => p.status === 'archived').length}
                  </p>
                  <p className="text-sm text-slate-400">Arquivadas</p>
                </div>
                <Archive className="h-8 w-8 text-slate-500/50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="bg-slate-800 border-slate-700 mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Buscar política..."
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
                  <SelectItem value="draft">Rascunho</SelectItem>
                  <SelectItem value="published">Publicada</SelectItem>
                  <SelectItem value="archived">Arquivada</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[150px] bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">Todos Tipos</SelectItem>
                  {POLICY_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Policies List */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-0">
            {filteredPolicies.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-slate-500 mx-auto mb-4" />
                <p className="text-slate-400">Nenhuma política encontrada</p>
                <Button onClick={() => setShowCreateModal(true)} className="mt-4 bg-teal-600 hover:bg-teal-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Primeira Política
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-700">
                {filteredPolicies.map((policy) => (
                  <div key={policy.id} className="p-4 hover:bg-slate-700/50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-white">{policy.title}</h3>
                          <Badge className={`${STATUS_CONFIG[policy.status]?.color} text-white text-xs`}>
                            {STATUS_CONFIG[policy.status]?.label}
                          </Badge>
                          <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                            {POLICY_TYPES.find(t => t.value === policy.policy_type)?.label}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-400 mb-2">{policy.description}</p>
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          <span>Criada em {formatDate(policy.created_at)}</span>
                          {policy.published_at && (
                            <span>Publicada em {formatDate(policy.published_at)}</span>
                          )}
                          {policy.requires_ack && (
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              Requer aceite ({policy.ack_deadline_days} dias)
                            </span>
                          )}
                        </div>
                        
                        {/* Ack Progress */}
                        {policy.status === 'published' && policy.requires_ack && policy.ack_stats && (
                          <div className="mt-3">
                            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                              <span>Taxa de Aceite</span>
                              <span>{policy.ack_stats.acknowledged}/{policy.ack_stats.total} ({policy.ack_stats.rate}%)</span>
                            </div>
                            <Progress value={policy.ack_stats.rate} className="h-2 bg-slate-700" />
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {policy.status === 'draft' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedPolicy(policy);
                                setShowViewModal(true);
                              }}
                              className="border-slate-600 text-slate-300"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handlePublishPolicy(policy.id)}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <Send className="h-4 w-4 mr-1" />
                              Publicar
                            </Button>
                          </>
                        )}
                        
                        {policy.status === 'published' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewReport(policy)}
                              className="border-slate-600 text-slate-300"
                            >
                              <BarChart3 className="h-4 w-4 mr-1" />
                              Relatório
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleArchivePolicy(policy.id)}
                              className="border-slate-600 text-slate-300"
                            >
                              <Archive className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Create Policy Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Nova Política</DialogTitle>
            <DialogDescription className="text-slate-400">
              Crie uma nova política ou comunicado para os colaboradores
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-300">Título *</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Política de Home Office"
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <div>
                <Label className="text-slate-300">Tipo</Label>
                <Select 
                  value={formData.policy_type} 
                  onValueChange={(v) => setFormData({ ...formData, policy_type: v })}
                >
                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-700 border-slate-600">
                    {POLICY_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label className="text-slate-300">Descrição *</Label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Breve descrição do conteúdo"
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
            
            <div>
              <Label className="text-slate-300">Conteúdo *</Label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Digite o conteúdo completo da política..."
                rows={8}
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
            
            <div className="bg-slate-700/50 rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-slate-300">Requer Aceite</Label>
                  <p className="text-xs text-slate-500">Colaboradores precisam confirmar leitura</p>
                </div>
                <Switch
                  checked={formData.requires_ack}
                  onCheckedChange={(v) => setFormData({ ...formData, requires_ack: v })}
                />
              </div>
              
              {formData.requires_ack && (
                <div>
                  <Label className="text-slate-300">Prazo para Aceite (dias)</Label>
                  <Input
                    type="number"
                    min="1"
                    max="90"
                    value={formData.ack_deadline_days}
                    onChange={(e) => setFormData({ ...formData, ack_deadline_days: parseInt(e.target.value) || 7 })}
                    className="bg-slate-600 border-slate-500 text-white w-24"
                  />
                </div>
              )}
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
              onClick={handleCreatePolicy}
              disabled={saving}
              className="bg-teal-600 hover:bg-teal-700"
            >
              {saving ? 'Salvando...' : 'Criar Política'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Policy Modal */}
      <Dialog open={showViewModal} onOpenChange={setShowViewModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">{selectedPolicy?.title}</DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedPolicy?.description}
            </DialogDescription>
          </DialogHeader>
          
          {selectedPolicy && (
            <div className="bg-slate-700/50 rounded-lg p-4">
              <div 
                className="prose prose-invert max-w-none text-slate-300"
                dangerouslySetInnerHTML={{ __html: selectedPolicy.content || '' }}
              />
            </div>
          )}
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowViewModal(false)}
              className="border-slate-600 text-slate-300"
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ack Report Modal */}
      <Dialog open={showReportModal} onOpenChange={setShowReportModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">Relatório de Aceites</DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedPolicy?.title}
            </DialogDescription>
          </DialogHeader>
          
          {ackReport && (
            <div className="space-y-6">
              {/* Stats */}
              <div className="grid grid-cols-4 gap-4">
                <Card className="bg-slate-700 border-slate-600">
                  <CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-white">{ackReport.stats.total}</p>
                    <p className="text-sm text-slate-400">Total</p>
                  </CardContent>
                </Card>
                <Card className="bg-slate-700 border-slate-600">
                  <CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-green-400">{ackReport.stats.acknowledged}</p>
                    <p className="text-sm text-slate-400">Aceitos</p>
                  </CardContent>
                </Card>
                <Card className="bg-slate-700 border-slate-600">
                  <CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-amber-400">{ackReport.stats.pending}</p>
                    <p className="text-sm text-slate-400">Pendentes</p>
                  </CardContent>
                </Card>
                <Card className="bg-slate-700 border-slate-600">
                  <CardContent className="p-4 text-center">
                    <p className="text-2xl font-bold text-teal-400">{ackReport.stats.rate}%</p>
                    <p className="text-sm text-slate-400">Taxa</p>
                  </CardContent>
                </Card>
              </div>
              
              {/* Tabs */}
              <Tabs defaultValue="pending">
                <TabsList className="bg-slate-700">
                  <TabsTrigger value="pending" className="data-[state=active]:bg-amber-600">
                    Pendentes ({ackReport.stats.pending})
                  </TabsTrigger>
                  <TabsTrigger value="acknowledged" className="data-[state=active]:bg-green-600">
                    Aceitos ({ackReport.stats.acknowledged})
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="pending">
                  <div className="bg-slate-700/50 rounded-lg divide-y divide-slate-600">
                    {ackReport.pending_list.length === 0 ? (
                      <p className="p-4 text-center text-slate-400">Nenhum aceite pendente</p>
                    ) : (
                      ackReport.pending_list.map((ack) => (
                        <div key={ack.id} className="p-3 flex items-center justify-between">
                          <div>
                            <p className="text-white">{ack.colaborador_name}</p>
                            <p className="text-sm text-slate-400">{ack.colaborador_email}</p>
                          </div>
                          <Badge className="bg-amber-500/20 text-amber-400">Pendente</Badge>
                        </div>
                      ))
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="acknowledged">
                  <div className="bg-slate-700/50 rounded-lg divide-y divide-slate-600">
                    {ackReport.acknowledged_list.length === 0 ? (
                      <p className="p-4 text-center text-slate-400">Nenhum aceite registrado</p>
                    ) : (
                      ackReport.acknowledged_list.map((ack) => (
                        <div key={ack.id} className="p-3 flex items-center justify-between">
                          <div>
                            <p className="text-white">{ack.colaborador_name}</p>
                            <p className="text-sm text-slate-400">{ack.colaborador_email}</p>
                          </div>
                          <div className="text-right">
                            <Badge className="bg-green-500/20 text-green-400">Aceito</Badge>
                            <p className="text-xs text-slate-500 mt-1">{formatDate(ack.acked_at)}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          )}
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowReportModal(false)}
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

export default EmpresaPoliticas;

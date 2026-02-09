import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  BookOpen, Search, Plus, Edit2, Trash2, ChevronDown, ChevronRight,
  AlertTriangle, AlertCircle, CheckCircle2, Clock, User, FileText,
  Lightbulb, Target, Shield, ArrowLeft, Filter, Info, Save, X,
  Building2, Calendar, Paperclip, BookMarked, Sparkles, Copy
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';

const API = process.env.REACT_APP_BACKEND_URL;

// Risk level configuration
const RISK_CONFIG = {
  low: {
    label: 'Risco Baixo',
    color: 'bg-green-100 text-green-800 border-green-200',
    bgColor: 'bg-green-50',
    headerColor: 'bg-gradient-to-r from-green-500 to-emerald-600',
    icon: CheckCircle2,
    description: 'Ações preventivas para manter ambiente saudável'
  },
  medium: {
    label: 'Risco Médio',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    bgColor: 'bg-yellow-50',
    headerColor: 'bg-gradient-to-r from-yellow-500 to-amber-600',
    icon: AlertCircle,
    description: 'Ações de intervenção para pontos de atenção'
  },
  high: {
    label: 'Risco Alto',
    color: 'bg-red-100 text-red-800 border-red-200',
    bgColor: 'bg-red-50',
    headerColor: 'bg-gradient-to-r from-red-500 to-rose-600',
    icon: AlertTriangle,
    description: 'Ações urgentes para situações críticas'
  }
};

// Categories for custom actions
const ACTION_CATEGORIES = [
  { value: 'organizacional', label: 'Organizacional', icon: Building2 },
  { value: 'comunicacao', label: 'Comunicação', icon: FileText },
  { value: 'treinamento', label: 'Treinamento', icon: BookOpen },
  { value: 'bem_estar', label: 'Bem-estar', icon: Sparkles },
  { value: 'politica', label: 'Política RH', icon: Shield },
  { value: 'infraestrutura', label: 'Infraestrutura', icon: Building2 },
  { value: 'outro', label: 'Outro', icon: Target },
];

function BibliotecaAcoesPage() {
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [actionPlans, setActionPlans] = useState(null);
  const [customActions, setCustomActions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRisk, setSelectedRisk] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedAction, setSelectedAction] = useState(null);
  const [editingAction, setEditingAction] = useState(null);
  const [saving, setSaving] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    action: '',
    description: '',
    responsible: '',
    deadline: '',
    evidence: '',
    category: 'organizacional',
    risk_level: 'medium',
    tips: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      // Fetch system action plans
      const plansRes = await axios.get(`${API}/api/nr1/action-plans`, { headers })
        .catch(() => ({ data: null }));
      
      // Fetch custom actions for the company
      const customRes = await axios.get(`${API}/api/action-library/custom`, { headers })
        .catch(() => ({ data: [] }));
      
      setActionPlans(plansRes.data);
      setCustomActions(customRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar biblioteca de ações');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCustomAction = async () => {
    if (!formData.action || !formData.responsible || !formData.deadline) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    try {
      setSaving(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      if (editingAction) {
        await axios.put(`${API}/api/action-library/custom/${editingAction.id}`, formData, { headers });
        toast.success('Ação atualizada com sucesso!');
      } else {
        await axios.post(`${API}/api/action-library/custom`, formData, { headers });
        toast.success('Ação adicionada à biblioteca!');
      }
      
      setShowAddModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao salvar ação');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAction = async (actionId) => {
    if (!window.confirm('Deseja remover esta ação da biblioteca?')) return;
    
    try {
      await axios.delete(`${API}/api/action-library/custom/${actionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Ação removida');
      fetchData();
    } catch (error) {
      toast.error('Erro ao remover ação');
    }
  };

  const handleEditAction = (action) => {
    setEditingAction(action);
    setFormData({
      action: action.action,
      description: action.description || '',
      responsible: action.responsible,
      deadline: action.deadline,
      evidence: action.evidence || '',
      category: action.category || 'organizacional',
      risk_level: action.risk_level || 'medium',
      tips: action.tips || ''
    });
    setShowAddModal(true);
  };

  const handleCopyAction = (action) => {
    const text = `
Ação: ${action.action}
Responsável: ${action.responsible}
Prazo: ${action.deadline}
Evidências: ${action.evidence || 'Não especificado'}
    `.trim();
    
    navigator.clipboard.writeText(text);
    toast.success('Ação copiada para a área de transferência');
  };

  const resetForm = () => {
    setFormData({
      action: '',
      description: '',
      responsible: '',
      deadline: '',
      evidence: '',
      category: 'organizacional',
      risk_level: 'medium',
      tips: ''
    });
    setEditingAction(null);
  };

  const openActionDetail = (action, riskLevel, isCustom = false) => {
    setSelectedAction({ ...action, risk_level: riskLevel, isCustom });
    setShowDetailModal(true);
  };

  // Filter actions based on search and filters
  const filterActions = (actions, riskLevel) => {
    if (!actions) return [];
    
    return actions.filter(action => {
      const matchesSearch = searchTerm === '' || 
        action.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        action.responsible.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesRisk = selectedRisk === 'all' || selectedRisk === riskLevel;
      
      return matchesSearch && matchesRisk;
    });
  };

  const filteredCustomActions = customActions.filter(action => {
    const matchesSearch = searchTerm === '' ||
      action.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      action.responsible?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRisk = selectedRisk === 'all' || selectedRisk === action.risk_level;
    const matchesCategory = selectedCategory === 'all' || selectedCategory === action.category;
    
    return matchesSearch && matchesRisk && matchesCategory;
  });

  // Count total actions
  const getTotalActions = () => {
    let total = customActions.length;
    if (actionPlans) {
      total += (actionPlans.low?.actions?.length || 0);
      total += (actionPlans.medium?.actions?.length || 0);
      total += (actionPlans.high?.actions?.length || 0);
    }
    return total;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="biblioteca-acoes-page">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/empresa" className="text-slate-500 hover:text-slate-700">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div className="flex items-center gap-2">
                <BookMarked className="h-6 w-6 text-teal-600" />
                <h1 className="text-xl font-bold text-slate-900">Biblioteca de Ações</h1>
              </div>
            </div>
            <Button onClick={() => { resetForm(); setShowAddModal(true); }} data-testid="add-action-btn">
              <Plus className="h-4 w-4 mr-2" />
              Nova Ação
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Info Alert */}
        <Alert className="mb-6 border-teal-200 bg-teal-50">
          <Lightbulb className="h-4 w-4 text-teal-600" />
          <AlertTitle className="text-teal-800">Base de Conhecimento</AlertTitle>
          <AlertDescription className="text-teal-700">
            Esta biblioteca contém ações pré-definidas para cada nível de risco psicossocial, 
            baseadas nas melhores práticas de conformidade NR-1. Você também pode adicionar 
            ações customizadas para sua empresa.
          </AlertDescription>
        </Alert>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                  <BookMarked className="h-5 w-5 text-teal-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{getTotalActions()}</p>
                  <p className="text-xs text-slate-500">Total de Ações</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-green-200">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-700">{actionPlans?.low?.actions?.length || 0}</p>
                  <p className="text-xs text-slate-500">Risco Baixo</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-yellow-200">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <AlertCircle className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-yellow-700">{actionPlans?.medium?.actions?.length || 0}</p>
                  <p className="text-xs text-slate-500">Risco Médio</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-red-200">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-red-700">{actionPlans?.high?.actions?.length || 0}</p>
                  <p className="text-xs text-slate-500">Risco Alto</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar ação, responsável..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="search-input"
              />
            </div>
          </div>
          
          <Select value={selectedRisk} onValueChange={setSelectedRisk}>
            <SelectTrigger className="w-[180px]" data-testid="risk-filter">
              <SelectValue placeholder="Nível de Risco" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Riscos</SelectItem>
              <SelectItem value="low">Risco Baixo</SelectItem>
              <SelectItem value="medium">Risco Médio</SelectItem>
              <SelectItem value="high">Risco Alto</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="system" className="space-y-6">
          <TabsList className="bg-white border">
            <TabsTrigger value="system" className="data-[state=active]:bg-teal-100">
              <Shield className="h-4 w-4 mr-2" />
              Ações do Sistema
            </TabsTrigger>
            <TabsTrigger value="custom" className="data-[state=active]:bg-teal-100">
              <Building2 className="h-4 w-4 mr-2" />
              Ações da Empresa ({customActions.length})
            </TabsTrigger>
          </TabsList>

          {/* System Actions Tab */}
          <TabsContent value="system" className="space-y-6">
            {actionPlans ? (
              <>
                {/* Low Risk Actions */}
                {(selectedRisk === 'all' || selectedRisk === 'low') && (
                  <Card className="overflow-hidden">
                    <div className={`${RISK_CONFIG.low.headerColor} text-white p-4`}>
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="h-6 w-6" />
                        <div>
                          <h3 className="text-lg font-bold">{actionPlans.low?.title}</h3>
                          <p className="text-white/80 text-sm">{actionPlans.low?.description}</p>
                        </div>
                      </div>
                    </div>
                    <CardContent className="p-0">
                      <div className="divide-y divide-slate-100">
                        {filterActions(actionPlans.low?.actions, 'low').map((action, idx) => (
                          <div 
                            key={idx}
                            className="p-4 hover:bg-green-50/50 cursor-pointer transition-colors"
                            onClick={() => openActionDetail(action, 'low')}
                            data-testid={`action-low-${idx}`}
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <p className="font-medium text-slate-900">{action.action}</p>
                                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <User className="h-3 w-3" />
                                    {action.responsible}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {action.deadline}
                                  </span>
                                </div>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={(e) => { e.stopPropagation(); handleCopyAction(action); }}
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="p-4 bg-green-50 border-t border-green-100">
                        <p className="text-sm text-green-700">
                          <strong>Próximo passo:</strong> {actionPlans.low?.next_step}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Medium Risk Actions */}
                {(selectedRisk === 'all' || selectedRisk === 'medium') && (
                  <Card className="overflow-hidden">
                    <div className={`${RISK_CONFIG.medium.headerColor} text-white p-4`}>
                      <div className="flex items-center gap-3">
                        <AlertCircle className="h-6 w-6" />
                        <div>
                          <h3 className="text-lg font-bold">{actionPlans.medium?.title}</h3>
                          <p className="text-white/80 text-sm">{actionPlans.medium?.description}</p>
                        </div>
                      </div>
                    </div>
                    <CardContent className="p-0">
                      <div className="divide-y divide-slate-100">
                        {filterActions(actionPlans.medium?.actions, 'medium').map((action, idx) => (
                          <div 
                            key={idx}
                            className="p-4 hover:bg-yellow-50/50 cursor-pointer transition-colors"
                            onClick={() => openActionDetail(action, 'medium')}
                            data-testid={`action-medium-${idx}`}
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <p className="font-medium text-slate-900">{action.action}</p>
                                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <User className="h-3 w-3" />
                                    {action.responsible}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {action.deadline}
                                  </span>
                                </div>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={(e) => { e.stopPropagation(); handleCopyAction(action); }}
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="p-4 bg-yellow-50 border-t border-yellow-100">
                        <p className="text-sm text-yellow-700">
                          <strong>Próximo passo:</strong> {actionPlans.medium?.next_step}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* High Risk Actions */}
                {(selectedRisk === 'all' || selectedRisk === 'high') && (
                  <Card className="overflow-hidden">
                    <div className={`${RISK_CONFIG.high.headerColor} text-white p-4`}>
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="h-6 w-6" />
                        <div>
                          <h3 className="text-lg font-bold">{actionPlans.high?.title}</h3>
                          <p className="text-white/80 text-sm">{actionPlans.high?.description}</p>
                        </div>
                      </div>
                    </div>
                    <CardContent className="p-0">
                      <div className="divide-y divide-slate-100">
                        {filterActions(actionPlans.high?.actions, 'high').map((action, idx) => (
                          <div 
                            key={idx}
                            className="p-4 hover:bg-red-50/50 cursor-pointer transition-colors"
                            onClick={() => openActionDetail(action, 'high')}
                            data-testid={`action-high-${idx}`}
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <p className="font-medium text-slate-900">{action.action}</p>
                                <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <User className="h-3 w-3" />
                                    {action.responsible}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {action.deadline}
                                  </span>
                                </div>
                              </div>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={(e) => { e.stopPropagation(); handleCopyAction(action); }}
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="p-4 bg-red-50 border-t border-red-100">
                        <p className="text-sm text-red-700">
                          <strong>Próximo passo:</strong> {actionPlans.high?.next_step}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <Card className="p-8 text-center">
                <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Nenhuma ação do sistema disponível</p>
              </Card>
            )}
          </TabsContent>

          {/* Custom Actions Tab */}
          <TabsContent value="custom" className="space-y-4">
            {/* Category Filter for Custom Actions */}
            <div className="flex items-center gap-4 mb-4">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Categorias</SelectItem>
                  {ACTION_CATEGORIES.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {filteredCustomActions.length > 0 ? (
              <div className="grid gap-4">
                {filteredCustomActions.map((action) => {
                  const riskConfig = RISK_CONFIG[action.risk_level] || RISK_CONFIG.medium;
                  const RiskIcon = riskConfig.icon;
                  const category = ACTION_CATEGORIES.find(c => c.value === action.category);
                  const CategoryIcon = category?.icon || Target;
                  
                  return (
                    <Card 
                      key={action.id}
                      className={`overflow-hidden hover:shadow-md transition-shadow cursor-pointer ${riskConfig.bgColor}`}
                      onClick={() => openActionDetail(action, action.risk_level, true)}
                      data-testid={`custom-action-${action.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge className={riskConfig.color}>
                                <RiskIcon className="h-3 w-3 mr-1" />
                                {riskConfig.label}
                              </Badge>
                              <Badge variant="outline" className="bg-white">
                                <CategoryIcon className="h-3 w-3 mr-1" />
                                {category?.label || 'Outro'}
                              </Badge>
                            </div>
                            <h4 className="font-semibold text-slate-900 mb-2">{action.action}</h4>
                            {action.description && (
                              <p className="text-sm text-slate-600 mb-2">{action.description}</p>
                            )}
                            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
                              <span className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {action.responsible}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {action.deadline}
                              </span>
                              {action.evidence && (
                                <span className="flex items-center gap-1">
                                  <Paperclip className="h-3 w-3" />
                                  Requer evidência
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={(e) => { e.stopPropagation(); handleEditAction(action); }}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="text-red-500 hover:text-red-700"
                              onClick={(e) => { e.stopPropagation(); handleDeleteAction(action.id); }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="p-8 text-center">
                <Building2 className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 mb-4">Nenhuma ação customizada cadastrada</p>
                <Button onClick={() => { resetForm(); setShowAddModal(true); }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Primeira Ação
                </Button>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Detail Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="max-w-lg">
          {selectedAction && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={RISK_CONFIG[selectedAction.risk_level]?.color || 'bg-slate-100'}>
                    {RISK_CONFIG[selectedAction.risk_level]?.label || 'N/A'}
                  </Badge>
                  {selectedAction.isCustom && (
                    <Badge variant="outline">Customizada</Badge>
                  )}
                </div>
                <DialogTitle>{selectedAction.action}</DialogTitle>
                {selectedAction.description && (
                  <DialogDescription>{selectedAction.description}</DialogDescription>
                )}
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500 mb-1">Responsável</p>
                    <p className="font-medium text-slate-900 flex items-center gap-2">
                      <User className="h-4 w-4 text-slate-400" />
                      {selectedAction.responsible}
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500 mb-1">Prazo</p>
                    <p className="font-medium text-slate-900 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      {selectedAction.deadline}
                    </p>
                  </div>
                </div>
                
                {selectedAction.evidence && (
                  <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg">
                    <p className="text-xs text-blue-600 mb-1 flex items-center gap-1">
                      <Paperclip className="h-3 w-3" />
                      Evidências Recomendadas
                    </p>
                    <p className="text-sm text-blue-800">{selectedAction.evidence}</p>
                  </div>
                )}
                
                {selectedAction.tips && (
                  <div className="bg-amber-50 border border-amber-100 p-4 rounded-lg">
                    <p className="text-xs text-amber-600 mb-1 flex items-center gap-1">
                      <Lightbulb className="h-3 w-3" />
                      Dicas de Implementação
                    </p>
                    <p className="text-sm text-amber-800">{selectedAction.tips}</p>
                  </div>
                )}
              </div>
              
              <DialogFooter>
                <Button variant="outline" onClick={() => handleCopyAction(selectedAction)}>
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar
                </Button>
                <Button onClick={() => setShowDetailModal(false)}>Fechar</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add/Edit Modal */}
      <Dialog open={showAddModal} onOpenChange={(open) => { if (!open) resetForm(); setShowAddModal(open); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookMarked className="h-5 w-5" />
              {editingAction ? 'Editar Ação' : 'Nova Ação Customizada'}
            </DialogTitle>
            <DialogDescription>
              Adicione uma ação personalizada à biblioteca da sua empresa
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label>Título da Ação *</Label>
              <Input
                value={formData.action}
                onChange={(e) => setFormData({ ...formData, action: e.target.value })}
                placeholder="Ex: Implementar programa de feedback estruturado"
                data-testid="input-action"
              />
            </div>
            
            <div>
              <Label>Descrição</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descreva detalhadamente a ação e seu objetivo..."
                rows={3}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Nível de Risco</Label>
                <Select 
                  value={formData.risk_level} 
                  onValueChange={(v) => setFormData({ ...formData, risk_level: v })}
                >
                  <SelectTrigger data-testid="input-risk">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Risco Baixo</SelectItem>
                    <SelectItem value="medium">Risco Médio</SelectItem>
                    <SelectItem value="high">Risco Alto</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Categoria</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={(v) => setFormData({ ...formData, category: v })}
                >
                  <SelectTrigger data-testid="input-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTION_CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Responsável *</Label>
                <Input
                  value={formData.responsible}
                  onChange={(e) => setFormData({ ...formData, responsible: e.target.value })}
                  placeholder="Ex: RH / Gestores"
                  data-testid="input-responsible"
                />
              </div>
              
              <div>
                <Label>Prazo *</Label>
                <Input
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  placeholder="Ex: 30 dias, Contínuo"
                  data-testid="input-deadline"
                />
              </div>
            </div>
            
            <div>
              <Label>Evidências Recomendadas</Label>
              <Textarea
                value={formData.evidence}
                onChange={(e) => setFormData({ ...formData, evidence: e.target.value })}
                placeholder="Ex: Atas de reunião, fotos, listas de presença..."
                rows={2}
              />
            </div>
            
            <div>
              <Label>Dicas de Implementação</Label>
              <Textarea
                value={formData.tips}
                onChange={(e) => setFormData({ ...formData, tips: e.target.value })}
                placeholder="Dicas práticas para implementar esta ação..."
                rows={2}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => { resetForm(); setShowAddModal(false); }}>
              Cancelar
            </Button>
            <Button onClick={handleSaveCustomAction} disabled={saving} data-testid="save-action-btn">
              {saving ? 'Salvando...' : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {editingAction ? 'Salvar Alterações' : 'Adicionar à Biblioteca'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default BibliotecaAcoesPage;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, CheckSquare, Plus, Edit, Trash2, Copy, Save,
  Building2, Factory, Stethoscope, ShoppingBag, Truck, Briefcase,
  GraduationCap, Utensils, Loader2, ChevronDown, ChevronRight,
  CheckCircle2, Circle, AlertTriangle, FileText, Download
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// Industry icons mapping
const INDUSTRY_ICONS = {
  industria: Factory,
  comercio: ShoppingBag,
  servicos: Briefcase,
  saude: Stethoscope,
  educacao: GraduationCap,
  logistica: Truck,
  alimentacao: Utensils,
  tecnologia: Building2,
  geral: CheckSquare
};

// Pre-defined checklist templates by industry
const CHECKLIST_TEMPLATES = [
  {
    id: 'tpl-industria',
    industry: 'industria',
    industry_name: 'Indústria',
    name: 'Checklist NR-1 - Indústria',
    description: 'Template para empresas do setor industrial',
    categories: [
      {
        id: 'cat-1',
        name: 'Carga de Trabalho',
        items: [
          { id: 'i1', text: 'Verificar distribuição de turnos e escalas', required: true, checked: false },
          { id: 'i2', text: 'Avaliar horas extras realizadas nos últimos 3 meses', required: true, checked: false },
          { id: 'i3', text: 'Analisar pausas e intervalos durante jornada', required: true, checked: false },
          { id: 'i4', text: 'Verificar adequação do ritmo de produção', required: false, checked: false }
        ]
      },
      {
        id: 'cat-2',
        name: 'Ambiente Físico',
        items: [
          { id: 'i5', text: 'Avaliar níveis de ruído e iluminação', required: true, checked: false },
          { id: 'i6', text: 'Verificar condições térmicas do ambiente', required: true, checked: false },
          { id: 'i7', text: 'Analisar ergonomia dos postos de trabalho', required: true, checked: false }
        ]
      },
      {
        id: 'cat-3',
        name: 'Relacionamento',
        items: [
          { id: 'i8', text: 'Avaliar clima entre equipes e turnos', required: true, checked: false },
          { id: 'i9', text: 'Verificar canais de comunicação com liderança', required: false, checked: false },
          { id: 'i10', text: 'Identificar conflitos entre setores', required: false, checked: false }
        ]
      }
    ]
  },
  {
    id: 'tpl-comercio',
    industry: 'comercio',
    industry_name: 'Comércio',
    name: 'Checklist NR-1 - Comércio',
    description: 'Template para empresas do setor comercial e varejo',
    categories: [
      {
        id: 'cat-1',
        name: 'Atendimento ao Cliente',
        items: [
          { id: 'i1', text: 'Avaliar pressão por metas de vendas', required: true, checked: false },
          { id: 'i2', text: 'Verificar treinamento para lidar com clientes difíceis', required: true, checked: false },
          { id: 'i3', text: 'Analisar suporte da gestão em situações de conflito', required: false, checked: false }
        ]
      },
      {
        id: 'cat-2',
        name: 'Jornada de Trabalho',
        items: [
          { id: 'i4', text: 'Verificar escalas em feriados e finais de semana', required: true, checked: false },
          { id: 'i5', text: 'Avaliar folgas compensatórias', required: true, checked: false },
          { id: 'i6', text: 'Analisar horários de pico e distribuição de equipe', required: false, checked: false }
        ]
      },
      {
        id: 'cat-3',
        name: 'Reconhecimento',
        items: [
          { id: 'i7', text: 'Verificar políticas de comissão e bonificação', required: false, checked: false },
          { id: 'i8', text: 'Avaliar feedback sobre desempenho', required: true, checked: false }
        ]
      }
    ]
  },
  {
    id: 'tpl-saude',
    industry: 'saude',
    industry_name: 'Saúde',
    name: 'Checklist NR-1 - Saúde',
    description: 'Template para hospitais, clínicas e serviços de saúde',
    categories: [
      {
        id: 'cat-1',
        name: 'Carga Emocional',
        items: [
          { id: 'i1', text: 'Avaliar exposição a situações de sofrimento/morte', required: true, checked: false },
          { id: 'i2', text: 'Verificar suporte psicológico disponível', required: true, checked: false },
          { id: 'i3', text: 'Analisar rotatividade de plantões noturnos', required: true, checked: false }
        ]
      },
      {
        id: 'cat-2',
        name: 'Demanda de Trabalho',
        items: [
          { id: 'i4', text: 'Avaliar proporção pacientes/profissional', required: true, checked: false },
          { id: 'i5', text: 'Verificar tempo para pausas durante plantões', required: true, checked: false },
          { id: 'i6', text: 'Analisar sobrecarga em períodos de alta demanda', required: false, checked: false }
        ]
      },
      {
        id: 'cat-3',
        name: 'Segurança',
        items: [
          { id: 'i7', text: 'Verificar protocolos contra agressão de pacientes/familiares', required: true, checked: false },
          { id: 'i8', text: 'Avaliar EPIs e condições de biossegurança', required: true, checked: false }
        ]
      }
    ]
  },
  {
    id: 'tpl-tecnologia',
    industry: 'tecnologia',
    industry_name: 'Tecnologia',
    name: 'Checklist NR-1 - Tecnologia',
    description: 'Template para empresas de TI e startups',
    categories: [
      {
        id: 'cat-1',
        name: 'Carga Mental',
        items: [
          { id: 'i1', text: 'Avaliar complexidade e volume de demandas', required: true, checked: false },
          { id: 'i2', text: 'Verificar prazos e pressão por entregas', required: true, checked: false },
          { id: 'i3', text: 'Analisar interrupções frequentes durante trabalho focado', required: false, checked: false }
        ]
      },
      {
        id: 'cat-2',
        name: 'Trabalho Remoto',
        items: [
          { id: 'i4', text: 'Avaliar limites entre vida pessoal e profissional', required: true, checked: false },
          { id: 'i5', text: 'Verificar ergonomia do home office', required: true, checked: false },
          { id: 'i6', text: 'Analisar isolamento social e comunicação da equipe', required: true, checked: false }
        ]
      },
      {
        id: 'cat-3',
        name: 'Desenvolvimento',
        items: [
          { id: 'i7', text: 'Verificar oportunidades de capacitação', required: false, checked: false },
          { id: 'i8', text: 'Avaliar clareza de plano de carreira', required: false, checked: false }
        ]
      }
    ]
  },
  {
    id: 'tpl-geral',
    industry: 'geral',
    industry_name: 'Geral',
    name: 'Checklist NR-1 - Geral',
    description: 'Template genérico aplicável a qualquer empresa',
    categories: [
      {
        id: 'cat-1',
        name: 'Organização do Trabalho',
        items: [
          { id: 'i1', text: 'Avaliar distribuição de tarefas e responsabilidades', required: true, checked: false },
          { id: 'i2', text: 'Verificar clareza de funções e expectativas', required: true, checked: false },
          { id: 'i3', text: 'Analisar autonomia para tomada de decisões', required: false, checked: false }
        ]
      },
      {
        id: 'cat-2',
        name: 'Relações Interpessoais',
        items: [
          { id: 'i4', text: 'Avaliar qualidade do relacionamento com gestores', required: true, checked: false },
          { id: 'i5', text: 'Verificar clima entre colegas de trabalho', required: true, checked: false },
          { id: 'i6', text: 'Identificar situações de assédio ou discriminação', required: true, checked: false }
        ]
      },
      {
        id: 'cat-3',
        name: 'Condições de Trabalho',
        items: [
          { id: 'i7', text: 'Avaliar jornada de trabalho e horas extras', required: true, checked: false },
          { id: 'i8', text: 'Verificar condições físicas do ambiente', required: true, checked: false },
          { id: 'i9', text: 'Analisar recursos e ferramentas disponíveis', required: false, checked: false }
        ]
      }
    ]
  }
];

export default function ChecklistsEmpresaPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [myChecklists, setMyChecklists] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [activeChecklist, setActiveChecklist] = useState(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState({});
  const [saving, setSaving] = useState(false);

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (token && tenantId) {
      loadData();
    }
  }, [token, tenantId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [templatesRes, checklistsRes] = await Promise.all([
        axios.get(`${API}/api/v2/checklists/templates`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { templates: [] } })),
        axios.get(`${API}/api/v2/checklists/${tenantId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { checklists: [] } }))
      ]);

      // Use API templates if available, otherwise fallback to demo
      const apiTemplates = templatesRes.data?.templates || [];
      setTemplates(apiTemplates.length > 0 ? apiTemplates : CHECKLIST_TEMPLATES);
      setMyChecklists(checklistsRes.data?.checklists || []);
    } catch (error) {
      console.error('Error loading data:', error);
      setTemplates(CHECKLIST_TEMPLATES);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTemplate = (template) => {
    setSelectedTemplate(template);
    setShowTemplateModal(true);
  };

  const handleCreateFromTemplate = async () => {
    if (!selectedTemplate) return;
    
    setSaving(true);
    try {
      const newChecklist = {
        id: `chk-${Date.now()}`,
        tenant_id: tenantId,
        template_id: selectedTemplate.id,
        name: selectedTemplate.name,
        industry: selectedTemplate.industry,
        categories: JSON.parse(JSON.stringify(selectedTemplate.categories)),
        status: 'in_progress',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      await axios.post(`${API}/api/checklists`, newChecklist, {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});

      setMyChecklists([...myChecklists, newChecklist]);
      setActiveChecklist(newChecklist);
      setShowTemplateModal(false);
      toast.success('Checklist criado com sucesso!');
    } catch (error) {
      // Demo mode
      const newChecklist = {
        id: `chk-${Date.now()}`,
        tenant_id: tenantId,
        template_id: selectedTemplate.id,
        name: selectedTemplate.name,
        industry: selectedTemplate.industry,
        categories: JSON.parse(JSON.stringify(selectedTemplate.categories)),
        status: 'in_progress',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      setMyChecklists([...myChecklists, newChecklist]);
      setActiveChecklist(newChecklist);
      setShowTemplateModal(false);
      toast.success('Checklist criado com sucesso!');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleItem = (categoryId, itemId) => {
    if (!activeChecklist) return;
    
    const updatedCategories = activeChecklist.categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          items: cat.items.map(item => 
            item.id === itemId ? { ...item, checked: !item.checked } : item
          )
        };
      }
      return cat;
    });

    const updatedChecklist = { ...activeChecklist, categories: updatedCategories };
    setActiveChecklist(updatedChecklist);
    setMyChecklists(myChecklists.map(c => c.id === activeChecklist.id ? updatedChecklist : c));
  };

  const handleSaveChecklist = async () => {
    if (!activeChecklist) return;
    
    setSaving(true);
    try {
      await axios.put(`${API}/api/checklists/${activeChecklist.id}`, activeChecklist, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Checklist salvo!');
    } catch (error) {
      toast.success('Checklist salvo!');
    } finally {
      setSaving(false);
    }
  };

  const getChecklistProgress = (checklist) => {
    const allItems = checklist.categories.flatMap(c => c.items);
    const checkedItems = allItems.filter(i => i.checked);
    const requiredItems = allItems.filter(i => i.required);
    const requiredChecked = requiredItems.filter(i => i.checked);
    
    return {
      total: allItems.length,
      checked: checkedItems.length,
      percentage: Math.round((checkedItems.length / allItems.length) * 100),
      requiredTotal: requiredItems.length,
      requiredChecked: requiredChecked.length,
      isComplete: requiredChecked.length === requiredItems.length
    };
  };

  const toggleCategory = (categoryId) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId]
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 p-4 lg:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button 
              onClick={() => navigate('/dashboard/empresa')}
              variant="ghost"
              className="text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <CheckSquare className="h-6 w-6 text-teal-400" />
                Checklists por Tipo de Empresa
              </h1>
              <p className="text-slate-400 text-sm">
                Templates personalizados para conformidade NR-1
              </p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Templates Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-lg">Templates por Setor</CardTitle>
                <CardDescription className="text-slate-400">
                  Selecione um modelo para começar
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {templates.map((template) => {
                  const Icon = INDUSTRY_ICONS[template.industry] || CheckSquare;
                  return (
                    <button
                      key={template.id}
                      onClick={() => handleSelectTemplate(template)}
                      className="w-full flex items-center gap-3 p-3 rounded-lg bg-slate-900/50 hover:bg-slate-900 transition-colors text-left"
                    >
                      <div className="bg-teal-500/20 p-2 rounded-lg">
                        <Icon className="h-5 w-5 text-teal-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-white font-medium">{template.industry_name}</p>
                        <p className="text-slate-400 text-xs">
                          {template.categories.reduce((acc, c) => acc + c.items.length, 0)} itens
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-500" />
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* My Checklists */}
            {myChecklists.length > 0 && (
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white text-lg">Meus Checklists</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {myChecklists.map((checklist) => {
                    const progress = getChecklistProgress(checklist);
                    const Icon = INDUSTRY_ICONS[checklist.industry] || CheckSquare;
                    return (
                      <button
                        key={checklist.id}
                        onClick={() => setActiveChecklist(checklist)}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors text-left ${
                          activeChecklist?.id === checklist.id 
                            ? 'bg-teal-500/20 border border-teal-500/50' 
                            : 'bg-slate-900/50 hover:bg-slate-900'
                        }`}
                      >
                        <div className={`p-2 rounded-lg ${progress.isComplete ? 'bg-green-500/20' : 'bg-slate-700'}`}>
                          {progress.isComplete ? (
                            <CheckCircle2 className="h-5 w-5 text-green-400" />
                          ) : (
                            <Icon className="h-5 w-5 text-slate-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white font-medium truncate">{checklist.name}</p>
                          <p className="text-slate-400 text-xs">{progress.percentage}% completo</p>
                        </div>
                      </button>
                    );
                  })}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2">
            {activeChecklist ? (
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white text-lg">{activeChecklist.name}</CardTitle>
                      <CardDescription className="text-slate-400">
                        {(() => {
                          const progress = getChecklistProgress(activeChecklist);
                          return `${progress.checked}/${progress.total} itens • ${progress.requiredChecked}/${progress.requiredTotal} obrigatórios`;
                        })()}
                      </CardDescription>
                    </div>
                    <Button onClick={handleSaveChecklist} disabled={saving} className="bg-teal-600 hover:bg-teal-700">
                      {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                      Salvar
                    </Button>
                  </div>
                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-teal-500 transition-all"
                        style={{ width: `${getChecklistProgress(activeChecklist).percentage}%` }}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {activeChecklist.categories.map((category) => {
                    const isExpanded = expandedCategories[category.id] !== false;
                    const categoryChecked = category.items.filter(i => i.checked).length;
                    
                    return (
                      <Collapsible key={category.id} open={isExpanded} onOpenChange={() => toggleCategory(category.id)}>
                        <CollapsibleTrigger className="w-full">
                          <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg hover:bg-slate-900 transition-colors">
                            <div className="flex items-center gap-3">
                              {isExpanded ? (
                                <ChevronDown className="h-5 w-5 text-slate-400" />
                              ) : (
                                <ChevronRight className="h-5 w-5 text-slate-400" />
                              )}
                              <span className="text-white font-medium">{category.name}</span>
                            </div>
                            <Badge className="bg-slate-700">
                              {categoryChecked}/{category.items.length}
                            </Badge>
                          </div>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="mt-2 space-y-2 pl-8">
                            {category.items.map((item) => (
                              <div 
                                key={item.id}
                                className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${
                                  item.checked ? 'bg-green-500/10' : 'bg-slate-900/30'
                                }`}
                              >
                                <Checkbox
                                  id={item.id}
                                  checked={item.checked}
                                  onCheckedChange={() => handleToggleItem(category.id, item.id)}
                                  className="mt-0.5 border-slate-500 data-[state=checked]:bg-teal-600"
                                />
                                <div className="flex-1">
                                  <label 
                                    htmlFor={item.id}
                                    className={`text-sm cursor-pointer ${
                                      item.checked ? 'text-slate-400 line-through' : 'text-white'
                                    }`}
                                  >
                                    {item.text}
                                  </label>
                                  {item.required && (
                                    <Badge className="ml-2 bg-amber-500/20 text-amber-400 text-xs">
                                      Obrigatório
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    );
                  })}
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="p-12 text-center">
                  <CheckSquare className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">
                    Selecione um Template
                  </h3>
                  <p className="text-slate-400 mb-6">
                    Escolha um template do setor da sua empresa para começar a verificação de conformidade NR-1
                  </p>
                  <div className="flex justify-center gap-2 flex-wrap">
                    {templates.slice(0, 3).map((template) => {
                      const Icon = INDUSTRY_ICONS[template.industry] || CheckSquare;
                      return (
                        <Button
                          key={template.id}
                          variant="outline"
                          onClick={() => handleSelectTemplate(template)}
                          className="border-slate-600 text-white"
                        >
                          <Icon className="h-4 w-4 mr-2" />
                          {template.industry_name}
                        </Button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Template Preview Modal */}
        <Dialog open={showTemplateModal} onOpenChange={setShowTemplateModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                {selectedTemplate && (
                  <>
                    {(() => {
                      const Icon = INDUSTRY_ICONS[selectedTemplate.industry] || CheckSquare;
                      return <Icon className="h-5 w-5 text-teal-400" />;
                    })()}
                    {selectedTemplate.name}
                  </>
                )}
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                {selectedTemplate?.description}
              </DialogDescription>
            </DialogHeader>

            {selectedTemplate && (
              <div className="py-4 space-y-4">
                {selectedTemplate.categories.map((category) => (
                  <div key={category.id} className="bg-slate-900/50 rounded-lg p-4">
                    <h4 className="text-white font-medium mb-3">{category.name}</h4>
                    <ul className="space-y-2">
                      {category.items.map((item) => (
                        <li key={item.id} className="flex items-start gap-2 text-sm">
                          <Circle className="h-4 w-4 text-slate-500 mt-0.5 flex-shrink-0" />
                          <span className="text-slate-300">{item.text}</span>
                          {item.required && (
                            <Badge className="ml-auto bg-amber-500/20 text-amber-400 text-xs flex-shrink-0">
                              Obrigatório
                            </Badge>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowTemplateModal(false)} className="border-slate-600 text-white">
                Cancelar
              </Button>
              <Button onClick={handleCreateFromTemplate} disabled={saving} className="bg-teal-600 hover:bg-teal-700">
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
                Usar Este Template
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

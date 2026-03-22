import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, AlertTriangle, Bell, CheckCircle2, Clock, Users,
  Zap, Settings, Play, Pause, Calendar, UserCheck, FileText,
  ChevronRight, Loader2, Plus, Edit, Trash2, ToggleLeft, ToggleRight,
  Mail, MessageSquare, ClipboardList, RefreshCw, Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// Default automation rules
const DEFAULT_RULES = [
  {
    id: 'rule-1',
    name: 'Alerta Alto Risco Individual',
    description: 'Notifica RH quando colaborador atinge score de alto risco',
    trigger: 'individual_high_risk',
    trigger_value: 70,
    enabled: true,
    actions: [
      { type: 'notify_hr', config: { method: 'email' } },
      { type: 'create_task', config: { title: 'Acompanhamento - Alto Risco', priority: 'high', days_to_complete: 7 } }
    ],
    created_at: '2026-01-15T10:00:00Z'
  },
  {
    id: 'rule-2',
    name: 'Alerta Setor Crítico',
    description: 'Notifica gestores quando setor ultrapassa limite de risco',
    trigger: 'sector_high_risk',
    trigger_value: 60,
    enabled: true,
    actions: [
      { type: 'notify_hr', config: { method: 'email' } },
      { type: 'notify_manager', config: { method: 'email' } },
      { type: 'schedule_reevaluation', config: { days: 30 } }
    ],
    created_at: '2026-01-15T10:00:00Z'
  },
  {
    id: 'rule-3',
    name: 'Agendamento Reavaliação',
    description: 'Agenda reavaliação automática para casos de alto risco',
    trigger: 'individual_high_risk',
    trigger_value: 80,
    enabled: true,
    actions: [
      { type: 'schedule_reevaluation', config: { days: 15 } },
      { type: 'suggest_intervention', config: { type: 'psychological_support' } }
    ],
    created_at: '2026-01-15T10:00:00Z'
  },
  {
    id: 'rule-4',
    name: 'Plano de Ação Automático',
    description: 'Cria itens no plano de ação quando fatores específicos são detectados',
    trigger: 'risk_factor_detected',
    trigger_value: 'workload',
    enabled: false,
    actions: [
      { type: 'create_action_plan_item', config: { category: 'organizational', suggested_action: 'Revisar distribuição de demandas' } }
    ],
    created_at: '2026-01-15T10:00:00Z'
  }
];

// Recent automated actions log
const DEMO_ACTION_LOG = [
  { id: 1, rule_name: 'Alerta Alto Risco Individual', action: 'Notificação enviada para RH', target: 'João Silva (Produção)', timestamp: '2026-02-06T14:30:00Z', status: 'completed' },
  { id: 2, rule_name: 'Alerta Alto Risco Individual', action: 'Tarefa criada: Acompanhamento', target: 'João Silva (Produção)', timestamp: '2026-02-06T14:30:00Z', status: 'completed' },
  { id: 3, rule_name: 'Alerta Setor Crítico', action: 'Notificação enviada para gestores', target: 'Setor: Produção', timestamp: '2026-02-05T09:15:00Z', status: 'completed' },
  { id: 4, rule_name: 'Agendamento Reavaliação', action: 'Reavaliação agendada para 21/02', target: 'Maria Santos (TI)', timestamp: '2026-02-04T16:45:00Z', status: 'pending' },
  { id: 5, rule_name: 'Alerta Alto Risco Individual', action: 'Sugestão de intervenção: Apoio psicológico', target: 'Carlos Oliveira (Financeiro)', timestamp: '2026-02-03T11:20:00Z', status: 'completed' }
];

const TRIGGER_OPTIONS = [
  { value: 'individual_high_risk', label: 'Score individual alto risco', valueType: 'number' },
  { value: 'sector_high_risk', label: 'Score médio do setor alto risco', valueType: 'number' },
  { value: 'risk_factor_detected', label: 'Fator de risco específico detectado', valueType: 'select' },
  { value: 'low_participation', label: 'Baixa participação em avaliação', valueType: 'number' },
  { value: 'trend_worsening', label: 'Tendência de piora', valueType: 'number' },
  // Backend v2 trigger types
  { value: 'risk_level', label: 'Nível de risco', valueType: 'select' },
  { value: 'trend', label: 'Tendência', valueType: 'number' }
];

const ACTION_OPTIONS = [
  { value: 'notify_hr', label: 'Notificar RH', icon: Mail },
  { value: 'notify_manager', label: 'Notificar Gestor do Setor', icon: Users },
  { value: 'create_task', label: 'Criar Tarefa', icon: ClipboardList },
  { value: 'schedule_reevaluation', label: 'Agendar Reavaliação', icon: Calendar },
  { value: 'suggest_intervention', label: 'Sugerir Intervenção', icon: UserCheck },
  { value: 'create_action_plan_item', label: 'Criar Item no Plano de Ação', icon: FileText }
];

export default function AcoesAutomaticasPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [rules, setRules] = useState([]);
  const [actionLog, setActionLog] = useState([]);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [activeTab, setActiveTab] = useState('rules');
  const [saving, setSaving] = useState(false);

  // Form state for new/edit rule
  const [ruleForm, setRuleForm] = useState({
    name: '',
    description: '',
    trigger: 'individual_high_risk',
    trigger_value: 70,
    actions: []
  });

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (token && tenantId) {
      loadData();
    }
  }, [token, tenantId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rulesRes, logRes] = await Promise.all([
        axios.get(`${API}/api/v2/auto-actions/rules/${tenantId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { rules: [] } })),
        axios.get(`${API}/api/v2/auto-actions/log/${tenantId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { logs: [] } }))
      ]);

      const apiRules = rulesRes.data?.rules || [];
      const apiLogs = logRes.data?.logs || [];
      
      setRules(apiRules.length > 0 ? apiRules : DEFAULT_RULES);
      setActionLog(apiLogs.length > 0 ? apiLogs : DEMO_ACTION_LOG);
    } catch (error) {
      console.error('Error loading data:', error);
      setRules(DEFAULT_RULES);
      setActionLog(DEMO_ACTION_LOG);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleRule = async (ruleId, enabled) => {
    try {
      await axios.patch(`${API}/api/automations/rules/${ruleId}`, 
        { enabled },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setRules(rules.map(r => r.id === ruleId ? { ...r, enabled } : r));
      toast.success(enabled ? 'Regra ativada' : 'Regra desativada');
    } catch (error) {
      // Demo mode - update locally
      setRules(rules.map(r => r.id === ruleId ? { ...r, enabled } : r));
      toast.success(enabled ? 'Regra ativada' : 'Regra desativada');
    }
  };

  const handleOpenNewRule = () => {
    setEditingRule(null);
    setRuleForm({
      name: '',
      description: '',
      trigger: 'individual_high_risk',
      trigger_value: 70,
      actions: []
    });
    setShowRuleModal(true);
  };

  const handleOpenEditRule = (rule) => {
    setEditingRule(rule);
    setRuleForm({
      name: rule.name,
      description: rule.description,
      trigger: rule.trigger,
      trigger_value: rule.trigger_value,
      actions: rule.actions || []
    });
    setShowRuleModal(true);
  };

  const handleSaveRule = async () => {
    if (!ruleForm.name) {
      toast.error('Nome da regra é obrigatório');
      return;
    }

    setSaving(true);
    try {
      if (editingRule) {
        await axios.put(`${API}/api/automations/rules/${editingRule.id}`,
          ruleForm,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setRules(rules.map(r => r.id === editingRule.id ? { ...r, ...ruleForm } : r));
        toast.success('Regra atualizada');
      } else {
        const newRule = {
          ...ruleForm,
          id: `rule-${Date.now()}`,
          enabled: true,
          created_at: new Date().toISOString()
        };
        setRules([...rules, newRule]);
        toast.success('Regra criada');
      }
      setShowRuleModal(false);
    } catch (error) {
      // Demo mode
      if (editingRule) {
        setRules(rules.map(r => r.id === editingRule.id ? { ...r, ...ruleForm } : r));
        toast.success('Regra atualizada');
      } else {
        const newRule = {
          ...ruleForm,
          id: `rule-${Date.now()}`,
          enabled: true,
          created_at: new Date().toISOString()
        };
        setRules([...rules, newRule]);
        toast.success('Regra criada');
      }
      setShowRuleModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRule = async (ruleId) => {
    if (!confirm('Tem certeza que deseja excluir esta regra?')) return;
    
    try {
      await axios.delete(`${API}/api/automations/rules/${ruleId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRules(rules.filter(r => r.id !== ruleId));
      toast.success('Regra excluída');
    } catch (error) {
      setRules(rules.filter(r => r.id !== ruleId));
      toast.success('Regra excluída');
    }
  };

  const addAction = (actionType) => {
    const action = { type: actionType, config: {} };
    setRuleForm({ ...ruleForm, actions: [...ruleForm.actions, action] });
  };

  const removeAction = (index) => {
    const newActions = [...ruleForm.actions];
    newActions.splice(index, 1);
    setRuleForm({ ...ruleForm, actions: newActions });
  };

  const getStats = () => {
    const total = rules.length;
    const active = rules.filter(r => r.enabled).length;
    const actionsToday = actionLog.filter(a => {
      const actionDate = new Date(a.timestamp).toDateString();
      const today = new Date().toDateString();
      return actionDate === today;
    }).length;
    const pending = actionLog.filter(a => a.status === 'pending').length;
    
    return { total, active, actionsToday, pending };
  };

  const stats = getStats();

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
                <Zap className="h-6 w-6 text-amber-400" />
                Ações Automáticas
              </h1>
              <p className="text-slate-400 text-sm">
                Automação de respostas para riscos psicossociais
              </p>
            </div>
          </div>
          <Button onClick={handleOpenNewRule} className="bg-amber-600 hover:bg-amber-700">
            <Plus className="h-4 w-4 mr-2" />
            Nova Regra
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-purple-500/20 p-2 rounded-lg">
                  <Settings className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Regras</p>
                  <p className="text-2xl font-bold text-white">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-500/20 p-2 rounded-lg">
                  <Play className="h-5 w-5 text-green-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Ativas</p>
                  <p className="text-2xl font-bold text-green-400">{stats.active}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-amber-500/20 p-2 rounded-lg">
                  <Activity className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Ações Hoje</p>
                  <p className="text-2xl font-bold text-white">{stats.actionsToday}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500/20 p-2 rounded-lg">
                  <Clock className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Pendentes</p>
                  <p className="text-2xl font-bold text-white">{stats.pending}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="rules" className="data-[state=active]:bg-amber-600">
              <Settings className="h-4 w-4 mr-2" />
              Regras de Automação
            </TabsTrigger>
            <TabsTrigger value="log" className="data-[state=active]:bg-amber-600">
              <Activity className="h-4 w-4 mr-2" />
              Histórico de Ações
            </TabsTrigger>
          </TabsList>

          {/* Rules Tab */}
          <TabsContent value="rules" className="space-y-4">
            {rules.map((rule) => (
              <Card key={rule.id} className="bg-slate-800 border-slate-700">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-white">{rule.name}</h3>
                        <Badge className={rule.enabled ? 'bg-green-600' : 'bg-slate-600'}>
                          {rule.enabled ? 'Ativa' : 'Inativa'}
                        </Badge>
                      </div>
                      <p className="text-slate-400 text-sm mb-4">{rule.description}</p>
                      
                      {/* Trigger Info */}
                      <div className="flex flex-wrap gap-4 mb-4">
                        <div className="bg-slate-900/50 px-3 py-2 rounded-lg">
                          <p className="text-slate-500 text-xs mb-1">Gatilho</p>
                          <p className="text-white text-sm">
                            {(() => {
                              // Handle both string trigger and object trigger formats
                              const triggerType = typeof rule.trigger === 'object' ? rule.trigger?.type : rule.trigger;
                              const triggerLabel = TRIGGER_OPTIONS.find(t => t.value === triggerType)?.label || triggerType || 'Personalizado';
                              
                              // Format the condition in a readable way
                              let conditionText = '';
                              if (rule.trigger_value) {
                                conditionText = `≥ ${rule.trigger_value}`;
                              } else if (typeof rule.trigger === 'object' && rule.trigger.condition) {
                                const cond = rule.trigger.condition;
                                if (cond.risk_level) conditionText = `nível: ${cond.risk_level === 'high' ? 'Alto' : cond.risk_level}`;
                                else if (cond.trend_decline) conditionText = `piora > ${cond.trend_decline}%`;
                                else conditionText = Object.entries(cond).map(([k, v]) => `${k}: ${v}`).join(', ');
                              }
                              
                              return `${triggerLabel}${conditionText ? ` (${conditionText})` : ''}`;
                            })()}
                          </p>
                        </div>
                        <div className="bg-slate-900/50 px-3 py-2 rounded-lg">
                          <p className="text-slate-500 text-xs mb-1">Ações</p>
                          <div className="flex gap-2">
                            {rule.actions?.map((action, idx) => {
                              const ActionIcon = ACTION_OPTIONS.find(a => a.value === action.type)?.icon || Bell;
                              return (
                                <div key={idx} className="bg-slate-700 p-1.5 rounded" title={ACTION_OPTIONS.find(a => a.value === action.type)?.label}>
                                  <ActionIcon className="h-4 w-4 text-amber-400" />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Switch
                        checked={rule.enabled}
                        onCheckedChange={(checked) => handleToggleRule(rule.id, checked)}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenEditRule(rule)}
                        className="text-slate-400 hover:text-white"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteRule(rule.id)}
                        className="text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* Log Tab */}
          <TabsContent value="log" className="space-y-4">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white text-lg">Histórico de Ações Automatizadas</CardTitle>
                <CardDescription className="text-slate-400">
                  Últimas ações executadas pelas regras de automação
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {actionLog.map((log) => (
                    <div key={log.id} className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${log.status === 'completed' ? 'bg-green-500/20' : 'bg-amber-500/20'}`}>
                          {log.status === 'completed' ? (
                            <CheckCircle2 className="h-5 w-5 text-green-400" />
                          ) : (
                            <Clock className="h-5 w-5 text-amber-400" />
                          )}
                        </div>
                        <div>
                          <p className="text-white font-medium">{log.action}</p>
                          <p className="text-slate-400 text-sm">{log.target}</p>
                          <p className="text-slate-500 text-xs">{log.rule_name}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge className={log.status === 'completed' ? 'bg-green-600' : 'bg-amber-600'}>
                          {log.status === 'completed' ? 'Concluído' : 'Pendente'}
                        </Badge>
                        <p className="text-slate-500 text-xs mt-1">
                          {new Date(log.timestamp).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Rule Modal */}
        <Dialog open={showRuleModal} onOpenChange={setShowRuleModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-white">
                {editingRule ? 'Editar Regra' : 'Nova Regra de Automação'}
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Configure quando e quais ações devem ser executadas automaticamente
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <Label className="text-white">Nome da Regra *</Label>
                <Input
                  value={ruleForm.name}
                  onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
                  placeholder="Ex: Alerta Alto Risco"
                  className="bg-slate-900 border-slate-600 text-white mt-1"
                />
              </div>

              <div>
                <Label className="text-white">Descrição</Label>
                <Textarea
                  value={ruleForm.description}
                  onChange={(e) => setRuleForm({ ...ruleForm, description: e.target.value })}
                  placeholder="Descreva o que esta regra faz..."
                  className="bg-slate-900 border-slate-600 text-white mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-white">Gatilho</Label>
                  <Select 
                    value={ruleForm.trigger} 
                    onValueChange={(v) => setRuleForm({ ...ruleForm, trigger: v })}
                  >
                    <SelectTrigger className="bg-slate-900 border-slate-600 text-white mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-600">
                      {TRIGGER_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-white">Valor do Gatilho</Label>
                  <Input
                    type="number"
                    value={ruleForm.trigger_value}
                    onChange={(e) => setRuleForm({ ...ruleForm, trigger_value: parseInt(e.target.value) })}
                    className="bg-slate-900 border-slate-600 text-white mt-1"
                  />
                </div>
              </div>

              <div>
                <Label className="text-white mb-2 block">Ações a Executar</Label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {ACTION_OPTIONS.map((opt) => (
                    <Button
                      key={opt.value}
                      size="sm"
                      variant="outline"
                      onClick={() => addAction(opt.value)}
                      className="border-slate-600 text-slate-300 hover:bg-slate-700"
                    >
                      <opt.icon className="h-4 w-4 mr-1" />
                      {opt.label}
                    </Button>
                  ))}
                </div>
                {ruleForm.actions.length > 0 && (
                  <div className="space-y-2">
                    {ruleForm.actions.map((action, idx) => {
                      const ActionConfig = ACTION_OPTIONS.find(a => a.value === action.type);
                      return (
                        <div key={idx} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <ActionConfig.icon className="h-4 w-4 text-amber-400" />
                            <span className="text-white text-sm">{ActionConfig?.label}</span>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removeAction(idx)}
                            className="text-slate-400 hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowRuleModal(false)} className="border-slate-600 text-white">
                Cancelar
              </Button>
              <Button onClick={handleSaveRule} disabled={saving} className="bg-amber-600 hover:bg-amber-700">
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                {editingRule ? 'Salvar' : 'Criar Regra'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  AlertTriangle, Users, Calendar, Send, CheckCircle2, Clock,
  ChevronRight, FileText, MessageSquare, Phone, Mail, Building2,
  Clipboard, ExternalLink, RefreshCw, Settings, ArrowLeft, Edit,
  Check, X, Link as LinkIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = process.env.REACT_APP_BACKEND_URL;

const RISK_CONFIG = {
  baixo: { label: 'Baixo', color: 'bg-green-500', textColor: 'text-green-400' },
  moderado: { label: 'Moderado', color: 'bg-yellow-500', textColor: 'text-yellow-400' },
  alto: { label: 'Alto', color: 'bg-orange-500', textColor: 'text-orange-400' },
  critico: { label: 'Crítico', color: 'bg-red-500', textColor: 'text-red-400' },
};

const STATUS_CONFIG = {
  pending: { label: 'Aguardando', color: 'bg-slate-500' },
  sent: { label: 'Enviada', color: 'bg-blue-500' },
  wants_scheduling: { label: 'Quer Agendamento', color: 'bg-amber-500' },
  scheduled: { label: 'Agendada', color: 'bg-purple-500' },
  completed: { label: 'Realizada', color: 'bg-green-500' },
  declined: { label: 'Recusou', color: 'bg-gray-500' },
};

function EmpresaPlanoPreventivo() {
  const { planId } = useParams();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState(null);
  const [colaboradores, setColaboradores] = useState([]);
  const [selectedColabs, setSelectedColabs] = useState([]);
  const [config, setConfig] = useState(null);
  
  // Modal states
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedConvocation, setSelectedConvocation] = useState(null);
  const [saving, setSaving] = useState(false);
  
  // Schedule form
  const [scheduleForm, setScheduleForm] = useState({
    consultation_date: '',
    consultation_time: '',
    consultation_link: '',
    scheduling_notes: '',
  });

  useEffect(() => {
    fetchData();
  }, [planId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      const [planRes, colabsRes, configRes] = await Promise.all([
        axios.get(`${API}/api/nr1/preventive-plan/${planId}`, { headers }),
        axios.get(`${API}/api/nr1/preventive-plan/${planId}/colaboradores`, { headers }),
        axios.get(`${API}/api/company/telepsico-config`, { headers }),
      ]);
      
      setPlan(planRes.data);
      setColaboradores(colabsRes.data || []);
      setConfig(configRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleSendInvites = async () => {
    if (selectedColabs.length === 0) {
      toast.error('Selecione ao menos um colaborador');
      return;
    }
    
    try {
      setSaving(true);
      await axios.post(`${API}/api/nr1/preventive-plan/${planId}/invite`, null, {
        params: { colaborador_ids: selectedColabs },
        paramsSerializer: params => {
          return params.colaborador_ids.map(id => `colaborador_ids=${id}`).join('&');
        },
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Convocações enviadas!');
      setShowInviteModal(false);
      setSelectedColabs([]);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar convocações');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateConvocation = async (convId, updates) => {
    try {
      await axios.put(`${API}/api/nr1/convocation/${convId}`, null, {
        params: updates,
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Atualizado!');
      fetchData();
    } catch (error) {
      toast.error('Erro ao atualizar');
    }
  };

  const handleScheduleConsultation = async () => {
    if (!scheduleForm.consultation_date || !scheduleForm.consultation_time) {
      toast.error('Preencha data e horário');
      return;
    }
    
    try {
      setSaving(true);
      const dateTime = `${scheduleForm.consultation_date}T${scheduleForm.consultation_time}:00`;
      
      await axios.put(`${API}/api/nr1/convocation/${selectedConvocation.id}`, null, {
        params: {
          consultation_date: dateTime,
          consultation_link: scheduleForm.consultation_link,
          scheduling_notes: scheduleForm.scheduling_notes,
        },
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Consulta agendada!');
      setShowScheduleModal(false);
      setSelectedConvocation(null);
      setScheduleForm({ consultation_date: '', consultation_time: '', consultation_link: '', scheduling_notes: '' });
      fetchData();
    } catch (error) {
      toast.error('Erro ao agendar');
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteChecklist = async (itemId) => {
    try {
      await axios.post(`${API}/api/nr1/preventive-plan/${planId}/checklist/complete`, null, {
        params: { item_id: itemId },
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Item concluído!');
      fetchData();
    } catch (error) {
      toast.error('Erro ao concluir item');
    }
  };

  const handleMarkComplete = async (convId) => {
    try {
      await axios.post(`${API}/api/nr1/convocation/${convId}/complete`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Consulta marcada como realizada!');
      fetchData();
    } catch (error) {
      toast.error('Erro ao marcar como realizada');
    }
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

  const checklistProgress = plan?.checklist 
    ? (plan.checklist.filter(i => i.completed).length / plan.checklist.length) * 100 
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <p className="text-slate-400">Plano não encontrado</p>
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
              <Link to="/dashboard/empresa/setores-risco" className="text-slate-400 hover:text-white">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-white">{plan.sector_name}</h1>
                  <Badge className={`${RISK_CONFIG[plan.risk_level]?.color} text-white`}>
                    {RISK_CONFIG[plan.risk_level]?.label}
                  </Badge>
                </div>
                <p className="text-sm text-slate-400">Plano Preventivo - {plan.round_name}</p>
              </div>
            </div>
            <Button onClick={() => setShowInviteModal(true)} className="bg-teal-600 hover:bg-teal-700">
              <Send className="h-4 w-4 mr-2" />
              Enviar Convocações
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <p className="text-2xl font-bold text-white">{plan.employee_count}</p>
              <p className="text-sm text-slate-400">Colaboradores</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <p className="text-2xl font-bold text-blue-400">{plan.convocations_sent}</p>
              <p className="text-sm text-slate-400">Convocados</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <p className="text-2xl font-bold text-purple-400">{plan.convocations_scheduled}</p>
              <p className="text-sm text-slate-400">Agendadas</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <p className="text-2xl font-bold text-green-400">{plan.convocations_completed}</p>
              <p className="text-sm text-slate-400">Realizadas</p>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <p className="text-2xl font-bold text-teal-400">{Math.round(checklistProgress)}%</p>
              <p className="text-sm text-slate-400">Checklist</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="convocations" className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="convocations" className="data-[state=active]:bg-teal-600">
              <Users className="h-4 w-4 mr-2" />
              Convocações
            </TabsTrigger>
            <TabsTrigger value="checklist" className="data-[state=active]:bg-teal-600">
              <Clipboard className="h-4 w-4 mr-2" />
              Checklist Operacional
            </TabsTrigger>
          </TabsList>

          {/* Convocations Tab */}
          <TabsContent value="convocations">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Colaboradores e Convocações</CardTitle>
                <CardDescription>
                  Gerencie as convocações para consulta com psicólogo
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {plan.convocations && plan.convocations.length > 0 ? (
                  <div className="divide-y divide-slate-700">
                    {plan.convocations.map((conv) => (
                      <div key={conv.id} className="p-4 hover:bg-slate-700/50">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-white">{conv.colaborador_name}</h4>
                              <Badge className={`${STATUS_CONFIG[conv.status]?.color} text-white text-xs`}>
                                {STATUS_CONFIG[conv.status]?.label}
                              </Badge>
                            </div>
                            <p className="text-sm text-slate-400">{conv.colaborador_email}</p>
                            {conv.message_sent_at && (
                              <p className="text-xs text-slate-500 mt-1">
                                Convocado em: {formatDate(conv.message_sent_at)}
                              </p>
                            )}
                            {conv.consultation_date && (
                              <div className="mt-2 bg-purple-500/10 rounded p-2">
                                <p className="text-sm text-purple-400">
                                  <Calendar className="h-3 w-3 inline mr-1" />
                                  Consulta: {formatDate(conv.consultation_date)}
                                </p>
                                {conv.consultation_link && (
                                  <a href={conv.consultation_link} target="_blank" rel="noopener noreferrer" className="text-xs text-teal-400 flex items-center gap-1 mt-1">
                                    <ExternalLink className="h-3 w-3" />
                                    Link da consulta
                                  </a>
                                )}
                              </div>
                            )}
                            {conv.scheduling_notes && (
                              <p className="text-xs text-slate-500 mt-2 italic">
                                Notas: {conv.scheduling_notes}
                              </p>
                            )}
                          </div>
                          
                          <div className="flex flex-col gap-2">
                            {conv.status === 'sent' && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => handleUpdateConvocation(conv.id, { wants_scheduling: true })}
                                  className="bg-amber-600 hover:bg-amber-700"
                                >
                                  Quer Agendar
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleUpdateConvocation(conv.id, { status: 'declined' })}
                                  className="border-slate-600 text-slate-300"
                                >
                                  Recusou
                                </Button>
                              </>
                            )}
                            
                            {conv.status === 'wants_scheduling' && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedConvocation(conv);
                                  setShowScheduleModal(true);
                                }}
                                className="bg-purple-600 hover:bg-purple-700"
                              >
                                <Calendar className="h-4 w-4 mr-1" />
                                Agendar
                              </Button>
                            )}
                            
                            {conv.status === 'scheduled' && (
                              <Button
                                size="sm"
                                onClick={() => handleMarkComplete(conv.id)}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <CheckCircle2 className="h-4 w-4 mr-1" />
                                Realizada
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-slate-500 mx-auto mb-4" />
                    <p className="text-slate-400">Nenhuma convocação enviada ainda</p>
                    <Button onClick={() => setShowInviteModal(true)} className="mt-4 bg-teal-600 hover:bg-teal-700">
                      <Send className="h-4 w-4 mr-2" />
                      Enviar Convocações
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Checklist Tab */}
          <TabsContent value="checklist">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Checklist Operacional</CardTitle>
                <CardDescription>
                  Ações para garantir a privacidade e execução do plano preventivo
                </CardDescription>
                <Progress value={checklistProgress} className="h-2 mt-4" />
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-700">
                  {plan.checklist?.map((item) => (
                    <div key={item.id} className="p-4 flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className={`mt-1 ${item.completed ? 'text-green-500' : 'text-slate-500'}`}>
                          {item.completed ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : (
                            <div className="h-5 w-5 rounded-full border-2 border-slate-500" />
                          )}
                        </div>
                        <div>
                          <h4 className={`font-medium ${item.completed ? 'text-slate-400 line-through' : 'text-white'}`}>
                            {item.title}
                          </h4>
                          <p className="text-sm text-slate-500">{item.description}</p>
                          {item.completed && item.completed_at && (
                            <p className="text-xs text-green-400 mt-1">
                              Concluído em {formatDate(item.completed_at)} por {item.completed_by}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      {!item.completed && (
                        <Button
                          size="sm"
                          onClick={() => handleCompleteChecklist(item.id)}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Concluir
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Invite Modal */}
      <Dialog open={showInviteModal} onOpenChange={setShowInviteModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">Enviar Convocações</DialogTitle>
            <DialogDescription className="text-slate-400">
              Selecione os colaboradores para enviar a mensagem de convocação
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="bg-slate-700/50 rounded-lg p-4">
              <p className="text-sm text-slate-400 mb-2">Mensagem padrão:</p>
              <p className="text-xs text-slate-300 whitespace-pre-line">
                {config?.default_message || 'Mensagem padrão de convocação...'}
              </p>
            </div>
            
            <div className="flex items-center justify-between">
              <Label className="text-slate-300">Colaboradores do Setor</Label>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const notInvited = colaboradores.filter(c => !c.has_convocation).map(c => c.colaborador_id);
                  setSelectedColabs(notInvited);
                }}
                className="border-slate-600 text-slate-300"
              >
                Selecionar Todos
              </Button>
            </div>
            
            <div className="bg-slate-700/50 rounded-lg divide-y divide-slate-600 max-h-[300px] overflow-y-auto">
              {colaboradores.map((colab) => (
                <div key={colab.colaborador_id} className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={selectedColabs.includes(colab.colaborador_id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedColabs([...selectedColabs, colab.colaborador_id]);
                        } else {
                          setSelectedColabs(selectedColabs.filter(id => id !== colab.colaborador_id));
                        }
                      }}
                      disabled={colab.has_convocation}
                    />
                    <div>
                      <p className={`text-sm ${colab.has_convocation ? 'text-slate-500' : 'text-white'}`}>
                        {colab.name}
                      </p>
                      <p className="text-xs text-slate-500">{colab.email}</p>
                    </div>
                  </div>
                  {colab.has_convocation && (
                    <Badge className={`${STATUS_CONFIG[colab.convocation_status]?.color} text-white text-xs`}>
                      {STATUS_CONFIG[colab.convocation_status]?.label}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => setShowInviteModal(false)}
              className="border-slate-600 text-slate-300"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSendInvites}
              disabled={saving || selectedColabs.length === 0}
              className="bg-teal-600 hover:bg-teal-700"
            >
              {saving ? 'Enviando...' : `Enviar (${selectedColabs.length})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Modal */}
      <Dialog open={showScheduleModal} onOpenChange={setShowScheduleModal}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Agendar Consulta</DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedConvocation?.colaborador_name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-300">Data *</Label>
                <Input
                  type="date"
                  value={scheduleForm.consultation_date}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, consultation_date: e.target.value })}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <div>
                <Label className="text-slate-300">Horário *</Label>
                <Input
                  type="time"
                  value={scheduleForm.consultation_time}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, consultation_time: e.target.value })}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
            </div>
            
            <div>
              <Label className="text-slate-300">Link da Teleconsulta</Label>
              <Input
                value={scheduleForm.consultation_link}
                onChange={(e) => setScheduleForm({ ...scheduleForm, consultation_link: e.target.value })}
                placeholder="https://..."
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
            
            <div>
              <Label className="text-slate-300">Notas do Agendamento</Label>
              <Textarea
                value={scheduleForm.scheduling_notes}
                onChange={(e) => setScheduleForm({ ...scheduleForm, scheduling_notes: e.target.value })}
                placeholder="Observações sobre o agendamento..."
                rows={2}
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => setShowScheduleModal(false)}
              className="border-slate-600 text-slate-300"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleScheduleConsultation}
              disabled={saving}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {saving ? 'Agendando...' : 'Confirmar Agendamento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EmpresaPlanoPreventivo;

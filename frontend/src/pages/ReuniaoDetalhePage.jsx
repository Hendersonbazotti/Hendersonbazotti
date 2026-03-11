import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  Calendar, ArrowLeft, Clock, Users, Building2, Target, BarChart3,
  AlertTriangle, Play, CheckCircle2, Edit2, Save, Trash2, Plus,
  Send, FileText, UserPlus, Eye, Download, Signature, AlertCircle,
  ChevronDown, ChevronUp, Paperclip
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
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

const MEETING_TYPE_CONFIG = {
  action_plan: { label: 'Plano de Ação', color: 'bg-red-100 text-red-800', bgGradient: 'from-red-500 to-rose-600', icon: Target },
  kpi_review: { label: 'Revisão de Indicadores', color: 'bg-blue-100 text-blue-800', bgGradient: 'from-blue-500 to-indigo-600', icon: BarChart3 },
  incident_alert: { label: 'Incidente/Alerta', color: 'bg-orange-100 text-orange-800', bgGradient: 'from-orange-500 to-amber-600', icon: AlertTriangle }
};

const STATUS_CONFIG = {
  draft: { label: 'Rascunho', color: 'bg-slate-100 text-slate-700' },
  scheduled: { label: 'Agendada', color: 'bg-blue-100 text-blue-700' },
  in_progress: { label: 'Em Andamento', color: 'bg-yellow-100 text-yellow-700' },
  completed: { label: 'Concluída', color: 'bg-green-100 text-green-700' },
  canceled: { label: 'Cancelada', color: 'bg-red-100 text-red-700' }
};

function ReuniaoDetalhePage() {
  const { meetingId } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [meeting, setMeeting] = useState(null);
  const [minute, setMinute] = useState(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Modals
  const [showAddParticipant, setShowAddParticipant] = useState(false);
  const [showMinuteEditor, setShowMinuteEditor] = useState(false);
  
  // Form states
  const [participantForm, setParticipantForm] = useState({ name: '', email: '', role: '', signature_required: false });
  const [minuteForm, setMinuteForm] = useState({ decisions: '', prioritized_risks: '', next_steps: '', observations: '' });
  
  const companyId = user?.empresa_id || user?.tenant_id;

  useEffect(() => {
    if (meetingId && companyId) {
      fetchMeeting();
    }
  }, [meetingId, companyId]);

  const fetchMeeting = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      const meetingRes = await axios.get(`${API}/api/meetings/company/${companyId}/${meetingId}`, { headers });
      setMeeting(meetingRes.data);
      
      // Check if minute exists
      if (meetingRes.data?.minute_id) {
        const minuteRes = await axios.get(`${API}/api/minutes/company/${companyId}/${meetingRes.data.minute_id}`, { headers });
        setMinute(minuteRes.data);
        setMinuteForm({
          decisions: minuteRes.data.decisions || '',
          prioritized_risks: minuteRes.data.prioritized_risks || '',
          next_steps: minuteRes.data.next_steps || '',
          observations: minuteRes.data.observations || ''
        });
      }
    } catch (error) {
      console.error('Error fetching meeting:', error);
      toast.error('Erro ao carregar reunião');
    } finally {
      setLoading(false);
    }
  };

  const handleSendInvites = async () => {
    try {
      await axios.post(
        `${API}/api/meetings/company/${companyId}/${meetingId}/send-invites`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Convites enviados!');
      fetchMeeting();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar convites');
    }
  };

  const handleStartMeeting = async () => {
    try {
      await axios.post(
        `${API}/api/meetings/company/${companyId}/${meetingId}/start`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Reunião iniciada!');
      fetchMeeting();
    } catch (error) {
      toast.error('Erro ao iniciar reunião');
    }
  };

  const handleCompleteMeeting = async () => {
    try {
      await axios.post(
        `${API}/api/meetings/company/${companyId}/${meetingId}/complete`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Reunião finalizada!');
      fetchMeeting();
    } catch (error) {
      toast.error('Erro ao finalizar reunião');
    }
  };

  const handleAddParticipant = async () => {
    if (!participantForm.name || !participantForm.email) {
      toast.error('Nome e email são obrigatórios');
      return;
    }
    
    try {
      await axios.post(
        `${API}/api/meetings/company/${companyId}/${meetingId}/participants`,
        participantForm,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Participante adicionado!');
      setShowAddParticipant(false);
      setParticipantForm({ name: '', email: '', role: '', signature_required: false });
      fetchMeeting();
    } catch (error) {
      toast.error('Erro ao adicionar participante');
    }
  };

  const handleRemoveParticipant = async (participantId) => {
    if (!window.confirm('Remover este participante?')) return;
    
    try {
      await axios.delete(
        `${API}/api/meetings/company/${companyId}/${meetingId}/participants/${participantId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Participante removido');
      fetchMeeting();
    } catch (error) {
      toast.error('Erro ao remover participante');
    }
  };

  const handleGenerateMinute = async () => {
    try {
      setSaving(true);
      const res = await axios.post(
        `${API}/api/minutes/meeting/${meetingId}/generate`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Ata gerada com sucesso!');
      setMinute(res.data.minute);
      fetchMeeting();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao gerar ata');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMinute = async () => {
    if (!minute) return;
    
    try {
      setSaving(true);
      await axios.put(
        `${API}/api/minutes/company/${companyId}/${minute.id}`,
        minuteForm,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Ata salva!');
      setShowMinuteEditor(false);
      fetchMeeting();
    } catch (error) {
      toast.error('Erro ao salvar ata');
    } finally {
      setSaving(false);
    }
  };

  const handleSendForSignature = async () => {
    if (!minute) return;
    
    try {
      await axios.post(
        `${API}/api/minutes/company/${companyId}/${minute.id}/send-for-signature`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Solicitação de assinatura enviada!');
      fetchMeeting();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar para assinatura');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-500">Reunião não encontrada</p>
      </div>
    );
  }

  const typeConfig = MEETING_TYPE_CONFIG[meeting.meeting_type] || MEETING_TYPE_CONFIG.action_plan;
  const statusConfig = STATUS_CONFIG[meeting.status] || STATUS_CONFIG.draft;
  const TypeIcon = typeConfig.icon;

  return (
    <div className="min-h-screen bg-slate-50" data-testid="reuniao-detalhe-page">
      {/* Header */}
      <header className={`bg-gradient-to-r ${typeConfig.bgGradient} text-white`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center gap-4 mb-4">
            <Link to="/empresa/reunioes" className="p-2 hover:bg-white/20 rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <Badge className="bg-white/20 text-white border-white/30">{typeConfig.label}</Badge>
            <Badge className={statusConfig.color}>{statusConfig.label}</Badge>
          </div>
          <h1 className="text-2xl font-bold">{meeting.title}</h1>
          {meeting.objective && (
            <p className="text-white/80 mt-2">{meeting.objective}</p>
          )}
          <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-white/70">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {formatDate(meeting.scheduled_start)}
            </span>
            {meeting.sector_name && (
              <span className="flex items-center gap-1">
                <Building2 className="h-4 w-4" />
                {meeting.sector_name}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              {meeting.participants?.length || 0} participantes
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          {meeting.status === 'draft' && (
            <>
              <Button onClick={handleSendInvites} data-testid="send-invites-btn">
                <Send className="h-4 w-4 mr-2" />
                Enviar Convites
              </Button>
            </>
          )}
          {meeting.status === 'scheduled' && (
            <Button onClick={handleStartMeeting} className="bg-yellow-600 hover:bg-yellow-700">
              <Play className="h-4 w-4 mr-2" />
              Iniciar Reunião
            </Button>
          )}
          {meeting.status === 'in_progress' && (
            <Button onClick={handleCompleteMeeting} className="bg-green-600 hover:bg-green-700">
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Finalizar Reunião
            </Button>
          )}
          {meeting.status === 'completed' && !minute && (
            <Button onClick={handleGenerateMinute} disabled={saving}>
              <FileText className="h-4 w-4 mr-2" />
              {saving ? 'Gerando...' : 'Gerar Ata'}
            </Button>
          )}
        </div>

        <Tabs defaultValue="details" className="space-y-6">
          <TabsList className="bg-white border">
            <TabsTrigger value="details">Detalhes</TabsTrigger>
            <TabsTrigger value="participants">Participantes ({meeting.participants?.length || 0})</TabsTrigger>
            <TabsTrigger value="minute" disabled={!minute}>Ata Digital</TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Info Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Informações</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-slate-500">Tipo</Label>
                    <p className="font-medium">{typeConfig.label}</p>
                  </div>
                  <div>
                    <Label className="text-slate-500">Data/Hora</Label>
                    <p className="font-medium">{formatDate(meeting.scheduled_start)}</p>
                  </div>
                  {meeting.sector_name && (
                    <div>
                      <Label className="text-slate-500">Setor</Label>
                      <p className="font-medium">{meeting.sector_name}</p>
                    </div>
                  )}
                  <div>
                    <Label className="text-slate-500">Convocada por</Label>
                    <p className="font-medium">{meeting.created_by_name || meeting.convoked_by}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Risk Snapshot Card */}
              {meeting.related_risk_snapshot && (
                <Card className="border-amber-200">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                      Indicadores de Risco
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Nível de Risco</span>
                      <Badge className={
                        meeting.related_risk_snapshot.risk_level === 'high' ? 'bg-red-100 text-red-800' :
                        meeting.related_risk_snapshot.risk_level === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }>
                        {meeting.related_risk_snapshot.risk_level?.toUpperCase()}
                      </Badge>
                    </div>
                    {meeting.related_risk_snapshot.score && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Score</span>
                        <span className="font-medium">{meeting.related_risk_snapshot.score.toFixed(1)}</span>
                      </div>
                    )}
                    {meeting.related_risk_snapshot.total_responses && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Respostas</span>
                        <span className="font-medium">{meeting.related_risk_snapshot.total_responses}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Agenda */}
            {meeting.agenda_items?.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Pauta</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {meeting.agenda_items.map((item, idx) => (
                      <li key={item.id || idx} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                        <span className="w-6 h-6 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-sm font-medium">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-medium text-slate-900">{item.title}</p>
                          {item.description && <p className="text-sm text-slate-500">{item.description}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Participants Tab */}
          <TabsContent value="participants" className="space-y-4">
            <div className="flex justify-end">
              <Button onClick={() => setShowAddParticipant(true)} data-testid="add-participant-btn">
                <UserPlus className="h-4 w-4 mr-2" />
                Adicionar Participante
              </Button>
            </div>

            {meeting.participants?.length > 0 ? (
              <div className="grid gap-3">
                {meeting.participants.map((participant) => (
                  <Card key={participant.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center">
                            <span className="text-slate-600 font-medium">
                              {participant.name?.charAt(0)?.toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{participant.name}</p>
                            <p className="text-sm text-slate-500">{participant.email}</p>
                            {participant.role && (
                              <p className="text-xs text-slate-400">{participant.role}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {participant.signature_required && (
                            <Badge variant="outline" className="text-xs">
                              <Signature className="h-3 w-3 mr-1" />
                              Assinatura Obrigatória
                            </Badge>
                          )}
                          <Badge className={
                            participant.attendance_status === 'present' ? 'bg-green-100 text-green-700' :
                            participant.attendance_status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                            'bg-slate-100 text-slate-700'
                          }>
                            {participant.attendance_status === 'present' ? 'Presente' :
                             participant.attendance_status === 'confirmed' ? 'Confirmado' :
                             'Convidado'}
                          </Badge>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-red-500"
                            onClick={() => handleRemoveParticipant(participant.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-8 text-center">
                <Users className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Nenhum participante cadastrado</p>
              </Card>
            )}
          </TabsContent>

          {/* Minute Tab */}
          <TabsContent value="minute" className="space-y-6">
            {minute ? (
              <>
                <Alert className="border-teal-200 bg-teal-50">
                  <FileText className="h-4 w-4 text-teal-600" />
                  <AlertTitle className="text-teal-800">Ata Digital</AlertTitle>
                  <AlertDescription className="text-teal-700">
                    Status: <strong>{minute.status}</strong>
                    {minute.status === 'draft' && ' - Edite e envie para assinatura'}
                    {minute.status === 'in_signature' && ' - Aguardando assinaturas'}
                    {minute.status === 'archived' && ' - Ata arquivada'}
                  </AlertDescription>
                </Alert>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg">Conteúdo da Ata</CardTitle>
                    <div className="flex gap-2">
                      {minute.status === 'draft' && (
                        <>
                          <Button variant="outline" onClick={() => setShowMinuteEditor(true)}>
                            <Edit2 className="h-4 w-4 mr-2" />
                            Editar
                          </Button>
                          <Button onClick={handleSendForSignature}>
                            <Send className="h-4 w-4 mr-2" />
                            Enviar para Assinatura
                          </Button>
                        </>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Pre-filled info */}
                    <div className="grid md:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-lg">
                      <div>
                        <Label className="text-slate-500">Data</Label>
                        <p className="font-medium">{minute.auto_prefilled?.date}</p>
                      </div>
                      <div>
                        <Label className="text-slate-500">Setor</Label>
                        <p className="font-medium">{minute.sector_name}</p>
                      </div>
                    </div>

                    {/* Editable fields */}
                    <div>
                      <Label className="text-slate-500">Decisões</Label>
                      <p className="mt-1 p-3 bg-white border rounded-lg whitespace-pre-wrap">
                        {minute.decisions || <span className="text-slate-400 italic">Não preenchido</span>}
                      </p>
                    </div>

                    <div>
                      <Label className="text-slate-500">Próximos Passos</Label>
                      <p className="mt-1 p-3 bg-white border rounded-lg whitespace-pre-wrap">
                        {minute.next_steps || <span className="text-slate-400 italic">Não preenchido</span>}
                      </p>
                    </div>

                    {minute.action_plan_items?.length > 0 && (
                      <div>
                        <Label className="text-slate-500">Plano de Ação</Label>
                        <div className="mt-2 space-y-2">
                          {minute.action_plan_items.map((item, idx) => (
                            <div key={item.id || idx} className="p-3 bg-white border rounded-lg">
                              <p className="font-medium">{item.action}</p>
                              <div className="flex gap-4 mt-1 text-sm text-slate-500">
                                <span>Responsável: {item.responsible}</span>
                                <span>Prazo: {item.deadline}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Signatures Status */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Signature className="h-5 w-5" />
                      Assinaturas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {minute.participants?.map((p) => (
                        <div key={p.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          <div>
                            <p className="font-medium">{p.name}</p>
                            <p className="text-sm text-slate-500">{p.email}</p>
                          </div>
                          <Badge className={
                            p.signature_status === 'signed' ? 'bg-green-100 text-green-700' :
                            p.signature_status === 'declined' ? 'bg-red-100 text-red-700' :
                            'bg-slate-100 text-slate-700'
                          }>
                            {p.signature_status === 'signed' ? '✓ Assinado' :
                             p.signature_status === 'declined' ? '✗ Recusado' :
                             p.signature_required ? 'Pendente (Obrigatório)' : 'Pendente'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                    
                    {/* Botão para arquivar quando todas as assinaturas estiverem completas */}
                    {minute.status === 'in_signature' && minute.participants?.every(p => 
                      !p.signature_required || p.signature_status === 'signed'
                    ) && (
                      <div className="mt-4 pt-4 border-t">
                        <Button 
                          className="w-full bg-green-600 hover:bg-green-700"
                          onClick={async () => {
                            try {
                              await axios.post(
                                `${API}/api/minutes/company/${companyId}/${minute.id}/archive`,
                                {},
                                { headers: { Authorization: `Bearer ${token}` } }
                              );
                              toast.success('Ata arquivada em evidências!');
                              fetchMeeting();
                            } catch (error) {
                              toast.error(error.response?.data?.detail || 'Erro ao arquivar ata');
                            }
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Arquivar Ata em Evidências
                        </Button>
                      </div>
                    )}
                    
                    {/* Download PDF */}
                    {minute.status === 'archived' && (
                      <div className="mt-4 pt-4 border-t flex gap-3">
                        <Button 
                          variant="outline"
                          className="flex-1"
                          onClick={() => window.open(`${API}/api/minutes/company/${companyId}/${minute.id}/pdf?token=${token}`, '_blank')}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Baixar Ata PDF
                        </Button>
                        <Button 
                          className="flex-1 bg-teal-600 hover:bg-teal-700"
                          onClick={() => navigate('/dashboard/empresa/evidencias')}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Ver em Evidências
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="p-8 text-center">
                <FileText className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 mb-4">Ata ainda não foi gerada</p>
                {meeting.status === 'completed' && (
                  <Button onClick={handleGenerateMinute} disabled={saving}>
                    <FileText className="h-4 w-4 mr-2" />
                    {saving ? 'Gerando...' : 'Gerar Ata'}
                  </Button>
                )}
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Add Participant Modal */}
      <Dialog open={showAddParticipant} onOpenChange={setShowAddParticipant}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adicionar Participante</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Nome *</Label>
              <Input
                value={participantForm.name}
                onChange={(e) => setParticipantForm({ ...participantForm, name: e.target.value })}
                placeholder="Nome completo"
              />
            </div>
            <div>
              <Label>Email *</Label>
              <Input
                type="email"
                value={participantForm.email}
                onChange={(e) => setParticipantForm({ ...participantForm, email: e.target.value })}
                placeholder="email@empresa.com"
              />
            </div>
            <div>
              <Label>Cargo/Função</Label>
              <Input
                value={participantForm.role}
                onChange={(e) => setParticipantForm({ ...participantForm, role: e.target.value })}
                placeholder="Ex: Gerente de TI"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Assinatura Obrigatória</Label>
              <Switch
                checked={participantForm.signature_required}
                onCheckedChange={(v) => setParticipantForm({ ...participantForm, signature_required: v })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddParticipant(false)}>Cancelar</Button>
            <Button onClick={handleAddParticipant}>Adicionar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Minute Modal */}
      <Dialog open={showMinuteEditor} onOpenChange={setShowMinuteEditor}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Ata</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Decisões *</Label>
              <Textarea
                value={minuteForm.decisions}
                onChange={(e) => setMinuteForm({ ...minuteForm, decisions: e.target.value })}
                placeholder="Descreva as decisões tomadas na reunião..."
                rows={4}
              />
            </div>
            <div>
              <Label>Riscos Priorizados</Label>
              <Textarea
                value={minuteForm.prioritized_risks}
                onChange={(e) => setMinuteForm({ ...minuteForm, prioritized_risks: e.target.value })}
                placeholder="Liste os riscos identificados e priorizados..."
                rows={3}
              />
            </div>
            <div>
              <Label>Próximos Passos</Label>
              <Textarea
                value={minuteForm.next_steps}
                onChange={(e) => setMinuteForm({ ...minuteForm, next_steps: e.target.value })}
                placeholder="Descreva os próximos passos a serem executados..."
                rows={3}
              />
            </div>
            <div>
              <Label>Observações</Label>
              <Textarea
                value={minuteForm.observations}
                onChange={(e) => setMinuteForm({ ...minuteForm, observations: e.target.value })}
                placeholder="Observações adicionais..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMinuteEditor(false)}>Cancelar</Button>
            <Button onClick={handleSaveMinute} disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ReuniaoDetalhePage;

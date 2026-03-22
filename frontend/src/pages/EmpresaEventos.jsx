import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Calendar, Plus, Users, MapPin, Clock, QrCode, CheckCircle2,
  Download, Eye, Edit, FileText, Search, Filter, Play, XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = process.env.REACT_APP_BACKEND_URL;

const EVENT_TYPES = [
  { value: 'training', label: 'Treinamento' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'sipat', label: 'SIPAT' },
  { value: 'dds', label: 'DDS' },
  { value: 'meeting', label: 'Reunião' },
  { value: 'awareness', label: 'Palestra' },
  { value: 'other', label: 'Outro' },
];

const STATUS_CONFIG = {
  scheduled: { label: 'Agendado', color: 'bg-blue-500' },
  in_progress: { label: 'Em Andamento', color: 'bg-amber-500' },
  completed: { label: 'Concluído', color: 'bg-green-500' },
  cancelled: { label: 'Cancelado', color: 'bg-gray-500' },
};

function EmpresaEventos() {
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    event_type: 'training',
    description: '',
    scheduled_date: '',
    scheduled_time: '09:00',
    duration_minutes: 60,
    location: '',
    instructor: '',
    max_participants: '',
    requires_attendance: true,
    requires_ata: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/events/list`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEvents(res.data || []);
    } catch (error) {
      toast.error('Erro ao carregar eventos');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async () => {
    if (!formData.title || !formData.scheduled_date || !formData.location) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    try {
      setSaving(true);
      
      // Combine date and time
      const scheduledDateTime = new Date(`${formData.scheduled_date}T${formData.scheduled_time}:00`);
      
      const eventData = {
        title: formData.title,
        event_type: formData.event_type,
        description: formData.description,
        scheduled_date: scheduledDateTime.toISOString(),
        duration_minutes: parseInt(formData.duration_minutes) || 60,
        location: formData.location,
        instructor: formData.instructor || null,
        max_participants: formData.max_participants ? parseInt(formData.max_participants) : null,
        requires_attendance: formData.requires_attendance,
        requires_ata: formData.requires_ata,
      };
      
      const res = await axios.post(`${API}/api/events/create`, eventData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success(`Evento criado! ID Público: ${res.data.public_id}`);
      setShowCreateModal(false);
      resetForm();
      fetchEvents();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar evento');
    } finally {
      setSaving(false);
    }
  };

  const handleCloseEvent = async (eventId) => {
    try {
      await axios.post(`${API}/api/events/${eventId}/close`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Evento encerrado');
      fetchEvents();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao encerrar evento');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      event_type: 'training',
      description: '',
      scheduled_date: '',
      scheduled_time: '09:00',
      duration_minutes: 60,
      location: '',
      instructor: '',
      max_participants: '',
      requires_attendance: true,
      requires_ata: true,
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

  const getCheckInUrl = (publicId) => {
    return `${window.location.origin}/e/${publicId}`;
  };

  const copyCheckInUrl = (publicId) => {
    navigator.clipboard.writeText(getCheckInUrl(publicId));
    toast.success('Link copiado!');
  };

  const filteredEvents = events.filter(event => {
    if (filterStatus !== 'all' && event.status !== filterStatus) return false;
    if (filterType !== 'all' && event.event_type !== filterType) return false;
    if (searchTerm && !event.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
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
                <h1 className="text-xl font-bold text-white">Eventos & Presença</h1>
                <p className="text-sm text-slate-400">Gerencie treinamentos e registre presenças</p>
              </div>
            </div>
            <Button onClick={() => setShowCreateModal(true)} className="bg-teal-600 hover:bg-teal-700">
              <Plus className="h-4 w-4 mr-2" />
              Novo Evento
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
                  <p className="text-2xl font-bold text-white">{events.length}</p>
                  <p className="text-sm text-slate-400">Total</p>
                </div>
                <Calendar className="h-8 w-8 text-slate-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-blue-400">
                    {events.filter(e => e.status === 'scheduled').length}
                  </p>
                  <p className="text-sm text-slate-400">Agendados</p>
                </div>
                <Clock className="h-8 w-8 text-blue-500/50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-amber-400">
                    {events.filter(e => e.status === 'in_progress').length}
                  </p>
                  <p className="text-sm text-slate-400">Em Andamento</p>
                </div>
                <Play className="h-8 w-8 text-amber-500/50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-green-400">
                    {events.filter(e => e.status === 'completed').length}
                  </p>
                  <p className="text-sm text-slate-400">Concluídos</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-500/50" />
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
                    placeholder="Buscar evento..."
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
                  <SelectItem value="scheduled">Agendado</SelectItem>
                  <SelectItem value="in_progress">Em Andamento</SelectItem>
                  <SelectItem value="completed">Concluído</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[150px] bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">Todos Tipos</SelectItem>
                  {EVENT_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Events List */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-0">
            {filteredEvents.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="h-12 w-12 text-slate-500 mx-auto mb-4" />
                <p className="text-slate-400">Nenhum evento encontrado</p>
                <Button onClick={() => setShowCreateModal(true)} className="mt-4 bg-teal-600 hover:bg-teal-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Primeiro Evento
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-700">
                {filteredEvents.map((event) => (
                  <div key={event.id} className="p-4 hover:bg-slate-700/50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-white">{event.title}</h3>
                          <Badge className={`${STATUS_CONFIG[event.status]?.color} text-white text-xs`}>
                            {STATUS_CONFIG[event.status]?.label}
                          </Badge>
                          <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                            {EVENT_TYPES.find(t => t.value === event.event_type)?.label}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-400 mb-2">{event.description}</p>
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(event.scheduled_date)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {event.duration_minutes} min
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {event.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {event.attendance_count || 0} presentes
                          </span>
                          {event.requires_ata && (
                            <span className={`flex items-center gap-1 ${event.has_ata ? 'text-green-400' : 'text-amber-400'}`}>
                              <FileText className="h-3 w-3" />
                              Ata {event.has_ata ? '✓' : 'pendente'}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {event.status !== 'completed' && event.status !== 'cancelled' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedEvent(event);
                              setShowQRModal(true);
                            }}
                            className="border-slate-600 text-slate-300"
                          >
                            <QrCode className="h-4 w-4 mr-1" />
                            QR Code
                          </Button>
                        )}
                        
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedEvent(event);
                            setShowDetailModal(true);
                          }}
                          className="border-slate-600 text-slate-300"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        
                        {event.status === 'in_progress' && (
                          <Button
                            size="sm"
                            onClick={() => handleCloseEvent(event.id)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Encerrar
                          </Button>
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

      {/* Create Event Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Novo Evento</DialogTitle>
            <DialogDescription className="text-slate-400">
              Crie um novo evento, treinamento ou reunião
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-300">Título *</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Treinamento NR-1"
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <div>
                <Label className="text-slate-300">Tipo</Label>
                <Select 
                  value={formData.event_type} 
                  onValueChange={(v) => setFormData({ ...formData, event_type: v })}
                >
                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-700 border-slate-600">
                    {EVENT_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label className="text-slate-300">Descrição</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descreva o evento..."
                rows={2}
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label className="text-slate-300">Data *</Label>
                <Input
                  type="date"
                  value={formData.scheduled_date}
                  onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <div>
                <Label className="text-slate-300">Horário</Label>
                <Input
                  type="time"
                  value={formData.scheduled_time}
                  onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <div>
                <Label className="text-slate-300">Duração (min)</Label>
                <Input
                  type="number"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({ ...formData, duration_minutes: e.target.value })}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-slate-300">Local *</Label>
                <Input
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="Ex: Sala de Reuniões 1"
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <div>
                <Label className="text-slate-300">Instrutor/Responsável</Label>
                <Input
                  value={formData.instructor}
                  onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                  placeholder="Nome do instrutor"
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
            </div>
            
            <div>
              <Label className="text-slate-300">Máximo de Participantes (opcional)</Label>
              <Input
                type="number"
                value={formData.max_participants}
                onChange={(e) => setFormData({ ...formData, max_participants: e.target.value })}
                placeholder="Deixe vazio para ilimitado"
                className="bg-slate-700 border-slate-600 text-white w-32"
              />
            </div>
            
            <div className="bg-slate-700/50 rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-slate-300">Requer Lista de Presença</Label>
                  <p className="text-xs text-slate-500">Habilita check-in via QR Code/Portal</p>
                </div>
                <Switch
                  checked={formData.requires_attendance}
                  onCheckedChange={(v) => setFormData({ ...formData, requires_attendance: v })}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-slate-300">Requer Ata</Label>
                  <p className="text-xs text-slate-500">Obrigatório anexar ata para encerrar</p>
                </div>
                <Switch
                  checked={formData.requires_ata}
                  onCheckedChange={(v) => setFormData({ ...formData, requires_ata: v })}
                />
              </div>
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
              onClick={handleCreateEvent}
              disabled={saving}
              className="bg-teal-600 hover:bg-teal-700"
            >
              {saving ? 'Salvando...' : 'Criar Evento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* QR Code Modal */}
      <Dialog open={showQRModal} onOpenChange={setShowQRModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">Check-in do Evento</DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedEvent?.title}
            </DialogDescription>
          </DialogHeader>
          
          {selectedEvent && (
            <div className="space-y-4">
              <div className="bg-white rounded-lg p-4 flex items-center justify-center">
                <div className="text-center">
                  <QrCode className="h-32 w-32 text-slate-800 mx-auto" />
                  <p className="text-sm text-slate-600 mt-2">ID: {selectedEvent.public_id}</p>
                </div>
              </div>
              
              <div className="bg-slate-700/50 rounded-lg p-4">
                <p className="text-sm text-slate-400 mb-2">Link de Check-in:</p>
                <div className="flex items-center gap-2">
                  <Input
                    value={getCheckInUrl(selectedEvent.public_id)}
                    readOnly
                    className="bg-slate-600 border-slate-500 text-white text-sm"
                  />
                  <Button
                    size="sm"
                    onClick={() => copyCheckInUrl(selectedEvent.public_id)}
                    className="bg-teal-600 hover:bg-teal-700"
                  >
                    Copiar
                  </Button>
                </div>
              </div>
              
              <div className="text-center text-sm text-slate-400">
                <p>Compartilhe este link ou QR Code para os colaboradores</p>
                <p>realizarem o check-in de presença.</p>
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowQRModal(false)}
              className="border-slate-600 text-slate-300"
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">{selectedEvent?.title}</DialogTitle>
          </DialogHeader>
          
          {selectedEvent && (
            <Tabs defaultValue="info" className="space-y-4">
              <TabsList className="bg-slate-700">
                <TabsTrigger value="info" className="data-[state=active]:bg-teal-600">Informações</TabsTrigger>
                <TabsTrigger value="attendance" className="data-[state=active]:bg-teal-600">
                  Presença ({selectedEvent.attendance?.length || 0})
                </TabsTrigger>
                <TabsTrigger value="attachments" className="data-[state=active]:bg-teal-600">
                  Anexos ({selectedEvent.attachments?.length || 0})
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="info">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Badge className={`${STATUS_CONFIG[selectedEvent.status]?.color} text-white`}>
                      {STATUS_CONFIG[selectedEvent.status]?.label}
                    </Badge>
                    <Badge variant="outline" className="border-slate-600 text-slate-400">
                      {EVENT_TYPES.find(t => t.value === selectedEvent.event_type)?.label}
                    </Badge>
                  </div>
                  
                  <div className="bg-slate-700/50 rounded-lg p-4">
                    <p className="text-slate-300">{selectedEvent.description || 'Sem descrição'}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-400">Data:</span>
                      <span className="text-white ml-2">{formatDate(selectedEvent.scheduled_date)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Duração:</span>
                      <span className="text-white ml-2">{selectedEvent.duration_minutes} min</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Local:</span>
                      <span className="text-white ml-2">{selectedEvent.location}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Instrutor:</span>
                      <span className="text-white ml-2">{selectedEvent.instructor || '-'}</span>
                    </div>
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="attendance">
                <div className="bg-slate-700/50 rounded-lg divide-y divide-slate-600">
                  {!selectedEvent.attendance || selectedEvent.attendance.length === 0 ? (
                    <p className="p-4 text-center text-slate-400">Nenhuma presença registrada</p>
                  ) : (
                    selectedEvent.attendance.map((att) => (
                      <div key={att.id} className="p-3 flex items-center justify-between">
                        <div>
                          <p className="text-white">{att.colaborador_name}</p>
                          <p className="text-sm text-slate-400">{att.colaborador_email}</p>
                        </div>
                        <div className="text-right">
                          <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                            {att.check_in_method}
                          </Badge>
                          <p className="text-xs text-slate-500 mt-1">{formatDate(att.check_in_at)}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="attachments">
                <div className="bg-slate-700/50 rounded-lg divide-y divide-slate-600">
                  {!selectedEvent.attachments || selectedEvent.attachments.length === 0 ? (
                    <p className="p-4 text-center text-slate-400">Nenhum anexo</p>
                  ) : (
                    selectedEvent.attachments.map((att) => (
                      <div key={att.id} className="p-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-slate-400" />
                          <span className="text-white">{att.filename}</span>
                          <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                            {att.file_type}
                          </Badge>
                        </div>
                        <span className="text-xs text-slate-500">{formatDate(att.uploaded_at)}</span>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
            </Tabs>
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

export default EmpresaEventos;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, Plus, Calendar, Users, Clock, CheckCircle2, 
  AlertTriangle, Download, Pencil, Trash2, Eye, Loader2,
  ArrowLeft, Search, Filter, BookOpen, GraduationCap,
  Play, Video, Award, FileSignature, QrCode, UserCheck,
  Upload, FolderOpen, Clipboard
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

// Types and categories
const ATA_TYPES = [
  { value: 'reuniao', label: 'Reunião', icon: Users },
  { value: 'treinamento', label: 'Treinamento', icon: GraduationCap },
  { value: 'sipat', label: 'SIPAT', icon: Award },
  { value: 'dds', label: 'DDS', icon: FileText },
  { value: 'comite', label: 'Comitê SST', icon: Users },
  { value: 'auditoria', label: 'Auditoria Interna', icon: Eye },
];

const STATUS_CONFIG = {
  draft: { label: 'Rascunho', color: 'bg-slate-600', icon: Pencil },
  open: { label: 'Em Andamento', color: 'bg-blue-600', icon: Clock },
  pending_signature: { label: 'Aguardando Assinatura', color: 'bg-amber-600', icon: FileSignature },
  signed: { label: 'Assinada', color: 'bg-green-600', icon: CheckCircle2 },
};

export default function EmpresaAtasReuniao() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [activeTab, setActiveTab] = useState('atas');
  const [loading, setLoading] = useState(true);
  const [atas, setAtas] = useState([]);
  const [trainings, setTrainings] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // create, edit, view, sign, qrcode, import
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [saving, setSaving] = useState(false);
  
  // QR Code and Import states
  const [qrCodeData, setQrCodeData] = useState(null);
  const [collaborators, setCollaborators] = useState([]);
  const [selectedCollaborators, setSelectedCollaborators] = useState([]);
  const [loadingCollaborators, setLoadingCollaborators] = useState(false);
  const [generatingDossier, setGeneratingDossier] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    ata_type: 'reuniao',
    date: new Date().toISOString().split('T')[0],
    time: '09:00',
    location: '',
    duration_minutes: 60,
    description: '',
    objectives: '',
    participants: [],
    topics_discussed: '',
    decisions: '',
    action_items: '',
    next_meeting: '',
    attachments: [],
  });

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (tenantId && token) {
      loadData();
    }
  }, [tenantId, token]);

  const loadCollaborators = async () => {
    setLoadingCollaborators(true);
    try {
      const res = await axios.get(`${API}/api/evidencias/collaborators/${tenantId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCollaborators(res.data || []);
    } catch (error) {
      console.error('Error loading collaborators:', error);
      // Demo data
      setCollaborators([
        { id: '1', name: 'Maria Silva', email: 'maria@empresa.com', sector: 'RH' },
        { id: '2', name: 'João Santos', email: 'joao@empresa.com', sector: 'Produção' },
        { id: '3', name: 'Ana Costa', email: 'ana@empresa.com', sector: 'Administrativo' },
        { id: '4', name: 'Carlos Oliveira', email: 'carlos@empresa.com', sector: 'TI' },
        { id: '5', name: 'Fernanda Lima', email: 'fernanda@empresa.com', sector: 'Comercial' },
      ]);
    } finally {
      setLoadingCollaborators(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [atasRes, trainingsRes] = await Promise.all([
        axios.get(`${API}/api/evidencias/atas/${tenantId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/api/evidencias/training-sessions/${tenantId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      setAtas(atasRes.data || []);
      setTrainings(trainingsRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
      // Use mock data for demo
      setAtas([
        {
          id: '1',
          title: 'Reunião Mensal de SST',
          ata_type: 'reuniao',
          date: '2026-01-15',
          time: '14:00',
          location: 'Sala de Reuniões',
          duration_minutes: 90,
          status: 'signed',
          participants_count: 8,
          signed_at: '2026-01-15T16:30:00Z',
          signed_by: 'Maria Silva'
        },
        {
          id: '2',
          title: 'DDS - Saúde Mental no Trabalho',
          ata_type: 'dds',
          date: '2026-01-20',
          time: '07:30',
          location: 'Chão de Fábrica',
          duration_minutes: 15,
          status: 'signed',
          participants_count: 25,
          signed_at: '2026-01-20T07:50:00Z',
          signed_by: 'João Santos'
        },
        {
          id: '3',
          title: 'Treinamento NR-1 - Gestores',
          ata_type: 'treinamento',
          date: '2026-01-28',
          time: '09:00',
          location: 'Auditório',
          duration_minutes: 120,
          status: 'pending_signature',
          participants_count: 12,
        },
        {
          id: '4',
          title: 'Comitê de SST - Fevereiro',
          ata_type: 'comite',
          date: '2026-02-05',
          time: '10:00',
          location: 'Sala de Reuniões',
          duration_minutes: 60,
          status: 'draft',
          participants_count: 0,
        }
      ]);
      setTrainings([]);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setModalMode('create');
    setSelectedItem(null);
    setFormData({
      title: '',
      ata_type: 'reuniao',
      date: new Date().toISOString().split('T')[0],
      time: '09:00',
      location: '',
      duration_minutes: 60,
      description: '',
      objectives: '',
      participants: [],
      topics_discussed: '',
      decisions: '',
      action_items: '',
      next_meeting: '',
      attachments: [],
    });
    setShowModal(true);
  };

  const openViewModal = (item) => {
    setModalMode('view');
    setSelectedItem(item);
    setShowModal(true);
  };

  const openSignModal = (item) => {
    setModalMode('sign');
    setSelectedItem(item);
    setShowModal(true);
  };

  const openQRCodeModal = async (item) => {
    setSelectedItem(item);
    setModalMode('qrcode');
    setShowModal(true);
    
    try {
      const res = await axios.get(`${API}/api/evidencias/atas/${item.id}/qrcode`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setQrCodeData(res.data);
    } catch (error) {
      console.error('Error generating QR code:', error);
      // Demo data
      setQrCodeData({
        qrcode: null,
        checkin_url: `${window.location.origin}/checkin/${item.id}`,
        ata_title: item.title
      });
    }
  };

  const openImportModal = async (item) => {
    setSelectedItem(item);
    setModalMode('import');
    setSelectedCollaborators([]);
    setShowModal(true);
    await loadCollaborators();
  };

  const handleImportParticipants = async () => {
    if (selectedCollaborators.length === 0) {
      toast.error('Selecione pelo menos um participante');
      return;
    }

    setSaving(true);
    try {
      const participants = collaborators.filter(c => selectedCollaborators.includes(c.id));
      await axios.post(`${API}/api/evidencias/atas/${selectedItem.id}/import-participants`, {
        participants: participants
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success(`${selectedCollaborators.length} participantes importados!`);
      setShowModal(false);
      loadData();
    } catch (error) {
      console.error('Error importing:', error);
      // Demo mode
      const updated = atas.map(a => 
        a.id === selectedItem.id 
          ? { ...a, participants_count: (a.participants_count || 0) + selectedCollaborators.length }
          : a
      );
      setAtas(updated);
      toast.success(`${selectedCollaborators.length} participantes importados! (Demo)`);
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  const generateDossier = async () => {
    setGeneratingDossier(true);
    try {
      const response = await axios.get(`${API}/api/evidencias/dossie/${tenantId}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `dossie_conformidade_${new Date().toISOString().split('T')[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Dossiê de Conformidade gerado!');
    } catch (error) {
      console.error('Error generating dossier:', error);
      toast.info('Dossiê será gerado em breve (Demo)');
    } finally {
      setGeneratingDossier(false);
    }
  };

  const handleSave = async () => {
    if (!formData.title || !formData.date) {
      toast.error('Preencha o título e a data');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        tenant_id: tenantId,
        status: 'draft',
        created_by: user.id,
        created_by_name: user.name || user.email,
      };

      await axios.post(`${API}/api/evidencias/atas`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success('Ata criada com sucesso!');
      setShowModal(false);
      loadData();
    } catch (error) {
      console.error('Error saving:', error);
      // Demo mode - just add to local state
      const newAta = {
        id: String(atas.length + 1),
        ...formData,
        status: 'draft',
        participants_count: 0,
      };
      setAtas([newAta, ...atas]);
      toast.success('Ata criada com sucesso! (Demo)');
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSign = async () => {
    if (!selectedItem) return;

    setSaving(true);
    try {
      await axios.post(`${API}/api/evidencias/atas/${selectedItem.id}/sign`, {
        signed_by: user.name || user.email,
        signed_by_id: user.id,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success('Ata assinada digitalmente!');
      setShowModal(false);
      loadData();
    } catch (error) {
      console.error('Error signing:', error);
      // Demo mode
      const updated = atas.map(a => 
        a.id === selectedItem.id 
          ? { ...a, status: 'signed', signed_at: new Date().toISOString(), signed_by: user.name || user.email }
          : a
      );
      setAtas(updated);
      toast.success('Ata assinada digitalmente! (Demo)');
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePDF = async (item) => {
    try {
      // Primeiro, criar o documento em Documentos em Trânsito
      const docResponse = await axios.post(`${API}/api/documentos-transito/criar-de-ata`, {
        ata_id: item.id,
        titulo: item.title,
        tipo: item.ata_type,
        conteudo: item.content,
        data_reuniao: item.date,
        participantes: item.participants || [],
        setor: item.sector_name || item.sector
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Ata registrada em Documentos em Trânsito para assinatura');
      
      // Depois, baixar o PDF
      const response = await axios.get(`${API}/api/evidencias/atas/${item.id}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });
      
      const nomeArquivo = `${new Date().toISOString().split('T')[0]}__ATA-${item.ata_type?.toUpperCase() || 'REUNIAO'}__${item.sector_name || 'GERAL'}__${item.id.slice(0,8)}.pdf`;
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', nomeArquivo);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      // Fallback: tentar baixar PDF mesmo se não criar em Documentos em Trânsito
      try {
        const response = await axios.get(`${API}/api/evidencias/atas/${item.id}/pdf`, {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `ata_${item.id}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        toast.info('PDF baixado. Nota: Documento não foi enviado para Documentos em Trânsito.');
      } catch (e) {
        toast.error('Erro ao gerar PDF da ata');
      }
    }
  };

  const filteredAtas = atas.filter(ata => {
    const matchesSearch = ata.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || ata.ata_type === filterType;
    return matchesSearch && matchesType;
  });

  const stats = {
    total: atas.length,
    signed: atas.filter(a => a.status === 'signed').length,
    pending: atas.filter(a => a.status === 'pending_signature').length,
    draft: atas.filter(a => a.status === 'draft').length,
  };

  return (
    <div className="min-h-screen bg-slate-900 p-4 lg:p-8">
      <div className="max-w-7xl mx-auto">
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
                <FileText className="h-6 w-6 text-teal-400" />
                Atas e Treinamentos
              </h1>
              <p className="text-slate-400 text-sm">
                Registros com assinatura digital para auditoria
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={generateDossier} 
              variant="outline" 
              className="border-purple-500 text-purple-400 hover:bg-purple-500/20"
              disabled={generatingDossier}
            >
              {generatingDossier ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FolderOpen className="h-4 w-4 mr-2" />}
              Dossiê de Conformidade
            </Button>
            <Button onClick={openCreateModal} className="bg-teal-600 hover:bg-teal-700">
              <Plus className="h-4 w-4 mr-2" />
              Nova Ata
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Total</p>
                  <p className="text-2xl font-bold text-white">{stats.total}</p>
                </div>
                <FileText className="h-8 w-8 text-slate-600" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Assinadas</p>
                  <p className="text-2xl font-bold text-green-400">{stats.signed}</p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Aguardando</p>
                  <p className="text-2xl font-bold text-amber-400">{stats.pending}</p>
                </div>
                <FileSignature className="h-8 w-8 text-amber-600" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Rascunhos</p>
                  <p className="text-2xl font-bold text-slate-300">{stats.draft}</p>
                </div>
                <Pencil className="h-8 w-8 text-slate-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar atas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700 text-white"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            <Button
              variant={filterType === 'all' ? 'default' : 'outline'}
              onClick={() => setFilterType('all')}
              className={filterType === 'all' ? 'bg-teal-600' : 'border-slate-600 text-white'}
              size="sm"
            >
              Todos
            </Button>
            {ATA_TYPES.map(type => (
              <Button
                key={type.value}
                variant={filterType === type.value ? 'default' : 'outline'}
                onClick={() => setFilterType(type.value)}
                className={filterType === type.value ? 'bg-teal-600' : 'border-slate-600 text-white'}
                size="sm"
              >
                <type.icon className="h-4 w-4 mr-1" />
                {type.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Atas List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
          </div>
        ) : filteredAtas.length === 0 ? (
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-12 text-center">
              <FileText className="h-12 w-12 text-slate-600 mx-auto mb-4" />
              <h3 className="text-white font-medium mb-2">Nenhuma ata encontrada</h3>
              <p className="text-slate-400 mb-4">
                Crie sua primeira ata de reunião ou treinamento.
              </p>
              <Button onClick={openCreateModal} className="bg-teal-600 hover:bg-teal-700">
                <Plus className="h-4 w-4 mr-2" />
                Nova Ata
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredAtas.map((ata) => {
              const typeConfig = ATA_TYPES.find(t => t.value === ata.ata_type) || ATA_TYPES[0];
              const statusConfig = STATUS_CONFIG[ata.status] || STATUS_CONFIG.draft;
              const TypeIcon = typeConfig.icon;
              const StatusIcon = statusConfig.icon;

              return (
                <Card key={ata.id} className="bg-slate-800 border-slate-700 hover:border-slate-600 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="bg-slate-700 p-3 rounded-lg">
                          <TypeIcon className="h-6 w-6 text-teal-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-white font-medium">{ata.title}</h3>
                            <Badge className={statusConfig.color}>
                              <StatusIcon className="h-3 w-3 mr-1" />
                              {statusConfig.label}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-slate-400">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(ata.date).toLocaleDateString('pt-BR')}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {ata.time} ({ata.duration_minutes} min)
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {ata.participants_count} participantes
                            </span>
                            {ata.signed_by && (
                              <span className="flex items-center gap-1 text-green-400">
                                <FileSignature className="h-3 w-3" />
                                Assinado por {ata.signed_by}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openViewModal(ata)}
                          className="text-slate-400 hover:text-white"
                          title="Ver detalhes"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {ata.status !== 'signed' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openQRCodeModal(ata)}
                              className="text-slate-400 hover:text-white"
                              title="QR Code de presença"
                            >
                              <QrCode className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openImportModal(ata)}
                              className="text-slate-400 hover:text-white"
                              title="Importar participantes"
                            >
                              <Upload className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        {ata.status === 'signed' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleGeneratePDF(ata)}
                            className="text-slate-400 hover:text-white"
                            title="Baixar PDF"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        )}
                        {ata.status === 'pending_signature' && (
                          <Button
                            size="sm"
                            onClick={() => openSignModal(ata)}
                            className="bg-amber-600 hover:bg-amber-700"
                          >
                            <FileSignature className="h-4 w-4 mr-1" />
                            Assinar
                          </Button>
                        )}
                        {ata.status === 'draft' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-slate-600 text-white"
                          >
                            <Pencil className="h-4 w-4 mr-1" />
                            Editar
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Create/Edit Modal */}
        <Dialog open={showModal && modalMode === 'create'} onOpenChange={setShowModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <FileText className="h-5 w-5 text-teal-400" />
                Nova Ata
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Crie uma ata de reunião, treinamento ou evento.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <Label className="text-slate-300">Tipo *</Label>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {ATA_TYPES.map(type => (
                    <button
                      key={type.value}
                      onClick={() => setFormData({...formData, ata_type: type.value})}
                      className={`p-3 rounded-lg border text-center transition-all ${
                        formData.ata_type === type.value
                          ? 'bg-teal-600 border-teal-500 text-white'
                          : 'bg-slate-700 border-slate-600 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <type.icon className="h-5 w-5 mx-auto mb-1" />
                      <span className="text-sm">{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-slate-300">Título *</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white"
                  placeholder="Ex: Reunião Mensal de SST"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-300">Data *</Label>
                  <Input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
                <div>
                  <Label className="text-slate-300">Horário</Label>
                  <Input
                    type="time"
                    value={formData.time}
                    onChange={(e) => setFormData({...formData, time: e.target.value})}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-300">Local</Label>
                  <Input
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    className="bg-slate-700 border-slate-600 text-white"
                    placeholder="Sala de Reuniões"
                  />
                </div>
                <div>
                  <Label className="text-slate-300">Duração (min)</Label>
                  <Input
                    type="number"
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({...formData, duration_minutes: parseInt(e.target.value)})}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
              </div>

              <div>
                <Label className="text-slate-300">Objetivos</Label>
                <Textarea
                  value={formData.objectives}
                  onChange={(e) => setFormData({...formData, objectives: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white"
                  rows={3}
                  placeholder="Descreva os objetivos da reunião/treinamento..."
                />
              </div>

              <div>
                <Label className="text-slate-300">Pautas Discutidas</Label>
                <Textarea
                  value={formData.topics_discussed}
                  onChange={(e) => setFormData({...formData, topics_discussed: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white"
                  rows={4}
                  placeholder="Liste os tópicos abordados..."
                />
              </div>

              <div>
                <Label className="text-slate-300">Decisões e Encaminhamentos</Label>
                <Textarea
                  value={formData.decisions}
                  onChange={(e) => setFormData({...formData, decisions: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white"
                  rows={3}
                  placeholder="Registre as decisões tomadas..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowModal(false)} className="border-slate-600 text-white">
                Cancelar
              </Button>
              <Button onClick={handleSave} className="bg-teal-600 hover:bg-teal-700" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                Criar Ata
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Sign Modal */}
        <Dialog open={showModal && modalMode === 'sign'} onOpenChange={setShowModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-md">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <FileSignature className="h-5 w-5 text-amber-400" />
                Assinar Ata Digitalmente
              </DialogTitle>
            </DialogHeader>

            {selectedItem && (
              <div className="py-4 space-y-4">
                <div className="bg-slate-900/50 rounded-xl p-4">
                  <h4 className="text-white font-medium mb-2">{selectedItem.title}</h4>
                  <div className="text-sm text-slate-400 space-y-1">
                    <p>Data: {new Date(selectedItem.date).toLocaleDateString('pt-BR')}</p>
                    <p>Participantes: {selectedItem.participants_count}</p>
                  </div>
                </div>

                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-amber-200">
                      <p className="font-medium mb-1">Ao assinar, você declara que:</p>
                      <ul className="list-disc list-inside space-y-1 text-amber-300">
                        <li>As informações registradas são verdadeiras</li>
                        <li>Os participantes listados estiveram presentes</li>
                        <li>O conteúdo representa fielmente o que foi discutido</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="text-center text-slate-400 text-sm">
                  Assinando como: <span className="text-white font-medium">{user?.name || user?.email}</span>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowModal(false)} className="border-slate-600 text-white">
                Cancelar
              </Button>
              <Button onClick={handleSign} className="bg-amber-600 hover:bg-amber-700" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileSignature className="h-4 w-4 mr-2" />}
                Assinar Digitalmente
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* View Modal */}
        <Dialog open={showModal && modalMode === 'view'} onOpenChange={setShowModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <Eye className="h-5 w-5 text-teal-400" />
                Detalhes da Ata
              </DialogTitle>
            </DialogHeader>

            {selectedItem && (
              <div className="py-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl text-white font-medium">{selectedItem.title}</h3>
                  <Badge className={STATUS_CONFIG[selectedItem.status]?.color}>
                    {STATUS_CONFIG[selectedItem.status]?.label}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="bg-slate-900/50 rounded-lg p-3">
                    <p className="text-slate-400">Data</p>
                    <p className="text-white">{new Date(selectedItem.date).toLocaleDateString('pt-BR')} às {selectedItem.time}</p>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-3">
                    <p className="text-slate-400">Local</p>
                    <p className="text-white">{selectedItem.location || '-'}</p>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-3">
                    <p className="text-slate-400">Duração</p>
                    <p className="text-white">{selectedItem.duration_minutes} minutos</p>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-3">
                    <p className="text-slate-400">Participantes</p>
                    <p className="text-white">{selectedItem.participants_count}</p>
                  </div>
                </div>

                {selectedItem.signed_at && (
                  <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-400" />
                      <div>
                        <p className="text-green-400 font-medium">Assinada Digitalmente</p>
                        <p className="text-green-300 text-sm">
                          Por {selectedItem.signed_by} em {new Date(selectedItem.signed_at).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowModal(false)} className="border-slate-600 text-white">
                Fechar
              </Button>
              {selectedItem?.status === 'signed' && (
                <Button onClick={() => handleGeneratePDF(selectedItem)} className="bg-teal-600 hover:bg-teal-700">
                  <Download className="h-4 w-4 mr-2" />
                  Baixar PDF
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* QR Code Modal */}
        <Dialog open={showModal && modalMode === 'qrcode'} onOpenChange={setShowModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-md">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <QrCode className="h-5 w-5 text-teal-400" />
                QR Code de Presença
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Participantes podem escanear para registrar presença
              </DialogDescription>
            </DialogHeader>

            {selectedItem && (
              <div className="py-4 space-y-4">
                <div className="bg-slate-900/50 rounded-xl p-4 text-center">
                  <h4 className="text-white font-medium mb-4">{selectedItem.title}</h4>
                  
                  {qrCodeData?.qrcode ? (
                    <img 
                      src={qrCodeData.qrcode} 
                      alt="QR Code" 
                      className="mx-auto w-48 h-48 bg-white rounded-lg p-2"
                    />
                  ) : (
                    <div className="w-48 h-48 bg-slate-700 rounded-lg mx-auto flex items-center justify-center">
                      <QrCode className="h-20 w-20 text-slate-500" />
                    </div>
                  )}
                  
                  <p className="text-slate-400 text-sm mt-4">
                    URL de check-in:
                  </p>
                  <code className="text-xs text-teal-400 bg-slate-900 px-2 py-1 rounded block mt-1 break-all">
                    {qrCodeData?.checkin_url || `${window.location.origin}/checkin/${selectedItem.id}`}
                  </code>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 border-slate-600 text-white"
                    onClick={() => {
                      navigator.clipboard.writeText(qrCodeData?.checkin_url || `${window.location.origin}/checkin/${selectedItem.id}`);
                      toast.success('Link copiado!');
                    }}
                  >
                    <Clipboard className="h-4 w-4 mr-2" />
                    Copiar Link
                  </Button>
                  {qrCodeData?.qrcode && (
                    <Button
                      variant="outline"
                      className="flex-1 border-slate-600 text-white"
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = qrCodeData.qrcode;
                        link.download = `qrcode_${selectedItem.id}.png`;
                        link.click();
                      }}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Baixar QR
                    </Button>
                  )}
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowModal(false)} className="border-slate-600 text-white">
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Import Participants Modal */}
        <Dialog open={showModal && modalMode === 'import'} onOpenChange={setShowModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <Upload className="h-5 w-5 text-teal-400" />
                Importar Participantes
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Selecione colaboradores para adicionar à lista de presença
              </DialogDescription>
            </DialogHeader>

            <div className="py-4">
              {loadingCollaborators ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-teal-400" />
                </div>
              ) : collaborators.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">Nenhum colaborador encontrado</p>
                </div>
              ) : (
                <>
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm text-slate-400">
                      {selectedCollaborators.length} selecionado(s)
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (selectedCollaborators.length === collaborators.length) {
                          setSelectedCollaborators([]);
                        } else {
                          setSelectedCollaborators(collaborators.map(c => c.id));
                        }
                      }}
                      className="text-teal-400"
                    >
                      {selectedCollaborators.length === collaborators.length ? 'Desmarcar todos' : 'Selecionar todos'}
                    </Button>
                  </div>
                  
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {collaborators.map(collab => (
                      <div
                        key={collab.id}
                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                          selectedCollaborators.includes(collab.id)
                            ? 'bg-teal-500/20 border border-teal-500/50'
                            : 'bg-slate-900/50 hover:bg-slate-700/50'
                        }`}
                        onClick={() => {
                          if (selectedCollaborators.includes(collab.id)) {
                            setSelectedCollaborators(prev => prev.filter(id => id !== collab.id));
                          } else {
                            setSelectedCollaborators(prev => [...prev, collab.id]);
                          }
                        }}
                      >
                        <Checkbox
                          checked={selectedCollaborators.includes(collab.id)}
                          className="border-slate-500"
                        />
                        <div className="flex-1">
                          <p className="text-white font-medium">{collab.name}</p>
                          <p className="text-slate-400 text-sm">{collab.email} • {collab.sector}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowModal(false)} className="border-slate-600 text-white">
                Cancelar
              </Button>
              <Button 
                onClick={handleImportParticipants} 
                className="bg-teal-600 hover:bg-teal-700"
                disabled={saving || selectedCollaborators.length === 0}
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <UserCheck className="h-4 w-4 mr-2" />}
                Importar {selectedCollaborators.length > 0 && `(${selectedCollaborators.length})`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

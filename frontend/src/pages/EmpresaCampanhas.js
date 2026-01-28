import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { 
  Plus, Play, Pause, CheckCircle2, Clock, Users, BarChart3,
  ChevronRight, Copy, QrCode, ExternalLink, Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

const API = process.env.REACT_APP_BACKEND_URL;

function EmpresaCampanhas() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState([]);
  const [companyId, setCompanyId] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showLinksModal, setShowLinksModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [structure, setStructure] = useState({ departments: [], shifts: [] });
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    description: '',
    start_date: '',
    end_date: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const meRes = await axios.get(`${API}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (meRes.data.empresa_id) {
        setCompanyId(meRes.data.empresa_id);
        
        const [campaignsRes, structureRes] = await Promise.all([
          axios.get(`${API}/api/nr1/company/${meRes.data.empresa_id}/campaigns`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get(`${API}/api/nr1/company/${meRes.data.empresa_id}/structure`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);
        
        setCampaigns(campaignsRes.data);
        setStructure(structureRes.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar campanhas');
    } finally {
      setLoading(false);
    }
  };

  const createCampaign = async () => {
    if (!newCampaign.name.trim()) {
      toast.error('Digite o nome da campanha');
      return;
    }

    try {
      await axios.post(
        `${API}/api/nr1/company/${companyId}/campaigns`,
        newCampaign,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Campanha criada!');
      setShowNewModal(false);
      setNewCampaign({ name: '', description: '', start_date: '', end_date: '' });
      fetchData();
    } catch (error) {
      toast.error('Erro ao criar campanha');
    }
  };

  const updateStatus = async (campaignId, status) => {
    try {
      await axios.put(
        `${API}/api/nr1/campaigns/${campaignId}/status?status=${status}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Campanha ${status === 'open' ? 'aberta' : status === 'closed' ? 'fechada' : 'pausada'}!`);
      fetchData();
    } catch (error) {
      toast.error('Erro ao atualizar status');
    }
  };

  const openLinksModal = (campaign) => {
    setSelectedCampaign(campaign);
    setShowLinksModal(true);
  };

  const copyLink = (link) => {
    navigator.clipboard.writeText(link);
    toast.success('Link copiado!');
  };

  const copyWhatsApp = (message) => {
    navigator.clipboard.writeText(message);
    toast.success('Mensagem WhatsApp copiada!');
  };

  const getPublicSurveyUrl = () => {
    if (!selectedCampaign?.token) return '';
    return `${window.location.origin}/responder/${selectedCampaign.token}`;
  };

  const getKioskUrl = () => {
    return `${window.location.origin}/nr1/kiosk/${companyId}/${selectedCampaign?.id}`;
  };

  const getGroupLink = (deptId, shiftId) => {
    let url = `${window.location.origin}/nr1/survey/${companyId}/${selectedCampaign?.id}?`;
    if (deptId) url += `departmentId=${deptId}&`;
    if (shiftId) url += `shiftId=${shiftId}`;
    return url;
  };

  const getQRCodeUrl = (link) => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(link)}`;
  };

  const statusConfig = {
    draft: { label: 'Rascunho', color: 'bg-slate-100 text-slate-700', icon: Clock },
    open: { label: 'Aberta', color: 'bg-green-100 text-green-700', icon: Play },
    closed: { label: 'Encerrada', color: 'bg-blue-100 text-blue-700', icon: CheckCircle2 }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  // Check if structure is configured
  const isConfigured = structure.departments?.length > 0 && structure.shifts?.length > 0;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/empresa" className="text-slate-500 hover:text-slate-700">
                ← Voltar
              </Link>
              <h1 className="text-xl font-bold text-slate-900">Campanhas NR-1</h1>
            </div>
            {isConfigured && (
              <Button onClick={() => setShowNewModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Nova Campanha
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Configuration Warning */}
        {!isConfigured && (
          <Card className="mb-6 border-yellow-200 bg-yellow-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <Clock className="w-8 h-8 text-yellow-600" />
                <div>
                  <h3 className="font-semibold text-yellow-800">Configure sua empresa primeiro</h3>
                  <p className="text-yellow-700 text-sm">
                    Você precisa cadastrar pelo menos um setor e um turno antes de criar campanhas.
                  </p>
                </div>
                <Link to="/empresa/configuracoes" className="ml-auto">
                  <Button variant="outline" className="border-yellow-600 text-yellow-700 hover:bg-yellow-100">
                    Configurar Empresa
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Campaigns List */}
        {campaigns.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Nenhuma campanha criada</h3>
              <p className="text-slate-500 mb-6">
                Crie sua primeira campanha para começar a coletar avaliações.
              </p>
              {isConfigured && (
                <Button onClick={() => setShowNewModal(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeira Campanha
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {campaigns.map((campaign) => {
              const status = statusConfig[campaign.status];
              const StatusIcon = status.icon;
              
              return (
                <Card key={campaign.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-lg ${status.color}`}>
                          <StatusIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">{campaign.name}</h3>
                          <div className="flex items-center gap-4 text-sm text-slate-500">
                            <span className={`px-2 py-0.5 rounded-full text-xs ${status.color}`}>
                              {status.label}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {campaign.response_count || 0} respostas
                            </span>
                            {campaign.start_date && (
                              <span>Início: {new Date(campaign.start_date).toLocaleDateString('pt-BR')}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {campaign.status === 'draft' && (
                          <Button
                            size="sm"
                            onClick={() => updateStatus(campaign.id, 'open')}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Play className="w-4 h-4 mr-1" />
                            Abrir
                          </Button>
                        )}
                        {campaign.status === 'open' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openLinksModal(campaign)}
                            >
                              <QrCode className="w-4 h-4 mr-1" />
                              Links
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus(campaign.id, 'closed')}
                            >
                              <Pause className="w-4 h-4 mr-1" />
                              Encerrar
                            </Button>
                          </>
                        )}
                        {campaign.response_count > 0 && (
                          <Link to={`/empresa/nr1/resultados/${campaign.id}`}>
                            <Button size="sm" variant="outline">
                              <BarChart3 className="w-4 h-4 mr-1" />
                              Resultados
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* New Campaign Modal */}
      <Dialog open={showNewModal} onOpenChange={setShowNewModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Campanha de Avaliação</DialogTitle>
            <DialogDescription>
              Crie uma nova rodada de avaliação NR-1 Psicossocial
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="name">Nome da Campanha *</Label>
              <Input
                id="name"
                placeholder="Ex: Rodada Janeiro 2026"
                value={newCampaign.name}
                onChange={(e) => setNewCampaign({...newCampaign, name: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="description">Descrição (opcional)</Label>
              <Input
                id="description"
                placeholder="Descrição da campanha"
                value={newCampaign.description}
                onChange={(e) => setNewCampaign({...newCampaign, description: e.target.value})}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="start_date">Data Início</Label>
                <Input
                  id="start_date"
                  type="date"
                  value={newCampaign.start_date}
                  onChange={(e) => setNewCampaign({...newCampaign, start_date: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="end_date">Data Fim</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={newCampaign.end_date}
                  onChange={(e) => setNewCampaign({...newCampaign, end_date: e.target.value})}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewModal(false)}>Cancelar</Button>
            <Button onClick={createCampaign}>Criar Campanha</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Links Modal */}
      <Dialog open={showLinksModal} onOpenChange={setShowLinksModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Links para Coleta de Respostas</DialogTitle>
            <DialogDescription>
              Use estes links para coletar respostas anônimas dos colaboradores
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Kiosk Link */}
            <div className="bg-teal-50 p-4 rounded-lg">
              <h4 className="font-semibold text-teal-800 mb-2 flex items-center gap-2">
                <QrCode className="w-4 h-4" />
                Modo Kiosk (Recomendado)
              </h4>
              <p className="text-sm text-teal-600 mb-3">
                Ideal para totem ou tablet. Colaboradores selecionam setor/turno e respondem.
              </p>
              <div className="flex gap-2">
                <Input value={getKioskUrl()} readOnly className="bg-white" />
                <Button onClick={() => copyLink(getKioskUrl())} size="icon" variant="outline">
                  <Copy className="w-4 h-4" />
                </Button>
                <a href={getKioskUrl()} target="_blank" rel="noopener noreferrer">
                  <Button size="icon" variant="outline">
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </a>
              </div>
            </div>

            {/* Links by Group */}
            <div>
              <h4 className="font-semibold text-slate-800 mb-3">Links por Grupo (Pré-fixados)</h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {structure.departments?.map(dept => (
                  structure.shifts?.map(shift => (
                    <div key={`${dept.id}-${shift.id}`} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                      <span className="text-sm">
                        <strong>{dept.name}</strong> / {shift.name}
                      </span>
                      <Button 
                        size="sm" 
                        variant="ghost"
                        onClick={() => copyLink(getGroupLink(dept.id, shift.id))}
                      >
                        <Copy className="w-3 h-3 mr-1" />
                        Copiar
                      </Button>
                    </div>
                  ))
                ))}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EmpresaCampanhas;

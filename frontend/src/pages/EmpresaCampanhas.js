import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { 
  Plus, Play, Pause, CheckCircle2, Clock, Users, BarChart3,
  ChevronRight, Copy, QrCode, ExternalLink, Calendar, Smartphone, Settings,
  FolderOpen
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
import DemoGuidePanel from '@/components/DemoGuidePanel';

const API = process.env.REACT_APP_BACKEND_URL;
const DEMO_COMPANY_ID = "demo-teste-guiado-001";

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
  const [isDemo, setIsDemo] = useState(false);
  const [showGuidePanel, setShowGuidePanel] = useState(null); // campaign id when showing guide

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
        setIsDemo(meRes.data.empresa_id === DEMO_COMPANY_ID);
        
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
        {/* Demo Mode Banner */}
        {isDemo && (
          <Card className="mb-6 border-purple-300 bg-gradient-to-r from-purple-50 to-indigo-50">
            <CardContent className="py-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-100 rounded-full">
                  <Smartphone className="w-6 h-6 text-purple-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-purple-900">Modo Demonstração Ativo</h3>
                  <p className="text-purple-700 text-sm">
                    Empresa Teste Guiado com 10 setores e 135 colaboradores fictícios. 
                    Use os botões Guiar Demo e Simulador nas campanhas abertas.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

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
                            {isDemo && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-purple-500 text-purple-600 hover:bg-purple-50"
                                  onClick={() => setShowGuidePanel(showGuidePanel === campaign.id ? null : campaign.id)}
                                >
                                  <Settings className="w-4 h-4 mr-1" />
                                  Guiar Demo
                                </Button>
                                <Button
                                  size="sm"
                                  className="bg-purple-600 hover:bg-purple-700"
                                  onClick={() => navigate(`/demo/simulator/${campaign.id}`)}
                                >
                                  <Smartphone className="w-4 h-4 mr-1" />
                                  Simulador
                                </Button>
                              </>
                            )}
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
                          <>
                            <Link to={`/empresa/nr1/resultados/${campaign.id}`}>
                              <Button size="sm" variant="outline">
                                <BarChart3 className="w-4 h-4 mr-1" />
                                Resultados
                              </Button>
                            </Link>
                            <Link to={`/dashboard/empresa/evidencias/${campaign.id}`}>
                              <Button size="sm" variant="outline" className="border-purple-500 text-purple-600 hover:bg-purple-50">
                                <FolderOpen className="w-4 h-4 mr-1" />
                                Dossiê
                              </Button>
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                    
                    {/* Demo Guide Panel - Expands when clicked */}
                    {isDemo && showGuidePanel === campaign.id && campaign.status === 'open' && (
                      <div className="mt-4 pt-4 border-t border-slate-200">
                        <DemoGuidePanel 
                          campaignId={campaign.id}
                          onSimulatorOpen={() => navigate(`/demo/simulator/${campaign.id}`)}
                        />
                      </div>
                    )}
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
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Links para Coleta de Respostas</DialogTitle>
            <DialogDescription>
              Distribua o link para coletar respostas anônimas dos colaboradores
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Link Principal (Token) */}
            <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-4 rounded-lg border border-teal-200">
              <h4 className="font-semibold text-teal-800 mb-2 flex items-center gap-2">
                <ExternalLink className="w-4 h-4" />
                Link Geral da Campanha
              </h4>
              <p className="text-sm text-teal-600 mb-3">
                Colaboradores escolhem setor e turno ao acessar. Ideal para enviar por WhatsApp ou email.
              </p>
              <div className="flex gap-2">
                <Input value={getPublicSurveyUrl()} readOnly className="bg-white font-mono text-sm" />
                <Button onClick={() => copyLink(getPublicSurveyUrl())} size="icon" variant="outline" title="Copiar link">
                  <Copy className="w-4 h-4" />
                </Button>
                <a href={getPublicSurveyUrl()} target="_blank" rel="noopener noreferrer">
                  <Button size="icon" variant="outline" title="Abrir em nova aba">
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </a>
              </div>
            </div>

            {/* QR Code */}
            <div className="bg-slate-50 p-4 rounded-lg border">
              <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <QrCode className="w-4 h-4" />
                QR Code
              </h4>
              <p className="text-sm text-slate-600 mb-3">
                Imprima e cole em murais, refeitório, recepção ou vestiário.
              </p>
              <div className="flex items-center gap-4">
                <img 
                  src={getQRCodeUrl(getPublicSurveyUrl())}
                  alt="QR Code da campanha"
                  className="w-40 h-40 border rounded-lg bg-white p-2"
                />
                <div className="text-sm text-slate-500">
                  <p className="mb-2">💡 <strong>Dicas:</strong></p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Clique com botão direito para salvar</li>
                    <li>Imprima em tamanho grande (A5 ou maior)</li>
                    <li>Adicione texto: Escaneie para participar</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Mensagem WhatsApp */}
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <h4 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                Mensagem para WhatsApp
              </h4>
              <p className="text-sm text-green-600 mb-3">
                Copie e envie nos grupos de colaboradores ou individualmente.
              </p>
              <div className="bg-white rounded-lg p-3 border mb-3 max-h-40 overflow-y-auto">
                <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans">
                  {selectedCampaign?.whatsapp_message || 'Mensagem não disponível'}
                </pre>
              </div>
              <Button 
                onClick={() => copyWhatsApp(selectedCampaign?.whatsapp_message)}
                className="bg-green-600 hover:bg-green-700"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copiar Mensagem WhatsApp
              </Button>
            </div>

            {/* Modo Kiosk (opcional) */}
            <div className="bg-slate-50 p-4 rounded-lg border">
              <h4 className="font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <QrCode className="w-4 h-4" />
                Modo Kiosk (Opcional)
              </h4>
              <p className="text-sm text-slate-500 mb-3">
                Para totem ou tablet fixo. Interface simplificada sem necessidade de link individual.
              </p>
              <div className="flex gap-2">
                <Input value={getKioskUrl()} readOnly className="bg-white text-sm" />
                <Button onClick={() => copyLink(getKioskUrl())} size="icon" variant="outline">
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EmpresaCampanhas;

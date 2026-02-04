import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  FileText, ClipboardCheck, Calendar, Bell, CheckCircle2, Clock,
  AlertTriangle, Eye, Download, ChevronRight, User, Building2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TutorialButton } from '@/components/Tutorial';

const API = process.env.REACT_APP_BACKEND_URL;

function DashboardColaborador() {
  const { user, token, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [pendingPolicies, setPendingPolicies] = useState([]);
  const [pendingTrainings, setPendingTrainings] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [myConsultas, setMyConsultas] = useState([]);
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [acknowledging, setAcknowledging] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      // Fetch pending policies
      const policiesRes = await axios.get(`${API}/api/policies/pending`, { headers }).catch(() => ({ data: [] }));
      setPendingPolicies(policiesRes.data || []);
      
      // Fetch telepsico consultations
      const consultasRes = await axios.get(`${API}/api/telepsico/my-appointments`, { headers }).catch(() => ({ data: [] }));
      setMyConsultas(consultasRes.data || []);
      
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewPolicy = (policy) => {
    setSelectedPolicy(policy);
    setShowPolicyModal(true);
  };

  const handleAcknowledgePolicy = async () => {
    if (!selectedPolicy) return;
    
    try {
      setAcknowledging(true);
      await axios.post(
        `${API}/api/policies/${selectedPolicy.policy_id}/ack`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Política aceita com sucesso!');
      setShowPolicyModal(false);
      setSelectedPolicy(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao aceitar política');
    } finally {
      setAcknowledging(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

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
              <div className="bg-teal-500/20 p-2 rounded-lg">
                <User className="h-6 w-6 text-teal-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Portal do Colaborador</h1>
                <p className="text-sm text-slate-400">{user?.name || user?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <TutorialButton dashboardType="colaborador" variant="icon" />
              <Button variant="outline" onClick={logout} className="border-slate-600 text-slate-300">
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-amber-500/20 p-2 rounded-lg">
                  <FileText className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{pendingPolicies.length}</p>
                  <p className="text-sm text-slate-400">Políticas Pendentes</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500/20 p-2 rounded-lg">
                  <ClipboardCheck className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{pendingTrainings.length}</p>
                  <p className="text-sm text-slate-400">Treinamentos Pendentes</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-purple-500/20 p-2 rounded-lg">
                  <Calendar className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{upcomingEvents.length}</p>
                  <p className="text-sm text-slate-400">Eventos Próximos</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-teal-500/20 p-2 rounded-lg">
                  <Bell className="h-5 w-5 text-teal-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{myConsultas.length}</p>
                  <p className="text-sm text-slate-400">Consultas Agendadas</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="policies" className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="policies" className="data-[state=active]:bg-teal-600">
              <FileText className="h-4 w-4 mr-2" />
              Políticas
            </TabsTrigger>
            <TabsTrigger value="trainings" className="data-[state=active]:bg-teal-600">
              <ClipboardCheck className="h-4 w-4 mr-2" />
              Treinamentos
            </TabsTrigger>
            <TabsTrigger value="events" className="data-[state=active]:bg-teal-600">
              <Calendar className="h-4 w-4 mr-2" />
              Eventos
            </TabsTrigger>
            <TabsTrigger value="consultas" className="data-[state=active]:bg-teal-600">
              <Bell className="h-4 w-4 mr-2" />
              Consultas
            </TabsTrigger>
          </TabsList>

          {/* Policies Tab */}
          <TabsContent value="policies">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Políticas e Comunicados Pendentes</CardTitle>
                <CardDescription>Leia e aceite as políticas da empresa</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingPolicies.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <p className="text-slate-400">Nenhuma política pendente!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingPolicies.map((policy) => (
                      <div 
                        key={policy.ack_id}
                        className="bg-slate-700/50 rounded-lg p-4 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-4">
                          <div className="bg-amber-500/20 p-2 rounded-lg">
                            <FileText className="h-5 w-5 text-amber-400" />
                          </div>
                          <div>
                            <h4 className="font-medium text-white">{policy.title}</h4>
                            <p className="text-sm text-slate-400">{policy.description}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                                {policy.policy_type === 'policy' ? 'Política' : 
                                 policy.policy_type === 'communication' ? 'Comunicado' : policy.policy_type}
                              </Badge>
                              <span className="text-xs text-slate-500">
                                Prazo: {formatDate(policy.deadline)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleViewPolicy(policy)}
                          className="bg-teal-600 hover:bg-teal-700"
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Ver e Aceitar
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Trainings Tab */}
          <TabsContent value="trainings">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Treinamentos</CardTitle>
                <CardDescription>Complete seus treinamentos obrigatórios</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <ClipboardCheck className="h-12 w-12 text-slate-500 mx-auto mb-4" />
                  <p className="text-slate-400">Módulo de treinamentos em desenvolvimento</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Events Tab */}
          <TabsContent value="events">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Eventos e Treinamentos Presenciais</CardTitle>
                <CardDescription>Confirme presença e participe dos eventos</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-slate-500 mx-auto mb-4" />
                  <p className="text-slate-400">Nenhum evento próximo</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Consultas Tab */}
          <TabsContent value="consultas">
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Minhas Consultas</CardTitle>
                <CardDescription>Consultas agendadas de telemedicina/telepsicologia</CardDescription>
              </CardHeader>
              <CardContent>
                {myConsultas.length === 0 ? (
                  <div className="text-center py-8">
                    <Bell className="h-12 w-12 text-slate-500 mx-auto mb-4" />
                    <p className="text-slate-400">Nenhuma consulta agendada</p>
                    <p className="text-sm text-slate-500 mt-2">
                      Quando seu setor for identificado para acompanhamento preventivo,
                      você receberá uma notificação para agendar consulta.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myConsultas.map((consulta) => (
                      <div 
                        key={consulta.id}
                        className="bg-slate-700/50 rounded-lg p-4"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${
                              consulta.status === 'completed' 
                                ? 'bg-green-500/20' 
                                : 'bg-purple-500/20'
                            }`}>
                              {consulta.status === 'completed' ? (
                                <CheckCircle2 className="h-5 w-5 text-green-400" />
                              ) : (
                                <Calendar className="h-5 w-5 text-purple-400" />
                              )}
                            </div>
                            <div>
                              <h4 className="font-medium text-white">
                                Consulta de Telepsicologia
                              </h4>
                              <p className="text-sm text-slate-400">
                                Setor: {consulta.sector_name}
                              </p>
                              {consulta.consultation_date && (
                                <p className="text-sm text-purple-400 mt-1">
                                  <Clock className="h-3 w-3 inline mr-1" />
                                  {formatDate(consulta.consultation_date)}
                                </p>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex flex-col items-end gap-2">
                            <Badge className={`${
                              consulta.status === 'completed' 
                                ? 'bg-green-500' 
                                : consulta.status === 'scheduled' 
                                  ? 'bg-purple-500' 
                                  : 'bg-slate-500'
                            } text-white`}>
                              {consulta.status === 'completed' ? 'Realizada' : 
                               consulta.status === 'scheduled' ? 'Agendada' : 
                               consulta.status}
                            </Badge>
                            {consulta.consultation_link && consulta.status === 'scheduled' && (
                              <a
                                href={consulta.consultation_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-teal-400 hover:underline flex items-center gap-1"
                              >
                                Acessar Teleconsulta
                                <ChevronRight className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Policy View Modal */}
      <Dialog open={showPolicyModal} onOpenChange={setShowPolicyModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">{selectedPolicy?.title}</DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedPolicy?.description}
            </DialogDescription>
          </DialogHeader>
          
          {selectedPolicy && (
            <div className="space-y-4">
              <div className="bg-slate-700/50 rounded-lg p-4">
                <div 
                  className="prose prose-invert max-w-none text-slate-300"
                  dangerouslySetInnerHTML={{ __html: selectedPolicy.content || '' }}
                />
              </div>
              
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <p className="text-amber-400 font-medium">Declaração de Ciência</p>
                    <p className="text-sm text-slate-400 mt-1">
                      Ao clicar em "Aceitar", você declara que leu e compreendeu o conteúdo desta política
                      e se compromete a cumpri-la integralmente.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => setShowPolicyModal(false)}
              className="border-slate-600 text-slate-300"
            >
              Fechar
            </Button>
            <Button
              onClick={handleAcknowledgePolicy}
              disabled={acknowledging}
              className="bg-teal-600 hover:bg-teal-700"
            >
              {acknowledging ? 'Processando...' : 'Li e Aceito'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default DashboardColaborador;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Send, Users, Clock, CheckCircle, Star, LogOut, Copy, Share2,
  Mail, MessageCircle, Phone, ExternalLink, ChevronDown, ChevronUp,
  Plus, Eye, TrendingUp, RefreshCw, Calendar, Building2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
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
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

const VIDEO_URL = 'https://customer-assets.emergentagent.com/job_39b12a79-4dd9-4861-9178-8d8f87440b14/artifacts/ee1lsl3m_NR-1_SOCIAL__Cuidado_e_Risco.mp4';

export default function DashboardParceiroOficialPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [showNovoConvite, setShowNovoConvite] = useState(false);
  const [showCompartilhar, setShowCompartilhar] = useState(false);
  const [conviteForm, setConviteForm] = useState({
    nome_destinatario: '',
    email_destinatario: '',
    telefone_destinatario: '',
    metodo: 'whatsapp'
  });

  // Pegar dados do localStorage
  const parceiroData = JSON.parse(localStorage.getItem('parceiro_oficial') || '{}');
  const parceiroId = parceiroData.id;

  useEffect(() => {
    if (!parceiroId) {
      navigate('/login');
      return;
    }
    fetchDashboard();
  }, [parceiroId]);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/api/parceiros-oficiais-convite/dashboard/${parceiroId}`);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('parceiro_oficial');
    localStorage.removeItem('parceiro_oficial_token');
    navigate('/login');
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado para a área de transferência!');
  };

  const handleEnviarConvite = async () => {
    if (!conviteForm.nome_destinatario) {
      toast.error('Informe o nome do destinatário');
      return;
    }

    try {
      await axios.post(`${API}/api/parceiros-oficiais-convite/dashboard/${parceiroId}/enviar-convite`, conviteForm);
      toast.success('Convite registrado com sucesso!');
      setShowNovoConvite(false);
      setConviteForm({
        nome_destinatario: '',
        email_destinatario: '',
        telefone_destinatario: '',
        metodo: 'whatsapp'
      });
      fetchDashboard();
    } catch (error) {
      toast.error('Erro ao registrar convite');
    }
  };

  const handleAtualizarStatus = async (conviteId, novoStatus) => {
    try {
      await axios.put(
        `${API}/api/parceiros-oficiais-convite/dashboard/${parceiroId}/convite/${conviteId}/status`,
        { status: novoStatus }
      );
      toast.success('Status atualizado!');
      fetchDashboard();
    } catch (error) {
      toast.error('Erro ao atualizar status');
    }
  };

  const compartilharWhatsApp = () => {
    if (!dashboardData) return;
    const mensagem = encodeURIComponent(dashboardData.mensagem_whatsapp);
    window.open(`https://wa.me/?text=${mensagem}`, '_blank');
    setShowCompartilhar(false);
  };

  const compartilharEmail = () => {
    if (!dashboardData) return;
    const { assunto, corpo } = dashboardData.mensagem_email;
    const mailto = `mailto:?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
    window.open(mailto);
    setShowCompartilhar(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  const { parceiro, stats, convites, link_convite } = dashboardData || {};

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
              <Star className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-white font-bold">NR-1 SOCIAL</h1>
              <p className="text-xs text-purple-400">Parceiro Oficial por Convite</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-slate-400 text-sm hidden md:block">
              Olá, {parceiro?.nome?.split(' ')[0]}
            </span>
            <Button 
              variant="ghost" 
              onClick={handleLogout}
              className="text-slate-400 hover:text-white"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Boas-vindas */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">
            Bem-vindo(a), {parceiro?.nome}!
          </h2>
          <p className="text-slate-400">
            Gerencie seus convites e acompanhe o interesse dos seus contatos.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                  <Send className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-white">{stats?.total_enviados || 0}</p>
                  <p className="text-slate-400 text-sm">Enviados</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center">
                  <Clock className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-white">{stats?.total_pendentes || 0}</p>
                  <p className="text-slate-400 text-sm">Pendentes</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <Eye className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-white">{stats?.total_interessados || 0}</p>
                  <p className="text-slate-400 text-sm">Interessados</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-white">{stats?.total_ativos || 0}</p>
                  <p className="text-slate-400 text-sm">Ativos</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Link de Convite */}
        <Card className="bg-gradient-to-r from-purple-900/50 to-indigo-900/50 border-purple-500/30 mb-8">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-white font-bold text-lg mb-1">Seu Link de Convite</h3>
                <p className="text-slate-400 text-sm mb-3">
                  Compartilhe este link para convidar novos parceiros
                </p>
                <div className="flex items-center gap-2 bg-slate-900/50 rounded-lg p-3">
                  <code className="text-purple-300 text-sm break-all">{link_convite}</code>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyToClipboard(link_convite)}
                    className="text-purple-400 hover:text-purple-300"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => setShowCompartilhar(true)}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Compartilhar
                </Button>
                <Button
                  onClick={() => setShowNovoConvite(true)}
                  variant="outline"
                  className="border-purple-500 text-purple-400 hover:bg-purple-500/20"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Registrar Envio
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Vídeo de Apresentação */}
        <Card className="bg-slate-800/50 border-slate-700 mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-purple-400" />
              Vídeo de Apresentação
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-slate-900 rounded-lg p-4 mb-4">
              <p className="text-purple-400 font-medium text-lg mb-2">
                "Você já tem acesso ao cliente. Nós colocamos uma nova receita recorrente na sua mão."
              </p>
              <p className="text-slate-500 text-sm">
                Use esta mensagem junto com o vídeo ao compartilhar com seus contatos.
              </p>
            </div>
            <video
              controls
              className="w-full rounded-lg"
              poster=""
              src={VIDEO_URL}
            >
              Seu navegador não suporta vídeos.
            </video>
          </CardContent>
        </Card>

        {/* Tabs de Convites */}
        <Tabs defaultValue="todos" className="w-full">
          <TabsList className="bg-slate-800 border border-slate-700 mb-6">
            <TabsTrigger value="todos" className="data-[state=active]:bg-purple-600">
              Todos ({convites?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="enviados" className="data-[state=active]:bg-blue-600">
              Enviados
            </TabsTrigger>
            <TabsTrigger value="pendentes" className="data-[state=active]:bg-amber-600">
              Pendentes
            </TabsTrigger>
            <TabsTrigger value="interessados" className="data-[state=active]:bg-purple-600">
              Interessados
            </TabsTrigger>
            <TabsTrigger value="ativos" className="data-[state=active]:bg-green-600">
              Ativos
            </TabsTrigger>
          </TabsList>

          {['todos', 'enviados', 'pendentes', 'interessados', 'ativos'].map(tab => (
            <TabsContent key={tab} value={tab}>
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="p-0">
                  {convites?.filter(c => tab === 'todos' || c.status === tab.slice(0, -1) || (tab === 'enviados' && c.status === 'enviado')).length === 0 ? (
                    <div className="text-center py-12 text-slate-500">
                      <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>Nenhum convite {tab !== 'todos' ? `com status "${tab}"` : 'registrado ainda'}</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-700">
                      {convites?.filter(c => tab === 'todos' || c.status === tab.slice(0, -1) || (tab === 'enviados' && c.status === 'enviado')).map((convite, idx) => (
                        <div key={convite.id || idx} className="p-4 hover:bg-slate-700/30 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                convite.status === 'ativo' ? 'bg-green-500/20' :
                                convite.status === 'interessado' ? 'bg-purple-500/20' :
                                convite.status === 'pendente' ? 'bg-amber-500/20' :
                                'bg-blue-500/20'
                              }`}>
                                {convite.status === 'ativo' ? <CheckCircle className="w-5 h-5 text-green-400" /> :
                                 convite.status === 'interessado' ? <Eye className="w-5 h-5 text-purple-400" /> :
                                 convite.status === 'pendente' ? <Clock className="w-5 h-5 text-amber-400" /> :
                                 <Send className="w-5 h-5 text-blue-400" />}
                              </div>
                              <div>
                                <p className="text-white font-medium">{convite.nome_destinatario}</p>
                                <div className="flex items-center gap-3 text-sm text-slate-500">
                                  {convite.email_destinatario && (
                                    <span className="flex items-center gap-1">
                                      <Mail className="w-3 h-3" />
                                      {convite.email_destinatario}
                                    </span>
                                  )}
                                  {convite.telefone_destinatario && (
                                    <span className="flex items-center gap-1">
                                      <Phone className="w-3 h-3" />
                                      {convite.telefone_destinatario}
                                    </span>
                                  )}
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {new Date(convite.enviado_em).toLocaleDateString('pt-BR')}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                convite.status === 'ativo' ? 'bg-green-500/20 text-green-400' :
                                convite.status === 'interessado' ? 'bg-purple-500/20 text-purple-400' :
                                convite.status === 'pendente' ? 'bg-amber-500/20 text-amber-400' :
                                'bg-blue-500/20 text-blue-400'
                              }`}>
                                {convite.status === 'ativo' ? 'Ativo' :
                                 convite.status === 'interessado' ? 'Interessado' :
                                 convite.status === 'pendente' ? 'Pendente' : 'Enviado'}
                              </span>
                              {convite.status !== 'ativo' && (
                                <Select
                                  value={convite.status}
                                  onValueChange={(value) => handleAtualizarStatus(convite.id, value)}
                                >
                                  <SelectTrigger className="w-32 bg-slate-900 border-slate-700 text-white">
                                    <SelectValue placeholder="Alterar" />
                                  </SelectTrigger>
                                  <SelectContent className="bg-slate-900 border-slate-700">
                                    <SelectItem value="enviado" className="text-white">Enviado</SelectItem>
                                    <SelectItem value="pendente" className="text-white">Pendente</SelectItem>
                                    <SelectItem value="interessado" className="text-white">Interessado</SelectItem>
                                    <SelectItem value="ativo" className="text-white">Ativo</SelectItem>
                                  </SelectContent>
                                </Select>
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
          ))}
        </Tabs>
      </main>

      {/* Modal Novo Convite */}
      <Dialog open={showNovoConvite} onOpenChange={setShowNovoConvite}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Registrar Envio de Convite</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Nome do Destinatário *</Label>
              <Input
                value={conviteForm.nome_destinatario}
                onChange={(e) => setConviteForm({...conviteForm, nome_destinatario: e.target.value})}
                placeholder="Nome da pessoa/empresa"
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Email (opcional)</Label>
              <Input
                value={conviteForm.email_destinatario}
                onChange={(e) => setConviteForm({...conviteForm, email_destinatario: e.target.value})}
                placeholder="email@exemplo.com"
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Telefone (opcional)</Label>
              <Input
                value={conviteForm.telefone_destinatario}
                onChange={(e) => setConviteForm({...conviteForm, telefone_destinatario: e.target.value})}
                placeholder="(00) 00000-0000"
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Método de Envio</Label>
              <Select
                value={conviteForm.metodo}
                onValueChange={(value) => setConviteForm({...conviteForm, metodo: value})}
              >
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  <SelectItem value="whatsapp" className="text-white">WhatsApp</SelectItem>
                  <SelectItem value="email" className="text-white">Email</SelectItem>
                  <SelectItem value="presencial" className="text-white">Presencial</SelectItem>
                  <SelectItem value="outro" className="text-white">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowNovoConvite(false)} className="text-slate-400">
              Cancelar
            </Button>
            <Button onClick={handleEnviarConvite} className="bg-purple-600 hover:bg-purple-700">
              Registrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Compartilhar */}
      <Dialog open={showCompartilhar} onOpenChange={setShowCompartilhar}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Compartilhar Convite</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-slate-400 text-sm">
              Escolha como deseja compartilhar seu link de convite:
            </p>
            
            <Button
              onClick={compartilharWhatsApp}
              className="w-full bg-green-600 hover:bg-green-700 text-white justify-start"
            >
              <MessageCircle className="w-5 h-5 mr-3" />
              Compartilhar via WhatsApp
            </Button>
            
            <Button
              onClick={compartilharEmail}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white justify-start"
            >
              <Mail className="w-5 h-5 mr-3" />
              Compartilhar via Email
            </Button>
            
            <Button
              onClick={() => {
                copyToClipboard(link_convite);
                setShowCompartilhar(false);
              }}
              variant="outline"
              className="w-full border-slate-700 text-white justify-start"
            >
              <Copy className="w-5 h-5 mr-3" />
              Copiar Link
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

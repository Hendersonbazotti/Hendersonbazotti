import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Users, Heart, CheckCircle2, XCircle, Clock, 
  User, Phone, Mail, Calendar, Building2, Loader2, 
  RefreshCw, AlertTriangle, UserCheck, UserX, Search, UserMinus, Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

export default function EmpresaAprovacoesPortal() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [colaboradores, setColaboradores] = useState([]);
  const [colaboradoresAtivos, setColaboradoresAtivos] = useState([]);
  const [familiares, setFamiliares] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('pendentes');
  const [processingId, setProcessingId] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showDescadastrarModal, setShowDescadastrarModal] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [descadastrarTarget, setDescadastrarTarget] = useState(null);

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (token && tenantId) {
      loadPendentes();
    }
  }, [token, tenantId]);

  const loadPendentes = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    
    try {
      const [pendentesRes, ativosRes] = await Promise.all([
        axios.get(
          `${API}/api/portal-colaborador/pendentes/${tenantId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        ),
        axios.get(
          `${API}/api/colaboradores?empresa_id=${tenantId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        ).catch(() => ({ data: { colaboradores: [] } }))
      ]);
      
      setColaboradores(pendentesRes.data.colaboradores || []);
      setFamiliares(pendentesRes.data.familiares || []);
      setColaboradoresAtivos(ativosRes.data.colaboradores || ativosRes.data || []);
    } catch (error) {
      console.error('Erro ao carregar pendentes:', error);
      toast.error('Erro ao carregar aprovações pendentes');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleAprovar = async (type, id, nome) => {
    setProcessingId(id);
    try {
      const endpoint = type === 'colaborador' 
        ? `${API}/api/portal-colaborador/aprovar-colaborador/${id}`
        : `${API}/api/portal-colaborador/aprovar-familiar/${id}`;
      
      // Passar empresa_id para vincular o colaborador
      const body = type === 'colaborador' ? { empresa_id: tenantId } : {};
      
      await axios.post(endpoint, body, { headers: { Authorization: `Bearer ${token}` } });
      
      toast.success(`${type === 'colaborador' ? 'Colaborador' : 'Familiar'} "${nome}" aprovado com sucesso!`);
      
      // Remover da lista
      if (type === 'colaborador') {
        setColaboradores(prev => prev.filter(c => c.id !== id));
      } else {
        setFamiliares(prev => prev.filter(f => f.id !== id));
      }
    } catch (error) {
      toast.error(`Erro ao aprovar: ${error.response?.data?.detail || 'Tente novamente'}`);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejeitar = async () => {
    if (!rejectTarget) return;
    
    const { type, id, nome } = rejectTarget;
    setProcessingId(id);
    setShowRejectModal(false);
    
    try {
      const endpoint = type === 'colaborador' 
        ? `${API}/api/portal-colaborador/rejeitar-colaborador/${id}`
        : `${API}/api/portal-colaborador/rejeitar-familiar/${id}`;
      
      await axios.post(endpoint, {}, { headers: { Authorization: `Bearer ${token}` } });
      
      toast.success(`${type === 'colaborador' ? 'Colaborador' : 'Familiar'} "${nome}" rejeitado`);
      
      // Remover da lista
      if (type === 'colaborador') {
        setColaboradores(prev => prev.filter(c => c.id !== id));
      } else {
        setFamiliares(prev => prev.filter(f => f.id !== id));
      }
    } catch (error) {
      toast.error(`Erro ao rejeitar: ${error.response?.data?.detail || 'Tente novamente'}`);
    } finally {
      setProcessingId(null);
      setRejectTarget(null);
    }
  };

  const openRejectModal = (type, id, nome) => {
    setRejectTarget({ type, id, nome });
    setShowRejectModal(true);
  };

  const openDescadastrarModal = (colab) => {
    setDescadastrarTarget(colab);
    setShowDescadastrarModal(true);
  };

  const handleDescadastrar = async () => {
    if (!descadastrarTarget) return;
    
    const { id, nome_completo } = descadastrarTarget;
    setProcessingId(id);
    setShowDescadastrarModal(false);
    
    try {
      await axios.delete(
        `${API}/api/colaboradores/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success(`Colaborador "${nome_completo}" descadastrado com sucesso. Um email foi enviado informando o desligamento.`);
      
      // Remover da lista
      setColaboradoresAtivos(prev => prev.filter(c => c.id !== id));
    } catch (error) {
      toast.error(`Erro ao descadastrar: ${error.response?.data?.detail || 'Tente novamente'}`);
    } finally {
      setProcessingId(null);
      setDescadastrarTarget(null);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  // Filtrar por busca
  const filteredColaboradores = colaboradores.filter(c => 
    c.nome_completo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredFamiliares = familiares.filter(f => 
    f.nome_completo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.cpf?.includes(searchTerm)
  );

  const totalPendentes = colaboradores.length + familiares.length;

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
                <UserCheck className="h-6 w-6 text-teal-400" />
                Aprovações do Portal
              </h1>
              <p className="text-slate-400 text-sm">
                Gerencie cadastros de colaboradores e familiares
              </p>
            </div>
          </div>
          <Button 
            onClick={() => loadPendentes(true)} 
            variant="outline" 
            className="border-slate-600 text-slate-300"
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-amber-500/20 p-2 rounded-lg">
                  <Clock className="h-5 w-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Total Pendentes</p>
                  <p className="text-2xl font-bold text-white">{totalPendentes}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500/20 p-2 rounded-lg">
                  <Users className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Colaboradores</p>
                  <p className="text-2xl font-bold text-blue-400">{colaboradores.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-rose-500/20 p-2 rounded-lg">
                  <Heart className="h-5 w-5 text-rose-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Familiares</p>
                  <p className="text-2xl font-bold text-rose-400">{familiares.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-500/20 p-2 rounded-lg">
                  <CheckCircle2 className="h-5 w-5 text-green-400" />
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Telemedicina</p>
                  <p className="text-2xl font-bold text-green-400">{familiares.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome, email ou CPF..."
              className="pl-10 bg-slate-800 border-slate-700 text-white"
            />
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-800 border border-slate-700">
            <TabsTrigger value="pendentes" className="data-[state=active]:bg-teal-600">
              <Clock className="h-4 w-4 mr-2" />
              Pendentes ({colaboradores.length + familiares.length})
            </TabsTrigger>
            <TabsTrigger value="ativos" className="data-[state=active]:bg-teal-600">
              <Users className="h-4 w-4 mr-2" />
              Ativos ({colaboradoresAtivos.length})
            </TabsTrigger>
          </TabsList>

          {/* Pendentes Tab */}
          <TabsContent value="pendentes" className="space-y-6">
            {/* Sub-section: Colaboradores Pendentes */}
            {filteredColaboradores.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-400" />
                  Colaboradores Pendentes ({filteredColaboradores.length})
                </h3>
                {filteredColaboradores.map((colab) => (
                  <Card key={colab.id} className="bg-slate-800 border-slate-700">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center">
                              <User className="h-6 w-6 text-blue-400" />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold text-white">{colab.nome_completo}</h3>
                              <p className="text-slate-400 text-sm">{colab.email}</p>
                            </div>
                            <Badge className="bg-amber-600 ml-2">Pendente</Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                            <div className="flex items-center gap-2 text-slate-400 text-sm">
                              <Phone className="h-4 w-4" />
                              {colab.celular || '-'}
                            </div>
                            <div className="flex items-center gap-2 text-slate-400 text-sm">
                              <Building2 className="h-4 w-4" />
                              {colab.empresa || '-'}
                            </div>
                            <div className="flex items-center gap-2 text-slate-400 text-sm">
                              <Clock className="h-4 w-4" />
                              {colab.turno || '-'}
                            </div>
                            <div className="flex items-center gap-2 text-slate-400 text-sm">
                              <Calendar className="h-4 w-4" />
                              {formatDate(colab.created_at)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 ml-4">
                          <Button
                            onClick={() => handleAprovar('colaborador', colab.id, colab.nome_completo)}
                            disabled={processingId === colab.id}
                            className="bg-green-600 hover:bg-green-700"
                            data-testid={`aprovar-colab-${colab.id}`}
                          >
                            {processingId === colab.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                Aprovar
                              </>
                            )}
                          </Button>
                          <Button
                            onClick={() => openRejectModal('colaborador', colab.id, colab.nome_completo)}
                            disabled={processingId === colab.id}
                            variant="outline"
                            className="border-red-600 text-red-400 hover:bg-red-600/20"
                            data-testid={`rejeitar-colab-${colab.id}`}
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Rejeitar
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Sub-section: Familiares Pendentes */}
            {filteredFamiliares.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Heart className="h-5 w-5 text-rose-400" />
                  Familiares Pendentes ({filteredFamiliares.length})
                </h3>
                {filteredFamiliares.map((fam) => (
                  <Card key={fam.id} className="bg-slate-800 border-slate-700">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-12 h-12 bg-rose-500/20 rounded-full flex items-center justify-center">
                              <Heart className="h-6 w-6 text-rose-400" />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold text-white">{fam.nome_completo}</h3>
                              <p className="text-slate-400 text-sm">{fam.parentesco}</p>
                            </div>
                            <Badge className="bg-amber-600 ml-2">Telemedicina</Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                            <div className="flex items-center gap-2 text-slate-400 text-sm">
                              <User className="h-4 w-4" />
                              CPF: {fam.cpf || '-'}
                            </div>
                            <div className="flex items-center gap-2 text-slate-400 text-sm">
                              <Mail className="h-4 w-4" />
                              {fam.email || '-'}
                            </div>
                            <div className="flex items-center gap-2 text-slate-400 text-sm">
                              <Phone className="h-4 w-4" />
                              {fam.telefone || '-'}
                            </div>
                            <div className="flex items-center gap-2 text-slate-400 text-sm">
                              <Calendar className="h-4 w-4" />
                              Nasc: {fam.data_nascimento || '-'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 ml-4">
                          <Button
                            onClick={() => handleAprovar('familiar', fam.id, fam.nome_completo)}
                            disabled={processingId === fam.id}
                            className="bg-green-600 hover:bg-green-700"
                            data-testid={`aprovar-fam-${fam.id}`}
                          >
                            {processingId === fam.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                Aprovar
                              </>
                            )}
                          </Button>
                          <Button
                            onClick={() => openRejectModal('familiar', fam.id, fam.nome_completo)}
                            disabled={processingId === fam.id}
                            variant="outline"
                            className="border-red-600 text-red-400 hover:bg-red-600/20"
                            data-testid={`rejeitar-fam-${fam.id}`}
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Rejeitar
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Empty state */}
            {filteredColaboradores.length === 0 && filteredFamiliares.length === 0 && (
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="py-12 text-center">
                  <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-3" />
                  <p className="text-slate-400">Nenhuma aprovação pendente!</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Colaboradores Ativos Tab */}
          <TabsContent value="ativos" className="space-y-4">
            {colaboradoresAtivos.length === 0 ? (
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="py-12 text-center">
                  <Users className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400">Nenhum colaborador ativo</p>
                </CardContent>
              </Card>
            ) : (
              colaboradoresAtivos.filter(c => 
                c.nome_completo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                c.email?.toLowerCase().includes(searchTerm.toLowerCase())
              ).map((colab) => (
                <Card key={colab.id} className="bg-slate-800 border-slate-700">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center">
                            <User className="h-6 w-6 text-green-400" />
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-white">{colab.nome_completo || colab.nome}</h3>
                            <p className="text-slate-400 text-sm">{colab.email}</p>
                          </div>
                          <Badge className="bg-green-600 ml-2">Ativo</Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                          <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <Phone className="h-4 w-4" />
                            {colab.celular || colab.telefone || '-'}
                          </div>
                          <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <Building2 className="h-4 w-4" />
                            {colab.setor || colab.cargo || '-'}
                          </div>
                          <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <Clock className="h-4 w-4" />
                            {colab.turno || '-'}
                          </div>
                          <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <Calendar className="h-4 w-4" />
                            {formatDate(colab.created_at)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          onClick={() => openDescadastrarModal(colab)}
                          disabled={processingId === colab.id}
                          variant="outline"
                          className="border-amber-600 text-amber-400 hover:bg-amber-600/20"
                          data-testid={`descadastrar-${colab.id}`}
                        >
                          <UserMinus className="h-4 w-4 mr-2" />
                          Descadastrar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
                          className="border-red-600 text-red-400 hover:bg-red-600/20"
                          data-testid={`rejeitar-colab-${colab.id}`}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Rejeitar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Familiares Tab */}
          <TabsContent value="familiares" className="space-y-4">
            {filteredFamiliares.length === 0 ? (
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="py-12 text-center">
                  <Heart className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400">Nenhum familiar pendente de aprovação</p>
                </CardContent>
              </Card>
            ) : (
              filteredFamiliares.map((fam) => (
                <Card key={fam.id} className="bg-slate-800 border-slate-700">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-12 h-12 bg-rose-500/20 rounded-full flex items-center justify-center">
                            <Heart className="h-6 w-6 text-rose-400" />
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-white">{fam.nome_completo}</h3>
                            <p className="text-slate-400 text-sm">{fam.parentesco}</p>
                          </div>
                          <Badge className="bg-amber-600 ml-2">Telemedicina</Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                          <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <User className="h-4 w-4" />
                            CPF: {fam.cpf || '-'}
                          </div>
                          <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <Mail className="h-4 w-4" />
                            {fam.email || '-'}
                          </div>
                          <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <Phone className="h-4 w-4" />
                            {fam.telefone || '-'}
                          </div>
                          <div className="flex items-center gap-2 text-slate-400 text-sm">
                            <Calendar className="h-4 w-4" />
                            Nasc: {fam.data_nascimento || '-'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          onClick={() => handleAprovar('familiar', fam.id, fam.nome_completo)}
                          disabled={processingId === fam.id}
                          className="bg-green-600 hover:bg-green-700"
                          data-testid={`aprovar-fam-${fam.id}`}
                        >
                          {processingId === fam.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <CheckCircle2 className="h-4 w-4 mr-2" />
                              Aprovar
                            </>
                          )}
                        </Button>
                        <Button
                          onClick={() => openRejectModal('familiar', fam.id, fam.nome_completo)}
                          disabled={processingId === fam.id}
                          variant="outline"
                          className="border-red-600 text-red-400 hover:bg-red-600/20"
                          data-testid={`rejeitar-fam-${fam.id}`}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Rejeitar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>

        {/* Reject Confirmation Modal */}
        <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
          <DialogContent className="bg-slate-800 border-slate-700">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Confirmar Rejeição
              </DialogTitle>
              <DialogDescription className="text-slate-400">
                Tem certeza que deseja rejeitar o cadastro de <strong className="text-white">{rejectTarget?.nome}</strong>?
                Esta ação não pode ser desfeita.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowRejectModal(false)} className="border-slate-600 text-white">
                Cancelar
              </Button>
              <Button onClick={handleRejeitar} className="bg-red-600 hover:bg-red-700">
                <UserX className="h-4 w-4 mr-2" />
                Confirmar Rejeição
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

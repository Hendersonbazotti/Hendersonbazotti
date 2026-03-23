import React, { useState, useEffect, useCallback } from 'react';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  Stethoscope, Building2, Users, Clock, CheckCircle2, XCircle, 
  RefreshCw, Eye, Loader2, ChevronDown, ChevronUp, AlertTriangle,
  Package, Send, User, Phone, Mail, Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL;

// Status das entregas
const STATUS_ENTREGA = {
  pendente: { label: 'Pendente', color: 'bg-amber-100 text-amber-700', icon: Clock },
  processado: { label: 'Processado', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  erro: { label: 'Erro', color: 'bg-red-100 text-red-700', icon: XCircle }
};

// Status dos registros individuais
const STATUS_REGISTRO = {
  recebido: { label: 'Recebido', color: 'bg-blue-100 text-blue-700' },
  selecionado: { label: 'Selecionado', color: 'bg-purple-100 text-purple-700' },
  enviado_admin: { label: 'Enviado', color: 'bg-amber-100 text-amber-700' },
  processado: { label: 'Processado', color: 'bg-green-100 text-green-700' },
  erro: { label: 'Erro', color: 'bg-red-100 text-red-700' }
};

function AdminTelemedicinePage() {
  const [loading, setLoading] = useState(true);
  const [entregas, setEntregas] = useState([]);
  const [expandedEntregas, setExpandedEntregas] = useState({});
  const [registrosCache, setRegistrosCache] = useState({});
  const [loadingRegistros, setLoadingRegistros] = useState({});
  
  // Modal de processamento individual
  const [showProcessarModal, setShowProcessarModal] = useState(false);
  const [selectedRegistro, setSelectedRegistro] = useState(null);
  const [processarForm, setProcessarForm] = useState({
    status: 'processado',
    erro_mensagem: ''
  });
  const [processing, setProcessing] = useState(false);

  const getAuthHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });

  // Carregar entregas
  const loadEntregas = useCallback(async () => {
    try {
      const response = await axios.get(
        `${API}/api/telemedicina-fila/admin/entregas`,
        getAuthHeaders()
      );
      setEntregas(response.data.entregas || []);
    } catch (error) {
      console.error('Erro ao carregar entregas:', error);
      toast.error('Erro ao carregar entregas de telemedicina');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEntregas();
  }, [loadEntregas]);

  // Carregar registros de uma entrega
  const loadRegistrosEntrega = async (entrega) => {
    const entregaId = entrega.id;
    
    // Se já está expandido, apenas fechar
    if (expandedEntregas[entregaId]) {
      setExpandedEntregas(prev => ({ ...prev, [entregaId]: false }));
      return;
    }
    
    // Verificar se já temos em cache
    if (registrosCache[entregaId]) {
      setExpandedEntregas(prev => ({ ...prev, [entregaId]: true }));
      return;
    }
    
    // Carregar registros da fila pela empresa
    setLoadingRegistros(prev => ({ ...prev, [entregaId]: true }));
    
    try {
      // Buscar registros pelo empresa_id
      const response = await axios.get(
        `${API}/api/telemedicina-fila/${entrega.empresa_id}`,
        getAuthHeaders()
      );
      
      // Filtrar apenas os registros desta entrega
      const registrosEntrega = (response.data.registros || []).filter(
        r => entrega.registros_ids.includes(r.id)
      );
      
      setRegistrosCache(prev => ({ ...prev, [entregaId]: registrosEntrega }));
      setExpandedEntregas(prev => ({ ...prev, [entregaId]: true }));
    } catch (error) {
      console.error('Erro ao carregar registros:', error);
      toast.error('Erro ao carregar detalhes da entrega');
    } finally {
      setLoadingRegistros(prev => ({ ...prev, [entregaId]: false }));
    }
  };

  // Processar registro individual
  const handleProcessarIndividual = (registro, entregaId) => {
    setSelectedRegistro({ ...registro, entregaId });
    setProcessarForm({ status: 'processado', erro_mensagem: '' });
    setShowProcessarModal(true);
  };

  const submitProcessarIndividual = async () => {
    if (!selectedRegistro) return;
    
    setProcessing(true);
    try {
      await axios.post(
        `${API}/api/telemedicina-fila/admin/processar/${selectedRegistro.id}`,
        {
          status: processarForm.status,
          erro_mensagem: processarForm.status === 'erro' ? processarForm.erro_mensagem : null
        },
        getAuthHeaders()
      );
      
      toast.success(`Registro ${processarForm.status === 'processado' ? 'processado' : 'marcado como erro'}`);
      setShowProcessarModal(false);
      
      // Limpar cache e recarregar
      setRegistrosCache(prev => {
        const updated = { ...prev };
        delete updated[selectedRegistro.entregaId];
        return updated;
      });
      loadEntregas();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao processar registro');
    } finally {
      setProcessing(false);
    }
  };

  // Processar lote (todos os registros de uma entrega)
  const handleProcessarLote = async (entrega) => {
    if (!window.confirm(`Processar todos os ${entrega.quantidade} registro(s) desta entrega?`)) {
      return;
    }
    
    setProcessing(true);
    try {
      await axios.post(
        `${API}/api/telemedicina-fila/admin/processar-lote`,
        null,
        {
          ...getAuthHeaders(),
          params: {
            registro_ids: entrega.registros_ids,
            status: 'processado'
          }
        }
      );
      
      toast.success(`${entrega.quantidade} registro(s) processado(s)`);
      
      // Limpar cache e recarregar
      setRegistrosCache(prev => {
        const updated = { ...prev };
        delete updated[entrega.id];
        return updated;
      });
      loadEntregas();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao processar lote');
    } finally {
      setProcessing(false);
    }
  };

  // Stats
  const stats = {
    total: entregas.length,
    pendentes: entregas.filter(e => e.status === 'pendente').length,
    processadas: entregas.filter(e => e.status === 'processado').length,
    totalRegistros: entregas.reduce((sum, e) => sum + e.quantidade, 0)
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="admin-telemedicina-page">
      <AdminSidebar />
      
      <div className="pl-64">
        <div className="p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Stethoscope className="h-7 w-7 text-teal-600" />
                Telemedicina - Entregas
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                Processar cadastros de telemedicina enviados pelas empresas
              </p>
            </div>
            <Button 
              onClick={loadEntregas}
              variant="outline"
              data-testid="refresh-btn"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Total Entregas</p>
                    <p className="text-2xl font-bold">{stats.total}</p>
                  </div>
                  <Package className="h-8 w-8 text-slate-300" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Pendentes</p>
                    <p className="text-2xl font-bold text-amber-600">{stats.pendentes}</p>
                  </div>
                  <Clock className="h-8 w-8 text-amber-300" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Processadas</p>
                    <p className="text-2xl font-bold text-green-600">{stats.processadas}</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-green-300" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Total Registros</p>
                    <p className="text-2xl font-bold text-teal-600">{stats.totalRegistros}</p>
                  </div>
                  <Users className="h-8 w-8 text-teal-300" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Lista de Entregas */}
          <Card className="bg-white">
            <CardHeader>
              <CardTitle>Entregas Recebidas</CardTitle>
              <CardDescription>
                Cadastros de telemedicina enviados pelo RH das empresas
              </CardDescription>
            </CardHeader>
            <CardContent>
              {entregas.length === 0 ? (
                <div className="text-center py-12">
                  <Stethoscope className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-700 mb-2">Nenhuma entrega pendente</h3>
                  <p className="text-slate-500">
                    Entregas de telemedicina das empresas aparecerão aqui
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {entregas.map(entrega => {
                    const statusInfo = STATUS_ENTREGA[entrega.status] || STATUS_ENTREGA.pendente;
                    const StatusIcon = statusInfo.icon;
                    const isExpanded = expandedEntregas[entrega.id];
                    const registros = registrosCache[entrega.id] || [];
                    const isLoadingReg = loadingRegistros[entrega.id];
                    
                    return (
                      <div 
                        key={entrega.id} 
                        className="border rounded-lg overflow-hidden"
                        data-testid={`entrega-${entrega.id}`}
                      >
                        {/* Header da Entrega */}
                        <div className={`p-4 ${entrega.status === 'pendente' ? 'bg-amber-50' : 'bg-white'}`}>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="flex-shrink-0">
                                <Building2 className="h-10 w-10 text-slate-400 p-2 bg-slate-100 rounded-lg" />
                              </div>
                              <div>
                                <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                                  {entrega.empresa_nome}
                                  <Badge className={statusInfo.color}>
                                    <StatusIcon className="h-3 w-3 mr-1" />
                                    {statusInfo.label}
                                  </Badge>
                                </h4>
                                <div className="flex items-center gap-4 mt-1 text-sm text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <Users className="h-4 w-4" />
                                    {entrega.quantidade} registro(s)
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Send className="h-4 w-4" />
                                    {entrega.enviado_por_nome}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Calendar className="h-4 w-4" />
                                    {new Date(entrega.created_at).toLocaleString('pt-BR')}
                                  </span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              {entrega.status === 'pendente' && (
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700"
                                  onClick={() => handleProcessarLote(entrega)}
                                  disabled={processing}
                                  data-testid={`processar-lote-${entrega.id}`}
                                >
                                  <CheckCircle2 className="h-4 w-4 mr-1" />
                                  Processar Lote
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => loadRegistrosEntrega(entrega)}
                                disabled={isLoadingReg}
                                data-testid={`ver-itens-${entrega.id}`}
                              >
                                {isLoadingReg ? (
                                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                                ) : (
                                  <Eye className="h-4 w-4 mr-1" />
                                )}
                                {isExpanded ? 'Ocultar' : 'Ver Itens'}
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4 ml-1" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 ml-1" />
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                        
                        {/* Registros Expandidos */}
                        {isExpanded && (
                          <div className="border-t bg-slate-50 p-4">
                            <h5 className="text-sm font-medium text-slate-700 mb-3">
                              Registros desta entrega:
                            </h5>
                            {registros.length === 0 ? (
                              <p className="text-slate-500 text-sm">Nenhum registro encontrado</p>
                            ) : (
                              <div className="space-y-2">
                                {registros.map(reg => {
                                  const regStatusInfo = STATUS_REGISTRO[reg.status] || STATUS_REGISTRO.recebido;
                                  const dados = reg.dados_formulario || {};
                                  
                                  return (
                                    <div 
                                      key={reg.id}
                                      className="p-3 bg-white border rounded-lg"
                                      data-testid={`registro-${reg.id}`}
                                    >
                                      <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                          <div className="flex items-center gap-2">
                                            <User className="h-4 w-4 text-slate-400" />
                                            <span className="font-medium text-slate-900">
                                              {dados.nome_completo || 'Nome não informado'}
                                            </span>
                                            <Badge className={regStatusInfo.color} variant="outline">
                                              {regStatusInfo.label}
                                            </Badge>
                                          </div>
                                          <div className="flex items-center gap-4 mt-1 text-xs text-slate-500">
                                            {dados.telefone && (
                                              <span className="flex items-center gap-1">
                                                <Phone className="h-3 w-3" />
                                                {dados.telefone}
                                              </span>
                                            )}
                                            {dados.email && (
                                              <span className="flex items-center gap-1">
                                                <Mail className="h-3 w-3" />
                                                {dados.email}
                                              </span>
                                            )}
                                            {dados.setor && (
                                              <span>Setor: {dados.setor}</span>
                                            )}
                                            {dados.cargo && (
                                              <span>Cargo: {dados.cargo}</span>
                                            )}
                                          </div>
                                          {reg.erro_mensagem && (
                                            <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-700 flex items-center gap-1">
                                              <AlertTriangle className="h-3 w-3" />
                                              {reg.erro_mensagem}
                                            </div>
                                          )}
                                        </div>
                                        
                                        {reg.status === 'enviado_admin' && (
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleProcessarIndividual(reg, entrega.id)}
                                            disabled={processing}
                                            data-testid={`processar-${reg.id}`}
                                          >
                                            Processar
                                          </Button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal Processar Individual */}
      <Dialog open={showProcessarModal} onOpenChange={setShowProcessarModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Processar Registro</DialogTitle>
            <DialogDescription>
              {selectedRegistro?.dados_formulario?.nome_completo || 'Colaborador'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>Resultado do Processamento</Label>
              <div className="flex gap-3 mt-2">
                <Button
                  variant={processarForm.status === 'processado' ? 'default' : 'outline'}
                  className={processarForm.status === 'processado' ? 'bg-green-600 hover:bg-green-700' : ''}
                  onClick={() => setProcessarForm({ ...processarForm, status: 'processado' })}
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Processado
                </Button>
                <Button
                  variant={processarForm.status === 'erro' ? 'default' : 'outline'}
                  className={processarForm.status === 'erro' ? 'bg-red-600 hover:bg-red-700' : ''}
                  onClick={() => setProcessarForm({ ...processarForm, status: 'erro' })}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Erro
                </Button>
              </div>
            </div>
            
            {processarForm.status === 'erro' && (
              <div>
                <Label>Mensagem de Erro</Label>
                <Input
                  value={processarForm.erro_mensagem}
                  onChange={(e) => setProcessarForm({ ...processarForm, erro_mensagem: e.target.value })}
                  placeholder="Descreva o motivo do erro..."
                  data-testid="erro-mensagem-input"
                />
              </div>
            )}
            
            <div className="flex gap-3 pt-2">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setShowProcessarModal(false)}
              >
                Cancelar
              </Button>
              <Button 
                className={`flex-1 ${processarForm.status === 'processado' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
                onClick={submitProcessarIndividual}
                disabled={processing || (processarForm.status === 'erro' && !processarForm.erro_mensagem)}
                data-testid="confirmar-processar-btn"
              >
                {processing && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Confirmar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminTelemedicinePage;

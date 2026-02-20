import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import AdminSidebar from '@/components/AdminSidebar';
import { 
  Building2, Users, CreditCard, CheckCircle2, Clock, XCircle,
  AlertTriangle, Download, Eye, RefreshCw, Bell, FileText,
  ArrowLeft, Search, Filter, MoreVertical, Ban, Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

const API = process.env.REACT_APP_BACKEND_URL;

const STATUS_CONFIG = {
  pending_payment: { label: 'Aguardando Pagamento', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  payment_received: { label: 'Pagamento Confirmado', color: 'bg-blue-100 text-blue-800', icon: CreditCard },
  training_scheduled: { label: 'Treinamento Agendado', color: 'bg-purple-100 text-purple-800', icon: Users },
  registering_employees: { label: 'Cadastrando Colaboradores', color: 'bg-indigo-100 text-indigo-800', icon: Users },
  pending_activation: { label: 'Aguardando Ativação', color: 'bg-orange-100 text-orange-800', icon: Clock },
  active: { label: 'Ativo', color: 'bg-green-100 text-green-800', icon: CheckCircle2 },
  blocked: { label: 'Bloqueado', color: 'bg-red-100 text-red-800', icon: Ban },
  cancelled: { label: 'Cancelado', color: 'bg-slate-100 text-slate-800', icon: XCircle }
};

function AdminSelfRegistrations() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [registrations, setRegistrations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [employeeExports, setEmployeeExports] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedReg, setSelectedReg] = useState(null);
  const [actionModal, setActionModal] = useState({ open: false, type: '', reg: null });
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const [regsRes, notifsRes, exportsRes] = await Promise.all([
        axios.get(`${API}/api/admin/self-registrations${statusFilter ? `?status=${statusFilter}` : ''}`, { headers }),
        axios.get(`${API}/api/admin/notifications`, { headers }),
        axios.get(`${API}/api/admin/employee-exports`, { headers })
      ]);
      
      setRegistrations(regsRes.data || []);
      setNotifications(notifsRes.data || []);
      setEmployeeExports(exportsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPayment = async (reg) => {
    setProcessing(true);
    try {
      const res = await axios.post(
        `${API}/api/admin/self-registrations/${reg.id}/confirm-payment`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Pagamento confirmado! Credenciais criadas.');
      // Show temporary password
      if (res.data.temp_password) {
        toast.info(`Senha temporária: ${res.data.temp_password}`, { duration: 10000 });
      }
      setActionModal({ open: false, type: '', reg: null });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao confirmar pagamento');
    } finally {
      setProcessing(false);
    }
  };

  const handleBlock = async (reg) => {
    setProcessing(true);
    try {
      await axios.post(
        `${API}/api/admin/self-registrations/${reg.id}/block`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Cadastro bloqueado');
      setActionModal({ open: false, type: '', reg: null });
      fetchData();
    } catch (error) {
      toast.error('Erro ao bloquear');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = async (reg) => {
    setProcessing(true);
    try {
      await axios.post(
        `${API}/api/admin/self-registrations/${reg.id}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Cadastro cancelado');
      setActionModal({ open: false, type: '', reg: null });
      fetchData();
    } catch (error) {
      toast.error('Erro ao cancelar');
    } finally {
      setProcessing(false);
    }
  };

  const handleActivate = async (reg) => {
    if (!reg.tenant_id) {
      toast.error('Empresa ainda não tem tenant criado');
      return;
    }
    setProcessing(true);
    try {
      await axios.post(
        `${API}/api/admin/tenants/${reg.tenant_id}/activate`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Empresa ativada! Primeira cobrança em 30 dias.');
      setActionModal({ open: false, type: '', reg: null });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao ativar');
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadTxt = async (fileId, filename) => {
    try {
      const response = await axios.get(
        `${API}/api/admin/employee-exports/${fileId}/download`,
        { 
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob'
        }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Download iniciado');
    } catch (error) {
      toast.error('Erro ao baixar arquivo');
    }
  };

  const markNotificationRead = async (notifId) => {
    try {
      await axios.post(
        `${API}/api/admin/notifications/${notifId}/read`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchData();
    } catch (error) {
      console.error('Error marking notification read:', error);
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

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  };

  const filteredRegistrations = registrations.filter(reg => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      reg.razao_social?.toLowerCase().includes(searchLower) ||
      reg.cnpj?.includes(search) ||
      reg.email?.toLowerCase().includes(searchLower)
    );
  });

  // Stats
  const stats = {
    total: registrations.length,
    pending_payment: registrations.filter(r => r.status === 'pending_payment').length,
    pending_activation: registrations.filter(r => r.status === 'pending_activation').length,
    active: registrations.filter(r => r.status === 'active').length
  };

  const unreadNotifications = notifications.filter(n => !n.read);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/admin" className="text-slate-400 hover:text-slate-600">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div className="flex items-center gap-2">
                <Building2 className="h-6 w-6 text-teal-600" />
                <h1 className="text-xl font-bold text-slate-900">Cadastros Self-Service</h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={fetchData} data-testid="refresh-btn">
                <RefreshCw className="h-4 w-4" />
              </Button>
              {unreadNotifications.length > 0 && (
                <Badge className="bg-red-500">{unreadNotifications.length} novas</Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                  <Building2 className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
                  <p className="text-xs text-slate-500">Total</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Clock className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-yellow-700">{stats.pending_payment}</p>
                  <p className="text-xs text-slate-500">Aguardando Pgto</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-orange-700">{stats.pending_activation}</p>
                  <p className="text-xs text-slate-500">Aguardando Ativação</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-700">{stats.active}</p>
                  <p className="text-xs text-slate-500">Ativos</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="registrations" className="space-y-4">
          <TabsList>
            <TabsTrigger value="registrations">Cadastros</TabsTrigger>
            <TabsTrigger value="notifications">
              Notificações
              {unreadNotifications.length > 0 && (
                <Badge className="ml-2 bg-red-500 text-xs">{unreadNotifications.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="exports">Arquivos TXT</TabsTrigger>
          </TabsList>

          {/* Registrations Tab */}
          <TabsContent value="registrations">
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-4 mb-4">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Buscar por razão social, CNPJ ou email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filtrar por status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="pending_payment">Aguardando Pagamento</SelectItem>
                  <SelectItem value="payment_received">Pagamento Confirmado</SelectItem>
                  <SelectItem value="pending_activation">Aguardando Ativação</SelectItem>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="blocked">Bloqueado</SelectItem>
                  <SelectItem value="cancelled">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Table */}
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Empresa</TableHead>
                      <TableHead>Colaboradores</TableHead>
                      <TableHead>Setup</TableHead>
                      <TableHead>Mensal</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Criado em</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                          Carregando...
                        </TableCell>
                      </TableRow>
                    ) : filteredRegistrations.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                          Nenhum cadastro encontrado
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredRegistrations.map((reg) => {
                        const statusConfig = STATUS_CONFIG[reg.status] || STATUS_CONFIG.pending_payment;
                        const StatusIcon = statusConfig.icon;
                        
                        return (
                          <TableRow key={reg.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium text-slate-900">{reg.razao_social}</p>
                                <p className="text-xs text-slate-500">{reg.cnpj}</p>
                                <p className="text-xs text-slate-400">{reg.email}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="font-semibold">{reg.num_colaboradores}</span>
                            </TableCell>
                            <TableCell>{formatCurrency(reg.setup_fee)}</TableCell>
                            <TableCell>{formatCurrency(reg.monthly_value)}</TableCell>
                            <TableCell>
                              <Badge className={statusConfig.color}>
                                <StatusIcon className="h-3 w-3 mr-1" />
                                {statusConfig.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-slate-500">
                              {formatDate(reg.created_at)}
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => setSelectedReg(reg)}>
                                    <Eye className="h-4 w-4 mr-2" />
                                    Ver Detalhes
                                  </DropdownMenuItem>
                                  
                                  {reg.status === 'pending_payment' && (
                                    <DropdownMenuItem 
                                      onClick={() => setActionModal({ open: true, type: 'confirm', reg })}
                                      className="text-green-600"
                                    >
                                      <CheckCircle2 className="h-4 w-4 mr-2" />
                                      Confirmar Pagamento
                                    </DropdownMenuItem>
                                  )}
                                  
                                  {reg.status === 'pending_activation' && (
                                    <DropdownMenuItem 
                                      onClick={() => setActionModal({ open: true, type: 'activate', reg })}
                                      className="text-green-600"
                                    >
                                      <CheckCircle2 className="h-4 w-4 mr-2" />
                                      Ativar Empresa
                                    </DropdownMenuItem>
                                  )}
                                  
                                  {!['cancelled', 'blocked', 'active'].includes(reg.status) && (
                                    <>
                                      <DropdownMenuItem 
                                        onClick={() => setActionModal({ open: true, type: 'block', reg })}
                                        className="text-orange-600"
                                      >
                                        <Ban className="h-4 w-4 mr-2" />
                                        Bloquear
                                      </DropdownMenuItem>
                                      <DropdownMenuItem 
                                        onClick={() => setActionModal({ open: true, type: 'cancel', reg })}
                                        className="text-red-600"
                                      >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Cancelar
                                      </DropdownMenuItem>
                                    </>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Notificações</CardTitle>
                <CardDescription>Acompanhe as atividades de cadastro</CardDescription>
              </CardHeader>
              <CardContent>
                {notifications.length === 0 ? (
                  <p className="text-center text-slate-500 py-8">Nenhuma notificação</p>
                ) : (
                  <div className="space-y-3">
                    {notifications.map((notif) => (
                      <div 
                        key={notif.id}
                        className={`p-4 rounded-lg border ${notif.read ? 'bg-white' : 'bg-blue-50 border-blue-200'}`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3">
                            <Bell className={`h-5 w-5 mt-0.5 ${notif.read ? 'text-slate-400' : 'text-blue-500'}`} />
                            <div>
                              <p className="font-medium text-slate-900">{notif.title}</p>
                              <p className="text-sm text-slate-600">{notif.message}</p>
                              <p className="text-xs text-slate-400 mt-1">{formatDate(notif.created_at)}</p>
                            </div>
                          </div>
                          {!notif.read && (
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => markNotificationRead(notif.id)}
                            >
                              Marcar como lida
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Exports Tab */}
          <TabsContent value="exports">
            <Card>
              <CardHeader>
                <CardTitle>Arquivos TXT de Colaboradores</CardTitle>
                <CardDescription>Downloads para integração com NR-1 SOCIAL</CardDescription>
              </CardHeader>
              <CardContent>
                {employeeExports.length === 0 ? (
                  <p className="text-center text-slate-500 py-8">Nenhum arquivo gerado</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Empresa</TableHead>
                        <TableHead>Colaboradores</TableHead>
                        <TableHead>Gerado em</TableHead>
                        <TableHead className="text-right">Download</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {employeeExports.map((exp) => (
                        <TableRow key={exp.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{exp.tenant_name || 'N/A'}</p>
                              <p className="text-xs text-slate-500">{exp.tenant_cnpj || exp.filename}</p>
                            </div>
                          </TableCell>
                          <TableCell>{exp.employee_count}</TableCell>
                          <TableCell className="text-sm text-slate-500">
                            {formatDate(exp.created_at)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDownloadTxt(exp.id, exp.filename)}
                            >
                              <Download className="h-4 w-4 mr-2" />
                              Baixar TXT
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Details Modal */}
      <Dialog open={!!selectedReg} onOpenChange={() => setSelectedReg(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalhes do Cadastro</DialogTitle>
          </DialogHeader>
          {selectedReg && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500">Razão Social</p>
                  <p className="font-medium">{selectedReg.razao_social}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">CNPJ</p>
                  <p className="font-medium">{selectedReg.cnpj}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Email</p>
                  <p className="font-medium">{selectedReg.email}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">WhatsApp</p>
                  <p className="font-medium">{selectedReg.whatsapp}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Responsável</p>
                  <p className="font-medium">{selectedReg.responsavel_nome}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Colaboradores</p>
                  <p className="font-medium">{selectedReg.num_colaboradores}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Setup</p>
                  <p className="font-medium">{formatCurrency(selectedReg.setup_fee)}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Mensal</p>
                  <p className="font-medium">{formatCurrency(selectedReg.monthly_value)}</p>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <p className="text-sm text-slate-500 mb-2">Timeline</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Criado em</span>
                    <span>{formatDate(selectedReg.created_at)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Vencimento pagamento</span>
                    <span>{formatDate(selectedReg.payment_due_date)}</span>
                  </div>
                  {selectedReg.payment_received_at && (
                    <div className="flex justify-between text-green-600">
                      <span>Pagamento confirmado</span>
                      <span>{formatDate(selectedReg.payment_received_at)}</span>
                    </div>
                  )}
                  {selectedReg.employees_finalized_at && (
                    <div className="flex justify-between text-blue-600">
                      <span>Colaboradores finalizados</span>
                      <span>{formatDate(selectedReg.employees_finalized_at)}</span>
                    </div>
                  )}
                  {selectedReg.activation_date && (
                    <div className="flex justify-between text-green-600">
                      <span>Ativação</span>
                      <span>{formatDate(selectedReg.activation_date)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedReg(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Action Confirmation Modal */}
      <Dialog open={actionModal.open} onOpenChange={() => setActionModal({ open: false, type: '', reg: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionModal.type === 'confirm' && 'Confirmar Pagamento'}
              {actionModal.type === 'activate' && 'Ativar Empresa'}
              {actionModal.type === 'block' && 'Bloquear Cadastro'}
              {actionModal.type === 'cancel' && 'Cancelar Cadastro'}
            </DialogTitle>
            <DialogDescription>
              {actionModal.type === 'confirm' && 'Confirma que o pagamento de setup foi recebido? Será criado o tenant e usuário RH.'}
              {actionModal.type === 'activate' && 'Confirma que o acesso médico foi liberado? A primeira cobrança será em 30 dias.'}
              {actionModal.type === 'block' && 'Tem certeza que deseja bloquear este cadastro?'}
              {actionModal.type === 'cancel' && 'Tem certeza que deseja cancelar este cadastro? Esta ação não pode ser desfeita.'}
            </DialogDescription>
          </DialogHeader>
          
          {actionModal.reg && (
            <div className="py-4">
              <p className="font-medium">{actionModal.reg.razao_social}</p>
              <p className="text-sm text-slate-500">{actionModal.reg.email}</p>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionModal({ open: false, type: '', reg: null })}>
              Cancelar
            </Button>
            <Button
              disabled={processing}
              className={
                actionModal.type === 'confirm' || actionModal.type === 'activate' 
                  ? 'bg-green-600 hover:bg-green-700' 
                  : actionModal.type === 'block'
                  ? 'bg-orange-600 hover:bg-orange-700'
                  : 'bg-red-600 hover:bg-red-700'
              }
              onClick={() => {
                if (actionModal.type === 'confirm') handleConfirmPayment(actionModal.reg);
                else if (actionModal.type === 'activate') handleActivate(actionModal.reg);
                else if (actionModal.type === 'block') handleBlock(actionModal.reg);
                else if (actionModal.type === 'cancel') handleCancel(actionModal.reg);
              }}
            >
              {processing ? 'Processando...' : 'Confirmar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminSelfRegistrations;

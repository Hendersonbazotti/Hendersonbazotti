import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import {
  Users, UserPlus, Mail, Phone, Shield, Building2, Trash2, Edit2,
  Loader2, RefreshCw, Copy, Send, CheckCircle2, Clock, XCircle,
  ChevronDown, MoreHorizontal, Eye, EyeOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import EmpresaSidebar from '@/components/EmpresaSidebar';

const API = process.env.REACT_APP_BACKEND_URL;

const ROLE_COLORS = {
  admin_empresa: 'bg-purple-100 text-purple-700',
  rh: 'bg-blue-100 text-blue-700',
  diretor: 'bg-amber-100 text-amber-700',
  gestor: 'bg-green-100 text-green-700',
  ouvidoria: 'bg-slate-100 text-slate-700',
};

function GestaoUsuariosPage() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [stats, setStats] = useState({});
  const [roles, setRoles] = useState([]);
  const [sectors, setSectors] = useState([]);
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    role: '',
    phone: '',
    sector_id: ''
  });

  const empresaId = user?.empresa_id || user?.tenant_id;
  const canManageUsers = ['admin', 'empresa', 'admin_empresa', 'rh'].includes(user?.role);

  useEffect(() => {
    if (empresaId && token) {
      loadData();
    }
  }, [empresaId, token]);

  const loadData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      // Load users, roles and sectors in parallel
      const [usersRes, rolesRes, sectorsRes] = await Promise.all([
        axios.get(`${API}/api/empresa-usuarios/${empresaId}`, { headers }),
        axios.get(`${API}/api/empresa-usuarios/roles`, { headers }),
        axios.get(`${API}/api/company/${empresaId}/departments`, { headers }).catch(() => ({ data: { departments: [] } }))
      ]);
      
      setUsers(usersRes.data.users || []);
      setPendingInvites(usersRes.data.pending_invites || []);
      setStats(usersRes.data.stats || {});
      setRoles(rolesRes.data.roles || []);
      setSectors(sectorsRes.data.departments || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.name || !formData.role) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    if (formData.role === 'gestor' && !formData.sector_id) {
      toast.error('Selecione um setor para o Gestor');
      return;
    }
    
    try {
      setSubmitting(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      const response = await axios.post(
        `${API}/api/empresa-usuarios/${empresaId}`,
        formData,
        { headers }
      );
      
      toast.success(response.data.message);
      
      // Show invite link
      if (response.data.invite_link) {
        toast.info(
          <div>
            <p className="font-semibold">Link de Convite:</p>
            <p className="text-xs break-all">{response.data.invite_link}</p>
          </div>,
          { duration: 10000 }
        );
      }
      
      setShowCreateModal(false);
      setFormData({ email: '', name: '', role: '', phone: '', sector_id: '' });
      loadData();
    } catch (error) {
      console.error('Erro ao criar usuário:', error);
      toast.error(error.response?.data?.detail || 'Erro ao criar usuário');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    
    if (!selectedUser) return;
    
    try {
      setSubmitting(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      await axios.put(
        `${API}/api/empresa-usuarios/${empresaId}/user/${selectedUser.id}`,
        {
          name: formData.name,
          role: formData.role,
          phone: formData.phone,
          sector_id: formData.sector_id || null
        },
        { headers }
      );
      
      toast.success('Usuário atualizado com sucesso');
      setShowEditModal(false);
      setSelectedUser(null);
      loadData();
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error);
      toast.error(error.response?.data?.detail || 'Erro ao atualizar usuário');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivateUser = async (userId, userName) => {
    if (!confirm(`Deseja desativar o usuário "${userName}"?`)) return;
    
    try {
      const headers = { Authorization: `Bearer ${token}` };
      await axios.delete(`${API}/api/empresa-usuarios/${empresaId}/user/${userId}`, { headers });
      toast.success('Usuário desativado');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao desativar usuário');
    }
  };

  const handleCancelInvite = async (inviteId) => {
    if (!confirm('Deseja cancelar este convite?')) return;
    
    try {
      const headers = { Authorization: `Bearer ${token}` };
      await axios.delete(`${API}/api/empresa-usuarios/${empresaId}/invite/${inviteId}`, { headers });
      toast.success('Convite cancelado');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao cancelar convite');
    }
  };

  const handleResendInvite = async (inviteId) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.post(
        `${API}/api/empresa-usuarios/${empresaId}/invite/${inviteId}/resend`,
        {},
        { headers }
      );
      toast.success('Convite reenviado');
      
      if (response.data.invite_link) {
        navigator.clipboard.writeText(response.data.invite_link);
        toast.info('Link copiado para a área de transferência');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao reenviar convite');
    }
  };

  const handleEnviarParaAssinatura = async (userId, userName, userRole) => {
    try {
      setSubmitting(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      const response = await axios.post(
        `${API}/api/empresa-usuarios/${empresaId}/user/${userId}/enviar-assinatura`,
        { role: userRole },
        { headers }
      );
      
      toast.success(`Documento enviado para ${userName} assinar`);
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar para assinatura');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (u) => {
    setSelectedUser(u);
    setFormData({
      email: u.email,
      name: u.name,
      role: u.role,
      phone: u.phone || '',
      sector_id: u.sector_id || ''
    });
    setShowEditModal(true);
  };

  const getRoleBadge = (role, roleLabel) => {
    const colorClass = ROLE_COLORS[role] || 'bg-slate-100 text-slate-700';
    return (
      <Badge className={colorClass}>
        {roleLabel || role}
      </Badge>
    );
  };

  if (!canManageUsers) {
    return (
      <div className="min-h-screen bg-slate-50">
        <EmpresaSidebar />
        <div className="pl-64 p-8">
          <Card className="p-12 text-center">
            <Shield className="h-16 w-16 text-slate-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-700">Acesso Restrito</h2>
            <p className="text-slate-500 mt-2">Apenas RH e Administradores podem gerenciar usuários</p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="gestao-usuarios-page">
      <EmpresaSidebar />
      
      <div className="pl-64">
        <div className="p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="h-7 w-7 text-teal-600" />
                Gestão de Usuários
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                Gerencie o acesso de gestores e diretores ao sistema
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={loadData} disabled={loading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
              <Button 
                className="bg-teal-600 hover:bg-teal-700"
                onClick={() => {
                  setFormData({ email: '', name: '', role: '', phone: '', sector_id: '' });
                  setShowCreateModal(true);
                }}
                data-testid="btn-novo-usuario"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Novo Usuário
              </Button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Total de Usuários</p>
                    <p className="text-2xl font-bold">{stats.total_users || 0}</p>
                  </div>
                  <Users className="h-8 w-8 text-slate-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Ativos</p>
                    <p className="text-2xl font-bold text-green-600">{stats.active_users || 0}</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-green-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Convites Pendentes</p>
                    <p className="text-2xl font-bold text-amber-600">{stats.pending_invites || 0}</p>
                  </div>
                  <Clock className="h-8 w-8 text-amber-300" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Gestores</p>
                    <p className="text-2xl font-bold text-blue-600">{stats.by_role?.gestor || 0}</p>
                  </div>
                  <Shield className="h-8 w-8 text-blue-300" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="users" className="space-y-4">
            <TabsList>
              <TabsTrigger value="users" data-testid="tab-usuarios">
                Usuários ({users.length})
              </TabsTrigger>
              <TabsTrigger value="invites" data-testid="tab-convites">
                Convites Pendentes ({pendingInvites.length})
              </TabsTrigger>
            </TabsList>

            {/* Users Tab */}
            <TabsContent value="users">
              <Card>
                <CardContent className="p-0">
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
                    </div>
                  ) : users.length === 0 ? (
                    <div className="text-center py-12">
                      <Users className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-slate-700">Nenhum usuário cadastrado</h3>
                      <p className="text-slate-500">Clique em "Novo Usuário" para convidar alguém</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nome</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Cargo</TableHead>
                          <TableHead>Setor</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {users.map((u) => (
                          <TableRow key={u.id} data-testid={`user-row-${u.id}`}>
                            <TableCell className="font-medium">{u.name}</TableCell>
                            <TableCell className="text-slate-500">{u.email}</TableCell>
                            <TableCell>{getRoleBadge(u.role, u.role_label)}</TableCell>
                            <TableCell className="text-slate-500">
                              {u.sector_name || '-'}
                            </TableCell>
                            <TableCell>
                              {u.is_active !== false ? (
                                <Badge className="bg-green-100 text-green-700">Ativo</Badge>
                              ) : (
                                <Badge className="bg-red-100 text-red-700">Inativo</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                {/* Botão Enviar para Assinatura */}
                                {(u.role === 'gestor' || u.role === 'diretor' || u.role === 'coordenador') && (
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    className="text-teal-600 border-teal-300 hover:bg-teal-50"
                                    onClick={() => handleEnviarParaAssinatura(u.id, u.name, u.role)}
                                    disabled={submitting}
                                    title="Enviar documento para assinatura"
                                    data-testid={`btn-enviar-assinatura-${u.id}`}
                                  >
                                    <Send className="h-4 w-4 mr-1" />
                                    Enviar p/ Assinatura
                                  </Button>
                                )}
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => openEditModal(u)}>
                                      <Edit2 className="h-4 w-4 mr-2" />
                                      Editar
                                    </DropdownMenuItem>
                                    <DropdownMenuItem 
                                      onClick={() => handleEnviarParaAssinatura(u.id, u.name, u.role)}
                                    >
                                      <Send className="h-4 w-4 mr-2" />
                                      Enviar para Assinatura
                                    </DropdownMenuItem>
                                    {u.id !== user?.id && (
                                      <DropdownMenuItem 
                                        className="text-red-600"
                                        onClick={() => handleDeactivateUser(u.id, u.name)}
                                      >
                                        <XCircle className="h-4 w-4 mr-2" />
                                        Desativar
                                      </DropdownMenuItem>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Invites Tab */}
            <TabsContent value="invites">
              <Card>
                <CardContent className="p-0">
                  {pendingInvites.length === 0 ? (
                    <div className="text-center py-12">
                      <Mail className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-slate-700">Nenhum convite pendente</h3>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nome</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Cargo</TableHead>
                          <TableHead>Enviado em</TableHead>
                          <TableHead>Expira em</TableHead>
                          <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pendingInvites.map((invite) => (
                          <TableRow key={invite.id || invite.token}>
                            <TableCell className="font-medium">{invite.name}</TableCell>
                            <TableCell className="text-slate-500">{invite.email}</TableCell>
                            <TableCell>{getRoleBadge(invite.role, invite.role_label)}</TableCell>
                            <TableCell className="text-slate-500">
                              {invite.created_at ? new Date(invite.created_at).toLocaleDateString('pt-BR') : '-'}
                            </TableCell>
                            <TableCell className="text-slate-500">
                              {invite.expires_at ? new Date(invite.expires_at).toLocaleDateString('pt-BR') : '-'}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  onClick={() => handleResendInvite(invite.id)}
                                  title="Reenviar convite"
                                >
                                  <Send className="h-4 w-4" />
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="ghost"
                                  className="text-red-600 hover:text-red-700"
                                  onClick={() => handleCancelInvite(invite.id)}
                                  title="Cancelar convite"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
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
        </div>
      </div>

      {/* Create User Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Convidar Novo Usuário</DialogTitle>
            <DialogDescription>
              O usuário receberá um link para criar sua senha e acessar o sistema
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateUser}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome Completo *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="Nome do usuário"
                  required
                  data-testid="input-nome"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  placeholder="email@empresa.com"
                  required
                  data-testid="input-email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Cargo/Função *</Label>
                <Select 
                  value={formData.role} 
                  onValueChange={(v) => setFormData({...formData, role: v})}
                >
                  <SelectTrigger data-testid="select-role">
                    <SelectValue placeholder="Selecione o cargo" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        <div>
                          <span className="font-medium">{r.label}</span>
                          <span className="text-xs text-slate-500 ml-2">{r.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {formData.role === 'gestor' && (
                <div className="space-y-2">
                  <Label htmlFor="sector">Setor *</Label>
                  <Select 
                    value={formData.sector_id} 
                    onValueChange={(v) => setFormData({...formData, sector_id: v})}
                  >
                    <SelectTrigger data-testid="select-setor">
                      <SelectValue placeholder="Selecione o setor" />
                    </SelectTrigger>
                    <SelectContent>
                      {sectors.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="phone">Telefone (opcional)</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  placeholder="(11) 99999-9999"
                  data-testid="input-phone"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting} className="bg-teal-600 hover:bg-teal-700">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                Enviar Convite
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Usuário</DialogTitle>
            <DialogDescription>
              Atualize as informações do usuário
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditUser}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nome Completo</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={formData.email} disabled className="bg-slate-100" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-role">Cargo/Função</Label>
                <Select 
                  value={formData.role} 
                  onValueChange={(v) => setFormData({...formData, role: v})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {formData.role === 'gestor' && (
                <div className="space-y-2">
                  <Label htmlFor="edit-sector">Setor</Label>
                  <Select 
                    value={formData.sector_id} 
                    onValueChange={(v) => setFormData({...formData, sector_id: v})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o setor" />
                    </SelectTrigger>
                    <SelectContent>
                      {sectors.map((s) => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Telefone</Label>
                <Input
                  id="edit-phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting} className="bg-teal-600 hover:bg-teal-700">
                {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default GestaoUsuariosPage;

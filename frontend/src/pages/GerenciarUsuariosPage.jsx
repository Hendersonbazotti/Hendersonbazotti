import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { 
  Users, Plus, Edit2, Trash2, Key, ArrowLeft, Shield,
  UserPlus, Mail, Phone, CheckCircle2, XCircle, RefreshCw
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
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

const API = process.env.REACT_APP_BACKEND_URL;

const ROLE_CONFIG = {
  empresa: { label: 'Administrador', color: 'bg-purple-100 text-purple-700', icon: Shield },
  admin_empresa: { label: 'Admin Empresa', color: 'bg-purple-100 text-purple-700', icon: Shield },
  rh: { label: 'RH', color: 'bg-blue-100 text-blue-700', icon: Users },
  ouvidoria: { label: 'Ouvidoria', color: 'bg-amber-100 text-amber-700', icon: Shield },
};

function GerenciarUsuariosPage() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [companyId, setCompanyId] = useState(null);
  
  // Modals
  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState({ open: false, user: null });
  const [resetPasswordModal, setResetPasswordModal] = useState({ open: false, user: null, tempPassword: null });
  const [saving, setSaving] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'rh'
  });

  useEffect(() => {
    fetchCompanyId();
  }, []);

  const fetchCompanyId = async () => {
    try {
      const res = await axios.get(`${API}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.empresa_id) {
        setCompanyId(res.data.empresa_id);
        await fetchUsers(res.data.empresa_id);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Erro ao carregar dados');
    }
  };

  const fetchUsers = async (cId) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/empresa/${cId}/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    if (!formData.name || !formData.email || !formData.role) {
      toast.error('Preencha nome, email e função');
      return false;
    }
    
    return true;
  };

  const handleAdd = async () => {
    if (!validateForm()) return;
    
    setSaving(true);
    try {
      // Send invite instead of creating with password
      const res = await axios.post(`${API}/api/empresa/${companyId}/users/invite`, {
        email: formData.email,
        name: formData.name,
        role: formData.role,
        phone: formData.phone
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success(`Convite enviado para ${formData.email}!`);
      
      // Show invite link for demo/testing
      if (res.data?.invite_link) {
        console.log('Invite link:', res.data.invite_link);
      }
      
      setAddModal(false);
      resetForm();
      fetchUsers(companyId);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar convite');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      phone: '',
      role: 'rh'
    });
  };

  const handleEdit = async () => {
    setSaving(true);
    try {
      await axios.put(
        `${API}/api/empresa/${companyId}/users/${editModal.user.id}`,
        {
          name: formData.name,
          phone: formData.phone,
          role: formData.role
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Usuário atualizado!');
      setEditModal({ open: false, user: null });
      fetchUsers(companyId);
    } catch (error) {
      toast.error('Erro ao atualizar');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Deseja remover este usuário? Esta ação pode ser revertida.')) return;
    
    try {
      await axios.delete(`${API}/api/empresa/${companyId}/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Usuário removido');
      fetchUsers(companyId);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao remover');
    }
  };

  const handleResetPassword = async (userId) => {
    try {
      const res = await axios.post(
        `${API}/api/empresa/${companyId}/users/${userId}/reset-password`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const targetUser = users.find(u => u.id === userId);
      setResetPasswordModal({
        open: true,
        user: targetUser,
        tempPassword: res.data.temporary_password
      });
    } catch (error) {
      toast.error('Erro ao redefinir senha');
    }
  };

  const openEditModal = (u) => {
    setFormData({
      name: u.name,
      email: u.email,
      password: '',
      phone: u.phone || '',
      role: u.role
    });
    setEditModal({ open: true, user: u });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  // Check if current user has permission
  const canManageUsers = ['empresa', 'admin', 'admin_empresa'].includes(user?.role?.toLowerCase());
  
  if (!canManageUsers) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="text-red-600">Acesso Negado</CardTitle>
            <CardDescription>
              Você não tem permissão para gerenciar usuários. Apenas administradores podem acessar esta página.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/dashboard/empresa">
              <Button>Voltar ao Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50" data-testid="gerenciar-usuarios-page">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link to="/dashboard/empresa" className="text-slate-500 hover:text-slate-700">
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <div className="flex items-center gap-2">
                <Users className="h-6 w-6 text-purple-600" />
                <h1 className="text-xl font-bold text-slate-900">Gerenciar Usuários</h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={() => setAddModal(true)} data-testid="add-user-btn">
                <UserPlus className="h-4 w-4 mr-2" />
                Novo Usuário
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Info Alert */}
        <Alert className="mb-6 border-purple-200 bg-purple-50">
          <Shield className="h-4 w-4 text-purple-600" />
          <AlertTitle className="text-purple-800">Controle de Acesso</AlertTitle>
          <AlertDescription className="text-purple-700">
            Aqui você pode criar e gerenciar usuários da sua empresa. Cada função tem acesso a diferentes áreas:
            <ul className="mt-2 space-y-1 text-sm">
              <li>• <strong>Admin Empresa</strong>: Acesso total ao painel da empresa</li>
              <li>• <strong>RH</strong>: Gestão de funcionários e campanhas NR-1</li>
              <li>• <strong>Ouvidoria</strong>: Acesso ao canal de denúncias (painel separado)</li>
            </ul>
          </AlertDescription>
        </Alert>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                  <Users className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{users.length}</p>
                  <p className="text-xs text-slate-500">Total de Usuários</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Shield className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-purple-700">
                    {users.filter(u => ['empresa', 'admin_empresa'].includes(u.role?.toLowerCase())).length}
                  </p>
                  <p className="text-xs text-slate-500">Administradores</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-blue-700">
                    {users.filter(u => u.role?.toLowerCase() === 'rh').length}
                  </p>
                  <p className="text-xs text-slate-500">Usuários RH</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                  <Shield className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-amber-700">
                    {users.filter(u => u.role?.toLowerCase() === 'ouvidoria').length}
                  </p>
                  <p className="text-xs text-slate-500">Ouvidoria</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5" />
              Usuários da Empresa
            </CardTitle>
            <CardDescription>
              Gerencie o acesso dos colaboradores à plataforma
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Função</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                      Nenhum usuário cadastrado
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((u) => {
                    const roleCfg = ROLE_CONFIG[u.role?.toLowerCase()] || ROLE_CONFIG.rh;
                    const isCurrentUser = u.id === user?.id;
                    const isActive = u.is_active !== false;
                    
                    return (
                      <TableRow key={u.id} className={!isActive ? 'opacity-50' : ''}>
                        <TableCell className="font-medium">
                          {u.name}
                          {isCurrentUser && (
                            <Badge variant="outline" className="ml-2 text-xs">Você</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-slate-600">
                            <Mail className="h-3 w-3" />
                            {u.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          {u.phone ? (
                            <div className="flex items-center gap-1 text-slate-600">
                              <Phone className="h-3 w-3" />
                              {u.phone}
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge className={roleCfg.color}>
                            {roleCfg.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {isActive ? (
                            <Badge className="bg-green-100 text-green-700">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Ativo
                            </Badge>
                          ) : (
                            <Badge className="bg-red-100 text-red-700">
                              <XCircle className="h-3 w-3 mr-1" />
                              Inativo
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleResetPassword(u.id)}
                              className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                              title="Redefinir Senha"
                              disabled={isCurrentUser}
                              data-testid={`reset-pwd-${u.id}`}
                            >
                              <Key className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditModal(u)}
                              className="text-slate-500"
                              data-testid={`edit-${u.id}`}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(u.id)}
                              className="text-red-500 hover:text-red-700"
                              disabled={isCurrentUser}
                              data-testid={`delete-${u.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>

      {/* Add User Modal */}
      <Dialog open={addModal} onOpenChange={setAddModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Convidar Usuário
            </DialogTitle>
            <DialogDescription>
              O usuário receberá um email com link para criar sua própria senha
            </DialogDescription>
          </DialogHeader>
          
          {/* Info about invite */}
          <Alert className="border-teal-200 bg-teal-50">
            <Mail className="h-4 w-4 text-teal-600" />
            <AlertDescription className="text-teal-700 text-sm">
              Um link de convite será enviado para o email informado. O usuário criará sua própria senha de forma segura.
            </AlertDescription>
          </Alert>
          
          <div className="space-y-4 py-4">
            <div>
              <Label>Nome Completo *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="João da Silva"
                data-testid="input-name"
              />
            </div>
            <div>
              <Label>Email *</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="joao@empresa.com"
                data-testid="input-email"
              />
            </div>
            <div>
              <Label>Telefone</Label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="(11) 99999-8888"
                data-testid="input-phone"
              />
              <p className="text-xs text-slate-500 mt-1">Necessário para recuperação de senha</p>
            </div>
            <div>
              <Label>Função *</Label>
              <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v })}>
                <SelectTrigger data-testid="select-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin_empresa">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-purple-600" />
                      Admin Empresa - Acesso total
                    </div>
                  </SelectItem>
                  <SelectItem value="rh">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-blue-600" />
                      RH - Gestão de funcionários e NR-1
                    </div>
                  </SelectItem>
                  <SelectItem value="ouvidoria">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-amber-600" />
                      Ouvidoria - Canal de denúncias
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {formData.role === 'ouvidoria' && (
              <Alert className="border-amber-200 bg-amber-50">
                <Shield className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-700 text-sm">
                  Usuários de Ouvidoria acessam pelo <strong>Painel Ouvidoria</strong> (separado do Painel Empresa).
                </AlertDescription>
              </Alert>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => { setAddModal(false); resetForm(); }}>
              Cancelar
            </Button>
            <Button onClick={handleAdd} disabled={saving} data-testid="save-user-btn">
              <Mail className="h-4 w-4 mr-2" />
              {saving ? 'Enviando...' : 'Enviar Convite'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={editModal.open} onOpenChange={(open) => !open && setEditModal({ open: false, user: null })}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Usuário</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label>Nome Completo</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={formData.email}
                disabled
                className="bg-slate-100"
              />
              <p className="text-xs text-slate-500 mt-1">Email não pode ser alterado</p>
            </div>
            <div>
              <Label>Telefone</Label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div>
              <Label>Função</Label>
              <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin_empresa">Admin Empresa</SelectItem>
                  <SelectItem value="rh">RH</SelectItem>
                  <SelectItem value="ouvidoria">Ouvidoria</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditModal({ open: false, user: null })}>
              Cancelar
            </Button>
            <Button onClick={handleEdit} disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Modal */}
      <Dialog open={resetPasswordModal.open} onOpenChange={(open) => !open && setResetPasswordModal({ open: false, user: null, tempPassword: null })}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="h-5 w-5 text-amber-600" />
              Senha Redefinida
            </DialogTitle>
          </DialogHeader>
          
          <div className="py-4">
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-800">Senha temporária gerada</AlertTitle>
              <AlertDescription className="text-green-700">
                A senha de <strong>{resetPasswordModal.user?.name}</strong> foi redefinida.
              </AlertDescription>
            </Alert>
            
            <div className="mt-4 p-4 bg-slate-100 rounded-lg">
              <p className="text-sm text-slate-600 mb-2">Nova senha temporária:</p>
              <p className="text-lg font-mono font-bold text-slate-900 bg-white p-2 rounded border">
                {resetPasswordModal.tempPassword}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                Copie esta senha e compartilhe de forma segura com o usuário.
              </p>
            </div>
            
            <Alert className="mt-4 border-amber-200 bg-amber-50">
              <AlertDescription className="text-amber-700 text-sm">
                O usuário deverá alterar a senha no próximo login.
              </AlertDescription>
            </Alert>
          </div>
          
          <DialogFooter>
            <Button onClick={() => setResetPasswordModal({ open: false, user: null, tempPassword: null })}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default GerenciarUsuariosPage;

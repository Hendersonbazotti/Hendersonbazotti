import React, { useState, useEffect } from 'react';
import { 
  Users, Plus, Shield, Trash2, Edit2, CheckCircle2, X,
  AlertTriangle, Search, Filter, ChevronDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;

const ROLE_LABELS = {
  super_admin: { label: 'Super Admin', color: 'bg-red-100 text-red-700' },
  company_admin: { label: 'Admin da Empresa', color: 'bg-purple-100 text-purple-700' },
  rh_admin: { label: 'RH/SST Admin', color: 'bg-blue-100 text-blue-700' },
  manager: { label: 'Gestor de Setor', color: 'bg-green-100 text-green-700' },
  auditor_readonly: { label: 'Auditor (Leitura)', color: 'bg-slate-100 text-slate-700' },
};

function UserManagementPage() {
  const { token, user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [permissions, setPermissions] = useState([]);
  const [canManageUsers, setCanManageUsers] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [departments, setDepartments] = useState([]);
  
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    password: '',
    role: 'rh_admin',
    assigned_departments: []
  });

  useEffect(() => {
    fetchPermissions();
    fetchUsers();
    fetchDepartments();
  }, [token]);

  const fetchPermissions = async () => {
    try {
      const res = await axios.get(`${API}/api/rbac/permissions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPermissions(res.data.permissions || []);
      setCanManageUsers(res.data.permissions?.includes('manage_users'));
    } catch (error) {
      console.error('Error fetching permissions:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/tenant/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      // If endpoint doesn't exist yet, show empty
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const empresaId = user?.empresa_id;
      if (!empresaId) return;
      const res = await axios.get(`${API}/api/nr1/company/${empresaId}/structure`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDepartments(res.data.departments || []);
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await axios.put(`${API}/api/tenant/users/${editingUser.id}`, {
          name: formData.name,
          role: formData.role,
          assigned_departments: formData.assigned_departments
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Usuário atualizado!');
      } else {
        await axios.post(`${API}/api/tenant/users`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Usuário criado!');
      }
      setShowAddDialog(false);
      setEditingUser(null);
      setFormData({ email: '', name: '', password: '', role: 'rh_admin', assigned_departments: [] });
      fetchUsers();
    } catch (error) {
      console.error('Error saving user:', error);
      toast.error(error.response?.data?.detail || 'Erro ao salvar usuário');
    }
  };

  const handleDelete = async (userId) => {
    if (!confirm('Tem certeza que deseja remover este usuário?')) return;
    try {
      await axios.delete(`${API}/api/tenant/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Usuário removido!');
      fetchUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error(error.response?.data?.detail || 'Erro ao remover usuário');
    }
  };

  const openEditDialog = (user) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      name: user.name,
      password: '',
      role: user.role,
      assigned_departments: user.assigned_departments || []
    });
    setShowAddDialog(true);
  };

  const formatDate = (date) => {
    if (!date) return 'Nunca';
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="p-6" data-testid="user-management-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="h-6 w-6 text-teal-600" />
            Gerenciamento de Usuários
          </h1>
          <p className="text-slate-600 mt-1">
            Gerencie os usuários e permissões da sua empresa
          </p>
        </div>
        
        {canManageUsers && (
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button className="bg-teal-600 hover:bg-teal-700">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Usuário
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>E-mail *</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    disabled={!!editingUser}
                    required
                  />
                </div>
                <div>
                  <Label>Nome *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                  />
                </div>
                {!editingUser && (
                  <div>
                    <Label>Senha *</Label>
                    <Input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      required
                    />
                  </div>
                )}
                <div>
                  <Label>Perfil *</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(value) => setFormData({...formData, role: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="company_admin">Admin da Empresa</SelectItem>
                      <SelectItem value="rh_admin">RH/SST Admin</SelectItem>
                      <SelectItem value="manager">Gestor de Setor</SelectItem>
                      <SelectItem value="auditor_readonly">Auditor (Leitura)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {formData.role === 'manager' && departments.length > 0 && (
                  <div>
                    <Label>Setores atribuídos</Label>
                    <div className="mt-2 space-y-2 max-h-40 overflow-auto">
                      {departments.map(dept => (
                        <label key={dept.id} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={formData.assigned_departments.includes(dept.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({
                                  ...formData,
                                  assigned_departments: [...formData.assigned_departments, dept.id]
                                });
                              } else {
                                setFormData({
                                  ...formData,
                                  assigned_departments: formData.assigned_departments.filter(id => id !== dept.id)
                                });
                              }
                            }}
                            className="rounded border-slate-300"
                          />
                          <span className="text-sm">{dept.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1 bg-teal-600 hover:bg-teal-700">
                    {editingUser ? 'Salvar' : 'Criar Usuário'}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setShowAddDialog(false);
                      setEditingUser(null);
                      setFormData({ email: '', name: '', password: '', role: 'rh_admin', assigned_departments: [] });
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Permissions Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-start gap-3">
          <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
          <div>
            <h3 className="font-medium text-blue-900">Seu perfil: {ROLE_LABELS[permissions[0]]?.label || 'RH Admin'}</h3>
            <p className="text-sm text-blue-700">
              Você tem {permissions.length} permissões. {canManageUsers ? 'Pode gerenciar usuários.' : 'Acesso somente leitura.'}
            </p>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Usuário</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Perfil</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Último acesso</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-700">Status</th>
              {canManageUsers && (
                <th className="text-right px-4 py-3 text-sm font-medium text-slate-700">Ações</th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={canManageUsers ? 5 : 4} className="px-4 py-8 text-center text-slate-500">
                  Carregando...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={canManageUsers ? 5 : 4} className="px-4 py-8 text-center text-slate-500">
                  <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>Nenhum usuário adicional cadastrado.</p>
                  {canManageUsers && (
                    <Button 
                      className="mt-4" 
                      variant="outline" 
                      onClick={() => setShowAddDialog(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Adicionar primeiro usuário
                    </Button>
                  )}
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-slate-900">{u.name}</p>
                      <p className="text-sm text-slate-500">{u.email}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${ROLE_LABELS[u.role]?.color || 'bg-slate-100'}`}>
                      {ROLE_LABELS[u.role]?.label || u.role}
                    </span>
                    {u.role === 'manager' && u.assigned_departments?.length > 0 && (
                      <p className="text-xs text-slate-500 mt-1">
                        {u.assigned_departments.length} setor(es)
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {formatDate(u.last_login)}
                  </td>
                  <td className="px-4 py-3">
                    {u.is_active ? (
                      <span className="flex items-center gap-1 text-green-600 text-sm">
                        <CheckCircle2 className="h-4 w-4" />
                        Ativo
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-slate-400 text-sm">
                        <X className="h-4 w-4" />
                        Inativo
                      </span>
                    )}
                  </td>
                  {canManageUsers && (
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => openEditDialog(u)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-red-600 hover:text-red-700"
                          onClick={() => handleDelete(u.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Role Descriptions */}
      <div className="mt-6 bg-slate-50 rounded-lg p-4">
        <h3 className="font-medium text-slate-900 mb-3">Descrição dos Perfis</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="text-sm">
            <span className="font-medium text-purple-700">Admin da Empresa:</span>
            <p className="text-slate-600">Acesso total + cobrança</p>
          </div>
          <div className="text-sm">
            <span className="font-medium text-blue-700">RH/SST Admin:</span>
            <p className="text-slate-600">Campanhas, relatórios, evidências</p>
          </div>
          <div className="text-sm">
            <span className="font-medium text-green-700">Gestor de Setor:</span>
            <p className="text-slate-600">Apenas setores atribuídos</p>
          </div>
          <div className="text-sm">
            <span className="font-medium text-slate-700">Auditor:</span>
            <p className="text-slate-600">Somente leitura</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserManagementPage;

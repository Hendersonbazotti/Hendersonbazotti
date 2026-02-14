import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { 
  Users, Plus, Trash2, Edit2, ChevronRight, Mail, Check,
  Eye, Loader2, AlertTriangle, Shield, X
} from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

function ViewerUsersPage() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [canAddMore, setCanAddMore] = useState(true);
  const [maxUsers] = useState(4);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'viewer',
    can_sign: false
  });

  const tenantId = user?.empresa_id || user?.tenant_id;

  useEffect(() => {
    if (tenantId) {
      fetchUsers();
    }
  }, [tenantId]);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/api/campaign-results/${tenantId}/viewer-users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data.users || []);
      setCanAddMore(response.data.can_add_more);
    } catch (error) {
      console.error('Error fetching viewer users:', error);
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email) {
      toast.error('Preencha nome e email');
      return;
    }

    if (!formData.email.includes('@')) {
      toast.error('Email inválido');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        await axios.put(
          `${API}/api/campaign-results/${tenantId}/viewer-users/${editingUser.id}`,
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Usuário atualizado com sucesso!');
      } else {
        await axios.post(
          `${API}/api/campaign-results/${tenantId}/viewer-users`,
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const response = await axios.post(
          `${API}/api/campaign-results/${tenantId}/viewer-users`,
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        
        // Mostrar senha temporária se email não foi enviado
        if (response.data.temp_password && !response.data.email_sent) {
          toast.success(
            <div>
              <p className="font-semibold">Usuário criado com sucesso!</p>
              <p className="text-sm mt-1">Senha temporária: <code className="bg-amber-100 text-amber-800 px-1 rounded">{response.data.temp_password}</code></p>
              <p className="text-xs mt-1 text-gray-500">Compartilhe a senha com o usuário</p>
            </div>,
            { duration: 10000 }
          );
        } else {
          toast.success('Usuário criado com sucesso! Email enviado com credenciais.');
        }
      }
      
      setShowModal(false);
      setEditingUser(null);
      setFormData({ name: '', email: '', role: 'viewer', can_sign: false });
      fetchUsers();
    } catch (error) {
      const msg = error.response?.data?.detail || 'Erro ao salvar usuário';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Tem certeza que deseja remover este usuário?')) return;
    
    setDeleting(userId);
    try {
      await axios.delete(
        `${API}/api/campaign-results/${tenantId}/viewer-users/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Usuário removido com sucesso!');
      fetchUsers();
    } catch (error) {
      toast.error('Erro ao remover usuário');
    } finally {
      setDeleting(null);
    }
  };

  const openEditModal = (userToEdit) => {
    setEditingUser(userToEdit);
    setFormData({
      name: userToEdit.name,
      email: userToEdit.email,
      role: userToEdit.role || 'viewer',
      can_sign: userToEdit.can_sign || false
    });
    setShowModal(true);
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setFormData({ name: '', email: '', role: 'viewer', can_sign: false });
    setShowModal(true);
  };

  const getRoleBadge = (role) => {
    const roles = {
      viewer: { label: 'Visualizador', color: 'bg-blue-500/20 text-blue-400' },
      signer: { label: 'Assinante', color: 'bg-green-500/20 text-green-400' },
      admin: { label: 'Admin', color: 'bg-purple-500/20 text-purple-400' }
    };
    const r = roles[role] || roles.viewer;
    return <span className={`px-2 py-1 rounded-full text-xs ${r.color}`}>{r.label}</span>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-teal-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
            <Link to="/dashboard/empresa" className="hover:text-white">Dashboard</Link>
            <ChevronRight className="h-4 w-4" />
            <span className="text-white">Sub-usuários de Visualização</span>
          </div>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2" data-testid="viewer-users-title">
                Sub-usuários de Visualização
              </h1>
              <p className="text-slate-400">
                Gerencie até {maxUsers} usuários que podem visualizar os resultados das campanhas
              </p>
            </div>
            
            <Button
              onClick={openCreateModal}
              disabled={!canAddMore}
              className="bg-teal-600 hover:bg-teal-700"
              data-testid="add-viewer-btn"
            >
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Usuário
            </Button>
          </div>
        </div>

        {/* Limit Info Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-teal-500/20 rounded-xl flex items-center justify-center">
              <Users className="h-6 w-6 text-teal-400" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg font-semibold">{users.length} / {maxUsers}</span>
                <span className="text-slate-400">usuários ativos</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2">
                <div 
                  className="bg-teal-500 rounded-full h-2 transition-all"
                  style={{ width: `${(users.length / maxUsers) * 100}%` }}
                />
              </div>
            </div>
            {!canAddMore && (
              <div className="text-amber-400 text-sm flex items-center gap-1">
                <AlertTriangle className="h-4 w-4" />
                Limite atingido
              </div>
            )}
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 mb-6">
          <div className="flex gap-3">
            <Shield className="h-5 w-5 text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-300">
              <p className="font-medium mb-1">Sobre os sub-usuários</p>
              <ul className="text-blue-400 space-y-1">
                <li>• Esses usuários terão acesso somente para <strong>visualização</strong> dos resultados das campanhas</li>
                <li>• Não poderão editar, criar campanhas ou realizar outras ações administrativas</li>
                <li>• O acesso é vinculado ao email cadastrado - eles farão login com esse email</li>
                <li>• Usuários com permissão de "Assinante" também podem assinar documentos digitalmente</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Users List */}
        {users.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
            <Users className="h-16 w-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Nenhum sub-usuário cadastrado</h3>
            <p className="text-slate-400 mb-6">
              Adicione até {maxUsers} usuários para visualizar os resultados das campanhas
            </p>
            <Button onClick={openCreateModal} className="bg-teal-600 hover:bg-teal-700">
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Primeiro Usuário
            </Button>
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full" data-testid="viewer-users-table">
              <thead className="bg-slate-800/50">
                <tr>
                  <th className="text-left p-4 text-slate-400 font-medium">Usuário</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Tipo</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Pode Assinar</th>
                  <th className="text-left p-4 text-slate-400 font-medium">Criado em</th>
                  <th className="text-right p-4 text-slate-400 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-slate-800" data-testid={`viewer-row-${u.id}`}>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center">
                          <span className="text-lg font-semibold text-slate-300">
                            {u.name?.charAt(0)?.toUpperCase() || 'U'}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{u.name}</p>
                          <p className="text-slate-400 text-sm flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      {getRoleBadge(u.role)}
                    </td>
                    <td className="p-4">
                      {u.can_sign ? (
                        <span className="text-green-400 flex items-center gap-1">
                          <Check className="h-4 w-4" /> Sim
                        </span>
                      ) : (
                        <span className="text-slate-500">Não</span>
                      )}
                    </td>
                    <td className="p-4 text-slate-400">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString('pt-BR') : '-'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditModal(u)}
                          className="text-slate-400 hover:text-white"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(u.id)}
                          disabled={deleting === u.id}
                          className="text-red-400 hover:text-red-300"
                        >
                          {deleting === u.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold">
                {editingUser ? 'Editar Usuário' : 'Novo Sub-usuário'}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowModal(false)}
                className="text-slate-400"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
                  placeholder="Nome do usuário"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Email *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
                  placeholder="email@empresa.com"
                  required
                />
                <p className="text-xs text-slate-500 mt-1">
                  O usuário fará login com este email
                </p>
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Tipo de Acesso</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
                >
                  <option value="viewer">Visualizador - Apenas visualizar resultados</option>
                  <option value="signer">Assinante - Visualizar e assinar documentos</option>
                </select>
              </div>
              
              <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.can_sign}
                    onChange={(e) => setFormData({ ...formData, can_sign: e.target.checked })}
                    className="w-5 h-5 rounded border-slate-600 bg-slate-700"
                  />
                  <div>
                    <p className="font-medium">Pode assinar documentos</p>
                    <p className="text-sm text-slate-400">
                      Permite que este usuário assine digitalmente os documentos de campanha
                    </p>
                  </div>
                </label>
              </div>
              
              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 border-slate-700"
                  onClick={() => setShowModal(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-teal-600 hover:bg-teal-700"
                  disabled={saving}
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      {editingUser ? 'Salvar Alterações' : 'Criar Usuário'}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ViewerUsersPage;

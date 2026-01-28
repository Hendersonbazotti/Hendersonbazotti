import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { 
  Building2, Users, Clock, Briefcase, MapPin, Plus, Trash2, 
  Settings, ChevronRight, CheckCircle2, AlertCircle, Save, Edit2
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const API = process.env.REACT_APP_BACKEND_URL;

function EmpresaConfiguracoes() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [structure, setStructure] = useState({
    departments: [],
    shifts: [],
    roles: [],
    units: []
  });
  const [newItems, setNewItems] = useState({
    department: { name: '', employee_count: '' },
    shift: { name: '', employee_count: '' },
    role: { name: '', employee_count: '' },
    unit: { name: '' }
  });
  const [companyId, setCompanyId] = useState(null);
  const [editModal, setEditModal] = useState({ open: false, type: '', item: null });
  const [editData, setEditData] = useState({ name: '', employee_count: '' });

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
        fetchStructure(res.data.empresa_id);
      }
    } catch (error) {
      console.error('Error fetching company ID:', error);
      toast.error('Erro ao carregar dados');
    }
  };

  const fetchStructure = async (cId) => {
    try {
      const res = await axios.get(`${API}/api/nr1/company/${cId}/structure`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStructure(res.data);
    } catch (error) {
      console.error('Error fetching structure:', error);
    } finally {
      setLoading(false);
    }
  };

  const addItem = async (type) => {
    const data = newItems[type];
    if (!data.name.trim()) {
      toast.error('Digite um nome');
      return;
    }

    try {
      const endpoint = type === 'department' ? 'departments' :
                       type === 'shift' ? 'shifts' :
                       type === 'role' ? 'roles' : 'units';
      
      const payload = { name: data.name };
      if (type !== 'unit') {
        payload.employee_count = parseInt(data.employee_count) || 0;
      }
      
      await axios.post(
        `${API}/api/nr1/company/${companyId}/${endpoint}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const labels = { department: 'Setor', shift: 'Turno', role: 'Cargo', unit: 'Unidade' };
      toast.success(`${labels[type]} criado!`);
      setNewItems({ 
        ...newItems, 
        [type]: type === 'unit' ? { name: '' } : { name: '', employee_count: '' }
      });
      fetchStructure(companyId);
    } catch (error) {
      toast.error('Erro ao criar item');
    }
  };

  const removeItem = async (type, id) => {
    try {
      const endpoint = type === 'department' ? 'departments' :
                       type === 'shift' ? 'shifts' :
                       type === 'role' ? 'roles' : 'units';
      
      await axios.delete(
        `${API}/api/nr1/company/${companyId}/${endpoint}/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Item removido');
      fetchStructure(companyId);
    } catch (error) {
      toast.error('Erro ao remover item');
    }
  };

  const openEditModal = (type, item) => {
    setEditModal({ open: true, type, item });
    setEditData({ name: item.name, employee_count: item.employee_count || '' });
  };

  const saveEdit = async () => {
    try {
      const endpoint = editModal.type === 'department' ? 'departments' :
                       editModal.type === 'shift' ? 'shifts' :
                       editModal.type === 'role' ? 'roles' : 'units';
      
      const payload = { name: editData.name };
      if (editModal.type !== 'unit') {
        payload.employee_count = parseInt(editData.employee_count) || 0;
      }
      
      await axios.put(
        `${API}/api/nr1/company/${companyId}/${endpoint}/${editModal.item.id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Atualizado com sucesso!');
      setEditModal({ open: false, type: '', item: null });
      fetchStructure(companyId);
    } catch (error) {
      toast.error('Erro ao atualizar');
    }
  };

  const renderItemList = (type, items, label, Icon, required = false, showEmployeeCount = false) => {
    const totalEmployees = showEmployeeCount ? items.reduce((sum, item) => sum + (item.employee_count || 0), 0) : 0;
    
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon className="w-5 h-5" />
            {label}
            {required && <span className="text-red-500 text-sm">*obrigatório</span>}
          </CardTitle>
          <CardDescription>
            {type === 'department' && 'Setores ou departamentos da empresa para segmentação'}
            {type === 'shift' && 'Turnos de trabalho (Manhã, Tarde, Noite, etc.)'}
            {type === 'role' && 'Categorias macro de cargos (Operacional, Administrativo, Liderança)'}
            {type === 'unit' && 'Unidades ou filiais (opcional)'}
            {showEmployeeCount && totalEmployees > 0 && (
              <span className="ml-2 text-teal-600 font-medium">
                • Total: {totalEmployees} colaboradores
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Add new item */}
            <div className="flex gap-2">
              <Input
                placeholder={`Nome do ${label.toLowerCase().slice(0, -1)}...`}
                value={newItems[type].name}
                onChange={(e) => setNewItems({ 
                  ...newItems, 
                  [type]: { ...newItems[type], name: e.target.value }
                })}
                className="flex-1"
              />
              {showEmployeeCount && (
                <Input
                  type="number"
                  placeholder="Qtd. colab."
                  value={newItems[type].employee_count}
                  onChange={(e) => setNewItems({ 
                    ...newItems, 
                    [type]: { ...newItems[type], employee_count: e.target.value }
                  })}
                  className="w-28"
                  min="0"
                />
              )}
              <Button onClick={() => addItem(type)} size="icon" data-testid={`add-${type}-btn`}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            {/* List items */}
            {items.length === 0 ? (
              <p className="text-slate-500 text-sm py-4 text-center">
                Nenhum item cadastrado. {required && 'Cadastre pelo menos um para continuar.'}
              </p>
            ) : (
              <div className="space-y-2">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="font-medium">{item.name}</span>
                      {showEmployeeCount && (
                        <span className="text-sm text-slate-500 bg-slate-200 px-2 py-0.5 rounded">
                          {item.employee_count || 0} colaboradores
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditModal(type, item)}
                        className="text-slate-500 hover:text-slate-700"
                        data-testid={`edit-${type}-${item.id}`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItem(type, item.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        data-testid={`delete-${type}-${item.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  // Configuração completa: setor, turno E cargo obrigatórios
  const isConfigComplete = structure.departments.length > 0 && 
                           structure.shifts.length > 0 && 
                           structure.roles.length > 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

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
              <h1 className="text-xl font-bold text-slate-900">Configurações da Empresa</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Status Banner */}
        <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${isConfigComplete ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
          {isConfigComplete ? (
            <>
              <CheckCircle2 className="w-6 h-6 text-green-600" />
              <div>
                <p className="font-medium text-green-800">Configuração completa!</p>
                <p className="text-sm text-green-600">Você pode criar campanhas de avaliação NR-1.</p>
              </div>
              <Link to="/empresa/nr1/campanhas" className="ml-auto">
                <Button className="bg-green-600 hover:bg-green-700" data-testid="go-to-campaigns-btn">
                  Ir para Campanhas
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </>
          ) : (
            <>
              <AlertCircle className="w-6 h-6 text-yellow-600" />
              <div>
                <p className="font-medium text-yellow-800">Configuração pendente</p>
                <p className="text-sm text-yellow-600">
                  Cadastre pelo menos um setor, um turno e um cargo para começar as avaliações.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Info Banner */}
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start gap-3">
            <Users className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-medium text-blue-800">Cadastre o total de colaboradores</p>
              <p className="text-sm text-blue-600">
                Informe quantos colaboradores há em cada setor, turno e cargo para acompanhar 
                a taxa de participação nas campanhas (ex: "15 de 30 responderam - 50%").
              </p>
            </div>
          </div>
        </div>

        <Tabs defaultValue="departments" className="space-y-6">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="departments" className="flex items-center gap-2" data-testid="tab-departments">
              <Building2 className="w-4 h-4" />
              <span className="hidden sm:inline">Setores</span>
              {structure.departments.length > 0 && (
                <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full text-xs">
                  {structure.departments.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="shifts" className="flex items-center gap-2" data-testid="tab-shifts">
              <Clock className="w-4 h-4" />
              <span className="hidden sm:inline">Turnos</span>
              {structure.shifts.length > 0 && (
                <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full text-xs">
                  {structure.shifts.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="roles" className="flex items-center gap-2" data-testid="tab-roles">
              <Briefcase className="w-4 h-4" />
              <span className="hidden sm:inline">Cargos</span>
              {structure.roles.length > 0 && (
                <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full text-xs">
                  {structure.roles.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="units" className="flex items-center gap-2" data-testid="tab-units">
              <MapPin className="w-4 h-4" />
              <span className="hidden sm:inline">Unidades</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="departments">
            {renderItemList('department', structure.departments, 'Setores', Building2, true, true)}
          </TabsContent>

          <TabsContent value="shifts">
            {renderItemList('shift', structure.shifts, 'Turnos', Clock, true, true)}
          </TabsContent>

          <TabsContent value="roles">
            {renderItemList('role', structure.roles, 'Cargos', Briefcase, true, true)}
          </TabsContent>

          <TabsContent value="units">
            {renderItemList('unit', structure.units, 'Unidades', MapPin, false, false)}
          </TabsContent>
        </Tabs>
      </main>

      {/* Edit Modal */}
      <Dialog open={editModal.open} onOpenChange={(open) => !open && setEditModal({ open: false, type: '', item: null })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar {editModal.type === 'department' ? 'Setor' : editModal.type === 'shift' ? 'Turno' : editModal.type === 'role' ? 'Cargo' : 'Unidade'}</DialogTitle>
            <DialogDescription>
              Atualize as informações abaixo
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="edit-name">Nome</Label>
              <Input
                id="edit-name"
                value={editData.name}
                onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                data-testid="edit-name-input"
              />
            </div>
            {editModal.type !== 'unit' && (
              <div>
                <Label htmlFor="edit-count">Total de Colaboradores</Label>
                <Input
                  id="edit-count"
                  type="number"
                  min="0"
                  value={editData.employee_count}
                  onChange={(e) => setEditData({ ...editData, employee_count: e.target.value })}
                  placeholder="Ex: 30"
                  data-testid="edit-employee-count-input"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Informe quantos colaboradores pertencem a este grupo
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditModal({ open: false, type: '', item: null })}>
              Cancelar
            </Button>
            <Button onClick={saveEdit} data-testid="save-edit-btn">
              <Save className="w-4 h-4 mr-2" />
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EmpresaConfiguracoes;

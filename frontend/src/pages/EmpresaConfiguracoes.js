import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { 
  Building2, Users, Clock, Briefcase, MapPin, Plus, Trash2, 
  Settings, ChevronRight, CheckCircle2, AlertCircle, Save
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
    department: '',
    shift: '',
    role: '',
    unit: ''
  });
  const [companyId, setCompanyId] = useState(null);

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
    const name = newItems[type];
    if (!name.trim()) {
      toast.error('Digite um nome');
      return;
    }

    try {
      const endpoint = type === 'department' ? 'departments' :
                       type === 'shift' ? 'shifts' :
                       type === 'role' ? 'roles' : 'units';
      
      await axios.post(
        `${API}/api/nr1/company/${companyId}/${endpoint}`,
        { name },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success(`${type === 'department' ? 'Setor' : type === 'shift' ? 'Turno' : type === 'role' ? 'Cargo' : 'Unidade'} criado!`);
      setNewItems({ ...newItems, [type]: '' });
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

  const renderItemList = (type, items, label, icon: Icon, required = false) => (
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
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Add new item */}
          <div className="flex gap-2">
            <Input
              placeholder={`Novo ${label.toLowerCase().slice(0, -1)}...`}
              value={newItems[type]}
              onChange={(e) => setNewItems({ ...newItems, [type]: e.target.value })}
              onKeyPress={(e) => e.key === 'Enter' && addItem(type)}
            />
            <Button onClick={() => addItem(type)} size="icon">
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
                  <span className="font-medium">{item.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeItem(type, item.id)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const isConfigComplete = structure.departments.length > 0 && structure.shifts.length > 0;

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
                <Button className="bg-green-600 hover:bg-green-700">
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
                  Cadastre pelo menos um setor e um turno para começar as avaliações.
                </p>
              </div>
            </>
          )}
        </div>

        <Tabs defaultValue="departments" className="space-y-6">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="departments" className="flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              <span className="hidden sm:inline">Setores</span>
              {structure.departments.length > 0 && (
                <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full text-xs">
                  {structure.departments.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="shifts" className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span className="hidden sm:inline">Turnos</span>
              {structure.shifts.length > 0 && (
                <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full text-xs">
                  {structure.shifts.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="roles" className="flex items-center gap-2">
              <Briefcase className="w-4 h-4" />
              <span className="hidden sm:inline">Cargos</span>
            </TabsTrigger>
            <TabsTrigger value="units" className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span className="hidden sm:inline">Unidades</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="departments">
            {renderItemList('department', structure.departments, 'Setores', Building2, true)}
          </TabsContent>

          <TabsContent value="shifts">
            {renderItemList('shift', structure.shifts, 'Turnos', Clock, true)}
          </TabsContent>

          <TabsContent value="roles">
            {renderItemList('role', structure.roles, 'Cargos', Briefcase, false)}
          </TabsContent>

          <TabsContent value="units">
            {renderItemList('unit', structure.units, 'Unidades', MapPin, false)}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default EmpresaConfiguracoes;

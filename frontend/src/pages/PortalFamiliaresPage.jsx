import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Plus, Trash2, Edit2, Loader2, Heart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import PortalHeader from '@/components/portal/PortalHeader';

const API = process.env.REACT_APP_BACKEND_URL;

const PARENTESCOS = [
  'Cônjuge',
  'Companheiro(a)',
  'Filho(a)',
  'Pai',
  'Mãe',
  'Enteado(a)',
  'Dependente Legal'
];

export default function PortalFamiliaresPage() {
  const navigate = useNavigate();
  const [colaborador, setColaborador] = useState(null);
  const [familiares, setFamiliares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    nome_completo: '',
    cpf: '',
    data_nascimento: '',
    parentesco: '',
    telefone: ''
  });

  useEffect(() => {
    const stored = localStorage.getItem('portal_colaborador');
    if (!stored) {
      navigate('/portal-colaborador');
      return;
    }
    const colab = JSON.parse(stored);
    setColaborador(colab);
    loadFamiliares(colab.id);
  }, [navigate]);

  const loadFamiliares = async (colaboradorId) => {
    try {
      const token = localStorage.getItem('portal_token');
      const response = await axios.get(
        `${API}/api/portal-colaborador/familiares/${colaboradorId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFamiliares(response.data.familiares || []);
    } catch (error) {
      setFamiliares([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    
    if (!formData.nome_completo || !formData.cpf || !formData.parentesco) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('portal_token');
      await axios.post(
        `${API}/api/portal-colaborador/familiares`,
        {
          colaborador_id: colaborador.id,
          ...formData
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Familiar cadastrado com sucesso!');
      setShowModal(false);
      setFormData({
        nome_completo: '',
        cpf: '',
        data_nascimento: '',
        parentesco: '',
        telefone: ''
      });
      loadFamiliares(colaborador.id);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao cadastrar familiar');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (familiarId) => {
    if (!confirm('Deseja remover este familiar?')) return;
    
    try {
      const token = localStorage.getItem('portal_token');
      await axios.delete(
        `${API}/api/portal-colaborador/familiares/${familiarId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Familiar removido');
      loadFamiliares(colaborador.id);
    } catch (error) {
      toast.error('Erro ao remover familiar');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalHeader colaborador={colaborador} />
      
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Meus Familiares</h1>
            <p className="text-slate-600">Dependentes para telemedicina (desconto em folha)</p>
          </div>
          <Button onClick={() => setShowModal(true)} className="bg-teal-600 hover:bg-teal-700">
            <Plus className="w-4 h-4 mr-2" />
            Adicionar Familiar
          </Button>
        </div>

        {familiares.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 mb-4">Nenhum familiar cadastrado</p>
              <Button onClick={() => setShowModal(true)} variant="outline">
                <Plus className="w-4 h-4 mr-2" />
                Cadastrar Primeiro Familiar
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {familiares.map((familiar) => (
              <Card key={familiar.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-rose-100 rounded-full flex items-center justify-center">
                        <Heart className="w-6 h-6 text-rose-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{familiar.nome_completo}</h3>
                        <p className="text-sm text-slate-500">{familiar.parentesco}</p>
                        <p className="text-xs text-slate-400">CPF: {familiar.cpf}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        size="sm" 
                        variant="ghost"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleDelete(familiar.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Modal Cadastrar Familiar */}
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Cadastrar Familiar</DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <Label>Nome Completo *</Label>
                <Input
                  value={formData.nome_completo}
                  onChange={(e) => setFormData({...formData, nome_completo: e.target.value})}
                  placeholder="Maria da Silva"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>CPF *</Label>
                  <Input
                    value={formData.cpf}
                    onChange={(e) => setFormData({...formData, cpf: e.target.value})}
                    placeholder="000.000.000-00"
                  />
                </div>
                <div>
                  <Label>Data de Nascimento</Label>
                  <Input
                    type="date"
                    value={formData.data_nascimento}
                    onChange={(e) => setFormData({...formData, data_nascimento: e.target.value})}
                  />
                </div>
              </div>
              
              <div>
                <Label>Parentesco *</Label>
                <Select
                  value={formData.parentesco}
                  onValueChange={(value) => setFormData({...formData, parentesco: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {PARENTESCOS.map(p => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Telefone</Label>
                <Input
                  value={formData.telefone}
                  onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                  placeholder="(00) 00000-0000"
                />
              </div>
              
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-teal-600 hover:bg-teal-700" disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Salvar
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  FileText, Download, Search, Filter, BarChart3, Users, Building2,
  LogOut, Zap, Target, FolderOpen, CheckCircle2, Clock, Eye
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function ContractsAdmin() {
  const { user, logout } = useAuth();
  const [signatures, setSignatures] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedSignature, setSelectedSignature] = useState(null);

  useEffect(() => {
    fetchSignatures();
  }, [filterType]);

  const fetchSignatures = async () => {
    setLoading(true);
    try {
      const params = filterType ? { contract_type: filterType } : {};
      const response = await axios.get(`${API}/contracts/signatures`, { params });
      setSignatures(response.data.signatures || []);
      setStats(response.data.stats || {});
    } catch (error) {
      console.error('Error fetching signatures:', error);
      toast.error('Erro ao carregar contratos');
    } finally {
      setLoading(false);
    }
  };

  const getTypeBadge = (type) => {
    const types = {
      contrato_contabilidade: { label: 'Contabilidade', color: 'bg-green-100 text-green-700' },
      contrato_representante: { label: 'Representante', color: 'bg-blue-100 text-blue-700' },
      contrato_empresa: { label: 'Empresa', color: 'bg-purple-100 text-purple-700' }
    };
    const t = types[type] || { label: type, color: 'bg-gray-100 text-gray-700' };
    return <span className={`px-2 py-1 rounded-full text-xs ${t.color}`}>{t.label}</span>;
  };

  const filteredSignatures = signatures.filter(s => {
    if (!searchTerm) return true;
    return s.signer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           s.user_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
           s.signer_document.includes(searchTerm);
  });

  const openDetail = (signature) => {
    setSelectedSignature(signature);
    setShowDetailModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100" data-testid="contracts-admin-page">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white">
        <div className="p-6">
          <h1 className="text-xl font-bold mb-8">CONTABILIDADE NR-1</h1>
          <nav className="space-y-2">
            <Link to="/dashboard/admin" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <BarChart3 className="h-4 w-4 inline mr-2" />
              Dashboard
            </Link>
            <Link to="/crm" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Users className="h-4 w-4 inline mr-2" />
              CRM / Pipeline
            </Link>
            <Link to="/automation" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Zap className="h-4 w-4 inline mr-2" />
              Automação
            </Link>
            <Link to="/admin/ownership" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <Target className="h-4 w-4 inline mr-2" />
              Ownership
            </Link>
            <Link to="/admin/materials" className="block px-4 py-2 hover:bg-slate-800 rounded">
              <FolderOpen className="h-4 w-4 inline mr-2" />
              Materiais / Kits
            </Link>
            <a href="#" className="block px-4 py-2 bg-slate-800 rounded">
              <FileText className="h-4 w-4 inline mr-2" />
              Contratos
            </a>
            <Link to="/" className="block px-4 py-2 hover:bg-slate-800 rounded">
              Home Pública
            </Link>
          </nav>
        </div>
        <div className="absolute bottom-0 w-full p-6">
          <div className="mb-4">
            <p className="text-sm text-slate-400">Logado como:</p>
            <p className="font-semibold">{user?.name}</p>
          </div>
          <Button onClick={logout} variant="outline" className="w-full text-white border-slate-700 hover:bg-slate-800">
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-8">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-semibold text-slate-900">Contratos Assinados</h2>
          <p className="text-slate-600">Registro de todos os contratos digitais aceitos</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              <span className="text-sm text-slate-600">Total Assinados</span>
            </div>
            <p className="text-2xl font-bold text-slate-900">{stats?.total || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-3 h-3 rounded-full bg-green-500"></span>
              <span className="text-sm text-slate-600">Contabilidades</span>
            </div>
            <p className="text-2xl font-bold text-green-600">{stats?.by_type?.contrato_contabilidade || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-3 h-3 rounded-full bg-blue-500"></span>
              <span className="text-sm text-slate-600">Representantes</span>
            </div>
            <p className="text-2xl font-bold text-blue-600">{stats?.by_type?.contrato_representante || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-3 h-3 rounded-full bg-purple-500"></span>
              <span className="text-sm text-slate-600">Empresas</span>
            </div>
            <p className="text-2xl font-bold text-purple-600">{stats?.by_type?.contrato_empresa || 0}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Buscar por nome, email ou documento..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="border border-slate-300 rounded-md px-3 py-2"
            >
              <option value="">Todos os tipos</option>
              <option value="contrato_contabilidade">Contabilidade</option>
              <option value="contrato_representante">Representante</option>
              <option value="contrato_empresa">Empresa</option>
            </select>
          </div>
        </div>

        {/* Signatures Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-semibold text-slate-600">Assinante</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-600">Tipo</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-600">Documento</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-600">Data/Hora</th>
                <th className="text-left p-4 text-sm font-semibold text-slate-600">IP</th>
                <th className="text-center p-4 text-sm font-semibold text-slate-600">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredSignatures.map((sig) => (
                <tr key={sig.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="p-4">
                    <p className="font-medium text-slate-900">{sig.signer_name}</p>
                    <p className="text-xs text-slate-500">{sig.user_email}</p>
                  </td>
                  <td className="p-4">{getTypeBadge(sig.contract_type)}</td>
                  <td className="p-4 text-sm text-slate-600 font-mono">{sig.signer_document}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {new Date(sig.accepted_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="p-4 text-sm text-slate-500 font-mono">{sig.ip_address}</td>
                  <td className="p-4 text-center">
                    <Button size="sm" variant="ghost" onClick={() => openDetail(sig)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredSignatures.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <FileText className="h-12 w-12 mx-auto mb-2 text-slate-400" />
              <p>Nenhum contrato assinado encontrado</p>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalhes da Assinatura</DialogTitle>
          </DialogHeader>
          {selectedSignature && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500">Nome do Assinante</p>
                  <p className="font-medium">{selectedSignature.signer_name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">CPF/CNPJ</p>
                  <p className="font-medium font-mono">{selectedSignature.signer_document}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Email</p>
                  <p className="font-medium">{selectedSignature.user_email}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Tipo de Contrato</p>
                  {getTypeBadge(selectedSignature.contract_type)}
                </div>
                <div>
                  <p className="text-xs text-slate-500">Data/Hora</p>
                  <p className="font-medium">{new Date(selectedSignature.accepted_at).toLocaleString('pt-BR')}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Versão do Contrato</p>
                  <p className="font-medium">{selectedSignature.contract_version}</p>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <p className="text-xs text-slate-500 mb-2">Dados Técnicos</p>
                <div className="bg-slate-50 p-3 rounded-lg space-y-2 text-sm">
                  <p><strong>IP:</strong> <span className="font-mono">{selectedSignature.ip_address}</span></p>
                  <p><strong>User-Agent:</strong></p>
                  <p className="text-xs text-slate-600 break-all">{selectedSignature.user_agent}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-xs text-slate-500 mb-2">Aceites</p>
                <div className="flex gap-4">
                  <span className={`px-2 py-1 rounded text-xs ${selectedSignature.terms_accepted ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {selectedSignature.terms_accepted ? '✓' : '✗'} Termos de Uso
                  </span>
                  <span className={`px-2 py-1 rounded text-xs ${selectedSignature.privacy_accepted ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {selectedSignature.privacy_accepted ? '✓' : '✗'} Política de Privacidade
                  </span>
                </div>
              </div>

              <div className="flex justify-end">
                <Button variant="outline" onClick={() => setShowDetailModal(false)}>
                  Fechar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ContractsAdmin;

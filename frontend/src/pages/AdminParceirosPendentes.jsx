import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  Building, CheckCircle, XCircle, Clock, Users, Search,
  RefreshCw, Loader2, Mail, Phone, MapPin, FileText,
  ArrowLeft, Eye, Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useNavigate } from 'react-router-dom';
import AdminSidebar from '@/components/AdminSidebar';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Mapeamento de segmentos para nomes amigáveis
const SEGMENTOS_MAP = {
  'engenheiro_sst': 'Engenheiros de Segurança do Trabalho',
  'empresa_sst': 'Empresas de SST',
  'consultoria_rh': 'Consultorias de RH',
  'advocacia_trabalhista': 'Escritórios de Advocacia Trabalhista',
  'corretora_seguros': 'Corretoras de Seguros Empresariais',
  'consultoria_iso': 'Consultorias ISO',
  'treinamentos': 'Empresas de Treinamentos Corporativos',
  'sindicato_empresarial': 'Sindicatos Empresariais',
  'sindicato_comercio': 'Sindicato Comércio',
  'sindicato_industria': 'Sindicato Indústria',
  'sindicato_transportes': 'Sindicato Transportes',
  'associacao_comercial': 'Associações Comerciais',
  'cdl': 'CDL',
  'acic': 'ACIC',
  'acit': 'ACIT',
  'fenacon': 'FENACON',
  'franqueadora': 'Franqueadoras',
  'consultoria_esg': 'Consultorias ESG e Governança',
  'banco_fintech': 'Bancos, Fintechs e Cooperativas PME',
  'representante_b2b': 'Consultores Comerciais / Representantes B2B',
  'contabilidade': 'Contabilidade / BPO',
  'clinica_ocupacional': 'Clínicas de Medicina Ocupacional',
  'clinica_psicologia': 'Clínicas de Psicologia',
  'telemedicina': 'Empresas de Telemedicina',
};

function AdminParceirosPendentes() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [parceiros, setParceiros] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  
  // Modal de detalhes
  const [selectedParceiro, setSelectedParceiro] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  
  // Modal de rejeição
  const [showRejeitar, setShowRejeitar] = useState(false);
  const [motivoRejeicao, setMotivoRejeicao] = useState('');

  useEffect(() => {
    fetchParceiros();
  }, []);

  const fetchParceiros = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/parceiros/admin/pendentes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setParceiros(res.data.parceiros || []);
    } catch (error) {
      console.error('Erro ao carregar parceiros:', error);
      toast.error('Erro ao carregar parceiros pendentes');
    } finally {
      setLoading(false);
    }
  };

  const handleAprovar = async (parceiroId, razaoSocial) => {
    setActionLoading(parceiroId);
    try {
      await axios.post(`${API}/parceiros/admin/aprovar/${parceiroId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`${razaoSocial} aprovado com sucesso!`);
      fetchParceiros();
      setShowDetails(false);
    } catch (error) {
      console.error('Erro ao aprovar:', error);
      toast.error('Erro ao aprovar parceiro');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejeitar = async () => {
    if (!selectedParceiro) return;
    
    setActionLoading(selectedParceiro.id);
    try {
      await axios.post(`${API}/parceiros/admin/rejeitar/${selectedParceiro.id}?motivo=${encodeURIComponent(motivoRejeicao)}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(`${selectedParceiro.razao_social} rejeitado`);
      fetchParceiros();
      setShowRejeitar(false);
      setShowDetails(false);
      setMotivoRejeicao('');
    } catch (error) {
      console.error('Erro ao rejeitar:', error);
      toast.error('Erro ao rejeitar parceiro');
    } finally {
      setActionLoading(null);
    }
  };

  const openDetails = (parceiro) => {
    setSelectedParceiro(parceiro);
    setShowDetails(true);
  };

  const filteredParceiros = parceiros.filter(p => 
    p.razao_social?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.segmento?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-900 flex">
      <AdminSidebar />
      
      <main className="flex-1 p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <div className="bg-amber-500/20 p-2 rounded-lg">
                <Clock className="h-6 w-6 text-amber-400" />
              </div>
              Parceiros Pendentes de Aprovação
            </h1>
            <p className="text-slate-400 mt-1">
              {parceiros.length} parceiro(s) aguardando aprovação
            </p>
          </div>
          
          <Button onClick={fetchParceiros} variant="outline" className="border-slate-600 text-white">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar por nome, email ou segmento..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-slate-800 border-slate-700 text-white"
            />
          </div>
        </div>

        {/* Lista de Parceiros */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
          </div>
        ) : filteredParceiros.length > 0 ? (
          <div className="grid gap-4">
            {filteredParceiros.map((parceiro) => (
              <Card key={parceiro.id} className="bg-slate-800 border-slate-700">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex gap-4">
                      <div className="bg-indigo-500/20 p-3 rounded-lg h-fit">
                        <Building className="h-6 w-6 text-indigo-400" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white">{parceiro.razao_social}</h3>
                        {parceiro.nome_fantasia && parceiro.nome_fantasia !== parceiro.razao_social && (
                          <p className="text-sm text-slate-400">{parceiro.nome_fantasia}</p>
                        )}
                        <div className="flex flex-wrap gap-2 mt-2">
                          <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/50">
                            {SEGMENTOS_MAP[parceiro.segmento] || parceiro.segmento}
                          </Badge>
                          {parceiro.indicado_por_nome && (
                            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/50">
                              Indicado por: {parceiro.indicado_por_nome}
                            </Badge>
                          )}
                        </div>
                        <div className="flex gap-4 mt-3 text-sm text-slate-400">
                          <span className="flex items-center gap-1">
                            <Mail className="h-4 w-4" />
                            {parceiro.email}
                          </span>
                          {parceiro.telefone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-4 w-4" />
                              {parceiro.telefone}
                            </span>
                          )}
                          {parceiro.cidade && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              {parceiro.cidade} - {parceiro.estado}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-2">
                          Cadastrado em: {new Date(parceiro.created_at).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDetails(parceiro)}
                        className="text-slate-400 hover:text-white"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        Detalhes
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleAprovar(parceiro.id, parceiro.razao_social)}
                        disabled={actionLoading === parceiro.id}
                        className="bg-emerald-600 hover:bg-emerald-700"
                      >
                        {actionLoading === parceiro.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Aprovar
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setSelectedParceiro(parceiro);
                          setShowRejeitar(true);
                        }}
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Rejeitar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="py-16">
              <div className="text-center text-slate-400">
                <CheckCircle className="h-16 w-16 mx-auto mb-4 text-emerald-400 opacity-50" />
                <p className="text-lg text-white mb-2">Nenhum parceiro pendente</p>
                <p className="text-sm">Todos os cadastros foram analisados</p>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Modal de Detalhes */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Building className="h-5 w-5 text-indigo-400" />
              Detalhes do Parceiro
            </DialogTitle>
          </DialogHeader>
          
          {selectedParceiro && (
            <div className="space-y-6">
              {/* Dados da Empresa */}
              <div>
                <h4 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                  <Building className="h-4 w-4" />
                  Dados da Empresa
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Razão Social</p>
                    <p className="text-white">{selectedParceiro.razao_social}</p>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Nome Fantasia</p>
                    <p className="text-white">{selectedParceiro.nome_fantasia || '-'}</p>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">CNPJ</p>
                    <p className="text-white">{selectedParceiro.cnpj || '-'}</p>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Segmento</p>
                    <p className="text-white">{SEGMENTOS_MAP[selectedParceiro.segmento] || selectedParceiro.segmento}</p>
                  </div>
                </div>
              </div>

              {/* Localização */}
              <div>
                <h4 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Localização
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Cidade</p>
                    <p className="text-white">{selectedParceiro.cidade || '-'}</p>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Estado</p>
                    <p className="text-white">{selectedParceiro.estado || '-'}</p>
                  </div>
                </div>
              </div>

              {/* Contato */}
              <div>
                <h4 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Contato
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Email</p>
                    <p className="text-white">{selectedParceiro.email}</p>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Telefone</p>
                    <p className="text-white">{selectedParceiro.telefone || '-'}</p>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Responsável</p>
                    <p className="text-white">{selectedParceiro.responsavel_nome || '-'}</p>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500">Cargo</p>
                    <p className="text-white">{selectedParceiro.responsavel_cargo || '-'}</p>
                  </div>
                </div>
              </div>

              {/* Descrição */}
              {selectedParceiro.descricao && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Descrição
                  </h4>
                  <div className="bg-slate-900/50 p-3 rounded-lg">
                    <p className="text-white text-sm">{selectedParceiro.descricao}</p>
                  </div>
                </div>
              )}

              {/* Indicação */}
              {selectedParceiro.indicado_por_nome && (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                  <p className="text-sm text-emerald-400">
                    <Shield className="h-4 w-4 inline mr-2" />
                    Este parceiro foi indicado por: <span className="font-bold">{selectedParceiro.indicado_por_nome}</span>
                  </p>
                </div>
              )}
            </div>
          )}
          
          <DialogFooter className="gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setSelectedParceiro(selectedParceiro);
                setShowRejeitar(true);
              }}
              className="text-red-400 hover:text-red-300"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Rejeitar
            </Button>
            <Button
              onClick={() => handleAprovar(selectedParceiro?.id, selectedParceiro?.razao_social)}
              disabled={actionLoading === selectedParceiro?.id}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {actionLoading === selectedParceiro?.id ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <CheckCircle className="h-4 w-4 mr-2" />
              )}
              Aprovar Parceiro
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Rejeição */}
      <Dialog open={showRejeitar} onOpenChange={setShowRejeitar}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-400" />
              Rejeitar Parceiro
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Informe o motivo da rejeição para {selectedParceiro?.razao_social}
            </DialogDescription>
          </DialogHeader>
          
          <div>
            <Textarea
              value={motivoRejeicao}
              onChange={(e) => setMotivoRejeicao(e.target.value)}
              placeholder="Motivo da rejeição (opcional)..."
              className="bg-slate-900 border-slate-700 text-white min-h-[100px]"
            />
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejeitar(false)} className="border-slate-600 text-white">
              Cancelar
            </Button>
            <Button
              onClick={handleRejeitar}
              disabled={actionLoading === selectedParceiro?.id}
              className="bg-red-600 hover:bg-red-700"
            >
              {actionLoading === selectedParceiro?.id ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <XCircle className="h-4 w-4 mr-2" />
              )}
              Confirmar Rejeição
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminParceirosPendentes;

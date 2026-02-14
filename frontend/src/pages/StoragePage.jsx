import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { 
  FolderArchive, FileText, Download, Calendar, ChevronRight,
  Search, Filter, Building2, Clock, CheckCircle2, Folder,
  ChevronDown, Mail, Briefcase, Eye, Loader2
} from 'lucide-react';

const API = process.env.REACT_APP_BACKEND_URL;

function StoragePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [storage, setStorage] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [expandedArchives, setExpandedArchives] = useState({});

  const tenantId = user?.tenant_id || user?.empresa_id;

  useEffect(() => {
    if (tenantId) {
      fetchStorage();
    }
  }, [tenantId]);

  const fetchStorage = async () => {
    try {
      const response = await axios.get(`${API}/api/campaign-results/${tenantId}/storage`);
      setStorage(response.data);
      
      // Auto-select current year
      const currentYear = new Date().getFullYear();
      if (response.data.organized_by_date[currentYear]) {
        setSelectedYear(currentYear);
      }
    } catch (error) {
      console.error('Error fetching storage:', error);
      toast.error('Erro ao carregar armazenamento');
    } finally {
      setLoading(false);
    }
  };

  const toggleArchive = (archiveId) => {
    setExpandedArchives(prev => ({
      ...prev,
      [archiveId]: !prev[archiveId]
    }));
  };

  const getMonthName = (month) => {
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return months[month - 1];
  };

  const filteredArchives = storage?.archives?.filter(archive => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      archive.campaign_name?.toLowerCase().includes(searchLower) ||
      archive.id?.toLowerCase().includes(searchLower)
    );
  }) || [];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-teal-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
            <Link to="/dashboard/empresa" className="hover:text-white">Dashboard</Link>
            <ChevronRight className="h-4 w-4" />
            <span className="text-white">Armazenamento</span>
          </div>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2" data-testid="storage-title">
                <FolderArchive className="h-8 w-8 inline mr-3 text-purple-400" />
                Armazenamento de Documentos
              </h1>
              <p className="text-slate-400">
                Todos os documentos arquivados das campanhas NR-1
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <FolderArchive className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{storage?.stats?.total_archives || 0}</p>
                <p className="text-slate-400 text-sm">Arquivos Totais</p>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{storage?.stats?.complete_archives || 0}</p>
                <p className="text-slate-400 text-sm">Completos</p>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <FileText className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{storage?.stats?.total_campaigns || 0}</p>
                <p className="text-slate-400 text-sm">Campanhas</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome da campanha..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-white placeholder:text-slate-500"
            />
          </div>
          
          <select
            value={selectedYear || ''}
            onChange={(e) => {
              setSelectedYear(e.target.value ? parseInt(e.target.value) : null);
              setSelectedMonth(null);
            }}
            className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white"
          >
            <option value="">Todos os anos</option>
            {Object.keys(storage?.organized_by_date || {}).sort((a, b) => b - a).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
          
          {selectedYear && (
            <select
              value={selectedMonth || ''}
              onChange={(e) => setSelectedMonth(e.target.value ? parseInt(e.target.value) : null)}
              className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-white"
            >
              <option value="">Todos os meses</option>
              {Object.keys(storage?.organized_by_date?.[selectedYear] || {}).map(month => (
                <option key={month} value={month}>{getMonthName(parseInt(month))}</option>
              ))}
            </select>
          )}
        </div>

        {/* Archives List */}
        <div className="space-y-4">
          {filteredArchives.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
              <FolderArchive className="h-16 w-16 text-slate-700 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">Nenhum arquivo encontrado</p>
              <p className="text-slate-500 text-sm mt-2">
                Os arquivos aparecerão aqui quando você arquivar campanhas finalizadas
              </p>
            </div>
          ) : (
            filteredArchives.map((archive) => (
              <div
                key={archive.id}
                className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden"
              >
                {/* Archive Header */}
                <div
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-800/50 transition-colors"
                  onClick={() => toggleArchive(archive.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      archive.complete 
                        ? 'bg-green-500/20' 
                        : 'bg-amber-500/20'
                    }`}>
                      <Folder className={`h-6 w-6 ${
                        archive.complete 
                          ? 'text-green-400' 
                          : 'text-amber-400'
                      }`} />
                    </div>
                    
                    <div>
                      <h3 className="font-semibold flex items-center gap-2">
                        {archive.campaign_name || 'Campanha'}
                        {archive.complete && (
                          <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                            Completo
                          </span>
                        )}
                        {archive.sent_to_lawyer && (
                          <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">
                            Enviado ao Advogado
                          </span>
                        )}
                      </h3>
                      <p className="text-slate-400 text-sm">
                        Arquivado em {new Date(archive.archived_at).toLocaleDateString('pt-BR')}
                        {' • '}
                        {archive.documents?.length || 0} documentos
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Button size="sm" variant="outline" className="border-slate-700">
                      <Download className="h-4 w-4 mr-1" />
                      Baixar Tudo
                    </Button>
                    <Button size="sm" variant="outline" className="border-slate-700">
                      <Mail className="h-4 w-4 mr-1" />
                      Enviar
                    </Button>
                    <ChevronDown className={`h-5 w-5 text-slate-500 transition-transform ${
                      expandedArchives[archive.id] ? 'rotate-180' : ''
                    }`} />
                  </div>
                </div>
                
                {/* Expanded Content */}
                {expandedArchives[archive.id] && (
                  <div className="border-t border-slate-800 p-4 bg-slate-800/30">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {archive.documents?.map((doc, idx) => (
                        <div
                          key={idx}
                          className="bg-slate-900 border border-slate-700 rounded-lg p-3 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <FileText className="h-5 w-5 text-slate-500" />
                            <div>
                              <p className="text-sm font-medium">
                                {getDocumentName(doc.document_type)}
                              </p>
                              <p className="text-xs text-slate-500">
                                {doc.signed ? (
                                  <span className="text-green-400">
                                    Assinado por {doc.signer_name}
                                  </span>
                                ) : (
                                  <span className="text-amber-400">
                                    Não assinado
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {archive.unsigned_documents?.length > 0 && (
                      <div className="mt-4 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                        <p className="text-amber-400 text-sm">
                          <Clock className="h-4 w-4 inline mr-2" />
                          Documentos pendentes de assinatura: {archive.unsigned_documents.join(', ')}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Quick Actions */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link to="/dashboard/empresa/signatures">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-teal-500/30 transition-colors cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-teal-500/20 rounded-xl flex items-center justify-center">
                  <FileText className="h-6 w-6 text-teal-400" />
                </div>
                <div>
                  <h3 className="font-semibold">Acompanhar Assinaturas</h3>
                  <p className="text-slate-400 text-sm">Ver status de documentos enviados para assinatura</p>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-500 ml-auto" />
              </div>
            </div>
          </Link>
          
          <Link to="/dashboard/advogado">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-purple-500/30 transition-colors cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                  <Briefcase className="h-6 w-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="font-semibold">Painel do Advogado</h3>
                  <p className="text-slate-400 text-sm">Ver documentos enviados para análise jurídica</p>
                </div>
                <ChevronRight className="h-5 w-5 text-slate-500 ml-auto" />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

// Helper function
function getDocumentName(type) {
  const names = {
    risk_report: "Relatório de Risco",
    evidence_dossier: "Dossiê de Evidências",
    action_plan: "Plano de Ação",
    meeting_minutes: "Ata de Reunião",
    evidence_trail: "Trilha de Evidências",
    recommendations: "Recomendações"
  };
  return names[type] || type;
}

export default StoragePage;

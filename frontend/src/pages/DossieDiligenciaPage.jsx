import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  FileText, Download, Printer, ArrowLeft, Building, Calendar, Users,
  CheckCircle, FileCheck, Shield, BarChart3, Clock, AlertTriangle,
  FolderOpen, Loader2, ChevronDown, ChevronRight, ExternalLink,
  RefreshCw, Hash
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import EmpresaSidebar from '@/components/EmpresaSidebar';

const API = process.env.REACT_APP_BACKEND_URL;

export default function DossieDiligenciaPage() {
  const { campanhaId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const printRef = useRef(null);
  
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [dossie, setDossie] = useState(null);
  const [campanha, setCampanha] = useState(null);
  const [evidencias, setEvidencias] = useState([]);
  const [stats, setStats] = useState(null);
  const [expandedSections, setExpandedSections] = useState({});

  useEffect(() => {
    if (campanhaId && token) {
      loadDossie();
    }
  }, [campanhaId, token]);

  const loadDossie = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      // Carregar dados da campanha
      const [campanhaRes, evidenciasRes] = await Promise.all([
        axios.get(`${API}/api/nr1/campanhas/${campanhaId}`, { headers }).catch(() => null),
        axios.get(`${API}/api/biblioteca-evidencias/campanha/${campanhaId}`, { headers }).catch(() => ({ data: { arquivos: [], dossie: null } }))
      ]);
      
      if (campanhaRes?.data) {
        setCampanha(campanhaRes.data);
      }
      
      const data = evidenciasRes?.data || {};
      setEvidencias(data.arquivos || []);
      setDossie(data.dossie);
      setStats(data.estatisticas || calcularStats(data.arquivos || []));
      
    } catch (error) {
      console.error('Erro ao carregar dossiê:', error);
      toast.error('Erro ao carregar dossiê');
    } finally {
      setLoading(false);
    }
  };

  const calcularStats = (arquivos) => {
    const total = arquivos.length;
    const assinados = arquivos.filter(a => a.status === 'signed' || a.status === 'arquivado').length;
    const pendentes = arquivos.filter(a => a.status === 'sent_for_signature' || a.status === 'partially_signed').length;
    
    const porTipo = {};
    arquivos.forEach(a => {
      const tipo = a.tipo || 'outro';
      porTipo[tipo] = (porTipo[tipo] || 0) + 1;
    });
    
    return {
      total,
      assinados,
      pendentes,
      porTipo,
      completude: total > 0 ? Math.round((assinados / total) * 100) : 0
    };
  };

  const gerarDossie = async () => {
    try {
      setGenerating(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      await axios.post(`${API}/api/biblioteca-evidencias/gerar-dossie/${campanhaId}`, {}, { headers });
      
      toast.success('Dossiê gerado com sucesso!');
      await loadDossie();
    } catch (error) {
      toast.error('Erro ao gerar dossiê');
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString('pt-BR');
  };

  const getStatusBadge = (status) => {
    const configs = {
      signed: { label: 'Assinado', className: 'bg-green-100 text-green-700' },
      arquivado: { label: 'Arquivado', className: 'bg-green-100 text-green-700' },
      sent_for_signature: { label: 'Aguardando Assinatura', className: 'bg-amber-100 text-amber-700' },
      partially_signed: { label: 'Parcialmente Assinado', className: 'bg-blue-100 text-blue-700' },
      draft: { label: 'Rascunho', className: 'bg-slate-100 text-slate-700' }
    };
    const config = configs[status] || { label: status, className: 'bg-slate-100 text-slate-600' };
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  const getTipoLabel = (tipo) => {
    const labels = {
      ata: 'Ata de Reunião',
      plano_acao: 'Plano de Ação',
      relatorio: 'Relatório',
      dossie: 'Dossiê',
      politica: 'Política/Comunicado',
      lista_presenca: 'Lista de Presença',
      evidencia_campanha: 'Evidência de Campanha',
      treinamento: 'Treinamento',
      assinatura_digital: 'Assinatura Digital'
    };
    return labels[tipo] || tipo;
  };

  // Agrupar evidências por tipo
  const evidenciasPorTipo = evidencias.reduce((acc, ev) => {
    const tipo = ev.tipo || 'outro';
    if (!acc[tipo]) acc[tipo] = [];
    acc[tipo].push(ev);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="flex min-h-screen bg-slate-100">
        <EmpresaSidebar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <EmpresaSidebar />
      
      <main className="flex-1 p-6" data-testid="dossie-diligencia-page">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 print:hidden">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              onClick={() => navigate(-1)}
              className="text-slate-600"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <FolderOpen className="h-6 w-6 text-teal-600" />
                Dossiê de Diligência
              </h1>
              <p className="text-slate-500">
                {campanha?.titulo || `Campanha ${campanhaId}`}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={loadDossie}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
            <Button
              variant="outline"
              onClick={handlePrint}
            >
              <Printer className="h-4 w-4 mr-2" />
              Imprimir
            </Button>
            <Button
              onClick={gerarDossie}
              disabled={generating}
              className="bg-teal-600 hover:bg-teal-700"
              data-testid="gerar-dossie-btn"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <FileCheck className="h-4 w-4 mr-2" />
              )}
              {dossie ? 'Atualizar Dossiê' : 'Gerar Dossiê'}
            </Button>
          </div>
        </div>

        {/* Conteúdo para impressão */}
        <div ref={printRef} className="space-y-6">
          {/* Cabeçalho do Dossiê (visível na impressão) */}
          <div className="hidden print:block text-center mb-8 border-b pb-6">
            <h1 className="text-2xl font-bold">DOSSIÊ DE DILIGÊNCIA</h1>
            <h2 className="text-xl mt-2">{campanha?.titulo || 'Campanha NR-1'}</h2>
            <p className="text-slate-600 mt-2">Gerado em: {formatDateTime(new Date().toISOString())}</p>
          </div>

          {/* Cards de Estatísticas */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Total de Evidências</p>
                    <p className="text-2xl font-bold text-slate-800">{stats?.total || 0}</p>
                  </div>
                  <FileText className="h-8 w-8 text-teal-500 opacity-50" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Documentos Assinados</p>
                    <p className="text-2xl font-bold text-green-600">{stats?.assinados || 0}</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-500 opacity-50" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Pendentes</p>
                    <p className="text-2xl font-bold text-amber-600">{stats?.pendentes || 0}</p>
                  </div>
                  <Clock className="h-8 w-8 text-amber-500 opacity-50" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-white">
              <CardContent className="p-4">
                <div>
                  <p className="text-sm text-slate-500">Completude</p>
                  <p className="text-2xl font-bold text-teal-600">{stats?.completude || 0}%</p>
                </div>
                <Progress value={stats?.completude || 0} className="mt-2 h-2" />
              </CardContent>
            </Card>
          </div>

          {/* Informações da Campanha */}
          {campanha && (
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5 text-teal-600" />
                  Informações da Campanha
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-slate-500">Título</p>
                    <p className="font-medium">{campanha.titulo}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Período</p>
                    <p className="font-medium">
                      {formatDate(campanha.data_inicio)} - {formatDate(campanha.data_fim)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Status</p>
                    <Badge className={campanha.status === 'concluida' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}>
                      {campanha.status || 'Em andamento'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Dossiê Gerado */}
          {dossie && (
            <Card className="bg-gradient-to-r from-teal-50 to-cyan-50 border-teal-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-teal-700">
                  <Shield className="h-5 w-5" />
                  Dossiê Consolidado
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-teal-600">Gerado em</p>
                    <p className="font-medium">{formatDateTime(dossie.gerado_em || dossie.created_at)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-teal-600">Hash de Verificação</p>
                    <p className="font-mono text-xs bg-white/50 p-2 rounded truncate">
                      {dossie.hash_verificacao || dossie.id}
                    </p>
                  </div>
                </div>
                
                {dossie.resumo && (
                  <div className="mt-4 bg-white/50 rounded-lg p-4">
                    <p className="text-sm text-teal-600 mb-2">Resumo</p>
                    <p className="text-slate-700 whitespace-pre-wrap">{dossie.resumo}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Lista de Evidências por Tipo */}
          <Card className="bg-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-teal-600" />
                Evidências Arquivadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {Object.keys(evidenciasPorTipo).length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>Nenhuma evidência arquivada para esta campanha</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(evidenciasPorTipo).map(([tipo, items]) => (
                    <div key={tipo} className="border rounded-lg overflow-hidden">
                      <button
                        className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 transition-colors"
                        onClick={() => toggleSection(tipo)}
                      >
                        <div className="flex items-center gap-3">
                          <FileCheck className="h-5 w-5 text-teal-600" />
                          <span className="font-medium">{getTipoLabel(tipo)}</span>
                          <Badge variant="outline">{items.length}</Badge>
                        </div>
                        {expandedSections[tipo] ? (
                          <ChevronDown className="h-5 w-5 text-slate-400" />
                        ) : (
                          <ChevronRight className="h-5 w-5 text-slate-400" />
                        )}
                      </button>
                      
                      {(expandedSections[tipo] || true) && (
                        <div className="divide-y print:block">
                          {items.map((item, idx) => (
                            <div 
                              key={item.id || idx}
                              className="p-4 flex items-center justify-between hover:bg-slate-50"
                            >
                              <div className="flex-1">
                                <p className="font-medium text-slate-800">
                                  {item.titulo || item.nome || `Documento ${idx + 1}`}
                                </p>
                                <div className="flex items-center gap-4 mt-1 text-sm text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    {formatDate(item.arquivado_em || item.created_at)}
                                  </span>
                                  {item.setor_nome && (
                                    <span className="flex items-center gap-1">
                                      <Building className="h-3 w-3" />
                                      {item.setor_nome}
                                    </span>
                                  )}
                                  {item.assinaturas_count > 0 && (
                                    <span className="flex items-center gap-1">
                                      <Users className="h-3 w-3" />
                                      {item.assinaturas_count} assinatura(s)
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {getStatusBadge(item.status)}
                                {item.url && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => window.open(item.url, '_blank')}
                                    className="print:hidden"
                                  >
                                    <ExternalLink className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Trilha de Auditoria */}
          <Card className="bg-white print:break-before-page">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Hash className="h-5 w-5 text-teal-600" />
                Trilha de Auditoria
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-slate-500 space-y-2">
                <p>• Todos os documentos foram gerados e arquivados conforme NR-1</p>
                <p>• Assinaturas digitais validadas com hash criptográfico</p>
                <p>• Registro de IP e timestamp de cada assinatura</p>
                <p>• Dossiê gerado automaticamente para fins de fiscalização</p>
              </div>
              
              <div className="mt-4 p-4 bg-slate-50 rounded-lg">
                <p className="text-xs text-slate-400">
                  Este documento foi gerado automaticamente pelo sistema NR-1 SOCIAL e possui
                  validade legal conforme Lei 14.063/2020 (assinaturas eletrônicas).
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Estilos de impressão */}
      <style>{`
        @media print {
          .print\\:hidden { display: none !important; }
          .print\\:block { display: block !important; }
          .print\\:break-before-page { page-break-before: always; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>
    </div>
  );
}

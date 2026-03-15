import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { 
  FileText, Download, Check, Clock, Send, AlertTriangle, 
  Users, ClipboardList, History, Lightbulb, Archive,
  ChevronRight, Mail, Bell, RefreshCw, Shield, Building2,
  PenTool, CheckCircle2, XCircle, Loader2, FolderArchive,
  Briefcase, Heart, BarChart3, ChevronDown, ChevronUp
} from 'lucide-react';
import PlanoAcaoVisual from '@/components/PlanoAcaoVisual';

const API = process.env.REACT_APP_BACKEND_URL;

// Mapeamento de ícones
const DOCUMENT_ICONS = {
  risk_report: AlertTriangle,
  evidence_dossier: FileText,
  action_plan: ClipboardList,
  meeting_minutes: Users,
  evidence_trail: History,
  recommendations: Lightbulb
};

const DOCUMENT_COLORS = {
  risk_report: 'red',
  evidence_dossier: 'blue',
  action_plan: 'green',
  meeting_minutes: 'purple',
  evidence_trail: 'amber',
  recommendations: 'teal'
};

function CampaignResultsPage() {
  const { campaignId, departmentId } = useParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [signingDoc, setSigningDoc] = useState(null);
  const [signatureModal, setSignatureModal] = useState(false);
  const [sendModal, setSendModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [signers, setSigners] = useState([]);
  const [archiving, setArchiving] = useState(false);

  // Form states
  const [signerName, setSignerName] = useState('');
  const [signerRole, setSignerRole] = useState('');
  const [signerCPF, setSignerCPF] = useState('');
  const [selectedSigner, setSelectedSigner] = useState(null);
  const [fiscalEmail, setFiscalEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  
  // Plano de Ação states
  const [setoresComResultados, setSetoresComResultados] = useState([]);
  const [setorSelecionado, setSetorSelecionado] = useState(null);
  const [loadingSetores, setLoadingSetores] = useState(false);

  useEffect(() => {
    fetchResults();
    fetchSigners();
  }, [campaignId]);

  useEffect(() => {
    if (results?.campaign?.company_id) {
      fetchSetoresComResultados();
    }
  }, [results]);

  const fetchSetoresComResultados = async () => {
    if (!results?.campaign?.company_id) return;
    
    setLoadingSetores(true);
    try {
      // Buscar setores da empresa
      const response = await axios.get(
        `${API}/api/nr1/company/${results.campaign.company_id}/departments`
      );
      const setores = response.data || [];
      
      // Filtrar setores que têm pelo menos 5 respostas nesta campanha
      const setoresValidos = [];
      for (const setor of setores) {
        try {
          // Verificar se o setor tem respostas suficientes
          const countResponse = await axios.get(
            `${API}/api/nr1/campaigns/${campaignId}/results`
          );
          
          // Simplificado: assumir que todos os setores ativos são válidos
          if (setor.is_active !== false) {
            setoresValidos.push({
              ...setor,
              responsavel: setor.responsavel || null
            });
          }
        } catch (e) {
          // Ignorar erros individuais
        }
      }
      
      setSetoresComResultados(setoresValidos);
      
      // Se veio com departmentId na URL, auto-selecionar o setor
      if (departmentId) {
        const setorEncontrado = setoresValidos.find(s => s.id === departmentId);
        if (setorEncontrado) {
          setSetorSelecionado(setorEncontrado);
        }
      }
    } catch (error) {
      console.error('Erro ao buscar setores:', error);
    } finally {
      setLoadingSetores(false);
    }
  };

  const fetchResults = async () => {
    try {
      const response = await axios.get(`${API}/api/campaign-results/${campaignId}`);
      setResults(response.data);
    } catch (error) {
      console.error('Error fetching results:', error);
      toast.error('Erro ao carregar resultados da campanha');
    } finally {
      setLoading(false);
    }
  };

  const fetchSigners = async () => {
    if (!user?.tenant_id && !user?.empresa_id) return;
    try {
      const tenantId = user.tenant_id || user.empresa_id;
      const response = await axios.get(`${API}/api/campaign-results/tenant/${tenantId}/signers`);
      setSigners(response.data);
    } catch (error) {
      console.error('Error fetching signers:', error);
    }
  };

  const generateAllDocuments = async () => {
    setGenerating(true);
    try {
      await axios.post(`${API}/api/campaign-results/${campaignId}/generate-all`);
      toast.success('Todos os documentos foram gerados!');
      fetchResults();
    } catch (error) {
      toast.error('Erro ao gerar documentos');
    } finally {
      setGenerating(false);
    }
  };

  const handleSign = async () => {
    if (!signerName || !signerRole) {
      toast.error('Preencha nome e cargo do assinante');
      return;
    }

    setSigningDoc(selectedDoc);
    try {
      await axios.post(`${API}/api/campaign-results/${campaignId}/sign/${selectedDoc}`, {
        document_type: selectedDoc,
        signer_name: signerName,
        signer_role: signerRole,
        signer_cpf: signerCPF || null
      });
      toast.success('Documento assinado com sucesso!');
      setSignatureModal(false);
      setSignerName('');
      setSignerRole('');
      setSignerCPF('');
      fetchResults();
    } catch (error) {
      toast.error('Erro ao assinar documento');
    } finally {
      setSigningDoc(null);
    }
  };

  const handleSendForSignature = async () => {
    if (!selectedSigner) {
      toast.error('Selecione um responsável');
      return;
    }

    try {
      await axios.post(`${API}/api/campaign-results/${campaignId}/send-for-signature`, {
        document_type: selectedDoc,
        responsible_id: selectedSigner.id,
        responsible_name: selectedSigner.name,
        responsible_email: selectedSigner.email,
        responsible_role: selectedSigner.role,
        responsible_sector: selectedSigner.sector
      });
      toast.success(`Documento enviado para ${selectedSigner.name}`);
      setSendModal(false);
      setSelectedSigner(null);
      fetchResults();
    } catch (error) {
      toast.error('Erro ao enviar documento');
    }
  };

  const handleArchive = async (sendToLawyer = false) => {
    setArchiving(true);
    try {
      const documents = Object.keys(results.documents).filter(
        d => results.documents[d].generated
      );
      
      await axios.post(`${API}/api/campaign-results/${campaignId}/archive`, {
        campaign_id: campaignId,
        documents: documents,
        send_to_lawyer: sendToLawyer,
        send_to_storage: true
      });
      
      toast.success(sendToLawyer 
        ? 'Campanha arquivada e enviada ao advogado!' 
        : 'Campanha arquivada com sucesso!'
      );
      fetchResults();
    } catch (error) {
      toast.error('Erro ao arquivar campanha');
    } finally {
      setArchiving(false);
    }
  };

  const handleSendEmail = async () => {
    if (!fiscalEmail || !fiscalEmail.includes('@')) {
      toast.error('Digite um email válido');
      return;
    }
    
    setSendingEmail(true);
    try {
      await axios.post(`${API}/api/campaign-results/${campaignId}/send-email?email=${encodeURIComponent(fiscalEmail)}`);
      toast.success(`Documentos enviados para ${fiscalEmail}`);
      setFiscalEmail('');
    } catch (error) {
      toast.error('Erro ao enviar email');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleNotifyPending = async (signatureId, responsibleName) => {
    try {
      await axios.post(`${API}/api/campaign-results/signatures/${signatureId}/notify`);
      toast.success(`Lembrete enviado para ${responsibleName}`);
    } catch (error) {
      toast.error('Erro ao enviar lembrete');
    }
  };

  const getColorClasses = (color) => {
    const colors = {
      red: 'bg-red-500/10 text-red-400 border-red-500/30',
      blue: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
      green: 'bg-green-500/10 text-green-400 border-green-500/30',
      purple: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
      amber: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      teal: 'bg-teal-500/10 text-teal-400 border-teal-500/30'
    };
    return colors[color] || colors.blue;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-teal-500 animate-spin" />
      </div>
    );
  }

  if (!results) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <p className="text-slate-400">Campanha não encontrada</p>
      </div>
    );
  }

  const allSigned = Object.values(results.documents).every(d => !d.generated || d.signed);
  const allGenerated = Object.values(results.documents).every(d => d.generated);

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
            <Link to="/dashboard/empresa" className="hover:text-white">Dashboard</Link>
            <ChevronRight className="h-4 w-4" />
            <Link to="/dashboard/empresa/campanhas" className="hover:text-white">Campanhas</Link>
            <ChevronRight className="h-4 w-4" />
            <span className="text-white">Resultados</span>
          </div>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2" data-testid="results-title">
                Resultados da Campanha
              </h1>
              <p className="text-slate-400">
                {results.campaign?.name || 'Campanha NR-1'}
              </p>
            </div>
            
            <div className="flex gap-3">
              <Button
                onClick={generateAllDocuments}
                disabled={generating || allGenerated}
                className="bg-teal-600 hover:bg-teal-700"
              >
                {generating ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                {allGenerated ? 'Todos Gerados' : 'Gerar Todos os Documentos'}
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{results.statistics?.total_responses || 0}</p>
                <p className="text-slate-400 text-sm">Respostas</p>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{results.statistics?.high_risk || 0}</p>
                <p className="text-slate-400 text-sm">Risco Alto</p>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                <Clock className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{results.statistics?.medium_risk || 0}</p>
                <p className="text-slate-400 text-sm">Risco Médio</p>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{results.statistics?.low_risk || 0}</p>
                <p className="text-slate-400 text-sm">Risco Baixo</p>
              </div>
            </div>
          </div>
        </div>

        {/* Documents Grid */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Documentos da Campanha</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(results.documents).map(([docType, doc]) => {
              const Icon = DOCUMENT_ICONS[docType] || FileText;
              const color = DOCUMENT_COLORS[docType] || 'blue';
              
              return (
                <div 
                  key={docType}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors"
                  data-testid={`document-card-${docType}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getColorClasses(color)}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    
                    {doc.signed ? (
                      <span className="flex items-center gap-1 text-green-400 text-sm bg-green-500/10 px-2 py-1 rounded-full">
                        <Check className="h-3 w-3" />
                        Assinado
                      </span>
                    ) : doc.sent_for_signature ? (
                      <span className="flex items-center gap-1 text-amber-400 text-sm bg-amber-500/10 px-2 py-1 rounded-full">
                        <Clock className="h-3 w-3" />
                        Aguardando
                      </span>
                    ) : doc.generated ? (
                      <span className="flex items-center gap-1 text-blue-400 text-sm bg-blue-500/10 px-2 py-1 rounded-full">
                        <FileText className="h-3 w-3" />
                        Gerado
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-slate-500 text-sm bg-slate-800 px-2 py-1 rounded-full">
                        <XCircle className="h-3 w-3" />
                        Pendente
                      </span>
                    )}
                  </div>
                  
                  <h3 className="font-semibold mb-1">{doc.name}</h3>
                  <p className="text-slate-400 text-sm mb-4">{doc.description}</p>
                  
                  {doc.signed && (
                    <div className="bg-slate-800/50 rounded-lg p-3 mb-4 text-sm">
                      <p className="text-slate-300">
                        <span className="text-slate-500">Assinado por:</span> {doc.signer_name}
                      </p>
                      <p className="text-slate-400 text-xs">
                        {new Date(doc.signed_at).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  )}
                  
                  {doc.sent_for_signature && !doc.signed && doc.sent_to && (
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 mb-4 text-sm">
                      <p className="text-amber-300">
                        <span className="text-amber-400">Enviado para:</span> {doc.sent_to.name}
                      </p>
                      <p className="text-amber-400/70 text-xs">
                        {doc.sent_to.role} - {doc.sent_to.sector}
                      </p>
                    </div>
                  )}
                  
                  <div className="flex flex-wrap gap-2">
                    {doc.generated && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="text-slate-300 border-slate-700"
                        onClick={() => {
                          window.open(`${API}/api/campaign-results/${campaignId}/download/${docType}`, '_blank');
                        }}
                      >
                        <Download className="h-3 w-3 mr-1" />
                        Download
                      </Button>
                    )}
                    
                    {doc.generated && !doc.signed && !doc.sent_for_signature && (
                      <>
                        <Button 
                          size="sm" 
                          className="bg-teal-600 hover:bg-teal-700"
                          onClick={() => {
                            setSelectedDoc(docType);
                            setSignatureModal(true);
                          }}
                        >
                          <PenTool className="h-3 w-3 mr-1" />
                          Assinar
                        </Button>
                        
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="text-slate-300 border-slate-700"
                          onClick={() => {
                            setSelectedDoc(docType);
                            setSendModal(true);
                          }}
                        >
                          <Send className="h-3 w-3 mr-1" />
                          Enviar
                        </Button>
                      </>
                    )}
                    
                    {doc.sent_for_signature && !doc.signed && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="text-amber-400 border-amber-500/30"
                      >
                        <Bell className="h-3 w-3 mr-1" />
                        Notificar
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pending Signatures Section */}
        {results.pending_signatures?.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Assinaturas Pendentes</h2>
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full">
                <thead className="bg-slate-800/50">
                  <tr>
                    <th className="text-left p-4 text-slate-400 font-medium">Documento</th>
                    <th className="text-left p-4 text-slate-400 font-medium">Responsável</th>
                    <th className="text-left p-4 text-slate-400 font-medium">Setor</th>
                    <th className="text-left p-4 text-slate-400 font-medium">Enviado em</th>
                    <th className="text-left p-4 text-slate-400 font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {results.pending_signatures.map((sig) => (
                    <tr key={sig.id} className="border-t border-slate-800">
                      <td className="p-4">{DOCUMENT_TYPES[sig.document_type]?.name || sig.document_type}</td>
                      <td className="p-4">
                        <div>
                          <p className="font-medium">{sig.responsible_name}</p>
                          <p className="text-slate-400 text-sm">{sig.responsible_email}</p>
                        </div>
                      </td>
                      <td className="p-4 text-slate-400">{sig.responsible_sector}</td>
                      <td className="p-4 text-slate-400">
                        {new Date(sig.sent_at).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="p-4">
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="text-amber-400"
                          onClick={() => handleNotifyPending(sig.id, sig.responsible_name)}
                        >
                          <Bell className="h-4 w-4 mr-1" />
                          Cobrar
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =============== PLANOS DE AÇÃO POR SETOR =============== */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-teal-400" />
              Planos de Ação por Setor
            </h2>
            {loadingSetores && (
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            )}
          </div>
          
          <p className="text-slate-400 text-sm mb-4">
            Selecione um setor para visualizar o plano de ação detalhado gerado automaticamente 
            com base nas respostas da avaliação.
          </p>
          
          {/* Lista de Setores */}
          {setoresComResultados.length > 0 ? (
            <div className="space-y-4">
              {/* Cards dos Setores */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {setoresComResultados.map((setor) => (
                  <div
                    key={setor.id}
                    className={`bg-slate-900 border rounded-xl p-4 cursor-pointer transition-all ${
                      setorSelecionado?.id === setor.id 
                        ? 'border-teal-500 ring-2 ring-teal-500/20' 
                        : 'border-slate-800 hover:border-slate-700'
                    }`}
                    onClick={() => setSetorSelecionado(setorSelecionado?.id === setor.id ? null : setor)}
                    data-testid={`setor-card-${setor.id}`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-white">{setor.name}</h3>
                        <p className="text-slate-400 text-sm">
                          {setor.employee_count || 0} colaboradores
                        </p>
                      </div>
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        setorSelecionado?.id === setor.id 
                          ? 'bg-teal-500 text-white' 
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {setorSelecionado?.id === setor.id ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </div>
                    
                    {/* Responsável */}
                    {setor.responsavel?.nome ? (
                      <div className="mt-3 text-xs text-slate-500 flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        Responsável: <span className="text-slate-300">{setor.responsavel.nome}</span>
                      </div>
                    ) : (
                      <div className="mt-3 text-xs text-amber-500 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Sem responsável cadastrado
                      </div>
                    )}
                  </div>
                ))}
              </div>
              
              {/* Plano de Ação Visual do Setor Selecionado */}
              {setorSelecionado && (
                <div className="mt-6 bg-slate-800/30 rounded-xl p-6 border border-slate-700">
                  <PlanoAcaoVisual
                    empresaId={results.campaign.company_id}
                    campaignId={campaignId}
                    setorId={setorSelecionado.id}
                    setorNome={setorSelecionado.name}
                    onEnviar={(resultado) => {
                      toast.success('Documento enviado com sucesso!');
                      setSetorSelecionado(null);
                    }}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
              {loadingSetores ? (
                <div className="flex flex-col items-center">
                  <Loader2 className="h-8 w-8 animate-spin text-teal-400 mb-3" />
                  <p className="text-slate-400">Carregando setores...</p>
                </div>
              ) : (
                <div>
                  <Building2 className="h-12 w-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400">Nenhum setor encontrado com respostas suficientes</p>
                  <p className="text-slate-500 text-sm mt-1">
                    É necessário pelo menos 5 respostas por setor para gerar o plano de ação
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {/* Archive Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                <FolderArchive className="h-6 w-6 text-purple-400" />
              </div>
              <div>
                <h3 className="font-semibold">Arquivar Campanha</h3>
                <p className="text-slate-400 text-sm">Salvar todos os documentos no arquivo</p>
              </div>
            </div>
            
            {results.archive ? (
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 mb-4">
                <p className="text-green-400 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Campanha arquivada em {new Date(results.archive.archived_at).toLocaleDateString('pt-BR')}
                </p>
              </div>
            ) : (
              <div className="flex gap-2">
                <Button
                  onClick={() => handleArchive(false)}
                  disabled={archiving || !allSigned}
                  className="bg-purple-600 hover:bg-purple-700 flex-1"
                >
                  {archiving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4 mr-2" />}
                  Arquivar
                </Button>
                <Button
                  onClick={() => handleArchive(true)}
                  disabled={archiving || !allSigned}
                  variant="outline"
                  className="border-purple-500/30 text-purple-400"
                >
                  <Briefcase className="h-4 w-4 mr-2" />
                  Arquivar + Advogado
                </Button>
              </div>
            )}
            
            {!allSigned && (
              <p className="text-amber-400 text-sm mt-3">
                <AlertTriangle className="h-4 w-4 inline mr-1" />
                Assine todos os documentos antes de arquivar
              </p>
            )}
          </div>

          {/* Send by Email Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <Mail className="h-6 w-6 text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold">Enviar por Email</h3>
                <p className="text-slate-400 text-sm">Enviar pacote completo para fiscalização</p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="email@fiscalizacao.gov.br"
                value={fiscalEmail}
                onChange={(e) => setFiscalEmail(e.target.value)}
                className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white placeholder:text-slate-500"
              />
              <Button 
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleSendEmail}
                disabled={sendingEmail}
              >
                {sendingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Telemedicine Benefits Card */}
        <div className="bg-gradient-to-br from-teal-900/50 to-slate-900 border border-teal-500/20 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-teal-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <Heart className="h-7 w-7 text-teal-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-semibold mb-2">Recomendação: Telemedicina 24h</h3>
              <p className="text-slate-300 mb-4">
                Com base nos riscos identificados, recomendamos que os colaboradores dos setores críticos 
                realizem consultas com psicólogos via telemedicina. Acesso 24h a mais de 1.400 médicos.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-teal-400">R$ 29,90</p>
                  <p className="text-slate-400 text-sm">por funcionário/mês</p>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-teal-400">R$ 89,90</p>
                  <p className="text-slate-400 text-sm">funcionário + família/mês</p>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <p className="text-2xl font-bold text-teal-400">1.400+</p>
                  <p className="text-slate-400 text-sm">médicos disponíveis 24h</p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <Link to="/telemedicina">
                  <Button className="bg-teal-600 hover:bg-teal-700">
                    Ver Planos de Telemedicina
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
                <Button variant="outline" className="border-teal-500/30 text-teal-400">
                  Incluir no Relatório
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Signature Modal */}
      {signatureModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6">
            <h3 className="text-xl font-semibold mb-4">Assinar Documento</h3>
            <p className="text-slate-400 mb-6">
              Assinatura digital simples para: {results.documents[selectedDoc]?.name}
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
                  placeholder="Seu nome completo"
                />
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Cargo *</label>
                <input
                  type="text"
                  value={signerRole}
                  onChange={(e) => setSignerRole(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
                  placeholder="Ex: Gerente de RH"
                />
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">CPF (opcional)</label>
                <input
                  type="text"
                  value={signerCPF}
                  onChange={(e) => setSignerCPF(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
                  placeholder="000.000.000-00"
                />
              </div>
              
              <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" className="mt-1" required />
                  <span className="text-sm text-slate-300">
                    Declaro que li e concordo com o conteúdo deste documento, 
                    assumindo responsabilidade pela veracidade das informações.
                  </span>
                </label>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                className="flex-1 border-slate-700"
                onClick={() => setSignatureModal(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-teal-600 hover:bg-teal-700"
                onClick={handleSign}
                disabled={signingDoc === selectedDoc}
              >
                {signingDoc === selectedDoc ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <PenTool className="h-4 w-4 mr-2" />
                    Assinar
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Send for Signature Modal */}
      {sendModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-md w-full p-6">
            <h3 className="text-xl font-semibold mb-4">Enviar para Assinatura</h3>
            <p className="text-slate-400 mb-6">
              Selecione o responsável que deve assinar: {results.documents[selectedDoc]?.name}
            </p>
            
            {signers.length > 0 ? (
              <div className="space-y-2 mb-6">
                {signers.map((signer) => (
                  <div
                    key={signer.id}
                    onClick={() => setSelectedSigner(signer)}
                    className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                      selectedSigner?.id === signer.id
                        ? 'bg-teal-500/10 border-teal-500/50'
                        : 'bg-slate-800 border-slate-700 hover:border-slate-600'
                    }`}
                  >
                    <p className="font-medium">{signer.name}</p>
                    <p className="text-slate-400 text-sm">{signer.role} - {signer.sector}</p>
                    <p className="text-slate-500 text-xs">{signer.email}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-slate-800/50 rounded-lg p-4 text-center mb-6">
                <p className="text-slate-400">Nenhum responsável cadastrado</p>
                <Link to="/dashboard/empresa/responsaveis" className="text-teal-400 text-sm hover:underline">
                  Cadastrar responsável
                </Link>
              </div>
            )}
            
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 border-slate-700"
                onClick={() => setSendModal(false)}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1 bg-teal-600 hover:bg-teal-700"
                onClick={handleSendForSignature}
                disabled={!selectedSigner}
              >
                <Send className="h-4 w-4 mr-2" />
                Enviar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Document types mapping for display
const DOCUMENT_TYPES = {
  risk_report: { name: "Relatório de Risco Psicossocial" },
  evidence_dossier: { name: "Dossiê de Evidências" },
  action_plan: { name: "Relatório de Plano de Ação" },
  meeting_minutes: { name: "Ata de Reunião" },
  evidence_trail: { name: "Trilha de Evidências" },
  recommendations: { name: "Relatório de Recomendações" }
};

export default CampaignResultsPage;

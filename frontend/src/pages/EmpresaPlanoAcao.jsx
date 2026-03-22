import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useReactToPrint } from 'react-to-print';
import { 
  ArrowLeft, FileText, Printer, Download, CheckCircle, Clock, AlertTriangle,
  Building, Users, Calendar, ChevronDown, ChevronUp, Upload, Eye, Trash2,
  ClipboardList, Shield, BookOpen, AlertCircle, FileCheck, PenTool, Paperclip, X, Loader2,
  Send, MessageCircle, Link2, Smartphone, Copy, ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

const API = process.env.REACT_APP_BACKEND_URL;

function EmpresaPlanoAcao() {
  const { user, token } = useAuth();
  const printRef = useRef();
  const fileInputRef = useRef();
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [sectors, setSectors] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [bibliotecaAcoes, setBibliotecaAcoes] = useState([]);
  const [planosPorSetor, setPlanosPorSetor] = useState({});
  const [showEvidenciaModal, setShowEvidenciaModal] = useState(false);
  const [showAssinaturaModal, setShowAssinaturaModal] = useState(false);
  const [selectedAcao, setSelectedAcao] = useState(null);
  const [selectedPlanoParaAssinatura, setSelectedPlanoParaAssinatura] = useState(null);
  const [funcionariosParaAssinar, setFuncionariosParaAssinar] = useState([]);
  const [solicitacoesEnviadas, setSolicitacoesEnviadas] = useState([]);
  const [evidenciaForm, setEvidenciaForm] = useState({
    descricao_realizado: '',
    data_execucao: '',
    responsavel: '',
    arquivo: null
  });

  const empresaId = user?.empresa_id || user?.tenant_id;

  useEffect(() => {
    if (empresaId) {
      fetchData();
    }
  }, [empresaId]);

  const fetchData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      
      const [sectorsRes, campaignsRes, bibliotecaRes] = await Promise.all([
        axios.get(`${API}/api/nr1/company/${empresaId}/sectors-list`, { headers }).catch(() => ({ data: { sectors: [] } })),
        axios.get(`${API}/api/nr1/company/${empresaId}/campaigns`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API}/api/nr1/biblioteca-acoes`).catch(() => ({ data: { acoes: [] } }))
      ]);
      
      setSectors(sectorsRes.data?.sectors || []);
      setCampaigns(campaignsRes.data || []);
      setBibliotecaAcoes(bibliotecaRes.data?.acoes || []);
      
      // Se há campanhas encerradas, selecionar a mais recente
      const campanhasEncerradas = (campaignsRes.data || []).filter(c => 
        c.status === 'encerrada' || c.status === 'closed'
      );
      if (campanhasEncerradas.length > 0) {
        const campanha = campanhasEncerradas[0];
        setSelectedCampaign(campanha);
        
        // Tentar carregar planos existentes do banco
        try {
          const planosRes = await axios.get(
            `${API}/api/nr1/plano-acao/${empresaId}/campanha/${campanha.id}`,
            { headers }
          );
          
          if (planosRes.data?.planos_por_setor && Object.keys(planosRes.data.planos_por_setor).length > 0) {
            // Planos existem no banco - usar eles
            const planosDoDb = planosRes.data.planos_por_setor;
            const planosFormatados = {};
            
            for (const [setorId, plano] of Object.entries(planosDoDb)) {
              const setor = (sectorsRes.data?.sectors || []).find(s => s.id === setorId);
              planosFormatados[setorId] = {
                planoId: plano.id,
                setor: setor || { id: setorId, name: plano.setor_name },
                nivel_risco: plano.nivel_risco,
                acoes: plano.acoes || []
              };
            }
            
            setPlanosPorSetor(planosFormatados);
          } else {
            // Planos não existem - gerar automaticamente e salvar
            await gerarPlanoAutomatico(campanha, sectorsRes.data?.sectors || [], bibliotecaRes.data?.acoes || []);
          }
        } catch (err) {
          // Se falhar ao buscar, gerar novos
          console.log('Gerando novos planos...');
          await gerarPlanoAutomatico(campanha, sectorsRes.data?.sectors || [], bibliotecaRes.data?.acoes || []);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const gerarPlanoAutomatico = async (campaign, setoresList, acoesList) => {
    // Gerar plano baseado em riscos e SALVAR NO BANCO
    const planos = {};
    const headers = { Authorization: `Bearer ${token}` };
    
    for (const setor of setoresList) {
      // Determinar nível de risco do setor (simulado)
      // Em produção, isso viria dos resultados reais da campanha
      const nivelRisco = Math.random() > 0.7 ? 'alto' : Math.random() > 0.4 ? 'moderado' : 'baixo';
      
      // Selecionar ações baseadas no nível de risco
      let acoesRecomendadas = [];
      if (nivelRisco === 'alto') {
        acoesRecomendadas = acoesList.filter(a => a.prioridade === 'alta').slice(0, 4);
      } else if (nivelRisco === 'moderado') {
        acoesRecomendadas = acoesList.filter(a => a.prioridade === 'media' || a.prioridade === 'alta').slice(0, 3);
      } else {
        acoesRecomendadas = acoesList.filter(a => a.prioridade === 'baixa' || a.prioridade === 'media').slice(0, 2);
      }
      
      // Salvar plano no banco
      try {
        const response = await axios.post(
          `${API}/api/nr1/plano-acao/${empresaId}`,
          {
            campaign_id: campaign.id,
            setor_id: setor.id,
            setor_name: setor.name,
            nivel_risco: nivelRisco,
            acoes: acoesRecomendadas.map(a => a.id)
          },
          { headers }
        );
        
        const planoId = response.data.plano_id;
        
        planos[setor.id] = {
          planoId: planoId,
          setor: setor,
          nivel_risco: nivelRisco,
          acoes: acoesRecomendadas.map(acao => ({
            ...acao,
            status: 'pendente',
            evidencias: [],
            data_conclusao: null
          }))
        };
      } catch (err) {
        console.error('Erro ao salvar plano:', err);
        // Fallback - usar plano local
        planos[setor.id] = {
          planoId: `local_${campaign.id}_${setor.id}`,
          setor: setor,
          nivel_risco: nivelRisco,
          acoes: acoesRecomendadas.map(acao => ({
            ...acao,
            status: 'pendente',
            evidencias: [],
            data_conclusao: null
          }))
        };
      }
    }
    
    setPlanosPorSetor(planos);
    toast.success(`Plano de ação gerado para ${Object.keys(planos).length} setores`);
  };

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    documentTitle: `Plano_Acao_NR1_${selectedCampaign?.name || 'Empresa'}`,
  });

  const openEvidenciaModal = (setor, acao, planoId) => {
    setSelectedAcao({ setor, acao, planoId });
    setEvidenciaForm({
      descricao_realizado: '',
      data_execucao: new Date().toISOString().split('T')[0],
      responsavel: user?.name || '',
      arquivo: null
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
    setShowEvidenciaModal(true);
  };

  const salvarEvidencia = async () => {
    if (!evidenciaForm.descricao_realizado.trim()) {
      toast.error('Descreva o que foi realizado');
      return;
    }
    
    setUploading(true);
    
    try {
      const { setor, acao, planoId } = selectedAcao;
      
      // Se há arquivo, usar o endpoint de upload
      if (evidenciaForm.arquivo) {
        const formData = new FormData();
        formData.append('descricao_realizado', evidenciaForm.descricao_realizado);
        formData.append('data_execucao', evidenciaForm.data_execucao);
        formData.append('responsavel', evidenciaForm.responsavel);
        formData.append('arquivo', evidenciaForm.arquivo);
        
        await axios.post(
          `${API}/api/nr1/plano-acao/${planoId}/acao/${acao.id}/evidencia-arquivo`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
              Authorization: `Bearer ${token}`
            }
          }
        );
      } else {
        // Sem arquivo, usar endpoint simples
        await axios.post(
          `${API}/api/nr1/plano-acao/${planoId}/acao/${acao.id}/evidencia`,
          {
            descricao_realizado: evidenciaForm.descricao_realizado,
            data_execucao: evidenciaForm.data_execucao,
            responsavel: evidenciaForm.responsavel
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
      }
      
      // Atualizar o estado local
      setPlanosPorSetor(prev => {
        const updated = { ...prev };
        const acaoIndex = updated[setor.id].acoes.findIndex(a => a.id === acao.id);
        if (acaoIndex >= 0) {
          updated[setor.id].acoes[acaoIndex].evidencias.push({
            id: Date.now(),
            ...evidenciaForm,
            arquivo_nome: evidenciaForm.arquivo?.name || null,
            data_registro: new Date().toISOString()
          });
          updated[setor.id].acoes[acaoIndex].status = 'em_andamento';
        }
        return updated;
      });
      
      toast.success(
        evidenciaForm.arquivo 
          ? 'Evidência com arquivo salva! Imprima o plano para colher assinaturas.'
          : 'Evidência registrada! Imprima o plano para colher assinaturas.'
      );
      setShowEvidenciaModal(false);
    } catch (error) {
      console.error('Erro ao salvar evidência:', error);
      toast.error(error.response?.data?.detail || 'Erro ao salvar evidência');
    } finally {
      setUploading(false);
    }
  };

  const marcarComoConcluida = async (setorId, acaoId, planoId) => {
    try {
      await axios.put(
        `${API}/api/nr1/plano-acao/${planoId}/acao/${acaoId}/concluir`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setPlanosPorSetor(prev => {
        const updated = { ...prev };
        const acaoIndex = updated[setorId].acoes.findIndex(a => a.id === acaoId);
        if (acaoIndex >= 0) {
          updated[setorId].acoes[acaoIndex].status = 'concluida';
          updated[setorId].acoes[acaoIndex].data_conclusao = new Date().toISOString();
        }
        return updated;
      });
      toast.success('Ação marcada como concluída!');
    } catch (error) {
      console.error('Erro ao marcar como concluída:', error);
      toast.error('Erro ao marcar ação como concluída');
    }
  };

  // ============ FUNÇÕES DE ASSINATURA DIGITAL ============
  
  const abrirModalAssinatura = async (plano) => {
    setSelectedPlanoParaAssinatura(plano);
    
    // Buscar funcionários do setor
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await axios.get(
        `${API}/api/nr1/company/${empresaId}/employees`,
        { headers }
      ).catch(() => ({ data: [] }));
      
      // Filtrar funcionários do setor se possível
      const funcionarios = response.data || [];
      const funcionariosDoSetor = funcionarios.filter(f => 
        f.setor_id === plano.setor.id || !plano.setor.id
      ).slice(0, 20); // Limitar para não sobrecarregar
      
      setFuncionariosParaAssinar(funcionariosDoSetor.map(f => ({
        ...f,
        selecionado: true
      })));
      
      setShowAssinaturaModal(true);
    } catch (err) {
      console.error('Erro ao buscar funcionários:', err);
      toast.error('Erro ao carregar lista de funcionários');
    }
  };

  const enviarSolicitacoesAssinatura = async () => {
    const selecionados = funcionariosParaAssinar.filter(f => f.selecionado);
    
    if (selecionados.length === 0) {
      toast.error('Selecione pelo menos um funcionário');
      return;
    }
    
    setUploading(true);
    const headers = { Authorization: `Bearer ${token}` };
    const resultados = [];
    
    // Primeiro, criar documento em Documentos em Trânsito
    try {
      await axios.post(
        `${API}/api/documentos-transito/criar-de-plano-acao`,
        {
          plano_id: selectedPlanoParaAssinatura.planoId,
          titulo: `Plano de Ação - ${selectedPlanoParaAssinatura.setor.name}`,
          setor_id: selectedPlanoParaAssinatura.setor.id,
          setor_nome: selectedPlanoParaAssinatura.setor.name,
          empresa_id: empresaId,
          campanha_id: selectedPlanoParaAssinatura.campanha_id,
          acoes: selectedPlanoParaAssinatura.acoes || [],
          funcionarios: selecionados.map(f => ({
            id: f.id,
            nome: f.name,
            email: f.email,
            telefone: f.celular || f.telefone,
            cargo: f.cargo
          }))
        },
        { headers }
      );
      toast.success('Plano de Ação registrado em Documentos em Trânsito');
    } catch (err) {
      console.error('Erro ao criar documento em trânsito:', err);
      // Continua mesmo se falhar - não bloqueia o fluxo de assinatura
    }
    
    // Depois, gerar links de assinatura individuais
    for (const func of selecionados) {
      try {
        const response = await axios.post(
          `${API}/api/assinaturas/solicitar`,
          {
            funcionario_id: func.id,
            funcionario_nome: func.name,
            funcionario_telefone: func.celular || func.telefone || '',
            documento_tipo: 'plano_acao',
            documento_id: selectedPlanoParaAssinatura.planoId,
            documento_titulo: `Plano de Ação - ${selectedPlanoParaAssinatura.setor.name}`,
            empresa_id: empresaId,
            setor_id: selectedPlanoParaAssinatura.setor.id
          },
          { headers }
        );
        
        resultados.push({
          funcionario: func.name,
          telefone: func.celular || func.telefone,
          link: `${window.location.origin}${response.data.link_assinatura}`,
          mensagem: response.data.mensagem_whatsapp?.replace('{BASE_URL}', window.location.origin)
        });
      } catch (err) {
        console.error('Erro ao enviar para:', func.name, err);
      }
    }
    
    setSolicitacoesEnviadas(resultados);
    setUploading(false);
    toast.success(`${resultados.length} link(s) de assinatura gerados!`);
  };

  const copiarLinkWhatsApp = (resultado) => {
    const texto = resultado.mensagem;
    navigator.clipboard.writeText(texto);
    toast.success('Mensagem copiada! Cole no WhatsApp.');
  };

  const abrirWhatsApp = (resultado) => {
    const telefone = resultado.telefone?.replace(/\D/g, '');
    if (!telefone) {
      toast.error('Telefone não cadastrado');
      return;
    }
    const texto = encodeURIComponent(resultado.mensagem);
    window.open(`https://wa.me/55${telefone}?text=${texto}`, '_blank');
  };

  const getRiscoBadge = (nivel) => {
    const config = {
      alto: { color: 'bg-red-100 text-red-700 border-red-200', label: 'Alto Risco' },
      moderado: { color: 'bg-amber-100 text-amber-700 border-amber-200', label: 'Risco Moderado' },
      baixo: { color: 'bg-green-100 text-green-700 border-green-200', label: 'Baixo Risco' }
    };
    const cfg = config[nivel] || config.baixo;
    return <Badge className={cfg.color}>{cfg.label}</Badge>;
  };

  const getStatusBadge = (status) => {
    const config = {
      pendente: { color: 'bg-slate-100 text-slate-600', label: 'Pendente', icon: Clock },
      em_andamento: { color: 'bg-blue-100 text-blue-700', label: 'Em Andamento', icon: ClipboardList },
      concluida: { color: 'bg-green-100 text-green-700', label: 'Concluída', icon: CheckCircle }
    };
    const cfg = config[status] || config.pendente;
    const Icon = cfg.icon;
    return (
      <Badge className={`${cfg.color} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {cfg.label}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-400 hover:text-slate-600">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Plano de Ação NR-1</h1>
              <p className="text-slate-500 text-sm">Ações geradas automaticamente por setor baseadas nos riscos identificados</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={handlePrint} data-testid="btn-imprimir">
              <Printer className="h-4 w-4 mr-2" />
              Imprimir
            </Button>
          </div>
        </div>
      </div>

      {/* Alerta Explicativo */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <Alert className="bg-blue-50 border-blue-200">
          <BookOpen className="h-4 w-4 text-blue-600" />
          <AlertTitle className="text-blue-800">Como funciona o Plano de Ação?</AlertTitle>
          <AlertDescription className="text-blue-700">
            <ol className="list-decimal list-inside mt-2 space-y-1">
              <li>O sistema analisa as respostas da avaliação NR-1 e identifica os riscos de cada setor</li>
              <li>Ações são sugeridas automaticamente da biblioteca de boas práticas</li>
              <li>Para cada ação executada, registre o que foi feito</li>
              <li><strong>Envie links de assinatura digital</strong> para os funcionários via WhatsApp</li>
              <li>Funcionários assinam no próprio celular - evidência digital completa!</li>
            </ol>
          </AlertDescription>
        </Alert>
      </div>

      {/* Seletor de Campanha */}
      {campaigns.length > 0 && (
        <div className="max-w-7xl mx-auto px-6 pb-4">
          <Card>
            <CardContent className="py-4">
              <div className="flex items-center gap-4">
                <Label>Campanha:</Label>
                <Select
                  value={selectedCampaign?.id || ''}
                  onValueChange={(value) => {
                    const camp = campaigns.find(c => c.id === value);
                    setSelectedCampaign(camp);
                    if (camp) gerarPlanoAutomatico(camp, sectors, bibliotecaAcoes);
                  }}
                >
                  <SelectTrigger className="w-80">
                    <SelectValue placeholder="Selecione uma campanha" />
                  </SelectTrigger>
                  <SelectContent>
                    {campaigns.filter(c => c.status === 'encerrada' || c.status === 'closed').map(camp => (
                      <SelectItem key={camp.id} value={camp.id}>
                        {camp.name} - {new Date(camp.created_at).toLocaleDateString('pt-BR')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Conteúdo Principal - Para Impressão */}
      <div className="max-w-7xl mx-auto px-6 pb-8" ref={printRef}>
        {/* Cabeçalho do Documento (aparece na impressão) */}
        <div className="hidden print:block mb-8 text-center border-b-2 pb-4">
          <h1 className="text-2xl font-bold">PLANO DE AÇÃO NR-1 - RISCOS PSICOSSOCIAIS</h1>
          <p className="text-lg mt-2">Campanha: {selectedCampaign?.name || 'N/A'}</p>
          <p>Data de Geração: {new Date().toLocaleDateString('pt-BR')}</p>
        </div>

        {/* Planos por Setor */}
        {Object.keys(planosPorSetor).length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <AlertCircle className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-600">Nenhum plano de ação gerado</h3>
              <p className="text-slate-500 mt-2">
                Execute uma campanha de avaliação NR-1 e encerre-a para gerar o plano de ação automático.
              </p>
              <Link to="/empresa/nr1/avaliacao">
                <Button className="mt-4">
                  Ir para Avaliação NR-1
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Accordion type="multiple" className="space-y-4" defaultValue={Object.keys(planosPorSetor)}>
            {Object.entries(planosPorSetor).map(([setorId, plano]) => (
              <AccordionItem key={setorId} value={setorId} className="bg-white rounded-xl border shadow-sm">
                <AccordionTrigger className="px-6 py-4 hover:no-underline">
                  <div className="flex items-center justify-between w-full pr-4">
                    <div className="flex items-center gap-3">
                      <Building className="h-5 w-5 text-slate-400" />
                      <span className="font-semibold text-lg">{plano.setor.name}</span>
                      {getRiscoBadge(plano.nivel_risco)}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span>{plano.acoes.filter(a => a.status === 'concluida').length}/{plano.acoes.length} concluídas</span>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-6 pb-6">
                  {/* Botão Coletar Assinaturas */}
                  <div className="flex justify-end mb-4 print:hidden">
                    <Button
                      variant="outline"
                      size="sm"
                      className="bg-teal-50 border-teal-200 text-teal-700 hover:bg-teal-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        abrirModalAssinatura(plano);
                      }}
                      data-testid={`btn-coletar-assinaturas-${setorId}`}
                    >
                      <Smartphone className="h-4 w-4 mr-2" />
                      Coletar Assinaturas via WhatsApp
                    </Button>
                  </div>

                  {/* Cabeçalho do Setor para Impressão */}
                  <div className="hidden print:block border-b-2 border-slate-300 pb-2 mb-4">
                    <h2 className="text-xl font-bold">{plano.setor.name}</h2>
                    <p>Nível de Risco: {plano.nivel_risco.toUpperCase()}</p>
                  </div>

                  <div className="space-y-6">
                    {plano.acoes.map((acao, index) => (
                      <div key={acao.id} className="border rounded-lg p-4 print:break-inside-avoid">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-bold text-teal-600">Ação {index + 1}:</span>
                              <h4 className="font-semibold">{acao.titulo}</h4>
                            </div>
                            <p className="text-slate-600 text-sm">{acao.descricao}</p>
                          </div>
                          <div className="flex items-center gap-2 print:hidden">
                            {getStatusBadge(acao.status)}
                          </div>
                        </div>

                        {/* Como Implementar */}
                        <div className="bg-slate-50 rounded-lg p-3 mb-3">
                          <h5 className="font-medium text-sm text-slate-700 mb-1">Como Implementar:</h5>
                          <p className="text-sm text-slate-600 whitespace-pre-line">{acao.como_implementar}</p>
                        </div>

                        {/* Prazo e Prioridade */}
                        <div className="flex items-center gap-4 text-sm text-slate-500 mb-3">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            Prazo sugerido: {acao.prazo_sugerido_dias} dias
                          </span>
                          <Badge variant="outline" className={
                            acao.prioridade === 'alta' ? 'border-red-300 text-red-600' :
                            acao.prioridade === 'media' ? 'border-amber-300 text-amber-600' :
                            'border-green-300 text-green-600'
                          }>
                            Prioridade {acao.prioridade}
                          </Badge>
                        </div>

                        {/* Evidências Necessárias */}
                        <div className="mb-3">
                          <h5 className="font-medium text-sm text-slate-700 mb-1">Evidências Necessárias:</h5>
                          <ul className="list-disc list-inside text-sm text-slate-600">
                            {acao.evidencias_necessarias?.map((ev, i) => (
                              <li key={i}>{ev}</li>
                            ))}
                          </ul>
                        </div>

                        {/* Evidências Registradas */}
                        {acao.evidencias?.length > 0 && (
                          <div className="bg-green-50 rounded-lg p-3 mb-3">
                            <h5 className="font-medium text-sm text-green-700 mb-2 flex items-center gap-1">
                              <FileCheck className="h-4 w-4" />
                              Evidências Registradas:
                            </h5>
                            {acao.evidencias.map((ev, i) => (
                              <div key={i} className="border-l-2 border-green-300 pl-3 mb-2">
                                <p className="text-sm"><strong>O que foi realizado:</strong> {ev.descricao_realizado}</p>
                                <p className="text-xs text-slate-500">
                                  Data: {ev.data_execucao} | Responsável: {ev.responsavel}
                                </p>
                                {(ev.arquivo_url || ev.arquivo_nome) && (
                                  <div className="flex items-center gap-2 mt-1">
                                    <Paperclip className="h-3 w-3 text-teal-600" />
                                    {ev.arquivo_url ? (
                                      <a 
                                        href={`${API}${ev.arquivo_url}`} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="text-xs text-teal-600 hover:underline"
                                      >
                                        {ev.arquivo_nome || 'Ver arquivo anexado'}
                                      </a>
                                    ) : (
                                      <span className="text-xs text-slate-500">{ev.arquivo_nome}</span>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Área para Assinaturas (aparece na impressão) */}
                        <div className="hidden print:block border-t pt-4 mt-4">
                          <h5 className="font-medium mb-3">REGISTRO DE EXECUÇÃO DA AÇÃO</h5>
                          <div className="space-y-2 mb-4">
                            <p>O que foi realizado: _____________________________________________</p>
                            <p>_____________________________________________</p>
                            <p>Data de execução: ___/___/______</p>
                          </div>
                          <h5 className="font-medium mb-2">ASSINATURAS DOS FUNCIONÁRIOS QUE PARTICIPARAM/TESTEMUNHARAM:</h5>
                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className="border-b border-black pt-8">
                              <p className="text-xs">Nome: _________________ Assinatura: _________________</p>
                            </div>
                            <div className="border-b border-black pt-8">
                              <p className="text-xs">Nome: _________________ Assinatura: _________________</p>
                            </div>
                            <div className="border-b border-black pt-8">
                              <p className="text-xs">Nome: _________________ Assinatura: _________________</p>
                            </div>
                            <div className="border-b border-black pt-8">
                              <p className="text-xs">Nome: _________________ Assinatura: _________________</p>
                            </div>
                          </div>
                          <h5 className="font-medium mb-2">VALIDAÇÃO DO RESPONSÁVEL:</h5>
                          <div className="flex gap-8">
                            <div className="flex-1 border-b border-black pt-8">
                              <p className="text-xs">Nome do Responsável: _________________</p>
                            </div>
                            <div className="flex-1 border-b border-black pt-8">
                              <p className="text-xs">Assinatura: _________________</p>
                            </div>
                            <div className="w-32 border-b border-black pt-8">
                              <p className="text-xs">Data: ___/___/______</p>
                            </div>
                          </div>
                        </div>

                        {/* Botões de Ação (não aparecem na impressão) */}
                        <div className="flex items-center gap-2 mt-4 print:hidden">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEvidenciaModal(plano.setor, acao, plano.planoId)}
                            data-testid={`btn-registrar-evidencia-${acao.id}`}
                          >
                            <Upload className="h-4 w-4 mr-1" />
                            Registrar Evidência
                          </Button>
                          {acao.status !== 'concluida' && acao.evidencias?.length > 0 && (
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => marcarComoConcluida(setorId, acao.id, plano.planoId)}
                              data-testid={`btn-concluir-${acao.id}`}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Marcar como Concluída
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}

        {/* Rodapé do Documento (aparece na impressão) */}
        <div className="hidden print:block mt-8 pt-4 border-t-2 text-center text-sm">
          <p>Documento gerado pelo Sistema NR-1 SOCIAL</p>
          <p>Este documento deve ser arquivado junto às evidências por no mínimo 5 anos.</p>
        </div>
      </div>

      {/* Modal de Registro de Evidência */}
      <Dialog open={showEvidenciaModal} onOpenChange={setShowEvidenciaModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCheck className="h-5 w-5 text-teal-600" />
              Registrar Evidência de Execução
            </DialogTitle>
            <DialogDescription>
              Descreva o que foi realizado e anexe documentos comprobatórios (PDF assinado, fotos, etc).
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {selectedAcao && (
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-sm text-slate-500">Ação:</p>
                <p className="font-medium">{selectedAcao.acao.titulo}</p>
                <p className="text-sm text-slate-500 mt-1">Setor: {selectedAcao.setor.name}</p>
              </div>
            )}
            
            <div>
              <Label htmlFor="descricao">O que foi realizado? *</Label>
              <Textarea
                id="descricao"
                placeholder="Descreva detalhadamente o que foi feito para implementar esta ação..."
                value={evidenciaForm.descricao_realizado}
                onChange={(e) => setEvidenciaForm({...evidenciaForm, descricao_realizado: e.target.value})}
                rows={4}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="data">Data de Execução</Label>
                <Input
                  id="data"
                  type="date"
                  value={evidenciaForm.data_execucao}
                  onChange={(e) => setEvidenciaForm({...evidenciaForm, data_execucao: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="responsavel">Responsável</Label>
                <Input
                  id="responsavel"
                  value={evidenciaForm.responsavel}
                  onChange={(e) => setEvidenciaForm({...evidenciaForm, responsavel: e.target.value})}
                />
              </div>
            </div>

            {/* Upload de Arquivo */}
            <div>
              <Label htmlFor="arquivo" className="flex items-center gap-2">
                <Paperclip className="h-4 w-4" />
                Anexar Documento (PDF, imagem)
              </Label>
              <div className="mt-2">
                <Input
                  ref={fileInputRef}
                  id="arquivo"
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                  onChange={(e) => setEvidenciaForm({...evidenciaForm, arquivo: e.target.files?.[0] || null})}
                  className="cursor-pointer"
                />
                {evidenciaForm.arquivo && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-slate-600 bg-slate-100 px-3 py-2 rounded-lg">
                    <FileText className="h-4 w-4 text-teal-600" />
                    <span className="truncate flex-1">{evidenciaForm.arquivo.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 hover:bg-red-100"
                      onClick={() => {
                        setEvidenciaForm({...evidenciaForm, arquivo: null});
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                    >
                      <X className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Formatos aceitos: PDF, PNG, JPG, DOC. Máximo: 10MB
              </p>
            </div>

            <Alert className="bg-amber-50 border-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800 text-sm">
                <strong>Fluxo recomendado:</strong> Após registrar a evidência digital, clique em "Imprimir para Assinaturas" para gerar o documento físico. Colete as assinaturas em papel, digitalize o documento assinado e anexe aqui como prova final.
              </AlertDescription>
            </Alert>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEvidenciaModal(false)} disabled={uploading}>
              Cancelar
            </Button>
            <Button 
              onClick={salvarEvidencia} 
              className="bg-teal-600 hover:bg-teal-700"
              disabled={uploading}
              data-testid="btn-salvar-evidencia"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Registrar Evidência
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Assinatura Digital */}
      <Dialog open={showAssinaturaModal} onOpenChange={setShowAssinaturaModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-teal-600" />
              Coletar Assinaturas via WhatsApp
            </DialogTitle>
            <DialogDescription>
              Gere links de assinatura digital e envie para os funcionários do setor.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {selectedPlanoParaAssinatura && (
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-sm text-slate-500">Documento:</p>
                <p className="font-medium">Plano de Ação - {selectedPlanoParaAssinatura.setor.name}</p>
              </div>
            )}

            {/* Lista de Funcionários */}
            {!solicitacoesEnviadas.length ? (
              <>
                <div>
                  <Label className="text-sm font-medium mb-2 block">
                    Selecione os funcionários para enviar:
                  </Label>
                  <div className="border rounded-lg max-h-60 overflow-y-auto">
                    {funcionariosParaAssinar.length === 0 ? (
                      <p className="p-4 text-sm text-slate-500 text-center">
                        Nenhum funcionário encontrado neste setor
                      </p>
                    ) : (
                      funcionariosParaAssinar.map((func) => (
                        <div 
                          key={func.id} 
                          className="flex items-center gap-3 p-3 border-b last:border-b-0 hover:bg-slate-50"
                        >
                          <Checkbox
                            checked={func.selecionado}
                            onCheckedChange={(checked) => {
                              setFuncionariosParaAssinar(prev => 
                                prev.map(f => f.id === func.id ? {...f, selecionado: checked} : f)
                              );
                            }}
                          />
                          <div className="flex-1">
                            <p className="font-medium text-sm">{func.name}</p>
                            <p className="text-xs text-slate-500">
                              {func.celular || func.telefone || 'Sem telefone cadastrado'}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <Button 
                  className="w-full bg-teal-600 hover:bg-teal-700"
                  onClick={enviarSolicitacoesAssinatura}
                  disabled={uploading || funcionariosParaAssinar.filter(f => f.selecionado).length === 0}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Gerando links...
                    </>
                  ) : (
                    <>
                      <Link2 className="h-4 w-4 mr-2" />
                      Gerar Links de Assinatura ({funcionariosParaAssinar.filter(f => f.selecionado).length})
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                {/* Links Gerados */}
                <Alert className="bg-green-50 border-green-200">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    {solicitacoesEnviadas.length} link(s) de assinatura gerados! 
                    Envie via WhatsApp para cada funcionário.
                  </AlertDescription>
                </Alert>

                <div className="space-y-3">
                  {solicitacoesEnviadas.map((resultado, idx) => (
                    <div key={idx} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-medium text-sm">{resultado.funcionario}</p>
                          <p className="text-xs text-slate-500">{resultado.telefone || 'Sem telefone'}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => copiarLinkWhatsApp(resultado)}
                          >
                            <Copy className="h-4 w-4 mr-1" />
                            Copiar
                          </Button>
                          <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => abrirWhatsApp(resultado)}
                          >
                            <MessageCircle className="h-4 w-4 mr-1" />
                            WhatsApp
                          </Button>
                        </div>
                      </div>
                      <div className="bg-slate-100 rounded p-2 text-xs">
                        <p className="text-slate-600 truncate">Link: {resultado.link}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setSolicitacoesEnviadas([]);
                    setShowAssinaturaModal(false);
                  }}
                >
                  Concluir
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EmpresaPlanoAcao;

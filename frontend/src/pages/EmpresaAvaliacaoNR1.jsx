import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import axios from 'axios';
import { toast } from 'sonner';
import { 
  ArrowLeft, Plus, LinkIcon, Copy, Brain, Users, BarChart3, 
  ChevronRight, Clipboard, CheckCircle, Clock, TrendingUp, AlertTriangle,
  Play, Pause, Settings, Calendar, Building, Sun, ExternalLink, QrCode,
  FileText, Shield, PenTool, Phone, MessageSquare, Check, Eye, EyeOff,
  Send, Lock, ChevronDown, ChevronUp, HelpCircle, Target, FolderOpen,
  Download, Printer, Share2, Trash2, FileSignature
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { NR1Logo } from '@/components/NR1Logo';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function EmpresaAvaliacaoNR1() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [empresa, setEmpresa] = useState(null);
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState([]);
  const [structure, setStructure] = useState({ departments: [], shifts: [] });
  
  // Modal de nova campanha
  const [showNewModal, setShowNewModal] = useState(false);
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    start_date: '',
    end_date: '',
    target_sectors: [],
    target_shifts: [],
    is_anonymous: true,
    campaign_type: 'nr1_psicossocial'
  });
  
  // Modal de links
  const [showLinksModal, setShowLinksModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  
  // Stats agregados
  const [stats, setStats] = useState({
    totalAvaliacoes: 0,
    emAndamento: 0,
    concluidas: 0,
    riscoBaixo: 0,
    riscoModerado: 0,
    riscoAlto: 0
  });
  
  // Bloco Enviar Convite
  const [colaboradores, setColaboradores] = useState([]);
  const [selectedColaboradores, setSelectedColaboradores] = useState([]);
  const [campanhaParaEnvio, setCampanhaParaEnvio] = useState(null);
  const [loadingColaboradores, setLoadingColaboradores] = useState(false);
  
  // Bloco Questionário Preview
  const [questionarioExpandido, setQuestionarioExpandido] = useState(false);
  
  // Bloco Campanhas - expandir/recolher
  const [campanhasExpandidas, setCampanhasExpandidas] = useState(false);
  
  // Bloco Setores de Risco
  const [setoresRisco, setSetoresRisco] = useState([]);
  const [setoresInsuficientes, setSetoresInsuficientes] = useState([]);
  const [loadingSetores, setLoadingSetores] = useState(false);
  
  // Submenu scroll spy
  const [activeSection, setActiveSection] = useState('questionario');
  const [showSubmenu, setShowSubmenu] = useState(false);
  const questionarioRef = useRef(null);
  const campanhasRef = useRef(null);
  const setoresRef = useRef(null);
  const relatorioRef = useRef(null);
  
  // Estado do Relatório
  const [relatorioGerado, setRelatorioGerado] = useState(null);
  const [loadingRelatorio, setLoadingRelatorio] = useState(false);
  
  // Modal de Assinatura
  const [showAssinaturaModal, setShowAssinaturaModal] = useState(false);
  const [signatarios, setSignatarios] = useState([
    { cargo: 'RH / Gestão de Pessoas', nome: '', email: '', telefone: '' },
    { cargo: 'SESMT / Segurança', nome: '', email: '', telefone: '' },
    { cargo: 'Direção', nome: '', email: '', telefone: '' }
  ]);
  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [enviandoAssinatura, setEnviandoAssinatura] = useState(false);
  
  // Estado para campanha selecionada na demo
  const [campanhaDemo, setCampanhaDemo] = useState('campanha-1');
  
  // 3 Campanhas de Demonstração com dados completos e diferentes
  const campanhasDemo = {
    'campanha-1': {
      id: 'campanha-1',
      nome: 'Avaliação Q1 2026 - Matriz',
      status: 'encerrada',
      data: '15/01/2026',
      respostas: 103,
      setores: [
        { id: 'prod-1', nome: 'Produção', baixo: 5, medio: 15, alto: 20, totalRespostas: 40, totalColaboradores: 45, nivelRisco: 'alto' },
        { id: 'log-1', nome: 'Logística', baixo: 8, medio: 18, alto: 12, totalRespostas: 38, totalColaboradores: 42, nivelRisco: 'medio' },
        { id: 'adm-1', nome: 'Administrativo', baixo: 12, medio: 10, alto: 3, totalRespostas: 25, totalColaboradores: 28, nivelRisco: 'baixo' },
      ],
      insuficientes: [
        { id: 'ti-1', nome: 'TI', totalRespostas: 3 },
        { id: 'mkt-1', nome: 'Marketing', totalRespostas: 2 },
      ],
      acoes: {
        alto: [
          { id: 'acao_001', titulo: 'Revisão da Distribuição de Tarefas', prioridade: 'alta', prazo_sugerido_dias: 30 },
          { id: 'acao_004', titulo: 'Treinamento sobre Assédio Moral', prioridade: 'alta', prazo_sugerido_dias: 30 },
        ],
        medio: [
          { id: 'acao_003', titulo: 'Implementação de Pausas Programadas', prioridade: 'alta', prazo_sugerido_dias: 15 },
          { id: 'acao_006', titulo: 'Reuniões de Feedback Individual', prioridade: 'media', prazo_sugerido_dias: 15 },
        ]
      },
      evidencias: {
        alto: [
          { codigo: 'EV-001', nome: 'Planilha de Redistribuição de Tarefas', como_coletar: 'Documentar antes/depois com assinaturas' },
          { codigo: 'EV-004', nome: 'Lista de Presença e Certificados', como_coletar: 'Coletar assinaturas no treinamento' },
        ],
        medio: [
          { codigo: 'EV-003', nome: 'Registro de Pausas', como_coletar: 'Comunicado oficial + controle assinado' },
          { codigo: 'EV-006', nome: 'Atas de Feedback', como_coletar: 'Registrar reuniões com assinatura' },
        ]
      },
      relatorio: { avaliacoes: 103, setoresAnalisados: 3, acoesPlanejadas: 8 }
    },
    'campanha-2': {
      id: 'campanha-2',
      nome: 'Avaliação Filial Sul - Fev/2026',
      status: 'encerrada',
      data: '28/02/2026',
      respostas: 67,
      setores: [
        { id: 'com-2', nome: 'Comercial', baixo: 4, medio: 20, alto: 8, totalRespostas: 32, totalColaboradores: 35, nivelRisco: 'medio' },
        { id: 'atend-2', nome: 'Atendimento', baixo: 3, medio: 12, alto: 15, totalRespostas: 30, totalColaboradores: 33, nivelRisco: 'alto' },
        { id: 'fin-2', nome: 'Financeiro', baixo: 3, medio: 2, alto: 0, totalRespostas: 5, totalColaboradores: 6, nivelRisco: 'baixo' },
      ],
      insuficientes: [
        { id: 'rh-2', nome: 'RH', totalRespostas: 4 },
      ],
      acoes: {
        alto: [
          { id: 'acao_010', titulo: 'Programa de Gestão do Estresse', prioridade: 'alta', prazo_sugerido_dias: 45 },
          { id: 'acao_011', titulo: 'Revisão de Scripts de Atendimento', prioridade: 'alta', prazo_sugerido_dias: 20 },
        ],
        medio: [
          { id: 'acao_012', titulo: 'Rodízio de Funções', prioridade: 'media', prazo_sugerido_dias: 30 },
          { id: 'acao_013', titulo: 'Capacitação em Comunicação', prioridade: 'media', prazo_sugerido_dias: 25 },
        ]
      },
      evidencias: {
        alto: [
          { codigo: 'EV-010', nome: 'Relatório do Programa de Estresse', como_coletar: 'Acompanhamento mensal com indicadores' },
          { codigo: 'EV-011', nome: 'Scripts Revisados', como_coletar: 'Versões antes/depois aprovadas' },
        ],
        medio: [
          { codigo: 'EV-012', nome: 'Cronograma de Rodízio', como_coletar: 'Planilha com datas e assinaturas' },
          { codigo: 'EV-013', nome: 'Certificados de Capacitação', como_coletar: 'Lista de presença + avaliação' },
        ]
      },
      relatorio: { avaliacoes: 67, setoresAnalisados: 3, acoesPlanejadas: 6 }
    },
    'campanha-3': {
      id: 'campanha-3',
      nome: 'Avaliação Técnica Q4 2025',
      status: 'encerrada',
      data: '10/12/2025',
      respostas: 45,
      setores: [
        { id: 'eng-3', nome: 'Engenharia', baixo: 15, medio: 8, alto: 2, totalRespostas: 25, totalColaboradores: 28, nivelRisco: 'baixo' },
        { id: 'qual-3', nome: 'Qualidade', baixo: 10, medio: 5, alto: 0, totalRespostas: 15, totalColaboradores: 16, nivelRisco: 'baixo' },
        { id: 'manut-3', nome: 'Manutenção', baixo: 2, medio: 2, alto: 1, totalRespostas: 5, totalColaboradores: 8, nivelRisco: 'medio' },
      ],
      insuficientes: [],
      acoes: {
        alto: [],
        medio: [
          { id: 'acao_020', titulo: 'Melhoria na Comunicação de Turnos', prioridade: 'media', prazo_sugerido_dias: 20 },
          { id: 'acao_021', titulo: 'Avaliação de EPIs', prioridade: 'baixa', prazo_sugerido_dias: 30 },
        ]
      },
      evidencias: {
        alto: [],
        medio: [
          { codigo: 'EV-020', nome: 'Atas de Passagem de Turno', como_coletar: 'Registro diário assinado' },
          { codigo: 'EV-021', nome: 'Checklist de EPIs', como_coletar: 'Inspeção mensal documentada' },
        ]
      },
      relatorio: { avaliacoes: 45, setoresAnalisados: 3, acoesPlanejadas: 3 }
    }
  };
  
  // Dados da campanha atualmente selecionada
  const campanhaAtual = campanhasDemo[campanhaDemo];
  
  // Dados de demonstração para setores de risco (baseado na campanha selecionada)
  const dadosDemoSetores = campanhaAtual.setores;
  const dadosDemoInsuficientes = campanhaAtual.insuficientes;
  
  // Dados de demonstração para ações e evidências (baseado na campanha selecionada)
  const acoesDemoAlto = campanhaAtual.acoes.alto;
  const acoesDemoMedio = campanhaAtual.acoes.medio;
  const evidenciasDemoAlto = campanhaAtual.evidencias.alto;
  const evidenciasDemoMedio = campanhaAtual.evidencias.medio;
  
  // As 15 perguntas padrão NR-1 Psicossocial
  const perguntasNR1 = [
    { id: 1, texto: "Minha carga de trabalho está acima do que consigo cumprir no horário normal.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 2, texto: "Sinto pressão constante por metas e prazos.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 3, texto: "Tenho pouca autonomia para decidir como fazer meu trabalho.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 4, texto: "Recebo reconhecimento adequado pelo meu trabalho.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 5, texto: "As relações interpessoais no meu setor são respeitosas.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 6, texto: "Já presenciei ou sofri situações de assédio moral no trabalho.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 7, texto: "Tenho clareza sobre minhas responsabilidades e funções.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 8, texto: "Meu trabalho interfere negativamente na minha vida pessoal.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 9, texto: "Sinto-me seguro em relação à estabilidade do meu emprego.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 10, texto: "As condições físicas do ambiente de trabalho são adequadas.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 11, texto: "Tenho acesso a suporte quando enfrento dificuldades no trabalho.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 12, texto: "Sinto-me esgotado(a) emocionalmente com frequência.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 13, texto: "As mudanças organizacionais são comunicadas de forma clara.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 14, texto: "Consigo manter um equilíbrio saudável entre trabalho e descanso.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] },
    { id: 15, texto: "Me sinto valorizado(a) como profissional nesta empresa.", opcoes: ["Discordo totalmente", "Discordo", "Concordo", "Concordo totalmente"] }
  ];

  const empresaId = user?.empresa_id || user?.tenant_id;

  useEffect(() => {
    if (empresaId) {
      fetchData();
    }
  }, [empresaId]);
  
  // Scroll spy para submenu
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      
      // Mostrar submenu após scrollar 300px
      setShowSubmenu(scrollY > 300);
      
      // Detectar seção ativa
      const sections = [
        { id: 'questionario', ref: questionarioRef },
        { id: 'campanhas', ref: campanhasRef },
        { id: 'setores', ref: setoresRef },
        { id: 'relatorio', ref: relatorioRef },
      ];
      
      for (let i = sections.length - 1; i >= 0; i--) {
        const section = sections[i];
        if (section.ref.current) {
          const rect = section.ref.current.getBoundingClientRect();
          if (rect.top <= 150) {
            setActiveSection(section.id);
            break;
          }
        }
      }
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  // Scroll para seção
  const scrollToSection = (sectionId) => {
    const refs = {
      questionario: questionarioRef,
      campanhas: campanhasRef,
      setores: setoresRef,
      relatorio: relatorioRef,
    };
    
    const ref = refs[sectionId];
    if (ref?.current) {
      const yOffset = -80; // Offset para o submenu fixo
      const y = ref.current.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const fetchData = async () => {
    try {
      const [empresaRes, campaignsRes, structureRes, colaboradoresRes] = await Promise.all([
        axios.get(`${API}/empresas/${empresaId}`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: null })),
        axios.get(`${API}/nr1/company/${empresaId}/campaigns`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
        axios.get(`${API}/nr1/company/${empresaId}/structure`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: { departments: [], shifts: [] } })),
        axios.get(`${API}/empresa/${empresaId}/colaboradores`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] }))
      ]);

      setEmpresa(empresaRes.data);
      setCampaigns(campaignsRes.data || []);
      setStructure(structureRes.data || { departments: [], shifts: [] });
      setColaboradores(colaboradoresRes.data || []);
      
      // Selecionar primeira campanha ativa para envio
      const activeCampaigns = campaignsRes.data?.filter(c => c.status === 'ativa' || c.status === 'open') || [];
      if (activeCampaigns.length > 0 && !campanhaParaEnvio) {
        setCampanhaParaEnvio(activeCampaigns[0]);
      }
      
      // Calcular stats das campanhas
      const completedCampaigns = campaignsRes.data?.filter(c => c.status === 'encerrada' || c.status === 'closed') || [];
      const totalResponses = campaignsRes.data?.reduce((sum, c) => sum + (c.responses_count || c.response_count || 0), 0) || 0;
      
      setStats({
        totalAvaliacoes: totalResponses,
        emAndamento: activeCampaigns.length,
        concluidas: completedCampaigns.length,
        riscoBaixo: 0,
        riscoModerado: 0,
        riscoAlto: 0
      });
      
      // Buscar dados de risco por setor (campanhas encerradas com respostas)
      const campanhasComRespostas = campaignsRes.data?.filter(c => 
        (c.status === 'encerrada' || c.status === 'closed') && 
        (c.responses_count || c.response_count || 0) > 0
      ) || [];
      
      if (campanhasComRespostas.length > 0) {
        fetchSetoresRisco(campanhasComRespostas, structureRes.data?.departments || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };
  
  // Buscar dados de risco agregados por setor
  const fetchSetoresRisco = async (campanhasEncerradas, departments) => {
    setLoadingSetores(true);
    try {
      // Buscar resultados de cada campanha encerrada
      const resultadosPromises = campanhasEncerradas.slice(0, 5).map(c => 
        axios.get(`${API}/nr1/campaigns/${c.id}/results`, { 
          headers: { Authorization: `Bearer ${token}` } 
        }).catch(() => ({ data: null }))
      );
      
      const resultados = await Promise.all(resultadosPromises);
      
      // Agregar dados por setor
      const setorData = {};
      
      resultados.forEach(res => {
        if (res.data?.by_department) {
          Object.entries(res.data.by_department).forEach(([deptId, data]) => {
            if (!setorData[deptId]) {
              setorData[deptId] = {
                id: deptId,
                baixo: 0,
                medio: 0,
                alto: 0,
                totalRespostas: 0
              };
            }
            // Acumular contagem por classificação
            setorData[deptId].totalRespostas += data.count || 0;
            const classif = data.classification || 'medio';
            if (classif === 'baixo') setorData[deptId].baixo += data.count || 0;
            else if (classif === 'medio') setorData[deptId].medio += data.count || 0;
            else if (classif === 'alto') setorData[deptId].alto += data.count || 0;
          });
        }
      });
      
      // Mapear nomes dos setores e calcular colaboradores
      const setoresProcessados = Object.values(setorData).map(setor => {
        const dept = departments.find(d => d.id === setor.id);
        return {
          ...setor,
          nome: dept?.name || setor.id,
          totalColaboradores: dept?.employee_count || 0,
          // Calcular nível de risco predominante
          nivelRisco: setor.alto > setor.medio && setor.alto > setor.baixo ? 'alto' :
                      setor.medio > setor.baixo ? 'medio' : 'baixo'
        };
      });
      
      // Separar setores com ≥5 respostas e <5 respostas
      const setoresSuficientes = setoresProcessados
        .filter(s => s.totalRespostas >= 5)
        .sort((a, b) => {
          // Ordenar: alto → médio → baixo
          const ordem = { alto: 0, medio: 1, baixo: 2 };
          if (ordem[a.nivelRisco] !== ordem[b.nivelRisco]) {
            return ordem[a.nivelRisco] - ordem[b.nivelRisco];
          }
          // Mesmo nível: ordenar por quantidade de alto risco
          return b.alto - a.alto;
        });
      
      const setoresInsuf = setoresProcessados.filter(s => s.totalRespostas < 5 && s.totalRespostas > 0);
      
      setSetoresRisco(setoresSuficientes);
      setSetoresInsuficientes(setoresInsuf);
    } catch (error) {
      console.error('Error fetching setores risco:', error);
    } finally {
      setLoadingSetores(false);
    }
  };

  const handleCreateCampaign = async () => {
    if (!newCampaign.name.trim()) {
      toast.error('Digite o nome da campanha');
      return;
    }
    
    try {
      const response = await axios.post(
        `${API}/nr1/company/${empresaId}/campaigns`,
        newCampaign,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('Campanha criada com sucesso!');
      setShowNewModal(false);
      setNewCampaign({
        name: '',
        start_date: '',
        end_date: '',
        target_sectors: [],
        target_shifts: [],
        is_anonymous: true,
        campaign_type: 'nr1_psicossocial'
      });
      fetchData();
    } catch (error) {
      console.error('Error creating campaign:', error);
      toast.error(error.response?.data?.detail || 'Erro ao criar campanha');
    }
  };

  const handleUpdateStatus = async (campaignId, newStatus) => {
    try {
      await axios.put(
        `${API}/nr1/campaigns/${campaignId}/status?status=${newStatus}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const statusMessages = {
        'ativa': 'Campanha ativada!',
        'open': 'Campanha aberta!',
        'encerrada': 'Campanha encerrada!',
        'closed': 'Campanha fechada!'
      };
      toast.success(statusMessages[newStatus] || 'Status atualizado!');
      fetchData();
    } catch (error) {
      toast.error('Erro ao atualizar status');
    }
  };

  const handleDeleteCampaign = async (campaignId, campaignName) => {
    if (!window.confirm(`Tem certeza que deseja excluir a campanha "${campaignName}"?\n\nEsta ação é irreversível e também excluirá todas as respostas associadas.`)) {
      return;
    }
    
    try {
      const response = await axios.delete(
        `${API}/nr1/campaigns/${campaignId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success(`Campanha excluída! ${response.data.responses_deleted || 0} respostas removidas.`);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao excluir campanha');
    }
  };

  const openLinksModal = (campaign) => {
    setSelectedCampaign(campaign);
    setShowLinksModal(true);
  };

  // ============================================================
  // FUNÇÕES DO RELATÓRIO REAL
  // ============================================================
  
  const handleGerarRelatorio = async (campaignId) => {
    if (!campaignId) {
      toast.error('Selecione uma campanha para gerar o relatório');
      return;
    }
    
    setLoadingRelatorio(true);
    try {
      const response = await axios.post(
        `${API}/nr1/relatorios/gerar`,
        { 
          campaign_id: campaignId,
          incluir_setores: true,
          incluir_acoes: true,
          incluir_evidencias: true
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setRelatorioGerado(response.data.documento);
      toast.success('Relatório gerado com sucesso! Documento salvo.');
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      toast.error(error.response?.data?.detail || 'Erro ao gerar relatório');
    } finally {
      setLoadingRelatorio(false);
    }
  };
  
  const handleDownloadPDF = async (documentoId) => {
    if (!documentoId) {
      toast.error('Gere o relatório primeiro');
      return;
    }
    
    try {
      // Abre o PDF em nova aba (download direto)
      window.open(`${API}/nr1/relatorios/${documentoId}/pdf`, '_blank');
      toast.success('PDF gerado! Verifique a nova aba ou downloads.');
    } catch (error) {
      toast.error('Erro ao baixar PDF');
    }
  };
  
  const handleAtualizarStatusRelatorio = async (documentoId, novoStatus) => {
    try {
      await axios.put(
        `${API}/nr1/relatorios/${documentoId}/status?status=${novoStatus}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setRelatorioGerado(prev => prev ? { ...prev, status: novoStatus } : null);
      toast.success(`Status atualizado para: ${novoStatus}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao atualizar status');
    }
  };
  
  const handleArquivarRelatorio = async (documentoId) => {
    if (!window.confirm('Tem certeza que deseja arquivar este relatório?\n\nApós arquivado, o documento se torna IMUTÁVEL e não pode ser editado.')) {
      return;
    }
    
    try {
      await axios.post(
        `${API}/nr1/relatorios/${documentoId}/arquivar`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setRelatorioGerado(prev => prev ? { ...prev, status: 'arquivado', imutavel: true } : null);
      toast.success('Relatório arquivado com sucesso! Documento agora é imutável.');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao arquivar relatório');
    }
  };

  // Função para enviar relatório para assinatura
  const handleEnviarParaAssinatura = async () => {
    if (!relatorioGerado?.id) {
      toast.error('Gere o relatório primeiro');
      return;
    }
    
    // Validar que pelo menos um signatário tem nome e email
    const signatariosValidos = signatarios.filter(s => s.nome && (s.email || s.telefone));
    if (signatariosValidos.length === 0) {
      toast.error('Preencha os dados de pelo menos um signatário');
      return;
    }
    
    if (!aceitouTermos) {
      toast.error('Você precisa aceitar os termos para continuar');
      return;
    }
    
    setEnviandoAssinatura(true);
    try {
      const response = await axios.post(
        `${API}/nr1/relatorios/${relatorioGerado.id}/enviar-assinatura`,
        signatariosValidos,
        { 
          headers: { Authorization: `Bearer ${token}` },
          params: { enviar_email: true }
        }
      );
      
      setRelatorioGerado(prev => prev ? { ...prev, status: 'enviado' } : null);
      setShowAssinaturaModal(false);
      toast.success(`Enviado para ${response.data.solicitacoes?.length || 0} signatário(s)!`);
      
      // Mostrar links de assinatura (para teste)
      if (response.data.solicitacoes?.length > 0) {
        console.log('Links de assinatura:', response.data.solicitacoes);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao enviar para assinatura');
    } finally {
      setEnviandoAssinatura(false);
    }
  };
  
  // Atualizar signatário
  const updateSignatario = (index, field, value) => {
    setSignatarios(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const copyLink = (link) => {
    navigator.clipboard.writeText(link);
    toast.success('Link copiado!');
  };

  const getPublicSurveyUrl = () => {
    if (!selectedCampaign?.token) return '';
    return `${window.location.origin}/responder/${selectedCampaign.token}`;
  };
  
  // Funções do bloco Enviar Convite
  const getLinkCampanhaAtiva = () => {
    if (!campanhaParaEnvio?.token) return '';
    return `${window.location.origin}/responder/${campanhaParaEnvio.token}`;
  };
  
  const toggleColaborador = (colabId) => {
    setSelectedColaboradores(prev => 
      prev.includes(colabId) 
        ? prev.filter(id => id !== colabId)
        : [...prev, colabId]
    );
  };
  
  const toggleAllColaboradores = () => {
    if (selectedColaboradores.length === colaboradores.length) {
      setSelectedColaboradores([]);
    } else {
      setSelectedColaboradores(colaboradores.map(c => c.id));
    }
  };
  
  const getMensagemConvite = (nome) => {
    const link = getLinkCampanhaAtiva();
    return `Olá${nome ? `, ${nome}` : ''}! A empresa iniciou a Campanha NR-1 de Avaliação Psicossocial. Sua resposta é 100% anônima e ajuda a melhorar o ambiente de trabalho. Responda em: ${link}`;
  };
  
  const copiarMensagemSelecionados = () => {
    const selecionados = colaboradores.filter(c => selectedColaboradores.includes(c.id));
    if (selecionados.length === 0) {
      toast.error('Selecione ao menos um colaborador');
      return;
    }
    
    // Se apenas 1, copia personalizada
    if (selecionados.length === 1) {
      const msg = getMensagemConvite(selecionados[0].nome?.split(' ')[0]);
      navigator.clipboard.writeText(msg);
      toast.success('Mensagem copiada!');
      return;
    }
    
    // Se múltiplos, copia genérica
    const msg = getMensagemConvite('');
    navigator.clipboard.writeText(msg);
    toast.success(`Mensagem genérica copiada para ${selecionados.length} colaboradores!`);
  };
  
  const copiarLinkCampanha = () => {
    const link = getLinkCampanhaAtiva();
    if (!link) {
      toast.error('Nenhuma campanha ativa selecionada');
      return;
    }
    navigator.clipboard.writeText(link);
    toast.success('Link da campanha copiado!');
  };

  const toggleSector = (sectorId) => {
    const current = newCampaign.target_sectors || [];
    if (current.includes(sectorId)) {
      setNewCampaign({ ...newCampaign, target_sectors: current.filter(id => id !== sectorId) });
    } else {
      setNewCampaign({ ...newCampaign, target_sectors: [...current, sectorId] });
    }
  };

  const toggleShift = (shiftId) => {
    const current = newCampaign.target_shifts || [];
    if (current.includes(shiftId)) {
      setNewCampaign({ ...newCampaign, target_shifts: current.filter(id => id !== shiftId) });
    } else {
      setNewCampaign({ ...newCampaign, target_shifts: [...current, shiftId] });
    }
  };

  const selectAllSectors = () => {
    const allIds = structure.departments.map(d => d.id);
    setNewCampaign({ ...newCampaign, target_sectors: allIds });
  };

  const selectAllShifts = () => {
    const allIds = structure.shifts.map(s => s.id);
    setNewCampaign({ ...newCampaign, target_shifts: allIds });
  };

  const statusConfig = {
    rascunho: { label: 'Rascunho', color: 'bg-slate-500/20 text-slate-300', icon: Clock },
    draft: { label: 'Rascunho', color: 'bg-slate-500/20 text-slate-300', icon: Clock },
    ativa: { label: 'Ativa', color: 'bg-green-500/20 text-green-400', icon: Play },
    open: { label: 'Aberta', color: 'bg-green-500/20 text-green-400', icon: Play },
    encerrada: { label: 'Encerrada', color: 'bg-blue-500/20 text-blue-400', icon: CheckCircle },
    closed: { label: 'Fechada', color: 'bg-blue-500/20 text-blue-400', icon: CheckCircle },
    cancelada: { label: 'Cancelada', color: 'bg-red-500/20 text-red-400', icon: AlertTriangle }
  };

  // Verificar se a estrutura está configurada
  const isConfigured = structure.departments?.length > 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white" data-testid="empresa-avaliacao-nr1">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <Link to="/dashboard/empresa" className="text-slate-400 hover:text-white">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-white">Avaliação NR-1 Psicossocial</h1>
              <p className="text-slate-400 text-sm">Crie e gerencie campanhas de avaliação</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/dashboard/empresa/documentos-transito">
              <Button variant="outline" className="border-teal-500 text-teal-400 hover:bg-teal-500/10" data-testid="btn-documentos-transito">
                <FileSignature className="h-4 w-4 mr-2" />
                Documentos em Trânsito
              </Button>
            </Link>
            <NR1Logo size="sm" />
          </div>
        </div>
      </header>

      {/* Submenu Interno Fixo (Scroll Spy) */}
      <div className={`sticky top-0 z-40 bg-slate-800/95 backdrop-blur-sm border-b border-slate-700 transition-all duration-300 ${
        showSubmenu ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-full pointer-events-none'
      }`}>
        <div className="max-w-7xl mx-auto px-6">
          <nav className="flex items-center gap-1 py-2 overflow-x-auto">
            {[
              { id: 'questionario', label: 'Questionário', icon: HelpCircle },
              { id: 'campanhas', label: 'Campanhas', icon: BarChart3 },
              { id: 'setores', label: 'Setores de Risco', icon: AlertTriangle },
              { id: 'relatorio', label: 'Relatório', icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                    isActive 
                      ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                  }`}
                  data-testid={`submenu-${item.id}`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Alerta de Configuração */}
        {!isConfigured && (
          <Card className="bg-amber-500/10 border-amber-500/30">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <AlertTriangle className="h-6 w-6 text-amber-400 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-semibold text-amber-400">Configuração Necessária</h4>
                  <p className="text-slate-300 text-sm mt-1">
                    Configure os setores da empresa antes de criar campanhas de avaliação.
                  </p>
                  <Link to="/empresa/configuracoes">
                    <Button className="mt-3 bg-amber-500 hover:bg-amber-600 text-slate-900">
                      <Settings className="h-4 w-4 mr-2" />
                      Configurar Setores
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ==================== BLOCO ENVIAR CONVITE ==================== */}
        {isConfigured && campaigns.some(c => c.status === 'ativa' || c.status === 'open') && (
          <Card className="bg-slate-800 border-slate-700" data-testid="bloco-enviar-convite">
            <CardHeader className="border-b border-slate-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-teal-500/20 p-2 rounded-lg">
                    <Send className="h-5 w-5 text-teal-400" />
                  </div>
                  <div>
                    <CardTitle className="text-white">Enviar Convite aos Colaboradores</CardTitle>
                    <CardDescription className="text-slate-400">
                      Selecione colaboradores e copie a mensagem com o link da campanha
                    </CardDescription>
                  </div>
                </div>
                {/* Seletor de campanha */}
                <select
                  value={campanhaParaEnvio?.id || ''}
                  onChange={(e) => {
                    const camp = campaigns.find(c => c.id === e.target.value);
                    setCampanhaParaEnvio(camp);
                  }}
                  className="bg-slate-700 border-slate-600 text-white rounded-md px-3 py-2 text-sm"
                  data-testid="select-campanha-envio"
                >
                  {campaigns
                    .filter(c => c.status === 'ativa' || c.status === 'open')
                    .map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))
                  }
                </select>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {/* Card Anonimato Total */}
              <div className="bg-gradient-to-r from-purple-500/10 to-teal-500/10 border border-purple-500/30 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <div className="bg-purple-500/20 p-2 rounded-lg">
                    <Lock className="h-5 w-5 text-purple-400" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-purple-300 flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      Anonimato Total
                    </h4>
                    <p className="text-slate-300 text-sm mt-1">
                      As respostas <strong>não identificam</strong> a pessoa individualmente. 
                      Setores com <strong>menos de 5 respostas</strong> ficam como "insuficientes" e não entram no relatório de risco.
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Link e botões de cópia */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 flex items-center gap-2 bg-slate-700/50 rounded-lg px-4 py-3">
                  <LinkIcon className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span className="text-sm text-slate-300 truncate" data-testid="link-campanha">
                    {getLinkCampanhaAtiva() || 'Nenhuma campanha ativa'}
                  </span>
                </div>
                <Button 
                  onClick={copiarLinkCampanha}
                  variant="outline"
                  className="border-teal-500 text-teal-400 hover:bg-teal-500/10"
                  data-testid="btn-copiar-link"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar Link
                </Button>
              </div>
              
              {/* Lista de colaboradores */}
              <div className="border border-slate-700 rounded-lg overflow-hidden">
                <div className="bg-slate-700/50 px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={selectedColaboradores.length === colaboradores.length && colaboradores.length > 0}
                      onCheckedChange={toggleAllColaboradores}
                      data-testid="checkbox-selecionar-todos"
                    />
                    <span className="text-sm text-slate-300">
                      {selectedColaboradores.length > 0 
                        ? `${selectedColaboradores.length} selecionado(s)`
                        : 'Selecionar todos'
                      }
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">{colaboradores.length} colaboradores</span>
                </div>
                
                <div className="max-h-64 overflow-y-auto">
                  {colaboradores.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                      <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>Nenhum colaborador cadastrado</p>
                    </div>
                  ) : (
                    colaboradores.map(colab => (
                      <div 
                        key={colab.id}
                        className="flex items-center gap-3 px-4 py-3 border-t border-slate-700/50 hover:bg-slate-700/30 transition-colors"
                        data-testid={`colaborador-${colab.id}`}
                      >
                        <Checkbox
                          checked={selectedColaboradores.includes(colab.id)}
                          onCheckedChange={() => toggleColaborador(colab.id)}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {colab.nome || colab.name || 'Sem nome'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-slate-400 text-sm">
                          <Phone className="h-4 w-4" />
                          <span>{colab.telefone || colab.celular || colab.phone || colab.whatsapp || '-'}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
              
              {/* Botão Copiar Mensagem */}
              <Button 
                onClick={copiarMensagemSelecionados}
                disabled={selectedColaboradores.length === 0}
                className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-slate-700 disabled:text-slate-500"
                data-testid="btn-copiar-mensagem"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Copiar Mensagem para WhatsApp/SMS
              </Button>
              
              {/* Preview da mensagem */}
              {selectedColaboradores.length > 0 && (
                <div className="text-xs text-slate-500 bg-slate-700/30 rounded p-3">
                  <p className="font-medium text-slate-400 mb-1">Preview da mensagem:</p>
                  <p className="italic">"{getMensagemConvite(selectedColaboradores.length === 1 ? colaboradores.find(c => c.id === selectedColaboradores[0])?.nome?.split(' ')[0] : '')}"</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ==================== BLOCO QUESTIONÁRIO PREVIEW ==================== */}
        <Card ref={questionarioRef} id="questionario" className="bg-slate-800 border-slate-700" data-testid="bloco-questionario-preview">
          <CardHeader className="border-b border-slate-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-blue-500/20 p-2 rounded-lg">
                  <HelpCircle className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <CardTitle className="text-white">Questionário NR-1 Psicossocial</CardTitle>
                  <CardDescription className="text-slate-400">
                    15 perguntas validadas para identificar riscos psicossociais
                  </CardDescription>
                </div>
              </div>
              <div className="bg-blue-500/10 text-blue-400 px-3 py-1 rounded-full text-sm font-medium">
                {perguntasNR1.length} perguntas
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            {/* Informação sobre o questionário */}
            <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/30 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="bg-blue-500/20 p-2 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <h4 className="font-semibold text-blue-300">Metodologia Científica</h4>
                  <p className="text-slate-300 text-sm mt-1">
                    As perguntas são baseadas em escalas validadas internacionalmente para avaliação de 
                    <strong> riscos psicossociais no trabalho</strong>, conforme exigências da NR-1.
                  </p>
                </div>
              </div>
            </div>
            
            {/* Lista de perguntas */}
            <div className="space-y-3">
              {(questionarioExpandido ? perguntasNR1 : perguntasNR1.slice(0, 1)).map((pergunta, index) => (
                <div 
                  key={pergunta.id}
                  className="bg-slate-700/50 rounded-lg p-4 border border-slate-600"
                  data-testid={`pergunta-${pergunta.id}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="bg-teal-500/20 w-8 h-8 rounded-full flex items-center justify-center text-teal-400 font-bold text-sm flex-shrink-0">
                      {pergunta.id}
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-medium mb-3">{pergunta.texto}</p>
                      <div className="flex flex-wrap gap-2">
                        {pergunta.opcoes.map((opcao, optIndex) => (
                          <span 
                            key={optIndex}
                            className="bg-slate-600/50 text-slate-300 px-3 py-1 rounded-full text-xs"
                          >
                            {opcao}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Botão expandir/recolher */}
            <Button
              variant="outline"
              onClick={() => setQuestionarioExpandido(!questionarioExpandido)}
              className="w-full border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
              data-testid="btn-expandir-questionario"
            >
              {questionarioExpandido ? (
                <>
                  <ChevronUp className="h-4 w-4 mr-2" />
                  Recolher perguntas
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4 mr-2" />
                  Ver todas as {perguntasNR1.length} perguntas
                </>
              )}
            </Button>
            
            {/* Nota de rodapé */}
            {questionarioExpandido && (
              <div className="text-xs text-slate-500 text-center pt-2 border-t border-slate-700">
                As respostas são coletadas de forma anônima. Setores com menos de 5 respostas não geram análise individual.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Botão Nova Campanha */}
        {isConfigured && (
          <Card className="bg-gradient-to-r from-teal-600 to-teal-500 border-0 shadow-xl">
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="bg-white/20 p-4 rounded-xl">
                    <Plus className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">Gerar Nova Avaliação</h2>
                    <p className="text-teal-100">
                      Crie uma campanha de avaliação psicossocial selecionando os setores e turnos desejados.
                    </p>
                  </div>
                </div>
                <Button 
                  onClick={() => setShowNewModal(true)}
                  className="bg-white text-teal-600 hover:bg-teal-50 font-semibold px-6 py-3 text-lg"
                  data-testid="btn-nova-campanha"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Nova Campanha
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Total de Respostas</p>
                  <p className="text-3xl font-bold text-white">{stats.totalAvaliacoes}</p>
                </div>
                <div className="bg-teal-500/20 p-3 rounded-xl">
                  <Clipboard className="h-6 w-6 text-teal-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Campanhas Ativas</p>
                  <p className="text-3xl font-bold text-amber-400">{stats.emAndamento}</p>
                </div>
                <div className="bg-amber-500/20 p-3 rounded-xl">
                  <Clock className="h-6 w-6 text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-400 text-sm">Campanhas Encerradas</p>
                  <p className="text-3xl font-bold text-green-400">{stats.concluidas}</p>
                </div>
                <div className="bg-green-500/20 p-3 rounded-xl">
                  <CheckCircle className="h-6 w-6 text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lista de Campanhas */}
        {(() => {
          // Usar campanhas reais ou demo
          const usarCampanhasDemo = campaigns.length === 0;
          const campanhasParaMostrar = usarCampanhasDemo 
            ? Object.values(campanhasDemo) 
            : campaigns;
          
          return campanhasParaMostrar.length > 0 && (
          <Card ref={campanhasRef} id="campanhas" className="bg-slate-800 border-slate-700" data-testid="bloco-campanhas">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-teal-400" />
                    Campanhas de Avaliação
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    {usarCampanhasDemo 
                      ? 'Clique em uma campanha para visualizar seus dados'
                      : 'Gerencie suas campanhas agendadas, ativas e encerradas'}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {usarCampanhasDemo && (
                    <div className="bg-purple-500/20 text-purple-400 px-3 py-1 rounded-full text-xs font-medium">
                      DEMONSTRAÇÃO
                    </div>
                  )}
                  <div className="bg-slate-700/50 text-slate-300 px-3 py-1 rounded-full text-sm">
                    {campanhasParaMostrar.length} campanha{campanhasParaMostrar.length !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {usarCampanhasDemo ? (
                /* Campanhas Demo - Clicáveis */
                <div className="divide-y divide-slate-700">
                  {Object.values(campanhasDemo).map((campanha) => {
                    const isSelected = campanhaDemo === campanha.id;
                    return (
                      <div 
                        key={campanha.id} 
                        onClick={() => setCampanhaDemo(campanha.id)}
                        className={`p-4 cursor-pointer transition-all ${
                          isSelected 
                            ? 'bg-teal-500/10 border-l-4 border-teal-500' 
                            : 'hover:bg-slate-700/50 border-l-4 border-transparent'
                        }`}
                        data-testid={`campanha-demo-${campanha.id}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${isSelected ? 'bg-teal-500/20' : 'bg-green-500/20'}`}>
                              <CheckCircle className={`h-5 w-5 ${isSelected ? 'text-teal-400' : 'text-green-400'}`} />
                            </div>
                            <div>
                              <h4 className={`font-semibold ${isSelected ? 'text-teal-400' : 'text-white'}`}>
                                {campanha.nome}
                              </h4>
                              <div className="flex items-center gap-4 text-sm text-slate-400 mt-1">
                                <span className="flex items-center gap-1">
                                  <Users className="h-4 w-4" />
                                  {campanha.respostas} respostas
                                </span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-4 w-4" />
                                  {campanha.data}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Building className="h-4 w-4" />
                                  {campanha.setores.length} setores
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            {isSelected && (
                              <span className="bg-teal-500/20 text-teal-400 px-3 py-1 rounded-full text-xs font-medium">
                                Visualizando
                              </span>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              className={`border-slate-600 ${isSelected ? 'text-teal-400 border-teal-500' : 'text-slate-300'} hover:bg-slate-700`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setCampanhaDemo(campanha.id);
                                toast.success(`Visualizando: ${campanha.nome}`);
                              }}
                            >
                              <BarChart3 className="h-4 w-4 mr-1" />
                              Ver Dados
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
              /* Campanhas Reais */
              (() => {
                const sortedCampaigns = [...campaigns].sort((a, b) => {
                  // Prioridade por status: ativas > agendadas/rascunho > encerradas
                  const statusPriority = {
                    'ativa': 0, 'open': 0,
                    'rascunho': 1, 'draft': 1, 'agendada': 1,
                    'encerrada': 2, 'closed': 2, 'cancelada': 3
                  };
                  const priorityA = statusPriority[a.status] ?? 2;
                  const priorityB = statusPriority[b.status] ?? 2;
                  
                  if (priorityA !== priorityB) return priorityA - priorityB;
                  
                  // Mesma prioridade: ordenar por data mais recente
                  const dateA = new Date(a.start_date || a.created_at || 0);
                  const dateB = new Date(b.start_date || b.created_at || 0);
                  return dateB - dateA;
                });
                
                const campanhasVisiveis = campanhasExpandidas ? sortedCampaigns : sortedCampaigns.slice(0, 3);
                const temMaisCampanhas = sortedCampaigns.length > 3;
                
                return (
                  <>
                    <div className="divide-y divide-slate-700">
                      {campanhasVisiveis.map((campaign) => {
                        const status = statusConfig[campaign.status] || statusConfig.draft;
                        const StatusIcon = status.icon;
                        const responsesCount = campaign.responses_count || campaign.response_count || 0;
                        
                        return (
                          <div key={campaign.id} className="p-4 hover:bg-slate-700/50 transition-colors" data-testid={`campanha-${campaign.id}`}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <div className={`p-2 rounded-lg ${status.color}`}>
                                  <StatusIcon className="h-5 w-5" />
                                </div>
                                <div>
                                  <h4 className="font-semibold text-white">{campaign.name}</h4>
                                  <div className="flex items-center gap-4 text-sm text-slate-400 mt-1">
                                    <span className="flex items-center gap-1">
                                      <Users className="h-4 w-4" />
                                      {responsesCount} respostas
                                    </span>
                                    {campaign.start_date && (
                                      <span className="flex items-center gap-1">
                                        <Calendar className="h-4 w-4" />
                                        {new Date(campaign.start_date).toLocaleDateString('pt-BR')}
                                      </span>
                                    )}
                                    {campaign.target_sectors?.length > 0 && (
                                      <span className="flex items-center gap-1">
                                        <Building className="h-4 w-4" />
                                        {campaign.target_sectors.length} setor(es)
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-2">
                                {(campaign.status === 'rascunho' || campaign.status === 'draft') && (
                                  <Button
                                    size="sm"
                                    onClick={() => handleUpdateStatus(campaign.id, 'ativa')}
                                    className="bg-green-600 hover:bg-green-700"
                                    data-testid={`ativar-${campaign.id}`}
                                  >
                                    <Play className="h-4 w-4 mr-1" />
                                    Ativar
                                  </Button>
                                )}
                                {(campaign.status === 'ativa' || campaign.status === 'open') && (
                                  <>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => openLinksModal(campaign)}
                                      className="border-slate-600 text-slate-300 hover:bg-slate-700"
                                      data-testid={`links-${campaign.id}`}
                                    >
                                      <QrCode className="h-4 w-4 mr-1" />
                                      Links
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleUpdateStatus(campaign.id, 'encerrada')}
                                      className="border-slate-600 text-slate-300 hover:bg-slate-700"
                                      data-testid={`encerrar-${campaign.id}`}
                                    >
                                      <Pause className="h-4 w-4 mr-1" />
                                      Encerrar
                                    </Button>
                                  </>
                                )}
                                {responsesCount > 0 && (
                                  <Link to={`/empresa/nr1/resultados/${campaign.id}`}>
                                    <Button 
                                      size="sm" 
                                      variant="outline"
                                      className="border-teal-500 text-teal-400 hover:bg-teal-500/20"
                                    >
                                      <BarChart3 className="h-4 w-4 mr-1" />
                                      Resultados
                                    </Button>
                                  </Link>
                                )}
                                {/* Botão Excluir */}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteCampaign(campaign.id, campaign.name);
                                  }}
                                  className="border-red-500/50 text-red-400 hover:bg-red-500/20 hover:border-red-500"
                                  data-testid={`excluir-${campaign.id}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    
                    {/* Botão Ver mais campanhas */}
                    {temMaisCampanhas && (
                      <div className="p-4 border-t border-slate-700">
                        <Button
                          variant="outline"
                          onClick={() => setCampanhasExpandidas(!campanhasExpandidas)}
                          className="w-full border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
                          data-testid="btn-expandir-campanhas"
                        >
                          {campanhasExpandidas ? (
                            <>
                              <ChevronUp className="h-4 w-4 mr-2" />
                              Recolher campanhas
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-4 w-4 mr-2" />
                              Ver mais {sortedCampaigns.length - 3} campanha{sortedCampaigns.length - 3 !== 1 ? 's' : ''}
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </>
                );
              })()
              )}
            </CardContent>
          </Card>
        );
        })()}

        {/* ==================== BLOCO CAMPANHAS DEMO (Sempre visível para demonstração) ==================== */}
        <Card className="bg-gradient-to-r from-purple-900/30 to-slate-800 border-purple-500/30" data-testid="bloco-campanhas-demo">
          <CardHeader className="border-b border-purple-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-purple-500/20 p-2 rounded-lg">
                  <Eye className="h-5 w-5 text-purple-400" />
                </div>
                <div>
                  <CardTitle className="text-white flex items-center gap-2">
                    Visualizar Campanhas (Demo)
                    <span className="bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full text-xs font-medium">
                      DEMONSTRAÇÃO
                    </span>
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Clique em uma campanha para visualizar seus dados de setores, ações e relatório
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {Object.values(campanhasDemo).map((campanha) => {
                const isSelected = campanhaDemo === campanha.id;
                const riscoPrincipal = campanha.setores[0]?.nivelRisco || 'medio';
                
                return (
                  <div 
                    key={campanha.id} 
                    onClick={() => {
                      setCampanhaDemo(campanha.id);
                      toast.success(`Visualizando: ${campanha.nome}`);
                    }}
                    className={`rounded-lg p-4 cursor-pointer transition-all border-2 ${
                      isSelected 
                        ? 'bg-teal-500/10 border-teal-500 shadow-lg shadow-teal-500/20' 
                        : 'bg-slate-700/30 border-slate-600 hover:border-purple-500/50 hover:bg-slate-700/50'
                    }`}
                    data-testid={`campanha-demo-${campanha.id}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className={`p-1.5 rounded ${isSelected ? 'bg-teal-500/20' : 'bg-slate-600'}`}>
                        <CheckCircle className={`h-4 w-4 ${isSelected ? 'text-teal-400' : 'text-slate-400'}`} />
                      </div>
                      {isSelected && (
                        <span className="bg-teal-500/20 text-teal-400 px-2 py-0.5 rounded text-xs font-medium">
                          Ativo
                        </span>
                      )}
                    </div>
                    <h4 className={`font-semibold text-sm mb-1 ${isSelected ? 'text-teal-400' : 'text-white'}`}>
                      {campanha.nome}
                    </h4>
                    <div className="space-y-1 text-xs text-slate-400">
                      <div className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {campanha.respostas} respostas
                      </div>
                      <div className="flex items-center gap-1">
                        <Building className="h-3 w-3" />
                        {campanha.setores.length} setores
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {campanha.data}
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-slate-600/50">
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        riscoPrincipal === 'alto' ? 'bg-red-500/20 text-red-400' :
                        riscoPrincipal === 'medio' ? 'bg-amber-500/20 text-amber-400' : 'bg-green-500/20 text-green-400'
                      }`}>
                        Risco {riscoPrincipal === 'alto' ? 'Alto' : riscoPrincipal === 'medio' ? 'Médio' : 'Baixo'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-slate-500 mt-3 text-center">
              Os dados abaixo (setores, ações, evidências e relatório) são atualizados conforme a campanha selecionada
            </p>
          </CardContent>
        </Card>

        {/* ==================== BLOCO SETORES DE RISCO ==================== */}
        {(() => {
          // Usar dados reais ou de demonstração
          const usarDemo = setoresRisco.length === 0 && setoresInsuficientes.length === 0;
          const setoresParaMostrar = usarDemo ? dadosDemoSetores : setoresRisco;
          const insuficientesParaMostrar = usarDemo ? dadosDemoInsuficientes : setoresInsuficientes;
          
          return (setoresParaMostrar.length > 0 || insuficientesParaMostrar.length > 0) && (
          <Card ref={setoresRef} id="setores" className="bg-slate-800 border-slate-700" data-testid="bloco-setores-risco">
            <CardHeader className="border-b border-slate-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-red-500/20 p-2 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-red-400" />
                  </div>
                  <div>
                    <CardTitle className="text-white">Setores de Risco</CardTitle>
                    <CardDescription className="text-slate-400">
                      Análise de risco psicossocial por setor (mínimo 5 respostas)
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {usarDemo && (
                    <div className="bg-purple-500/20 text-purple-400 px-3 py-1 rounded-full text-xs font-medium">
                      DEMONSTRAÇÃO
                    </div>
                  )}
                  {setoresParaMostrar.length > 0 && (
                    <div className="bg-slate-700/50 text-slate-300 px-3 py-1 rounded-full text-sm">
                      {setoresParaMostrar.length} setor{setoresParaMostrar.length !== 1 ? 'es' : ''} analisado{setoresParaMostrar.length !== 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {loadingSetores ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-500"></div>
                </div>
              ) : (
                <div className="space-y-4">
                  {setoresParaMostrar.map((setor) => {
                    const total = setor.baixo + setor.medio + setor.alto;
                    const percBaixo = total > 0 ? (setor.baixo / total) * 100 : 0;
                    const percMedio = total > 0 ? (setor.medio / total) * 100 : 0;
                    const percAlto = total > 0 ? (setor.alto / total) * 100 : 0;
                    
                    const riskColors = {
                      alto: 'border-red-500/50 bg-red-500/5',
                      medio: 'border-amber-500/50 bg-amber-500/5',
                      baixo: 'border-green-500/50 bg-green-500/5'
                    };
                    
                    return (
                      <div 
                        key={setor.id}
                        className={`rounded-lg p-4 border ${riskColors[setor.nivelRisco]}`}
                        data-testid={`setor-risco-${setor.id}`}
                      >
                        {/* Header do setor */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${
                              setor.nivelRisco === 'alto' ? 'bg-red-500/20' :
                              setor.nivelRisco === 'medio' ? 'bg-amber-500/20' : 'bg-green-500/20'
                            }`}>
                              <Building className={`h-4 w-4 ${
                                setor.nivelRisco === 'alto' ? 'text-red-400' :
                                setor.nivelRisco === 'medio' ? 'text-amber-400' : 'text-green-400'
                              }`} />
                            </div>
                            <div>
                              <h4 className="font-semibold text-white">{setor.nome}</h4>
                              <p className="text-xs text-slate-400">
                                Participação: {setor.totalRespostas} de {setor.totalColaboradores || '?'} colaboradores
                              </p>
                            </div>
                          </div>
                          <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                            setor.nivelRisco === 'alto' ? 'bg-red-500/20 text-red-400' :
                            setor.nivelRisco === 'medio' ? 'bg-amber-500/20 text-amber-400' : 'bg-green-500/20 text-green-400'
                          }`}>
                            Risco {setor.nivelRisco === 'alto' ? 'Alto' : setor.nivelRisco === 'medio' ? 'Médio' : 'Baixo'}
                          </div>
                        </div>
                        
                        {/* Gráfico horizontal de barras */}
                        <div className="space-y-2">
                          {/* Barra Alto Risco */}
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-red-400 w-14 text-right">Alto</span>
                            <div className="flex-1 h-5 bg-slate-700/50 rounded overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-red-600 to-red-500 transition-all duration-500"
                                style={{ width: `${percAlto}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-300 w-16 text-right font-mono">
                              {setor.alto}/{total}
                            </span>
                          </div>
                          
                          {/* Barra Médio Risco */}
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-amber-400 w-14 text-right">Médio</span>
                            <div className="flex-1 h-5 bg-slate-700/50 rounded overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-amber-600 to-amber-500 transition-all duration-500"
                                style={{ width: `${percMedio}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-300 w-16 text-right font-mono">
                              {setor.medio}/{total}
                            </span>
                          </div>
                          
                          {/* Barra Baixo Risco */}
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-green-400 w-14 text-right">Baixo</span>
                            <div className="flex-1 h-5 bg-slate-700/50 rounded overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-green-600 to-green-500 transition-all duration-500"
                                style={{ width: `${percBaixo}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-300 w-16 text-right font-mono">
                              {setor.baixo}/{total}
                            </span>
                          </div>
                        </div>
                        
                        {/* Cards de Ações e Evidências (apenas alto/médio) */}
                        {(setor.nivelRisco === 'alto' || setor.nivelRisco === 'medio') ? (
                          <div className="mt-4 pt-4 border-t border-slate-600/50">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                              {/* Cards de Ações */}
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 mb-2">
                                  <Target className="h-4 w-4 text-purple-400" />
                                  <span className="text-xs font-medium text-purple-300">Plano de Ação Sugerido</span>
                                </div>
                                {(setor.nivelRisco === 'alto' ? acoesDemoAlto : acoesDemoMedio).map((acao, idx) => (
                                  <div 
                                    key={acao.id}
                                    className="bg-slate-700/40 rounded-lg p-3 border border-slate-600/50 hover:border-purple-500/30 transition-colors"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex-1 min-w-0">
                                        <h5 className="text-sm font-medium text-white truncate">{acao.titulo}</h5>
                                        <div className="flex items-center gap-2 mt-1">
                                          <span className={`text-xs px-2 py-0.5 rounded ${
                                            acao.prioridade === 'alta' ? 'bg-red-500/20 text-red-400' :
                                            acao.prioridade === 'media' ? 'bg-amber-500/20 text-amber-400' : 'bg-green-500/20 text-green-400'
                                          }`}>
                                            {acao.prioridade === 'alta' ? 'Alta' : acao.prioridade === 'media' ? 'Média' : 'Baixa'}
                                          </span>
                                          <span className="text-xs text-slate-500">
                                            {acao.prazo_sugerido_dias}d
                                          </span>
                                        </div>
                                      </div>
                                      <div className="bg-purple-500/10 p-1.5 rounded">
                                        <Brain className="h-3.5 w-3.5 text-purple-400" />
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                              
                              {/* Cards de Evidências */}
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 mb-2">
                                  <FolderOpen className="h-4 w-4 text-teal-400" />
                                  <span className="text-xs font-medium text-teal-300">Evidências Necessárias</span>
                                </div>
                                {(setor.nivelRisco === 'alto' ? evidenciasDemoAlto : evidenciasDemoMedio).map((ev, idx) => (
                                  <div 
                                    key={ev.codigo}
                                    className="bg-slate-700/40 rounded-lg p-3 border border-slate-600/50 hover:border-teal-500/30 transition-colors"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex-1 min-w-0">
                                        <h5 className="text-sm font-medium text-white truncate">{ev.nome}</h5>
                                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">{ev.como_coletar}</p>
                                      </div>
                                      <div className="bg-teal-500/10 p-1.5 rounded">
                                        <FileText className="h-3.5 w-3.5 text-teal-400" />
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : (
                          /* Mensagem para baixo risco */
                          <div className="mt-4 pt-4 border-t border-slate-600/50">
                            <div className="flex items-center gap-3 bg-green-500/5 rounded-lg p-3 border border-green-500/20">
                              <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                              <div>
                                <p className="text-sm text-green-300 font-medium">Sem prioridade de ação</p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                  Este setor apresenta baixo risco psicossocial. Continue monitorando.
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              
              {/* Seção Setores Insuficientes (opcional) */}
              {insuficientesParaMostrar.length > 0 && (
                <div className="mt-6 pt-4 border-t border-slate-700">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="h-4 w-4 text-slate-500" />
                    <span className="text-sm text-slate-400">
                      Setores com respostas insuficientes ({insuficientesParaMostrar.length})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {insuficientesParaMostrar.map(setor => (
                      <div 
                        key={setor.id}
                        className="bg-slate-700/30 border border-slate-600 rounded-lg px-3 py-2 text-sm"
                      >
                        <span className="text-slate-300">{setor.nome}</span>
                        <span className="text-slate-500 ml-2">({setor.totalRespostas} resp.)</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Setores precisam de no mínimo 5 respostas para gerar análise de risco.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        );
        })()}

        {/* ==================== BLOCO RELATÓRIO GERAL ==================== */}
        <Card ref={relatorioRef} id="relatorio" className="bg-slate-800 border-slate-700" data-testid="bloco-relatorio-geral">
          <CardHeader className="border-b border-slate-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-teal-500/20 p-2 rounded-lg">
                  <FileText className="h-5 w-5 text-teal-400" />
                </div>
                <div>
                  <CardTitle className="text-white">Relatório Geral NR-1</CardTitle>
                  <CardDescription className="text-slate-400">
                    Documento consolidado para arquivo e assinatura
                  </CardDescription>
                </div>
              </div>
              <div className="bg-teal-500/10 text-teal-400 px-3 py-1 rounded-full text-xs font-medium">
                Pronto para Assinatura
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            {/* Resumo do Relatório */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-700/30 rounded-lg p-4 border border-slate-600/50">
                <p className="text-xs text-slate-400 mb-1">Total de Colaboradores Avaliados</p>
                <p className="text-2xl font-bold text-white">{campanhaAtual?.relatorio?.avaliacoes || stats.totalAvaliacoes || '103'}</p>
                <p className="text-xs text-slate-500 mt-1">{campanhaAtual?.nome || 'Últimas campanhas consolidadas'}</p>
              </div>
              <div className="bg-slate-700/30 rounded-lg p-4 border border-slate-600/50">
                <p className="text-xs text-slate-400 mb-1">Setores Analisados</p>
                <p className="text-2xl font-bold text-white">{campanhaAtual?.relatorio?.setoresAnalisados || setoresRisco.length || '3'}</p>
                <p className="text-xs text-slate-500 mt-1">Com ≥5 respostas válidas</p>
              </div>
              <div className="bg-slate-700/30 rounded-lg p-4 border border-slate-600/50">
                <p className="text-xs text-slate-400 mb-1">Ações Planejadas</p>
                <p className="text-2xl font-bold text-teal-400">{campanhaAtual?.relatorio?.acoesPlanejadas || '8'}</p>
                <p className="text-xs text-slate-500 mt-1">Plano de ação gerado</p>
              </div>
            </div>
            
            {/* Conteúdo do Relatório */}
            <div className="bg-gradient-to-r from-slate-700/30 to-slate-700/10 rounded-xl p-5 border border-slate-600/50">
              <div className="flex items-start gap-4">
                <div className="bg-teal-500/20 p-3 rounded-lg flex-shrink-0">
                  <Clipboard className="h-6 w-6 text-teal-400" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-white mb-2">O que contém o relatório:</h4>
                  <ul className="space-y-2 text-sm text-slate-300">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-400" />
                      Resumo executivo da avaliação psicossocial
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-400" />
                      Análise de risco por setor (gráficos e indicadores)
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-400" />
                      Plano de ação com prazos e responsáveis
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-400" />
                      Lista de evidências coletadas
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-400" />
                      Campos para assinatura (RH, SESMT, Direção)
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            
            {/* Assinaturas Pendentes */}
            <div className="border border-slate-600/50 rounded-lg p-4">
              <h5 className="font-medium text-white mb-3 flex items-center gap-2">
                <PenTool className="h-4 w-4 text-purple-400" />
                Assinaturas do Relatório
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { cargo: 'RH / Gestão de Pessoas', status: 'pendente' },
                  { cargo: 'SESMT / Segurança', status: 'pendente' },
                  { cargo: 'Direção / Representante Legal', status: 'pendente' },
                ].map((assinante, idx) => (
                  <div key={idx} className="bg-slate-700/30 rounded-lg p-3 border border-slate-600/30">
                    <p className="text-sm font-medium text-white">{assinante.cargo}</p>
                    <p className="text-xs text-amber-400 mt-1 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Aguardando assinatura
                    </p>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Status do Relatório Gerado */}
            {relatorioGerado && (
              <div className="bg-gradient-to-r from-teal-500/10 to-green-500/10 border border-teal-500/30 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-teal-400" />
                    <div>
                      <p className="text-white font-medium">Relatório Gerado</p>
                      <p className="text-xs text-slate-400">
                        ID: {relatorioGerado.id} | Status: <span className={`font-medium ${
                          relatorioGerado.status === 'arquivado' ? 'text-green-400' :
                          relatorioGerado.status === 'assinado' ? 'text-blue-400' :
                          relatorioGerado.status === 'enviado' ? 'text-amber-400' : 'text-slate-300'
                        }`}>{relatorioGerado.status?.toUpperCase()}</span>
                        {relatorioGerado.imutavel && <span className="ml-2 text-purple-400">(Imutável)</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDownloadPDF(relatorioGerado.id)}
                      className="border-teal-500/50 text-teal-400 hover:bg-teal-500/10"
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Baixar PDF
                    </Button>
                    {relatorioGerado.status === 'pendente' && (
                      <Button
                        size="sm"
                        onClick={() => setShowAssinaturaModal(true)}
                        className="bg-purple-600 hover:bg-purple-700"
                      >
                        <Send className="h-4 w-4 mr-1" />
                        Enviar para Assinatura
                      </Button>
                    )}
                    {relatorioGerado.status === 'assinado' && !relatorioGerado.imutavel && (
                      <Button
                        size="sm"
                        onClick={() => handleArquivarRelatorio(relatorioGerado.id)}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <FolderOpen className="h-4 w-4 mr-1" />
                        Arquivar
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {/* Botões de Ação */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              {/* Botão Gerar Relatório - usa campanha real ou qualquer campanha disponível */}
              {(() => {
                // Buscar primeira campanha para gerar relatório
                const campanhaParaRelatorio = campaigns.find(c => 
                  (c.status === 'encerrada' || c.status === 'closed') && 
                  (c.responses_count || c.response_count || 0) > 0
                ) || campaigns.find(c => c.status === 'encerrada' || c.status === 'closed') || campaigns[0];
                
                const temCampanhaReal = !!campanhaParaRelatorio;
                
                return (
                  <Button 
                    className={`flex-1 ${temCampanhaReal ? 'bg-teal-600 hover:bg-teal-700' : 'bg-purple-600 hover:bg-purple-700'} disabled:opacity-50`}
                    onClick={() => {
                      if (temCampanhaReal) {
                        handleGerarRelatorio(campanhaParaRelatorio.id);
                      } else {
                        // Sem campanha real - mostrar mensagem
                        toast.info('Crie uma campanha primeiro para gerar o relatório real. Os dados abaixo são de demonstração.');
                      }
                    }}
                    disabled={loadingRelatorio}
                    data-testid="btn-gerar-relatorio"
                  >
                    {loadingRelatorio ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                        Gerando...
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4 mr-2" />
                        {relatorioGerado ? 'Gerar Novo Relatório' : (temCampanhaReal ? 'Gerar Relatório' : 'Gerar Relatório (Demo)')}
                      </>
                    )}
                  </Button>
                );
              })()}
              <Button 
                variant="outline" 
                className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700 disabled:opacity-50"
                onClick={() => relatorioGerado ? handleDownloadPDF(relatorioGerado.id) : toast.info('Gere o relatório primeiro')}
                disabled={!relatorioGerado}
              >
                <Download className="h-4 w-4 mr-2" />
                Baixar PDF
              </Button>
              <Button 
                variant="outline" 
                className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
                onClick={() => {
                  if (relatorioGerado) {
                    navigator.clipboard.writeText(`${window.location.origin}/empresa/nr1/relatorio/${relatorioGerado.id}`);
                    toast.success('Link do relatório copiado!');
                  } else {
                    toast.info('Gere o relatório primeiro');
                  }
                }}
              >
                <Share2 className="h-4 w-4 mr-2" />
                Compartilhar
              </Button>
            </div>
            
            {/* Nota Legal */}
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <p className="text-xs text-blue-300">
                <strong>Nota:</strong> Este relatório deve ser arquivado por <strong>20 anos</strong> conforme 
                exigências da NR-1 e legislação trabalhista. O documento gerado é salvo na base de dados 
                e pode ser baixado em PDF a qualquer momento.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* ==================== BANNER PERSUASIVO (Rodapé) ==================== */}
        <Card className="bg-gradient-to-r from-slate-800 via-teal-900/20 to-slate-800 border-teal-500/30" data-testid="banner-persuasivo">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
              {/* Ícone */}
              <div className="bg-teal-500/20 p-4 rounded-xl flex-shrink-0">
                <Shield className="h-8 w-8 text-teal-400" />
              </div>
              
              {/* Conteúdo */}
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-2">
                  Análise inteligente + evidência auditável
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed mb-4">
                  A plataforma interpreta as respostas de forma agregada e anônima, cruzando padrões por setor e 
                  participação para identificar níveis de risco. Setores com menos de 5 respostas são tratados como 
                  "insuficientes" para preservar o anonimato. A partir disso, o sistema sugere planos de ação e 
                  modelos de evidência para compor a trilha de conformidade NR-1.
                </p>
                
                {/* Bullets */}
                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-2 text-slate-300">
                    <div className="w-1.5 h-1.5 rounded-full bg-teal-400"></div>
                    <span>Anonimato por setor (mín. 5 respostas)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <div className="w-1.5 h-1.5 rounded-full bg-teal-400"></div>
                    <span>Risco por setor + recomendações</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <div className="w-1.5 h-1.5 rounded-full bg-teal-400"></div>
                    <span>Trilha de evidências e relatório final</span>
                  </div>
                </div>
              </div>
              
              {/* Botão */}
              <Button 
                variant="outline" 
                className="border-teal-500/50 text-teal-400 hover:bg-teal-500/10 whitespace-nowrap"
                onClick={() => scrollToSection('questionario')}
                data-testid="btn-entender-metodologia"
              >
                <HelpCircle className="h-4 w-4 mr-2" />
                Entender a metodologia
              </Button>
            </div>
          </CardContent>
        </Card>

      </main>

      {/* Modal Nova Campanha */}
      <Dialog open={showNewModal} onOpenChange={setShowNewModal}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-slate-800 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Nova Campanha de Avaliação</DialogTitle>
            <DialogDescription className="text-slate-400">
              Configure os parâmetros da avaliação NR-1 Psicossocial
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Nome */}
            <div>
              <Label htmlFor="name" className="text-slate-300">Nome da Campanha *</Label>
              <Input
                id="name"
                placeholder="Ex: Avaliação Fevereiro 2026"
                value={newCampaign.name}
                onChange={(e) => setNewCampaign({...newCampaign, name: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white"
                data-testid="input-campaign-name"
              />
            </div>
            
            {/* Datas */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="start_date" className="text-slate-300">Data Início</Label>
                <Input
                  id="start_date"
                  type="date"
                  value={newCampaign.start_date}
                  onChange={(e) => setNewCampaign({...newCampaign, start_date: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <div>
                <Label htmlFor="end_date" className="text-slate-300">Data Fim</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={newCampaign.end_date}
                  onChange={(e) => setNewCampaign({...newCampaign, end_date: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
            </div>
            
            {/* Seleção de Setores */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-slate-300 flex items-center gap-2">
                  <Building className="h-4 w-4" />
                  Setores a Avaliar
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={selectAllSectors}
                  className="text-teal-400 hover:text-teal-300"
                >
                  Selecionar Todos
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-700/50 rounded-lg border border-slate-600 max-h-40 overflow-y-auto">
                {structure.departments?.length > 0 ? (
                  structure.departments.map((dept) => (
                    <div key={dept.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`dept-${dept.id}`}
                        checked={newCampaign.target_sectors?.includes(dept.id)}
                        onCheckedChange={() => toggleSector(dept.id)}
                        className="border-slate-500"
                      />
                      <label htmlFor={`dept-${dept.id}`} className="text-sm text-slate-300 cursor-pointer">
                        {dept.name}
                      </label>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400 text-sm col-span-2">Nenhum setor configurado</p>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {newCampaign.target_sectors?.length || 0} setor(es) selecionado(s). 
                Deixe vazio para incluir todos.
              </p>
            </div>
            
            {/* Seleção de Turnos */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-slate-300 flex items-center gap-2">
                  <Sun className="h-4 w-4" />
                  Turnos a Avaliar
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={selectAllShifts}
                  className="text-teal-400 hover:text-teal-300"
                >
                  Selecionar Todos
                </Button>
              </div>
              <div className="grid grid-cols-3 gap-2 p-3 bg-slate-700/50 rounded-lg border border-slate-600">
                {structure.shifts?.length > 0 ? (
                  structure.shifts.map((shift) => (
                    <div key={shift.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`shift-${shift.id}`}
                        checked={newCampaign.target_shifts?.includes(shift.id)}
                        onCheckedChange={() => toggleShift(shift.id)}
                        className="border-slate-500"
                      />
                      <label htmlFor={`shift-${shift.id}`} className="text-sm text-slate-300 cursor-pointer">
                        {shift.name}
                      </label>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400 text-sm col-span-3">Nenhum turno configurado</p>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {newCampaign.target_shifts?.length || 0} turno(s) selecionado(s).
                Deixe vazio para incluir todos.
              </p>
            </div>
            
            {/* Opção de Anonimato */}
            <div className="flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg border border-slate-600">
              <Checkbox
                id="anonymous"
                checked={newCampaign.is_anonymous}
                onCheckedChange={(checked) => setNewCampaign({...newCampaign, is_anonymous: checked})}
                className="border-slate-500"
              />
              <div>
                <label htmlFor="anonymous" className="text-sm text-slate-300 cursor-pointer font-medium">
                  Avaliação Anônima
                </label>
                <p className="text-xs text-slate-500">
                  Os colaboradores não serão identificados nas respostas (recomendado)
                </p>
              </div>
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button 
              variant="outline" 
              onClick={() => setShowNewModal(false)}
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleCreateCampaign}
              className="bg-teal-600 hover:bg-teal-700"
              data-testid="btn-criar-campanha"
            >
              Criar Campanha
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Links */}
      <Dialog open={showLinksModal} onOpenChange={setShowLinksModal}>
        <DialogContent className="max-w-lg bg-slate-800 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Links da Campanha</DialogTitle>
            <DialogDescription className="text-slate-400">
              Distribua estes links para coletar respostas
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Link Principal */}
            <div className="bg-slate-700/50 p-4 rounded-lg border border-slate-600">
              <div className="flex items-center gap-2 mb-2">
                <ExternalLink className="h-4 w-4 text-teal-400" />
                <span className="font-medium text-teal-400">Link Geral</span>
              </div>
              <p className="text-sm text-slate-400 mb-3">
                Colaboradores escolhem setor e turno ao acessar
              </p>
              <div className="flex gap-2">
                <Input 
                  value={getPublicSurveyUrl()}
                  readOnly
                  className="bg-slate-600 border-slate-500 text-white text-sm"
                />
                <Button
                  size="sm"
                  onClick={() => copyLink(getPublicSurveyUrl())}
                  className="bg-teal-600 hover:bg-teal-700"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            {/* Informação de WhatsApp */}
            <div className="bg-green-500/10 p-4 rounded-lg border border-green-500/30">
              <p className="text-sm text-green-400">
                <strong>Dica:</strong> Copie o link e cole diretamente no WhatsApp para enviar aos colaboradores.
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowLinksModal(false)}
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Envio para Assinatura */}
      <Dialog open={showAssinaturaModal} onOpenChange={setShowAssinaturaModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PenTool className="h-5 w-5 text-purple-400" />
              Enviar para Assinatura
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Preencha os dados dos responsáveis que devem assinar o relatório.
              Cada um receberá um link exclusivo para assinatura digital.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Documento sendo enviado */}
            {relatorioGerado && (
              <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600">
                <p className="text-sm text-slate-400">Documento:</p>
                <p className="text-white font-medium">{relatorioGerado.titulo}</p>
                <p className="text-xs text-slate-500">ID: {relatorioGerado.id}</p>
              </div>
            )}
            
            {/* Lista de Signatários */}
            <div className="space-y-3">
              {signatarios.map((sig, idx) => (
                <div key={idx} className="bg-slate-700/20 rounded-lg p-4 border border-slate-600/50">
                  <div className="flex items-center gap-2 mb-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      sig.nome && sig.email ? 'bg-green-500/20 text-green-400' : 'bg-slate-600 text-slate-400'
                    }`}>
                      {idx + 1}
                    </div>
                    <span className="text-sm font-medium text-slate-300">{sig.cargo}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <Label className="text-xs text-slate-400">Nome completo</Label>
                      <Input
                        value={sig.nome}
                        onChange={(e) => updateSignatario(idx, 'nome', e.target.value)}
                        placeholder="Ex: João Silva"
                        className="bg-slate-700 border-slate-600 text-white mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-slate-400">E-mail</Label>
                      <Input
                        type="email"
                        value={sig.email}
                        onChange={(e) => updateSignatario(idx, 'email', e.target.value)}
                        placeholder="email@empresa.com"
                        className="bg-slate-700 border-slate-600 text-white mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-slate-400">Telefone (opcional)</Label>
                      <Input
                        value={sig.telefone}
                        onChange={(e) => updateSignatario(idx, 'telefone', e.target.value)}
                        placeholder="(11) 99999-9999"
                        className="bg-slate-700 border-slate-600 text-white mt-1"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Checkbox de aceite */}
            <div className="flex items-start gap-3 bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
              <Checkbox
                id="aceite-termos"
                checked={aceitouTermos}
                onCheckedChange={setAceitouTermos}
                className="mt-1 border-blue-400 data-[state=checked]:bg-blue-500"
              />
              <label htmlFor="aceite-termos" className="text-sm text-slate-300 cursor-pointer">
                <strong className="text-blue-400">Declaro que:</strong> Li o conteúdo do relatório e confirmo que as 
                informações estão corretas. Os signatários indicados acima são os responsáveis oficiais pela 
                validação deste documento conforme exigências da NR-1.
              </label>
            </div>
          </div>
          
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setShowAssinaturaModal(false)}
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleEnviarParaAssinatura}
              disabled={enviandoAssinatura || !aceitouTermos}
              className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50"
            >
              {enviandoAssinatura ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                  Enviando...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Enviar para Assinatura
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EmpresaAvaliacaoNR1;
